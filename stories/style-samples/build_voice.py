"""Voices + lip-sync data for the style samples. Run from anywhere: .venv/bin/python stories/style-samples/build_voice.py
Writes shorts-studio/public/styles/<id>.wav and shorts-studio/src/videos/styles/voice.json
(per line: seconds, word timings, and a 0..1 loudness value per video frame that drives the mouths)."""
import json, os, sys, wave
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "shorts-studio")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import voice as V

FPS = 30
NARR = ("en-AU-WilliamMultilingualNeural", "+12%")     # same narrator as the Emu War short
LINES = {
    "glide": ("At thirty-five thousand feet, the last engine stopped. The airliner was now a glider.", *NARR),
    "talk1": ("How much fuel did they give us?", "en-US-GuyNeural", "+8%"),
    "talk2": ("Twenty-two thousand, three hundred!", "en-CA-LiamNeural", "+8%"),
    "talk3": ("Kilos?", "en-US-GuyNeural", "+0%"),
    "talk4": ("Pounds.", "en-CA-LiamNeural", "-10%"),
    "map": ("They were flying to Edmonton. The fuel ran out over Red Lake. So they turned for Gimli.", *NARR),
    "graph": ("The flight needed twenty-two thousand kilos of fuel. It had less than half.", *NARR),
    "physics": ("One kilogram weighs more than two pounds. Mix them up, and things go wrong.", *NARR),
}

def envelope(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
        sr = w.getframerate()
    hop = sr // FPS
    rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
    return len(x) / sr, np.clip(rms / np.percentile(rms, 92), 0, 1).round(2).tolist()

if __name__ == "__main__":
    out = {}
    tmp = os.path.join(ROOT, "out", "styles"); os.makedirs(tmp, exist_ok=True)
    for k, (text, name, rate) in LINES.items():
        mp3, wav = os.path.join(tmp, k + ".mp3"), os.path.join(ROOT, "public", "styles", k + ".wav")
        V.tts(text, mp3, name, rate); V.to_wav(mp3, wav)
        sec, env = envelope(wav)
        out[k] = {"text": text, "sec": round(sec, 3), "words": V.align(wav, os.path.join(tmp, k + ".json")), "env": env}
        print(k, round(sec, 2), [(w["word"], w["start"]) for w in out[k]["words"]])
    json.dump(out, open(os.path.join(ROOT, "src", "videos", "styles", "voice.json"), "w"))
