---
name: paper-cutout-video
description: Make a narrated, animated true-story or explainer video in this repo's paper-cutout style (Remotion), with a cast of acted voices, maps, blueprints, graphs, original music and sound effects, using only free tools. Use whenever the user asks for a new channel video, "another one like the Gimli Glider", a paper cutout video, a "small mistake, big disaster" story, a script or critique for such a video, character voices or voice auditions, or a Short cut from one. Covers topic, facts, script, voices, animation, sound, checks and delivery.
---

# Paper-cutout story video

Working example: the Gimli Glider demo (2:11). Story files in `stories/gimli-glider/`, scenes in `shorts-studio/src/videos/gimli/`, video in `finished/gimli-glider/`.
It proved the production works. An independent critique scored its visuals 7/10 but its **script 4/10 and voices 4/10**, so spend the effort there. Read `references/gimli-critique.md` before writing a script.

The people: two cousins who approve the topic, script, voices and final video. You do the rest. Explain things plainly. Free tools only unless they say otherwise.

## Stages
Stop for approval after 2, 3 and 7. A bad script costs minutes to fix on paper and an hour once animated.

### 1. Facts
`python3 .claude/skills/paper-cutout-video/scripts/new_story.py <slug>` sets up the folders.
Fill in `FACTS.md`: every claim, what the source says, a link. Go past Wikipedia to the official report when the video will be published. Collect more than the plot: names, what each person wanted, the exact mechanism of the mistake, odd details, what happened to the people afterwards. Those details are what make a script good.

### 2. Script (the part that matters most)
Write prose first, then move it into `script.py`. Length: 6-10 min for YouTube, 30-60 s for a Short, about 2 min for a demo.

Principles, each learned from a real failure:
- **Explain the mechanism, not the result.** "Nope. Pounds!" tells viewers what happened; one circled number, "Right number. Wrong airplane.", tells them why. Someone should be able to explain the mistake to a friend in one sentence.
- **Give it an owner.** Use the real names. Follow one person who wants something from the mistake to the outcome.
- **Never change who did what for a joke.** These are real people. The demo showed a fuel worker misleading a pilot who asked the right question; in reality the pilots did the sum themselves. A disclaimer doesn't fix that. Invented dialogue may add personality, but not actions, blame or facts.
- **Link scenes with "so" and "but", not "and then".** Keep a number running down on screen: distance, altitude, minutes.
- **Let character make the jokes, and protect the dangerous moments.** One deadpan "Yep." works. Three quips in a crisis say nobody is really in danger.
- **Pay it off.** The ending should change how the opening looks, and say what happened to the people.
- **Write for the ear.** Short, uneven sentences; questions; pauses. Avoid stock lines ("here's the crazy part", "just one small problem"). Exclamation marks in a few lines only, since if every line shouts, none does.
- **Flat narration starts on the page.** Mark what the speaker feels on each line; give surprises their own line with a pause before them.

Then have a separate agent critique it (the user has asked for this), giving it `FACTS.md`, the script and the checklist in `references/gimli-critique.md`. Fix, then show the user the script, the invented lines and the angle. Say how it differs from existing videos on the topic.

### 3. Voices
Two free models in `.venv-voice` (setup: `python3.10 -m venv .venv-voice && .venv-voice/bin/pip install "setuptools<81" chatterbox-tts kokoro soundfile`): Kokoro (Apache-2.0) creates each voice and Chatterbox (MIT) acts with it. Do not use edge-tts for published videos: no clear commercial permission.

Audition before recording, and let the user pick by ear. You can't hear, so never claim a voice sounds good:
`.venv-voice/bin/python .claude/skills/paper-cutout-video/scripts/audition.py finished/voice-auditions <role> <emotion> "<reference line>" "<audition text>" am_liam am_echo ...`

- **The reference line sets the personality.** Chatterbox copies its attitude. The demo's co-pilot had a shouted "Wait, wait, wait!" reference and came out arrogant.
- **Co-pilot type (user's request):** young male, warm, capable, not arrogant. Emotion about .40-.60.
- Cast voices that differ clearly in pitch and pace. Adult voices don't pass as children.
- Keep one character's emotion values close together or they sound like different people.
- Narrator: about 150-165 words a minute on important lines.

Then set `CAST` in `cast.py` and run: `cast.py`, `perform.py` (`.venv-voice`, in the background: about 30 s per line for four takes), `pick.py` (`.venv`). `pick.py` keeps the take with the right words and most pitch movement and writes `story.json`, which times everything else. Redo lines with `perform.py <id>`; force a take with `PICK`.

### 4. Scenes
Copy ideas from `acts1.tsx`, `acts2.tsx` and `Gimli.tsx`; register the composition in `src/Root.tsx`. `kit.tsx` gives `T(id)`, `E(id)` (line start and end), `at(id, "word")` (frame of a spoken word), `mouthOf`, `Sign`, jets and clouds. `people.tsx` gives `Bust` (close-up, with moods and `Arm`) and `Mini` (crowds).

- Paper is the main look. Blueprint is for how things work. Maps use `styles/FlightMap.tsx`.
- Change the shot every 2-5 s. Tie each visual to its word with `at()`.
- Everyone on screen reacts. Smiling bystanders beside a crash ruin it.
- Keep time of day, outfits and props consistent across scenes.
- Show what a trick achieves, not only that it happens.
- Captions own the bottom 130 px: keep faces, numbers and signs above y=900.
- Avoid repeating the same scene templates across videos; YouTube limits earnings on interchangeable content.

Pitfalls: mirrored (`scale(-1,1)`) filtered art turns black; `ease()` needs its start before its end, so check `at()` when a word appears twice in a line; whisper writes numbers as digits.

### 5. Sound
Write a new `sound.py` for each story, using Gimli's as the pattern: music, effects and ducking from `shorts-studio/audio`, all synthesised, nothing to license. Make quiet moments truly quiet; the contrast is what makes loud ones land.

### 6. Check, then fix
From `shorts-studio/`, with `REMOTION_TMP` set to a temp folder:
1. `npx tsc --noEmit`
2. `node scripts/stills.mjs <Comp> out/<slug>/s_ <frames> 0.33` for 2-3 frames of every scene. Look at all of them.
3. Render: `npx remotion render src/index.ts <Comp> ../finished/<slug>/<slug>.mp4 --codec h264 --crf 20 --gl angle` (about 2-5 min for 2 min of video), plus a smaller ffmpeg copy for sharing.
4. `../.venv/bin/python scripts/short_qa.py <video> out/<slug>/qa` for black or frozen frames and loudness.
5. Transcribe the final mix with faster-whisper to confirm speech is clear over the music.
6. Compare every claim on screen and in speech with `FACTS.md` again.

### 7. Deliver
Send the small copy. Say what was checked, what you can't judge (voices by ear), and what is invented. Commit only when asked. Keep the repo outside iCloud folders; Remotion's browser crashed there.

Offer `/compact` between stages on long jobs. Claude Code also compacts by itself, so keep decisions in the story folder, not only in the chat.
