# Soundtrack of "The War Australia Lost to Birds" (Emu War short). It uses the synth building blocks of the bridge
# short (shorts-studio/audio: dsp, sfx_gen, instruments). Every event is timed to the picture (src/videos/emu/story.ts and
# cast.ts) and to voice/words.json.
# Levels follow the user's standard mix:
# - voice is left untouched;
# - each SFX event has a naive level (LU vs the voice, max momentary) and is placed 6 dB under it;
# - the original score sits at a per-section target vs the voice, then gets +3 dB and a 3 dB dip under speech.
# The master is set to -15 LUFS with a look-ahead limiter at <= -1.2 dBTP.
# Output: mix.wav (48 kHz, 24-bit stereo, exactly 66.000 s), stem_*.wav and cues.md.
import os, sys, json, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.join(HERE, "..", "..", "..", "shorts-studio", "audio")
sys.path.insert(0, STUDIO)
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, peq, pan, st, place, fades, widen, make_ir, convolve_st, colored,
                 smooth_noise, modal, phase, integrated, momentary_max, true_peak, read_wav, write_wav, lra)
import sfx_gen as G
import instruments as I

FPS, TOTAL = 30, 1980
DUR = TOTAL / FPS
N = ns(DUR)
SFX_DB, MUSIC_DB, DUCK = -6.0, 3.0, -3.0
TARGET_LUFS, CEIL = -15.0, -1.2
LEAD = 2 / FPS

# picture times (s) mirrored from story.ts / cast.ts
SH = {1: (0, 145), 2: (145, 180), 3: (180, 262), 4: (262, 313), 5: (313, 369), 6: (369, 405), 7: (405, 459), 8: (459, 513),
      9: (513, 563), 10: (563, 613), 11: (613, 680), 12: (680, 766), 13: (766, 835), 14: (835, 889), 15: (889, 930),
      16: (930, 1028), 17: (1028, 1082), 18: (1082, 1152), 19: (1152, 1212), 20: (1212, 1311), 21: (1311, 1404),
      22: (1404, 1442), 23: (1442, 1499), 24: (1499, 1638), 25: (1638, 1752), 26: (1752, 1858), 27: (1858, 1916), 28: (1916, 1980)}
ts = lambda i: (SH[i][0] / FPS, SH[i][1] / FPS)
FLASH = 6.0
LOOKUP = 3.85            # emus raise their heads ("birds")
FIRE1 = (22.6, 23.9)     # day one burst
FIRE2, JAM = 29.66, 30.24 - LEAD
CHASE = (31.0, 36.07)
BUMPS = [34.3 + 0.2 * k for k in range(9)]
SPLIT, LOOKOUT, SCATTER = 45.64 - LEAD, 47.24, 48.06 - LEAD
LUNGE = 52.04 - LEAD
SACK = 56.58 - LEAD
MEDAL = 64.45 - LEAD


class Cue:
    def __init__(self, t, name, desc, x, naive, kind="event", anchor=0.0, lpf=None, send=0.12):
        self.t, self.name, self.desc, self.x, self.naive, self.kind, self.anchor, self.lpf, self.send = t, name, desc, x, naive, kind, anchor, lpf, send
        self.applied = naive + (SFX_DB if kind == "event" else 0.0)


# ================================================================ generators
def gunshot(r, dist=1.0):
    d = 0.45
    t = tt(d)
    nz = r.standard_normal(len(t))
    crack = hp(nz, 1800) * np.exp(-t / 0.0035) * 1.6
    blast = lp(nz, 700, 2) * np.exp(-t / 0.045) * 2.2
    thump = np.sin(phase(62 * (1 + 0.6 * np.exp(-t / 0.008)))) * np.exp(-t / 0.07) * 1.4
    mech = modal(d, [(r.uniform(2300, 2700), 0.25, 0.02), (r.uniform(3900, 4400), 0.15, 0.012)], r)
    y = crack + blast + thump + mech
    return lp(y, 9000 * dist, 1) if dist < 1 else y


def burst(r, dur, rate=9.3, jitter=0.012, dist=1.0):
    out = np.zeros(ns(dur + 0.5))
    k = 0
    while k / rate < dur:
        G._place_mono(out, gunshot(r, dist) * r.uniform(0.85, 1.0), k / rate + r.uniform(-jitter, jitter) + jitter)
        k += 1
    tail = lp(colored(len(out), r, 1.0), 300) * 0.2 * np.clip(np.arange(len(out)) / SR / dur, 0, 1) * np.exp(-np.maximum(0, np.arange(len(out)) / SR - dur) / 0.25)
    return out + tail


def engine(dur, r, rpm_pts, load=0.7):
    """1930s side-valve 4-cylinder: firing at rpm/30 Hz, harmonic rumble + exhaust noise + body rattle"""
    n = ns(dur)
    t = np.arange(n) / SR
    rpm = np.interp(t, [p[0] for p in rpm_pts], [p[1] for p in rpm_pts]) * (1 + 0.015 * smooth_noise(n, r, 3))
    f = rpm / 30.0
    ph = phase(f)
    y = np.zeros(n)
    for k, a in enumerate([1.0, 0.7, 0.55, 0.35, 0.3, 0.18, 0.12, 0.08], 1):
        y += a * np.sin(k * ph + r.uniform(0, TAU))
    fire = (0.5 + 0.5 * np.cos(ph)) ** 6
    ex = bp(r.standard_normal(n), 120, 1400, 1) * fire * 1.4 * load
    y = lp(y * (0.6 + 0.4 * load), 900, 2) + ex
    rt = np.asarray(G.rattle(dur, r, 18, None, heavy=True), float)
    rt = rt.mean(0) if rt.ndim == 2 else rt
    y[: min(n, len(rt))] += rt[:n] * 0.10
    return y


def run_feet(dur, r, rate=40, close=1.0):
    """many emu feet thudding on dry ground (soft, fast)"""
    out = np.zeros((2, ns(dur + 0.2)))
    tm = 0.0
    while tm < dur:
        d = 0.12
        t = tt(d)
        th = lp(r.standard_normal(len(t)), r.uniform(220, 420), 2) * np.exp(-t / 0.018)
        th += np.sin(phase(r.uniform(55, 85))) * np.exp(-t / 0.025) * 0.6
        grit = bp(r.standard_normal(len(t)), 1500, 6000, 1) * np.exp(-t / 0.01) * 0.25 * close
        place(out, pan(th + grit, r.uniform(-0.9, 0.9)), tm, r.uniform(0.3, 1.0))
        tm += r.exponential(1 / rate)
    out += st(lp(colored(out.shape[1], r, 1.2), 260) * 0.05)
    return fades(out, 0.15, 0.4)


def emu_boom(r):
    """emus really do 'drum': deep throat-sac booms (~70-90 Hz pulses) - a little chorus of them"""
    out = np.zeros((2, ns(1.4)))
    for v in range(5):
        for k in range(3):
            d = 0.22
            t = tt(d)
            f = r.uniform(68, 92)
            y = np.sin(phase(f * (1 - 0.08 * t / d))) * np.sin(np.pi * t / d) ** 1.5
            y += 0.4 * np.sin(2 * phase(f)) * np.sin(np.pi * t / d) ** 2
            y = lp(y + 0.05 * bp(r.standard_normal(len(t)), 150, 600, 1), 400, 2)
            place(out, pan(y, r.uniform(-0.7, 0.7)), r.uniform(0, 0.15) + k * r.uniform(0.25, 0.32), r.uniform(0.5, 1.0))
    return out


def pecks(dur, r, rate=7.0):
    out = np.zeros((2, ns(dur + 0.2)))
    tm = 0.0
    while tm < dur:
        for j in range(r.integers(2, 5)):
            d = 0.04
            t = tt(d)
            c = bp(r.standard_normal(len(t)), 1800, 7000, 1) * np.exp(-t / 0.006)
            place(out, pan(c, r.uniform(-0.8, 0.8)), tm + j * 0.035, r.uniform(0.3, 1.0))
        tm += r.exponential(1 / rate)
    return fades(out, 0.1, 0.3)


def ting(r, f=3520, dur=1.0):
    y = I.glock(f, 0.7, r, dur)
    z = I.glock(f * 1.5, 0.5, r, dur * 0.6)
    y[: len(z)] += 0.4 * z[: len(y)]
    return y


def jam(r):
    """the Lewis gun jams: metal clunk, spring 'boing' wobble, then a little stars-twinkle"""
    d = 1.6
    t = tt(d)
    clunk = modal(d, [(410, 1.0, 0.06), (970, 0.7, 0.04), (1720, 0.5, 0.025), (2900, 0.3, 0.015)], r)
    clunk += bp(r.standard_normal(len(t)), 300, 5000, 1) * np.exp(-t / 0.006)
    bt = np.maximum(0, t - 0.06)
    boing = np.sin(phase(180 * (1 + 0.5 * np.exp(-bt / 0.05)) * (1 + 0.06 * np.sin(TAU * 11 * bt)))) * np.exp(-bt / 0.35) * (t > 0.06)
    y = clunk * 0.9 + boing * 0.5
    tw = np.zeros(len(t))
    for k, m in enumerate([96, 100, 103, 108, 103, 108]):
        G._place_mono(tw, I.glock(I.m2f(m), 0.35, r, 0.6), 0.25 + 0.11 * k)
    return y + tw * 0.6


def wings(r, birds=7, dur=0.7):
    out = np.zeros((2, ns(dur + 0.4)))
    for b in range(birds):
        p, t0, rate = r.uniform(-0.8, 0.8), r.uniform(0, 0.15), r.uniform(9, 13)
        k = 0
        while k / rate < dur * r.uniform(0.6, 1.0):
            d = 0.07
            t = tt(d)
            f = bp(r.standard_normal(len(t)), 350, 3500, 1) * np.sin(np.pi * t / d) ** 2 * (1 - 0.6 * k / (rate * dur))
            place(out, pan(f, p), t0 + k / rate, r.uniform(0.6, 1.0))
            k += 1
    return out


def coo(r):
    """rock pigeon: 'oo-ROO-oo' low hoots"""
    out = np.zeros(ns(1.4))
    t0 = 0
    for f, d in [(r.uniform(330, 370), 0.28), (r.uniform(400, 440), 0.42), (r.uniform(330, 360), 0.36)]:
        t = tt(d)
        env = np.sin(np.pi * t / d) ** 1.2
        y = (np.sin(phase(f * (1 + 0.03 * np.sin(TAU * 18 * t)))) + 0.25 * np.sin(2 * phase(f))) * env
        y = lp(y, 900, 2)
        G._place_mono(out, y, t0)
        t0 += d + 0.04
    return out


def thud(r, f=70, big=1.0):
    d = 0.5
    t = tt(d)
    y = np.sin(phase(f * (1 + 0.4 * np.exp(-t / 0.01)))) * np.exp(-t / 0.09) * 1.2
    y += lp(r.standard_normal(len(t)), 500, 2) * np.exp(-t / 0.03)
    return y * big


def bump(r):
    y = thud(r, 58, 1.0)
    rt = G.rattle(0.35, r, 45, np.exp(-np.linspace(0, 4, ns(0.35))), heavy=True) * 0.6
    G._place_mono(y, rt, 0.01)
    cr = G.clink(r, r.uniform(1800, 2600), 0.15) * 0.3
    G._place_mono(y, cr, 0.03)
    return y


def casings(dur, r, rate=26):
    y = np.zeros(ns(dur + 0.3))
    tm = 0.0
    while tm < dur:
        G._place_mono(y, G.clink(r, r.uniform(3800, 6200), 0.1, 1.2) * r.uniform(0.2, 1.0), tm)
        tm += r.exponential(1 / rate)
    return y


def coins(r):
    y = np.zeros(ns(1.2))
    for k in range(14):
        G._place_mono(y, G.clink(r, r.uniform(2800, 4800), 0.25, 1.0) * r.uniform(0.3, 1.0), abs(r.normal(0.12, 0.12)))
    return y


def outback(dur, r, golden=False, park=False):
    n = ns(dur)
    x = G.breeze(dur, r, 1.0, 0.12, 700)
    if park:
        x += pan(G.bird_chirps(dur, r, 0.5, "sparrow") * 0.06, 0.4)
    else:
        x += widen(G.crickets(dur, r, 4) * (0.010 if golden else 0.006), r, 9, 1.0)
        # magpie-like fluting phrases, distant
        x += pan(lp(G.bird_chirps(dur, r, 0.22, "blackbird"), 3500) * 0.05, r.uniform(-0.7, 0.7))
        x += pan(G.bird_chirps(dur, r, 0.3, "sparrow") * 0.025, -0.5)
    return fades(x, 0.3, 0.4)


# ================================================================ cue list
def cues():
    C = []
    R = rng(1932)
    r = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    # ---- beds
    beds = [(0.0, ts(2)[1], True, False, -30, "golden outback air: breeze, crickets, distant birds (hook)"),
            (ts(3)[0], ts(17)[1], False, False, -31, "wheatbelt day: breeze, birds, crickets (shots 3-17)"),
            (ts(18)[0] - 0.27, ts(18)[1], True, False, -30, "golden roadside: crickets louder (shot 18)"),
            (ts(19)[0] - 0.27, ts(22)[1], False, False, -31, "day bush air (shots 19-22)"),
            (ts(23)[0], ts(24)[1], False, True, -31, "city park: breeze, sparrows (shots 23-24)"),
            (ts(25)[0] - 0.27, ts(25)[1], False, False, -31, "farm air (shot 25)"),
            (ts(26)[0] - 0.27, ts(27)[1], False, True, -32, "Parliament lawn: breeze, sparrows (shots 26-27)"),
            (ts(28)[0] - 0.2, DUR, True, False, -31, "golden field air (finale)")]
    for k, (a, b, gold, park, lvl, desc) in enumerate(beds):
        add(Cue(a, f"amb{k}", desc, outback(b - a + 0.3, r(), gold, park), lvl, "bed", send=0.0))
    # ---- hook
    add(Cue(0.2, "grazing", "emus pecking in the wheat", pecks(3.6, r(), 6), -22, send=0.05))
    add(Cue(LOOKUP, "emu_boom", "a chorus of emu throat-booms as every head comes up", emu_boom(r()), -14))
    add(Cue(FLASH - 0.33, "flash", "whoosh + low hit into the white flash", widen(G.whoosh(0.75, r(), 0.33, 500, 4200, 0.9, 0.09, 0.4), r(), 12, 0.9), -12, anchor=0.0))
    # ---- arrival
    a5, b5 = ts(5)
    add(Cue(a5, "stampede", "eighty emus running in across the field", run_feet(b5 - a5 - 0.2, r(), 45, 0.8), -18, lpf=5000, send=0.2))
    add(Cue(12.6, "eating", "pecking and crunching wheat", pecks(1.3, r(), 9), -18))
    for k in range(3):
        add(Cue(14.13 + 0.07 * k, f"medal{k}", "medal glints on the farmers' chests", ting(r(), [3136, 3520, 4186][k], 0.8), -22))
    # ---- army
    a11 = ts(10)[0]
    add(Cue(a11, "truck_drive", "army truck idling then rolling (shots 10-11)", fades(engine(ts(11)[1] - a11, r(), [(0, 900), (0.5, 1500), (3.4, 1600)], 0.6), 0.3, 0.3), -22, send=0.05))
    add(Cue(21.1, "crates", "ammunition boxes creak and wobble on the tower", G.creak(1.2, r(), 90, 140, G.WOOD), -20))
    # ---- day one
    add(Cue(FIRE1[0], "burst1", "first Lewis-gun burst", burst(r(), FIRE1[1] - FIRE1[0]), -9, send=0.35))
    add(Cue(24.25, "scatter1", "emus sprint out of range", run_feet(1.3, r(), 30, 0.6), -18, lpf=4000))
    # ---- ambush + jam
    add(Cue(26.0, "drinking", "emus at the dam: water laps and pecks", fades(G.water_bed(3.6, r(), 0.4, 0.5), 0.3, 0.4), -26, "bed", send=0.0))
    add(Cue(FIRE2, "burst2", "ambush burst", burst(r(), JAM - FIRE2), -9, send=0.35))
    add(Cue(JAM, "jam", "the gun jams: clunk, spring boing, cartoon stars", jam(r()), -11))
    # ---- chase
    a16 = CHASE[0]
    add(Cue(a16 - 0.1, "truck_chase", "truck at full throttle over the bumpy paddock", fades(engine(CHASE[1] - a16 + 0.4, r(), [(0, 1700), (1.0, 2300), (5, 2500)], 1.0), 0.15, 0.3), -15, send=0.05))
    add(Cue(a16 + 0.4, "emu_run", "emus outrunning the truck", run_feet(CHASE[1] - a16 - 0.5, r(), 35, 0.6), -19))
    for k, tb in enumerate(BUMPS):
        add(Cue(tb, f"bump{k}", "truck bump: thump, rattle, chink", bump(r()), -13))
    add(Cue(34.35, "burst_wild", "wild burst from the bouncing truck", burst(r(), 0.9, 9.0, 0.03), -12, send=0.35))
    add(Cue(ts(18)[0] + 0.2, "truck_away", "truck drives off down the golden road", fades(engine(2.2, r(), [(0, 1500), (2.2, 1300)], 0.5), 0.2, 1.2), -26, lpf=2500, send=0.2))
    # ---- second try: bullets per emu
    add(Cue(ts(19)[0] + 0.1, "truck2", "truck rolls again", fades(engine(1.9, r(), [(0, 1300), (1.9, 1500)], 0.5), 0.3, 0.4), -24))
    add(Cue(41.2, "casings", "brass casings trickle off the heap", casings(1.0, r()), -18))
    add(Cue(42.76, "one_casing", "one last casing drops", G.clink(r(), 5200, 0.3, 1.3), -16))
    # ---- explanation
    add(Cue(SPLIT - 0.15, "split", "flock splits into small groups", widen(G.whoosh(0.6, r(), 0.15, 400, 2800, 0.8, 0.2, 0.3), r(), 10, 0.8), -18, anchor=0.0))
    add(Cue(LOOKOUT - 0.05, "lookout", "lookout emu pops its head up", I.pluck(I.m2f(84), 0.6, r(), 0.4, 0.8), -18))
    add(Cue(SCATTER - 0.05, "scatter", "groups scatter at once", run_feet(1.0, r(), 60, 1.0), -13))
    add(Cue(SCATTER - 0.2, "scatter_w", "scatter whoosh", widen(G.whoosh(0.5, r(), 0.2, 600, 3500, 0.9, 0.2, 0.3), r(), 10, 0.8), -16))
    # ---- pigeons
    a23 = ts(23)[0]
    for k, tm in enumerate([a23 + 0.4, a23 + 1.5, 51.0, 53.9]):
        add(Cue(tm, f"coo{k}", "pigeons cooing", coo(r()), -22, lpf=3000))
    add(Cue(LUNGE, "lunge", "kid's shoes scuff into the lunge", G.stroll_step(r(), 1.0), -16))
    add(Cue(LUNGE + 0.08, "flutter", "pigeons flap up", wings(r(), 8, 0.7), -13))
    add(Cue(53.6, "land", "pigeons flutter down a few metres on", wings(r(), 6, 0.35) * 0.6, -18))
    # ---- bounty
    add(Cue(SACK, "sack", "sack of bounty money lands", thud(r(), 90, 1.0), -14))
    add(Cue(57.6, "coins", "coins jingle", coins(r()), -16))
    # ---- Parliament + finale
    a26 = ts(26)[0]
    add(Cue(a26 - 0.27, "flag", "flag flutter over Parliament", st(fades(G.flag_flutter(ts(27)[1] - a26 + 0.27, r()), 0.3, 0.3)), -30, "bed", send=0.0))
    add(Cue(MEDAL, "medal_final", "the medal on the emu glints", ting(r(), 4186, 1.6), -16))
    return C


# ================================================================ music (original)
M = I.m2f
# an original 8-bar tune in F major: (beat, midi, beats), 4/4
TUNE = [
    [(0, 72, 1), (1, 69, .5), (1.5, 72, .5), (2, 77, 1), (3, 76, 1)],
    [(0, 74, .5), (.5, 72, .5), (1, 69, 1), (2, 67, 2)],
    [(0, 69, 1), (1, 70, .5), (1.5, 72, .5), (2, 74, 1), (3, 70, 1)],
    [(0, 69, .5), (.5, 67, .5), (1, 65, 1), (2, 72, 2)],
    [(0, 72, 1), (1, 69, .5), (1.5, 72, .5), (2, 77, 1), (3, 76, 1)],
    [(0, 74, .5), (.5, 76, .5), (1, 77, 1), (2, 79, 2)],
    [(0, 77, 1), (1, 74, .5), (1.5, 70, .5), (2, 69, 1), (3, 67, 1)],
    [(0, 65, 3)],
]
CHORD = {"F": [53, 57, 60], "Bb": [58, 62, 65], "C": [55, 58, 60, 64], "Dm": [50, 53, 57], "Gm": [55, 58, 62], "A": [57, 61, 64]}
ROOT = {"F": (41, 48), "Bb": (46, 41), "C": (36, 43), "Dm": (38, 45), "Gm": (43, 38), "A": (45, 40)}
PROG = ["F", "C", "Bb", "F", "F", "C", "Bb", "F"]


class Track:
    def __init__(self):
        self.x = np.zeros((2, N + ns(3)))

    def add(self, y, t, p=0.0, g=1.0):
        if t < 0 or t >= DUR:
            return
        y = np.asarray(y, float)
        place(self.x, pan(y, p) if y.ndim == 1 else y, t, g)


def music():
    R = rng(1788)
    rr = lambda: rng(int(R.integers(1 << 30)))
    secs = {}

    def sec(name, a, b, fn):
        T_ = Track()
        fn(T_, a, b)
        y = T_.x[:, :N].copy()
        y[:, :ns(a)] = 0
        end = ns(b)
        y[:, end:] = 0
        secs[name] = (a, b, y)

    def oompah(T_, t, chord, q, vel=0.6, pah=True):
        lo, hi = ROOT[chord]
        T_.add(I.brass(M(lo), q * 0.8, vel, rr(), "tuba"), t, -0.1)
        T_.add(I.brass(M(hi), q * 0.8, vel * 0.85, rr(), "tuba"), t + 2 * q, -0.1)
        if pah:
            for b in (1, 3):
                for m in CHORD[chord]:
                    T_.add(I.pluck(M(m), vel * 0.45, rr(), 0.35, 0.6), t + b * q, 0.25)

    def snares(T_, t, q, vel=0.5, busy=False):
        for b in ([0, 1, 1.5, 2, 3, 3.5] if busy else [1, 3]):
            T_.add(I.snare(vel * (1.0 if b % 1 == 0 else 0.6), rr()), t + b * q, 0.15)

    def melody(T_, t, bars, q, fn="fife", vel=0.6, tr=0, p=-0.2):
        for k, bar in enumerate(bars):
            for (bt, m, d) in TUNE[bar]:
                f = M(m + tr)
                y = I.fife(f, d * q * 0.92, vel, rr()) if fn == "fife" else I.glock(f, vel, rr(), 1.2) if fn == "glock" else I.vibes(f, vel, rr(), 1.4)
                T_.add(y, t + k * 4 * q + bt * q, p)

    # hook: pizzicato ostinato, a stab on "The birds won", out before the flash
    def hook(T_, a, b):
        q = 0.5
        for k in range(9):
            m = [41, 48, 45, 48][k % 4]
            T_.add(I.pluck(M(m + 12), 0.55, rr(), 0.5, 0.4), 0.3 + k * q, 0.2)
        T_.add(I.timpani(M(41), 0.5, rr()), 3.85)
        for m in [53, 57, 60, 65]:
            T_.add(I.brass(M(m), 0.35, 0.8, rr(), "stab"), 4.84, 0.0, 0.6)
        T_.add(I.cymbal(0.4, rr(), 1.6), 4.84)
    sec("hook", 0.0, FLASH, hook)

    # march: two bars of oompah, then the tune bars 1-7, snare roll into the first shot of gunfire
    def march(T_, a, b):
        q = 0.5
        t0 = a
        for k in range(2):
            oompah(T_, t0 + 4 * q * k, "F", q, 0.55)
            snares(T_, t0 + 4 * q * k, q, 0.35)
        tm = t0 + 8 * q
        for k in range(7):
            oompah(T_, tm + 4 * q * k, PROG[k], q, 0.6)
            snares(T_, tm + 4 * q * k, q, 0.4, busy=k % 2 == 1)
        melody(T_, tm, range(7), q, "fife", 0.55)
        melody(T_, tm + 8 * q, range(2, 7), q, "glock", 0.25, 12, 0.3)
        for k, (tt_, v) in enumerate(I.snare_roll(22.0, 22.55, 0.3, 0.9, rr())):
            T_.add(I.snare(v, rr(), buzz=True), tt_, 0.15)
        T_.add(I.cymbal(0.6, rr(), 1.8), 22.6)
    sec("march", FLASH + 0.05, 22.75, march)

    # tension: timpani pulse in D minor, pizzicato ostinato, a pad swelling to the jam, then a dead stop
    def tension(T_, a, b):
        q = 0.42
        k = 0
        t = a
        while t < JAM - 0.05:
            T_.add(I.timpani(M(38 if (k // 4) % 2 == 0 else 45), 0.45 + 0.25 * (t - a) / (JAM - a), rr(), 1.2), t)
            T_.add(I.pluck(M([62, 65, 69, 65][k % 4]), 0.4, rr(), 0.4, 0.5), t + q / 2, 0.3)
            t += q
            k += 1
        for m, tm in [(81, 24.8), (77, 24.95), (74, 25.1), (69, 25.3)]:
            T_.add(I.glock(M(m), 0.5, rr(), 1.0), tm, 0.3)
        sw = I.pad([M(50), M(57), M(62)], JAM - 25.6, 0.5, rr(), att=JAM - 25.6, rel=0.02)
        T_.add(sw, 25.6)
    sec("tension", 22.6, JAM, tension)

    # chase: fast galop - oompah at q=0.3, busy snare, tune bars 1-4 a tone up, ends at the golden cut
    def chase(T_, a, b):
        q = 0.3
        t = a
        k = 0
        while t < b - 0.2:
            ch = ["F", "C", "Bb", "F"][k % 4]
            oompah(T_, t, ch, q, 0.7)
            snares(T_, t, q, 0.5, busy=True)
            t += 4 * q
            k += 1
        melody(T_, a + 0.0, [0, 1, 2, 3], q, "fife", 0.6, 12)
        T_.add(I.cymbal(0.5, rr(), 1.2), b - 0.35)
    sec("chase", 30.95, CHASE[1], chase)

    # pull-out: four sad brass notes, the last one falls
    def sad(T_, a, b):
        for k, (m, tm, d) in enumerate([(70, 36.3, 0.45), (69, 36.85, 0.45), (68, 37.4, 0.45), (67, 37.95, 0.9)]):
            T_.add(I.brass(M(m - 12), d, 0.7, rr(), "horn", fall=-2.0 if k == 3 else 0.0), tm, -0.1)
            T_.add(I.brass(M(m - 24), d, 0.5, rr(), "tuba", fall=-2.0 if k == 3 else 0.0), tm, 0.1)
    sec("sad", 36.07, 39.3, sad)

    # second try: the march again, small and tired (glock + soft tuba), stops dead on "10 bullets"
    def tired(T_, a, b):
        q = 0.55
        t = 39.3
        for k in range(2):
            oompah(T_, t + 4 * q * k, PROG[k], q, 0.4, pah=False)
        melody(T_, t, [0, 1], q, "glock", 0.45, 0, 0.2)
        T_.add(I.brass(M(36), 0.6, 0.6, rr(), "tuba", fall=-3.0), 42.7)
    sec("tired", 39.3, 43.5, tired)

    # explanation + pigeons: curious vibes ostinato over plucked bass
    def explain(T_, a, b):
        q = 0.5
        t = a
        k = 0
        prog = ["Dm", "Gm", "C", "F", "Dm", "Gm", "A", "Dm"]
        while t < b - 0.3:
            ch = prog[(k // 4) % 8]
            T_.add(I.pluck(M(ROOT[ch][0] + 12), 0.5, rr(), 0.6, 0.35), t, -0.2)
            T_.add(I.vibes(M(CHORD[ch][k % 3] + 12), 0.35, rr(), 1.0), t + q / 2, 0.3)
            if k % 2 == 0:
                T_.add(I.brush(0.25, rr()), t + q, 0.1)
            t += q
            k += 1
        T_.add(I.glock(M(96), 0.4, rr(), 1.0), LUNGE + 0.05, 0.3)
    sec("explain", 43.55, 54.9, explain)

    # bounty: bright oompah, tune bars 5-6 on glock, a 'ta-da' into Parliament
    def bounty(T_, a, b):
        q = 0.45
        for k in range(2):
            oompah(T_, a + 4 * q * k, ["F", "C"][k], q, 0.6)
            snares(T_, a + 4 * q * k, q, 0.35)
        melody(T_, a, [4, 5], q, "glock", 0.55, 0, 0.2)
        T_.add(I.brass(M(65), 0.25, 0.7, rr(), "stab"), 58.0)
        for m in [53, 57, 60, 65]:
            T_.add(I.brass(M(m), 0.4, 0.75, rr(), "stab"), 58.25, 0.0, 0.5)
    sec("bounty", 54.8, 58.7, bounty)

    # Parliament: a slow, pompous brass chorale; a hush on "The answer", the button on "the emus"
    def parl(T_, a, b):
        chords = [(58.45, "F", 1.6), (60.1, "Bb", 1.8), (62.72, "C", 1.6)]
        for tm, ch, d in chords:
            T_.add(I.brass(M(ROOT[ch][0]), d, 0.45, rr(), "soft"), tm, -0.1)
            for m in CHORD[ch]:
                T_.add(I.brass(M(m + 12), d, 0.35, rr(), "soft"), tm, 0.15, 0.6)
        T_.add(I.timpani(M(36), 0.4, rr(), 1.5), 62.72)
        T_.add(I.timpani(M(41), 0.7, rr(), 2.0), 64.38)
        for m in [53, 57, 60, 65, 69, 72]:
            T_.add(I.brass(M(m), 1.1, 0.7, rr(), "horn"), 64.38, 0.0, 0.5)
        T_.add(I.triangle(0.6, rr(), 1.6), 64.45)
        T_.add(I.cymbal(0.35, rr(), 1.6), 64.38)
    sec("parl", 58.4, DUR, parl)
    return secs


MUSIC_TARGET = {"hook": -13, "march": -13, "tension": -14, "chase": -12, "sad": -11, "tired": -14, "explain": -15, "bounty": -13, "parl": -12}


# ================================================================ mix helpers (as the bridge mix)
def words():
    w = json.load(open(os.path.join(HERE, "..", "voice", "words.json"), encoding="utf-8"))
    return [(float(x["start"]), float(x["end"])) for x in w]


def spans(ws, merge=0.3):
    sp = []
    for s, e in ws:
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def duck(sp, depth=DUCK, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000
    nc = int(DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in sp:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr)
        env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)


def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


def main():
    t0 = time.time()
    sys.path.insert(0, STUDIO)
    from mix import limiter
    x, sr = read_wav(os.path.join(HERE, "..", "voice", "voice.wav"))
    assert sr == SR, sr
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    v = np.zeros(N)
    v[: min(N, len(v1))] = v1[:N]
    v = st(v)
    v_ref = lufs(v)
    print(f"voice {v_ref:.2f} LUFS, {len(v1) / SR:.2f} s")

    # ---------------- sfx
    C = cues()
    s = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        y = np.asarray(c.x, float)
        y = pan(y, 0.0) if y.ndim == 1 else y
        cur = momentary_max(y) if c.kind == "event" else integrated(y)
        if np.isfinite(cur):
            y = y * dbg(v_ref + c.applied - cur)
        if c.lpf:
            y = lp(y, c.lpf, 1)
        place(s, y, c.t - c.anchor)
        if c.send > 0:
            G._place_mono(send, c.send * y.mean(0), c.t - c.anchor)
    s += 0.5 * convolve_st(send, make_ir(1.4, 32, pre=0.02, hf=1.4, early=[(0.12, 0.35, -0.4), (0.2, 0.25, 0.5)]))[:, :N]
    s = hp(s, 25, 2)
    print("sfx", f"{lufs(s):.2f} LUFS", f"{time.time() - t0:.0f}s")

    # ---------------- music
    secs = music()
    m = np.zeros((2, N))
    gains = {}
    for name, (a, b, y) in secs.items():
        seg = slice(ns(a), ns(min(b, DUR)))
        Lm, Lv = integrated(y[:, seg]), integrated(v[:, seg])
        if not np.isfinite(Lv):
            Lv = v_ref
        g = Lv + MUSIC_TARGET[name] + MUSIC_DB - Lm if np.isfinite(Lm) else 0.0
        gains[name] = g
        m += y * dbg(g)
    m = m * dbg(duck(spans(words())))[None, :]
    m[:, ns(DUR - 0.4):] *= np.linspace(1, 0, N - ns(DUR - 0.4))[None, :]
    m = hp(m, 30, 2)
    print("music", f"{lufs(m):.2f} LUFS", {k: round(g, 1) for k, g in gains.items()})

    # ---------------- master
    mix0 = v + m + s
    Gm = TARGET_LUFS - lufs(mix0)
    for it in range(6):
        y, g3 = limiter(mix0 * dbg(Gm), CEIL)
        L = lufs(y)
        if abs(L - TARGET_LUFS) < 0.02:
            break
        Gm += TARGET_LUFS - L
    y = fades(y, 0.0, 0.05)
    assert y.shape == (2, N)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), v * dbg(Gm))
    write_wav(os.path.join(HERE, "stem_music.wav"), m * dbg(Gm))
    write_wav(os.path.join(HERE, "stem_sfx.wav"), s * dbg(Gm))
    I_, TP = lufs(y), true_peak(y)
    print(f"mix {I_:.2f} LUFS, TP {TP:.2f} dBTP, LRA {lra(y):.1f}, master {Gm:+.2f} dB, max GR {-20 * np.log10(g3.min()):.2f} dB")
    L = ["# The War Australia Lost to Birds - soundtrack cue sheet", "",
         "All sound is original and synthesized: the bridge short's numpy/scipy blocks (`shorts-studio/audio/`) driven by `emu_sound.py`.",
         f"Mix: voice unchanged; SFX events {SFX_DB:+.0f} dB under their naive level; music {MUSIC_DB:+.0f} dB over its section target, {DUCK:+.0f} dB under speech.",
         f"Master: {I_:.2f} LUFS integrated, {TP:.2f} dBTP, {DUR:.3f} s, 48 kHz 24-bit stereo.", "", "## SFX", "", "| t (s) | cue | level vs voice (LU) | what |", "|---|---|---|---|"]
    for c in sorted(C, key=lambda c: c.t):
        L.append(f"| {c.t:6.2f} | {c.name} | {c.applied:+.0f} ({c.kind}) | {c.desc} |")
    L += ["", "## Music", "", "| section | from | to | target vs voice (LU) |", "|---|---|---|---|"]
    for name, (a, b, _) in secs.items():
        L.append(f"| {name} | {a:.2f} | {b:.2f} | {MUSIC_TARGET[name] + MUSIC_DB:+.0f} |")
    open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    print(f"done in {time.time() - t0:.0f} s")


if __name__ == "__main__":
    main()
