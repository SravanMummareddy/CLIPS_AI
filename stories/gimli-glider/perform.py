"""Acts every line in script.py with Chatterbox (MIT), several takes each, and keeps the raw takes in takes/ (not in git).
Run: .venv-voice/bin/python stories/gimli-glider/perform.py [line ids to redo...]   then: .venv/bin/python stories/gimli-glider/pick.py"""
import os, sys, glob, torch, soundfile as sf
from chatterbox.tts import ChatterboxTTS
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script import LINES
OUT = os.path.join(HERE, "takes"); os.makedirs(OUT, exist_ok=True)
dev = "mps" if torch.backends.mps.is_available() else "cpu"
_load = torch.load; torch.load = lambda *a, **k: _load(*a, **{**k, "map_location": torch.device(dev)})
m = ChatterboxTTS.from_pretrained(device=dev)
redo, TAKES = set(sys.argv[1:]), 4
for i, (id_, who, _, emo, text) in sorted(enumerate(LINES), key=lambda x: x[1][1]):
    if redo and id_ not in redo: continue
    n0 = len(glob.glob(os.path.join(OUT, id_ + "_*.wav"))) if redo else 0
    for t in range(n0, n0 + TAKES):
        torch.manual_seed(1000 * i + t)
        # more emotion speeds speech up; a lower cfg weight slows it back down
        x = m.generate(text, audio_prompt_path=os.path.join(HERE, "cast", who + ".wav"), exaggeration=emo, cfg_weight=0.5 if emo < .6 else 0.38, temperature=0.8)
        sf.write(os.path.join(OUT, f"{id_}_{t}.wav"), x.squeeze().cpu().numpy(), m.sr)
    print(id_, "ok", flush=True)
