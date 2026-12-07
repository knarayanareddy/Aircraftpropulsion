# BesluitLens — research and build plan

**Prepared:** 7 December 2026  
**For:** a solo participant in OneGov #3, 9–10 December 2026  
**Working language:** English; application and demo: Dutch and English  
**Status:** research and proposed design, not a built or legally approved service.

## Executive recommendation

Build a small, bilingual **decision-explanation demonstrator**, not an automated decision-maker or a free-form legal chatbot. It should turn two selected fictional RvIG test cases and the challenge starter's fictional travel-document context into an understandable narrative with a clearly labelled, inspectable chain of supporting evidence. The system must say that the expected algorithm outcome is taken from a pinned test fixture: **the starter does not actually run the RvIG algorithm**. It must also distinguish a fictional application workflow from an actual municipal decision.

The strongest demo is not a glossy dashboard; it is a credible answer to: **“What information supports this statement, what is not known, and who decides?”** A secondary feature is a draft-only feedback note showing where the register snapshot does not answer questions a resident might have.

**Recommendation:** Python adapter around the existing starter; export two or three reviewed structured JSON cases at build time; static bilingual web app with no runtime API dependency. This preserves a simple demo, works offline after assets are available, supports static hosting if desired, and avoids porting the starter logic to JavaScript. Explain that fixture export is precomputed, not a live BRP call or general-purpose inference engine. A local API can be an optional later phase.

**Key innovation:** not merely citing a rule, but showing an auditable and honest *evidence boundary*: expected test outcome vs. rule specification vs. registration metadata vs. fictional municipal procedure vs. genuinely missing information. This can be done without pretending to reconstruct an unobserved execution trace.

---

## 1. Scope and method

### Research question
How can a solo developer build a credible, understandable and contestable bilingual explanation of a fictional public-sector decision context on the Open Algorithm starter, while meeting the hackathon's stated requirements and avoiding claims the supplied evidence does not support?

### Sources and diligence
- Read the actual [starter repository](https://github.com/govtechnl/onegov3-open-algoritme), `CHALLENGE.md`, `START_HERE.md`, judging criteria, use-case and layers documentation, the explainer code, and representative data files.
- Executed its test suite in the available environment: **46 passed**. Executed its CLI against selected cases and inspected JSON output. This is not an independent legal or security audit.
- Cloned and inspected selected reference repositories: RvIG gezag (`1d73606`), Civic Pulse (`cd98031`), PolicyTrace (`76c2cba`), Geonovum UX (`10d61ab`), Utrecht design system (`d17da9b`). These are source inspections, not full dependency, safety or deployment audits.
- Searched Dutch government materials, a regulator's consultation document, design standards, peer-reviewed/preprint literature, GitHub, Reddit, Hacker News and publicly indexed X. Platform search is incomplete and X posts were not systematically accessible. No claim of systematic literature review, representativeness, or exhaustive search is made.
- Reddit and Hacker News are used only for practitioner concerns, not as evidence of legal obligations. Projects' README claims are treated as project claims, not independently measured results.

### Time and source limitations
The register snapshot and source code are dated and may differ from live systems; the repo's Dutch challenge text prevails over its English working translation. Verify the current rules, deadlines and any updated starter before submitting. Nothing here establishes actual Awb/AVG compliance or constitutes legal advice. Ask the challenge owner and a public-law mentor to review the scope and wording.

---

## 2. What the challenge actually requires

The [challenge-specific criteria](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/docs/judging-criteria.md) define four blocking Musts:

| ID | Must | BesluitLens evidence |
|---|---|---|
| M1 | Prototype shows how an understandable *motivering* comes about for at least one concrete decision | Fictional passport application context → labelled test outcome → explanation and source trail. Confirm with owner that our fictional example is sufficiently concrete. |
| M2 | Understandable for the resident, *kenbaar*, without legal jargon | Reviewed Dutch output and documented short comprehension test with a non-team participant. English is supplemental, not a replacement for Dutch. |
| M3 | Works with starter gezag determination or comparable public-rule/source algorithm | Uses pinned RvIG scenarios and starter's explainer; explicitly says we replay expected outcomes rather than execute Java. |
| M4 | Open source, with explanation of approach | Public repo, licences and provenance notices, README, reproducible build and tests, Alkemio submission. |

Desirable criteria include fact/rule trace, registration gaps signalled to an owner, reusable templates, and a traceable explanation-generation process. A second algorithm is a bonus, not a requirement. The starter says submission is via Alkemio before **10 December 14:00**; confirm current organiser instructions.

---

## 3. What is already in the starter — and what it means

### 3.1 Available building blocks

| File or module | What it does | How to use it |
|---|---|---|
| `data/rvig-gezag/scenarios.json` | Pinned conversion of RvIG Gherkin specifications: **294 test cases and 307 expected outcomes**, source file and line, scenario facts and rule text | Use scenario IDs and expected outcomes as **fixtures**. Do not expose the test BSN-like identifiers in the UI. |
| `tooling/openalgoritme/specs.py` | Loads, lists and formats test scenarios | Use to inspect source cases and output types. |
| `tooling/openalgoritme/explain.py` | Deterministically assembles Dutch sections, case facts, rule text, outcome templates and a document-level audit dictionary | Wrap and improve this; do not label the current document-level audit as sentence-level provenance. |
| `data/uitleg/gezag.yaml` | Templates for outcome meanings and explanatory text | A foundation for reviewed Dutch, but needs source-aware adaptation and bilingual content. |
| `data/besluiten/reisdocument-minderjarige.yaml` | Fictional municipal application context, sources, and per-outcome consequences | Use as illustrative **scenario**, not evidence of real municipal procedure. Some next-step wording needs legal review before being shown as advice. |
| `data/algoritmeregister/gezag-61781447.json` | Dated register snapshot | Establishes general context and metadata—not the individual case inputs or actual decision. |
| `tooling/openalgoritme/check.py` | Eleven checks of register completeness, plus draft message | A useful supplementary reviewer view. It does not establish semantic quality or official publication-standard compliance. |
| `docs/use-case-gezag.md` and `docs/layers.md` | Context, limitations, areas for improvement | Use as a source of constraints and mentor questions. |

Sources: [use case](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/docs/use-case-gezag.md), [scenarios README](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/data/rvig-gezag/README.md), [explain.py](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/tooling/openalgoritme/explain.py), [registration checks](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/docs/registration-check.md).

### 3.2 Essential truth: no live algorithm execution

The starter states that RvIG's Java module needs a database with BRP data and **is not run**. The test scenarios contain expected results. Thus BesluitLens can explain how its demo text is assembled *from published example fixtures and documentation*; it cannot honestly say it observed an actual execution, knows a real decision's decisive inputs, or has proven that the published expected output was produced by running the algorithm.

Similarly, the sample passport procedure is **fictional**. An application or an algorithm output is not automatically an actual administrative decision. If the demo shows a mock decision, label it a fictional example and get the challenge owner to confirm it is a suitable M1 demonstration. Never claim an official authority approved it.

### 3.3 Gaps that create the actual opportunity

1. `explain()` lists the scenario's `given` steps, including facts that may not have been decisive. **Being present in a test fixture is not proof of causal importance.**
2. The output includes a rule reference and document-level audit, not a verified execution trace or sentence-to-source graph.
3. The explanatory text can mix a real public rule, an expected fixture output and a fictional municipality's procedure without strongly distinguishing their evidence status.
4. The starter's registration check is mostly field-presence oriented. An “ok” field is not proof that its content is accurate, legally adequate or understandable.
5. The code's `gevolg` uses the first outcome; multi-outcome and unsupported situations require explicit handling. Do not generalise to every fixture without tests.
6. A canned next step such as “ask for an extract” is not necessarily the correct procedure for every person's case. Treat as a fictional illustrative next step subject to domain review.
7. The starter provides Dutch text but not a complete independently reviewed English translation.

**Prior-answer correction:** my earlier phrasing that the solution could use the “algorithm outcome from rules” was too strong. For this starter the algorithm is not executed: outputs are pre-specified test expectations.

---

## 4. Research synthesis: what meaningful explanation requires

### 4.1 Register transparency ≠ explanation of a specific decision
The [Dutch Algorithm Register itself](https://algoritmes.overheid.nl/en/footer/over) says it helps make algorithms discoverable and understandable and that it is not complete. Research on Dutch registers cautions that entries can be selective and may create a false impression of transparency ([Nieuwenhuizen, *Algorithm Registers*](https://journals.sagepub.com/doi/10.1177/15701255241297107)).

**Design implication:** show separate labels for “about the algorithm”, “the fictional case”, and “the fictional decision context”. Never fill a case-specific gap using generic register metadata.

### 4.2 Explanation ≠ contestability
Research distinguishes understanding an outcome from being able to question it or correct erroneous inputs ([Schmude et al., 2026](https://arxiv.org/abs/2504.18236); [Freiesleben et al., 2026, preprint](https://arxiv.org/abs/2605.16041)). These are conceptual findings, not evidence that any particular UI creates effective legal redress.

**Design implication:** a “Something is wrong” section should distinguish:
- a suspected incorrect underlying record;
- uncertainty in the example's algorithmic result;
- a question about the administrative decision;
- a formal objection against an actual decision, where applicable.

The demo can show example pathways and a draft note, but must not pretend to submit corrections, send complaints, calculate deadlines or provide an assessment of the likelihood of success.

### 4.3 Layered explanations work better than a wall of technical detail
A 2023 experimental study found context-dependent effects of explainability and accessibility on perceived trustworthiness; its scenarios do **not** validate BesluitLens or prove that explanation creates trust ([Grimmelikhuijsen](https://onlinelibrary.wiley.com/doi/10.1111/puar.13483)). Another Dutch study argues for audience-sensitive, socio-technical explanations ([ter Halle & de Vries](https://openlib.tugraz.at/download.php?id=6784dc9d69efe&location=browse)).

**Design implication:** first show the understandable outcome and next action; allow the user to open facts, sources and evidence status on demand. Avoid positioning trust itself as the outcome: a good explanation should permit disagreement.

### 4.4 Uncertainty is a first-class state
The OpenFisca community has documented a pattern separating a value from whether it is known, with dependency traces. The author also calls the approach cumbersome and not generally native to arbitrary OpenFisca models ([explanation example](https://medium.com/computational-law-diary/explainable-openfisca-4c718d0fdc58); [limitations](https://medium.com/computational-law-diary/using-openfisca-as-an-expert-system-engine-e291ddc50815)).

**Design implication:** use known/unknown/not-applicable/unsupported explicitly in our own data model. For this fixture-backed MVP, do not infer unknown dependencies or compute novel outcomes.

### 4.5 Explainability needs evidence, not just generated prose
The Dutch Data Protection Authority's [2026 consultation draft](https://www.autoriteitpersoonsgegevens.nl/en/system/files?file=2026-04%2FRight+to+explanation+automated+decision-making+consultation.pdf) discusses general and personal explanations for applicable automated-decision cases. It is a **consultation draft**, not a blanket legal ruling on this prototype; its GDPR scope must not be conflated with all algorithm-assisted administrative processes. A December 2026 [preprint](https://arxiv.org/abs/2612.04020) also examines limitations of post-hoc explanations; it is not settled authority.

**Design implication:** start with curated structured evidence and verified templates; do not ask an LLM to reconstruct an unobserved decision. An exact quote can be authentic but still misapplied, incomplete or irrelevant. Human legal and domain review remain necessary.

---

## 5. Open-source and comparable project assessment

Ratings below describe usefulness **for this two-day scope**, not software quality. Where a project is referenced only conceptually, no code reuse is assumed.

| Project | Evidence inspected / licence | Valuable pattern | What to borrow | Decision / caution |
|---|---|---|---|---|
| [Open Algorithm starter](https://github.com/govtechnl/onegov3-open-algoritme) | Repo and code at `7fc88e3`; code Apache-2.0, docs/data CC BY 4.0 with exceptions | Existing fixtures, reproducible explainer and checks | Fork/wrap; retain notices and source links | **Adopt**. Respect nested RvIG EUPL files. |
| [BRP-API/brp-api-gezag](https://github.com/BRP-API/brp-api-gezag) | `1d73606`; EUPL-1.2; same upstream commit as fixture | Public Gherkin rules and scenario examples | Source links and specification evidence | **Adopt as source**, not a real-time decision engine. Explain that fixture outcome is expected, not observed. |
| [Geonovum TransparantieApp user research](https://github.com/Geonovum/TransparantieApp-Gebruikers-Onderzoek-UX) | `10d61ab`; repo includes W3C software/document licence and reuse notices | Dutch public-service user research, “why” and assistance patterns | Review research and adapt a clear “why / help” interaction | **High-value design reference.** Read full study before citing detailed findings; do not claim its participants tested our product. |
| [Geonovum TransparantieApp report](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-20260914/) | Official project report | Logging data usage is distinct from explaining how data contributed to a decision | Precisely identify our contribution and future interoperability | **Reference**. It explicitly identifies the current gap between data-use logging and reasons. |
| [Civic Pulse](https://github.com/RaghavS-45/civic-pulse) | `cd98031`; `src/verify.ts`, `src/eligibility.ts`, `src/lib/i18n.ts` inspected by file listing and README; no root licence found | Bilingual offline fixtures, quote checking, unknown state | Conceptual pattern: deterministic core; clearly labelled unsupported answers | **Inspiration only**: no licence verified; do not copy code or assets. README functionality and safety claims not independently validated. Exact quote matching does not establish legal correctness. |
| [PolicyTrace](https://github.com/Jermaine-Anugwom/policytrace) | `76c2cba`; MIT; code layout examined, not run | Synthetic cases, versioned policy, unknown/manual-review path | Borrow evidence-contract ideas; optionally inspect focused functions | **Inspiration**, not required runtime dependency. Different jurisdiction and domain. |
| [OpenFisca](https://github.com/openfisca/openfisca-core) | Project docs; AGPL-3.0 on core | Trace model of input → intermediate dependency → output | Vocabulary and trace-design concepts | **Do not integrate for MVP**. Different engine, additional setup and licensing obligations; it does not execute RvIG fixture cases automatically. |
| [NL Design System](https://github.com/nl-design-system) / [Utrecht](https://github.com/nl-design-system/utrecht) | `d17da9b`; EUPL-1.2 software; [NOTICE](https://github.com/nl-design-system/utrecht/blob/main/NOTICE.md) restricts Utrecht logo and brand elements, notes fonts | Accessible, reusable government-oriented component architecture | Semantic HTML, accessible component patterns; consider white-label packages with own design tokens | **Evaluate selectively**. No Utrecht logo, branding or restricted fonts. Verify licences and package versions; use plain HTML if package setup costs too much. |
| [ProvExplain](https://explain.openprovenance.org/) | Research demonstration website | User-oriented provenance views | Distinguish short explanation from deeper provenance | **Inspiration**, not an install recommendation. |
| [Algorithm Register tracker](https://github.com/schellevis/algoritmeregister) | README inspected; licence not established here | Versioning and change monitoring of register metadata | Consider dated snapshot and source diff as a future feature | **Defer**. Unofficial API details can change; do not depend on it at demo time. |

**Not recommended for MVP:** RAG, vector database, identity/login, automatic ingestion of arbitrary decisions, multi-agent orchestration, a genuine BRP connection or a general policy engine. These expand the attack surface and create claims we cannot substantiate in a two-day demo.

### Community and forum evidence
A [Reddit discussion](https://www.reddit.com/r/learnmachinelearning/comments/1pqmype/ai_explainability_has_become_more_than_just_an/) debates whether explanation, accountability and human review are sufficient; one commenter incorrectly implies AI-generated explanations necessarily reveal how decisions were made. A [Hacker News thread](https://news.ycombinator.com/item?id=16613168) includes a useful concern: a person needs to see potentially incorrect inputs, not merely be told an algorithm was used. Its legal assertions and counterfactual suggestions are contested comments and are **not legal authority**. Search on X found public discussion of the register, but no sufficiently relevant, verifiable implementation that should influence the MVP. Search visibility and access limitations mean absence of results is not evidence of absence.

---

## 6. Product specification

### 6.1 User and problem

**Primary demo user:** a fictional parent or guardian reading a fictional municipality's explanation of a travel-document application.  
**Secondary user:** a municipal reviewer or algorithm owner inspecting supporting evidence and a draft registration gap.  
**Non-goal:** offering actual case advice, producing actual legal notices, calculating formal objection deadlines, correcting BRP data, or making real-world decisions.

### 6.2 User journey and bilingual labels

| Step | Dutch UI | English UI | Evidence / guardrail |
|---|---|---|---|
| Notice | **Demonstratie met fictieve gegevens** | **Demonstration using fictional information** | Persistent; not government-branded. |
| Scenario | **Kies een voorbeeld** | **Choose an example** | Exactly curated fixture-backed cases. |
| Algorithm output | **Wat zegt het voorbeeld?** | **What does the example show?** | Says this is an expected test outcome, not a live BRP result. |
| Meaning | **Wat betekent dit voor deze aanvraag?** | **What does this mean for this application?** | The municipal workflow is fictional and reviewed, not an official decision. |
| Facts | **Welke gegevens staan in het voorbeeld?** | **Which facts are in the example?** | Identify source; avoid stating that every fixture fact was used in a real calculation. |
| Source | **Waar komt deze uitleg vandaan?** | **Where does this explanation come from?** | Per-claim links and evidence type; distinguish documentation from execution evidence. |
| Uncertainty | **Wat weten we niet?** | **What do we not know?** | Explicitly distinguish “cannot determine authority” from “nobody has authority”. |
| Help | **Klopt er iets niet?** | **Does something look wrong?** | Informational mock pathways, no submissions or success prediction. |
| Review | **Bekijk de verantwoording** | **View the evidence record** | IDs, pinned source versions and missing context, with no invented reviewer. |
| Switch | **Nederlands / English** | **Nederlands / English** | Translate both interface and curated case content; version and review both. |

### 6.3 Curated scenarios

1. **Joint parental authority:** starter ID `twee-ouders-met-relatie:19`; expected joint-parental-authority outcome. Describe the expected test fixture result, not live execution.
2. **Cannot determine:** `niet-ingezetene:40` produces the `niet_te_bepalen` expected outcome and is compatible with the starter's minor-perspective travel-document context. Emphasise that indeterminacy is **not** a finding that nobody has authority.
3. **Optional edge case:** choose another minor-perspective scenario after inspecting its outcome and legal relevance. Add only when the first two are independently correct.

A source step can be shown as **scenario information**. Only call it “decisive” if a reviewer can justify that claim using the actual rule specification and a carefully defined explanation method; otherwise say “the example includes …” or “the public rule refers to …”.

### 6.4 Candidate UI copy — for review, not official advice

**NL:** “Dit is een fictief voorbeeld. De uitkomst hieronder komt uit een openbaar testvoorbeeld. BesluitLens heeft geen verbinding met de BRP en neemt geen besluit.”

**EN:** “This is a fictional example. The result below comes from a public test case. BesluitLens is not connected to the BRP and does not make a decision.”

**NL, unknown:** “In dit voorbeeld kan uit de beschikbare gegevens niet worden vastgesteld wie het gezag heeft. Dat betekent niet dat niemand gezag heeft.”

**EN, unknown:** “In this example, the available information does not establish who has parental authority. This does not mean that no one has parental authority.”

**NL, next steps:** “Heeft u vragen over een echt besluit? Bekijk de uitleg en contactgegevens in de brief van de organisatie. Dit voorbeeld kan geen bezwaar indienen of bepalen welke termijn voor u geldt.”

**EN:** “Have questions about a real decision? Check the explanation and contact details in the organisation’s letter. This example cannot submit an objection or determine the deadline that applies to you.”

Both language versions require a Dutch-speaking domain reviewer. The English is an explanatory translation, not an official translation of legal texts. For quoted Dutch source text show the original and label the translation.

---

## 7. Technical blueprint

### 7.1 Recommended static architecture

```text
Pinned starter assets + case fixtures + snapshot
             │
      Python export adapter
  (starter explainer + curation map)
             │
  Validated, versioned case JSON
  ├─ NL and EN reviewed text
  ├─ supporting refs + evidence types
  └─ explicit unknowns and limitations
             │
Static responsive web application
  ├─ bilingual citizen view
  ├─ expandable reviewer/evidence view
  └─ downloadable example record, optional
```

The export occurs during development/build, not in the browser. Pin the starter commit and dependencies. If deployed statically, all exported fixtures are public: include no real personal data or unnecessary fictional BSN-like values. Vercel or another host is optional and must be labelled as a demo host, not evidence of digital sovereignty. For maximum resilience maintain a tested local static-server fallback; do not assume an externally hosted preview will work offline.

### 7.2 Honest evidence model

Example illustrative schema; the strings below are not real case assertions:

```json
{
  "schema_version": "1.0",
  "case_id": "niet-ingezetene:40",
  "case_type": "public_test_fixture",
  "execution_status": "not_executed_expected_outcome_only",
  "decision_context_status": "fictional_example_not_actual_notice",
  "outcome": {"type": "niet_te_bepalen", "status": "expected_fixture_result"},
  "claims": [
    {
      "id": "outcome_explanation",
      "text": {"nl": "[reviewed Dutch text]", "en": "[reviewed English text]"},
      "evidence": [{"type": "fixture_expected_outcome", "ref": "case:outcomes"}],
      "review_status": "not_yet_reviewed"
    }
  ],
  "sources": [{"type": "rule_specification", "commit": "1d736060ff14bb912c5e970ef6de4f07db2c1597", "url": "https://github.com/BRP-API/brp-api-gezag/tree/1d736060ff14bb912c5e970ef6de4f07db2c1597/features/specs"}],
  "unknowns": ["actual_execution_trace", "actual_municipal_decision", "real_case_data"]
}
```

The curation map should contain source references and reviewed claims, **not** hardcoded fabricated execution events. Record version/date for source snapshot, fixture commit, case ID, adapter version and template version. A content hash could identify a file, but does not prove the underlying facts are true, provide secure timestamping or make a log tamper-proof.

### 7.3 Suggested files

```text
besluitlens/
  upstream/                    # forked or pinned starter; preserve notices
  adapter/export_cases.py      # imports/uses starter Python modules
  adapter/curation.yaml        # reviewed claim and source associations
  schemas/explanation.schema.json
  public/cases/*.json          # generated, fictional, no identifiers
  src/                         # small static web UI
  locales/nl.json
  locales/en.json
  tests/                       # data, translation, UI and evidence tests
  docs/research.md
  docs/limitations.md
  docs/licences-and-attribution.md
  docs/demo-nl-en.md
```

For an even smaller build, use server-rendered Python or plain HTML/JS; React is optional. If a web framework is chosen, lock versions and avoid external font/CDN requirements in the demo. No login or database is necessary.

### 7.4 Bilingual implementation details

- UI, cases, evidence labels, limitations, errors and exports must all be available in both NL and EN for the supported two cases. Do not translate only the buttons.
- Maintain a shared stable claim ID with separate `nl` and `en` text, source references and review state. No translated text may add a fact or change certainty.
- If a translation is not reviewed, show the Dutch original with `lang="nl"` and a clear “translation not reviewed” label rather than silently presenting it as authoritative.
- Set document `<html lang="nl">` or `<html lang="en">` to match the selected language and mark any embedded foreign-language passage with its own `lang` where needed. [WCAG language guidance](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html).
- Ensure keyboard operation, visible focus, labels, sensible headings, contrast, text zoom, responsive layout and screen reader names. Automated checks are useful but not sufficient to certify WCAG compliance.
- Preserve scenario selection when toggling language; use locale-independent stable IDs. No untranslated placeholders in the main demo path.

### 7.5 AI usage policy

Use AI during development for researching leads, drafting code and translations, generating test ideas and explaining code to you. Every AI-produced claim is checked against sources; both languages are reviewed by a competent speaker. Runtime AI is **off by default**. If added later, it may propose alternate phrasing from a limited evidence record, but its output must remain unverified until reviewed; deterministic quote matching or a second model cannot guarantee semantic fidelity. Never place real personal data, private material or credentials in prompts.

---

## 8. Evaluation and acceptance gates

| Dimension | Test | MVP acceptance |
|---|---|---|
| Scenario fidelity | Compare displayed outcome and case ID with pinned fixture | Both selected cases match fixture; no assertion of live execution. |
| Uncertainty | `niet_te_bepalen` and missing fields | Never rendered as “no one has authority”; missing is not false. |
| Evidence | Validate source refs and support types for each substantive claim | Every substantive claim has at least one labelled supporting reference **and** manual semantic review. A link alone is not proof. |
| Fictional decision boundary | Inspect all screens | Fictional application/municipality visible; no claim of a real decision or BRP connection. |
| Reproducibility | Rebuild and compare stable content | Same pinned inputs produce same case content; timestamps isolated if added. |
| Languages | Key parity; manually compare paired claims | Both demo paths fully bilingual; original Dutch quotations marked; no stronger EN claims. |
| User understanding | Ask at least one person outside the project to explain the outcome, identify uncertainty and state a next step | Record task, feedback and changes; sample is exploratory, not statistically representative. |
| Accessibility | Keyboard, zoom, mobile, headings, `lang`; run automated scanner | No known blocker on demo paths; report actual tests, no blanket conformance claim. |
| Failure | Unknown case, missing source, unsupported language, stale snapshot | Fail clearly; do not fabricate output. |
| Privacy | Scan generated JSON/UI/logs | Fictional only; omit test BSN-like values; no analytics or real case input. |
| Role clarity | Explain who provides expected result and who takes decisions | Separates algorithm output, fictional decision context and human role. |
| Registration check | Inspect draft and R06 | Field checks not treated as semantic verification; manual R06 cannot be asserted verified automatically; never send a message. |

### Suggested user test
Give the participant the unknown-outcome case without coaching. Ask: (1) What does the example say? (2) Does it say no one has parental authority? (3) Did the app make a real decision? (4) Where would you look if a real letter were wrong? (5) Which sentence is confusing? Record what they say and change one confusing part. Do not claim an improvement score unless it was actually measured.

---

## 9. Two-day solo delivery roadmap

### Before the event, if rules permit
1. Read the current Dutch brief, event rules and submission criteria. Confirm what preparation and reuse are allowed; do not assume prebuilding or AI use is unrestricted.
2. Run starter tests locally; save environment and commit versions.
3. Read both selected scenario outputs, source rules, fictional decision YAML and register checks. Prepare the licence inventory.
4. Pre-draft questions for the challenge owner; don't present unreviewed Dutch as validated.

### Day 1: create the minimum valid vertical slice
- **Hour 0–1:** confirm with owner that the fixture-backed fictional decision context satisfies M1 and is accurately presented; confirm what outcome they expect and how they want source and procedural limits displayed.
- **Hour 1–3:** wrap `explain.py`, export the two examples, establish evidence types and label all missing execution evidence.
- **Hour 3–5:** render one end-to-end Dutch case and its reviewer view; add NL/EN dictionaries and build-time validation.
- **Hour 5–7:** add the uncertain case, review source links, write tests, remove unwanted identifiers.
- **End of day 1 gate:** working offline demo of both cases; every Must has at least one visible piece of evidence.

### Day 2: evidence, human review, and submission
- **Morning:** obtain Dutch-language/domain feedback; make a small number of corrections; add the registration-quality view, user test and accessibility passes.
- **By ~12:00:** freeze features; run tests, regenerate fixtures, verify licences, README and limitations.
- **Before 14:00:** publish repo and submit via Alkemio; record backup walkthrough. Verify actual deadline with organisers.
- **Final pitch:** demo one clear case, switch language, show indeterminate case, open evidence view and explicitly explain that no live algorithm/BRP/municipality is connected.

### Scope cuts if behind
1. Drop styling framework and use semantic HTML.
2. Drop registration feedback view.
3. Drop live hosting; use local static demo and recording.
4. Keep both languages, two supported cases, uncertainty labels, source links and Musts.
5. Do not sacrifice accurate evidence labels to make the demo look more advanced.

---

## 10. Pitch and judge Q&A

### 45-second Dutch pitch

“Een overheidsregister vertelt welk algoritme bestaat, maar een inwoner wil weten wat een uitkomst voor een aanvraag betekent. BesluitLens maakt die uitleg begrijpelijk en controleerbaar. In dit fictieve voorbeeld gebruiken we openbare testgevallen van RvIG en tonen we welke informatie, regels en bronnen bij de uitleg horen. Als de uitkomst niet te bepalen is, zeggen we dat duidelijk. De uitleg is beschikbaar in het Nederlands en Engels. Dit is een prototype: we draaien het gezagsalgoritme niet live, hebben geen verbinding met de BRP en nemen geen echt besluit.”

### English equivalent

“An algorithm register can tell us what an algorithm is, but a resident needs to understand what an outcome means for an application. BesluitLens makes that explanation understandable and inspectable. This fictional demonstration uses public RvIG test cases and shows the information, rules and sources behind the explanation. When the result cannot be determined, we say so clearly. It works in Dutch and English. This is a prototype: we do not run the authority algorithm live, connect to the BRP, or make a real decision.”

### Likely questions
- **Does it run the government algorithm?** No. It displays expected outcomes from pinned public test fixtures.
- **Is it a real municipality or decision?** No. The travel-document workflow is fictional; the rule specifications and register snapshot are real public reference material.
- **How do you know a fact was decisive?** For the MVP, fixture facts are labelled as scenario facts; only make a stronger claim where it has been separately justified and reviewed. There is no observed execution trace.
- **Is it legally compliant?** It is a research prototype, not legal advice or a compliance assessment. Domain review and a real system's evidence and governance would be required.
- **Why not a chatbot?** Unconstrained text can invent the basis of a decision. A reviewed structured record supports a safer baseline. AI may assist authors later, with oversight.
- **What is reusable?** The evidence contract, bilingual templates, unknown-state treatment and evaluation harness; a second algorithm still requires mapping, real evidence and expert validation.
- **How does it help correct a real mistake?** The prototype illustrates possible pathways but does not send a correction or objection. Real channels depend on the authority and situation.

---

## 11. Legal, privacy, governance and licensing checkpoints

- **Awb:** the challenge focuses on reasoned and understandable administrative decisions. The starter refers to articles 3:46 and 3:47; relevance and adequacy depend on the actual decision and procedure. The official statutory source is [wetten.overheid.nl](https://wetten.overheid.nl/BWBR0005537). Do not represent the prototype as an official notice.
- **Objection:** six weeks is a general rule, but routes, triggering events, exceptions and notice requirements depend on the case. Rely on the actual decision's legal-remedies notice and a qualified advisor; do not calculate deadlines in MVP. [Government example](https://www.rijksoverheid.nl/ministeries/ministerie-van-financien/contact/bezwaarschrift-indienen/indienen-bezwaarschrift-directie-juridische-zaken).
- **GDPR/AVG:** not every algorithm-assisted process falls under GDPR Article 22; the latter has specific conditions. A regulator's draft guidance is not a blanket certification. No real personal data should enter the prototype.
- **Rights to source material:** the main starter describes Apache-2.0 code and CC BY 4.0 documentation/data, but RvIG-derived material is EUPL-1.2 with attribution and modification notices. Keep existing licence files, record where files came from, and check file-level compatibility and obligations before distribution. Do not assume a single blanket licence can overwrite third-party obligations.
- **Utrecht branding:** the Utrecht project NOTICE restricts its logo and house style and flags font rights. Use your own visual identity and check the relevant component-package notices.
- **Civic Pulse:** no licence was found in the root of the inspected clone. Public source visibility is not permission to copy; take ideas only unless permission or licensing is established.
- **Governance:** clearly identify what is reviewed, by whom, when, and against which version. Do not manufacture human-review records. Display “not reviewed” until a review has actually happened.
- **Security:** no real identity, no authentication, no public mutable case data, no live LLM requirement, no real submissions. A future production design would need DPIA, threat modelling, accessibility assessment, authoritative source integration and designated operational ownership.

---

## 12. Questions for the challenge owner

1. Does a fixture-backed expected algorithm result plus a clearly labelled **fictional** passport-decision example meet M1, or do you expect a different decision artefact?
2. Which two `scenarios.json` IDs best represent a normal and a hard case? Which claims may we safely say are relevant rather than merely present?
3. Are the consequences and next steps in `reisdocument-minderjarige.yaml` appropriate for a demo, and which wording should be replaced or caveated?
4. What is the desired interpretation of “trace linked to the audit trail” when an actual RvIG execution trace is unavailable?
5. Can a lawyer review our Dutch and English explanation and the distinction between correction, questions and objections?
6. Are there specific bilingual or accessibility expectations, approved assets, pitch timing, AI-use disclosure or preparation rules?
7. Are there acceptable ways to demonstrate the algorithm owner's feedback loop without sending any actual messages?

---

## 13. Research references and evidence quality

**Primary / project sources**
1. [OneGov Open Algorithm repository](https://github.com/govtechnl/onegov3-open-algoritme), [criteria](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/docs/judging-criteria.md), [use case](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/docs/use-case-gezag.md), [explanation code](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/tooling/openalgoritme/explain.py), [fixture data](https://github.com/govtechnl/onegov3-open-algoritme/blob/main/data/rvig-gezag/README.md).
2. [RvIG public gezag specifications, pinned commit](https://github.com/BRP-API/brp-api-gezag/tree/1d736060ff14bb912c5e970ef6de4f07db2c1597/features/specs).
3. [Dutch Algorithm Register: about](https://algoritmes.overheid.nl/en/footer/over); [Gegevens bij Besluiten, KOOP](https://www.koopoverheid.nl/diensten/gegevens-bij-besluiten).
4. [Geonovum TransparantieApp report](https://docs.geostandaarden.nl/ldv/def-hr-transparantieapp-20260914/) and [UX repository](https://github.com/Geonovum/TransparantieApp-Gebruikers-Onderzoek-UX).
5. [AP consultation draft on explanation](https://www.autoriteitpersoonsgegevens.nl/en/system/files?file=2026-04%2FRight+to+explanation+automated+decision-making+consultation.pdf); consult status and legal applicability before reliance.
6. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [language of parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html).

**Research**
7. [Nieuwenhuizen: Algorithm Registers](https://journals.sagepub.com/doi/10.1177/15701255241297107) — qualitative study; useful for register limitations.
8. [Grimmelikhuijsen: Explaining Why the Computer Says No](https://onlinelibrary.wiley.com/doi/10.1111/puar.13483) — experimental scenarios; findings are context-dependent.
9. [Schmude et al.: Explainability and contestability](https://arxiv.org/abs/2504.18236) — expert interview study, conference paper.
10. [Freiesleben et al.: Rethinking algorithmic contestability](https://arxiv.org/abs/2605.16041) — preprint, conceptual/technical argument.
11. [Seyfert et al.: When EU courts ask for explanations](https://arxiv.org/abs/2612.04020) — 2 December 2026 preprint, not authoritative legal advice.

**Comparables and discussion**
12. [OpenFisca trace documentation](https://openfisca.org/doc/openfisca-web-api/trace-simulation.html) and [uncertainty discussion](https://medium.com/computational-law-diary/explainable-openfisca-4c718d0fdc58).
13. [PolicyTrace](https://github.com/Jermaine-Anugwom/policytrace), [Civic Pulse](https://github.com/RaghavS-45/civic-pulse), [NL Design System](https://github.com/nl-design-system), [Utrecht NOTICE](https://github.com/nl-design-system/utrecht/blob/main/NOTICE.md), [ProvExplain](https://explain.openprovenance.org/).
14. [Reddit discussion](https://www.reddit.com/r/learnmachinelearning/comments/1pqmype/ai_explainability_has_become_more_than_just_an/) and [Hacker News discussion](https://news.ycombinator.com/item?id=16613168): anecdotal practitioner perspectives, not validated evidence or legal interpretation.
