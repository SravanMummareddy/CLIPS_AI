"""Narration -> voice.wav + words.json (word timings) for the cartoon short pipeline.

usage:
  python scripts/voice.py <script.txt> <out_dir> [--voice en-US-GuyNeural] [--rate +0%]
  python scripts/voice.py --align <voice.wav> <out_dir>      # timings only, for your own recording
  python scripts/voice.py --list                             # list English voices

voice.wav is 48 kHz mono. words.json is [{"word","start","end"}...] in seconds; hand-fix it if needed.
"""
import asyncio, json, os, subprocess, sys


def tts(text, mp3, voice, rate):
    import edge_tts
    asyncio.run(edge_tts.Communicate(text, voice, rate=rate).save(mp3))


def align(wav, out_json):
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(wav, word_timestamps=True, language="en")
    words = [{"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)}
             for s in segs for w in s.words]
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(words, f, indent=1)
    return words


def to_wav(src, wav):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "48000", wav], check=True)


def main(a):
    if a and a[0] == "--list":
        import edge_tts
        for v in asyncio.run(edge_tts.list_voices()):
            if v["Locale"].startswith("en-"):
                print(v["ShortName"], v["Gender"])
        return
    opt = lambda k, d: a[a.index(k) + 1] if k in a else d
    if a and a[0] == "--align":
        src, out = a[1], a[2]
        os.makedirs(out, exist_ok=True)
        wav = os.path.join(out, "voice.wav")
        if os.path.abspath(src) != os.path.abspath(wav):
            to_wav(src, wav)
    else:
        script, out = a[0], a[1]
        os.makedirs(out, exist_ok=True)
        text = open(script, encoding="utf-8").read().strip()
        mp3 = os.path.join(out, "voice_tts.mp3")
        tts(text, mp3, opt("--voice", "en-US-GuyNeural"), opt("--rate", "+0%"))
        wav = os.path.join(out, "voice.wav")
        to_wav(mp3, wav)
    words = align(wav, os.path.join(out, "words.json"))
    dur = words[-1]["end"] if words else 0
    print(f"{len(words)} words, {dur:.1f} s, {len(words) / max(dur, 1e-6):.2f} words/s -> {out}")


if __name__ == "__main__":
    main(sys.argv[1:])
