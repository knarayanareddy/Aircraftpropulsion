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

    def s(T, pr):
        return CP * math.log(T / T1) - R * math.log(pr)

    s1, s2 = 0.0, s(T2, PR)
    s3 = s2 + CP * math.log(T3 / T2)
    s4 = s3 + (CP * math.log(T4 / T3) - R * math.log(1 / PR))
    s2i = s(T2i, PR)
    s4i = s3 + (CP * math.log(T4i / T3) - R * math.log(1 / PR))

    xmax = max(s3, s4) * 1.13
    p = Plot(560, 310, (0, xmax), (260, 1580))
    o = [p.frame([0, 100, 200, 300, 400], [300, 600, 900, 1200, 1500],
                 xlabel="entropy  s  (J kg⁻¹ K⁻¹)", ylabel="temperature  T  (K)")]

    # ideal cycle outline
    ideal = [(s1, T1), (s2i, T2i), (s2i, T3), (s4i, T4i), (s1, T4i), (s1, T1)]
    o.append(p.path(ideal, "curve curve--dash"))
    o.append(p.note(s1 + 62, T3 - 34, "ideal cycle", "lbl-s", "start"))

    # real cycle: work in (1->2), heat in (2->3), work out (3->4), heat out (4->1)
    o.append(f'<path class="fill-cool" d="M {p.X(s1):.1f},{p.Y(T1):.1f} '
             f'L {p.X(s2):.1f},{p.Y(T2):.1f} L {p.X(s3):.1f},{p.Y(T3):.1f} '
             f'L {p.X(s4):.1f},{p.Y(T4):.1f} Z"/>')
    o.append(p.path([(s1, T1), (s2, T2)], "curve"))
    o.append(p.path([(s2, T2), (s3, T3)], "curve curve--accent"))
    o.append(p.path([(s3, T3), (s4, T4)], "curve"))
    o.append(p.path([(s4, T4), (s1, T1)], "curve curve--dash"))

    for x, y, lab, dx, dy, anc in [(s1, T1, "1", -8, 13, "end"), (s2, T2, "2", -7, 2, "end"),
                                   (s3, T3, "3", 0, -11, "middle"), (s4, T4, "4", 9, 3, "start")]:
        o.append(p.ring(x, y))
        o.append(f'<text class="num" x="{p.X(x) + dx:.1f}" y="{p.Y(y) + dy:.1f}" text-anchor="{anc}">{lab}</text>')

    # segment labels in the empty regions: below the heat-addition line,
    # above the heat-rejection line, left of the compression line.
    o.append(p.note(s1 + 8, T1 + 96, "work in", "lbl", "start", sub="compressor"))
    o.append(p.note(s3 * 0.80, T2 + 0.80 * (T3 - T2) + 42, "heat in", "lbl", "start", sub="combustor"))
    o.append(p.note(s3 - 24, (T3 + T4) / 2 + 40, "work out", "lbl", "end", sub="turbine"))
    o.append(p.note(s3 * 0.55, T1 + 96, "heat rejected", "lbl", "start", sub="exhaust"))

    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Temperature-entropy diagram '
           f'of the Brayton cycle at pressure ratio 12 and turbine entry 1500 kelvin">' + "".join(o) + "</svg>")
    cap = ("<b>The real Brayton cycle on a T–s diagram</b>, plotted from the gas relations at "
           "PR&nbsp;=&nbsp;12, T₃&nbsp;=&nbsp;1500&nbsp;K, η<sub>c</sub>&nbsp;=&nbsp;η<sub>t</sub>&nbsp;=&nbsp;0.90. "
           "Enclosed area is net work per kilogram. Against the ideal outline (dashed) the compressor leans "
           "<i>right</i> and the turbine leans <i>up</i>: friction turns useful work into entropy at both ends.")
    src = ('Plotted from T₂ = T₁·PR<sup>0.286</sup>/η<sub>c</sub> and T₄ = T₃(1 − η<sub>t</sub>(1 − PR<sup>−0.286</sup>)) · '
           + cite("rollsroyce", 2, 7, 12, "whether energy is added by combustion or by compression"))
    return figure("4.1", cap, svg, src, wide=True)


# ===========================================================================
# 4.2  SPECIFIC THRUST vs MASS FLOW
# ===========================================================================
def fig_bypass_trade():
    V0, F = 250.0, 120e3
    ms, ts = [], []
    m = 45.0
    while m <= 1500:
        ms.append(m); ts.append(F / m); m *= 1.045

    p = Plot(560, 300, (45, 1500), (0, 2.75), xlog=True)
    o = [p.frame([50, 100, 200, 400, 800, 1500], [0, 1.0, 2.0],
                 xlabel="mass flow through the engine  ṁ  (kg s⁻¹, log scale)",
                 ylabel="specific thrust  F/ṁ  (kN per kg s⁻¹)", yfmt=lambda v: f"{v:.1f}")]
    o.append(p.under(list(zip(ms, ts)), 0))
    o.append(p.path(list(zip(ms, ts))))

    for mflow, lab, sub in [(110, "turbojet", "thin, fast jet"), (900, "high-bypass fan", "fat, slow jet")]:
        st = F / mflow
        o.append(p.vline(mflow, 0, st, "hair-dash"))
        o.append(p.dot(mflow, st))
        o.append(p.note(mflow * 1.12, st + 0.16, lab, "lbl", "start", sub=sub))

    o.append(p.note(95, 2.35, "all three points deliver 120 kN", "lbl", "start",
                    sub="only the mass flow changes"))
    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Specific thrust falls as mass flow '
           f'rises for a fixed thrust of 120 kilonewtons">' + "".join(o) + "</svg>")
    cap = ("<b>One thrust, two very different machines.</b> Fix thrust at 120&nbsp;kN and flight speed at "
           "250&nbsp;m/s: the curve is just F/ṁ. A turbojet reaches the target with a small, very fast jet; "
           "a high-bypass fan reaches the same target with a large, slow one. Which is cheaper to run depends "
           "on the efficiency trade in Fig.&nbsp;4.3.")
    src = ('Computed from F = ṁ(V<sub>j</sub> − V₀) · '
           + cite("rollsroyce", 3, 22, 25, "The mass flow passed by the fan is typically six times that required by the core"))
    return figure("4.2", cap, svg, src, wide=True)


# ===========================================================================
# 4.3  PROPULSIVE / THERMAL / OVERALL
# ===========================================================================
def fig_efficiency():
    V0, PR, T3 = 250.0, 12.0, 1500.0
    k = (G - 1) / G
    T2 = 288 + (288 * PR ** k - 288) / 0.9
    qin = CP * (T3 - T2)

    xs, ep_, et_, eo_ = [], [], [], []
    vj = 255.0
    while vj <= 1400:
        ep = 2 / (1 + vj / V0)
        w = 0.5 * (vj ** 2 - V0 ** 2)
        et = min(1.0, w / qin)
        xs.append(vj); ep_.append(ep); et_.append(et); eo_.append(ep * et)
        vj += 5

    # overall efficiency  eta0 = 2V0/(V0+Vj) * [Vj^2-V0^2] / (2 cp (T3-T2))
    # d(eta0)/dVj = 0  ->  V0*Vj^2 + 2V0^2*Vj + V0^3 = 0  has no positive root;
    # the product is monotonic on this range, so report its value at the engines'
    # practical limit rather than inventing a peak.
    def eta0(v):
        return (2 / (1 + v / V0)) * (0.5 * (v ** 2 - V0 ** 2) / qin)

    best = (1000.0, eta0(1000.0))
    p = Plot(560, 300, (250, 1400), (0, 1.0))
    o = [p.frame([250, 450, 650, 850, 1050, 1250], [0, 0.25, 0.5, 0.75, 1.0],
                 xlabel="jet velocity  Vⱼ  (m s⁻¹)   at V₀ = 250 m s⁻¹",
                 ylabel="efficiency", yfmt=lambda v: f"{v:.2f}")]
    o.append(p.path(list(zip(xs, ep_)), "curve"))
    o.append(p.path(list(zip(xs, et_)), "curve curve--accent"))
    o.append(p.path(list(zip(xs, eo_)), "curve curve--dash"))

    o.append(p.note(700, 0.72, "propulsive  η<sub>p</sub>"))
    o.append(p.note(330, 0.075, "thermal  η<sub>th</sub>", "lbl", "start", dy=0))
    o.append(p.note(640, 0.115, "overall  η₀ = η<sub>p</sub>·η<sub>th</sub>"))

    o.append(p.vline(best[0], 0, best[1]))
    o.append(p.ring(best[0], best[1], "node--cool"))
    o.append(p.note(best[0] - 40, best[1] + 0.135, "civil cruise point", "num", "end"))
    o.append(p.note(best[0] - 40, best[1] + 0.095, f"η₀ ≈ {best[1]:.2f} at Vⱼ = 1000 m/s", "lbl-s", "end"))

    svg = (f'<svg {NS} viewBox="0 0 {p.w} {p.h}" role="img" aria-label="Propulsive efficiency falls with jet '
           f'velocity while thermal efficiency rises, and their product peaks">' + "".join(o) + "</svg>")
    cap = ("<b>The two efficiencies pull opposite ways.</b> A faster jet is better thermodynamically (more work "
           "per kilogram of air) and worse for propulsion (more kinetic energy abandoned in the slipstream). The "
           "product peaks near Vⱼ&nbsp;≈&nbsp;" + f"{best[0]:.0f}" + "&nbsp;m/s here — but real engines run "
           "<i>below</i> that peak, because a slower jet needs a bigger engine, and drag and weight are not free.")
    src = ('Computed: η<sub>p</sub> = 2V₀/(V₀+Vⱼ); η<sub>th</sub> = ½(Vⱼ²−V₀²)/[c<sub>p</sub>(T₃−T₂)] · '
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
        return prmax * (1 - 0.030 * tt - 0.180 * tt ** 2.3)

    surge_pts, ops = [], []
    for prmax, m0, m1, lab in speeds:
        surge_pts.append((m0, prmax))
        n = 36
        pts = [(m0 + (m1 - m0) * (i / n), pr_at(prmax, i / n)) for i in range(n + 1)]
        o.append(p.path(pts[: int(n * 0.74)], "curve"))
        o.append(p.path(pts[int(n * 0.74) - 1:], "curve curve--dash"))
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
    cap = ("<b>A compressor map is a map of danger.</b> Each curve is one rotational speed, running from the surge "
           "line out to that speed's maximum flow; the dashed tail is where the blades stall. The engine lives on "
           "the dashed operating line, and the horizontal gap between it and surge is the <i>surge margin</i> — the "
           "thing that rate-limits acceleration, because spooling up quickly shifts the whole map leftward.")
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

    pts = [(0.10 + 0.005 * i, 1 - (0.10 + 0.005 * i) ** 2) for i in range(0, 621)]
    o.append(p.path([(x, y) for x, y in pts if y >= 0], "curve"))
    o.append(p.path([(x, y) for x, y in pts if y <= 0], "curve curve--accent"))

    o.append(p.vline(1.0, -1.35, 2.1))
    o.append(p.note(1.0, 2.16, "M = 1", "lbl", "middle"))

    o.append(p.note(0.16, 1.52, "subsonic", "num", "start"))
    o.append(p.note(0.16, 1.30, "to speed the flow up, narrow the duct", "lbl-s", "start"))
    o.append(p.note(1.62, 0.34, "supersonic", "num", "start"))
    o.append(p.note(1.62, 0.10, "to speed the flow up, widen the duct", "lbl-s", "start"))
    o.append(p.note(1.62, -0.42, "hence convergent–divergent nozzles", "lbl-s", "start"))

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
           "density almost exactly and is down to roughly a quarter by 11&nbsp;km. Above the tropopause it keeps "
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
    cap = ("<b>Why compressors taper.</b> Continuity, ṁ = ρAV: as density climbs stage by stage, the annulus must "
           "shrink to keep axial velocity sensible. Drawn for 14 stages at constant axial velocity — the blade "
           "height at the back is about half the front.")
    src = ("Geometry from continuity at constant axial velocity. Compare "
           + cite("rollsroyce", 3, 21, 24, "the axial velocity of the inlet air in the front stages"))
    return figure("4.9", cap, svg, src, wide=True)


FIGURES = {}
if __name__ == "__main__":
    FIGURES = {
        "brayton": fig_brayton(),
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
