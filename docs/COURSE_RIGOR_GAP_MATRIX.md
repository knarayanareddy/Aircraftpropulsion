# Course-wide rigor gap matrix

**Audit date:** 2026-12-06

**Scope:** Lessons 00–10 in `lessons/`, their manifests, source/citation conventions, model and lesson verification scripts, smoke tests, and the shared Propulsion Lab. The requested deep review of Lessons 06–09 is presented first; the same criteria are then applied across the full sequence.

## Executive finding

The course has a strong *engineering-refresher* base: readable component/system explanations, checked numeric examples, a real citation verifier, offline delivery, and an unusually broad set of models and SVG interactions in Lessons 04–10. Lessons 00 and 04 are especially strong foundations; Lessons 07–08 have substantial tested interactions. The Lesson 10 ramp solver is a useful, explicitly limited numerical addition.

**A first-pass upgrade has now been applied across all 11 lessons:** each manifest and page has three measurable learning outcomes; Lessons 01–03 now include accessible foundational SVGs; Lesson 06 adds the Euler rotor-work derivation and swirl visualization; Lesson 07 adds a checked transfer case; Lesson 08 adds an ideal actuator-disk derivation and streamtube visual; Lesson 09 adds a normal-shock inlet-loss benchmark; and the verifier/smoke tests enforce the new outcomes and several of those extensions.

**The course is still not consistently university-level.** This pass establishes common structure and improves substantive coverage, but it does not fill every advanced theory/design gap below. Textbook/theory-source traceability remains thinner than the verified Rolls-Royce quotation trail, and assessment is mostly short auto-feedback quizzes rather than a progression to open-ended analysis/design. Existing automated checks establish citation fidelity, many numerical values, selected model states, accessibility labels, and interactions—but do not certify derivation completeness or graduate-level depth.

This is a **gap audit, not a claim that the physics in every lesson has been independently re-derived**. Source quotations and numeric checks were inspected through the repository verifier; cited textbook material was not newly checked page by page as part of this audit.

## Common standard used

A lesson should demonstrate all of the following, at a level appropriate to its topic:

1. **Outcomes and prerequisites:** explicit measurable objectives (derive / compute / analyze / evaluate), prerequisites, and a clear path from equations to use.
2. **Theory:** a derivation or a clearly identified derivation summary; assumptions, sign convention, units, and domain of validity stated near the equations.
3. **Application:** a fully worked representative problem with intermediate steps, units, computed values, and a physical sanity check; at least one exercise requiring transfer to a changed condition.
4. **Representation:** an appropriate diagram, plot, animation, or simulation that helps answer the lesson's engineering question. Similar widget counts are not required. Every representation states whether it is schematic, analytical, kinematic, or numerical and what it omits.
5. **Evidence:** source claims are traceable; verified quotations are distinguished from textbook pointers; theory tables/data identify editions and page/table where practical.
6. **Model trust:** each computational model has independent reference cases, invalid-state tests, and stated boundaries. Numerical solvers additionally need resolution/time-step sensitivity or an equally clear accuracy envelope before quantitative accuracy claims are made.
7. **Assessment and usability:** conceptual and quantitative questions with reasoned distractors/feedback; accessible controls and visual alternatives; offline and small-screen behavior retained.

### Gap labels

- **Targeted:** the lesson already has a substantial model or derivation; focus on a bounded missing concept, deeper validation, or better source traceability.
- **Moderate:** good refresher material, but one or more core university-level elements (derivation, visual/model, or transfer assessment) need meaningful expansion.
- **Substantial:** key elements are absent or the lesson is primarily descriptive; a focused redesign is needed before claiming the common standard.

These are prioritization labels, not accreditation judgments.

## Deep review: Lessons 06–09

| Lesson | What is already strong | Gap to the common standard | Priority |
|---|---|---|---|
| **06 · Components** (`lessons/06-components/`) | Coherent compressor → combustor → turbine → exhaust narrative; five component/stage SVGs plus a new absolute-swirl/Euler-work visual; explicit limits around maps, cooling/bleed, and combustor behavior; a single-spool matching example; three controls. The first-pass upgrade derives `Δh₀ = U₂Cθ₂ − U₁Cθ₁` from angular-momentum flux and checks a 20 kJ/kg scale example. Smoke tests cover the core state, shaft-work balance, invalid burner, controls, progress, and SVG labels. | Still a component survey rather than deep turbomachinery design. Stage loading/reaction, diffusion/de Haller criteria, compressor-map interpretation, and a quantitative cooling/bleed penalty remain absent. The model is idealized and single-spool; add a diagnostic problem that changes a component constraint and source support for the deeper design criteria. | **Moderate–substantial**; a meaningful theory step is now present, but broad design analysis remains. |
| **07 · Turbofan** (`lessons/07-turbofan/`) | Clear two-stream control-volume framing; bypass ratio and separate stream thrusts; worked comparison; five SVGs, four sliders, model sweeps, and data table. First-pass upgrade adds a checked transfer calculation for raising bypass exit speed 300→320 m/s and explains the omitted fan-work constraint. Smoke tests check both states and interaction behavior. | The model remains momentum-only, not a fan/cycle design model. Pressure thrust, installation forces, fan work, and feasibility constraints remain outside it. Add a genuinely constrained design exercise (fixed thrust with fan pressure ratio, area, or power limit) and precise theory sources for fan aerodynamics. | **Moderate**; tested transfer reasoning is improved, but design feasibility remains a gap. |
| **08 · Turboprop & turboshaft** (`lessons/08-turboprop/`) | Strong power-path narrative, `P=Qω` derivation, worked gearbox calculation, live ledger, flow SVG, torque–speed curve, and alternative-load table. First-pass upgrade derives ideal actuator-disk momentum/power relations and adds a scoped streamtube SVG, including the nonzero-flight-speed boundary of the current thrust approximation. | Still no blade-element/real-propeller map, quantitative tip-speed/Mach or power-loading constraint, or constrained comparison with residual jet thrust. Turboshaft output torque remains separate from rotor lift/performance. Add technical sources for propeller performance. | **Targeted–moderate**; the momentum-theory bridge is now present, with design-performance constraints remaining. |
| **09 · Ramjet** (`lessons/09-ramjet/`) | Station-based derivations and worked Mach 2.5 case; three controls and live SVG/canvas; model guards and explicit fixed-recovery boundary. First-pass upgrade adds a derived M=2.5 single-normal-shock recovery comparison (`σ≈0.49901`), independently checked against the shock solver and explicitly distinguished from a real multi-shock inlet. | The main ramjet model still accepts `σ_d` rather than computing inlet geometry/shock losses. Extend to coupled inlet analysis, thermal choking/operating envelope, and constrained Mach/recovery/thrust trade-offs. Keep scramjet qualitative until separately sourced and modeled. | **Moderate**; inlet-loss context is improved, while actual inlet/operability coupling remains. |

### 06–09 review conclusion

These lessons are not uniformly weak: Lessons 07 and 08 already have particularly good model-to-visual-to-test links, and Lesson 06 is explicit about many limitations. Their largest common gap is **depth of derivation and constrained engineering judgment**, not lack of interaction. The next revisions should add theory and transfer problems without discarding the tested visual work. Lesson 09 should be linked to Lesson 10's shock/inlet analysis while keeping the distinction between an imposed recovery and a computed inlet explicit.

## Full-sequence matrix: Lessons 00–10

Counts below are observed authored lesson markup (inline SVG/canvas, range inputs, verified numeric spans, quiz blocks, and `data-cite` anchors); JavaScript may add more visuals at runtime. Counts describe the current implementation, not quality scores. The main gap column is the upgrade needed to reach the common standard.

| Lesson | Existing evidence / assets | Main gap and recommended upgrade | Gap |
|---|---|---|---|
| **00 · Thrust equation** | Control-volume thrust derivation; fuel-mass and pressure-thrust cases; five worked problems; stream-path explorer (SVG/canvas) and three controls; 19 numeric spans, 9 source anchors, three quizzes. | Add explicit outcomes and a transfer task that reconciles the momentum balance with a chosen engine/system boundary (bleed, fuel addition, or non-adapted nozzle). Test the actual explorer's parameter domain, not only its markup. | **Targeted** |
| **01 · Energy laws** | Open-system energy/enthalpy reasoning, compressor/turbine efficiency examples, five worked problems; one range control; 16 numeric spans, 10 source anchors, three quizzes. First-pass upgrade adds an accessible energy-ledger SVG and explicit measurable outcomes. | The new ledger is schematic, not a state/process plot. Add T–s or h–s visualization, explicit sign convention and steady-flow first-law derivation, then a multi-component energy-balance transfer problem. | **Moderate** |
| **02 · Ideal gas / moving air** | Mass-flow, density, and bypass-related calculations; one range control; 20 numeric spans, 9 source anchors, three quizzes. First-pass upgrade adds an accessible continuity streamtube SVG and measurable outcomes. | The streamtube is static, not a responsive mass-flow visualization. Add a linked control/plot varying density, area, or velocity, and a changed-altitude/area transfer problem. | **Moderate** |
| **03 · Compressible flow** | Choking/area–Mach and compressible-flow numeric examples; one range control; 13 numeric spans, 6 source anchors, three quizzes. First-pass upgrade adds an accessible choked C–D nozzle SVG and measurable outcomes. | The new figure is a static design-state sketch, not an area–Mach or back-pressure visualization. Add a responsive nozzle state/area–Mach plot and exercise choked, unchoked, and shock-containing regimes. | **Moderate–substantial** |
| **04 · Brayton cycle** | Explicit assumptions; cycle and p–v-style diagrams (four inline SVG, two canvas); three controls; five worked problems; 33 numeric spans, 9 source anchors, eight quizzes. It has the richest early-course visual and numeric coverage. | State a traceable derivation for the maximum-specific-work pressure-ratio result and connect cycle calculations to component limits (pressure losses, variable properties, cooling/bleed) in a transfer exercise. Ensure the ideal/real comparison does not imply a universal optimum outside its assumptions. | **Targeted** |
| **05 · Turbojet** | Station-flow narrative, two inline SVG, three controls, model-backed worked state, 10 numeric spans, 16 source anchors, three quizzes; independent turbojet model cases appear in `tools/verify_models.py` and smoke checks. | Strengthen the bridge from component station states to net thrust and nozzle pressure thrust; add an integrated parameter study (e.g. compressor ratio / turbine-entry temperature with a feasibility constraint) and a second worked interpretation of the resulting trend. Clarify which “engine” quantities are specified versus solved. | **Moderate** |
| **06 · Components** | Detailed review above; five SVG component figures, one matching model, explicit component limits. | Add turbomachinery work/velocity-triangle derivations, map/stage constraints, and a second diagnostic application; extend Tier-B source trail. | **Substantial** |
| **07 · Turbofan** | Detailed review above; five SVG figures and live two-stream thrust/efficiency sweeps. | Add a constrained design comparison and deeper fan/installed-performance source support; distinguish momentum model from cycle/design model. | **Moderate** |
| **08 · Turboprop & turboshaft** | Detailed review above; power ledger, torque–speed SVG, worked example, and eight controls. | Link shaft-power accounting to propeller momentum/performance and one meaningful tip-speed or power-loading constraint. | **Targeted–moderate** |
| **09 · Ramjet** | Detailed review above; station model, worked example, inlet recovery controls, explicit model boundaries. | Couple an inlet/shock loss model or clearly compare imposed recovery to computed inlet cases; develop operating/thermal/nozzle limits. | **Moderate–substantial** |
| **10 · Intakes & shocks** | Normal/oblique shock relations, weak-branch calculator, recovery/Mach plots, accessible table, worked shock state; recently added coarse 2-D Euler pressure-field SVG in the lesson and Lab. Nine numeric spans, 2 verified RR citation anchors, two quizzes. | The new solver is a coarse inviscid teaching model, not a validated intake-design solver. Add an explicit grid/time-step sensitivity result and test additional Mach/turn cases before making accuracy claims. Source support for shock theory is currently a section-level Vos & Farokhi pointer, not a page-verified quotation; add traceable theory references and a staged-compression/total-pressure-loss exercise. | **Moderate–substantial** |

## Course-wide findings and implementation order

### Cross-cutting gaps

- The first-pass upgrade now adds three outcomes to all 11 manifests and exposes them in each lesson. The lesson verifier and smoke suite enforce manifest/UI agreement. The next improvement is to map each outcome explicitly to a worked example and assessment item; current outcomes do not by themselves prove assessment coverage.
- The lesson verifier checks citation consistency, outcome presence, and displayed arithmetic; model and smoke tests cover selected physical states and interactions. There is still no automated check that a derivation is complete, assumptions are sufficient, or every outcome is assessed.
- The verified quotation layer is a real strength, but Rolls-Royce is principally a descriptive propulsion text. Retain it for claims it supports; identify theory references precisely for derivations and numerical benchmarks. Keep chapter-level pointers distinct from page-checked claims.
- Lessons 01–03 now have accessible inline figures, but these are static explanatory diagrams. Add responsive plots or interactions where they materially help reasoning; do not force identical widget counts.
- The short quiz format is useful for recall and misconception feedback; add open-response or multi-step exercises for model selection, assumptions, and design trade-offs.
- The current class of model checks is strongest for the latter lessons and selected classic values. Extend parameter-domain/invalid-state testing and sensitivity analysis wherever a result depends on a solver or sweep.

### Suggested order of work

1. **Foundation pass complete:** measurable outcomes now live in all manifests/pages; the verifier checks them. Add explicit assessment mapping and common assumptions/evidence blocks as the next course-wide consistency pass.
2. **06–09 first-pass theory upgrades complete:** 06 Euler rotor work, 07 a checked transfer case, 08 actuator-disk theory, and 09 a checked shock-loss benchmark. Continue with stage/design constraints, a genuinely constrained turbofan comparison, propeller performance limits, and ramjet operability/inlet coupling.
3. **Static visual pass complete for 01–03:** accessible energy-ledger, continuity, and C–D nozzle diagrams are added. Continue with responsive plots where they support state/branch reasoning, and extend 00/04/05 transfer work.
4. **Lesson 10 still needs source and sensitivity evidence** before quantitative accuracy is claimed beyond its checked demonstration state.
5. **Verification:** the current suite passes after these changes. Repeat the full suite after each further lesson revision, stage Android assets, and run a physical-device/offline pass before course-wide sign-off.

## Verification boundary for this audit

The current repository's `npm run check` covers lesson/citation checks, PDF-source check (which may skip if PyMuPDF is unavailable), model verification, shock verification, and DOM smoke tests. The ramp solver has a separate regression verifier included in `npm run check`. These are useful gates; they do not replace instructor review of derivations, reference editions, or a physical Android/offline test. This document records the present gaps and intended sequence; it does **not** claim that the proposed university-level upgrades have already been implemented.
