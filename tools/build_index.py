#!/usr/bin/env python3
"""Rebuild sources/index.json from the verified quote files.
The reader resolves citation ids against this file, so it must be regenerated
whenever sources/*.json changes. tools/verify_lessons.py checks they agree."""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
idx = {"citations": {}, "books": {}}
for f in sorted((ROOT / "sources").glob("*.json")):
    if f.name == "index.json" or f.name.endswith(".pages.json") or f.name == "page-fingerprints.json":
        continue
    d = json.loads(f.read_text())
    book = d.get("book")
    if not book:
        continue
    idx["books"][book] = {"title": d.get("title"), "author": d.get("author")}
    for q in d.get("quotes", []):
        idx["citations"][q["id"]] = {
            "book": book, "ch": q.get("ch"), "para": q.get("para"),
            "page": q.get("page"), "quote": q["quote"], "use": q.get("use"),
        }
(ROOT / "sources" / "index.json").write_text(json.dumps(idx, indent=1, ensure_ascii=False))
print(f"sources/index.json: {len(idx['citations'])} citations, {len(idx['books'])} books")
