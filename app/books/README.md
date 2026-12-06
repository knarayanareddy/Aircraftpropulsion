# Books folder — full-books reader

Place the two priority PDFs here:

| File | Book | Drive source |
|---|---|---|
| `rollsroyce.pdf` | Rolls-Royce *The Jet Engine* 5th ed. (21 MB) | Drive → `Aircraft propulsion` |
| `anderson.pdf` | Anderson *Aircraft Performance and Design* (23 MB) | Drive → `Aircraft propulsion` |

**How to get them here:**
1. In Google Drive, open the `Aircraft propulsion` folder, download both PDFs to your computer.
2. Copy them into this folder as `rollsroyce.pdf` and `anderson.pdf`.
3. Or run `python3 tools/download_books.py` (uses `gdown`, needs the Drive share links).

**Do NOT commit the PDFs to git** (44 MB, copyrighted). They are served locally / via Vercel static hosting for your personal use. Add to `.gitignore`:
```
app/books/*.pdf
sources/*.pdf
```

**Page numbering:** Lessons cite *book* pagination (printed page numbers). PDFs include front matter, so PDF page ≠ book page. After ingest, `tools/ingest_ebooks.py` prints the offset for each book. The reader has a "Book page" toggle that applies the offset automatically.

**Compression (optional, saves ~50%):** `gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook -o rollsroyce-small.pdf rollsroyce.pdf`
