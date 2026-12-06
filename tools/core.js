/* Single-spool core matching model for Lesson 06.
   Constant properties, static inlet, fixed losses and no bleed/accessory load:
   a transparent teaching model, not an engine map or operability solver. */
(function () {
  const C = { gamma: 1.4, cp: 1004, T02: 288.15, p02: 101325,
    sigmaB: .95, etaB: .99, etaT: .90, LHV: 43e6 };
  const defaults = { PRc: 8, etaC: .86, T04: 1400 };
  function solve(input = {}) {
    const x = { ...defaults, ...input }, k = (C.gamma - 1) / C.gamma;
    const out = { ...x, ...C, valid: false, warning: '' };
    if (!(Number.isFinite(x.PRc) && x.PRc > 1) || !(x.etaC > 0 && x.etaC <= 1) || !(x.T04 > C.T02)) {
      out.warning = 'Choose a pressure ratio above one, an efficiency in (0, 1], and a turbine-entry temperature above inlet.';
      return out;
    }
    const T03 = C.T02 * (1 + (Math.pow(x.PRc, k) - 1) / x.etaC);
    if (x.T04 <= T03) {
      out.warning = 'The selected turbine-entry temperature is not above compressor delivery temperature; no positive burner heat input is available.';
      return out;
    }
    const p03 = C.p02 * x.PRc, p04 = p03 * C.sigmaB;
    const denominator = C.etaB * C.LHV - C.cp * x.T04;
    if (!(denominator > 0)) {
      out.warning = 'The simplified burner energy balance has no positive fuel-ratio solution at this temperature.';
      return out;
    }
    const f = C.cp * (x.T04 - T03) / denominator;
    const wc = C.cp * (T03 - C.T02);
    // Equal cp and eta_mechanical=1: turbine gas work exactly supplies compressor work.
    const T05 = x.T04 - (T03 - C.T02) / (1 + f);
    const T05s = x.T04 - (x.T04 - T05) / C.etaT;
    if (!(T05 > 0 && T05 < x.T04 && T05s > 0 && T05s < x.T04)) {
      out.warning = 'The selected state does not leave a physical turbine expansion in this model.';
      return out;
    }
    const p05 = p04 * Math.pow(T05s / x.T04, 1 / k);
    if (!(p05 > 0)) {
      out.warning = 'The calculated turbine-exit total pressure is not physical.';
      return out;
    }
    const ratio = p05 / C.p02;
    const critical = Math.pow((C.gamma + 1) / 2, C.gamma / (C.gamma - 1));
    Object.assign(out, { valid: true, T03, p03, p04, f, wc, wt: (1 + f) * C.cp * (x.T04 - T05), T05, T05s, p05, ratio, critical, choked: ratio >= critical });
    return out;
  }
  const fmt = (v, digits = 1) => Number.isFinite(v) ? Number(v).toFixed(digits) : '—';
  function update() {
    const pr = document.getElementById('corePR'), eta = document.getElementById('coreEtaC'), t4 = document.getElementById('coreT4');
    if (!pr || !eta || !t4) return;
    const s = solve({ PRc: Number(pr.value), etaC: Number(eta.value), T04: Number(t4.value) });
    const put = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    put('corePRout', fmt(s.PRc, 1)); put('coreEtaCout', fmt(s.etaC, 2)); put('coreT4out', fmt(s.T04, 0) + ' K');
    put('coreT3', s.valid ? fmt(s.T03) + ' K' : '—'); put('coreWc', s.valid ? fmt(s.wc / 1000) + ' kJ/kg' : '—');
    put('coreF', s.valid ? fmt(s.f, 5) : '—'); put('coreT5', s.valid ? fmt(s.T05) + ' K' : '—');
    put('coreRatio', s.valid ? fmt(s.ratio, 2) + ' : 1' : '—'); put('coreChoke', s.valid ? (s.choked ? 'yes (ideal)' : 'no') : '—');
    const bar = document.getElementById('coreWorkBar');
    if (bar) bar.style.width = s.valid ? Math.max(8, Math.min(100, s.wc / 500000 * 100)) + '%' : '0%';
    const warning = document.getElementById('coreWarning');
    if (warning) {
      warning.hidden = !s.valid;
      warning.textContent = s.valid
        ? (s.choked ? `pₜ₅/p₀ = ${fmt(s.ratio, 2)} exceeds the ideal critical ratio ${fmt(s.critical, 3)}: a convergent throat chokes; complete expansion would require a suitable C–D nozzle.` : `pₜ₅/p₀ = ${fmt(s.ratio, 2)} is below the ideal critical ratio ${fmt(s.critical, 3)}; this model does not predict nozzle thrust.`)
        : s.warning;
    }
    return s;
  }
  function init() { ['corePR', 'coreEtaC', 'coreT4'].forEach(id => document.getElementById(id)?.addEventListener('input', update)); update(); }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  if (typeof window !== 'undefined') window.PropCore = { solve, update, constants: C };
})();
