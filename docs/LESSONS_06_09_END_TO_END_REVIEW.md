# Lessons 06–09: end-to-end review

**Date:** 2026-12-06

**Scope:** Lessons 06 (core components), 07 (turbofan), 08 (turboprop/turboshaft), and 09 (ramjet), including their manifests, source records, Library/progress integration, interactive models, offline precache and adjacent navigation.

## Summary

The review found two course-flow defects and one Lesson 08 control-scaling defect; all three are corrected below. It also confirmed the visual regression noted by the learner: Lesson 07 had no live sweep plots and Lesson 08 had no live power-flow or torque/speed representation. Both now have responsive model-driven SVGs, current-state summaries and table/text alternatives.

No unresolved citation, worked-number, model, quiz, navigation, accessibility-name or service-worker-file failures were found in the automated checks. A real-browser visual/layout and PWA lifecycle test was **not** run, so this report does not claim browser-level rendering has been verified.

## Findings and changes

| Severity | Finding | Resolution |
|---|---|---|
| High | Lesson 09's worked-step button did not record completion in Library progress. Its worked example could be completed without the course marking the worked section done. | Completion now calls the shared progress recorder; smoke test completes the steps and checks local progress. |
| Medium | Lesson 09's footer linked backward to Lesson 05 despite Lessons 06–08 being published. Lesson 06 also had no forward link to Lesson 07. | Updated the neighboring lesson links. Smoke tests now pin adjacent navigation for Lessons 06–09. |
| Medium | Lesson 08's range controls expressed gearbox/propeller efficiencies as percentages (for example 98), while the model expects fractions (0.98). The lesson calculator consequently displayed invalid results for its default control state. | UI values are converted from percentages to fractions before solving; the default worked state and live readouts are asserted in smoke tests. |
| Medium | Lesson 07 represented bypass-ratio effects in prose and a calculator but had no plot showing how thrust split and idealized efficiency change over a sweep. | Added two live sweep plots (core/bypass/total thrust and idealized propulsive efficiency), current-setting markers, a numeric summary, a sample data table, and invalid-sweep messaging. |
| Medium | Lesson 08's calculator reported values but did not visually show shaft-power losses or the speed/torque trade. | Added a live power-flow diagram distinguishing gearbox loss from propeller conversion loss and showing propeller/rotor loads as alternatives; added a constant-power torque-versus-speed curve, markers, a summary and data table. |

## Review coverage

- **Lessons and metadata:** content, prerequisites, lesson order, manifest scope and curriculum publication status were cross-checked.
- **Citations:** data-island ordering, card mounting, reader deep links, PDF printed-page offsets and source quote/page/paragraph checks were exercised. Rolls-Royce source records now contain 53 quotes, all verified against the bundled PDF.
- **Worked examples and models:** displayed numeric spans are recomputed; the JS models are compared to independent Python equations. Domain warnings are checked, including invalid turbofan exit speeds and the turboprop calculator's zero-flight-speed boundary.
- **Interactions and progress:** slider updates, plot updates, table summaries, worked-step completion, quiz feedback and per-lesson progress are exercised in jsdom.
- **Accessibility and navigation:** range names, figure/chart accessible names or descriptions, table/text alternatives for the new plots, quiz keyboard activation, and adjacent lesson links are checked.
- **Offline/library integration:** all ten published lesson links, manifest ordering, Library lesson totals and service-worker precache paths are checked. The cache was bumped to `propulsion-v18` for the new visualization scripts and lesson content.

## Validation

`PATH="$PWD/.venv/bin:$PATH" npm run check` passes:

- all lessons and citations, including Lesson 08's 8 numeric worked-example checks;
- 53/53 Rolls-Royce quotes verified verbatim on their recorded printed page and paragraph;
- 2,723 independent model comparisons, including the turbofan and turboprop/turboshaft models;
- the complete jsdom smoke suite for the Library, Lab and lessons, including Lessons 06–09.

`git diff --check` also passes. Browser-specific typography, responsive geometry, actual SVG appearance, service-worker activation/update and offline cache behavior remain unverified in a real browser.
