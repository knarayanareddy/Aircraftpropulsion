#!/usr/bin/env python3
"""
make_figures.py — generate every lesson figure as inline SVG, DERIVED from the
equations rather than hand-drawn. No figure here is an illustration of what an
engine "looks like": each curve is plotted from a real relation, so a figure can
be wrong only if the physics is wrong.

Run:  python3 tools/make_figures.py       # rewrite tools/figures.py
"""
import math

# palette — mirrors tools/tech.css
INK, INK2, INK3 = "#16171a", "#4a4b50", "#7c7d83"
RULE, PAPER2 = "#d6cfc0", "#efeade"
ACCENT, COOL, WARN, OK = "#a63d1f", "#1f5f6b", "#a3761a", "#3f6b3a"
G, CP, R = 1.4, 1005.0, 287.0
NS = 'xmlns="http://www.w3.org/2000/svg"'


# ---------------------------------------------------------------------------
# tick formatting: choose decimals from the spacing, never repeat a label
# ---------------------------------------------------------------------------
def fmt_ticks(ticks):
    """Return a formatter that prints each tick distinctly."""
    if len(ticks) < 2:
        return lambda v: f"{v:g}"
    step = abs(ticks[1] - ticks[0])
    if step >= 1:
        dec = 0
    elif step >= 0.1:
        dec = 1
    elif step >= 0.01:
        dec = 2
    else:
        dec = 3
    return lambda v: f"{v:.{dec}f}"


class Plot:
    """Data coords -> SVG, with axes, ticks and a small annotation vocabulary."""

    def __init__(self, w, h, xlim, ylim, pad=(16, 18, 34, 52), xlog=False):
        self.w, self.h = w, h
        self.xlim, self.ylim = xlim, ylim
        self.pr, self.pt, self.pb, self.pl = pad
        self.xlog = xlog

    # -- mapping ----------------------------------------------------------
    def X(self, x):
        x0, x1 = self.xlim
        if self.xlog:
            f = (math.log10(x) - math.log10(x0)) / (math.log10(x1) - math.log10(x0))
        else:
            f = (x - x0) / (x1 - x0)
        return self.pl + f * (self.w - self.pl - self.pr)

    def Y(self, y):
        y0, y1 = self.ylim
        return self.h - self.pb - (y - y0) / (y1 - y0) * (self.h - self.pt - self.pb)

    # -- chrome -----------------------------------------------------------
    def frame(self, xticks, yticks, xlabel="", ylabel="", xfmt=None, yfmt=None):
        xf = xfmt or fmt_ticks(xticks)
        yf = yfmt or fmt_ticks(yticks)
        o = []
        for t in yticks:
            o.append(f'<line class="grid" x1="{self.pl}" y1="{self.Y(t):.1f}" '
                     f'x2="{self.w - self.pr}" y2="{self.Y(t):.1f}"/>')
        o.append(f'<line class="axis" x1="{self.pl}" y1="{self.h - self.pb}" '
                 f'x2="{self.w - self.pr}" y2="{self.h - self.pb}"/>')
        o.append(f'<line class="axis" x1="{self.pl}" y1="{self.pt}" '
                 f'x2="{self.pl}" y2="{self.h - self.pb}"/>')
        for t in xticks:
            x = self.X(t)
            o.append(f'<line class="axis" x1="{x:.1f}" y1="{self.h - self.pb}" '
                     f'x2="{x:.1f}" y2="{self.h - self.pb + 4}"/>')
            o.append(f'<text class="lbl-s" x="{x:.1f}" y="{self.h - self.pb + 15}" '
                     f'text-anchor="middle">{xf(t)}</text>')
        for t in yticks:
            y = self.Y(t)
            o.append(f'<line class="axis" x1="{self.pl - 4}" y1="{y:.1f}" x2="{self.pl}" y2="{y:.1f}"/>')
            o.append(f'<text class="lbl-s" x="{self.pl - 7}" y="{y + 3:.1f}" '
                     f'text-anchor="end">{yf(t)}</text>')
        if xlabel:
            o.append(f'<text class="lbl" x="{(self.pl + self.w - self.pr) / 2:.1f}" '
                     f'y="{self.h - 3}" text-anchor="middle">{xlabel}</text>')
        if ylabel:
            o.append(f'<text class="lbl" x="{-(self.pt + self.h - self.pb) / 2:.1f}" y="12" '
                     f'text-anchor="middle" transform="rotate(-90)">{ylabel}</text>')
        return "".join(o)

    # -- marks ------------------------------------------------------------
    def path(self, pts, cls="curve"):
        d = " ".join(f"{self.X(x):.1f},{self.Y(y):.1f}" for x, y in pts)
        return f'<polyline class="{cls}" points="{d}"/>'

    def band(self, lo, hi, cls="fill-cool"):
        """Shade between two point lists sharing x values."""
        top = " ".join(f"L {self.X(x):.1f},{self.Y(y):.1f}" for x, y in hi)
        bot = " ".join(f"L {self.X(x):.1f},{self.Y(y):.1f}" for x, y in reversed(lo))
        return f'<path class="{cls}" d="M {self.X(lo[0][0]):.1f},{self.Y(lo[0][1]):.1f} {top} {bot} Z"/>'

    def under(self, pts, base, cls="fill-cool"):
        b = self.Y(base)
        d = (f"M {self.X(pts[0][0]):.1f},{b:.1f} "
             + " ".join(f"L {self.X(x):.1f},{self.Y(y):.1f}" for x, y in pts)
             + f" L {self.X(pts[-1][0]):.1f},{b:.1f} Z")
        return f'<path class="{cls}" d="{d}"/>'

    def dot(self, x, y, cls="dot", r=2.8):
        return f'<circle class="{cls}" cx="{self.X(x):.1f}" cy="{self.Y(y):.1f}" r="{r}"/>'

    def ring(self, x, y, cls="node", r=3.4):
        return f'<circle class="{cls}" cx="{self.X(x):.1f}" cy="{self.Y(y):.1f}" r="{r}"/>'

    def vline(self, x, y0, y1, cls="hair-dash"):
        return (f'<line class="{cls}" x1="{self.X(x):.1f}" y1="{self.Y(y0):.1f}" '
                f'x2="{self.X(x):.1f}" y2="{self.Y(y1):.1f}"/>')

    def hline(self, y, x0, x1, cls="hair-dash"):
        return (f'<line class="{cls}" x1="{self.X(x0):.1f}" y1="{self.Y(y):.1f}" '
                f'x2="{self.X(x1):.1f}" y2="{self.Y(y):.1f}"/>')

    def note(self, x, y, text, cls="lbl", anchor="start", dx=0, dy=0, sub=None):
        """Text anchored in data coords; optional second line below in small caps."""
        out = (f'<text class="{cls}" x="{self.X(x) + dx:.1f}" y="{self.Y(y) + dy:.1f}" '
               f'text-anchor="{anchor}">{text}</text>')
        if sub:
            out += (f'<text class="lbl-s" x="{self.X(x) + dx:.1f}" y="{self.Y(y) + dy + 10:.1f}" '
                    f'text-anchor="{anchor}">{sub}</text>')
        return out


def figure(num, caption, svg, source=None, wide=False):
    cls = ' class="fig--bleed"' if wide else ""
    src = f'\n  <div class="fig__src">{source}</div>' if source else ""
    return (f'<figure{cls}>\n  <div class="fig__frame">{svg}</div>\n'
            f'  <figcaption><span class="fignum">Fig. {num}</span><span>{caption}</span></figcaption>'
            f'{src}\n</figure>')


def cite(book, ch, para, page, quote):
    q = quote.replace(" ", "%20").replace(",", "%2C").replace("(", "%28").replace(")", "%29").replace(".", "%2E")
    return (f'<a href="../books/reader.html?q={q}#{book}/{page + (8 if book == "rollsroyce" else 15)}">'
            f'{book.capitalize() if book != "rollsroyce" else "Rolls-Royce"} ¶{ch}-{para}</a>')


# ===========================================================================
# 4.1  BRAYTON T–s DIAGRAM
# ===========================================================================
def fig_brayton():
    PR, T1, T3, ec, et = 12.0, 288.0, 1500.0, 0.90, 0.90
    k = (G - 1) / G
    T2i, T2 = T1 * PR ** k, None
    T2 = T1 + (T2i - T1) / ec
    T4i = T3 * (1 / PR) ** k
    T4 = T3 - et * (T3 - T4i)

    cp_entropy = G * R / (G - 1)  # consistent with the isentropic T-p exponent
    def s(T, pr):
        return cp_entropy * math.log(T / T1) - R * math.log(pr)

    s1, s2 = 0.0, s(T2, PR)
    s3 = s2 + CP * math.log(T3 / T2)
    s4 = s(T4, 1.0)
    s2i = s(T2i, PR)
    s4i = s(T4i, 1.0)

    xmax = max(s3, s4) * 1.13
    p = Plot(560, 310, (0, xmax), (260, 1580))
    o = [p.frame([0, 100, 200, 300, 400], [300, 600, 900, 1200, 1500],
                 xlabel="entropy  s  (J kg⁻¹ K⁻¹)", ylabel="temperature  T  (K)")]

    # Ideal cycle: exact isentropic legs (vertical in T-s) and exact constant-p legs.
    n = 36
    ideal_comp = [(s2i, T2i - (T2i - T1) * i / n) for i in range(n + 1)]
    ideal_heat = [(s(T, PR), T) for T in (T2i + (T3 - T2i) * i / n for i in range(n + 1))]
    ideal_exp = [(s4i, T3 - (T3 - T4i) * i / n) for i in range(n + 1)]
    ideal_reject = [(s(T, 1.0), T) for T in (T4i - (T4i - T1) * i / n for i in range(n + 1))]
    for curve in (ideal_comp, ideal_heat, ideal_exp, ideal_reject):
        o.append(p.path(curve, "curve curve--dash"))
    o.append(p.note(s1 + 62, T3 - 34, "ideal cycle", "lbl-s", "start"))

    # Real component paths: use effective polytropic exponents chosen to meet the
    # computed end states; this makes the plotted paths thermodynamically consistent
    # with both pressure and temperature rather than straight arbitrary chords.
    nc = math.log(T2 / T1) / math.log(PR)
    comp = []
    for i in range(n + 1):
        pp = PR ** (i / n)
        TT = T1 * pp ** nc
        comp.append((s(TT, pp), TT))
    heat = [(s(T, PR), T) for T in (T2 + (T3 - T2) * i / n for i in range(n + 1))]
    nt = math.log(T4 / T3) / math.log(1 / PR)
    exp = []
    for i in range(n + 1):
        pp = PR * (1 / PR) ** (i / n)
        TT = T3 * (pp / PR) ** nt
        exp.append((s(TT, pp), TT))
    reject = [(s(T, 1.0), T) for T in (T4 - (T4 - T1) * i / n for i in range(n + 1))]

    cycle = comp + heat[1:] + exp[1:] + reject[1:]
    ideal_cycle = ideal_comp + ideal_heat[1:] + ideal_exp[1:] + ideal_reject[1:]
    # In T-s, only the internally reversible reference encloses net work as area.
    o.append(f'<polygon class="fill-cool" points="{" ".join(f"{p.X(x):.1f},{p.Y(y):.1f}" for x,y in ideal_cycle)}"/>')
    o.append(p.path(comp, "curve"))
    o.append(p.path(heat, "curve curve--accent"))
    o.append(p.path(exp, "curve"))
    o.append(p.path(reject, "curve curve--accent curve--dash"))

    for x, y, lab, dx, dy, anc in [(s1, T1, "1", -8, 13, "end"), (s2, T2, "2", -7, 2, "end"),
                                   (s3, T3, "3", 0, -11, "middle"), (s4, T4, "4", 9, 3, "start")]:
        o.append(p.ring(x, y))
        o.append(f'<text class="num" x="{p.X(x) + dx:.1f}" y="{p.Y(y) + dy:.1f}" text-anchor="{anc}">{lab}</text>')

    # Note the model: the real compression/expansion curves are effective polytropes
    # fitted to overall component efficiencies, not detailed blade-row calculations.
    o.append(p.note(s1 + 8, T1 + 96, "work in", "lbl", "start", sub="compressor"))
    o.append(p.note(s3 * 0.80, T2 + 0.80 * (T3 - T2) + 42, "heat in", "lbl", "start", sub="combustor"))
    o.append(p.note(s3 - 24, (T3 + T4) / 2 + 40, "work out", "lbl", "end", sub="turbine"))
    o.append(p.note(s3 * 0.55, T1 + 96, "heat rejected", "lbl", "start", sub="exhaust"))
    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Temperature-entropy diagram '
           f'of the Brayton cycle at pressure ratio 12 and turbine entry 1500 kelvin">' + "".join(o) + "</svg>")
    cap = ("<b>The real Brayton cycle on a T–s diagram</b>, plotted from the gas relations at "
           "PR&nbsp;=&nbsp;12, T₃&nbsp;=&nbsp;1500&nbsp;K, η<sub>c</sub>&nbsp;=&nbsp;η<sub>t</sub>&nbsp;=&nbsp;0.90. "
           "Shading marks the ideal, internally reversible reference: for that cycle, ∮T ds = q<sub>net</sub> = w<sub>net</sub>. "
           "Do not interpret the area enclosed by the solid real-component paths as net work; their entropy generation makes that inference invalid. "
           "The real compression/expansion paths are effective polytropes fitted to the stated overall efficiencies, not blade-row simulations.")
    src = ('Plotted from the stated ideal-gas state equations using T₁ = 288 K, PR = 12, T₃ = 1500 K, '
           'η<sub>c</sub> = η<sub>t</sub> = 0.90, c<sub>p</sub> = 1005 J kg⁻¹ K⁻¹ and R = 287 J kg⁻¹ K⁻¹.')
    return figure("4.1", cap, svg, src, wide=True)


# ===========================================================================
# 4.2  SPECIFIC THRUST vs MASS FLOW
# ===========================================================================
def fig_bypass_trade():
    V0, F = 250.0, 120e3
    ms, ts = [], []
    m = 45.0
    while m <= 1500:
        ms.append(m); ts.append(F / m / 1000); m *= 1.045

    p = Plot(560, 300, (45, 1500), (0, 2.75), xlog=True)
    o = [p.frame([50, 100, 200, 400, 800, 1500], [0, 1.0, 2.0],
                 xlabel="mass flow through the engine  ṁ  (kg s⁻¹, log scale)",
                 ylabel="specific thrust  F/ṁ  (kN per kg s⁻¹)", yfmt=lambda v: f"{v:.1f}")]
    o.append(p.under(list(zip(ms, ts)), 0))
    o.append(p.path(list(zip(ms, ts))))

    for mflow, lab, sub in [(110, "turbojet", "thin, fast jet"), (900, "high-bypass fan", "fat, slow jet")]:
        st = F / mflow / 1000
        o.append(p.vline(mflow, 0, st, "hair-dash"))
        o.append(p.dot(mflow, st))
        jet_v = V0 + F / mflow
        if mflow > 500:
            o.append(p.note(1400, st + 0.36, lab, "lbl", "end", sub=f"{sub}; Vⱼ ≈ {jet_v:.0f} m/s"))
        else:
            o.append(p.note(mflow * 1.12, st + 0.16, lab, "lbl", "start", sub=f"{sub}; Vⱼ ≈ {jet_v:.0f} m/s"))

    o.append(p.note(95, 2.35, "both shown points deliver 120 kN", "lbl", "start",
                    sub="mass flow and jet speed trade"))
    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Specific thrust falls as mass flow '
           f'rises for a fixed thrust of 120 kilonewtons">' + "".join(o) + "</svg>")
    cap = ("<b>One thrust, two very different momentum-only examples.</b> For F = 120&nbsp;kN and V₀ = 250&nbsp;m/s, "
           "the two plotted mass flows imply Vⱼ = V₀ + F/ṁ: about 1,341&nbsp;m/s at 110&nbsp;kg/s and "
           "383&nbsp;m/s at 900&nbsp;kg/s. This neglects pressure thrust and is a teaching comparison, not a "
           "matched-engine design calculation. The ideal momentum model makes the larger, slower stream more "
           "propulsively efficient; nacelle drag, weight and installation are not included.")
    src = ('Computed from F = ṁ(V<sub>j</sub> − V₀) · '
           + cite("rollsroyce", 3, 22, 25, "The mass flow passed by the fan is typically six times that required by the core"))
    return figure("4.2", cap, svg, src, wide=True)


# ===========================================================================
# 4.3  PROPULSIVE / THERMAL / OVERALL
# ===========================================================================
def fig_efficiency():
    """Momentum-theory propulsive efficiency only; do not imply an engine-wide optimum."""
    V0 = 250.0
    xs, eta = [], []
    for vj in range(260, 1401, 5):
        xs.append(vj)
        eta.append(2 * V0 / (V0 + vj))

    p = Plot(560, 300, (250, 1400), (0, 1.0))
    o = [p.frame([250, 450, 650, 850, 1050, 1250], [0, 0.25, 0.5, 0.75, 1.0],
                 xlabel="jet velocity  Vⱼ  (m s⁻¹)   at V₀ = 250 m s⁻¹",
                 ylabel="ideal propulsive efficiency  ηₚ", yfmt=lambda v: f"{v:.2f}")]
    o.append(p.path(list(zip(xs, eta))))
    for vj in (400, 650, 1000):
        ep = 2 * V0 / (V0 + vj)
        o.append(p.dot(vj, ep))
        o.append(p.note(vj + 18, ep + 0.035, f"{ep:.2f}", "lbl-s", "start"))
    o.append(p.note(680, 0.83, "slower jet → higher ηₚ", "lbl", "start"))

    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Ideal momentum-theory propulsive efficiency '
           f'decreases monotonically as jet velocity rises at fixed flight speed">' + "".join(o) + "</svg>")
    cap = ("<b>This is propulsive efficiency, not overall engine efficiency.</b> In the ideal, pressure-matched "
           "momentum model, ηₚ = 2V₀/(V₀+Vⱼ). At V₀ = 250&nbsp;m/s it falls monotonically from 0.77 at "
           "Vⱼ = 400&nbsp;m/s to 0.40 at 1,000&nbsp;m/s. A real engine's thermal and overall efficiencies "
           "require a cycle and component model; this curve alone does not locate a system optimum. A slower jet "
           "also needs more mass flow and a larger capture area for the same thrust.")
    src = ('Momentum-theory relation η<sub>p</sub> = 2V₀/(V₀+Vⱼ); pressure-matched, uniform streams · '
           + cite("rollsroyce", 1, 9, 3, "by lowering the jet velocity relative to the atmosphere"))
    return figure("4.3", cap, svg, src, wide=True)

# ===========================================================================
# 4.4  STATION DIAGRAM
# ===========================================================================
def fig_stations():
    W, H = 560, 200
    o = []
    cy = 104
    # nacelle: rounded intake lip, fan cowl, tapering to the exhaust
    o.append(f'<path class="solid" d="M 52 {cy - 46} '
             f'C 84 {cy - 62}, 140 {cy - 66}, 210 {cy - 66} '
             f'L 340 {cy - 64} C 410 {cy - 62}, 462 {cy - 46}, 486 {cy - 30} '
             f'C 496 {cy - 22}, 500 {cy - 12}, 500 {cy} '
             f'C 500 {cy + 12}, 496 {cy + 22}, 486 {cy + 30} '
             f'C 462 {cy + 46}, 410 {cy + 62}, 340 {cy + 64} '
             f'L 210 {cy + 66} C 140 {cy + 66}, 84 {cy + 62}, 52 {cy + 46} '
             f'C 44 {cy + 38}, 40 {cy + 22}, 40 {cy} C 40 {cy - 22}, 44 {cy - 38}, 52 {cy - 46} Z"/>')
    # bypass / core split lines
    o.append(f'<path class="hair" d="M 150 {cy - 28} L 300 {cy - 27} '
             f'C 370 {cy - 26}, 420 {cy - 16}, 452 {cy - 4}"/>')
    o.append(f'<path class="hair" d="M 150 {cy + 28} L 300 {cy + 27} '
             f'C 370 {cy + 26}, 420 {cy + 16}, 452 {cy + 4}"/>')
    # centre body
    o.append(f'<path class="hair" d="M 300 {cy - 14} L 452 {cy - 9} '
             f'C 462 {cy - 6}, 466 {cy - 2}, 466 {cy} C 466 {cy + 2}, 462 {cy + 6}, 452 {cy + 9} L 300 {cy + 14}"/>')
    # fan disc + blades
    o.append(f'<line x1="150" y1="{cy - 66}" x2="150" y2="{cy + 66}" stroke="{COOL}" stroke-width="1.4" opacity=".5"/>')
    for yy in range(cy - 60, cy + 61, 9):
        o.append(f'<line x1="148" y1="{yy}" x2="156" y2="{yy}" stroke="{COOL}" stroke-width="1.4"/>')
    # compressor / turbine blade rows
    for i in range(9):
        x = 186 + i * 11
        hh = 30 - i * 2.1
        o.append(f'<line x1="{x}" y1="{cy - hh}" x2="{x}" y2="{cy + hh}" stroke="{COOL}" stroke-width="1.2" opacity=".85"/>')
    for i in range(5):
        x = 356 + i * 13
        hh = 26 + i * 1.6
        o.append(f'<line x1="{x}" y1="{cy - hh}" x2="{x}" y2="{cy + hh}" stroke="{COOL}" stroke-width="1.2" opacity=".85"/>')
    # combustor
    o.append(f'<path class="fill-accent" d="M 300 {cy - 24} L 348 {cy - 24} '
             f'C 354 {cy - 24}, 356 {cy - 16}, 356 {cy} C 356 {cy + 16}, 354 {cy + 24}, 348 {cy + 24} L 300 {cy + 24} Z"/>')
    o.append(f'<path class="hair" style="stroke:{ACCENT};stroke-opacity:.4" d="M 306 {cy - 17} L 346 {cy - 17} '
             f'C 350 {cy - 17}, 351 {cy - 9}, 351 {cy} C 351 {cy + 9}, 350 {cy + 17}, 346 {cy + 17} L 306 {cy + 17}"/>')
    # centreline
    o.append(f'<line class="hair-dash" x1="20" y1="{cy}" x2="522" y2="{cy}"/>')
    # stations
    for x, s in [(40, "0"), (150, "2"), (176, "21"), (300, "3"), (356, "4"), (420, "5"), (486, "7")]:
        o.append(f'<line x1="{x}" y1="{cy - 74}" x2="{x}" y2="{cy + 74}" stroke="{ACCENT}" stroke-width=".8" opacity=".38"/>')
        o.append(f'<circle cx="{x}" cy="{cy - 84}" r="9" fill="{PAPER2}" stroke="{ACCENT}" stroke-width="1.2"/>')
        o.append(f'<text class="num" x="{x}" y="{cy - 80.5}" text-anchor="middle" style="fill:{ACCENT}">{s}</text>')
    # zone labels
    for x, t in [(95, "intake"), (163, "fan"), (240, "LP comp"), (327, "combustor"),
                 (388, "turbines"), (462, "nozzle")]:
        o.append(f'<text class="lbl-s" x="{x}" y="{H - 12}" text-anchor="middle">{t}</text>')
    o.append(f'<text class="lbl-s" x="112" y="{cy - 58}" text-anchor="middle">bypass</text>')
    o.append(f'<text class="lbl-s" x="240" y="{cy - 40}" text-anchor="middle">core</text>')
    o.append(f'<text class="lbl-s" x="330" y="{cy - 34}" text-anchor="middle" style="fill:{ACCENT}">1500 K</text>')

    svg = (f'<svg {NS} viewBox="0 0 {W} {H}" role="img" aria-label="Turbofan cross-section showing numbered '
           f'station planes 0 through 7">' + "".join(o) + "</svg>")
    cap = ("<b>The engine is a control volume with numbered stations.</b> Every worked problem in this course "
           "names these planes: 0 freestream, 2 fan face, 21 fan exit, 3 compressor delivery, 4 combustor exit, "
           "5 turbine exit, 7 nozzle exit. Fix the numbers once and the algebra stops feeling arbitrary.")
    src = "Station convention after Rolls-Royce Ch.2–6 and Anderson Ch.3. Schematic section; proportions indicative, not to scale."
    return figure("4.4", cap, svg, src, wide=True)


# ===========================================================================
# 4.5  COMPRESSOR MAP
# ===========================================================================
def fig_compressor_map():
    """Geography enforced by construction: surge flow *increases* with speed (so the
    surge line climbs to the right), and each operating point is a fixed fraction of
    the way from surge to that speed's max flow (so the operating line climbs too and
    can never sit on the wrong side of surge)."""
    p = Plot(560, 330, (0.55, 2.85), (1.0, 2.75))
    o = [p.frame([0.5, 1.0, 1.5, 2.0, 2.5], [1.0, 1.5, 2.0, 2.5],
                 xlabel="corrected mass flow  ṁ√θ/δ  (normalised)",
                 ylabel="pressure ratio", yfmt=lambda v: f"{v:.1f}")]

    # (peak PR, surge flow, max flow, speed label) — faster speed: more flow AND more PR
    speeds = [(2.62, 1.58, 2.02, "100%"), (2.30, 1.44, 1.94, "93%"),
              (1.98, 1.29, 1.84, "86%"), (1.67, 1.13, 1.72, "79%"),
              (1.37, 0.97, 1.58, "72%"), (1.14, 0.84, 1.44, "65%")]

    def pr_at(prmax, tt):
        # Low-flow branch rises gently from surge to the pressure-ratio peak;
        # the high-flow branch falls toward the schematic choke side.
        if tt <= 0.18:
            return prmax * (0.96 + 0.04 * tt / 0.18)
        return prmax * (1 - 0.20 * ((tt - 0.18) / 0.82) ** 1.2)

    surge_pts, ops = [], []
    for prmax, m0, m1, lab in speeds:
        surge_pts.append((m0, prmax * 0.96))
        n = 36
        pts = [(m0 + (m1 - m0) * (i / n), pr_at(prmax, i / n)) for i in range(n + 1)]
        o.append(p.path(pts[: int(n * 0.45)], "curve"))
        o.append(p.path(pts[int(n * 0.45) - 1:], "curve curve--dash"))
        o.append(f'<text class="lbl-s" x="{p.X(m1) + 6:.1f}" y="{p.Y(pts[-1][1]) + 3:.1f}">{lab}</text>')
        k = 0.46
        ops.append((m0 + (m1 - m0) * k, pr_at(prmax, k)))

    # surge line climbs to the right as speed rises
    o.append(p.path(surge_pts, "curve curve--accent"))
    o.append(p.note(surge_pts[1][0] - 0.04, 2.60, "surge line", "lbl", "end"))
    o.append(p.note(surge_pts[1][0] - 0.04, 2.60, "flow breakdown", "lbl-s", "end", dy=9))

    o.append(p.path(ops, "curve curve--dash"))
    o.append(p.note(1.98, 1.28, "operating line", "lbl", "start"))
    o.append(p.note(1.98, 1.28, "the gap to surge is the margin", "lbl-s", "start", dy=10))

    o.append(p.dot(*ops[0]))
    o.append(p.note(ops[0][0] + 0.035, ops[0][1] + 0.075, "idle", "lbl-s", "start"))
    o.append(p.dot(*ops[-1]))
    o.append(p.note(ops[-1][0] + 0.045, ops[-1][1] + 0.075, "max", "lbl-s", "start"))

    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Compressor map: speed lines, surge '
           f'line and the engine operating line">' + "".join(o) + "</svg>")
    cap = ("<b>A compressor map is a map of operating limits.</b> Each schematic curve is one corrected speed; "
           "pressure ratio rises slightly from the low-flow surge boundary to a peak, then falls along the dashed "
           "high-flow side, where choking can limit capacity. The dashed operating line stays to "
           "the right of the surge boundary; their horizontal separation is a schematic surge margin, not a measured "
           "map for a particular compressor. Real maps require rig or validated design data.")
    src = ("Schematic of the standard map form; axes normalised. Flow breakdown described in "
           + cite("rollsroyce", 3, 21, 24, "the flow separates and the compressor flow breaks down"))
    return figure("4.5", cap, svg, src, wide=True)


# ===========================================================================
# 4.6  AREA–VELOCITY LAW
# ===========================================================================
def fig_area_law():
    p = Plot(560, 300, (0.1, 3.2), (-1.4, 2.2))
    o = [p.frame([0.5, 1.0, 1.5, 2.0, 2.5, 3.0], [-1.0, -0.5, 0, 0.5, 1.0, 1.5, 2.0],
                 xlabel="Mach number  M", ylabel="dA/A  per unit  dV/V", yfmt=lambda v: f"{v:.1f}")]
    # zero line brighter than a grid line
    o.append(f'<line class="axis" x1="{p.pl}" y1="{p.Y(0):.1f}" x2="{p.w - p.pr}" y2="{p.Y(0):.1f}"/>')

    pts = [(0.10 + 0.005 * i, (0.10 + 0.005 * i) ** 2 - 1) for i in range(0, 621)]
    o.append(p.path([(x, y) for x, y in pts if y >= 0], "curve"))
    o.append(p.path([(x, y) for x, y in pts if y <= 0], "curve curve--accent"))

    o.append(p.vline(1.0, -1.35, 2.1))
    o.append(p.note(1.0, 2.16, "M = 1", "lbl", "middle"))

    o.append(p.note(0.16, -0.82, "subsonic", "num", "start"))
    o.append(p.note(0.16, -1.08, "accelerate by narrowing", "lbl-s", "start"))
    o.append(p.note(1.62, 1.48, "supersonic", "num", "start"))
    o.append(p.note(1.62, 1.22, "accelerate by widening", "lbl-s", "start"))
    o.append(p.note(1.62, 0.92, "hence C–D nozzles", "lbl-s", "start"))

    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Area-velocity relation changing '
           f'sign at Mach one">' + "".join(o) + "</svg>")
    cap = ("<b>The sign flip at Mach 1.</b> dA/A = (M²−1)·dV/V. Below Mach 1 a duct narrows to accelerate the "
           "flow; above Mach 1 it must <i>widen</i>. That single change of sign is why supersonic intakes and "
           "exhausts look nothing like subsonic ones.")
    src = ("Standard compressible-flow relation. For the hardware it forces, see "
           + cite("rollsroyce", 2, 13, 12, "a convergent-divergent nozzle or venturi"))
    return figure("4.6", cap, svg, src, wide=True)


# ===========================================================================
# 4.7  CHOKING
# ===========================================================================
def fig_choking():
    crit = ((G + 1) / 2) ** (G / (G - 1))

    def flow(pr):
        if pr >= crit:
            return 1.0
        full = (2 * G / (G - 1)) * (crit ** (-2 / G) - crit ** (-(G + 1) / G))
        part = (2 * G / (G - 1)) * (pr ** (-2 / G) - pr ** (-(G + 1) / G))
        return math.sqrt(max(0.0, part / full))

    p = Plot(540, 280, (1.0, 6.0), (0, 1.12))
    o = [p.frame([1, 2, 3, 4, 5, 6], [0, 0.25, 0.5, 0.75, 1.0],
                 xlabel="nozzle pressure ratio  p₀/pₑ", ylabel="ṁ / ṁ_choked",
                 yfmt=lambda v: f"{v:.2f}")]
    pts = [(1.0 + 0.01 * i, flow(1.0 + 0.01 * i)) for i in range(501)]
    o.append(p.under(pts, 0))
    o.append(p.path(pts, "curve"))
    o.append(p.vline(crit, 0, 1.0))
    o.append(f'<line x1="{p.X(crit):.1f}" y1="{p.Y(1.0):.1f}" x2="{p.X(6):.1f}" y2="{p.Y(1.0):.1f}" '
             f'stroke="{ACCENT}" stroke-width="1.5"/>')
    o.append(p.note(2.15, 0.93, "choked: ṁ is fixed", "lbl", "start"))
    o.append(p.note(2.15, 0.82, "extra pressure buys no extra flow", "lbl-s", "start"))
    o.append(p.note(crit, 1.055, "p₀/pₑ = 1.893", "lbl", "middle"))
    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Mass flow ratio against nozzle '
           f'pressure ratio, flattening once the throat chokes">' + "".join(o) + "</svg>")
    cap = ("<b>Choking is a ceiling, not a slope.</b> Past a pressure ratio of 1.893 the throat sits at Mach 1 and "
           "no further pressure can push more air through. This is why airflow saturates at high power and why "
           "nozzle area, not pressure, sets the engine's operating point.")
    src = "Computed from the isentropic mass-flow function, γ = 1.4; critical pressure ratio 1.893."
    return figure("4.7", cap, svg, src, wide=True)


# ===========================================================================
# 4.8  THRUST LAPSE
# ===========================================================================
def fig_lapse():
    def sigma(h):
        if h <= 11000:
            T = 288.15 - 0.0065 * h
            return (T / 288.15) ** 4.256
        T11, p11 = 216.65, 22632.0
        return (p11 * math.exp(-9.80665 * (h - 11000) / (R * T11))) / 101325.0

    p = Plot(540, 280, (0, 12000), (0, 1.12))
    o = [p.frame([0, 3000, 6000, 9000, 12000], [0, 0.25, 0.5, 0.75, 1.0],
                 xlabel="altitude  (m)", ylabel="thrust ratio  F/F₀", yfmt=lambda v: f"{v:.2f}")]
    hs = [i * 150 for i in range(81)]
    pts = [(h, sigma(h)) for h in hs]
    o.append(p.under(pts, 0))
    o.append(p.path(pts))
    o.append(p.vline(11000, 0, sigma(11000)))
    o.append(p.note(11000, 1.05, "tropopause", "lbl-s", "middle"))
    o.append(p.dot(11000, sigma(11000)))
    o.append(p.note(10500, sigma(11000) + 0.10, f"F/F₀ ≈ {sigma(11000):.2f}", "num", "end"))
    o.append(p.note(1400, 0.80, "thrust tracks air density", "lbl", "start",
                    sub="constant corrected flow, no flat-rating"))
    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Thrust ratio falling with altitude '
           f'following the ISA density ratio">' + "".join(o) + "</svg>")
    cap = ("<b>Thrust lapses because the air thins.</b> With the fan at a fixed corrected speed, thrust follows "
           "density almost exactly and is down to about 0.30 by 11&nbsp;km. Above the tropopause it keeps "
           "falling — the reason engines are flat-rated below a corner altitude and why cruise thrust is finite.")
    src = "Computed from the ISA density ratio σ(h) at constant corrected flow; flat-rating not applied."
    return figure("4.8", cap, svg, src, wide=True)


# ===========================================================================
# 4.9  STAGE STACK
# ===========================================================================
def fig_stage_stack():
    W, H = 540, 210
    o = []
    cy, x0, x1, n = 112, 62, 470, 14
    hub_c, tip_c = [], []
    for i in range(n):
        x = x0 + (x1 - x0) * i / (n - 1)
        hh = 40 - 24 * (i / (n - 1))          # blade half-height, continuity
        hub_c.append((x, cy + hh))
        tip_c.append((x, cy - hh))

    def smooth(pts):
        d = f"M {pts[0][0]:.1f},{pts[0][1]:.1f}"
        for j in range(1, len(pts)):
            x0_, y0_ = pts[j - 1]; x1_, y1_ = pts[j]
            mx = (x0_ + x1_) / 2
            d += f" C {mx:.1f},{y0_:.1f} {mx:.1f},{y1_:.1f} {x1_:.1f},{y1_:.1f}"
        return d

    # annulus fill between hub and tip
    o.append(f'<path class="fill-cool" d="{smooth(tip_c)} L {hub_c[-1][0]:.1f},{hub_c[-1][1]:.1f} '
             f'{smooth(list(reversed(hub_c)))[1:]} Z"/>')

    # blades
    for i, (x, yt) in enumerate(tip_c):
        yh = hub_c[i][1]
        o.append(f'<line x1="{x:.1f}" y1="{yt:.1f}" x2="{x:.1f}" y2="{yh:.1f}" '
                 f'stroke="{COOL}" stroke-width="1.5" opacity="{1 - 0.35 * i / n:.2f}"/>')

    # hub and tip walls follow the blade ends exactly
    o.append(f'<path class="solid" d="{smooth(tip_c)}"/>')
    o.append(f'<path class="solid" d="{smooth(hub_c)}"/>')
    o.append(f'<line class="hair-dash" x1="30" y1="{cy}" x2="512" y2="{cy}"/>')

    o.append(f'<text class="lbl-s" x="30" y="34">annulus narrows as density rises</text>')
    o.append(f'<text class="lbl-s" x="{x0:.0f}" y="192">stage 1</text>')
    o.append(f'<text class="lbl-s" x="{x1:.0f}" y="192" text-anchor="end">stage {n}</text>')
    o.append(f'<text class="lbl-s" x="{(x0 + x1) / 2:.0f}" y="192" text-anchor="middle">'
             f'each stage: rotor (adds work) + stator (diffuses)</text>')

    svg = (f'<svg {NS} viewBox="0 0 {W} {H}" role="img" aria-label="Axial compressor stage stack with the '
           f'annulus height decreasing from front to rear">' + "".join(o) + "</svg>")
    cap = ("<b>Why compressors generally taper.</b> Continuity, ṁ = ρAV: if axial velocity is kept in a sensible "
           "range while density rises through compression, annulus area must fall. This is an explanatory schematic, "
           "not a scaled or station-by-station prediction for a particular engine.")
    src = ("Concept schematic; the trend follows continuity but its geometry is not to scale. Compare "
           + cite("rollsroyce", 3, 21, 24, "the axial velocity of the inlet air in the front stages"))
    return figure("4.9", cap, svg, src, wide=True)


# ===========================================================================
# 4.0  OPEN-CYCLE HARDWARE AND IDEAL-CYCLE p-v DIAGRAM
# ===========================================================================
def fig_brayton_pv():
    """Pair the open-flow plant sketch with its ideal closed-cycle p-v model."""
    PR, T1, T3 = 12.0, 288.0, 1500.0
    k = (G - 1) / G
    T2 = T1 * PR ** k
    T4 = T3 / PR ** k
    v1 = 1.0
    # Specific volumes are normalized by v1 = RT1/p1; ideal-gas state relation.
    v2 = (T2 / T1) / PR
    v3 = (T3 / T1) / PR
    v4 = T4 / T1
    left, right, top, bottom = 72.0, 604.0, 256.0, 408.0
    def X(v): return left + (v - 0.05) / 2.7 * (right - left)
    def Y(p): return bottom - (p - 0.35) / 12.5 * (bottom - top)
    comp=[]; exp=[]
    for i in range(51):
        f=i/50
        v=v1+(v2-v1)*f
        comp.append((X(v),Y((v1/v)**G)))
        v=v3+(v4-v3)*f
        exp.append((X(v),Y(PR*(v3/v)**G)))
    pts=lambda a: " ".join(f"{x:.1f},{y:.1f}" for x,y in a)
    # Arrows are attached to directed path segments and state markers are analytic.
    sx=[X(v1),X(v2),X(v3),X(v4)]
    sy=[Y(1),Y(PR),Y(PR),Y(1)]
    pv_path=(f'<path class="fill-cool" d="M {sx[0]:.1f},{sy[0]:.1f} '
             f'L {pts(comp[1:])} L {sx[1]:.1f},{sy[1]:.1f} '
             f'L {sx[2]:.1f},{sy[2]:.1f} L {pts(exp[1:])} '
             f'L {sx[3]:.1f},{sy[3]:.1f} L {sx[0]:.1f},{sy[0]:.1f} Z"/>')
    # Heat-add/reject arrows follow the corresponding constant-pressure legs.
    svg=(f'<svg {NS} viewBox="0 0 640 450" role="img" aria-label="Open gas-turbine components paired with an ideal Brayton pressure-specific-volume diagram">'
      '<defs><marker id="braytonArrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#1f5f6b"/></marker><marker id="braytonHeat" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#a63d1f"/></marker></defs>'
      '<text class="ttl" x="20" y="20">OPEN-FLOW ENGINE HARDWARE</text>'
      '<text class="lbl-s" x="620" y="20" text-anchor="end">schematic · not to scale</text>'
      # process duct with component bodies
      '<path d="M 25 91 H 105 M 165 91 H 238 M 366 91 H 452 M 520 91 H 610" class="solid" marker-end="url(#braytonArrow)"/>'
      '<path d="M 105 65 L 165 76 L 165 106 L 105 117 Z" fill="#1f5f6b" fill-opacity=".16" stroke="#1f5f6b" stroke-width="1.4"/>'
      '<rect x="238" y="55" width="128" height="72" fill="#a63d1f" fill-opacity=".10" stroke="#a63d1f" stroke-width="1.4"/>'
      '<path d="M 452 76 L 520 65 L 520 117 L 452 106 Z" fill="#a63d1f" fill-opacity=".16" stroke="#a63d1f" stroke-width="1.4"/>'
      '<text class="lbl" x="135" y="89" text-anchor="middle">COMPRESSOR</text><text class="lbl" x="302" y="84" text-anchor="middle">COMBUSTOR</text><text class="lbl" x="486" y="89" text-anchor="middle">TURBINE</text>'
      '<text class="lbl-s" x="28" y="75">air</text><text class="lbl-s" x="603" y="75" text-anchor="end">exhaust</text>'
      '<path d="M 520 145 H 605" stroke="#a63d1f" stroke-width="1.5" marker-end="url(#braytonHeat)"/><text class="lbl" x="610" y="138" text-anchor="end">Ẇnet</text>'
      # heat-add arrow and labeled states
      '<path d="M 302 34 V 53" stroke="#a63d1f" stroke-width="1.5" marker-end="url(#braytonHeat)"/><text class="lbl" x="302" y="31" text-anchor="middle">fuel</text>'
      '<circle class="node" cx="82" cy="91" r="3.5"/><text class="num" x="82" y="137" text-anchor="middle">1</text>'
      '<circle class="node" cx="201" cy="91" r="3.5"/><text class="num" x="201" y="137" text-anchor="middle">2</text>'
      '<circle class="node" cx="408" cy="91" r="3.5"/><text class="num" x="408" y="137" text-anchor="middle">3</text>'
      '<circle class="node" cx="556" cy="91" r="3.5"/><text class="num" x="556" y="137" text-anchor="middle">4</text>'
      # mechanical shaft
      '<path d="M 486 145 V 162 H 135 V 145" class="hair-dash" marker-end="url(#braytonArrow)"/><text class="lbl-s" x="310" y="176" text-anchor="middle">shaft work: turbine drives compressor</text>'
      '<line class="hair" x1="20" y1="190" x2="620" y2="190"/>'
      '<text class="ttl" x="20" y="211">IDEAL CLOSED-CYCLE p–v MODEL</text><text class="lbl-s" x="620" y="211" text-anchor="end">γ = 1.4 · PR = 12 · T₁ = 288 K · T₃ = 1500 K</text>'
      # axes and grid
      f'<line class="grid" x1="{left:.0f}" y1="{Y(1):.1f}" x2="{right:.0f}" y2="{Y(1):.1f}"/><line class="grid" x1="{left:.0f}" y1="{Y(PR):.1f}" x2="{right:.0f}" y2="{Y(PR):.1f}"/>'
      f'<line class="axis" x1="{left:.0f}" y1="{top:.0f}" x2="{left:.0f}" y2="{bottom:.0f}"/><line class="axis" x1="{left:.0f}" y1="{bottom:.0f}" x2="{right:.0f}" y2="{bottom:.0f}" marker-end="url(#braytonArrow)"/>'
      f'<text class="lbl-s" x="{left-8:.0f}" y="{Y(PR)+3:.1f}" text-anchor="end">p₂ = p₃</text><text class="lbl-s" x="{left-8:.0f}" y="{Y(1)+3:.1f}" text-anchor="end">p₁ = p₄</text>'
      f'<text class="lbl" x="338" y="439" text-anchor="middle">specific volume  v / v₁</text><text class="lbl" x="18" y="332" text-anchor="middle" transform="rotate(-90 18 332)">pressure  p / p₁</text>'
      + pv_path
      + f'<polyline class="curve" points="{pts(comp)}" marker-end="url(#braytonArrow)"/>'
      + f'<line class="curve curve--accent" x1="{sx[1]:.1f}" y1="{sy[1]:.1f}" x2="{sx[2]:.1f}" y2="{sy[2]:.1f}" marker-end="url(#braytonHeat)"/>'
      + f'<polyline class="curve" points="{pts(exp)}" marker-end="url(#braytonArrow)"/>'
      + f'<line class="curve curve--accent curve--dash" x1="{sx[3]:.1f}" y1="{sy[3]:.1f}" x2="{sx[0]:.1f}" y2="{sy[0]:.1f}" marker-end="url(#braytonHeat)"/>'
      + ''.join(f'<circle class="node" cx="{sx[i]:.1f}" cy="{sy[i]:.1f}" r="3.6"/><text class="num" x="{sx[i]+(-7 if i in (0,1) else 7):.1f}" y="{sy[i]+(-8 if i in (0,3) else -8):.1f}" text-anchor="{"end" if i in (0,1) else "start"}">{i+1}</text>' for i in range(4))
      + f'<text class="lbl-s" x="{(sx[1]+sx[2])/2:.1f}" y="{sy[1]-9:.1f}" text-anchor="middle">2→3  qᵢₙ</text>'
      + f'<text class="lbl-s" x="{(sx[0]+sx[3])/2:.1f}" y="{sy[0]+17:.1f}" text-anchor="middle">4→1  qₒᵤₜ</text>'
      + '<text class="lbl-s" x="330" y="228" text-anchor="middle">area enclosed = ideal net work per unit mass</text>'
      + '</svg>')
    cap=("<b>Connect the hardware to the thermodynamic model.</b> The top is an open-flow engine: compressor, combustor and turbine process a continuous stream, with fuel entering the combustor and turbine work driving the compressor. The lower panel is the ideal closed Brayton cycle, not the physical path of one gas parcel through the open engine; its heat-addition leg is an energy-equivalent model of combustion, not literal wall heating. For a calorically perfect gas, 1→2 and 3→4 obey pv<sup>γ</sup> = constant; heat addition and rejection are isobaric. The enclosed p–v area is ∮p dv, the ideal net work per unit mass.")
    src=("State locations use v/v₁ = (T/T₁)/(p/p₁), ideal-gas air, γ = 1.4; curves from pv<sup>γ</sup> = constant. The model assumptions are developed and cited in §02–03.")
    return figure("4.0",cap,svg,src,wide=True)


# ===========================================================================
# 4.2  SPECIFIC WORK OPTIMUM, AS USED IN WORKED PROBLEM 2
# ===========================================================================
def fig_work_optimum():
    T1,T3,ec,et=288.0,1500.0,0.90,0.90
    k=(G-1)/G
    def work(pr, real=False):
        if real:
            wc=CP*T1*(pr**k-1)/ec
            wt=et*CP*T3*(1-pr**(-k))
        else:
            wc=CP*T1*(pr**k-1)
            wt=CP*T3*(1-pr**(-k))
        return (wt-wc)/1000
    p=Plot(560,300,(1,45),(0,700),pad=(20,18,42,58))
    o=[p.frame([1,10,20,30,40],[0,200,400,600],xlabel="overall pressure ratio",ylabel="net specific work  (kJ kg⁻¹)")]
    ideal=[(pr,work(pr)) for pr in (1+i*.25 for i in range(177))]
    real=[(pr,work(pr,True)) for pr in (1+i*.25 for i in range(177))]
    o += [p.path(ideal,"curve curve--dash"),p.path(real,"curve curve--accent")]
    pr_i=(T3/T1)**(G/(2*(G-1)))
    # Real optimum is numerically maximized for the stated component efficiencies.
    pr_r=max((1+i*.01 for i in range(4401)),key=lambda pr:work(pr,True))
    for pr,is_real,ylabel in [(pr_i,False,620),(pr_r,True,235)]:
        y=work(pr,is_real)
        o.append(p.dot(pr,y,"dot",3.2))
        o.append(p.vline(pr,0,y,"hair-dash"))
    o += [
        p.note(25,620,f"ideal maximum · PR {pr_i:.1f} · {work(pr_i):.0f} kJ/kg","lbl-s","start"),
        p.note(2.5,115,f"real maximum · PR {pr_r:.1f} · {work(pr_r,True):.0f} kJ/kg","lbl-s","start"),
        '<line x1="340" y1="30" x2="365" y2="30" class="curve curve--dash"/><text class="lbl-s" x="371" y="33">ideal</text>',
        '<line x1="430" y1="30" x2="455" y2="30" class="curve curve--accent"/><text class="lbl-s" x="461" y="33">ηc = ηt = 0.90</text>'
    ]
    svg=f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Ideal and real-component Brayton net specific work versus pressure ratio, with both maxima marked">'+"".join(o)+"</svg>"
    cap=("<b>Worked problem 2: the maximum-work condition.</b> The dashed ideal curve peaks at the analytic condition PR<sub>opt</sub> = (T₃/T₁)<sup>γ/[2(γ−1)]</sup>. The solid curve uses the stated overall compressor and turbine efficiencies of 0.90; its maximum is obtained numerically from those component equations. This is a cycle calculation, not a map-based engine optimum.")
    src="Computed from the equations in §04–05 with T₁ = 288 K, T₃ = 1500 K, γ = 1.4, cₚ = 1005 J kg⁻¹ K⁻¹."
    return figure("4.2",cap,svg,src)


# ===========================================================================
# 4.3  COMPRESSOR EFFICIENCY SENSITIVITY, AS USED IN WORKED PROBLEM 3
# ===========================================================================
def fig_compressor_sensitivity():
    T1,T3,PR,et=288.0,1500.0,12.0,0.90
    k=(G-1)/G
    def calc(ec):
        T2=T1+(T1*(PR**k-1))/ec
        wt=et*CP*T3*(1-PR**(-k))
        wc=CP*(T2-T1)
        qin=CP*(T3-T2)
        return T2,100*(wt-wc)/qin
    cases=[(.90,calc(.90)),(.95,calc(.95))]
    W,H=520,205
    base=163; maxval=48; scale=2.0
    bars=[]
    for i,(eta,(t2,eff)) in enumerate(cases):
        x=138+i*174; h=eff*scale; y=base-h
        color=COOL if i==0 else ACCENT
        bars.append(f'<rect x="{x}" y="{y:.1f}" width="78" height="{h:.1f}" fill="{color}" fill-opacity=".18" stroke="{color}" stroke-width="1.3"/>')
        bars.append(f'<text class="num" x="{x+39}" y="{y-7:.1f}" text-anchor="middle">{eff:.2f}%</text>')
        bars.append(f'<text class="lbl" x="{x+39}" y="181" text-anchor="middle">ηc = {eta:.2f}</text>')
        bars.append(f'<text class="lbl-s" x="{x+39}" y="194" text-anchor="middle">T₂ = {t2:.1f} K</text>')
    svg=(f'<svg {NS} viewBox="0 0 {W} {H}" role="img" aria-label="Thermal efficiency comparison for compressor efficiencies 0.90 and 0.95 at Brayton pressure ratio 12">'
      '<line class="axis" x1="86" y1="163" x2="461" y2="163"/><line class="axis" x1="86" y1="35" x2="86" y2="163"/>'
      '<line class="grid" x1="86" y1="67" x2="461" y2="67"/><line class="grid" x1="86" y1="115" x2="461" y2="115"/>'
      '<text class="lbl-s" x="78" y="70" text-anchor="end">48%</text><text class="lbl-s" x="78" y="118" text-anchor="end">24%</text><text class="lbl-s" x="78" y="166" text-anchor="end">0%</text>'
      +''.join(bars)+f'<text class="ttl" x="260" y="20" text-anchor="middle">THERMAL EFFICIENCY · Δ ηc = +0.05</text><text class="lbl-s" x="300" y="48" text-anchor="middle">ηth: {cases[0][1][1]:.2f}% → {cases[1][1][1]:.2f}%  (+{cases[1][1][1]-cases[0][1][1]:.2f} percentage points)</text></svg>')
    cap=("<b>Worked problem 3: isolate the compressor-efficiency change.</b> Only η<sub>c</sub> changes; pressure ratio, turbine-entry temperature and η<sub>t</sub> remain fixed. The bars show the resulting model thermal efficiencies, and T₂ is included to expose the route by which improved compression efficiency changes heat input and net work.")
    src="Calculated from T₂ = T₁ + T₁(PRᵏ − 1)/ηc, wₜ = ηₜcₚT₃(1 − PR⁻ᵏ), with T₁ = 288 K, T₃ = 1500 K, PR = 12, ηₜ = 0.90."
    return figure("4.3",cap,svg,src)


FIGURES = {}
if __name__ == "__main__":
    FIGURES = {
        "brayton": fig_brayton(),
        "brayton_pv": fig_brayton_pv(),
        "work_optimum": fig_work_optimum(),
        "compressor_sensitivity": fig_compressor_sensitivity(),
        "bypass_trade": fig_bypass_trade(),
        "efficiency": fig_efficiency(),
        "stations": fig_stations(),
        "compressor_map": fig_compressor_map(),
        "area_law": fig_area_law(),
        "choking": fig_choking(),
        "lapse": fig_lapse(),
        "stage_stack": fig_stage_stack(),
    }
    with open("tools/figures.py", "w") as f:
        f.write("# AUTO-GENERATED by tools/make_figures.py — do not edit by hand.\n\nFIG = " + repr(FIGURES))
    print(f"wrote tools/figures.py with {len(FIGURES)} figures")
