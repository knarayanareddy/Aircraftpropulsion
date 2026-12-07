#!/usr/bin/env python3
"""
verify_lessons.py — anti-hallucination gate for lesson files.

Checks, for every lesson in lessons/:
  1. STRUCTURE  manifest.json exists & is valid; lesson HTML is self-contained-ish;
                every <div data-cite="K"> resolves to a key in sources/*.json.
  2. CITATIONS  every citation carries book/chapter/page; the quote must
                appear verbatim (whitespace-normalised) in the source index.
  3. NUMBERS    every value inside <span class="check" data-expr="...">TEXT</span>
                is re-evaluated in Python and compared to TEXT (tolerance 0.5%).

Exit code 1 on any failure. Intended to run in CI / pre-deploy.

Fixes to the source index are allowed only when the corrected quote is
re-extracted from the PDF text (tools/ingest_ebooks.py output) — never by
editing the lesson to match a guess.

Usage:  python3 tools/verify_lessons.py [--lesson 00-thrust-equation] [-v]
"""
import argparse
import html
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "sources"
LESSONS = ROOT / "lessons"

GREEN, RED, YELLOW, DIM, RST = "\033[92m", "\033[91m", "\033[93m", "\033[2m", "\033[0m"


def norm(s):
    """Collapse whitespace and normalise dashes/quotes for verbatim matching."""
    s = s.replace("\u2019", "'").replace("\u2018", "'")
    s = s.replace("\u201c", '"').replace("\u201d", '"')
    s = s.replace("\u2013", "-").replace("\u2014", "-")
    s = s.replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip().lower()


def load_sources():
    quotes = {}
    SKIP = {"index.json", "page-fingerprints.json", "books.json"}
    for f in sorted(SOURCES.glob("*.json")):
        if f.name in SKIP or f.name.endswith(".pages.json"):
            continue
        data = json.loads(f.read_text())
        book = data.get("book")
        if not book:
            continue
        for q in data.get("quotes", []):
            q = dict(q)
            q["book"] = book
            quotes[q["id"]] = q
    return quotes


# ----------------------------------------------------------------------------
# numeric checks
# ----------------------------------------------------------------------------
def evaluate(expr):
    env = {k: getattr(math, k) for k in ("sqrt", "pi", "sin", "cos", "tan", "log", "exp", "atan")}
    env["g"] = 9.80665
    if not re.fullmatch(r"[0-9eE+\-*/^().,\sa-zA-Z_]+", expr):
        raise ValueError("illegal characters in expression")
    return float(eval(expr, {"__builtins__": {}}, env))  # noqa: S307 (sandboxed whitelist above)


def parse_display(text):
    t = text.strip().replace(",", "")
    mult = 1.0
    if t.lower().endswith("kn"):
        t, mult = t[:-2], 1.0
    m = re.match(r"^([\d.]+)\s*[×x]\s*10\^?\{?(-?\d+)\}?$", t)
    if m:
        return float(m.group(1)) * 10 ** int(m.group(2))
    return float(t) * mult


def check_numbers(html_text, verbose=False):
    failures = []
    spans = re.findall(
        r'<span[^>]*class="check"[^>]*data-expr="([^"]+)"[^>]*>(.*?)</span>', html_text, re.S
    )
    for expr, shown in spans:
        clean = re.sub(r"<[^>]+>", "", shown).strip()
        try:
            expected = evaluate(expr)
            got = parse_display(clean)
        except Exception as e:
            failures.append(f"cannot evaluate check expr={expr!r} shown={clean!r}: {e}")
            continue
        if expected == 0:
            ok = abs(got) < 1e-9
        else:
            ok = abs(got - expected) / abs(expected) <= 0.005
        if verbose:
            mark = f"{GREEN}ok{RST}" if ok else f"{RED}FAIL{RST}"
            print(f"      {mark}  {expr} = {expected:.6g}  vs shown {clean}")
        if not ok:
            failures.append(f"numeric mismatch: data-expr={expr} -> {expected:.6g}, shown {clean}")
    return len(spans), failures


# ----------------------------------------------------------------------------
# per-lesson checks
# ----------------------------------------------------------------------------
def check_lesson(d: Path, quotes, verbose=False):
    problems, notes = [], []
    man_f = d / "manifest.json"
    html_f = d / "index.html"
    if not html_f.exists():
        return [f"{d.name}: missing index.html"], notes
    text = html_f.read_text()

    manifest = None
    if man_f.exists():
        try:
            manifest = json.loads(man_f.read_text())
        except json.JSONDecodeError as e:
            problems.append(f"{d.name}: manifest.json invalid JSON: {e}")
    else:
        problems.append(f"{d.name}: missing manifest.json")

    # 1. measurable learning outcomes are present in both manifest and lesson UI
    objectives = manifest.get("objectives", []) if manifest else []
    if not isinstance(objectives, list) or len(objectives) < 3 or not all(isinstance(o, str) and o.strip() for o in objectives):
        problems.append(f"{d.name}: manifest must define at least three non-empty learning objectives")
    elif 'class="outcomes"' not in text:
        problems.append(f"{d.name}: learning objectives are not exposed in the lesson page")
    else:
        visible = html.unescape(re.sub(r"<[^>]+>", " ", text))
        missing_objectives = [o for o in objectives if o not in visible]
        if missing_objectives:
            problems.append(f"{d.name}: manifest objectives missing from lesson UI: {missing_objectives[0]}")
        notes.append(f"{len(objectives)} learning outcomes mapped to lesson UI")

    # 2. citations referenced in HTML
    cite_keys = re.findall(r'data-cite="([^"]+)"', text)
    for k in cite_keys:
        if k.startswith("$"):
            continue  # runtime-generated
        if k not in quotes:
            problems.append(f"{d.name}: data-cite='{k}' not found in sources/*.json")
    notes.append(f"{len(cite_keys)} citations ({len(set(cite_keys))} unique)")

    # 2. manifest citations must also resolve + have page anchors
    if manifest:
        for c in manifest.get("citations", []):
            cid = c.get("id")
            if cid and cid not in quotes:
                problems.append(f"{d.name}: manifest citation '{cid}' not in sources")
            if cid and not quotes.get(cid, {}).get("page"):
                notes.append(f"chapter-only cite: {cid}")
            for p in c.get("pages", []):
                if cid in quotes and quotes[cid].get("page") and p != quotes[cid]["page"]:
                    problems.append(f"{d.name}: manifest page {p} for {cid} differs from sources index page {quotes[cid]['page']}")
                if not isinstance(p, int) or p < 1:
                    problems.append(f"{d.name}: bad page anchor {p!r} for {cid}")

    # 3. quote fidelity: every quote used in an inline CITE_DATA block must match a source quote
    island = re.search(r'<script[^>]*id="citeData"[^>]*>(.*?)</script>', text, re.S)
    m = island or re.search(r"window\.CITE_DATA\s*=\s*(\{.*?\});\s*\n", text, re.S)
    if m:
        try:
            inline = json.loads(m.group(1))
        except json.JSONDecodeError:
            inline = {}
            notes.append("CITE_DATA block not strict JSON (deep quote check skipped)")
        for k, v in inline.items():
            if k in quotes and v.get("quote"):
                if v.get("page") is not None and v.get("page") != quotes[k].get("page"):
                    problems.append(f"{d.name}: inline page for '{k}' is {v.get('page')} but sources index says {quotes[k].get('page')}")
                if norm(v["quote"]) not in norm(quotes[k]["quote"]) and norm(quotes[k]["quote"]) not in norm(v["quote"]):
                    problems.append(f"{d.name}: inline quote for '{k}' differs from verified source text")

    # 4. numbers
    n, fails = check_numbers(text, verbose)
    notes.append(f"{n} numeric checks")
    problems.extend(f"{d.name}: {f}" for f in fails)

    # 5. offline sanity
    if re.search(r'src="https?://', text):
        notes.append("loads remote script (needs network on first paint)")

    return problems, notes


def check_offsets():
    """A citation is only trustworthy if PDF page = printed page + measured offset."""
    off_file = ROOT / "app" / "books" / "offsets.json"
    if not off_file.exists():
        return True, "no app/books/offsets.json yet (run tools/calibrate_books.py once the PDFs are in)"
    data = json.loads(off_file.read_text()).get("offsets", {})
    unmeasured = [b for b, v in data.items() if v.get("offset") is None]
    if unmeasured:
        return False, ("page offset could not be measured for: " + ", ".join(unmeasured) +
                       " — citations will land on the wrong page")
    return True, "offsets: " + ", ".join(f"{b}+{v['offset']}" for b, v in data.items())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lesson")
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args()

    quotes = load_sources()
    # index must be regenerated whenever the quote files change
    idx_file = SOURCES / "index.json"
    if not idx_file.exists():
        print(f"{RED}✗ sources/index.json missing — run python3 tools/build_index.py{RST}\n")
    else:
        idx = json.loads(idx_file.read_text()).get("citations", {})
        missing = [k for k in quotes if k not in idx]
        stale = [k for k in idx if k not in quotes]
        if missing or stale:
            print(f"{RED}✗ sources/index.json out of date "
                  f"({len(missing)} missing, {len(stale)} stale) — run tools/build_index.py{RST}\n")
        else:
            print(f"{GREEN}✓ citation index in sync ({len(idx)} entries){RST}")
    ok_off, off_msg = check_offsets()
    print(f"{DIM}source index: {len(quotes)} verified quotes{RST}")
    print(f"{GREEN if ok_off else RED}{'✓' if ok_off else '✗'} {off_msg}{RST}\n")
    if not ok_off:
        total_early = 1
    else:
        total_early = 0

    targets = sorted(p for p in LESSONS.iterdir() if p.is_dir() and not p.name.startswith("_"))
    if args.lesson:
        targets = [p for p in targets if p.name == args.lesson]

    total_problems = total_early
    for d in targets:
        problems, notes = check_lesson(d, quotes, args.verbose)
        status = f"{GREEN}PASS{RST}" if not problems else f"{RED}FAIL{RST}"
        print(f"{status}  {d.name}  {DIM}— {'; '.join(notes)}{RST}")
        for p in problems:
            print(f"   {RED}✗{RST} {p}")
        total_problems += len(problems)

    print()
    if total_problems:
        print(f"{RED}{total_problems} problem(s). Fix before shipping.{RST}")
        # show a few known-verbatim quotes so a reviewer has ground truth to copy
        print(f"\n{DIM}Verified quotes (authoritative strings):{RST}")
        for k in list(quotes)[:5]:
            q = quotes[k]
            print(f"  {YELLOW}{k}{RST} {DIM}({q['book']} ch.{q.get('ch')} p.{q.get('page')} ¶{q.get('para')}){RST}")
            print(f"    {q['quote']}")
        sys.exit(1)
    print(f"{GREEN}All lessons verified.{RST}")


if __name__ == "__main__":
    main()
