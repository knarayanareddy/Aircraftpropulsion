/* Interactive SVG simulations for Lessons 05–09, using the published lesson models. */
(function () {
  'use strict';
  const L = window.PropLab;
  if (!L) return;
  const $ = id => document.getElementById(id);
  const { chart, lin, f, table } = L;
  const OUT = '#a63d1f', COOL = '#1f5f6b', INK = '#16171a';
  const put = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const warn = (id, text) => { const el = $(id); if (!el) return; el.textContent = text || ''; el.hidden = !text; };
  const bind = (ids, fn) => ids.forEach(id => $(id)?.addEventListener('input', fn));
  const fmt = (value, digits = 1) => Number.isFinite(value) ? f(value, digits) : '—';
  const setChart = (id, options) => chart($(id), options);

  function updateTurbojet() {
    const PRc = +$('tj-PR').value, T04 = +$('tj-T4').value;
    put('o-tj-PR', f(PRc, 1)); put('o-tj-T4', f(T04, 0) + ' K');
    const state = window.PropTurbojet.solve({ PRc, T04, mAir: 25 });
    warn('w-tj', state.valid ? '' : state.warning);
    put('r-tj-T3', state.valid ? fmt(state.T03) + ' K' : '—');
    put('r-tj-f', state.valid ? fmt(state.f, 4) : '—');
    put('r-tj-T5', state.valid ? fmt(state.T05) + ' K' : '—');
    put('r-tj-V8', state.valid ? fmt(state.V8) + ' m/s' : '—');
    put('r-tj-F', state.valid ? fmt(state.specificThrust) + ' N/(kg/s)' : '—');
    const points = lin(3, 16, 53).map(PR => {
      const q = window.PropTurbojet.solve({ PRc: PR, T04, mAir: 25 });
      return [PR, q.valid ? q.specificThrust : null];
    });
    const peak = Math.max(1, ...points.map(p => Number.isFinite(p[1]) ? p[1] : 0));
    setChart('c-tj', {
      title: 'Turbojet specific thrust versus compressor pressure ratio',
      desc: 'The plotted static turbojet model changes with compressor pressure ratio. ' + (state.valid ? 'Current specific thrust is ' + fmt(state.specificThrust) + ' newtons per kilogram per second.' : state.warning),
      xmin: 3, xmax: 16, ymin: 0, ymax: Math.ceil(peak / 100) * 100,
      xticks: [3, 5, 7, 9, 11, 13, 15], yticks: lin(0, Math.ceil(peak / 100) * 100, 4),
      xlabel: 'compressor pressure ratio PRc', ylabel: 'specific thrust N/(kg/s)',
      series: [{ pts: points, color: COOL, label: 'turbojet model', lf: .7 }],
      marks: state.valid ? [{ x: PRc, y: state.specificThrust, label: fmt(state.specificThrust) }] : []
    });
    table('d-tj', ['PRc', 'T₃ (K)', 'T₅ (K)', 'V₈ (m/s)', 'specific thrust'],
      [4, 6, 8, 10, 12, 14, 16].map(PR => {
        const q = window.PropTurbojet.solve({ PRc: PR, T04, mAir: 25 });
        return [PR, q.valid ? fmt(q.T03) : 'n/a', q.valid ? fmt(q.T05) : 'n/a', q.valid ? fmt(q.V8) : 'n/a', q.valid ? fmt(q.specificThrust) : 'n/a'];
      }));
  }

  function updateCore() {
    const PRc = +$('cm-PR').value, T04 = +$('cm-T4').value, etaC = +$('cm-etaC').value;
    put('o-cm-PR', f(PRc, 1)); put('o-cm-T4', f(T04, 0) + ' K'); put('o-cm-etaC', f(etaC, 2));
    const state = window.PropCore.solve({ PRc, T04, etaC });
    warn('w-cm', state.valid ? '' : state.warning);
    put('r-cm-T3', state.valid ? fmt(state.T03) + ' K' : '—');
    put('r-cm-wc', state.valid ? fmt(state.wc / 1000) + ' kJ/kg' : '—');
    put('r-cm-wt', state.valid ? fmt(state.wt / 1000) + ' kJ/kg' : '—');
    put('r-cm-balance', state.valid ? fmt((state.wt - state.wc) / 1000, 3) + ' kJ/kg' : '—');
    put('r-cm-T5', state.valid ? fmt(state.T05) + ' K' : '—');
    const temps = state.valid ? [[2, state.T02], [3, state.T03], [4, T04], [5, state.T05]] : [];
    const labels = { 2: '2 inlet', 3: '3 comp.', 4: '4 burner', 5: '5 turbine' };
    setChart('c-cm', {
      title: 'Core total temperature by engine station',
      desc: state.valid ? 'Station temperatures rise through compression and heat addition, then fall across the turbine. Compressor work is ' + fmt(state.wc / 1000) + ' kilojoules per kilogram; turbine work is ' + fmt(state.wt / 1000) + '.' : state.warning,
      xmin: 1.5, xmax: 5.5, ymin: 200, ymax: 1900, xticks: [2, 3, 4, 5], xfmt: x => labels[x] || String(x),
      yticks: [300, 600, 900, 1200, 1500, 1800], xlabel: 'engine station', ylabel: 'total temperature K',
      series: [{ pts: temps, color: COOL, label: 'Tt', lf: .65 }],
      marks: temps.map(p => ({ x: p[0], y: p[1], label: fmt(p[1], 0) + ' K' }))
    });
    table('d-cm', ['Station', 'Location', 'Total temperature (K)', 'Total pressure (kPa)'], state.valid ? [
      ['2', 'inlet', fmt(state.T02), fmt(state.p02 / 1000)],
      ['3', 'compressor delivery', fmt(state.T03), fmt(state.p03 / 1000)],
      ['4', 'burner exit', fmt(T04), fmt(state.p04 / 1000)],
      ['5', 'turbine exit', fmt(state.T05), fmt(state.p05 / 1000)]
    ] : [['—', 'invalid state', 'n/a', 'n/a']]);
  }

  function updateTurbofan() {
    const BPR = +$('tf-BPR').value, V0 = +$('tf-V0').value, Vcore = +$('tf-Vc').value, Vbypass = +$('tf-Vb').value;
    put('o-tf-BPR', f(BPR, 1)); put('o-tf-V0', f(V0, 0) + ' m/s');
    put('o-tf-Vc', f(Vcore, 0) + ' m/s'); put('o-tf-Vb', f(Vbypass, 0) + ' m/s');
    const args = { BPR, V0, Vcore, Vbypass };
    const state = window.PropTurbofan.solve(args);
    warn('w-tf', state.valid ? '' : state.warning);
    put('r-tf-core', state.valid ? fmt(state.Fcore) + ' N' : '—');
    put('r-tf-bypass', state.valid ? fmt(state.Fbypass) + ' N' : '—');
    put('r-tf-total', state.valid ? fmt(state.specificThrust) + ' N/(kg/s)' : '—');
    put('r-tf-eta', state.valid && state.etaP != null ? fmt(state.etaP * 100) + ' %' : '—');
    put('r-tf-fraction', state.valid ? fmt(state.bypassFraction * 100) + ' %' : '—');
    const sweep = lin(0, 12, 48).map(b => [b, window.PropTurbofan.solve({ ...args, BPR: b })]);
    const core = sweep.map(([b, q]) => [b, q.valid ? q.Fcore : null]);
    const bypass = sweep.map(([b, q]) => [b, q.valid ? q.Fbypass : null]);
    const maxForce = Math.ceil(Math.max(200, ...sweep.map(([, q]) => q.valid ? q.thrust : 0)) / 200) * 200;
    setChart('c-tf1', {
      title: 'Turbofan core and bypass thrust split versus bypass ratio',
      desc: 'Separate core and bypass momentum thrust per unit core airflow. ' + (state.valid ? 'Current core contribution ' + fmt(state.Fcore) + ' newtons and bypass contribution ' + fmt(state.Fbypass) + ' newtons.' : state.warning),
      xmin: 0, xmax: 12, ymin: 0, ymax: maxForce, xticks: [0, 2, 4, 6, 8, 10, 12], yticks: lin(0, maxForce, 4),
      xlabel: 'bypass ratio BPR', ylabel: 'thrust per kg/s core airflow N',
      series: [{ pts: core, color: COOL, label: 'core', lf: .7 }, { pts: bypass, color: OUT, label: 'bypass', lf: .75 }],
      marks: state.valid ? [{ x: BPR, y: state.Fcore, label: 'core ' + fmt(state.Fcore) }, { x: BPR, y: state.Fbypass, color: OUT, sq: true, label: 'bypass ' + fmt(state.Fbypass) }] : []
    });
    const efficiency = sweep.map(([b, q]) => [b, q.valid ? q.etaP : null]);
    setChart('c-tf2', {
      title: 'Idealized turbofan propulsive efficiency versus bypass ratio',
      desc: 'Momentum-only propulsive efficiency trend for the selected fixed flight and stream speeds. ' + (state.valid && state.etaP != null ? 'Current idealized efficiency ' + fmt(state.etaP * 100) + ' percent.' : state.warning),
      xmin: 0, xmax: 12, ymin: 0, ymax: 1, xticks: [0, 2, 4, 6, 8, 10, 12], yticks: [0, .25, .5, .75, 1],
      yfmt: x => Math.round(x * 100) + '%', xlabel: 'bypass ratio BPR', ylabel: 'idealized propulsive efficiency',
      series: [{ pts: efficiency, color: OUT, label: 'ηp', lf: .8 }],
      marks: state.valid && state.etaP != null ? [{ x: BPR, y: state.etaP, label: fmt(state.etaP * 100) + '%' }] : []
    });
    table('d-tf', ['BPR', 'core thrust', 'bypass thrust', 'specific thrust', 'ηp'], [0, 1, 2, 4, 6, 8, 10, 12].map(b => {
      const q = window.PropTurbofan.solve({ ...args, BPR: b });
      return q.valid ? [b, fmt(q.Fcore), fmt(q.Fbypass), fmt(q.specificThrust), fmt(q.etaP * 100) + ' %'] : [b, 'n/a', 'n/a', 'n/a', 'n/a'];
    }));
  }

  function updateShaft() {
    const PshaftKW = +$('sh-power').value, gearRatio = +$('sh-ratio').value, V0 = +$('sh-V0').value;
    put('o-sh-power', f(PshaftKW, 0) + ' kW'); put('o-sh-ratio', f(gearRatio, 1) + ':1'); put('o-sh-V0', f(V0, 0) + ' m/s');
    const args = { PshaftKW, gearRatio, V0 };
    const state = window.PropTurboprop.solve(args);
    warn('w-sh', state.valid ? '' : state.warning);
    put('r-sh-Qe', state.valid ? fmt(state.engineTorqueNm) + ' N·m' : '—');
    put('r-sh-Pg', state.valid ? fmt(state.gearboxPowerKW) + ' kW' : '—');
    put('r-sh-rpm', state.valid ? fmt(state.outputRPM, 0) + ' rpm' : '—');
    put('r-sh-Qp', state.valid ? fmt(state.propTorqueNm) + ' N·m' : '—');
    put('r-sh-F', state.valid ? fmt(state.propThrustN) + ' N' : '—');
    const ratios = lin(5, 25, 41).map(r => ({ r, q: window.PropTurboprop.solve({ ...args, gearRatio: r }) })).filter(p => p.q.valid).sort((a, b) => a.q.outputRPM - b.q.outputRPM);
    const torques = ratios.map(p => [p.q.outputRPM, p.q.propTorqueNm]);
    const maxRPM = Math.ceil(Math.max(...torques.map(p => p[0])) / 500) * 500;
    const maxTorque = Math.ceil(Math.max(...torques.map(p => p[1])) / 5000) * 5000;
    setChart('c-sh', {
      title: 'Propeller shaft torque versus output speed at constant power',
      desc: 'As reduction ratio lowers output speed, torque rises to carry nearly constant gearbox-delivered power. Current point: ' + (state.valid ? fmt(state.outputRPM, 0) + ' rpm and ' + fmt(state.propTorqueNm) + ' newton metres.' : state.warning),
      xmin: 0, xmax: maxRPM, ymin: 0, ymax: maxTorque, xticks: lin(0, maxRPM, 4), yticks: lin(0, maxTorque, 4),
      xlabel: 'propeller output speed rpm', ylabel: 'propeller torque N·m',
      series: [{ pts: torques, color: COOL, label: 'Q = P/ω', lf: .55 }],
      marks: state.valid ? [{ x: state.outputRPM, y: state.propTorqueNm, label: fmt(state.propTorqueNm) + ' N·m' }] : []
    });
    table('d-sh', ['Reduction ratio', 'output rpm', 'gearbox power (kW)', 'prop torque (N·m)', 'prop thrust (N)'], [5, 8, 10, 12, 15, 18, 20, 25].map(r => {
      const q = window.PropTurboprop.solve({ ...args, gearRatio: r });
      return [fmt(r, 1) + ':1', fmt(q.outputRPM, 0), fmt(q.gearboxPowerKW), fmt(q.propTorqueNm), fmt(q.propThrustN)];
    }));
  }

  function updateRamjet() {
    const mach = +$('rj-M').value, recovery = +$('rj-rec').value, Tt3 = +$('rj-T3').value;
    put('o-rj-M', f(mach, 1)); put('o-rj-rec', f(recovery, 2)); put('o-rj-T3', f(Tt3, 0) + ' K');
    const state = window.PropRamjet.solve({ mach, recovery, Tt3 });
    warn('w-rj', state.warning);
    put('r-rj-V0', fmt(state.V0) + ' m/s'); put('r-rj-T2', fmt(state.Tt2) + ' K');
    put('r-rj-Pt3', fmt(state.Pt3 / 1000) + ' kPa'); put('r-rj-V4', state.V4 == null ? '—' : fmt(state.V4) + ' m/s');
    put('r-rj-F', state.specificThrust == null ? '—' : fmt(state.specificThrust) + ' N/(kg/s)');
    const points = lin(.5, 5, 90).map(M => {
      const q = window.PropRamjet.solve({ mach: M, recovery, Tt3 });
      return [M, q.specificThrust == null ? null : q.specificThrust];
    });
    const vals = points.map(p => p[1]).filter(Number.isFinite);
    const lo = Math.floor(Math.min(-100, ...vals) / 100) * 100, hi = Math.ceil(Math.max(500, ...vals) / 100) * 100;
    setChart('c-rj', {
      title: 'Ramjet specific thrust versus flight Mach',
      desc: 'The idealized ramjet curve includes ram compression, fixed diffuser recovery, burner pressure loss and an adapted nozzle. Invalid heat-addition states are left blank. ' + (state.specificThrust == null ? state.warning : 'Current specific thrust is ' + fmt(state.specificThrust) + ' newtons per kilogram per second.'),
      xmin: .5, xmax: 5, ymin: lo, ymax: hi, xticks: [.5, 1, 2, 3, 4, 5], xfmt: x => Number.isInteger(x) ? String(x) : x.toFixed(1),
      yticks: lin(lo, hi, 5), xlabel: 'flight Mach M₀', ylabel: 'specific thrust N/(kg/s)',
      series: [{ pts: points, color: COOL, label: 'ramjet model', lf: .75 }],
      marks: state.specificThrust == null ? [] : [{ x: mach, y: state.specificThrust, label: fmt(state.specificThrust) }]
    });
    table('d-rj', ['Mach', 'V₀ (m/s)', 'Tₜ₂ (K)', 'pₜ₃ (kPa)', 'V₄ (m/s)', 'specific thrust'], [1, 1.5, 2, 2.5, 3, 4, 5].map(M => {
      const q = window.PropRamjet.solve({ mach: M, recovery, Tt3 });
      return [M, fmt(q.V0), fmt(q.Tt2), fmt(q.Pt3 / 1000), q.V4 == null ? 'n/a' : fmt(q.V4), q.specificThrust == null ? 'n/a' : fmt(q.specificThrust)];
    }));
  }

  function updateIntakes() {
    const M1 = +$('is-M').value, theta = +$('is-turn').value;
    put('o-is-M', f(M1, 2)); put('o-is-turn', f(theta, 1) + '°');
    const state = window.PropShocks.obliqueShock(M1, theta, 1.4, 'weak');
    const normal = window.PropShocks.normalShock(M1, 1.4);
    warn('w-is', state.valid ? '' : state.warning);
    put('r-is-beta', state.valid ? fmt(state.betaDeg, 2) + '°' : '—');
    put('r-is-M2', state.valid ? fmt(state.M2, 3) : '—');
    put('r-is-p', state.valid ? fmt(state.p2p1, 3) : '—');
    put('r-is-pt', state.valid ? fmt(state.pt2pt1 * 100, 2) + '%' : '—');
    put('r-is-ptn', fmt(normal.pt2pt1 * 100, 2) + '%');
    const maxTurn = Math.max(1, window.PropShocks.maxDeflection(M1).thetaDeg);
    const angles = lin(0, maxTurn, 60);
    const oblique = angles.map(t => { const q = window.PropShocks.obliqueShock(M1, t, 1.4); return [t, q.valid ? q.pt2pt1 : null]; });
    const downstream = angles.map(t => { const q = window.PropShocks.obliqueShock(M1, t, 1.4); return [t, q.valid ? q.M2 : null]; });
    const common = { xmin: 0, xmax: maxTurn, xticks: lin(0, maxTurn, 4), xfmt: x => f(x, 1), xlabel: 'ramp turn angle θ (degrees)' };
    const yMin = Math.max(0, Math.floor((normal.pt2pt1 - .05) * 10) / 10);
    chart($('c-is1'), { ...common,
      title: 'Oblique-shock total-pressure recovery versus ramp turn',
      desc: 'At upstream Mach ' + f(M1, 2) + ', weak-oblique-shock recovery declines with turn. The normal-shock benchmark recovery is ' + f(normal.pt2pt1 * 100, 1) + ' percent.',
      ymin: yMin, ymax: 1, yticks: lin(yMin, 1, 5), yfmt: x => Math.round(x * 100) + '%', ylabel: 'p₀₂ / p₀₁',
      series: [{ pts: oblique, color: COOL, label: 'weak oblique', lf: .45 }, { pts: angles.map(t => [t, normal.pt2pt1]), color: OUT, dash: '7 4', label: 'normal shock', lf: .7, ldy: 16 }],
      marks: state.valid ? [{ x: theta, y: state.pt2pt1, label: f(state.pt2pt1 * 100, 1) + '%' }] : []
    });
    chart($('c-is2'), { ...common,
      title: 'Downstream Mach versus intake ramp turn',
      desc: 'Downstream Mach along the weak attached branch for upstream Mach ' + f(M1, 2) + '. The attached solution ends at the maximum turn of ' + f(maxTurn, 2) + ' degrees.',
      ymin: 0, ymax: Math.ceil(M1 * 2) / 2, yticks: lin(0, Math.ceil(M1 * 2) / 2, 4), ylabel: 'downstream Mach M₂',
      series: [{ pts: downstream, color: OUT, label: 'M₂', lf: .6 }],
      marks: state.valid ? [{ x: theta, y: state.M2, label: f(state.M2, 2) }] : []
    });
    table('d-is', ['Turn θ', 'Shock β', 'M₂', 'p₂/p₁', 'p₀₂/p₀₁'], [0, .2, .4, .6, .8, 1].map(fraction => {
      const turn = maxTurn * fraction, q = window.PropShocks.obliqueShock(M1, turn, 1.4);
      return [f(turn, 1) + '°', q.valid ? f(q.betaDeg, 2) + '°' : 'n/a', q.valid ? f(q.M2, 3) : 'n/a', q.valid ? f(q.p2p1, 3) : 'n/a', q.valid ? f(q.pt2pt1 * 100, 2) + '%' : 'n/a'];
    }));
  }

  function init() {
    bind(['tj-PR', 'tj-T4'], updateTurbojet);
    bind(['cm-PR', 'cm-T4', 'cm-etaC'], updateCore);
    bind(['tf-BPR', 'tf-V0', 'tf-Vc', 'tf-Vb'], updateTurbofan);
    bind(['sh-power', 'sh-ratio', 'sh-V0'], updateShaft);
    bind(['rj-M', 'rj-rec', 'rj-T3'], updateRamjet);
    bind(['is-M', 'is-turn'], updateIntakes);
    updateTurbojet(); updateCore(); updateTurbofan(); updateShaft(); updateRamjet(); updateIntakes();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
