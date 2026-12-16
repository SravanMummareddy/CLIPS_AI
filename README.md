# CLIPS_AI

Vertical cartoon story shorts: 2D characters in a painted 3D world, built with three.js and Remotion.

| Folder | What it holds |
|---|---|
| `shorts-studio/` | Remotion project. Scenes are in `src/videos/`, helper scripts in `scripts/`, shared audio code in `audio/`. |
| `emu-short/` | "The War Australia Lost to Birds": script and sources, voice-over, word timings, soundtrack. |
| `claude-animated-shorts/` | Git submodule: the original [cartoon-3d-short skill](https://github.com/mromidev/claude-animated-shorts). |

Rendered videos (`shorts-studio/out/`) are not in git because they are over GitHub's 100 MB file limit. Render them with the steps below.

## Setup on a Mac

Clone outside iCloud Drive: iCloud syncing can corrupt `.git` and `node_modules`.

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
ffmpeg -y -i out/emu/video.mp4 -i ../emu-short/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest out/emu/emu_war_final.mp4
python scripts/short_qa.py out/emu/emu_war_final.mp4 out/emu/qa
```

Other commands:

- Preview: `npm run studio`
- Test stills: `node scripts/stills.mjs EmuShort out/emu/test/x_ 160,1025 0.5`
- Rebuild the soundtrack: `python ../emu-short/audio/emu_sound.py`
- New voice-over: `python scripts/voice.py script.txt out_dir --voice en-AU-WilliamMultilingualNeural --rate +22%`

## Notes

- Use the exact 4/3 scale for 1440x2560. `--scale 1.3333` crashes, and `--width/--height` leaves a border around the picture.
- Don't name two files the same except for case (`emu.ts` / `Emu.tsx`); it breaks on Windows and macOS.
- Plain, no-text video is the default style. Captions are a second version.
- `src/videos/emu/captions.ts` was generated once from `emu-short/voice/words.json`; regenerate it if the voice-over changes.

## Credits

`shorts-studio/` is adapted from [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts), MIT License, Copyright (c) 2026 Mr omi. The license text is in `shorts-studio/LICENSE-claude-animated-shorts`.
