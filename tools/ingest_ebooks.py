#!/usr/bin/env python3
"""
ingest_ebooks.py — build page-anchored, verified source indexes from the PDFs.

Why this exists: Google Drive's text extraction returns head+tail windows with no
page markers, and Anderson's scan comes out letter-spaced. Running this locally on
the actual PDFs gives true per-page text, which is what page-level citations need.

Usage:
  python3 tools/ingest_ebooks.py                  # both books, if PDFs are present
  python3 tools/ingest_ebooks.py --book anderson
  python3 tools/ingest_ebooks.py --book anderson --find "drag polar" --context 3
  python3 tools/ingest_ebooks.py --verify         # re-check every quote in sources/*.json

Requires: pip install pymupdf
"""

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOKS_DIR = ROOT / "app" / "books"
SOURCES = ROOT / "sources"

BOOKS = {
    "rollsroyce": {"file": "rollsroyce.pdf", "offset": 8},
    "anderson": {"file": "anderson.pdf", "offset": 15},
}

GREEN, RED, YELLOW, DIM, RST = "\033[92m", "\033[91m", "\033[93m", "\033[2m", "\033[0m"


def norm(s: str) -> str:
    s = (s.replace("\u2019", "'").replace("\u2018", "'")
          .replace("\u201c", '"').replace("\u201d", '"')
          .replace("\u2013", "-").replace("\u2014", "-").replace("\u00a0", " "))
    return re.sub(r"\s+", " ", s).strip().lower()


def open_pdf(path: Path):
    try:
        import fitz  # PyMuPDF
    except ImportError:
        sys.exit("PyMuPDF missing. Install it with:  pip install pymupdf")
    return fitz.open(path)


def detect_offset(doc, book: str) -> int:
    """
    Find the front-matter offset by locating the first page whose text contains
    the chapter-1 heading. Falls back to the configured default.
    """
    pattern = re.compile(r"basic mechanics", re.I) if book == "rollsroyce" else re.compile(r"the evolution of the airplane", re.I)
    for i in range(min(60, doc.page_count)):
        if pattern.search(doc[i].get_text()):
            offset = i  # 1-based printed page 1 sits on 0-based index i -> offset = i
            print(f"{DIM}  detected front-matter offset: {offset} pages{RST}")
            return offset
    print(f"{DIM}  could not detect offset, using default {BOOKS[book]['offset']}{RST}")
    return BOOKS[book]["offset"]


def build_index(book: str, limit: int = 0):
    meta = BOOKS[book]
    pdf_path = BOOKS_DIR / meta["file"]
    if not pdf_path.exists():
        print(f"{YELLOW}skip{RST} {book}: {pdf_path} not found (put the PDF in app/books/)")
        return
    doc = open_pdf(pdf_path)
    offset = detect_offset(doc, book)
    pages = []
    n = doc.page_count if not limit else min(limit, doc.page_count)
    for i in range(n):
        text = doc[i].get_text("text").strip()
        if book == "anderson":
            # repair the letter-spaced scan: "A I R C R A F T" -> "AIRCRAFT"
            text = re.sub(r"(?<=\S) (?=\S\b)", "", text) if text.count(" ") > len(text) / 4 else text
        pages.append({
            "pdf_page": i + 1,
            "book_page": i + 1 - offset,
            "chars": len(text),
            "text": text,
        })
    out = {
        "book": book,
        "title": json.loads((SOURCES / f"{book}.json").read_text())["title"] if (SOURCES / f"{book}.json").exists() else book,
        "pdf_offset": offset,
        "pages": pages,
    }
    dest = SOURCES / f"{book}.pages.json"
    dest.write_text(json.dumps(out, ensure_ascii=False))
    empty = sum(1 for p in pages if p["chars"] < 80)
    print(f"{GREEN}✓{RST} {book}: {len(pages)} pages -> {dest.relative_to(ROOT)} "
          f"{DIM}(offset {offset}, {empty} image-only pages){RST}")
    return out


def verify_all():
    """Check every quote in sources/*.json against the page-anchored index."""
    failures = 0
    checked = 0
    for src in sorted(SOURCES.glob("*.json")):
        if src.name.endswith(".pages.json") or src.name == "books.json":
            continue
        data = json.loads(src.read_text())
        book = data.get("book")
        index_file = SOURCES / f"{book}.pages.json"
        if not index_file.exists():
            print(f"{YELLOW}–{RST} {book}: no page index yet, run this tool on the PDF")
            continue
        index = json.loads(index_file.read_text())
        by_page = {p["book_page"]: p["text"] for p in index["pages"]}
        for q in data.get("quotes", []):
            checked += 1
            page = q.get("page")
            text = by_page.get(page)
            if text is None:
                print(f"{RED}✗{RST} {q['id']}: cited page {page} not in index")
                failures += 1
                continue
            if norm(q["quote"]) in norm(text):
                continue
            # allow the quote to straddle a page break
            nxt = by_page.get(page + 1, "")
            if norm(q["quote"]) in norm(text + " " + nxt):
                print(f"{YELLOW}~{RST} {q['id']}: matches across pages {page}–{page+1}")
                continue
            print(f"{RED}✗{RST} {q['id']}: quote not found on page {page}")
            failures += 1
    print()
    if failures:
        print(f"{RED}{failures} of {checked} quotes failed page verification.{RST}")
        sys.exit(1)
    print(f"{GREEN}All {checked} quotes verified against the PDFs.{RST}" if checked else "No quotes to verify.")


def find(book: str, needle: str, context: int):
    """Grep the page index — the tool to use when writing a new citation."""
    index_file = SOURCES / f"{book}.pages.json"
    if not index_file.exists():
        sys.exit(f"Build the index first: python3 tools/ingest_ebooks.py --book {book}")
    index = json.loads(index_file.read_text())
    hits = 0
    for p in index["pages"]:
        low = norm(p["text"])
        needle_n = norm(needle)
        pos = low.find(needle_n)
        if pos == -1:
            continue
        hits += 1
        start = max(0, pos - context * 120)
        snippet = p["text"][start:pos + len(needle) + context * 120]
        print(f"\n{YELLOW}book page {p['book_page']}{RST} (pdf {p['pdf_page']})")
        print("  …" + snippet.replace("\n", " ") + "…")
        if hits >= 8:
            print(f"\n{DIM}stopping at 8 hits{RST}")
            break
    if not hits:
        print("no matches")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--book", choices=list(BOOKS))
    ap.add_argument("--limit", type=int, default=0, help="only index the first N pages")
    ap.add_argument("--verify", action="store_true", help="verify all quotes against built indexes")
    ap.add_argument("--find", help="search the built index and print page numbers")
    ap.add_argument("--context", type=int, default=2)
    args = ap.parse_args()

    if args.verify:
        verify_all()
        return
    if args.find:
        for b in ([args.book] if args.book else BOOKS):
            find(b, args.find, args.context)
        return

    books = [args.book] if args.book else list(BOOKS)
    for b in books:
        build_index(b, args.limit)


if __name__ == "__main__":
    main()
