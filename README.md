# Aircraft Propulsion — Phone Refresher

A self-paced, phone-first PWA for re-learning aircraft propulsion, built on your own
ebooks. Every claim in a lesson links to the **printed page** of the source book, and a
Python verifier proves the quote and the numbers match before anything ships.

**Live entry point:** `app/index.html` (Vercel redirects `/` there).

---

## What's built

| Piece | Path | What it does |
|---|---|---|
| Library / home | `app/index.html` | Published lessons, reading progress, review queue, install-to-home-screen |
| **Full-books reader** | `app/reader.html` | pdf.js viewer for the complete Rolls-Royce + Anderson PDFs, hash-routed (`#book/page`), chapter jump list |
| Citation layer | `tools/cite.js`, `tools/cite.css` | Renders verified quote cards; **Open page ↗** deep-links to the exact PDF page and shows the quote above it |
| Module A lessons | `lessons/00…03` | Interactive lessons: recall, sliders/canvas, step-by-step worked problems, quizzes, flashcards |
| Source index | `sources/*.json` | Verbatim quotes with chapter, **paragraph number**, printed page |
| Verifier | `tools/verify_lessons.py` | Fails the build if a citation doesn't resolve or a displayed number is wrong |
| Page ingest | `tools/ingest_ebooks.py` | PyMuPDF: true page-anchored text, quote→page verification, `--find` search |
| PWA shell | `app/sw.js`, `app/manifest.webmanifest`, `app/icon.svg` | Offline caching, home-screen install |
| Smoke test | `tools/smoke_test.mjs` | Executes the real page JS in jsdom and asserts citations/quiz/steps work |
| Reference kit | `reference/besluitlens/` | Vendored external archive (BesluitLens prototype kit). Unrelated to the app; not built or deployed — see its `README.md` |

## Quick start

```bash
# 1. Rolls-Royce The Jet Engine and Anderson Aircraft Performance and Design
#    are bundled under written redistribution permission confirmed by the project owner.
#    For private Drive access: python3 tools/download_books.py (pip install gdown).

# 2. Serve it
python3 -m http.server 8080
#    open http://localhost:8080/app/index.html

# 3. Verify everything still holds
npm install                        # jsdom for the smoke test
pip install pymupdf                # optional: enables the PDF page/quote check
npm run check                      # lessons + PDF quotes + models + shock relations + smoke tests
```

On Android: open the site in Chrome → ⋮ → **Add to Home screen**.

## The citation contract

Lessons cite **printed page numbers**. A citation renders as:

```
Rolls-Royce · Ch. 3 · ¶22 · p. 25        [Open page ↗]
"utilizing very high tip speeds (1500 ft. per sec.) ..."
✓ verbatim text, book page 25 (¶22)
```

Tap **Open page ↗** → the reader opens at PDF page `book page + offset` and pins the
quote at the top. Rolls-Royce prints numbered paragraphs, so ¶22 is a stable anchor
even when a paragraph spans a page break.

Never edit a lesson to match a guess. If the book disagrees with the lesson, the
lesson is wrong. See `docs/VERIFICATION.md`.

## Adding a lesson

1. `python3 tools/ingest_ebooks.py --find "compressor surge"` → real page numbers
2. Add the verbatim quote to `sources/rollsroyce.json`
3. Copy `lessons/_template/` → `lessons/NN-slug/`
4. Reference quotes with `<div class="citation" data-cite="id"></div>`
5. Wrap every displayed computed number in
   `<span class="check" data-expr="...">value</span>`
6. `python3 tools/verify_lessons.py && node tools/smoke_test.mjs`

## Roadmap

- **Module A — Foundations: complete** (00 thrust, 01 energy, 02 mass flow, 03 compressible flow)
- Module B — air-breathing engines (04 Brayton → 05 turbojet → 06 core components → 07 turbofan → 08 turboprop/turboshaft → 09 ramjet; scramjet remains a separately sourced extension)
- Module C — **Lesson 10: intakes & shocks** (published); nozzles and propellers follow
- Module D — performance & sizing (Anderson Ch.5–7)
- Module E — electric / hybrid / distributed propulsion
- Module F — capstone: size a turbofan, compare architectures

Full map: `curriculum.json`. Design rationale: `docs/DESIGN.md`.
