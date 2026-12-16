"""Start a new paper-cutout video from the Gimli Glider code. Run from the repo root:
  python3 .claude/skills/paper-cutout-video/scripts/new_story.py <slug>
Copies only the reusable parts (voice tools, timing kit, people). Scenes and music are written fresh for each story."""
import re, sys
from pathlib import Path
slug = sys.argv[1] if len(sys.argv) == 2 else sys.exit(__doc__)
if not re.fullmatch(r"[a-z][a-z0-9-]*", slug): sys.exit("slug: lowercase letters, numbers and hyphens only")
root = Path(__file__).resolve().parents[4]; src = root / "stories/gimli-glider"; code = root / "shorts-studio/src/videos/gimli"
out, vid = root / "stories" / slug, root / "shorts-studio/src/videos" / slug
if out.exists() or vid.exists(): sys.exit(f"{slug} already exists, nothing changed")
out.mkdir(parents=True); vid.mkdir(parents=True)
for f in ("cast.py", "perform.py", "pick.py"):
    (out / f).write_text((src / f).read_text().replace("stories/gimli-glider", f"stories/{slug}").replace('"gimli"', f'"{slug}"').replace("videos/gimli", f"videos/{slug}").replace("public/gimli", f"public/{slug}"))
for f in ("kit.tsx", "people.tsx"): (vid / f).write_text((code / f).read_text())
(out / "script.py").write_text('"""One row per spoken line: (id, speaker, gap in seconds before it, emotion 0.3 calm .. 1.0 wild, text)"""\nLINES = [\n    ("hook1", "narr", 0.7, .60, "Write me."),\n]\nTAIL = 3.2   # seconds after the last line\n')
(out / "FACTS.md").write_text("# Facts and what is invented\n\nSource:\n\n| In the video | Source says | Link |\n|---|---|---|\n\n**Invented:**\n")
print(f"created {out.relative_to(root)} and {vid.relative_to(root)}")
