# Aircraft Propulsion course — review & rationale

This report accompanies the in-app **Review & rationale** tab (Library → “Review & rationale”, deep link `app/index.html#review`).
It lists what was inspected, what was found, what was changed and why, what was deliberately left alone, and exactly what was run.
Nothing here is claimed unless it was checked by running code or by reading the PDF pages; limits of the review are in §7.

## 1. Scope and evidence base

**Read in full or in substance:** `README.md`, `curriculum.json`, `app/index.html`, `app/sw.js`, `app/reader.html`, `app/books/books.json`, `app/manifest.webmanifest`, `tools/cite.js`, `tools/cite.css`, `tools/cycle.js`, `tools/turbojet.js`, `tools/ramjet.js`, `tools/verify_lessons.py`, `tools/build_index.py`, `tools/calibrate_books.py`, `tools/smoke_test.mjs`, `sources/index.json`, `sources/rollsroyce.json`, `sources/anderson.json`, `vercel.json`, every `lessons/*/manifest.json`, and the readable text of all seven published lessons (00, 01, 02, 03, 04, 05, 09) extracted with jsdom.

**Books:** `app/books/rollsroyce.pdf` (292 PDF pages) and `app/books/anderson.pdf` (599 PDF pages) were opened with PyMuPDF. Rolls-Royce has a clean text layer with printed folios; Anderson is a scan whose OCR layer is letter-spaced and error-prone. Anderson's printed contents (pp. xiii–xiv) and the Chapter 4 opener (folio 191) were rendered and **read visually**. Anderson's OCR text was used only to *locate* pages.

**Not reviewed in depth** (see §7): `tools/figures.py`, `tools/make_figures.py`, `tools/quizfigs.js` internals, `tools/flowpath.js` internals, `tools/render_figs.mjs`, `docs/figures/*.png`, `docs/figure-proof.html`, and the wording of each of the 33 quiz questions' feedback (only their *structure* is tested).

## 2. Findings, by severity

### 2.1 Critical correctness

| # | Finding | Status |
|---|---|---|
| C1 | **15 Rolls-Royce citations carried the wrong printed page.** Quote text and ¶ numbers were right; pages were not. | fixed |
| C2 | **Page offsets were wrong and the reader mis-used them.** Code assumed +8 / +15; measured +10 / +19. The reader initialised offsets to 0, `Object.assign` would have turned the offset into an object once `offsets.json` existed, and `OFFSETS_LOADED` was undeclared. Deep links therefore opened ~10 pages early. | fixed |
| C3 | Lesson 00 worked problem 2: “dropping fuel mass would underpredict momentum thrust by 0.75 kN”. Correct value is **1.5 kN** (3 kg/s × 500 m/s). The number sat in prose outside any `class="check"` span, so the verifier could not see it. | fixed |
| C4 | Lesson 03: “The pitot probe … reads T₀.” A pitot tube measures total *pressure*. | fixed |
| C5 | Anderson chapter map in `books.json`, `reader.html` and `sources/anderson.json` was wrong: “Ch.5 Static performance, p. 265” — Ch.5 is *Airplane Performance: Steady Flight* starting p. 199 (p. 265 is §5.10 Rate of Climb). Ch.2 and Ch.3 titles were also generic. | fixed |
| C6 | Lesson 04: visible text “(762.6 − 288)/0.9” — the checked value 525.7 K uses 761.1 K. Lesson 01: the Otto-cycle efficiency was described as “more complicated”; it is η = 1 − r^(1−γ), as simple. | fixed |

### 2.2 Important learning / engineering issues

| # | Finding | Status |
|---|---|---|
| L1 | `verify_lessons.py` never opened a PDF and never compared a `page` field, so C1 passed silently. README said it “proves the quote and the numbers match”. | fixed (new tooling) |
| L2 | Lessons 01–03 had no diagram, graph or canvas at all (only sliders and text). | fixed (Propulsion Lab) |
| L3 | Lesson 03 presented its own arithmetic (Mach 1.44 from *assumed* 288 K and 180 m/s) as “confirming” Rolls-Royce's “up to Mach 1.5”, and a card said “a modern fan reaches about 1.44”. Neither follows from the source. | fixed |
| L4 | Models whose boundaries were not stated next to the result: L00 sliders (ṁ, Ve, V₀ are independent but coupled in a real engine); L02 (hub ignored in “fan diameter”; BPR→0 gives 2,650 m/s, far above the ≈2,000 ft/s the book quotes for a turbojet); L05 (pₜ₅/p₀ = 3.31 exceeds the critical ratio 1.893, so “pressure-matched” implies a C-D nozzle); L09 (σd is an input independent of Mach). | fixed (caveats) |
| L5 | Lesson 00 said thrust “is largest at low flight speed” as a general statement; a ramjet (L09) has none at rest. | fixed |
| L6 | The reader loaded pdf.js from `cdnjs.cloudflare.com` → no reader offline. | fixed (vendored) |
| L7 | `npm run check` failed 62 smoke checks unless a server was manually started on :8080 (pre-existing). | fixed |
| L8 | Uncited outside facts presented as course content: “NASA cycle material” station convention (L05), Joule/Brayton naming (L04), “every gas turbine is started by an external motor” (L04), “120 kN large turbofan” (L00). | labelled as not from the course books |
| L9 | Lesson 01 reused T₃ = 1500 K, PR = 12 with two turbine property sets (T₄ = 878.7 K hot-gas vs 813.7 K cold-air) without saying so. | note added |

### 2.3 Polish

* Library stat read “n of 4” although seven lessons can complete (total was hard-coded to Module A) → now derived from the lesson list.
* Library text said to “put the PDFs in app/books/” although they are bundled → removed.
* Range sliders in L01/L02/L03/L05 etc. had no accessible name → `PropCite.labelRanges()`.
* Lesson 00 `<canvas>` had no role/label → `role="img"` + description.
* Service worker tried to `cache.put` 206 range responses (throws) and deleted any other cache on activation.
* The legacy reader `?q=` parameter was injected with `innerHTML` (XSS vector) → text nodes only.

## 3. Implemented changes (before → change → rationale → evidence → validation)

### 3.1 Citation printed pages (C1)
* **Before:** `rr2-7-heat-work … rr2-12-nozzle-thrust` (9 quotes, Ch.2 ¶7–13) at p. 12; `rr3-22-*` (4 quotes) at p. 25; `rr1-18-turbo-ramjet`, `rr1-19-mode-switch` at p. 7.
* **Change:** pages set to **14**, **26**, **8** in `sources/rollsroyce.json`; `page_span` regenerated; `sources/index.json` rebuilt; inline `citeData` and `manifest.json` pages updated in all lessons.
* **Rationale:** a citation that opens the wrong page defeats the course's “check every source against the printed page” promise.
* **Evidence:** PDF page 24 carries folio **14** and contains ¶8–¶13 (quoted text for `rr2-8-*`, `rr2-11-*`, `rr2-13-*`); PDF page 36 carries folio 26 and ¶22; PDF page 18 carries folio 8 and ¶18–19. ¶7 starts on printed p. 13 and its quoted sentence is on p. 14.
* **Validation:** new `tools/verify_sources_pdf.py` — **30/30** quotes found verbatim, on the recorded page, under the recorded ¶. Negative test: setting one page back to 12 makes it fail (`rr2-11-90pc: index says printed p.12 but the PDF prints it on p.14`) and also fails `verify_lessons.py`'s new inline/manifest consistency checks.

### 3.2 Offsets and the reader (C2, L6)
* **Measured:** `tools/calibrate_books.py` → Rolls-Royce **+10** (253/253 folio pages agree; spot check: PDF p. 11 = printed 1, p. 21 = printed 11, p. 29 = printed 19). Anderson automatic detection is unusable (2/22 agreement → bogus 231), so **+19 was measured by eye**: Ch.4 opener shows folio 191 on PDF p. 210; printed contents list Ch.6 at p. 321 and its opener is PDF p. 340.
* **Change:** committed `app/books/offsets.json`; `cite.js` and `reader.html` use +10/+19; `calibrate_books.py` keeps the manual Anderson value if automatic confidence < 0.5; the reader awaits offsets and `books.json` before computing any page, takes the TOC from `books.json`, treats the hash as a PDF page, offers a printed-page entry mode, announces status via `aria-live`, labels the canvas, and renders quote text as text. `cite.js` now writes `#book/<printed+offset>`.
* **Vendored pdf.js 3.11.174** (Apache-2.0, `app/vendor/pdfjs/`, LICENSE included) — same version the reader already pinned, so no behavioural change, no remote runtime.
* **Validation:** smoke test asserts that **every** citation hash on every lesson page equals `indexed printed page + offset` and that offsets agree across `offsets.json`, `cite.js`, `reader.html`; no CDN URL in the reader.
* **Not done:** the reader itself was not exercised in a real browser (pdf.js needs canvas/workers; jsdom cannot run it). Correctness rests on the arithmetic above and on code review.

### 3.3 Anderson source index (C5)
* **Change:** `sources/anderson.json` and `books.json` now carry the chapter titles/pages read from the printed contents: Ch.2 p. 51, Ch.3 p. 145 (turbojet §3.4 p. 162, turbofan §3.5 p. 170, turboprop §3.6 p. 178, afterburning §3.7 p. 183), Ch.4 p. 191, Ch.5 p. 199, Ch.6 p. 321. Each entry records how it was verified. **Ch.7 (p. 381) is marked “OCR text of contents only — NOT visually confirmed”.**
* **Still true:** no Anderson quote, paragraph or page-level claim is indexed. A smoke test fails if a `quotes` array appears in `sources/anderson.json`.

### 3.4 Content corrections (C3, C4, C6, L3, L4, L5, L8, L9)
| Lesson | Before | After | Evidence |
|---|---|---|---|
| 00 | “…by 0.75 kN” (unchecked prose) | `<span class="check" data-expr="3*500/1000">1.5</span>` kN | 303×500 − 300×500 = 1,500 N; `verify_models.py` asserts 1.5 |
| 00 | “Rolls-Royce opens the book with it” | “Chapter 1 of Rolls-Royce states it” | Newton's law is ¶6, after four introductory paragraphs (PDF p. 12 vs p. 11) |
| 00 | thrust “largest at low flight speed” | restricted to the fixed-ṁ/Ve picture; ramjet counter-example | L09 model: F/ṁ < 0 at low M |
| 00 | sliders with no boundary text; unlabelled canvas | model-boundary sentence + Lab link; `role="img"` canvas | — |
| 01 | Otto “more complicated” | η = 1 − r^(1−γ), “just as simple, but a different formula” (labelled textbook, not from course books) | standard Otto result |
| 01 | two T₄ values at the same PR/T₃, unexplained | note: 878.7 K (γ 1.33, cp 1150) vs 813.7 K (γ 1.4, cp 1005) | recomputed in `verify_models.py` family |
| 02 | “fan diameter” w/o hub; BPR=0 → 2,650 m/s | hub caveat; boundary vs the quoted ≈2,000 ft/s (≈610 m/s, `rr1-14-2000fps`, ¶14, p. 4) | quote verified in the PDF |
| 03 | pitot reads T₀ | stagnation-temperature probe; pitot measures total pressure | — |
| 03 | “modern fan reaches 1.44” / “confirms the claim” | quotes RR “up to Mach 1.5” (`rr3-22-tip-speed`, ¶22, p. 26); 1.44 is this lesson's arithmetic from assumed inputs; “plausibility check, not independent verification” | W = √(457² + 180²) = 491.2 m/s; a = 340.2 m/s |
| 04 | “(762.6 − 288)/0.9”; “see §4” for real compressors; Joule/Brayton aside; “every gas turbine is started …” | 761.1; §5; asides labelled as outside the course books | 288 × 30^0.2857 = 761.1 |
| 05 | “NASA cycle material” | “this lesson's own 0–2–3–4–5–8 convention … not taken from either course book” | no NASA source in the repo |
| 05 | adapted-nozzle assumption unexplained | pₜ₅/p₀ = 3.31 > 1.893 → C-D nozzle implied | 335.3/101.325 = 3.309 |
| 09 | σd slider next to a Mach sweep | boundary: σd is an input, not computed from M₀ | `tools/ramjet.js` |

### 3.5 Verification tooling (L1, L7)
* `tools/verify_sources_pdf.py` — quote, printed page and ¶ against the PDF; chapter-opener titles for Rolls-Royce; consistency-only anchors for Anderson. Skips with a notice if PyMuPDF is absent (`--require` to force).
* `tools/verify_lessons.py` — now fails if a lesson's inline `page` or manifest page ≠ the index page.
* `tools/verify_models.py` + `tools/dump_models.mjs` — independent Python re-implementation (written from the lessons' equations) compared with the **shipped JS** (`turbojet.js`, `ramjet.js`, `cycle.js`, `lab.html`) over 24 turbojet states, 96 ramjet states, Brayton/bypass/area-Mach/nozzle/thrust cases and 19 headline numbers quoted in lesson prose: **503 comparisons, all pass**. Finding: the three pre-existing models are numerically correct for their stated equations; the faults were in prose and citations, not in the solvers.
* `tools/smoke_test.mjs` — self-hosting server (no manual `npm run serve`), plus the new assertions in §5.

### 3.6 Propulsion Lab (L2) — `app/lab.html`
Four SVG simulations, each tied to existing lesson equations, with a live `<desc>`, a data-table alternative, readouts in an `aria-live` region and a “Model boundary” paragraph:
1. **Thrust & efficiency** (L00/01): required ṁ = F/(Vj−V₀) and ηp = 2V₀/(V₀+Vj) versus Vj; refuses Vj ≤ V₀.
2. **Bypass trade** (L02): Vj, ηp and full-circle capture diameter versus BPR; hatched band above the ≈610 m/s quoted turbojet jet speed.
3. **Area–Mach & choking** (L03): A/A*(M) with both branches and the M = 1 throat; converging-nozzle ṁ/ṁ_choked versus p₀/p_b with the critical ratio 1.893.
4. **Brayton sweep** (L01/04): ηth and net work versus PR, ideal (dashed) versus real (solid), both maxima marked (ideal PR ≈ 18.0, 475.8 kJ/kg; real PR ≈ 12.4, 357.2 kJ/kg — the same numbers as Lesson 04, Fig. 4.2); blank, with a message, where T₃ ≤ T₂.

Design: ideal vs. real encoded by dash pattern and direct labels (not colour alone); markers have different shapes; every control is a native `<input type=range>` with a `<label>`; no animation (so reduced-motion needs no special case); layout is single-column on phones. Colours are the lesson palette (ink #16171a, accent #a63d1f, cool #1f5f6b on #f7f4ed/#fff); contrast was **not measured** with a tool.

### 3.7 Library, Review tab, offline
* WAI-ARIA tabs (**Course**, **Review & rationale**): click, ←/→, Home/End, `#review` deep link, `hidden` panels. The Review panel contains a severity-grouped summary and links here.
* Lab card; “Save books for offline use (~43 MB)” button using the Cache API (`propulsion-books`, survives SW version bumps).
* `sw.js` v12: precaches `lab.html`, vendored pdf.js, `offsets.json`, this report; ignores non-200 responses; offline navigation falls back to the library page, other requests to a network error.
* The PDFs are deliberately **not** precached (≈43 MB): they are cached on first open or via the button.

## 4. Significant items left unchanged, and what is needed

| Item | Why deferred | Needed |
|---|---|---|
| Lessons 07–08 | Deferred at the time of the audit. The owner later requested the next lesson, and Lesson 06 (components) was published in a follow-up; 07–08 remain planned. Order and “scramjet only as separately sourced extension” unchanged. | Owner go-ahead for 07, plus a propeller-turbine reference for 08 |
| Any Anderson quote or page-level cite | OCR unreliable; cannot verify verbatim | A reliable OCR/ text layer or manual transcription with page photos |
| Anderson Ch.7 (p. 381) | Seen only in OCR contents text | Look at printed contents p. xiv/xv (the third contents page) |
| Constant-cp turbine (cp 1005 K on hot side) | Declared simplification; changing it alters every worked example | Owner decision whether to adopt γ = 1.33 / cp = 1150 course-wide |
| Header text “N problems” vs actual (e.g. L00 says 1 problem, has 5) and minutes (L00: 8 / 10 / 10 across lesson, library, manifest) | Cosmetic; intended counts unknown | Owner decision |
| Ramjet ambient 220 K / 26.5 kPa is not an ISA pair (ISA 10 km ≈ 223 K / 26.5 kPa) | Lesson already says “fixed, not an atmosphere model” | None unless an ISA model is wanted |
| Real-engine data for L05/L09 sanity checks | No engine data in the repo | A cited engine datasheet |
| Multi-page ¶ `page_span` | Only the page where the quote's words appear is recorded | Optional |
| README still describes the reader at `app/books/reader.html` | Updated where touched; older prose may remain | Owner review |

## 5. Test commands and exact results

Environment: Node + Python 3.11; PyMuPDF 2.2 installed to a temp path (`pip install --target`) for the PDF checks; jsdom ^25 from `npm install`.

```
$ npm run check      # = verify && verify:pdf && verify:models && smoke
verify_lessons.py      : citation index in sync (30 entries); offsets rollsroyce+10, anderson+19;
                         PASS 00, 01, 02, 03, 04, 05, 09 (19/16/20/13/33/10/9 numeric checks) — All lessons verified
verify_sources_pdf.py  : Rolls-Royce 30/30 quotes verified verbatim, on the recorded printed page, with matching paragraph (offset +10) — PASS
verify_models.py       : PASS 503 independent model comparisons
smoke_test.mjs         : see below
```

**Smoke test, final run:** `✓ all pages pass smoke test` — 114 passing assertions, 0 failures, across the library, the Lab and lessons 00, 01, 02, 03, 04, 05, 09 (the page is served by the test itself on an ephemeral port). On the first full run, two assertions failed only because this report file did not exist yet; they pass now.

Baseline before any change: `npm run verify` passed; `node tools/smoke_test.mjs` **failed 62 checks** (pre-existing; the test needed a server on :8080 that nothing starts).

Other checks run: `node --check` on every `tools/*.js`, `tools/*.mjs`, `app/sw.js` (all ok); `node --check` on every inline `<script>` of the library, lab, reader and seven lessons (all ok); `json.load` on `sources/*.json`, `app/books/*.json`, `curriculum.json`, every manifest, `package.json`, `manifest.webmanifest` (15/15 ok) and on each lesson's `citeData` island (ok); `git diff --check` (clean for tracked files; untracked files are not covered by that command).

Negative control: reverting `rr2-11-90pc` to p. 12 made `verify_sources_pdf.py` and `verify_lessons.py` fail, then restored — i.e. the new checks would have caught C1; the old ones did not.

## 6. Lesson-by-lesson summary (what was and was not reviewed)

| Lesson | Reviewed | Findings |
|---|---|---|
| 00 Thrust from momentum | Text, 5 worked problems, canvas, turbofan SVG, 3 quizzes (structure), cards | C3, L5, L8, canvas label, boundary text. Equations (F, ηp = 2V₀/(Vj+V₀)) correct. Worked problems 3–5 recomputed: 54.0/42.0 MW, 55.6/71.4 %, 342.9 kg/s, 58.8 %, 4.0 kN pressure thrust (16.7 %). |
| 01 Where the energy goes | Text, 5 worked problems + exercise | C6 (Otto), L9. Recomputed: T₂ = 618.9 K, W = 3.33 MW, 2.99/2.69 MW error cases, T₄ = 878.7 K (hot gas), ηt = 0.90. 528.4 vs 528.3 kJ/kg rounding difference (0.5 % verifier tolerance hides last-digit rounding) left as is. |
| 02 Moving the air | Text, 4 worked problems, bypass interactive | L4. Recomputed ρ = 1.21 / 0.364, D = 1.325 m, 90.3 kg/s, 30.1 %, +20 % area / +9.5 % diameter. |
| 03 Compressible flow | Text, 5 worked problems, fan-tip interactive | C4, L3. Recomputed a = 340.2/295.0 m/s, M = 0.735/0.847, critical ratio 1.893, T = 421.5 K, A/A* = 1.340 / 1.688, ṁ = 5.42 kg/s. |
| 04 Brayton cycle | First ~80 % read closely incl. all 5 problems; T–s/p–v canvases via smoke test | C6 (typo, cross-ref). Recomputed table 32.7/50.8/60.1/65.1/69.0 %, PR_opt = 18.0, 475.8 kJ/kg, real peak PR 12.4 / 357.2 kJ/kg, 75.1 %, BWR 48.2 %, T₃,min ≈ 723 K, Δηc = 1.16/1.59/2.10/2.64 pts, 47.0 % at PR 30/1600 K, 45.8 → 45.6 % PR 40 → 45. All correct. The quiz explanations of this lesson were not read one by one. |
| 05 Turbojet | Text, worked example, station SVG, interactive | L4 (nozzle), L8 (NASA). Worked example recomputed: Tt3 560.0, pt4 770.1, f 0.02049, Tt5 1133.6, pt5 335.3 kPa, V8 791.3, 807.5 N/(kg/s), 20.19 kN. 0–2–3–4–5–8 stations internally consistent. The end-of-lesson cards were read only in part. |
| 09 Ramjet | Text, worked example, canvas, interactive | L4 (σd). Recomputed a₀ 297.3, V₀ 743.3, Tt2 495, pt2 407.5, pt3 387.1, T₄ 743.7, V₄ 1312.0, f 0.0271, F/ṁ 604.2 N/(kg/s). Mode-switch “Mach 3” is backed by `rr1-19-mode-switch` (“speeds up to Mach 3”). Scramjet is described as a separately sourced extension, not supplied by either book — left as is. |

**Navigation at initial audit:** footers went 00→01→02→03→04→05 and 09 linked back to 05; 06–08 were unpublished. In the follow-up, 06 was added after 05; 07–08 remain planned. The current smoke test pins order 00,01,02,03,04,05,06,09 and verifies all published links.
**Quizzes (structure only, by test):** options numbered, keyboard activation, every option carries `data-why` and `data-why-short`.

## 7. Limits and unresolved items (honest list)

* **No real browser or device was available**: nothing was rendered visually, phone layout, colour contrast, focus rings and reduced-motion behaviour are reasoned from CSS and markup, not measured. The `prefers-reduced-motion` rule exists only for the flow-path dash animation in `tools/tech.css`; the Lab has no animation.
* The PDF reader (pdf.js) and service worker were **not executed**; only syntax-checked and statically cross-checked (precache list exists, offsets agree, no CDN).
* **Anderson:** no quote, paragraph or page-level claim is verified. Chapter pages come from the printed contents (viewed), Ch.7 only from OCR text. Offset +19 rests on two anchors (Ch.4, Ch.6).
* `tools/verify_sources_pdf.py` checks the **Rolls-Royce** index only. A quote's *meaning* in context (e.g. whether “up to Mach 1.5” supports a lesson's inference) is a human judgement; I rechecked the uses in L00/L03/L05/L09 by reading the lesson text, not exhaustively.
* The numeric checks confirm lessons are self-consistent with stated equations; they do **not** validate the models against real engines.
* Statements flagged in §3.4 as “general knowledge, not from the course books” (Otto formula, starter practice, Joule/Brayton naming, 120 kN round number) remain uncited; an additional textbook source would be needed to cite them.

## 8. Build and verification in this checkout

This checkout is the course repository: it serves `app/index.html` directly and deploys through `vercel.json`. The separate Vite wrapper (`src/App.tsx`, its root entry page, and `public/` mirror) mentioned in the supplied archive is not part of this repository checkout, so no Vite build is claimed or required here.

At the initial audit snapshot, `PATH="$PWD/.venv/bin:$PATH" npm run check` passed with 30 Rolls-Royce PDF quote/page/paragraph checks, 503 independent numeric model comparisons and seven published lessons. A follow-up then published Lesson 06, adding 12 paragraph-anchored source quotes and a separate component-matching model. Current counts and validation are recorded in §9. Additional initial-audit checks included inline JavaScript syntax, JSON syntax and `git diff --check`. No real-browser visual test was available; see §7.

## 9. Follow-up — Lesson 06: Inside the Core

Published after the initial review at the owner's request, following the existing sequence (turbojet/origins → component lessons → turbofan → turboprop/turboshaft). Lesson 06 covers compressors, combustors, turbines and exhaust, drawing directly on the chapter text and printed-page anchors in Rolls-Royce, *The Jet Engine*, 5th ed.: Ch. 3 starts p. 19, Ch. 4 p. 35, Ch. 5 p. 45 and Ch. 6 p. 59. No Anderson quote or unverified Gorla & Khan material was added.

The lesson includes 12 new source-index quotes, all checked against their PDF page and numbered paragraph; accessible inline SVG diagrams for the coupled core, an axial compressor stage, combustor zones, turbine stage and worked shaft balance; three numbered, reasoned quizzes; a step-revealed compressor/turbine matching example; and a labeled interactive single-spool model. The model's limits (constant properties, fixed component losses, static inlet, no bleed/accessory/mechanical losses, no maps/transients) are stated next to it.

**Follow-up validation:** `npm run check` with the project virtualenv first on `PATH` passed. Current Rolls-Royce quote verification is **42/42**; the independent model suite passed **1,751 comparisons**, including the new core model across a parameter grid; smoke tests passed for the library, Lab and eight published lessons. Lesson/source checks passed for the new 12 citations and seven numeric spans; all planned links resolve, 07–08 remain placeholders, and the service-worker precache includes Lesson 06 and `tools/core.js`. A real-browser visual/service-worker execution remains unavailable and is not claimed.
