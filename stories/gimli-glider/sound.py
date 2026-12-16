"""Original score, sound effects and final mix for the Gimli Glider video. Everything is synthesised here (nothing to license).
Run after pick.py: .venv/bin/python stories/gimli-glider/sound.py   Out: shorts-studio/public/gimli/mix.wav"""
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ST = os.path.join(HERE, "..", "..", "shorts-studio"); sys.path.insert(0, os.path.join(ST, "audio"))
from dsp import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen, make_ir, convolve_st, colored, smooth_noise, modal, phase, integrated, momentary_max, true_peak, read_wav, write_wav
import sfx_gen as G, instruments as I
from mix import limiter
S = json.load(open(os.path.join(ST, "src", "videos", "gimli", "story.json"))); L = {l["id"]: l for l in S["lines"]}
DUR = S["frames"] / 30; N = ns(DUR); M = I.m2f
T = lambda i: L[i]["at"]
E = lambda i: L[i]["at"] + L[i]["sec"]
def at(i, w):   # same rule as at() in kit.tsx
    l = L[i]; h = next((x for x in l["words"] if w in x[0].lower()), None)
    return l["at"] + (h[1] if h else max(0, l["text"].lower().find(w)) / len(l["text"]) * l["sec"])
R = rng(143); r = lambda: rng(int(R.integers(1 << 30)))
sfx, send, mus = np.zeros((2, N + ns(4))), np.zeros(N + ns(4)), np.zeros((2, N + ns(6)))
VREF = -20.0
def fx(t, y, lvl, p=0.0, wet=0.12, bed=False):   # lvl: LU against the voice
    if t < 0 or t >= DUR: return
    y = np.asarray(y, float); y = pan(y, p) if y.ndim == 1 else y; c = integrated(y) if bed else momentary_max(y)
    if not np.isfinite(c): c = 20*np.log10(np.sqrt(np.mean(y**2)) + 1e-9)
    y = y * dbg(VREF + lvl - c); place(sfx, y, t)
    if wet: G._place_mono(send, wet * y.mean(0), t)

# ---------------------------------------------------------------- effects
def jet(dur, whine=1.0):
    n = ns(dur); t = np.arange(n) / SR; y = lp(colored(n, r(), 1.0), 500) * 1.3 + bp(colored(n, r(), .4), 500, 2500, 1) * .25
    for f, a in [(92, .05), (184, .03), (1480, .012), (2217, .008)]: y += whine * a * np.sin(phase(f * (1 + .004 * smooth_noise(n, r(), 1.5))))
    return widen(y, r(), 11, .7)
def spool(dur=1.6):   # an engine running down
    n = ns(dur); k = np.arange(n) / n; f = 900 * np.exp(-3.2 * k); return (np.sin(phase(f)) * .5 + .3 * np.sin(2 * phase(f)) + lp(colored(n, r(), .6), 900) * .8) * (1 - k) ** 1.4
def wind(dur, hi=900): return fades(G.breeze(dur, r(), 1.0, .3, hi), .4, .5)
def thud(f=70): t = tt(.5); return np.sin(phase(f * (1 + .5 * np.exp(-t / .012)))) * np.exp(-t / .09) * 1.2 + lp(r().standard_normal(len(t)), 600, 2) * np.exp(-t / .03)
def beep(f=880, d=.13): t = tt(d); return fades(np.sin(phase(np.full(len(t), f))) + .35 * np.sin(phase(np.full(len(t), 2 * f))), .004, .02)
def bong():
    f = 196; return modal(3.2, [(f, 1, 1.1), (f * 2.0, .6, .8), (f * 2.76, .5, .5), (f * 5.4, .25, .2), (f * .5, .5, 1.0)], r())
def blip(m): return I.pluck(M(m), .6, r(), .35, .8)
def paper(d=.25): n = ns(d); e = np.abs(smooth_noise(n, r(), 60)) * np.sin(np.pi * np.arange(n) / n); return hp(r().standard_normal(n), 1800) * e
def swish(d=.6, pk=.25): return widen(G.whoosh(d, r(), pk, 500, 3800, .9, .14, .3), r(), 10, .8)
def scribble(d): n = ns(d); t = np.arange(n) / SR; return bp(r().standard_normal(n), 1500, 5000, 1) * np.clip(np.sin(TAU * 5.5 * t + 2 * smooth_noise(n, r(), 3)), 0, 1) ** .7
def popp(): t = tt(.22); return hp(r().standard_normal(len(t)), 400) * np.exp(-t / .012) * 1.6 + np.sin(phase(150 * (1 + np.exp(-t / .01)))) * np.exp(-t / .05)
def scrape(d): n = ns(d); k = np.arange(n) / n; y = bp(r().standard_normal(n), 900, 6500, 1) * (1 + .7 * smooth_noise(n, r(), 35)) + .5 * bp(r().standard_normal(n), 180, 500, 1); return widen(y * (1 - k) ** .8, r(), 9, .6)
def screech(d): n = ns(d); k = np.arange(n) / n; f = 1150 - 350 * k + 40 * smooth_noise(n, r(), 25); return (np.sin(phase(f)) + .5 * np.sin(phase(1.51 * f)) + .6 * bp(r().standard_normal(n), 900, 2600, 1)) * np.exp(-k * 2.5)
def car(d, f0, f1):
    n = ns(d); k = np.arange(n) / n; f = np.interp(k, [0, .5, 1], [f0, f0 * .95, f1]); ph = phase(f); y = sum(a * np.sin(h * ph) for h, a in enumerate([1, .8, .6, .5, .35, .25, .2], 1)); y = np.tanh(y * 1.2) + .3 * bp(r().standard_normal(n), 200, 1800, 1)
    return np.sin(np.pi * k) ** 1.5 * np.stack([np.cos(k * 1.57), np.sin(k * 1.57)]) * y
def bell(): y = np.zeros(ns(.9)); [G._place_mono(y, modal(.5, [(2350, 1, .12), (3720, .6, .08), (5900, .3, .05)], r()), .07 * k) for k in range(5)]; return y
def boing(): t = tt(.7); return np.sin(phase(210 * (1 + .25 * np.sin(TAU * 12 * t) * np.exp(-t / .2)))) * np.exp(-t / .2)

Loff, Roff, STOP = at("out1", "stops"), at("out2", "right"), T("land2") + .4
tire, nose = at("land1", "tires"), at("land1", "nose"); td = T("land1") + .33
fx(0, fades(jet(T("hook5") - .2), .8, .15), -15, bed=True, wet=0)
w = at("hook2", "out"); fx(w - .35, swish(), -11); fx(w, thud(62), -7); fx(T("hook1") + .13, blip(67), -15); fx(at("hook1", "people") - .5, blip(72), -15)
def alarms(a, b, lvl, f=880):
    while a < b: fx(a, beep(f), lvl, .15, .2); fx(a + .16, beep(f * .75), lvl, .15, .2); a += .47
alarms(T("hook3") - .73, T("hook3") - .05, -8); alarms(E("hook3") + .02, E("hook4") + .35, -16)
fx(T("hook5") - .25, paper(.4), -13)
for t in (at("hook5", "checked"), at("hook5", "twice")): fx(t, scribble(.24), -11)
fx(at("hook5", "twice") + .18, thud(85), -8)
fx(E("hook5") + .26, thud(58), -5, wet=.4); fx(E("hook5") + .75, paper(.3), -14)
fx(T("map1") - .3, fades(jet(E("map1") - T("map1") + .4, .4), .3, .3), -24, bed=True, wet=0)
for w_, m in (("montreal", 64), ("ottawa", 67), ("edmonton", 72)): fx(at("map1", w_) - .1, blip(m), -12)
d = at("map2", "dead"); fx(T("map2"), fades(sum(beep(f, .9)[:ns(.9)] for f in (60, 120, 180)) * (.4 + .6 * (smooth_noise(ns(.9), r(), 22) > 0)), .02, .1), -17); fx(d, spool(.7), -11); fx(d, thud(90), -10)
a = T("stick1") - .23; fx(a, wind(E("stick4") - a + .4), -27, bed=True, wet=0); fx(a, fades(G.bird_chirps(E("stick4") - a, r(), .5, "sparrow"), .2, .3), -27, -.4, bed=True)
fx(at("stick1", "stick") + .2, modal(.3, [(900, 1, .03), (1900, .5, .02)], r()), -11); fx(at("stick1", "math") - .2, scribble(1.7), -16)
fx(at("stick2", "good"), blip(76), -13); fx(E("stick3") + .1, boing(), -15)
p = at("math1", "pounds"); fx(T("math1"), scribble(.25), -11); fx(p + .1, thud(60), -4, wet=.35); fx(p + .1, paper(.15), -12)
for w_ in ("kilograms", "pounds"): fx(at("math2", w_), blip(74 if w_[0] == "k" else 62), -13)
fx(at("math2", "rest") - .2, swish(.9, .4), -15)
fx(at("math3", "half"), thud(75), -11); b = at("math3", "took"); fx(b, fades(G.bubbles(1.6, r(), 26, 220, 900), .1, .3), -14)
# engines: left dies, right dies, then nothing but wind
a = T("out1") - .47; fx(a, fades(jet(Loff - a + .25), .25, .25), -14, bed=True, wet=0); fx(Loff, fades(jet(Roff - Loff + .2, .6), .1, .2), -19, .3, bed=True, wet=0)
fx(Loff, spool(1.5), -10, -.4); fx(Roff, spool(1.7), -9, .4); fx(Roff + .73, bong(), -2, wet=.6)
a = Roff + .5; fx(a, wind(T("gim2") - a + .5, 1100), -23, bed=True, wet=0)
alarms(E("out4") + .05, E("out4") + .5, -17, 660)
for k in range(6): fx(T("out5") + .33 + k / 6, modal(.12, [(1300 - 120 * k, 1, .02), (300, .8, .02)], r()), -14)
c = T("out6"); np_ = at("out6", "no page") if at("out6", "no page") > c + .7 else at("out6", "there"); t = c
while t < np_: fx(t, paper(.2), -15, R.uniform(-.3, .3)); t += .2
fx(np_, paper(.5), -11); fx(at("luck1", "gliders") - .33, swish(.8, .3), -13); fx(at("luck1", "gliders") - .2, wind(2.2, 1600), -22, bed=True)
fx(at("gim1", "winnipeg") + .27, thud(95), -11); fx(at("gim1", "gimli") - .1, blip(79), -11)
fx(at("gim2", "long") - .2, wind(T("gim3") - at("gim2", "long") + .2, 500), -20, bed=True); fx(at("gim2", "long"), fades(G.crickets(T("gim3") - at("gim2", "long"), r(), 3), .1, .05), -22, bed=True)
# race day
a = T("gim3") + .07; b = T("race2") - .6
for k, (t, p0, f0) in enumerate([(a, 0, 190), (a + 1.2, .3, 220), (a + 2.5, 0, 175), (a + 3.7, 0, 205), (a + 4.8, 0, 230)]):
    if t < b - .3: fx(t, car(min(2.0, b - t + .3), f0, f0 * .72), -11)
fx(a, fades(G.applause(b - a + .4, r(), 50), .1, .4), -20, bed=True); fx(E("gim3") + .15, G.hurrah(r(), 190, 1.0), -12)
fx(b, wind(T("slip1") - b, 700), -24, bed=True); fx(T("race2") - .5, bell(), -13, -.2); fx(T("race2") + .2, fades(wind(T("slip1") - T("race2"), 2200) * np.linspace(0, 1, ns(T("slip1") - T("race2"))), .01, .1), -13)
fx(T("race3") - .1, bell(), -13, .2)
a = T("slip1") - .2; fx(a, wind(T("land1") - a + .4, 1800), -18, bed=True); fx(at("slip1", "sideways") - .4, swish(1.1, .45), -8)
fx(T("slip2") - .2, G.creak(E("slip3") - T("slip2") + .5, r(), 60, 130, G.WOOD), -15)
# landing
fx(td, thud(48), -2, wet=.3); fx(td, screech(.5), -10); fx(td + .02, fades(lp(colored(ns(STOP - td), r(), 1), 420) * np.linspace(1, .05, ns(STOP - td)), .02, .1), -9, bed=True)
fx(tire, popp(), -2, -.3, .3); fx(tire + .27, popp(), -2, .3, .3); fx(nose + .38, thud(42), -1, wet=.35); fx(nose + .4, scrape(STOP - nose - .4), -8)
fx(STOP, fades(G.breeze(T("land3") - STOP + .3, r(), 1, .15, 500), .2, .2), -25, bed=True); fx(STOP + .1, modal(.5, [(620, 1, .08), (1330, .5, .05)], r()), -17)
a = at("land3", "survived"); fx(a, fades(G.applause(T("end1") - a + .5, r(), 70), .15, .5), -11, bed=True)
for k in range(3): fx(a + .25 + .22 * k, G.hurrah(r(), [150, 210, 270][k], 1.0), -12, [-.5, 0, .5][k])
fx(T("end1") - .3, fades(jet(E("end1") - T("end1") + .4, .5), .2, .3), -22, bed=True, wet=0)
t = at("end1", "flew")
while t < E("end1") - .1: fx(t, modal(.05, [(2600, 1, .008)], r()), -19); t += .12
fx(T("end2") - .3, paper(.3), -14); fx(at("end3", "kilos"), blip(72), -13); fx(at("end3", "pounds"), blip(79), -13); fx(E("end3") + .47, thud(55), -5, wet=.4)
for t in (E("hook5") + .26, T("map1") - .4, T("stick1") - .23, T("math3") - .17, T("out1") - .47, T("gim1") - .27, T("end1") - .33): fx(t - .25, paper(.5), -10); fx(t - .27, swish(.55, .25), -13)

# ---------------------------------------------------------------- score (one little motif: C E G - A G, "ki-lo or pounds")
MOT = [(0, 72, .5), (.5, 76, .5), (1, 79, 1), (2, 81, .5), (2.5, 79, 1.2)]
CH = {"C": [48, 55, 64, 67], "F": [41, 53, 65, 69], "G": [43, 55, 62, 71], "Am": [45, 57, 64, 72], "Dm": [38, 50, 65, 69], "E": [40, 52, 64, 68], "Fm": [41, 53, 65, 68]}
def sec(a, b, lvl, fn, fin=.02, fout=.15):
    x = np.zeros((2, ns(b - a) + ns(4)))
    def add(t, y, p=0.0, g=1.0):
        if 0 <= t < b - a: y = np.asarray(y, float); place(x, pan(y, p) if y.ndim == 1 else y, t, g)
    fn(add, b - a); x = fades(x[:, :ns(b - a)], fin, fout); c = integrated(x); x *= dbg(VREF + lvl - c) if np.isfinite(c) else 0; place(mus, x, a)
def motif(add, t, q, inst, tr=0, g=1.0, p=0.2):
    for b_, m, d_ in MOT: add(t + b_ * q, inst(m + tr, d_ * q), p, g)
glock = lambda m, d_: I.glock(M(m), .5, r(), 1.2); vib = lambda m, d_: I.vibes(M(m), .5, r(), 1.4); fife = lambda m, d_: I.fife(M(m), d_ * .95, .55, r()); horn = lambda m, d_: I.brass(M(m - 12), d_, .6, r(), "horn")
def groove(prog, q, bright=1.0, drums=True, lead=vib):
    def f(add, d_):
        k = 0; t = 0.0
        while t < d_ - .05:
            c = CH[prog[(k // 4) % len(prog)]]; add(t, I.pluck(M(c[0]), .6, r(), .6, .35), -.15)
            add(t + q / 2, I.pluck(M(c[2 + (k % 2)]), .38 * bright, r(), .35, .6), .3)
            if drums and k % 2: add(t, I.brush(.35, r()), .1)
            if lead and k % 16 == 0: motif(add, t, q, lead, 0, .5)
            t += q; k += 1
    return f
def tense(q, root=38, rise=True, hits=True):
    def f(add, d_):
        k = 0; t = 0.0
        while t < d_ - .05:
            v = .35 + (.4 * t / d_ if rise else 0); add(t, I.pluck(M([root + 12, root + 24, root + 15, root + 24][k % 4]), v, r(), .35, .5), .25 * (-1) ** k)
            if hits and k % 4 == 0: add(t, I.timpani(M(root), v, r(), 1.2))
            t += q; k += 1
        add(0, I.pad([M(root), M(root + 7), M(root + 15)], d_, .45, r(), att=min(1.5, d_ * .6), rel=.2), 0, .5)
    return f
def stab(notes, d_=.5, v=.8): return lambda add, n: [add(0, I.brass(M(m), d_, v, r(), "stab"), (i - 1.5) * .2, .6) for i, m in enumerate(notes)] + [add(0, I.cymbal(.45, r(), 1.8)), add(0, I.timpani(M(36), .8, r(), 1.8))]
def march(q, prog, lead=fife, snare=True):
    def f(add, d_):
        k = 0; t = 0.0
        while t < d_ - .05:
            c = CH[prog[(k // 4) % len(prog)]]; add(t, I.brass(M(c[0] - (12 if c[0] > 45 else 0)), q * .8, .6, r(), "tuba"), -.1) if k % 2 == 0 else [add(t, I.pluck(M(m), .4, r(), .3, .7), .25) for m in c[1:]]
            if snare: add(t, I.snare(.35 if k % 2 == 0 else .55, r()), .12, .5); add(t + q / 2, I.snare(.25, r()), .12, .4)
            if k % 8 == 0: motif(add, t, q, lead, 0, .7, -.2)
            t += q; k += 1
    return f
w = at("hook2", "out"); sec(0, w, -15, tense(.38, 45), .3, .04); sec(w, T("hook3") - .7, -12, stab([45, 52, 60, 64], .4))
sec(T("hook5") - .2, at("hook5", "twice"), -16, tense(.3, 45, True, False), .1, .05)
def title(add, d_):
    for i, m in enumerate([48, 55, 64, 72]): add(0, I.brass(M(m), .9, .8, r(), "horn"), (i - 1.5) * .25, .55)
    add(0, I.timpani(M(36), .9, r(), 2)); add(0, I.cymbal(.6, r(), 2.2)); motif(add, .55, .32, horn, 0, .7); motif(add, .55, .32, glock, 12, .35)
    for i, m in enumerate([41, 53, 60, 69]): add(1.65, I.brass(M(m), .9, .55, r(), "horn"), (i - 1.5) * .25, .4)
sec(E("hook5") + .26, T("map1") - .1, -5, title, .005, .25)
sec(T("map1") - .1, at("map2", "dead"), -16, groove(["C", "Am", "F", "G"], .42), .05, .04)
sec(T("stick1") - .1, E("stick3") + .05, -17, groove(["C", "F", "C", "G"], .46, lead=glock), .05, .06)
sec(at("math1", "pounds") + .1, T("math2") - .05, -11, stab([43, 50, 59, 65], .3, .7))
sec(T("math2") - .05, at("math3", "took") - .1, -18, groove(["Am", "F", "Dm", "E"], .44, .8), .05, .2); sec(at("math3", "took") - .1, T("out1") - .5, -16, tense(.44, 40, True, False), .1, .3)
sec(T("out1") - .4, Roff, -17, tense(.5, 38), .2, .05)                                   # then silence: only the bong and the wind
sec(T("out5") + .1, T("out6") - .1, -19, lambda add, d_: (add(0, I.pad([M(38), M(45), M(53), M(60)], d_ - .5, .5, r(), att=1.2, rel=.5)), motif(add, d_ * .45, .55, vib, -12, .5)), .6, .5)
sec(T("out6") - .1, np_, -14, tense(.2, 43), .02, .03)
sec(T("luck1"), at("luck1", "gliders") - .3, -19, lambda add, d_: add(0, I.pad([M(48), M(55), M(64), M(71)], d_ - .2, .5, r(), att=d_ * .8, rel=.2)), .3, .1)
sec(at("luck1", "gliders") - .3, T("luck2") - .1, -11, lambda add, d_: (motif(add, 0, .3, fife, 0, .9), motif(add, 0, .3, glock, 12, .4), [add(i * .3, I.pluck(M([48, 64, 67, 64, 53, 65, 69, 65][i % 8]), .5, r(), .5, .6), .2) for i in range(int(d_ / .3) + 1)]), .01, .2)
sec(T("gim1") - .1, at("gim2", "long") - .2, -17, groove(["Am", "F", "C", "G"], .4, 1, True, horn), .1, .15)
sec(T("gim3") + .07, T("race2") - .55, -13, march(.27, ["C", "C", "F", "G"]), .005, .12)
sec(T("race2") - .3, T("race3") + .1, -19, lambda add, d_: add(0, I.pad([M(40), M(46), M(52)], d_, .5, r(), att=d_ * .9, rel=.05)), .3, .02); sec(T("race3") - .05, T("slip1") - .1, -11, march(.17, ["Dm", "E"]), .01, .08)
sec(T("slip1") - .1, T("slip3") - .12, -15, tense(.23, 45), .02, .02); sec(E("slip3") + .05, STOP, -13, tense(.2, 38), .01, .5)
def joy(add, d_):
    for i, m in enumerate([48, 55, 64, 67, 72, 76]): add(0, I.brass(M(m), 1.3, .75, r(), "horn"), (i - 2.5) * .2, .5)
    add(0, I.cymbal(.6, r(), 2.2)); add(0, I.timpani(M(36), .9, r(), 2)); motif(add, .3, .26, glock, 12, .6); motif(add, .3, .26, fife, 0, .7)
sec(at("land3", "survived"), T("end1") + .1, -8, joy, .01, .4)
sec(T("end1"), T("end3") - .25, -18, groove(["C", "Am", "F", "G"], .42, .9, True, glock), .1, .3)
sec(E("end3") + .47, DUR, -6, lambda add, d_: (stab([48, 55, 64, 72], 1.0, .8)(add, d_), motif(add, .5, .3, glock, 12, .6), motif(add, .5, .3, vib, 0, .6), add(1.65, I.pad([M(48), M(55), M(64)], .9, .4, r(), att=.1, rel=.5), 0, .5)), .005, .7)

# ---------------------------------------------------------------- mix
v = np.zeros(N)
for l in S["lines"]:
    x, sr = read_wav(os.path.join(ST, "public", "gimli", l["id"] + ".wav")); assert sr == SR; G._place_mono(v, x[0], l["at"])
v = hp(v, 70, 2); v = v + .18 * bp(v, 2500, 6000, 1); v = st(v); v *= dbg(VREF - integrated(v))
act = np.zeros(N)
for l in S["lines"]:
    for _, a, b in l["words"]: act[max(0, ns(l["at"] + a - .08)):ns(l["at"] + b + .15)] = 1
k = ns(.18); duck = np.convolve(act, np.hanning(k) / np.hanning(k).sum(), "same"); mus, sfx, send = mus[:, :N], sfx[:, :N], send[:N]
mus = hp(mus, 32, 2) * dbg(-4.0 * duck); sfx = sfx + .5 * convolve_st(send, make_ir(1.5, 32, pre=.02, hf=1.3))[:, :N]; sfx = hp(sfx, 28, 2) * dbg(-2.5 * duck)
mix = v + mus + sfx; g = -14.5 - integrated(mix)
for _ in range(6):
    y, gr = limiter(mix * dbg(g), -1.2); e = -14.5 - integrated(y)
    if abs(e) < .03: break
    g += e
y = fades(y, 0, .05); write_wav(os.path.join(ST, "public", "gimli", "mix.wav"), y)
sp = act > 0; rel = lambda z: round(20 * np.log10(np.sqrt(np.mean(z[:, sp] ** 2)) / np.sqrt(np.mean(v[:, sp] ** 2))), 1)
print(f"{DUR:.1f} s, {integrated(y):.1f} LUFS, peak {true_peak(y):.1f} dBTP, limiter max {-20 * np.log10(gr.min()):.1f} dB; under speech: music {rel(mus)} dB, effects {rel(sfx)} dB vs voice")
