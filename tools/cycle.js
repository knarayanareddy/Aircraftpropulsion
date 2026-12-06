/* ============================================================================
   cycle.js — interactive Brayton T–s diagram.
   Draws the cycle from the SAME relations as tools/make_figures.py so the
   interactive and the static figure can never disagree.
   ========================================================================== */
(function () {
  const G = 1.4, CP = 1005, R = 287, T1 = 288;

  const state = { PR: 12, T3: 1500, ec: 0.9, et: 0.9 };

  function solve(s) {
    const k = (G - 1) / G;
    const PR = s.PR, T3 = s.T3;
    const T2i = T1 * Math.pow(PR, k);
    const T2 = T1 + (T2i - T1) / s.ec;
    const T4i = T3 * Math.pow(1 / PR, k);
    const T4 = T3 - s.et * (T3 - T4i);

    const ent = (T, pr) => CP * Math.log(T / T1) - R * Math.log(pr);
    const s1 = 0;
    const s2 = ent(T2, PR);
    const s3 = s2 + CP * Math.log(T3 / T2);
    const s4 = s3 + (CP * Math.log(T4 / T3) - R * Math.log(1 / PR));
    const s2i = ent(T2i, PR);
    const s4i = s3 + (CP * Math.log(T4i / T3) - R * Math.log(1 / PR));

    const wc = CP * (T2 - T1);                 // compressor work  J/kg
    const wt = CP * (T3 - T4);                 // turbine work
    const qin = CP * (T3 - T2);                // heat in

    return {
      s: [s1, s2, s3, s4], si: [s1, s2i, s4i],
      T: [T1, T2, T3, T4], Ti: [T1, T2i, T4i],
      T2i, T4i, wc, wt, qin,
      wnet: wt - wc,
      etaTh: (wt - wc) / qin,
      backs: wc / wt
    };
  }

  function fmt(v, d) { return v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }); }

  function draw(canvas, st) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth || 560;
    const H = Math.round(W * 0.54);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim() || '#16171a';
    const ink2 = css.getPropertyValue('--ink-2').trim() || '#4a4b50';
    const ink3 = css.getPropertyValue('--ink-3').trim() || '#7c7d83';
    const rule = css.getPropertyValue('--rule').trim() || '#d6cfc0';
    const accent = css.getPropertyValue('--accent').trim() || '#a63d1f';
    const cool = css.getPropertyValue('--cool').trim() || '#1f5f6b';
    const paper2 = css.getPropertyValue('--paper-2').trim() || '#efeade';

    const pad = { l: 46, r: 14, t: 16, b: 30 };
    const xmax = 460, ymin = 250, ymax = 1650;
    const X = s => pad.l + (s / xmax) * (W - pad.l - pad.r);
    const Y = T => H - pad.b - ((T - ymin) / (ymax - ymin)) * (H - pad.t - pad.b);

    // grid + axes
    ctx.strokeStyle = rule; ctx.lineWidth = 0.7;
    [300, 600, 900, 1200, 1500].forEach(T => {
      ctx.beginPath(); ctx.moveTo(pad.l, Y(T)); ctx.lineTo(W - pad.r, Y(T)); ctx.stroke();
    });
    ctx.strokeStyle = ink3; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, H - pad.b); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();

    ctx.fillStyle = ink3;
    ctx.font = '8px ui-monospace, monospace';
    [300, 600, 900, 1200, 1500].forEach(T => {
      ctx.textAlign = 'right'; ctx.fillText(T + ' K', pad.l - 6, Y(T) + 3);
    });
    [0, 100, 200, 300, 400].forEach(s => {
      ctx.textAlign = 'center'; ctx.fillText(String(s), X(s), H - pad.b + 13);
    });
    ctx.textAlign = 'center'; ctx.fillText('entropy  s  (J kg⁻¹ K⁻¹)', (pad.l + W - pad.r) / 2, H - 4);

    const r = st;

    // ideal outline
    ctx.strokeStyle = ink3; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(X(r.si[0]), Y(r.Ti[0]));
    ctx.lineTo(X(r.si[1]), Y(r.Ti[1]));
    ctx.lineTo(X(r.si[1]), Y(r.T[2]));
    ctx.lineTo(X(r.si[2]), Y(r.Ti[2]));
    ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);

    // real cycle fill
    ctx.beginPath();
    ctx.moveTo(X(r.s[0]), Y(r.T[0]));
    ctx.lineTo(X(r.s[1]), Y(r.T[1]));
    ctx.lineTo(X(r.s[2]), Y(r.T[2]));
    ctx.lineTo(X(r.s[3]), Y(r.T[3]));
    ctx.closePath();
    ctx.fillStyle = 'rgba(31,95,107,0.13)'; ctx.fill();

    // segments
    const seg = (a, b, col, w) => {
      ctx.beginPath(); ctx.moveTo(X(r.s[a]), Y(r.T[a])); ctx.lineTo(X(r.s[b]), Y(r.T[b]));
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    };
    seg(0, 1, cool, 2.2);      // compression
    seg(1, 2, accent, 2.4);    // heat in
    seg(2, 3, cool, 2.2);      // expansion
    seg(3, 0, cool, 1.2); ctx.setLineDash([3, 2.5]); seg(3, 0, cool, 1.2); ctx.setLineDash([]);

    // nodes
    ctx.fillStyle = paper2; ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
    [[0, '1', -10, 12], [1, '2', -12, 4], [2, '3', 0, -10], [3, '4', 12, 3]].forEach(([i, lab, dx, dy]) => {
      ctx.beginPath(); ctx.arc(X(r.s[i]), Y(r.T[i]), 3.6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink; ctx.font = '600 10px ui-monospace, monospace';
      ctx.textAlign = dx < 0 ? 'right' : dx > 0 ? 'left' : 'center';
      ctx.fillText(lab, X(r.s[i]) + dx, Y(r.T[i]) + dy);
      ctx.fillStyle = paper2;
    });

    // segment notes
    ctx.fillStyle = accent; ctx.font = '600 8.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate((X(r.s[1]) + X(r.s[2])) / 2, (Y(r.T[1]) + Y(r.T[2])) / 2);
    ctx.rotate(-0.35);
    ctx.fillText('HEAT IN', 0, -6);
    ctx.restore();
  }

  function update() {
    const st = solve(state);
    draw(document.getElementById('tsCanvas'), st);

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('oPR', state.PR.toFixed(1));
    set('oT3', fmt(state.T3, 0) + ' K');
    set('oT2', fmt(st.T[1], 0) + ' K');
    set('oT4', fmt(st.T[3], 0) + ' K');
    set('oWc', fmt(st.wc / 1000, 2) + ' MJ/kg');
    set('oWt', fmt(st.wt / 1000, 2) + ' MJ/kg');
    set('oWn', fmt(st.wnet / 1000, 2) + ' MJ/kg');
    set('oEta', (st.etaTh * 100).toFixed(1) + ' %');
    set('oBw', (st.backs * 100).toFixed(0) + ' %');

    const warn = document.getElementById('backWarn');
    if (warn) {
      const bad = st.wnet <= 0;
      warn.style.display = bad ? 'block' : 'none';
      warn.textContent = bad
        ? '⚠ Net work is zero or negative — the turbine cannot drive the compressor at this pressure ratio and turbine entry temperature. This is the real starting limit of a gas turbine.'
        : '';
    }
    if (window.PropCite) window.PropCite.record('events', 'ts-lab');
  }

  function init() {
    const canvas = document.getElementById('tsCanvas');
    if (!canvas) return;
    ['PR', 'T3', 'ec', 'et'].forEach(k => {
      const el = document.getElementById('in' + k);
      if (!el) return;
      el.addEventListener('input', () => {
        state[k] = parseFloat(el.value);
        const lab = document.getElementById('lab' + k);
        if (lab) {
          lab.textContent = k === 'PR' ? state[k].toFixed(1)
            : k === 'T3' ? state[k].toFixed(0) + ' K'
              : state[k].toFixed(2);
        }
        update();
      });
    });
    window.addEventListener('resize', update);
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.PropCycle = { solve, state, update };
})();
