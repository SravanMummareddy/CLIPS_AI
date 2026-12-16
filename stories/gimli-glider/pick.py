"""Scores the takes (right words first, then pitch movement), trims them, and writes the picture/sound timeline.
Run: .venv/bin/python stories/gimli-glider/pick.py
Out: shorts-studio/public/gimli/<id>.wav, shorts-studio/src/videos/gimli/story.json. Force a take with PICK below."""
import os, sys, glob, json, re, difflib, subprocess
import numpy as np
from faster_whisper import WhisperModel
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script import LINES, TAIL
ST = os.path.join(HERE, "..", "..", "shorts-studio"); PUB = os.path.join(ST, "public", "gimli"); SRC = os.path.join(ST, "src", "videos", "gimli")
os.makedirs(PUB, exist_ok=True); os.makedirs(SRC, exist_ok=True)
SR, FPS, PICK = 48000, 30, {}
NUM = [("twenty-two thousand three hundred", "22300"), ("forty-one thousand", "41000"), ("sixty-nine", "69"), ("nineteen eighty-three", "1983"), ("twenty-five", "25"), ("one", "1"), ("two", "2")]
def norm(s):
    s = re.sub(r"[^a-z0-9 \-]", "", s.lower().replace("—", " "))
    for a, b in NUM: s = re.sub(rf"\b{a}\b", b, s)
    return s.replace("-", " ").split()
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)
def trim(x):
    h = SR // 100; e = np.array([np.sqrt(np.mean(x[i:i+h]**2)) for i in range(0, len(x)-h, h)]); on = np.where(e > 0.03 * e.max())[0]
    a, b = max(0, on[0]*h - SR//50), min(len(x), on[-1]*h + SR//10); y = x[a:b].copy(); k = SR//200; y[:k] *= np.linspace(0,1,k); y[-k*4:] *= np.linspace(1,0,k*4); return y
def pitch_sd(x):  # semitone spread of the voiced frames
    y = x[::4]; sr = SR//4; n = int(.04*sr); f = []
    for i in range(0, len(y)-n*2, n//2):
        w = y[i:i+n*2] * np.hanning(n*2)
        if np.sqrt(np.mean(w**2)) < 0.15*np.sqrt(np.mean(y**2)): continue
        ac = np.correlate(w, w, "full")[n*2-1:]; lo, hi = sr//450, sr//70; k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.45*ac[0]: f.append(12*np.log2(sr/k/100))
    return float(np.percentile(f, 90) - np.percentile(f, 10)) if len(f) > 5 else 0.0
if __name__ == "__main__":
    model = WhisperModel("small.en", device="cpu", compute_type="int8"); t = 0.0; out = []
    for id_, who, gap, emo, text in LINES:
        best = []
        for p in sorted(glob.glob(os.path.join(HERE, "takes", id_ + "_*.wav"))):
            x = trim(load(p))
            y16 = np.interp(np.arange(0, len(x), 3), np.arange(len(x)), x).astype(np.float32)
            ws = [w for s in model.transcribe(y16, word_timestamps=True, language="en")[0] for w in s.words]
            heard = " ".join(w.word.strip() for w in ws); acc = difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio()
            wps = len(text.split()) / (len(x)/SR); sd = pitch_sd(x)
            score = 10*acc + 0.12*min(sd, 12) - 1.2*max(0, 1.9-wps) - 1.0*max(0, wps-4.2)
            if id_ in PICK: score = 99 if p.endswith(f"_{PICK[id_]}.wav") else 0
            best.append((score, acc, sd, wps, p, x, ws, heard))
        s, acc, sd, wps, p, x, ws, heard = max(best, key=lambda b: b[0])
        x = x * (0.1 / np.sqrt(np.mean(x[np.abs(x) > 0.02*np.abs(x).max()]**2))); x = np.tanh(x*1.1)/1.1   # even loudness, soft peaks
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", os.path.join(PUB, id_ + ".wav")], input=x.astype(np.float32).tobytes(), check=True)
        h = SR//FPS; e = np.array([np.sqrt(np.mean(x[i:i+h]**2)) for i in range(0, len(x), h)]); env = np.clip(e/np.percentile(e, 92), 0, 1).round(2).tolist()
        t += gap; out.append(dict(id=id_, who=who, text=text, at=round(t, 3), sec=round(len(x)/SR, 3), env=env, words=[[w.word.strip(), round(float(w.start), 2), round(float(w.end), 2)] for w in ws]))
        t += len(x)/SR
        print(f"{id_:7}{out[-1]['at']:7.2f}s {len(x)/SR:5.2f}s acc {acc:.2f} pitch {sd:4.1f} wps {wps:.1f} {os.path.basename(p)}" + ("" if acc > .97 else f"  HEARD: {heard}"))
    json.dump({"frames": int(round((t + TAIL)*FPS)), "lines": out}, open(os.path.join(SRC, "story.json"), "w")); print("total", round(t + TAIL, 1), "s")
