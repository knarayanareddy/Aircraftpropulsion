# Prompt: build BesluitLens end to end

I am giving you a ZIP containing the official OneGov Open Algoritme starter, its challenge brief, research, and selected reference materials. Act as my lead product designer, engineer, accessibility specialist, and technical researcher. I am a highly capable solo builder using AI agents; do not artificially constrain the scope to a minimal landing page or a few static mockups. Build the strongest coherent, polished, working prototype you can, while remaining scrupulously honest about data and integration status.

## First: orient yourself

1. Unzip the archive and read `README-START-HERE.md` and this prompt.
2. Read `challenge-starter/CHALLENGE.md`, `START_HERE.md`, `docs/judging-criteria.md`, `docs/use-case-gezag.md`, `docs/registration-check.md`, `tooling/README.md`, and the original challenge PDF in `challenge-starter/resources/`. If the Dutch brief and a summary disagree, prioritise the original brief and flag the discrepancy. Inspect the actual starter code, fixtures, licences and tests rather than relying only on the research summaries.
3. Read both reports in `research/`. The north-star report supersedes the earlier report's intentionally narrow scope, but the original contains useful technical and bilingual detail. Verify consequential claims against the included source and linked primary sources.
4. The challenge's upstream repository is **https://github.com/govtechnl/onegov3-open-algoritme**; the packaged snapshot is pinned to `7fc88e3e991e3995c687e7eeadf1f16e01f0e8fa`. Use the supplied snapshot as the working base. If you can access GitHub, compare current upstream without silently changing the base; cite the version you actually use. Respect `LICENSE`, `LICENSE-DATA`, upstream notices, and attribution.
5. Make sensible autonomous technical and design decisions, document assumptions, and start building. Ask me questions only if genuinely blocked. Do not stop after producing a plan, wireframes, or screenshots: implement and run the prototype.

## Product vision

Build **BesluitLens**, an ambitious, visually outstanding bilingual decision-transparency and contestability platform. It should bring a citizen-friendly explanation into the context of a decision, offer credible evidence drill-down, preserve uncertainty, and connect a resident journey to reviewer and algorithm-owner workspaces. Use Dutch as the initial language and offer full English parity, including example content, disclaimers, actions, empty states and exports. Preserve the active case and route when switching languages.

Deliver a production-quality *prototype*, not a claim of a production-ready service. It should be engaging and jury-ready: thoughtful editorial typography, a distinctive but credible public-service design, strong hierarchy, elegant visualisations, excellent mobile/desktop layouts, realistic coherent sample data, responsive interactions, accessible controls, keyboard support, and careful use of Dutch and English. Avoid generic AI dashboards, empty cards, placeholder buttons and an official government look that could mislead users. Use your design judgement; do not require external image assets for the app to work.

## Implement a coherent end-to-end experience

Use a maintainable stack suitable for your environment. Prefer a fast web app, strongly typed evidence model, automated tests, and a straightforward local developer experience. Reuse the starter's real data and tooling via a safe local adapter, pre-generated reproducible data, or a small API; explain the approach. Make every visible control do something meaningful or label it clearly as unavailable.

### 1. Resident journey
- Start from a fictional decision notice and offer at least two distinct source-backed gezag scenarios, including an indeterminate scenario. Show a persistent, understandable demonstration label.
- Explain the illustrative outcome, what the public algorithm's role would be, and the difference between a public test output and an actual municipal decision. Provide clear next steps in conditional, non-legal-advice wording.
- Support progressive disclosure: overview → why → evidence and source links. Show scenario facts as *facts stated in the test case*, not verified personal facts or proven causal inputs. Include unknowns, limitations and source version.
- Include a fictional data-processing timeline with every event visibly marked simulated; distinguish no events, disconnected, temporarily unavailable and unknown.
- Provide a guided, accessible ‘something is wrong’ experience that distinguishes correcting data, asking a question, seeking human review, and formal objection information. Allow a local draft/print/export; do not actually send it, assert legal sufficiency, or invent universal deadlines.

### 2. Reviewer workspace
- Use the same evidence package as the resident view. Display claims, evidence, source type, confidence/review *status* (not invented statistical certainty), missing information, source rule and version, contradictions and limitations.
- Allow a local simulated review/action, conspicuously labelled as demo activity; never invent a real reviewer, validation or approval. Provide a clear role switch and working navigation.

### 3. Algorithm-owner workspace
- Integrate or faithfully adapt the starter's registration-quality checks and display field-presence checks separately from substantive human assessment. Support source evidence, unmet items and a local draft improvement message. Do not send communications.
- Link the generic public register description to the case only where justified. A register is not a record of a specific decision.

### 4. Platform architecture
- Design an explicit, versioned evidence package with typed claims, sources, scenario facts, expected results, event provenance, review status, uncertainty and capability/implementation status. Include machine-readable export and clear source links.
- Build adapters for the shipped starter, synthetic event timeline, and metadata/quality checks. Label each as fixture-backed, synthetic, actual local execution, public metadata, unavailable or future as appropriate. If you build a mock, visibly say so.
- Optionally investigate and implement a separately selected, locally executable RegelRecht example only if you can actually run and verify it. It is a different rules example, not execution of the RvIG gezag algorithm or authoritative legal advice. If verification fails, keep the interface but mark the integration unavailable; do not fake it.
- Explain how an embeddable decision panel and real LDV-style integration could be added later; do not claim live connections or standards conformance.
- You may implement optional AI-assisted drafting only if it is clearly marked, grounded in evidence and reviewable; the core demonstration must work without an external AI provider or secrets. Do not send personal data to external services.

## Non-negotiable truth and safety requirements

- The supplied starter **does not execute the RvIG gezag algorithm, calculate the legal result, connect to BRP, or prove real case facts**. Its source fixtures are expected outcomes, and their rule labels and given steps are not an observed execution path. Show that explicitly in UI and documentation.
- Handle all outcomes; do not accidentally reduce a multi-outcome case to the first. Where the result is indeterminate, say it does not mean nobody has authority. Never imply a fictional municipal decision occurred.
- General metadata, public rule specs, fixture inputs, observed execution traces, synthetic events and fictional decisions must remain distinct. Never imply an event log proves a rule was applied or a fact was decisive. Never fabricate provenance, legal review, human validation, integration, certifications, results, or official endorsement.
- There must be no real BSNs, secrets, actual government submissions or persistence of sensitive personal data in analytics/logs. Do not require login, paid services or cloud credentials for the demo.
- Treat the material as research, not legal advice; identify domain/legal review as a prerequisite for a real deployment. Use inclusive language: gezag may involve people other than parents. Avoid invented legal deadlines.
- Respect EUPL and other licences/branding notices. Treat projects with no established licence as conceptual inspiration only; do not copy their code. Check current upstream licences before adding dependencies or code.

## Testing and deliverables

- Actually install dependencies as appropriate, run the app, and test it. Run the relevant starter tests; add and run tests covering fixture fidelity, multiple outcomes, indeterminate handling, source labels, synthetic events, bilingual key parity, important navigation and export. Test keyboard/focus and responsive layouts; use browser automation/screenshots if available. State exactly what passed and what was not tested. Never claim WCAG certification on the basis of automated scans.
- Provide a README with setup, start commands, local/demo URLs, architecture, sources/commits, dataset/provenance explanation, status matrix (implemented vs simulated vs unavailable), licences/attribution, safety/privacy, known limitations, and future production integration steps.
- Include a Dutch 3-minute jury demo script and an English equivalent. Explain the same fixture-vs-execution boundary in both.
- Show me the running app through the environment's preview if available. Include a coherent fallback if external network is unavailable. Only deploy externally if I explicitly request it or grant the necessary approval; do not expose it as a real government service.
- Work end to end. If a feature cannot be honestly or reliably implemented, provide a robust fallback and clearly explain it rather than silently pretending it works. At the end, summarise what is genuinely working, simulated, untested or deferred, and give exact commands and file locations.
