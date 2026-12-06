/*
 * Lesson 08: shaft-power bookkeeping for turboprop / turboshaft applications.
 * This is a transparent calculator, not an engine cycle, propeller map,
 * helicopter transmission model, governor, or installation prediction.
 */
(function () {
  const defaults = {
    PshaftKW: 1200, engineRPM: 18000, gearRatio: 15,
    gearboxEta: 0.98, propEta: 0.82, V0: 130,
    residualJetN: 400, rotorRPM: 400
  };
  const solve = (input = {}) => {
    const x = { ...defaults, ...input };
    const out = { ...x, valid: false, warning: '' };
    if (!(Number.isFinite(x.PshaftKW) && x.PshaftKW > 0)
      || !(Number.isFinite(x.engineRPM) && x.engineRPM > 0)
      || !(Number.isFinite(x.gearRatio) && x.gearRatio >= 1)
      || !(Number.isFinite(x.gearboxEta) && x.gearboxEta > 0 && x.gearboxEta <= 1)
      || !(Number.isFinite(x.propEta) && x.propEta > 0 && x.propEta <= 1)
      || !(Number.isFinite(x.V0) && x.V0 > 0)
      || !(Number.isFinite(x.residualJetN) && x.residualJetN >= 0)
      || !(Number.isFinite(x.rotorRPM) && x.rotorRPM > 0)) {
      out.warning = 'Use positive shaft power, speeds and flight speed; a reduction ratio of at least 1; efficiencies in (0, 1]; and non-negative residual jet thrust.';
      return out;
    }
    const PshaftW = x.PshaftKW * 1000;
    const engineOmega = 2 * Math.PI * x.engineRPM / 60;
    const outputRPM = x.engineRPM / x.gearRatio;
    const outputOmega = 2 * Math.PI * outputRPM / 60;
    const rotorOmega = 2 * Math.PI * x.rotorRPM / 60;
    const gearboxPowerKW = x.PshaftKW * x.gearboxEta;
    const propulsivePowerKW = gearboxPowerKW * x.propEta;
    const engineTorqueNm = PshaftW / engineOmega;
    const propTorqueNm = gearboxPowerKW * 1000 / outputOmega;
    const rotorTorqueNm = gearboxPowerKW * 1000 / rotorOmega;
    const propThrustN = propulsivePowerKW * 1000 / x.V0;
    const netThrustN = propThrustN + x.residualJetN;
    Object.assign(out, {
      valid: [outputRPM, gearboxPowerKW, propulsivePowerKW, engineTorqueNm,
        propTorqueNm, rotorTorqueNm, propThrustN, netThrustN].every(Number.isFinite),
      engineOmega, outputRPM, gearboxPowerKW, propulsivePowerKW,
      engineTorqueNm, propTorqueNm, rotorTorqueNm, propThrustN, netThrustN
    });
    if (!out.valid) out.warning = 'This combination exceeds the calculator’s numeric range.';
    return out;
  };
  const fmt = (n, d = 0) => Number.isFinite(n)
    ? Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
  function update() {
    const ids = ['tbPower', 'tbEngineRPM', 'tbGearRatio', 'tbGearEta', 'tbPropEta', 'tbFlightSpeed', 'tbJetThrust', 'tbRotorRPM'];
    const nodes = ids.map(id => document.getElementById(id));
    if (nodes.some(n => !n)) return;
    const [PshaftKW, engineRPM, gearRatio, gearboxEtaPct, propEtaPct, V0, residualJetN, rotorRPM] = nodes.map(n => Number(n.value));
    const gearboxEta = gearboxEtaPct / 100, propEta = propEtaPct / 100;
    const s = solve({ PshaftKW, engineRPM, gearRatio, gearboxEta, propEta, V0, residualJetN, rotorRPM });
    const put = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    put('tbPowerOut', fmt(PshaftKW) + ' kW');
    put('tbEngineRPMOut', fmt(engineRPM) + ' rpm');
    put('tbGearRatioOut', fmt(gearRatio, 1) + ':1');
    put('tbGearEtaOut', fmt(100 * gearboxEta, 0) + '%');
    put('tbPropEtaOut', fmt(100 * propEta, 0) + '%');
    put('tbFlightSpeedOut', fmt(V0) + ' m/s');
    put('tbJetThrustOut', fmt(residualJetN) + ' N');
    put('tbRotorRPMOut', fmt(rotorRPM) + ' rpm');
    put('tbEngineTorque', s.valid ? fmt(s.engineTorqueNm) + ' N·m' : '—');
    put('tbPowerAfterGear', s.valid ? fmt(s.gearboxPowerKW) + ' kW' : '—');
    put('tbOutputRPM', s.valid ? fmt(s.outputRPM) + ' rpm' : '—');
    put('tbPropTorque', s.valid ? fmt(s.propTorqueNm) + ' N·m' : '—');
    put('tbPropThrust', s.valid ? fmt(s.propThrustN) + ' N' : '—');
    put('tbTotalThrust', s.valid ? fmt(s.netThrustN) + ' N' : '—');
    put('tbRotorTorque', s.valid ? fmt(s.rotorTorqueNm) + ' N·m' : '—');
    const warning = document.getElementById('tbWarning');
    if (warning) { warning.hidden = s.valid; warning.textContent = s.warning; }
    return s;
  }
  function init() {
    ['tbPower', 'tbEngineRPM', 'tbGearRatio', 'tbGearEta', 'tbPropEta', 'tbFlightSpeed', 'tbJetThrust', 'tbRotorRPM']
      .forEach(id => document.getElementById(id)?.addEventListener('input', update));
    update();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  if (typeof window !== 'undefined') window.PropTurboprop = { solve, update, defaults };
})();
