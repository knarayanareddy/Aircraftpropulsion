# Lesson-draft prompt (ebook chunk → lesson JSON)

Paste a chunk from `chunks/*.json` + this prompt into your LLM. Output must be valid JSON matching the schema, then rendered with the HTML template in `lessons/00-thrust-equation/index.html`.

```
You are drafting ONE 8-minute phone lesson on aircraft propulsion from the source chunk below.

Rules:
- ONE concept only. If the chunk covers two concepts, pick the first and note the second.
- Every number/equation must cite [book, chapter, page] from the chunk. Never invent values.
- Output JSON only, with fields:
  { "title", "hook" (1 surprising sentence + real number),
    "recall" (2 prompts), "teach" (≤120 words + 1 equation in LaTeX),
    "play" (1 slider-lab spec: variable, range, what to observe),
    "quiz" (3 MCQs, 3 options each, correct index + 1-sentence feedback),
    "flashcards" (3 front/back pairs), "source_citation" }
- Reading level: undergraduate refresher. Assume forgotten, not never-learned.
- Tone: direct, encouraging, no fluff.

SOURCE CHUNK:
<<paste chunk>>
```

## Validation checklist (before ingesting)
- [ ] Opens offline (no CDN dependency, or graceful fallback)
- [ ] < 2 MB total, works at 360px width
- [ ] All sliders/quiz/flashcards functional on touch
- [ ] Every fact cites book + page
- [ ] manifest.json present, id matches folder name
