/* Responsive, model-driven Lesson 07 sweep plots: stream thrust and idealized eta_p vs BPR. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const set = (id, value) => { const n = $(id); if (n) n.textContent = value; };
  const attr = (id, key, value) => { const n = $(id); if (n) n.setAttribute(key, value); };
  const fmt = (n, d = 0) => Number.isFinite(n) ? Number(n).toFixed(d) : '—';
  const x0 = 54, x1 = 614, yTop = 22, yBottom = 184;
  function pathFor(points, key, yMax) {
    return points.map((p, i) => `${i ? 'L' : 'M'}${(x0 + (x1 - x0) * p.BPR / 12).toFixed(1)},${(yBottom - (yBottom - yTop) * p[key] / yMax).toFixed(1)}`).join(' ');
  }
  function update() {
    const model = window.PropTurbofan;
    const bpr = $('tfBPR'), v0 = $('tfV0'), vc = $('tfVc'), vb = $('tfVb');
    if (!model || !bpr || !v0 || !vc || !vb || !$('tfSweepTotal')) return;
    const flight = Number(v0.value), core = Number(vc.value), bypass = Number(vb.value);
    const rows = [];
    for (let i = 0; i <= 24; i++) {
      const BPR = i / 2;
      const state = model.solve({ BPR, V0: flight, Vcore: core, Vbypass: bypass });
      if (!state.valid) {
        ['tfSweepCore', 'tfSweepBypass', 'tfSweepTotal', 'tfEtaSweep'].forEach(id => attr(id, 'd', ''));
        ['tfSweepCoreDot', 'tfSweepBypassDot', 'tfSweepTotalDot', 'tfEtaDot'].forEach(id => attr(id, 'visibility', 'hidden'));
        set('tfSweepSummary', `Sweep unavailable for the current speeds. Set each active stream exit speed above flight speed (V₀ = ${fmt(flight)} m/s).`);
        const notice = $('tfSweepNotice'); if (notice) notice.hidden = false;
        const body = $('tfSweepRows'); if (body) body.replaceChildren();
        return;
      }
      rows.push({ BPR, Fcore: state.Fcore, Fbypass: state.Fbypass, thrust: state.thrust, etaP: state.etaP });
    }
    const current = model.solve({ BPR: Number(bpr.value), V0: flight, Vcore: core, Vbypass: bypass });
    if (!current.valid) return;
    const thrustMax = Math.max(...rows.map(p => p.thrust));
    const step = Math.max(10, Math.ceil((thrustMax * 1.08 / 4) / 10) * 10);
    const yMax = step * 4;
    const scaleY = value => yBottom - (yBottom - yTop) * value / yMax;
    ['Core', 'Bypass', 'Total'].forEach((name, i) => {
      const val = step * (i + 1);
      const y = scaleY(val);
      attr(`tfSweepGrid${i + 1}`, 'y1', y); attr(`tfSweepGrid${i + 1}`, 'y2', y);
      attr(`tfSweepTick${i + 1}`, 'y', y + 3); set(`tfSweepTick${i + 1}`, fmt(val));
    });
    attr('tfSweepCore', 'd', pathFor(rows, 'Fcore', yMax));
    attr('tfSweepBypass', 'd', pathFor(rows, 'Fbypass', yMax));
    attr('tfSweepTotal', 'd', pathFor(rows, 'thrust', yMax));
    attr('tfEtaSweep', 'd', pathFor(rows, 'etaP', 1));
    const point = (id, value, max) => {
      attr(id, 'cx', x0 + (x1 - x0) * current.BPR / 12);
      attr(id, 'cy', yBottom - (yBottom - yTop) * value / max);
      attr(id, 'visibility', 'visible');
    };
    point('tfSweepCoreDot', current.Fcore, yMax);
    point('tfSweepBypassDot', current.Fbypass, yMax);
    point('tfSweepTotalDot', current.thrust, yMax);
    attr('tfEtaDot', 'cx', x0 + (x1 - x0) * current.BPR / 12);
    attr('tfEtaDot', 'cy', yBottom - (yBottom - yTop) * current.etaP);
    attr('tfEtaDot', 'visibility', 'visible');
    const notice = $('tfSweepNotice'); if (notice) notice.hidden = true;
    set('tfSweepSummary', `At bypass ratio ${fmt(current.BPR, 0)}, core thrust is ${fmt(current.Fcore)} N, bypass thrust is ${fmt(current.Fbypass)} N, total is ${fmt(current.thrust)} N, and idealized ηₚ is ${fmt(100 * current.etaP, 1)}%.`);
    const body = $('tfSweepRows');
    if (body) {
      body.replaceChildren();
      [0, 2, 5, 8, 12].forEach(BPR => {
        const p = rows.find(r => r.BPR === BPR);
        const tr = document.createElement('tr');
        [fmt(BPR, 0), fmt(p.Fcore), fmt(p.Fbypass), fmt(p.thrust), fmt(100 * p.etaP, 1) + '%'].forEach(value => {
          const td = document.createElement('td'); td.textContent = value; tr.appendChild(td);
        });
        body.appendChild(tr);
      });
    }
  }
  function init() {
    ['tfBPR', 'tfV0', 'tfVc', 'tfVb'].forEach(id => $(id)?.addEventListener('input', update));
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.PropTurbofanViz = { update };
})();
