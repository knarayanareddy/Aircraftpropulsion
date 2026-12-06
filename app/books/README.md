# Books folder — full-books reader

| File | Book | Repository status | Drive source |
|---|---|---|---|
| `rollsroyce.pdf` | Rolls-Royce *The Jet Engine* 5th ed. (about 21 MB) | Bundled under written redistribution permission confirmed by the project owner | Drive → `Aircraft propulsion` |
| `anderson.pdf` | Anderson *Aircraft Performance and Design* (about 23 MB) | Bundled under written redistribution permission confirmed by the project owner | Drive → `Aircraft propulsion` |

Both PDFs are available to the reader from this folder in the repository checkout and on the deployed site. The repository broadly ignores PDFs in `app/books/` and `sources/`; these two authorized books are tracked explicitly. Do not force-add other copyrighted books unless their redistribution is permitted.

**Page numbering:** Lessons cite *book* pagination (printed page numbers). The Rolls-Royce offset is approximately +8 and Anderson's is approximately +15; the reader's “Book page” toggle applies the configured offset. Anderson is an image scan whose extracted text is not reliable for quote-level verification, so its source index currently records chapter-level references only.

**Optional compression:** If making an authorized derivative, retain the original and the required attribution/rights notices. For local experiments only, Ghostscript can create a smaller PDF with `gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook -o book-small.pdf book.pdf`.
