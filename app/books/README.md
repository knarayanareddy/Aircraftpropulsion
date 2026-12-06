# Books folder — full-books reader

| File | Book | Repository status | Drive source |
|---|---|---|---|
| `rollsroyce.pdf` | Rolls-Royce *The Jet Engine* 5th ed. (about 21 MB) | Bundled under written redistribution permission confirmed by the project owner | Drive → `Aircraft propulsion` |
| `anderson.pdf` | Anderson *Aircraft Performance and Design* (about 23 MB) | Not bundled; keep local unless its redistribution rights are confirmed | Drive → `Aircraft propulsion` |

The reader uses the Rolls-Royce PDF from this folder in the repository checkout and on the deployed site. For private/local access to Anderson, place it here as `anderson.pdf`, or run `python3 tools/download_books.py` after installing `gdown` and configuring Drive access.

The repository broadly ignores PDFs in `app/books/` and `sources/`; the authorized Rolls-Royce file is tracked explicitly. Do not force-add other copyrighted books unless their redistribution is permitted.

**Page numbering:** Lessons cite *book* pagination (printed page numbers). PDFs include front matter, so PDF page ≠ book page. The Rolls-Royce offset is approximately +8; the reader's “Book page” toggle applies the configured offset.

**Optional compression:** If making an authorized derivative, retain the original and the required attribution/rights notices. For local experiments only, Ghostscript can create a smaller PDF with `gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook -o rollsroyce-small.pdf rollsroyce.pdf`.
