# Anti-hallucination: how citations are verified in this course

The rule for this project: **no lesson claim ships unless a reader can land on the
printed page and read the same words.** Everything below exists to enforce that.

## Three layers

### 1. Source index — `sources/*.json`
Every quotable statement is stored once, verbatim, with its location:

```json
{
  "id": "rr3-22-tip-speed",
  "ch": 3, "para": 22, "page": 25,
  "quote": "utilizing very high tip speeds (1500 ft. per sec.) and airflow such that ...",
  "use": "Fan tip speed and transonic tip Mach number"
}
```

Rolls-Royce prints **numbered paragraphs per chapter**, so `ch` + `para` is an
unambiguous anchor even when a paragraph straddles a page break (`page_span`).
`page` is the printed page number — that is what the reader jumps to.

Lessons reference these by id: `<div class="citation" data-cite="rr3-22-tip-speed"></div>`.
`tools/cite.js` renders the card and builds the deep link
`app/books/reader.html?q=<quote>#rollsroyce/33` (PDF page = book page + offset).

### 2. Structure + fidelity check — `tools/verify_lessons.py`
Run before every deploy (`npm run verify`):

- every `data-cite` resolves to a real source id
- every manifest citation has a page anchor
- quotes embedded in the lesson's JSON island match the verified source text
- **every displayed number is recomputed in Python** and compared to the page
  (tolerance 0.5%): `<span class="check" data-expr="288*12**(0.4/1.4)">585.8</span>`

A wrong figure or a drifted quote fails the build.

### 3. Page-level re-verification against the actual PDF — `tools/ingest_ebooks.py`
The strongest layer. Run it locally once the PDFs are in `app/books/`:

```bash
pip install pymupdf
python3 tools/ingest_ebooks.py              # builds sources/<book>.pages.json
python3 tools/ingest_ebooks.py --verify     # every quote must appear on its cited page
python3 tools/ingest_ebooks.py --book anderson --find "drag polar"
```

`--verify` re-extracts each page with PyMuPDF and string-matches the quote. A quote
found on page 24 but cited as page 25 fails. This is what converts "I think the
book says this" into "page 25, second paragraph, says this".

## Why Anderson is chapter-level for now

Drive's text extraction of the Anderson scan returns letter-spaced glyphs
(`A I R C R A F T`) with no page markers, so paragraph-level quotes cannot be
machine-verified from that source. The honest options were: guess page numbers
(unacceptable), or cite at chapter level until local ingest is run. Lessons use
chapter-level Anderson cites, and `sources/anderson.json` records exactly why.
Running `ingest_ebooks.py` on the real PDF unlocks page-level Anderson citations
immediately — the schema already supports them.

## Workflow for writing a new lesson

1. `python3 tools/ingest_ebooks.py --find "<phrase>"` → real page numbers.
2. Add the quote to `sources/<book>.json`.
3. Write the lesson; reference citations by id; wrap displayed numbers in `check` spans with `data-expr`.
4. `npm run verify && npm run smoke` — both must pass.
5. Read the lesson on your phone; tap one citation and confirm it lands on the right page.

## What is *not* automated

- **Meaning.** The checker proves the words and numbers on the page, not that the
  lesson's interpretation is right. That needs your judgement — which is why
  every card shows the full quote rather than a paraphrase.
- **Figure-dependent claims.** Text extraction drops diagrams. Claims about a
  figure should say "fig. 2-3" and be read on the page, not trusted from the lesson.
