#!/usr/bin/env python3
"""
Download the two priority books from Google Drive into app/books/.

Requires: pip install gdown
Usage: python3 tools/download_books.py

You need the Drive file IDs (in app/books/books.json) or share links.
If the files are private to your account, gdown with --fuzzy using a
share link works: gdown "https://drive.google.com/file/d/<ID>/view"
"""
import json, subprocess, sys
from pathlib import Path

def main():
    root = Path(__file__).resolve().parent.parent
    books = json.loads((root / "app/books/books.json").read_text())["books"]
    dest = root / "app/books"
    dest.mkdir(parents=True, exist_ok=True)
    try:
        import gdown
    except ImportError:
        print("Install gdown first:  pip install gdown")
        sys.exit(1)
    for b in books:
        url = f"https://drive.google.com/uc?id={b['drive_id']}"
        out = dest / b["file"]
        if out.exists() and out.stat().st_size > 1_000_000:
            print(f"✓ {b['file']} already present ({out.stat().st_size//1_000_000} MB)")
            continue
        print(f"→ Downloading {b['title']} …")
        gdown.download(url, str(out), quiet=False)
        print(f"  saved to {out}")

if __name__ == "__main__":
    main()
