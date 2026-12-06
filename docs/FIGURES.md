# Figures & design system

## Why not generated images

An AI-generated picture of a turbofan will have plausible-looking blades, the wrong stage
count and impossible flow paths — and it would pass every check in `tools/verify_lessons.py`,
because a picture is not a quotation. You would be learning from something confidently wrong,
which is the exact failure mode this project exists to prevent.

So: **every figure is derived, never illustrated.** `tools/make_figures.py` plots each curve
from the same relations the lessons teach. If a figure is wrong, the physics in it is wrong and
the numeric verifier catches it alongside the text.

## The figure generator

```bash
python3 tools/make_figures.py      # rewrites tools/figures.py (9 figures)
node tools/render_figs.mjs         # rasterises them to docs/figures/*.png for eyeballing
```

`make_figures.py` owns a small plotting core (data→SVG mapping, tick formatting that adapts
decimals to the tick spacing, axes, bands, annotations). Figures are inline SVG, so they
inherit the page's colours, stay sharp at any zoom, work offline, and weigh a few kB each.

Current set:

| Fig | Subject | Derived from |
|---|---|---|
| 4.0 | four-process schematic | cycle definition |
| 4.1 | Brayton T–s diagram | T₂, T₄ from PR, η_c, η_t |
| 4.2 | specific thrust vs mass flow | F = ṁ(Vⱼ−V₀) |
| 4.3 | propulsive / thermal / overall | η_p, η_th definitions |
| 4.4 | station diagram 0–7 | engine architecture |
| 4.5 | compressor map | speed lines + surge geometry |
| 4.6 | area–velocity law | dA/A = (M²−1)dV/V |
| 4.7 | choking | isentropic mass-flow function |
| 4.8 | thrust lapse | ISA density ratio |
| 4.9 | stage stack | continuity at constant axial velocity |

## Interactive, not decorative

`tools/cycle.js` draws the Brayton T–s diagram live from the **same relations** as the static
figure, so the two can never disagree. Sliders move pressure ratio, T₃ and η_c; the readout
shows T₂, T₄, compressor/turbine/net work and efficiency, and the panel warns when net work
falls to zero. Comprehension comes from watching the shape change, not from spinning a model.

## On Three.js

I tried 3D and backed it out deliberately. For this subject 3D would need vendoring ~600 kB into
an offline-first app, and it would render geometry that is *less* precise than a projected
section: a turbojet is essentially axisymmetric, so a 2D station diagram with numbered planes
(Fig. 4.4) carries more information per pixel than a rotatable mesh. Where three dimensions
genuinely help — velocity triangles at rotor inlet/outlet, blade-to-blade passages — a
purpose-built orthographic projection on canvas will be both smaller and more accurate. That is
the plan for Lesson 09 (Components).

## Design system

`tools/tech.css`. The previous lessons used the default AI palette: navy ground, cyan accent,
uniform rounded cards, emoji headers, gradient progress bars. That is what made them read as
machine-generated.

The replacement commits to a typographic system instead of decorating:

- **Paper ground** (#f7f4ed) with ink text, not a dark dashboard. Dark mode is supported properly
  via `prefers-color-scheme`.
- **Serif display** for headings, sans for body, mono for every number, unit and axis label.
  Numbers are tabular so columns line up.
- **Hairline rules and numbered section marks** (`01`, `02`) instead of cards and shadows.
- **Figures get numbered captions and a source line** — they are evidence, not decoration.
- One accent (oxide red) reserved for emphasis and the active figure curve; teal for the
  secondary data series. No gradients.
- **Square corners** (2px radius) on figures and controls: this is a technical document.

Rule of thumb when adding a lesson: if an element could sit in any SaaS dashboard, it is wrong.
