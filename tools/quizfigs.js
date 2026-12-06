/* ============================================================================
   quizfigs.js — consequence diagrams for check-yourself questions.
   Each renderer gets (args, <svg viewBox="0 0 320 150">).
   The point is not decoration: the diagram shows what the answer *does*.
   ========================================================================== */
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  function el(svg, tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e);
    return e;
  }
  function text(svg, x, y, s, attrs = {}) {
    const t = el(svg, 'text', Object.assign({ x, y }, attrs));
    t.textContent = s;
    return t;
  }
  const pts = (X, Y, list) => list.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');

  // ---- 1. T-s diagram: shape of the cycle at a given PR ------------------
  function tsCycle(args, svg) {
    const PR = args.PR || 12, T1 = 288, T3 = args.T3 || 1500, G = 1.4, CP = 1005, R = 287, EC = 0.9;
    const k = (G - 1) / G;
    const T2 = T1 + (T1 * Math.pow(PR, k) - T1) / EC;
    const T4 = T3 - EC * (T3 - T3 * Math.pow(PR, -k));
    const s = (T, p) => CP * Math.log(T / T1) - R * Math.log(p);
    const s2 = s(T2, PR), s3 = s2 + CP * Math.log(T3 / T2), s4 = s(T4, 1);

    const smax = Math.max(s2, s3, s4, 1) * 1.06;
    const tmin = 250, tmax = Math.max(1650, T3 * 1.09);
    const X = v => 32 + (v / smax) * 272;
    const Y = T => 130 - ((T - tmin) / (tmax - tmin)) * 100;

    const area = pts(X, Y, [[0, T1], [s2, T2], [s3, T3], [s4, T4]]);
    el(svg, 'polygon', {
      points: area, stroke: 'none',
      style: 'fill:rgba(166,61,31,0.13)'
    });

    el(svg, 'line', { x1: 30, y1: 134, x2: 310, y2: 134, style: 'stroke:#7c7d83;stroke-width:.8' });
    el(svg, 'line', { x1: 30, y1: 24, x2: 30, y2: 134, style: 'stroke:#7c7d83;stroke-width:.8' });
    text(svg, 170, 146, 'entropy →', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    text(svg, 12, 80, 'T', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:8px' });

    const seg = (a, b, col, dash) => el(svg, 'polyline', {
      points: pts(X, Y, [a, b]), fill: 'none',
      style: `stroke:${col};stroke-width:1.8;fill:none${dash ? ';stroke-dasharray:3 2' : ''}`
    });
    seg([0, T1], [s2, T2], '#1f5f6b');           // compression
    seg([s2, T2], [s3, T3], '#a63d1f');          // heat in
    seg([s3, T3], [s4, T4], '#1f5f6b');          // expansion
    seg([s4, T4], [0, T1], '#b9b1a0', true);     // heat out

    const lab = (a, b, t, dx, dy) => text(svg, X(a) + dx, Y(b) + dy, t,
      { style: 'fill:#16171a;font-size:8px;font-weight:600' });
    lab(0, T1, '1', -9, 2);
    lab(s2, T2, '2', -9, 0);
    lab(s3, T3, '3', -2, -6);
    lab(s4, T4, '4', 4, 10);

    text(svg, 170, 16, 'PR ' + PR.toFixed(1) + ' · T₃ ' + Math.round(T3) + ' K',
      { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px' });
    text(svg, 170, 26, 'shaded area = net work', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
  }

  // ---- 2. Area-velocity: which way must the duct go? ---------------------
  function ductShape(args, svg) {
    const M = args.M != null ? args.M : 0.6;
    const accelerating = args.accelerate !== false;
    const supersonic = M > 1;
    // dA/A = (M^2-1) dV/V : accelerating + supersonic => area must grow
    const grows = accelerating ? supersonic : !supersonic;

    const x0 = 58, x1 = 268, mid = 78;
    const hL = 22, hR = grows ? 34 : 13;   // half-heights

    el(svg, 'polygon', {
      points: `${x0},${mid - hL} ${x1},${mid - hR} ${x1},${mid + hR} ${x0},${mid + hL}`,
      style: 'fill:rgba(31,95,107,0.12);stroke:#1f5f6b;stroke-width:1.8'
    });
    // flow arrow
    el(svg, 'line', { x1: 40, y1: mid, x2: 54, y2: mid, style: 'stroke:#7c7d83;stroke-width:1' });
    el(svg, 'polygon', { points: `54,${mid} 48,${mid - 3} 48,${mid + 3}`, style: 'fill:#7c7d83' });

    text(svg, 160, 20, 'M = ' + M.toFixed(1) + ' · ' + (accelerating ? 'accelerating' : 'diffusing'),
      { 'text-anchor': 'middle', style: 'fill:#1f5f6b;font-size:9px;font-weight:600' });
    text(svg, 160, 136, grows ? 'area must INCREASE' : 'area must DECREASE',
      { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:9px;font-weight:600' });
    text(svg, 160, 148, grows ? 'a diverging duct' : 'a converging duct',
      { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
  }

  // ---- 3. Jet plume: same thrust, different exhaust ----------------------
  function jetPlume(args, svg) {
    const fast = args.fast !== false;
    const R = fast ? 6 : 18;
    const L = fast ? 150 : 78;

    // engine body
    el(svg, 'rect', { x: 30, y: 75 - 15, width: 40, height: 30, rx: 2,
      style: 'fill:#efeade;stroke:#16171a;stroke-width:1' });
    text(svg, 50, 79, 'core', { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:7px' });

    // plume: spreads as it mixes out
    el(svg, 'polygon', {
      points: `70,${75 - R} ${70 + L},${75 - R * 1.55} ${70 + L},${75 + R * 1.55} 70,${75 + R}`,
      style: `fill:${fast ? 'rgba(166,61,31,0.18)' : 'rgba(31,95,107,0.18)'};stroke:${fast ? '#a63d1f' : '#1f5f6b'};stroke-width:1.4`
    });

    text(svg, 160, 22, fast ? 'small mass, high Vj' : 'large mass, low Vj',
      { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:8px;font-weight:600' });
    text(svg, 160, 132, fast ? 'Vj / V0 large → low ηp' : 'Vj / V0 ≈ 1 → high ηp',
      { 'text-anchor': 'middle', style: `fill:${fast ? '#a63d1f' : '#3f6b3a'};font-size:8.5px;font-weight:600` });
    text(svg, 160, 122, 'same thrust F = ṁ(Vj − V0)',
      { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
  }

  // ---- 4. Surge margin: is the operating point inside the map? -----------
  function surgeMargin(args, svg) {
    const bad = args.shift < 0;

    el(svg, 'line', { x1: 34, y1: 130, x2: 308, y2: 130, style: 'stroke:#7c7d83;stroke-width:.8' });
    el(svg, 'line', { x1: 34, y1: 22, x2: 34, y2: 130, style: 'stroke:#7c7d83;stroke-width:.8' });
    text(svg, 12, 78, 'PR', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    text(svg, 175, 143, 'corrected mass flow', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });

    // speed lines: near-vertical at low flow, then flat, then falling off
    const lines = [
      { y: 40, x0: 74, peak: 122, end: 232 },
      { y: 76, x0: 68, peak: 124, end: 244 },
      { y: 112, x0: 62, peak: 126, end: 256 }
    ];
    lines.forEach(L => {
      el(svg, 'polyline', {
        points: `${L.x0},${L.y} ${L.peak},${L.y + 2} ${L.end},${L.y + 26}`,
        style: 'stroke:#1f5f6b;stroke-width:1.5;fill:none'
      });
    });
    // surge line: bows LEFT as pressure ratio rises, as real maps do
    el(svg, 'polyline', {
      points: '62,112 66,76 78,40',
      style: 'stroke:#a63d1f;stroke-width:1.8;fill:none;stroke-dasharray:4 2'
    });
    text(svg, 96, 34, 'surge line', { style: 'fill:#a63d1f;font-size:7.5px' });

    if (bad) {
      el(svg, 'circle', { cx: 52, cy: 74, r: 5, style: 'fill:#a63d1f' });
      text(svg, 52, 60, 'stalled', { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px;font-weight:600' });
      text(svg, 175, 14, 'left of the surge line → rotating stall',
        { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px' });
    } else {
      el(svg, 'circle', { cx: 150, cy: 84, r: 5, style: 'fill:#3f6b3a' });
      text(svg, 160, 80, 'operating point', { style: 'fill:#3f6b3a;font-size:8px' });
      text(svg, 175, 14, 'inside the map → stable running',
        { 'text-anchor': 'middle', style: 'fill:#3f6b3a;font-size:7.5px' });
    }
  }

  window.QUIZ_FIGURES = { tsCycle, ductShape, jetPlume, surgeMargin };
})();

/* ---- extra renderers appended: misconception frames + compressor work ---- */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(svg, tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e); return e;
  }
  function tx(svg, x, y, s, attrs = {}) {
    const t = el(svg, 'text', Object.assign({ x, y }, attrs));
    t.textContent = s; return t;
  }
  function arrow(svg, x1, y1, x2, y2, col, w) {
    el(svg, 'line', { x1, y1, x2, y2, style: `stroke:${col};stroke-width:${w};fill:none` });
    const a = Math.atan2(y2 - y1, x2 - x1), L = 9;
    el(svg, 'polygon', {
      points: `${x2},${y2} ${x2 - L * Math.cos(a - 0.42)},${y2 - L * Math.sin(a - 0.42)} ${x2 - L * Math.cos(a + 0.42)},${y2 - L * Math.sin(a + 0.42)}`,
      style: `fill:${col}`
    });
  }

  // --- lesson 01 Q1/Q3: compressor work vs pressure ratio ---
  // mode: "eta" (efficiency vs PR, the ideal curve + the real one), "work" (wc vs PR)
  function compWork(args, svg) {
    const mode = args.mode || 'eta';
    const k = 0.4 / 1.4, T1 = 288, cp = 1005;
    const X = pr => 40 + ((pr - 2) / 38) * 258;
    if (mode === 'work') {
      const Y = w => 122 - (w / 700) * 88;
      el(svg, 'line', { x1: 36, y1: 124, x2: 306, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
      el(svg, 'line', { x1: 36, y1: 22, x2: 36, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
      const pts = [];
      for (let pr = 2; pr <= 40; pr += 1) {
        const wc = cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000;
        pts.push(`${X(pr).toFixed(1)},${Y(wc).toFixed(1)}`);
      }
      el(svg, 'polyline', { points: pts.join(' '), style: 'stroke:#a63d1f;stroke-width:1.9;fill:none' });
      tx(svg, 168, 16, 'compressor work rises with PR', { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px' });
      tx(svg, 168, 140, 'pressure ratio →', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
      tx(svg, 14, 74, 'w c', { style: 'fill:#7c7d83;font-size:7px' });
      const pr = args.PR || 12;
      el(svg, 'circle', { cx: X(pr), cy: Y(cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000), r: 4, style: 'fill:#16171a' });
      tx(svg, X(pr) + 7, Y(cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000) + 3,
        Math.round(cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000) + ' kJ/kg',
        { style: 'fill:#16171a;font-size:7px' });
    } else {
      const Y = e => 122 - (e / 70) * 92;
      el(svg, 'line', { x1: 36, y1: 124, x2: 306, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
      el(svg, 'line', { x1: 36, y1: 22, x2: 36, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
      const real = [], ideal = [];
      for (let pr = 2; pr <= 40; pr += 1) {
        real.push(`${X(pr).toFixed(1)},${Y((1 - Math.pow(pr, -k)) * 100 - 6).toFixed(1)}`);
        ideal.push(`${X(pr).toFixed(1)},${Y((1 - Math.pow(pr, -k)) * 100).toFixed(1)}`);
      }
      el(svg, 'polyline', { points: ideal.join(' '), style: 'stroke:#b9b1a0;stroke-width:1.6;fill:none;stroke-dasharray:4 3' });
      el(svg, 'polyline', { points: real.join(' '), style: 'stroke:#1f5f6b;stroke-width:1.9;fill:none' });
      tx(svg, 46, 44, 'ideal 1 − PR^-0.286', { style: 'fill:#8a8474;font-size:6.5px' });
      tx(svg, 46, 54, 'real (ηc = ηt = 0.9)', { style: 'fill:#1f5f6b;font-size:6.5px' });
      tx(svg, 168, 16, 'efficiency rises with PR', { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:7.5px;font-weight:600' });
      tx(svg, 168, 140, 'pressure ratio →', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    }
  }

  // --- lesson 01 Q2: constant pressure vs constant volume ---
  function heatPath(args, svg) {
    const cv = args.cv === true;
    el(svg, 'line', { x1: 34, y1: 124, x2: 306, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
    el(svg, 'line', { x1: 34, y1: 22, x2: 34, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
    tx(svg, 14, 74, 'p', { style: 'fill:#7c7d83;font-size:8px' });

    if (cv) {
      // Otto: heat added at constant volume = vertical line, pressure climbs
      const barX = 110;
      el(svg, 'line', { x1: barX, y1: 111, x2: barX, y2: 44, style: 'stroke:#a63d1f;stroke-width:2.4' });
      arrow(svg, barX, 100, barX, 58, '#a63d1f', 2.4);
      tx(svg, barX + 8, 68, 'pressure climbs', { style: 'fill:#a63d1f;font-size:7px' });
      tx(svg, barX + 8, 80, 'volume fixed', { style: 'fill:#7c7d83;font-size:7px' });
      tx(svg, 168, 24, 'constant volume = piston engine', { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px;font-weight:600' });
      tx(svg, 168, 136, 'Otto cycle — not a gas turbine', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    } else {
      // Brayton: heat at constant pressure = horizontal line, gas expands
      const barY = 62;
      el(svg, 'line', { x1: 62, y1: barY, x2: 262, y2: barY, style: 'stroke:#1f5f6b;stroke-width:2.4' });
      arrow(svg, 150, barY, 212, barY, '#1f5f6b', 2.4);
      tx(svg, 162, barY + 13, 'pressure constant, gas expands', { 'text-anchor': 'middle', style: 'fill:#1f5f6b;font-size:7px' });
      tx(svg, 168, 24, 'constant pressure = gas turbine', { 'text-anchor': 'middle', style: 'fill:#1f5f6b;font-size:7.5px;font-weight:600' });
      tx(svg, 168, 136, 'Brayton cycle — an open duct, not a cylinder', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    }
  }

  // --- lesson 02 Q1: duct geometry, tiny version with numbers ---
  function ductNum(args, svg) {
    const v1 = args.v1 || 100, v2 = args.v2 || 150, narrow = args.narrow !== false;
    const x0 = 70, x1 = 250, mid = 76;
    const hL = 26, hR = narrow ? 16 : 38;
    el(svg, 'polygon', {
      points: `${x0},${mid - hL} ${x1},${mid - hR} ${x1},${mid + hR} ${x0},${mid + hL}`,
      style: 'fill:rgba(31,95,107,0.12);stroke:#1f5f6b;stroke-width:1.8'
    });
    tx(svg, 56, 60, v1 + ' m/s', { 'text-anchor': 'end', style: 'fill:#16171a;font-size:7.5px' });
    tx(svg, 262, 60, v2 + ' m/s', { 'text-anchor': 'start', style: 'fill:#16171a;font-size:7.5px' });
    tx(svg, 160, 20, 'M ≈ 0.3 → 0.44  (subsonic)', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:8px' });
    tx(svg, 160, 132, narrow ? 'converging: A falls, V rises' : 'diverging: would decelerate subsonic flow',
      { 'text-anchor': 'middle', style: `fill:${narrow ? '#3f6b3a' : '#a63d1f'};font-size:8px;font-weight:600` });
  }

  // --- lesson 02 Q3: density with altitude ---
  function lapseBars(args, svg) {
    const sx = !!args.sea;
    const bars = sx ? [[52, 108, 1.0, '#a63d1f'], [128, 108, 0.36, '#1f5f6b']]
                    : [[52, 108, 0.30, '#a63d1f'], [128, 108, 0.36, '#1f5f6b']];
    tx(svg, 160, 18, 'air density ρ', { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:8px;font-weight:600' });
    el(svg, 'line', { x1: 40, y1: 112, x2: 220, y2: 112, style: 'stroke:#7c7d83;stroke-width:.8' });
    bars.forEach(([x, base, h, col], i) => {
      const hh = h * 84;
      el(svg, 'rect', { x, y: base - hh, width: 44, height: hh, style: `fill:${col}22;stroke:${col};stroke-width:1.3` });
      tx(svg, x + 22, base + 11, i === 0 ? 'sea level' : '11 km', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:6.5px' });
      tx(svg, x + 22, base - hh - 4, h.toFixed(2) + ' kg/m³', { 'text-anchor': 'middle', style: `fill:${col};font-size:7px` });
    });
    tx(svg, 252, 52, sx ? 'same swept volume' : 'same swept volume,', { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:6.5px' });
    tx(svg, 252, 63, sx ? '→ same mass flow' : '→ 1/3 the mass flow', { 'text-anchor': 'middle', style: `fill:${sx ? '#3f6b3a' : '#a63d1f'};font-size:6.5px` });
    tx(svg, 252, 84, sx ? '' : 'at the same rpm', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:6.5px' });
    tx(svg, 160, 136, sx ? 'thrust unchanged' : 'ṁ = ρAV: mass flow collapses',
      { 'text-anchor': 'middle', style: `fill:${sx ? '#3f6b3a' : '#a63d1f'};font-size:8px;font-weight:600` });
  }

  const add = { compWork, heatPath, ductNum, lapseBars };
  window.QUIZ_FIGURES = Object.assign(window.QUIZ_FIGURES || {}, add);
})();
