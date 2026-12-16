"""Voice audition: the same lines in several candidate voices, so a person can choose before anything is recorded.
  .venv-voice/bin/python .claude/skills/paper-cutout-video/scripts/audition.py <out_dir> <role> <emotion> "<reference line>" "<audition text>" <kokoro voice>[:speed] ...
The reference line sets the attitude: Chatterbox copies its tone, not only the voice. Write it in the mood you want.
Out: <role>_<n>_<voice>.mp3 and <role>_all.mp3 (each one announced by number)."""
import os, subprocess, sys, tempfile
import numpy as np, soundfile as sf, torch
if len(sys.argv) < 7: sys.exit(__doc__)
out, role, emo, ref, text, cands = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4], sys.argv[5], sys.argv[6:]
from kokoro import KPipeline
from chatterbox.tts import ChatterboxTTS
os.makedirs(out, exist_ok=True); dev = "mps" if torch.backends.mps.is_available() else "cpu"
_l = torch.load; torch.load = lambda *a, **k: _l(*a, **{**k, "map_location": torch.device(dev)})
m = ChatterboxTTS.from_pretrained(device=dev); pipes, reel = {}, []
def kok(t, v, s=1.0): return np.concatenate([np.asarray(r.audio) for r in pipes.setdefault(v[0], KPipeline(lang_code=v[0], repo_id="hexgrad/Kokoro-82M"))(t, voice=v, speed=s)])
def mp3(x, name): subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5", "-q:a", "3", os.path.join(out, name)], input=x.astype(np.float32).tobytes(), check=True)
for n, c in enumerate(cands, 1):
    v, _, sp = c.partition(":"); f = os.path.join(tempfile.gettempdir(), f"ref_{v}.wav"); sf.write(f, kok(ref, v, float(sp or 1)), 24000); torch.manual_seed(7)
    x = m.generate(text, audio_prompt_path=f, exaggeration=emo, cfg_weight=.5 if emo < .6 else .38).squeeze().cpu().numpy()
    mp3(x, f"{role}_{n}_{v}.mp3"); gap = np.zeros(12000); reel += [kok(f"Number {n}.", "af_heart"), gap, x, gap, gap]; print(n, v, f"{len(x)/24000:.1f}s", flush=True)
mp3(np.concatenate(reel), f"{role}_all.mp3")
