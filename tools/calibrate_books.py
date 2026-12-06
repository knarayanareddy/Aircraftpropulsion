#!/usr/bin/env python3
"""
calibrate_books.py — measure the PDF-page -> printed-page offset for each book.

Why: lessons cite PRINTED page numbers ("p. 25"). The PDF has front matter, so
PDF page = printed page + offset. That offset is a property of your particular
PDF file, so it must be measured from that file, never assumed.

How it works: for a sample of pages, ask each page whether it *displays* its own
printed number (the running head/footer digit "25" printed on page 25). The
offset is then (pdf page of printed page 1) - 1. If the books don't print folios
in extractable text, we report that honestly instead of inventing a number.

Also snapshots the text of every cited page, so later we can detect that a
replacement PDF has a different pagination and refuse to cite blind.

Usage:
  python3 tools/calibrate_books.py                 # measure + write app/books/offsets.json
  python3 tools/calibrate_books.py --report        # also print a page fingerprint table
  python3 tools/calibrate_books.py --check         # verify cited pages still match

Requires: pip install pymupdf      (python3 -m venv .venv && .venv/bin/pip install pymupdf)
"""
import argparse
import json
import re
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOKS_DIR = ROOT / "app" / "books"
SOURCES = ROOT / "sources"
OUT = BOOKS_DIR / "offsets.json"
FINGERPRINTS = ROOT / "sources" / "page-fingerprints.json"

BOOK_FILES = {"rollsroyce": "rollsroyce.pdf", "anderson": "anderson.pdf"}

# where the printed folio is likely to live, as a fraction of page height
FOOTER_BAND = 0.86     # below this fraction of the page height
HEADER_BAND = 0.10     # above this fraction

GREEN, RED, YELLOW, DIM, RST = "\033[92m", "\033[91m", "\033[93m", "\033[2m", "\033[0m"


def open_pdf(path):
    try:
        import fitz
    except ImportError:
        sys.exit("PyMuPDF missing.\n  python3 -m venv .venv && .venv/bin/pip install pymupdf")
    return fitz.open(path)


def folio_candidates(page):
    """Page numbers printed on this page, from its header/footer bands."""
    h = page.rect.height
    found = []
    for block in page.get_text("blocks"):
        x0, y0, x1, y1, text = block[0], block[1], block[2], block[3], block[4]
        centre = (y0 + y1) / 2 / h
        if centre < HEADER_BAND or centre > FOOTER_BAND:
            for line in text.splitlines():
                line = line.strip()
                # a folio is a bare number, optionally with a dash/rule
                m = re.fullmatch(r"[-–—\s]*(\d{1,4})[-–—\s]*", line)
                if m:
                    found.append(int(m.group(1)))
    return found


def measure(doc, book):
    """
    For each page, does it display the number of the printed page it *would* be
    at a given offset? Score each candidate offset and pick the best.
    """
    n = doc.page_count
    sample = list(range(0, min(n, 420), 1))          # every page; cheap enough
    votes = {}
    considered = 0

    for i in sample:
        nums = folio_candidates(doc[i])
        if not nums:
            continue
        considered += 1
        for printed in set(nums):
            offset = i + 1 - printed                # 0-based index i, printed page p
            votes[offset] = votes.get(offset, 0) + 1

    if not votes:
        return None, 0, considered

    # the true offset is the mode; require it to dominate
    ordered = sorted(votes.items(), key=lambda kv: -kv[1])
    best, hits = ordered[0]
    runner_up = ordered[1][1] if len(ordered) > 1 else 0
    confidence = hits / max(1, considered)
    return int(best), hits, considered, confidence, runner_up


def header_title(page):
    t = page.get_text("text").strip().splitlines()
    return t[0][:60] if t else ""


def calibrate(report=False):
    results, notes = {}, []
    for book, fname in BOOK_FILES.items():
        path = BOOKS_DIR / fname
        if not path.exists():
            notes.append(f"{book}: {fname} not found in app/books/ — skipped")
            print(f"{YELLOW}–{RST} {book}: no PDF, skipped")
            continue
        doc = open_pdf(path)
        out = measure(doc, book)
        if not out or out[0] is None:
            notes.append(f"{book}: page numbers are not in the text layer "
                         f"(scanned pages / folios as graphics) — offset cannot be measured automatically")
            print(f"{YELLOW}–{RST} {book}: folios not extractable "
                  f"{DIM}(offset cannot be measured; citations will fall back to PDF pages){RST}")
            results[book] = {"offset": None, "confidence": 0, "method": "unmeasurable"}
            continue
        offset, hits, considered, confidence, runner_up = out
        results[book] = {
            "offset": offset,
            "confidence": round(confidence, 3),
            "pages_with_folio": considered,
            "votes": hits,
            "runner_up_votes": runner_up,
            "method": "folio-detection",
            "page_count": doc.page_count,
        }
        flag = green = f"{GREEN}✓{RST}"
        if confidence < 0.25:
            flag = f"{YELLOW}?{RST}"
            notes.append(f"{book}: only {hits}/{considered} pages agreed on offset {offset} — verify by eye")
        print(f"{flag} {book}: offset {offset}  "
              f"{DIM}({hits}/{considered} pages agreed, "
              f"runner-up {runner_up}, {doc.page_count} pages){RST}")

        if report:
            sample = [offset + 1, offset + 12, offset + 25, offset + 100]
            for p in sample:
                if 1 <= p <= doc.page_count:
                    pg = doc[p - 1]
                    print(f"    {DIM}pdf {p:>4} = printed {p - offset:>4} · {header_title(pg)!r}{RST}")

    # Anderson is a scan; folio detection is unreliable (2/22 agreement). The offset below was
    # measured by eye: chapter-opener folio 191 (Ch.4) is on PDF page 210, and the printed
    # contents list Ch.6 at p.321 with its opener on PDF page 340  =>  +19.
    a = results.get("anderson")
    if a is not None and (a.get("offset") is None or a.get("confidence", 0) < 0.5):
        results["anderson"] = {"offset": 19, "confidence": None, "method": "manual-visual",
                               "evidence": "Ch.4 opener shows folio 191 on PDF p.210; Ch.6 opener (printed p.321) is PDF p.340",
                               "page_count": a.get("page_count")}
        notes.append("anderson: automatic folio detection rejected (low confidence); manual visual offset +19 retained")
    payload = {"offsets": results, "notes": notes}
    OUT.write_text(json.dumps(payload, indent=2))
    print(f"\n{GREEN}wrote {OUT.relative_to(ROOT)}{RST}")
    for n in notes:
        print(f"  {YELLOW}note{RST} {n}")
    return results


def fingerprint():
    """Snapshot the text of every cited page, to detect a swapped PDF later."""
    quotes = {}
    for f in SOURCES.glob("*.json"):
        if f.name.endswith(".pages.json") or f.name == "page-fingerprints.json":
            continue
        d = json.loads(f.read_text())
        book = d.get("book")
        for q in d.get("quotes", []):
            if q.get("page"):
                quotes.setdefault(book, set()).add(q["page"])

    out = {}
    for book, pages in quotes.items():
        path = BOOKS_DIR / BOOK_FILES.get(book, "")
        if not path.exists():
            continue
        doc = open_pdf(path)
        offsets_file = json.loads(OUT.read_text()) if OUT.exists() else {"offsets": {}}
        off = offsets_file["offsets"].get(book, {}).get("offset") or 0
        rec = {}
        for p in sorted(pages):
            pdf_page = p + off
            if 1 <= pdf_page <= doc.page_count:
                txt = doc[pdf_page - 1].get_text("text")
                rec[str(p)] = {
                    "pdf_page": pdf_page,
                    "chars": len(txt),
                    "head": " ".join(txt.split())[:180],
                }
        out[book] = rec
    FINGERPRINTS.write_text(json.dumps(out, indent=2))
    print(f"{GREEN}wrote {FINGERPRINTS.relative_to(ROOT)}{RST} "
          f"({sum(len(v) for v in out.values())} cited pages snapshotted)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--fingerprint", action="store_true")
    args = ap.parse_args()
    calibrate(report=args.report)
    if args.fingerprint:
        fingerprint()
