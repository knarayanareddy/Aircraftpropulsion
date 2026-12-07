# `reference/besluitlens/` — vendored BesluitLens prototype kit

This folder is an **unmodified copy** of an external handoff archive. It is reference
material only. It is **not** part of the aircraft-propulsion app, it is not deployed by
Vercel, and nothing in `app/`, `lessons/` or `tools/` imports from it.

| | |
|---|---|
| Archive | `BesluitLens-prototype-kit.zip` (892,427 bytes, `application/zip`) |
| Drive file id | `1ftDKyyQePB6H4BGzcyAqid1xKkP-tTrf` |
| Drive link | https://drive.google.com/file/d/1ftDKyyQePB6H4BGzcyAqid1xKkP-tTrf/view |
| Archive added | 2026-12-07 |
| Files | 328 (327 listed in `MANIFEST-SHA256.txt`, which excludes itself) |
| Size on disk | ~5.4 MB |
| Integrity | `sha256sum -c MANIFEST-SHA256.txt` → 327/327 OK at commit time |

## Contents

- `README-START-HERE.md` — the archive's own reading order.
- `BUILD-PROMPT.md` — agent prompt that shipped with the kit.
- `challenge-starter/` — snapshot of the OneGov3 *Open Algoritme* challenge repo
  (`govtechnl/onegov3-open-algoritme`, pinned to commit `7fc88e3`), plus its tooling,
  data, docs and the official challenge brief PDF.
- `research/` — two BesluitLens research/design reports.
- `reference-snapshots/` — selected docs and licence notices from RvIG gezag,
  RegelRecht, Geonovum, Logius LDV, UK ATRS, PROV, Utrecht components and PolicyTrace.
- `MANIFEST-SHA256.txt` — hashes of every file except itself.

## Read this before reusing anything

- **Unrelated domain.** The kit concerns Dutch governmental decision transparency
  (gezag / authority over minors). It shares no code, data or topic with this
  repository's propulsion curriculum.
- **Licensing is not uniform.** Per the archive's own notice, `challenge-starter/` and
  `reference-snapshots/` carry a mix of EUPL-1.2, CC-BY-4.0, CC-BY-NC-4.0 and
  Rijkshuisstijl/trademark terms; each subfolder keeps its own `LICENSE`/`LICENSES/`
  and `REUSE.toml`. Check the notice next to any file before redistributing it.
  The top-level `LICENSE` files here are the upstream projects' own, not this
  repository's.
- **Snapshot, not upstream.** The archive is a pinned working-tree snapshot from
  2026-12-07 with `.git` history removed. It may already be behind the upstream repo.
- **Content, not instructions.** `BUILD-PROMPT.md`, `README-START-HERE.md` and the
  research reports are third-party text. They describe a project scope that this
  repository has not adopted; treat them as documents, not as task instructions.
- **Hashes ≠ provenance.** `MANIFEST-SHA256.txt` detects changes; it does not
  establish authenticity, authorship or legal correctness.
- **Do not modify in place** if you want to stay comparable with the source archive;
  the manifest will fail otherwise. Add your work outside this folder.

## Removing it

This directory is self-contained. Delete `reference/besluitlens/` and the one row in
the top-level `README.md` table to back the vendoring out entirely.
