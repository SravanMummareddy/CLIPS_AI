"""Makes one short reference clip per character with Kokoro (Apache-2.0). Chatterbox then copies that voice and adds the acting.
Run: .venv-voice/bin/python stories/gimli-glider/cast.py"""
import os, numpy as np, soundfile as sf
from kokoro import KPipeline
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "cast"); os.makedirs(OUT, exist_ok=True)
CAST = {  # kokoro voice, speed, line to act
    "narr": ("bm_fable", 1.05, "Now, you are not going to believe this! Picture it. A perfectly normal afternoon. What could possibly go wrong? Well... everything! Absolutely everything!"),
    "cap": ("am_onyx", 0.92, "Good afternoon, folks. This is your captain speaking. Nothing to worry about. We'll have you on the ground shortly. Sit back, and relax."),
    "cop": ("am_puck", 1.12, "Wait, wait, wait! Did you see that? That is not supposed to happen! Okay. Okay! Stay calm. What do we do now?"),
    "crew": ("am_adam", 1.1, "Hey there, buddy! Everything looks great from down here! You have yourself a fantastic flight, all right? See you next time!"),
    "kid": ("af_sky", 1.05, "Hey! Look at that! Wow, that is so cool! Can we go and see it? Please? Come on, let's go!"),
    "kid2": ("af_nova", 1.15, "No way! No way! Run! Come on, hurry up! We have to get out of here right now!"),
}
pipes = {}
for who, (v, speed, text) in CAST.items():
    p = pipes.setdefault(v[0], KPipeline(lang_code=v[0], repo_id="hexgrad/Kokoro-82M"))
    x = np.concatenate([np.asarray(r.audio) for r in p(text, voice=v, speed=speed)])
    sf.write(os.path.join(OUT, who + ".wav"), x, 24000); print(who, v, round(len(x) / 24000, 1), "s")
