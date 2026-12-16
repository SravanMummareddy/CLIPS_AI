# CLIPS_AI

Vertical cartoon story shorts: 2D characters in a painted 3D world, built with three.js and Remotion.

## Folder structure

```
CLIPS_AI/
├── stories/                  one folder per video: everything except the animation code
│   └── emu-war/              "The War Australia Lost to Birds"
│       ├── SCRIPT.md         facts, sources, script, shot ideas
│       ├── voice/            voice-over and word timings
│       └── audio/            soundtrack script, stems, final mix
├── shorts-studio/            Remotion project that draws and renders the videos
│   ├── src/videos/<name>/    animation code per video (emu, bridge)
│   ├── scripts/              voice, test stills, QA
│   ├── audio/                shared sound code
│   └── out/                  working renders (not in git)
├── finished/                 final videos ready to publish (not in git)
└── claude-animated-shorts/   git submodule: the original cartoon-3d-short skill
```

**Paper-cutout videos (current style):** the full process is in the Claude Code skill `.claude/skills/paper-cutout-video/`. Open this folder in Claude Code and ask for a new video, or type `/paper-cutout-video`. The example is `stories/gimli-glider/`; its known errors are listed in its `FACTS.md`.

Its free character voices need their own environment (about 1.3 GB, plus about 4 GB of models on first use):

```bash
python3.10 -m venv .venv-voice && .venv-voice/bin/pip install "setuptools<81" chatterbox-tts kokoro soundfile
```

On Windows the programs are in `.venv-voice/Scripts/` instead of `.venv-voice/bin/`.

Render the example from `shorts-studio/`:

```bash
npx remotion render src/index.ts Gimli ../finished/gimli-glider/gimli_glider.mp4 --codec h264 --crf 20 --gl angle
```

New video: put its script, voice and sound in `stories/<name>/` and its animation code in `shorts-studio/src/videos/<name>/`.

Rendered videos (`shorts-studio/out/` and `finished/`) are not in git because they are over GitHub's 100 MB file limit. Render them with the steps below.

## Setup on a Mac

Clone outside iCloud Drive, and that includes `Documents` and `Desktop` if they sync: full renders crashed there (`icudtl.dat not found`), and syncing can corrupt `.git` and `node_modules`.

```sh
git clone --recurse-submodules https://github.com/SravanMummareddy/CLIPS_AI.git
cd CLIPS_AI
brew install node ffmpeg python@3.10

python3.10 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

mkdir -p ~/.claude/skills/cartoon-3d-short   # makes the skill available to Claude Code
cp -R claude-animated-shorts/{SKILL.md,references,templates} ~/.claude/skills/cartoon-3d-short/

cd shorts-studio && npm ci
```

## Render the Emu War short

From `shorts-studio/`. Use `EmuShort` for the plain version or `EmuShortCaptions` for word-by-word captions.

```sh
npx remotion render src/index.ts EmuShort out/emu/video.mp4 --codec h264 --crf 16 --scale 1.3333333333333333 --gl angle
ffmpeg -y -i out/emu/video.mp4 -i ../stories/emu-war/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest ../finished/emu_war_final.mp4
python scripts/short_qa.py ../finished/emu_war_final.mp4 out/emu/qa
```

Other commands:

- Preview: `npm run studio`
- Test stills: `node scripts/stills.mjs EmuShort out/emu/test/x_ 160,1025 0.5`
- Rebuild the soundtrack: `python ../stories/emu-war/audio/emu_sound.py`
- New voice-over: `python scripts/voice.py script.txt out_dir --voice en-AU-WilliamMultilingualNeural --rate +22%`

## Notes

- Use the exact 4/3 scale for 1440x2560. `--scale 1.3333` crashes, and `--width/--height` leaves a border around the picture.
- Don't name two files the same except for case (`emu.ts` / `Emu.tsx`); it breaks on Windows and macOS.
- Plain, no-text video is the default style. Captions are a second version.
- `src/videos/emu/captions.ts` was generated once from `stories/emu-war/voice/words.json`; regenerate it if the voice-over changes.

## Credits

`shorts-studio/` is adapted from [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts), MIT License, Copyright (c) 2026 Mr omi. The license text is in `shorts-studio/LICENSE-claude-animated-shorts`.
