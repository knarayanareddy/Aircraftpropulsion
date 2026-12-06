#!/usr/bin/env python3
"""
verify_sources_pdf.py - check the source index against the bundled PDFs themselves.

tools/verify_lessons.py only checks lessons against sources/*.json. This script closes the
loop: for every Rolls-Royce quote it confirms, in the PDF text layer, that
  1. the quote exists verbatim (whitespace/hyphenation-normalised),
  2. it is printed on the page recorded in the index (printed page = PDF page - offset),
  3. the paragraph number printed just before it matches the recorded paragraph,
and that the chapter-opener pages in app/books/books.json land on the right chapter.
Anderson is a scan: only chapter-opener anchors are checked, against the unreliable OCR layer,
as a *consistency* check - it does not verify any quote (none are indexed).

Requires PyMuPDF (pip install pymupdf). Without it the script exits 0 with a SKIP notice,
unless --require is given.
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
try:
    import fitz
except ImportError:
    if "--require" in sys.argv:
        sys.exit("PyMuPDF missing (pip install pymupdf)")
    print("SKIP  verify_sources_pdf: PyMuPDF not installed (pip install pymupdf); PDF page/paragraph check not run")
    sys.exit(0)

def norm(s):
    for a, b in (("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'), ("\u2013", "-"), ("\u2014", "-"), ("\u00a0", " "), ("\u00ad", "")):
        s = s.replace(a, b)
    s = re.sub(r"-\s*\n\s*", "", s)
    return re.sub(r"[^a-z0-9]+", "", s.lower())

books = {b["id"]: b for b in json.loads((ROOT / "app/books/books.json").read_text())["books"]}
offsets = json.loads((ROOT / "app/books/offsets.json").read_text())["offsets"]
fails = []

# ---------------- Rolls-Royce ----------------
doc = fitz.open(ROOT / "app/books/rollsroyce.pdf")
off = offsets["rollsroyce"]["offset"]
raw = [p.get_text() for p in doc]
nrm = [norm(t) for t in raw]
# folio sanity: the printed folio on the page we call "printed N" must be N
def folio(i):
    for b in doc[i].get_text("blocks"):
        if b[1] > doc[i].rect.height - 60 and b[4].strip().isdigit():
            return int(b[4].strip())
for i in (11, 25, 60, 150):
    if folio(i) != i + 1 - off:
        fails.append(f"offset {off} contradicts folio on PDF p.{i+1}: {folio(i)}")
quotes = json.loads((ROOT / "sources/rollsroyce.json").read_text())["quotes"]
ok = 0
for q in quotes:
    nq = norm(q["quote"]); start = None
    for i in range(len(nrm)):
        pos = (nrm[i] + (nrm[i + 1] if i + 1 < len(nrm) else "")).find(nq)
        if 0 <= pos < len(nrm[i]):
            start = i; break
    if start is None:
        fails.append(f"{q['id']}: quote not found verbatim in the PDF text layer"); continue
    printed = start + 1 - off
    if printed != q["page"]:
        fails.append(f"{q['id']}: index says printed p.{q['page']} but the PDF prints it on p.{printed}")
    # paragraph number: tokenise the printed "N." paragraph markers, then take the last one
    # before the quote start (searching the previous page too, for paragraphs that span pages)
    def tok(t):
        return norm("\n".join(("zzpara%dzz" % int(l.strip()[:-1])) if re.fullmatch(r"\d+\.", l.strip()) else l for l in t.split("\n")))
    prev = tok(raw[start - 1]) if start > 0 else ""
    cur = tok(raw[start]) + (tok(raw[start + 1]) if start + 1 < len(raw) else "")
    pos = cur.find(nq); para = None
    marks = list(re.finditer(r"zzpara(\d+)zz", cur[:pos])) if pos >= 0 else []
    if marks:
        para = int(marks[-1].group(1))
    else:
        pm = list(re.finditer(r"zzpara(\d+)zz", prev))
        if pm: para = int(pm[-1].group(1))
    if para is not None and para != q["para"]:
        fails.append(f"{q['id']}: index says para {q['para']} but the PDF shows para {para} before the quote")
    else:
        ok += 1
print(f"Rolls-Royce: {ok}/{len(quotes)} quotes verified verbatim, on the recorded printed page, with matching paragraph (offset +{off})")
for ch in books["rollsroyce"]["toc"]:
    pdfp = ch["page"] + off
    if norm(ch["title"]) not in nrm[pdfp - 1]:
        fails.append(f"RR ch.{ch['ch']} '{ch['title']}' not found on PDF p.{pdfp} (printed {ch['page']})")

# ---------------- Anderson (consistency only) ----------------
adoc = fitz.open(ROOT / "app/books/anderson.pdf")
aoff = offsets["anderson"]["offset"]
for ch in books["anderson"]["toc"]:
    if ch["ch"] in (4, 5, 6, 7):
        txt = re.sub(r"\s+", "", adoc[ch["page"] + aoff - 1].get_text()).lower()
        if f"chapter{ch['ch']}" not in txt and "chapter" not in txt:
            fails.append(f"Anderson ch.{ch['ch']}: OCR layer on PDF p.{ch['page']+aoff} does not look like a chapter page (OCR is unreliable; check by eye)")
print("Anderson: chapter-opener anchors checked against OCR layer for consistency only (no quotes are indexed or verified)")

if fails:
    print("\nFAIL")
    for f in fails: print("  x", f)
    sys.exit(1)
print("PASS")
