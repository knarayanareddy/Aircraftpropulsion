/* Transparent single-spool turbojet station model for Lesson 05.
   Static ambient, constant cp/gamma, fixed component efficiencies and pressure losses;
   a teaching calculation, not a mapped or transient engine simulation. */
(function () {
  const C = { gamma: 1.4, cp: 1004, R: 287, T02: 288.15, p02: 101325,
    etaC: .86, etaT: .90, etaN: .95, etaB: .99, sigmaB: .95, LHV: 43e6 };
  const defaults = { PRc: 8, T04: 1400, mAir: 25 };

  function solve(input = {}) {
    const x = { ...defaults, ...input };
    const k = (C.gamma - 1) / C.gamma;
    const out = { ...x, ...C, valid: false, warning: '' };
    if (!(x.PRc > 1) || !(x.T04 > C.T02) || !(C.etaC > 0 && C.etaC <= 1) || !(C.etaT > 0 && C.etaT <= 1) || !(C.etaN > 0 && C.etaN <= 1)) {
      out.warning = 'Choose a pressure ratio above one, a positive burner temperature rise, and efficiencies in (0, 1].';
      return out;
    }
    const T03 = C.T02 * (1 + (Math.pow(x.PRc, k) - 1) / C.etaC);
    const p03 = C.p02 * x.PRc;
    const p04 = p03 * C.sigmaB;
    const denom = C.etaB * C.LHV - C.cp * x.T04;
    if (x.T04 <= T03 || denom <= 0) {
      out.warning = 'No positive burner fuel ratio is available for this state; reduce compressor pressure ratio or raise turbine-entry temperature within the model limits.';
      return out;
    }
    const f = C.cp * (x.T04 - T03) / denom;
    const T05 = x.T04 - (T03 - C.T02) / (1 + f);
    if (!(T05 > 0 && T05 < x.T04)) {
      out.warning = 'The compressor/turbine shaft balance produced a non-physical turbine-exit state.';
      return out;
    }
    // Turbine efficiency gives the isentropic exit temperature at the same pressure ratio.
    const T05s = x.T04 - (x.T04 - T05) / C.etaT;
    if (!(T05s > 0 && T05s < x.T04)) {
      out.warning = 'The selected state leaves no physical turbine expansion in this model.';
      return out;
    }
    const p05 = p04 * Math.pow(T05s / x.T04, 1 / k);
    if (!(p05 > C.p02)) {
      out.warning = 'Turbine-exit total pressure is not above ambient; the assumed adapted-nozzle expansion is unavailable.';
      return out;
    }
    const T08s = T05 * Math.pow(C.p02 / p05, k);
    const V8 = Math.sqrt(Math.max(0, 2 * C.etaN * C.cp * (T05 - T08s)));
    const specificThrust = (1 + f) * V8; // V0=0, p8=p0: no ram or pressure term.
    Object.assign(out, { valid: true, T03, p03, p04, f, T05, T05s, p05, T08s, V8,
      specificThrust, thrust: x.mAir * specificThrust, fuelFlow: x.mAir * f,
      tsfcKgPerKNHour: f / specificThrust * 3.6e6 });
    return out;
  }

  const fmt = (v, n = 1) => Number.isFinite(v) ? v.toLocaleString(undefined, { minimumFractionDigits: n, maximumFractionDigits: n }) : '—';
  function update() {
    const pr = document.getElementById('tjPR');
    const t4 = document.getElementById('tjT4');
    const mass = document.getElementById('tjMass');
    if (!pr || !t4 || !mass) return;
    const s = solve({ PRc: Number(pr.value), T04: Number(t4.value), mAir: Number(mass.value) });
    const put = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    put('tjPRlabel', Number(pr.value).toFixed(1)); put('tjT4label', Number(t4.value) + ' K'); put('tjMasslabel', Number(mass.value).toFixed(0) + ' kg/s');
    put('tjT03', s.valid ? fmt(s.T03) + ' K' : '—'); put('tjP04', s.valid ? fmt(s.p04 / 1000) + ' kPa' : '—');
    put('tjFuel', s.valid ? s.f.toFixed(4) : '—'); put('tjT05', s.valid ? fmt(s.T05) + ' K' : '—');
    put('tjP05', s.valid ? fmt(s.p05 / 1000) + ' kPa' : '—'); put('tjV8', s.valid ? fmt(s.V8) + ' m/s' : '—');
    put('tjFspec', s.valid ? fmt(s.specificThrust) + ' N/(kg/s)' : '—'); put('tjThrust', s.valid ? fmt(s.thrust / 1000, 2) + ' kN' : '—');
    put('tjFuelFlow', s.valid ? fmt(s.fuelFlow, 3) + ' kg/s' : '—'); put('tjTSFC', s.valid ? fmt(s.tsfcKgPerKNHour, 1) + ' kg/(kN·h)' : '—');
    const warning = document.getElementById('tjWarning');
    if (warning) { warning.textContent = s.warning; warning.hidden = !s.warning; }
    if (window.PropCite) window.PropCite.record('events', 'turbojet-lab');
    return s;
  }
  function init() {
    ['tjPR', 'tjT4', 'tjMass'].forEach(id => document.getElementById(id)?.addEventListener('input', update));
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.PropTurbojet = { solve, update, constants: C };
})();
