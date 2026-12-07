# BesluitLens: north-star research and ambitious platform blueprint

**Research date:** 7 December 2026  
**Audience:** solo hackathon participant using AI-assisted development  
**Status:** research and proposed architecture—not a built, deployed or verified government service.  
**Companion:** [Prior starter review and build plan](BesluitLens-research-and-build-plan.md).

## 1. Executive conclusion

The best ambitious direction is not simply a bilingual explanation screen. It is a **modular decision-transparency and contestability layer** that can be embedded in existing public-service journeys.

> **BesluitLens: From a government outcome to an understandable, inspectable and challengeable explanation—while revealing what the available evidence cannot establish.**

The platform should demonstrate a complete loop: **case context → evidence and algorithm role → resident explanation → source drill-down → uncertainty → structured correction or challenge draft → human-review simulation → feedback to the algorithm owner**. It should have resident, practitioner and owner/reviewer experiences backed by the same versioned evidence package.

**Critical factual boundary:** The actual Open Algorithm starter uses RvIG's public *expected test outcomes*; it does not execute its Java gezag algorithm or connect to the BRP. The travel-document procedure is a fictional example. This limits what we can claim about the primary demo, but it does not limit the sophistication of the platform: we can build adapters, evaluations, replay controls and future integrations as long as each is labelled by evidence and implementation status.

### Principal research discovery

The closest Dutch north star is [Geonovum's TransparantieApp](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-20260914/): it investigates citizen visibility into data processing using the Dutch Logboek Dataverwerkingen (LDV) and a read extension. Its research advises placing transparency **within an existing service or decision context**, not necessarily in a separate app. It also identifies a gap: data-use logs alone do not explain how facts and rules contributed to a decision. BesluitLens could sit precisely in that gap, **complementing rather than replacing** this ecosystem.

A second major discovery is [RegelRecht](https://github.com/NederlandseDigitaleDienst/regelrecht), a Dutch public rules-as-code project with structured regulations, deterministic execution, source references, scenarios, an editor and WASM capability. It is an excellent model for a second, genuinely executable—but clearly labelled and independently verified—demonstration adapter. This is a **candidate**, not a plug-and-play gezag implementation or a source of automatic legal authority.

---

## 2. Research method, coverage and limits

### Work completed

Searches covered Dutch and international government transparency services; individual vs system-level algorithm registers; data-processing logs and provenance; rules-as-code systems; legal-aid guided interviews; explainable-AI toolkits; design research and accessibility; public GitHub repositories; Reddit; Hacker News; and indexed public X posts.

Cloned or examined the following local snapshots (repository statements are not independently verified by cloning alone):

| Repository | Inspected commit | What was inspected |
|---|---:|---|
| OneGov open-algoritme | `7fc88e3` | Brief, judging, source, scenarios, sample outputs and tests; 46 tests passed in the prior review. |
| BRP-API/brp-api-gezag | `1d73606` | Pin and licence; starter's pinned source. |
| Geonovum UX research | `10d61ab` | Conclusion/recommendations and companion published study. |
| Geonovum TransparantieApp | `9ce7d65` | Repo structure, README and report. |
| Logius LDV | `ae27c7f` | Repo structure and public specification. |
| RegelRecht | `463dcaa` | README, licence, corpus and architecture at a high level; engine not executed. |
| MinBZK machine-law PoC | `c170f6c` | README, example capabilities, licence; not executed. |
| PolicyTrace | `76c2cba` | Licence, project layout and README; not run. |
| Civic Pulse | `cd98031` | File listing, README and root licence check; not run. |
| Evidence-to-Decision | `dabf44e` | File listing, README and root licence check; not run. |
| NL Design System Utrecht | `d17da9b` | Licence and NOTICE, with branding limitations. |
| Python PROV | `0e0cca7` | Licence and project documentation; not run. |
| UK ATRS | `9b076c4` | Repository and licence, public documentation. |

Search included multiple sources per theme, but this is **not a systematic review** or an exhaustive enumeration of the internet. X is access/search restricted; Reddit and HN are selectively indexed. Some search results are very new or unverified. Repositories can change; pin and recheck before adopting. Product claims below are attributed to authors unless independently verified. Legal provisions and implementation status need specialist confirmation.

### Evidence grading used here
- **A:** official primary specification/repository/starter code, assessed for a narrow factual claim.
- **B:** research study, with methods and scope; no automatic generalisation to BesluitLens.
- **C:** project README or prototype claims; inspect/run before integrating.
- **D:** community discussion or unverified third-party description; inspiration only.

---

## 3. Global landscape: where BesluitLens fits

```text
SYSTEM-LEVEL DISCLOSURE       CASE-LEVEL EVIDENCE       CITIZEN AGENCY
Algorithm registers     +     data/decision traces  +  understand/correct/challenge
  Netherlands / UK             LDV / PROV / rules      guided journey / human follow-up
             └────────────── BesluitLens ──────────────┘
```

A register says what an algorithm is reported to do. A log can record a data-processing event. A rule engine can calculate under an encoded interpretation. A decision notice reports a real authority's decision. **None is interchangeable with the others**; in particular, a log of data access does not automatically prove how a particular input influenced a decision. The product's main value is assembling and honestly separating these views.

### North stars, ranked by relevance to this challenge

| # | Reference | Primary value | BesluitLens adaptation | Evidence / maturity |
|---|---|---|---|---|
| 1 | [Geonovum TransparantieApp report](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-20260914/) and [UX research](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-go-ux-20260914/) | Dutch resident-centred journey, contextual “why” interactions, data-use transparency | Embeddable explanation panel, timeline, clearly differentiated unavailable states, help in context | **A/B**. Existing research and prototype, not evidence that our product works. |
| 2 | [OneGov starter](https://github.com/govtechnl/onegov3-open-algoritme) + [RvIG gezag rules](https://github.com/BRP-API/brp-api-gezag) | Exact challenge assets and public expected cases | Build the primary gezag adapter and 11-question registration check on top | **A**. Fixture replay, not live execution. |
| 3 | [RegelRecht](https://github.com/NederlandseDigitaleDienst/regelrecht) | Dutch rules-as-code, explanation trails, versioned legal sources and test cases | Evaluate as **optional second live-execution adapter**, separately from gezag | **A/C**. Source/repo examined; integration and execution not verified. Models are interpretations, not legislation. |
| 4 | [Logius LDV core](https://logius-standaarden.github.io/logboek-dataverwerkingen/) and [read extension](https://logius-standaarden.github.io/logboek-extensie-lezen/) | Cross-system data-processing log concepts | Standards-informed mock adapter, trace and span IDs, freshness and unavailability semantics | **A**. Core and read extension have different publication statuses; no compliance claim without validation. |
| 5 | [Estonia Data Tracker and French layered notification](https://www.opengovpartnership.org/stories/open-algorithms-network-individual-transparency/) | Data access transparency; short notice → deeper explanation | Timeline of *simulated* data events; entry via mock letter | **A/C**. International examples are not Dutch integrations. |
| 6 | [OpenFisca /trace](https://openfisca.org/doc/openfisca-web-api/trace-simulation.html) | Calculation-dependency trace | Separate observed computations from expected outputs and create expandable dependency view | **A**. Pattern reference, not a gezag engine. |
| 7 | [W3C PROV](https://www.w3.org/TR/prov-dm/) and [Python prov](https://github.com/trungdong/prov) | Standardised entities, activities and agents | Optional export of the **explanation-generation** provenance graph | **A/C**. Structured provenance is not evidence of source truth. |
| 8 | [Docassemble](https://docassemble.org/) and [Document Assembly Line](https://assemblyline.suffolklitlab.org/) | Guided interviews, contextual help and document generation | Bilingual, mock correction/objection preparation; no auto-filing | **A/C**. Different jurisdictions; never port legal text without review. |
| 9 | [UK ATRS](https://github.com/co-cddo/algorithmic-transparency-recording-standard) | Layered system-level public documentation | Machine-readable algorithm card and reusable responsibility/risk fields | **A**. Not individual-case proof or Dutch law. |
| 10 | [Canada's AIA](https://www.canada.ca/en/government/system/digital-government/digital-government-innovations/responsible-use-ai/automated-decision-making/algorithmic-impact-assessment.html) | Structured impact, explanation, recourse and mitigation questions | Owner workspace: gap review, review status, responsible party and change history | **A**. Canadian policy is not automatically applicable in the Netherlands. |
| 11 | [ProvExplain](https://explain.openprovenance.org/) | User-facing provenance explanations | Claim-to-evidence drilldown; expert graph view | **B/C**. Research demonstration. |
| 12 | [TU Delft contestability research](https://repository.tudelft.nl/file/File_9c0f5639-3eba-40d8-ac4a-36f08130b038?preview=1) | Sense-making, support and responsibility attribution | Support meaningful disagreement and human handoff instead of “trust us” badges | **B**. Interview study in a different scenario. |

### A key UX insight from Geonovum
The study is **not** validation for our interface. A useful design direction is to: distinguish **“no exchange,” “not connected,” “temporarily unavailable,” and “unknown”** rather than using a single empty state. The platform should also explicitly state why a simulated event exists. [Published UX study](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-go-ux-20260914/).

---

## 4. Comparable open-source projects: adoption decisions

| Reference | Relevant assets / licence as inspected | Adopt, adapt or avoid? | Why |
|---|---|---|---|
| [MinBZK Algorithm Register](https://github.com/MinBZK/Algoritmeregister) | Official code; verify component-level licence and current API | **Adapt through adapter** | Search/read public metadata and preserve source snapshots. A registry entry is not the person's decision. |
| [Geonovum TransparantieApp](https://github.com/Geonovum/TransparantieApp) | Research and architecture repositories; licence/attribution must be checked file by file | **Adapt ideas** | Timeline, explanation embedded in existing journey, provider status semantics. |
| [Logius LDV](https://github.com/Logius-standaarden/logboek-dataverwerkingen) | Public standard; extension and reference implementation linked from project | **Map and simulate** | Build an explicitly synthetic connector and mapping document; do not say compliant or connected without actual validation. |
| [RegelRecht](https://github.com/NederlandseDigitaleDienst/regelrecht) | EUPL-1.2 repo; separate `LICENSES/` notices for branding/trademark; Rust, YAML, corpus, WASM described | **Investigate integration** | Potential second engine with real execution and trace. Pin exact version and validate chosen law/example; inspect licensing before code use. |
| [RegelRecht PoC](https://github.com/MinBZK/poc-machine-law) | Project's own README warns that much of the encoding was created by programmers assisted by an LLM | **Research / possible benchmark** | Strong warning: executable code is still an interpretation requiring subject-matter review; don't claim legally authoritative outputs. |
| [OpenFisca](https://github.com/openfisca/openfisca-core) | AGPL-3.0; calculation and `/trace` design | **Conceptual pattern or optional isolated adapter** | Mature rules-as-code ideas, but new engine + domain configuration + licence review; no automatic gezag support. |
| [Python PROV](https://github.com/trungdong/prov) | MIT; Python implementation of W3C PROV | **Evaluate for export** | Can express how an explanation artefact was generated. The underlying assertions remain as reliable as inputs. |
| [PolicyTrace](https://github.com/Jermaine-Anugwom/policytrace) | MIT, deterministic synthetic example | **Study patterns** | Explicit unknowns and human-review handoff; no proof it fits Dutch procedural rules. |
| [Civic Pulse](https://github.com/RaghavS-45/civic-pulse) | Bilingual civic prototype; no root licence found in inspected clone | **Ideas only** | Translation and quote-validation workflow; quote presence alone cannot verify meaning. |
| [Evidence-to-Decision](https://github.com/ganesh3202/Evidence-to-Decision) | Citizen/reviewer workflow; no root licence found in inspected clone | **Ideas only** | Evidence, mismatch and reviewer-queue UX. Repository makes production-readiness/immutability claims not independently verified. Do not use demo credentials in any real system. |
| [docassemble](https://docassemble.org/) | Code MIT; docs CC BY 3.0 according to project | **Pattern or optional self-hosted future integration** | Good conditional interview model, but no Dutch appeal text should be reused as law. |
| [IBM AIX360](https://github.com/Trusted-AI/AIX360) | Apache-2.0 toolkit for ML XAI | **Defer for current gezag** | Useful for suitable future ML systems, not a source of ground truth for a rule-based fixture. |
| [Responsible AI Toolbox](https://github.com/microsoft/responsible-ai-toolbox) | Model evaluation and visualisation tooling; verify versions/licence per component | **Inspiration / separate future adapter** | Useful for model investigation, but post-hoc attributions are not a legal decision's true causal reasoning. |
| [Camunda Modeler](https://github.com/camunda/camunda-modeler) | MIT wrapper; repo says some underlying libraries use bpmn.io licence | **Optional process diagram inspiration** | Check all components separately; model diagram is not proof of how an actual process ran. |
| [Standard for Public Code](https://github.com/publiccodenet/standard) | CC0, draft | **Adopt documentation practices** | Public roadmap, reusable architecture, governance, contribution guidance; don't claim certification. |

### What NOT to import uncritically
- “100% explainable”, “production-ready”, “compliant” and “immutable audit” badges based only on a README.
- AI confidence scores as a substitute for evidence or correctness.
- An imported chart or model explanation claiming actual feature importance when no model execution occurred.
- Proprietary house styles or official logos; Utrecht's [NOTICE](https://github.com/nl-design-system/utrecht/blob/main/NOTICE.md) specifically restricts its identity assets and flags fonts.
- A public GitHub project with no verified licence: source visibility is not permission to copy code.

---

## 5. Forum and community signals

1. [Hacker News: Dutch open-source government platform / RegelRecht](https://news.ycombinator.com/item?id=47945918) discusses open public code, determinism and interpretation. It helps discover projects; the linked project and official documentation are the stronger evidence.
2. [Reddit: algorithmic explainability](https://www.reddit.com/r/learnmachinelearning/comments/1pqmype/ai_explainability_has_become_more_than_just_an/) shows a tension between readable reasons, accuracy, accountability and human review. Comments are opinions; assertions that AI can always explain itself are not accepted as technical fact.
3. [Reddit: Amsterdam welfare AI](https://www.reddit.com/r/Amsterdam/comments/1l8sgsc/inside_amsterdams_highstakes_experiment_to_create/) illustrates that attempts at fairness and public engagement do not automatically solve bias. Validate claims against the linked journalism and primary material before treating them as factual.
4. [Hacker News: GDPR and ML](https://news.ycombinator.com/item?id=16613168) contains debate about seeing case inputs and challenging errors, but also contested legal assertions and simplistic counterfactual advice. Treat as a discovery signal only.
5. Public X search yielded a BZK register announcement but no sufficiently concrete, independently verifiable implementation to justify inclusion. X is not fully accessible or exhaustively indexed. Social results are a lower-priority source than primary government code and studies.

---

## 6. Product north star: platform surfaces

### A. Resident experience — **Mijn uitleg / My explanation**

- Fictional case selection or simulated decision notice.
- Outcome and role of automation vs responsible authority.
- Plain Dutch / English explanation, including clear “what we know / do not know”.
- **Why?** progressive disclosure at claim and case level.
- Evidence cards: fixture fact, rule specification, register metadata, hypothetical process and missing evidence.
- Fictional processing timeline with explicit synthetic-event labels.
- “Does something look wrong?” guided flow: wrong fact, missing information, question, request for review, formal objection information. These routes are different and must not be presented as interchangeable.
- Local draft or printable summary; do not submit to a real authority or represent it as a legally sufficient filing.
- Toggle language without losing case or step; accessible mobile-first navigation.

### B. Caseworker / lawyer experience — **Werkruimte / Review workspace**

- Source-by-source evidence and type.
- Claims grouped by unsupported, curated, reviewed, stale or conflicting.
- Side-by-side Dutch/English; versioned templates and meaning-preservation review.
- Decision vs algorithm outcome vs missing authority decision.
- Rule, source snapshot date and pinned file version.
- Draft reviewer feedback and logged correction with **honest demo-only actor identity**. No artificial “approved by lawyer” badge.
- Optional what-if workspace only when a genuine engine is actually executed; fixture cases can compare known examples but must never pretend inputs were recalculated.

### C. Algorithm-owner experience — **Registerkwaliteit / Register quality**

- Existing starter's R01–R11 checks against its dated snapshot.
- “Found / missing / needs human review / not applicable / unavailable” with checks separated from substantive accuracy.
- Draft-only notification and gap evidence; no outgoing email.
- Case packs and translation coverage; version comparison and source refresh.
- Synthetic example of a transparency quality dashboard; avoid extrapolating population-level rates from selected cases.

### D. Developer / integrator — **Open integration layer**

- Typed adapter interface: `load_source()`, `get_case()`, `get_explanation_evidence()`, `capabilities()`.
- Actual adapter capabilities: `fixture_expected`, `observed_trace`, `executed_simulation`, `metadata_only`, `synthetic_event`; missing always explicit.
- OpenAPI/JSON Schema versioned contract; mock services and seed cases.
- Read-only public Register adapter; LDV read-extension-inspired mock; optional RegelRecht runtime adapter.
- JSON export and optional PROV mapping. W3C PROV mapping is a proposal unless actually tested against the chosen profiles.
- A reusable embeddable component with integration examples; standalone app is a **showcase shell**, not a claim of integration into MijnOverheid.

---

## 7. Evidence-first architecture

### 7.1 Boundaries and flow

```text
 [PUBLIC SOURCES]     [SIMULATED / FICTIONAL]       [OPTIONAL EXECUTABLE]
 Register snapshot     RvIG expected test case        RegelRecht example
 public source rules   fictional municipality         actual sandbox execution
       │                        │                           │
       └─────────────── Typed adapter layer ───────────────┘
                                │
                 Evidence graph + capability manifest
    provenance, source type, versions, unknowns, reviewer status, timestamps
                                │
                  policy / semantic validation gates
      no automatic claim that a listed fact was decisive or a decision was real
                                │
             ┌──────────────────┼──────────────────┐
         Resident UI      Reviewer workspace     Owner dashboard
             └───────────── NL / EN ──────────────┘
                                │
                  Draft-only feedback + export
```

Separate generated-explanation provenance (what BesluitLens did) from actual government decision provenance (what a real authority did). For the supplied starter, the latter is unavailable. A source graph is not itself proof of authenticity, completeness, fairness or legality.

### 7.2 Data contract

A first-class `EvidencePackage` should include:

- `case_id`, `case_kind`, `simulation_label`, and `decision_status`.
- `algorithm_role`: `expected_fixture_output`, `actual_execution`, `metadata_only`, etc.
- `claims[]`: stable IDs, NL/EN text, claim type, linked evidence IDs, review status, reviewer only if real, and time/version.
- `facts[]`: value and **provenance/status**: scenario-given, user-asserted, source-recorded, unavailable; never mark verified unless verified.
- `sources[]`: source URL or local reference, source type, commit/version, retrieved date and access classification.
- `events[]`: synthetic vs real, event time, actor/source and provenance; unknown/unavailable states.
- `rules[]`: public specification, interpretation, validity period if known, and explicit `executed: true/false`.
- `reasoning_links[]`: `supports`, `derived_from`, `documents`, `contradicts`, `unknown`; preserve semantic distinctions.
- `rights_and_actions[]`: informational, reviewed status, jurisdiction and authority source. No automatic deadline or success prediction.
- `review_and_export[]`: real review event, if one exists; mock labels otherwise.

Optional cryptographic hash is a **content-integrity identifier**, not proof that claims are true, a protected historical record, or a secure independent timestamp. In production, identity, signing, trusted timestamps, storage controls, retention, legal authority and operational governance require separate design.

### 7.3 Ambitious but honest execution modes

| Mode | What it does | What demo must say |
|---|---|---|
| **Starter fixture** | Presents pre-specified RvIG scenario and expected outcome | “This output comes from a public test case; we did not run the RvIG algorithm.” |
| **Synthetic LDV-style timeline** | Reads generated local event examples through a mock interface | “Synthetic example; no organisation or live log was accessed.” |
| **Live public metadata** | Reads a public register record, if reachable, with pinned cached fallback | “Public algorithm description, not an individual's decision record.” |
| **RegelRecht optional demo** | Runs one pinned, tested, explicitly selected regulation scenario if integration succeeds | “This is an executed model/example, not the gezag algorithm or authoritative legal advice.” |
| **AI language assistance** | Optional assisted rephrasing against an evidence package | “Suggested text; review required.” No outcome selection or unreviewed fabricated sources. |

### 7.4 Why a second executable adapter is strategically valuable

If we can successfully run a suitable RegelRecht test scenario, the demo can show two evidentiary regimes:
1. **Expected fixture** for the actual hackathon's gezag case.
2. **Real local model execution** for a separate rules-as-code example, with its own test trace.

This would show reusability and solve the “only hardcoded gezag” criticism without claiming we ran a BRP service. But confirm the selected repo's exact execution interface, sample licence, interpretation status, performance and scenario correctness first. If it cannot be validated, use a clearly labelled fictional simple rules engine and do not imply it is real Dutch law. The challenge criteria require the gezag or comparable public algorithm; a fictional second engine supplements, not replaces, the primary case.

---

## 8. Bilingual design specification

### Both languages must cover all supported features

- Dutch is the primary resident/jury presentation; English supports the builder and participants.
- Translate headings, scenario descriptions, evidence labels, reviewer warnings, empty states, drafts and export metadata—not only navigation.
- Maintain shared IDs and separate reviewed language strings. Test for missing keys, changed outcomes and dropped uncertainty.
- Translate legal terminology carefully: **gezag** → “parental authority” may need contextual qualification where guardians or non-parents are involved. Provide a glossary and keep Dutch source terms visible.
- Display original Dutch legal/rule text as the authoritative source where appropriate; English is a labelled explanatory translation, not an official interpretation.
- Mark page language with HTML `lang` and language changes in embedded quotations; use native language names in the switcher. [W3C guidance](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html).
- Aim for WCAG 2.2 AA; verify keyboard, focus, headings, contrast, 200% zoom, mobile, form validation and language. Report tested checks; don't claim conformance without a full evaluation.
- No fabricated accessibility seal, human review, legal approval or government endorsement.

### Proposed bilingual IA

| Nederlands | English |
|---|---|
| Uw voorbeeldbesluit | Your example decision |
| Wat betekent dit? | What does this mean? |
| Bekijk de uitleg | View the explanation |
| Welke gegevens staan in dit voorbeeld? | Which facts are in this example? |
| Waar komt deze informatie vandaan? | Where does this information come from? |
| Wat weten we niet? | What is not known? |
| Klopt er iets niet? | Does something look wrong? |
| Vraag om menselijke beoordeling — demonstratie | Request human review — demonstration |
| Informatie is tijdelijk niet beschikbaar | Information is temporarily unavailable |
| Uitkomst uit een openbaar testvoorbeeld | Result from a public test case |
| Dit is geen echt overheidsbesluit | This is not a real government decision |

---

## 9. Build scope: ambitious, with delivery tiers

### Tier 1 — must be reliable and demonstrable
- Actual starter integration with two minor-perspective public scenarios.
- Bilingual resident screen, evidence drilldown, explicit unknowns and fictional notice.
- Register-check integration; draft-only message to the owner.
- Reproducible export, licence notices, tests, public repository and demo recording.
- Validate with challenge owner that the example meets M1.

### Tier 2 — strong platform demonstration
- Three role surfaces, synthetic data-processing timeline and guided draft workflow.
- Versioned schema and claim-to-evidence mapping; missing/contradictory states.
- Evidence package export, source snapshot, bilingual parity tests, offline fallback.
- Accessibility and independent usability/domain feedback.

### Tier 3 — differentiators if validated in time
- RegelRecht second-case adapter, pinned and truly executed.
- LDV read-extension **mock** with documented field mapping, pagination and failures; no compliance claim.
- Embedded component in a simulated decision letter.
- Explicitly restricted AI drafting assistant with deterministic fallback and reviewer labels.
- PROV export of explanation-generation lineage and an evaluation report.

These tiers are **sequencing, not low ambition**: sophisticated engineering is valuable only if the primary journey, truthfulness and demonstrability remain intact.

---

## 10. Implementation sequence for a fast solo/AI workflow

### Phase 0 — verify constraints
Read current hackathon and pre-building rules; confirm AI use, submission constraints, licences, expected demo and challenge-owner availability. Do not assume preparation is permitted. Pin starter, toolchain and chosen source versions.

### Phase 1 — evidence backbone
1. Run starter tests and inspect the exact two scenario outputs.
2. Add a typed Python adapter and `EvidencePackage` schema.
3. Explicitly encode fixture/observed/simulated distinction and unknowns.
4. Map each NL/EN claim to source; map facts as scenario facts unless a real execution trace exists.
5. Unit tests enforce evidence type, missing values, two cases and no fictional identifier leaks.

### Phase 2 — full vertical slice
1. Resident case → explanation → evidence → mock draft.
2. Reviewer view from same package; no duplicated source-of-truth logic.
3. English and Dutch fully supported.
4. Add content warnings, translation review state and offline mode.

### Phase 3 — platform expansion
1. Synthetic event adapter + timeline; visible status for unavailable/disconnected/not applicable.
2. Registration quality workspace with existing `check.py`; R06 human-only check remains human-only.
3. Export reproducible evidence package and optionally PROV.
4. Evaluate one RegelRecht adapter as a time-boxed experiment; record run and version, and do not mix its outputs with gezag.

### Phase 4 — rigorous quality and demo
- Golden-case regression, fixtures vs simulated execution, property tests for unknown preservation, source lineage coverage and stale snapshot handling.
- Bilingual semantic equivalence, accessibility checks and at least one observed comprehension test.
- Mock adversarial questions, including “the algorithm has decided I have no authority” when the case says cannot determine.
- Test disconnected network, API failure and hidden/invalid inputs.
- Inspect all claims, links, licence notices and generated output. Record exact tests and uncovered gaps.
- Public repo, legal limitations, Alkemio submission, fallback demo video. Verify the deadline, currently described as 10 December 14:00 in the starter.

---

## 11. Evaluation framework

| Dimension | Metric / evidence | Boundary |
|---|---|---|
| Challenge validity | 4 Musts mapped to visible demo and open-source artefact | Confirm M1 with owner; scoring is jury's decision. |
| Evidence coverage | Share of substantive rendered claims with a typed source link | Traceability is necessary but not sufficient for semantic correctness. |
| Fidelity | All demo case results match pinned fixture; executed adapter compared to its own known tests | A passing fixture test does not validate Dutch law or actual BRP output. |
| Uncertainty | Unknown, not connected, unavailable and none present never collapse into each other | Include regression tests in both languages. |
| Contestability | User can identify what they would question and create a non-sent draft | Does not establish legal rights, validity of a filing, or actual redress. |
| Usability | Task-based observations: explain outcome, role, missing data, next action | Small hackathon tests are exploratory; do not generalise. |
| Accessibility | Keyboard, screen-reader spot checks, automated rules, zoom and language | Automated tools alone cannot certify WCAG conformance. |
| Translation | Key parity + bilingual review of all claims and warnings | Do not claim professional translation until someone qualified reviews it. |
| Security/privacy | Fixture-only e2e; no real BSNs, no personal data in logs or external AI prompts | Synthetic identifiers still can be unnecessary and confusing; remove them. |
| Resilience | Offline demo, pinned snapshot, no broken network prerequisite | External links may not work offline; local cached metadata and visible limitation. |

---

## 12. Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Overbuilding | Many features make the core demo fragile | Keep a working vertical slice at every phase; progressive scope cuts. |
| False execution trace | A cited fixture rule looks like proof of live computation | Evidence types visible on every view; no fake observed events. |
| Fictional decision looks official | Residents could mistake a demo for public service | Persistent demo banner; no official marks; no real data entry; no impersonated government hosting. |
| LLM invents facts or legal rights | Plausible prose can conceal unsupported claims | Reviewed deterministic templates as baseline; optional labelled suggestions; do not depend on an LLM for decisions. |
| Cross-language semantic drift | English may omit legal limits or invert uncertainty | Per-claim parity and bilingual review, no unreviewed official translation claim. |
| Counterfactual becomes advice | Altering protected/unrealistic facts could mislead | Only use supported genuine engine, label simulations, allow no legal-action recommendation without review. |
| Licensing contamination | Different EUPL/Apache/CC/branding restrictions; no-licence comparables | File-level inventory, original notices, proper attribution and compatibility review. |
| Mock reviewer = fake oversight | Fake approvals make a prototype appear institutionally validated | Demo users/events explicitly synthetic; record real review only when it happens. |
| Standards theatre | Mentioning LDV/PROV implies compliance | Publish mapping and limitations; validate against specific version before claiming compatibility. |
| Competitive pitch crowds out testing | A visually impressive product may mislead | Show actual tests and unresolved gaps to the jury. |

---

## 13. Investor / jury narrative

**One-liner NL:** “BesluitLens brengt de uitleg bij het besluit: begrijpelijk voor de inwoner, controleerbaar voor de professional en eerlijk over wat nog onbekend is.”

**One-liner EN:** “BesluitLens brings the explanation to the decision: understandable for residents, inspectable by professionals, and honest about what is still unknown.”

**Three-minute demo**
1. Open the fictional decision in Dutch; explain it is fixture-backed.
2. Select “Waarom?” and expose a fact, a public rule and their evidence types.
3. Switch to English with no lost state.
4. Switch to an indeterminate example; show unknown is not no authority.
5. Open the simulated correction/help flow; show nothing is sent.
6. Open review workspace and show missing actual execution trace.
7. Show register-quality draft and, if truly working, separate executable RegelRecht case.
8. Finish: open-source, standards-informed, designed to embed in services; not live government infrastructure.

---

## 14. Research bibliography

### Dutch primary resources
- [OneGov starter](https://github.com/govtechnl/onegov3-open-algoritme) and [judging criteria](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/docs/judging-criteria.md).
- [RvIG gezag specifications pinned to `1d73606`](https://github.com/BRP-API/brp-api-gezag/tree/1d736060ff14bb912c5e970ef6de4f07db2c1597/features/specs).
- [Geonovum TransparantieApp report](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-20260914/) and [UX report](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-go-ux-20260914/).
- [LDV core](https://logius-standaarden.github.io/logboek-dataverwerkingen/) and [read extension](https://logius-standaarden.github.io/logboek-extensie-lezen/).
- [RegelRecht](https://github.com/NederlandseDigitaleDienst/regelrecht); [MinBZK PoC](https://github.com/MinBZK/poc-machine-law).
- [Dutch Algorithm Register source](https://github.com/MinBZK/Algoritmeregister) and [Algoritmekader: reasons](https://algoritmes.overheid.nl/algoritmekader/voldoen-aan-wetten-en-regels/vereisten/awb-02-motiveringsbeginsel/).
- [Parliamentary communication on layered algorithmic transparency](https://zoek.officielebekendmakingen.nl/kst-26643-1372.html): a policy discussion, not a substitute for current legal advice.

### International practice and technical references
- [OGP: individual algorithmic transparency, France and Estonia](https://www.opengovpartnership.org/stories/open-algorithms-network-individual-transparency/).
- [UK ATRS source](https://github.com/co-cddo/algorithmic-transparency-recording-standard).
- [Canadian Directive on Automated Decision-Making](https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32592) and [AIA guidance](https://www.canada.ca/en/government/system/digital-government/digital-government-innovations/responsible-use-ai/automated-decision-making/algorithmic-impact-assessment.html).
- [W3C PROV data model](https://www.w3.org/TR/prov-dm/) and [Python implementation](https://github.com/trungdong/prov).
- [Docassemble](https://docassemble.org/) and [Document Assembly Line](https://assemblyline.suffolklitlab.org/).
- [OpenFisca trace](https://openfisca.org/doc/openfisca-web-api/trace-simulation.html), [AIX360](https://github.com/Trusted-AI/AIX360), [Responsible AI Toolbox](https://github.com/microsoft/responsible-ai-toolbox).
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [language-of-parts guidance](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html).

### Academic and user research
- [Nieuwenhuizen: Algorithm Registers](https://journals.sagepub.com/doi/10.1177/15701255241297107): qualitative Dutch register study.
- [TU Delft: Decision subjects' needs for meaningful contestability](https://repository.tudelft.nl/file/File_9c0f5639-3eba-40d8-ac4a-36f08130b038?preview=1): 21 qualitative interviews, context-specific.
- [Contestable Camera Cars](https://dl.acm.org/doi/fullHtml/10.1145/3544548.3580984): speculative design and 17 civil-servant interviews.
- [Explaining decisions through UI](https://dl.acm.org/doi/fullHtml/10.1145/3290605.3300789): interactive explanation experiment in a university-admissions context; not direct validation for public benefits or passport workflows.
- [Schmude et al.: Explainability and contestability](https://arxiv.org/abs/2504.18236): expert study and framework.
- [Freiesleben et al.: Contestability beyond XAI](https://arxiv.org/abs/2605.16041): preprint; distinguish recourse and challenge.

### Discovery / lower-evidence sources
- [PolicyTrace](https://github.com/Jermaine-Anugwom/policytrace), [Civic Pulse](https://github.com/RaghavS-45/civic-pulse), [Evidence-to-Decision](https://github.com/ganesh3202/Evidence-to-Decision), [Hacker News on Dutch public code](https://news.ycombinator.com/item?id=47945918), [Reddit discussion](https://www.reddit.com/r/learnmachinelearning/comments/1pqmype/ai_explainability_has_become_more_than_just_an/). Project and community claims are not treated as independent verification.
