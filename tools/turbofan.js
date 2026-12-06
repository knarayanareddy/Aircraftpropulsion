/* Two-stream, momentum-only turbofan model for Lesson 07.
   Perfectly expanded separate nozzles; no fan/compressor work balance, maps,
   installation, noise, weight, or pressure-thrust model. */
(function () {
  const defaults = { coreAir: 1, BPR: 5, V0: 250, Vcore: 500, Vbypass: 300, f: .02 };
  function solve(input = {}) {
    const x = { ...defaults, ...input };
    const out = { ...x, valid: false, warning: '' };
    if (!(Number.isFinite(x.coreAir) && x.coreAir > 0) || !(Number.isFinite(x.BPR) && x.BPR >= 0)
      || !(Number.isFinite(x.V0) && x.V0 >= 0) || !(Number.isFinite(x.f) && x.f >= 0)
      || !(Number.isFinite(x.Vcore) && x.Vcore > x.V0)
      || (x.BPR > 0 && !(Number.isFinite(x.Vbypass) && x.Vbypass > x.V0))) {
      out.warning = 'Use positive core flow, non-negative bypass ratio and fuel ratio, and each active stream must leave faster than the aircraft approaches it.';
      return out;
    }
    const mCoreExit = x.coreAir * (1 + x.f), mBypass = x.coreAir * x.BPR;
    const Fcore = mCoreExit * x.Vcore - x.coreAir * x.V0;
    const Fbypass = x.BPR > 0 ? mBypass * (x.Vbypass - x.V0) : 0;
    const thrust = Fcore + Fbypass;
    const totalAir = x.coreAir * (1 + x.BPR);
    const usefulPower = thrust * x.V0;
    const jetPower = .5 * (mCoreExit * (x.Vcore * x.Vcore - x.V0 * x.V0)
      + (x.BPR > 0 ? mBypass * (x.Vbypass * x.Vbypass - x.V0 * x.V0) : 0));
    Object.assign(out, { valid: Number.isFinite(thrust) && jetPower >= 0, mCoreExit, mBypass,
      totalAir, Fcore, Fbypass, thrust, specificThrust: thrust / totalAir,
      usefulPower, jetPower, etaP: jetPower > 0 ? usefulPower / jetPower : null,
      bypassFraction: x.BPR / (1 + x.BPR) });
    if (!out.valid) out.warning = 'This state has no positive exhaust kinetic-energy increment in the simplified model.';
    return out;
  }
  const fmt = (n, digits = 1) => Number.isFinite(n) ? Number(n).toFixed(digits) : '—';
  function update() {
    const ids = ['tfBPR', 'tfV0', 'tfVc', 'tfVb'];
    const nodes = ids.map(id => document.getElementById(id));
    if (nodes.some(n => !n)) return;
    const [b, v0, vc, vb] = nodes.map(n => Number(n.value));
    const s = solve({ BPR: b, V0: v0, Vcore: vc, Vbypass: vb });
    const put = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
    put('tfBPRout', fmt(b, 0)); put('tfV0out', fmt(v0, 0) + ' m/s');
    put('tfVcout', fmt(vc, 0) + ' m/s'); put('tfVbout', fmt(vb, 0) + ' m/s');
    put('tfCoreThrust', s.valid ? fmt(s.Fcore) + ' N per kg/s core-air' : '—');
    put('tfBypassThrust', s.valid ? fmt(s.Fbypass) + ' N per kg/s core-air' : '—');
    put('tfSpecific', s.valid ? fmt(s.specificThrust) + ' N/(kg/s total air)' : '—');
    put('tfEta', s.valid && s.etaP != null ? fmt(100 * s.etaP, 1) + '%' : '—');
    put('tfBypassShare', s.valid ? fmt(100 * s.bypassFraction, 1) + '%' : '—');
    const warn = document.getElementById('tfWarning');
    if (warn) { warn.hidden = s.valid; warn.textContent = s.warning; }
    const coreBar = document.getElementById('tfCoreBar'), bypassBar = document.getElementById('tfBypassBar');
    if (s.valid) {
      const scale = Math.max(1, s.Fcore + s.Fbypass);
      if (coreBar) coreBar.style.width = Math.max(0, 100 * s.Fcore / scale) + '%';
      if (bypassBar) bypassBar.style.width = Math.max(0, 100 * s.Fbypass / scale) + '%';
    } else if (coreBar && bypassBar) { coreBar.style.width = '0%'; bypassBar.style.width = '0%'; }
    return s;
  }
  function init() { ['tfBPR', 'tfV0', 'tfVc', 'tfVb'].forEach(id => document.getElementById(id)?.addEventListener('input', update)); update(); }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  if (typeof window !== 'undefined') window.PropTurbofan = { solve, update, defaults };
})();
