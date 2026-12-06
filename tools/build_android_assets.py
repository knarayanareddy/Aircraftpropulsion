#!/usr/bin/env python3
"""Stage the static course tree into Android's generated WebView asset directory."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "android/app/src/main/assets/public"
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
for name in ("app", "lessons", "tools", "sources"):
    shutil.copytree(ROOT / name, OUT / name, ignore=shutil.ignore_patterns("__pycache__", ".DS_Store"))
(OUT / "docs").mkdir()
shutil.copy2(ROOT / "docs/CLAUDE_REVIEW_REPORT.md", OUT / "docs/CLAUDE_REVIEW_REPORT.md")
# The Android entry point is app/index.html. These root aliases keep future
# relative references to the repository's deployment redirects predictable.
(OUT / "index.html").write_text(
    '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    '<meta http-equiv="refresh" content="0;url=app/index.html">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>Aircraft Propulsion</title></head><body>'
    '<p><a href="app/index.html">Open Aircraft Propulsion</a></p></body></html>\n',
    encoding="utf-8",
)
print(f"Staged Android WebView assets at {OUT.relative_to(ROOT)}")
