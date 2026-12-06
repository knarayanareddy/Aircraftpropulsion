/* Live Lesson 08 power-flow view and constant-power torque/speed plot. */
(function () {
  const $ = id => document.getElementById(id);
  const set = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const attr = (id, name, value) => { const el = $(id); if (el) el.setAttribute(name, value); };
  const fmt = (n, d = 0) => Number.isFinite(n) ? Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
  const trackWidth = 400, maxPowerKW = 2400;
  const x0 = 62, x1 = 620, yTop = 25, yBottom = 190, nMin = 100;
  function widthFor(powerKW) { return Math.max(0, trackWidth * powerKW / maxPowerKW); }
  function torqueAt(powerKW, rpm) { return powerKW * 1000 / (2 * Math.PI * rpm / 60); }
  function update() {
    const model = window.PropTurboprop;
    if (!model || !$('tbFlowInputBar') || !$('tbTorqueCurve')) return;
    const vals = {
      PshaftKW: Number($('tbPower').value), engineRPM: Number($('tbEngineRPM').value),
      gearRatio: Number($('tbGearRatio').value), gearboxEta: Number($('tbGearEta').value) / 100,
      propEta: Number($('tbPropEta').value) / 100, V0: Number($('tbFlightSpeed').value),
      residualJetN: Number($('tbJetThrust').value), rotorRPM: Number($('tbRotorRPM').value)
    };
    const s = model.solve(vals);
    if (!s.valid) {
      set('tbFlowSummary', s.warning);
      return;
    }
    // Power flow: input -> gearbox output; downstream rows are alternative loads.
    const inputWidth = widthFor(vals.PshaftKW), deliveredWidth = widthFor(s.gearboxPowerKW);
    const gearboxLoss = vals.PshaftKW - s.gearboxPowerKW;
    const propLoss = s.gearboxPowerKW - s.propulsivePowerKW;
    attr('tbFlowInputBar', 'width', inputWidth);
    attr('tbFlowDeliveredBar', 'width', deliveredWidth);
    attr('tbFlowGearLossBar', 'x', 25 + deliveredWidth);
    attr('tbFlowGearLossBar', 'width', inputWidth - deliveredWidth);
    attr('tbFlowPropUsefulBar', 'width', widthFor(s.propulsivePowerKW));
    attr('tbFlowPropLossBar', 'x', 25 + widthFor(s.propulsivePowerKW));
    attr('tbFlowPropLossBar', 'width', widthFor(propLoss));
    attr('tbFlowRotorBar', 'width', deliveredWidth);
    set('tbFlowInputText', `${fmt(vals.PshaftKW)} kW turbine output`);
    set('tbFlowGearText', `${fmt(s.gearboxPowerKW)} kW out · ${fmt(gearboxLoss, 1)} kW loss`);
    set('tbFlowPropText', `${fmt(s.propulsivePowerKW, 1)} kW useful · ${fmt(propLoss, 1)} kW prop loss`);
    set('tbFlowRotorText', `${fmt(s.gearboxPowerKW)} kW to load · ${fmt(s.rotorTorqueNm)} N·m @ ${fmt(vals.rotorRPM)} rpm`);
    set('tbFlowSummary', `Turbine shaft: ${fmt(vals.PshaftKW)} kW. After the gearbox: ${fmt(s.gearboxPowerKW)} kW (${fmt(gearboxLoss, 1)} kW lost). Alternative propeller load: ${fmt(s.propulsivePowerKW, 1)} kW useful propulsive power. Alternative rotor/load: ${fmt(s.gearboxPowerKW)} kW at ${fmt(vals.rotorRPM)} rpm.`);

    // At constant delivered power, Q=P/omega: the curve falls as output speed rises.
    const rpmMax = Math.max(1800, Math.ceil(Math.max(s.outputRPM, vals.rotorRPM) / 500) * 500 + 500);
    const qMax = torqueAt(s.gearboxPowerKW, nMin) * 1.04;
    const sx = rpm => x0 + (x1 - x0) * (rpm - nMin) / (rpmMax - nMin);
    const sy = torque => yBottom - (yBottom - yTop) * torque / qMax;
    const points = [];
    for (let i = 0; i <= 100; i++) {
      const rpm = nMin + (rpmMax - nMin) * i / 100;
      points.push(`${i ? 'L' : 'M'}${sx(rpm).toFixed(1)},${sy(torqueAt(s.gearboxPowerKW, rpm)).toFixed(1)}`);
    }
    attr('tbTorqueCurve', 'd', points.join(' '));
    for (let i = 1; i <= 4; i++) {
      const torque = qMax * i / 4, y = sy(torque);
      attr(`tbTorqueGrid${i}`, 'y1', y); attr(`tbTorqueGrid${i}`, 'y2', y);
      attr(`tbTorqueY${i}`, 'y', y + 3); set(`tbTorqueY${i}`, fmt(torque));
      const rpm = nMin + (rpmMax - nMin) * i / 4, x = sx(rpm);
      attr(`tbTorqueXGrid${i}`, 'x1', x); attr(`tbTorqueXGrid${i}`, 'x2', x);
      attr(`tbTorqueX${i}`, 'x', x); set(`tbTorqueX${i}`, fmt(rpm));
    }
    const propQ = torqueAt(s.gearboxPowerKW, s.outputRPM), rotorQ = torqueAt(s.gearboxPowerKW, vals.rotorRPM);
    attr('tbPropPoint', 'cx', sx(s.outputRPM)); attr('tbPropPoint', 'cy', sy(propQ));
    attr('tbRotorPoint', 'cx', sx(vals.rotorRPM)); attr('tbRotorPoint', 'cy', sy(rotorQ));
    attr('tbPropPoint', 'visibility', 'visible'); attr('tbRotorPoint', 'visibility', 'visible');
    attr('tbPropPointLabel', 'x', sx(s.outputRPM) + 7); attr('tbPropPointLabel', 'y', sy(propQ) - 8);
    set('tbPropPointLabel', `Prop ${fmt(s.outputRPM)} rpm`);
    attr('tbRotorPointLabel', 'x', sx(vals.rotorRPM) + 7); attr('tbRotorPointLabel', 'y', sy(rotorQ) - 8);
    set('tbRotorPointLabel', `Rotor ${fmt(vals.rotorRPM)} rpm`);
    set('tbTorqueSummary', `At the same ${fmt(s.gearboxPowerKW)} kW delivered power, the propeller point is ${fmt(s.outputRPM)} rpm and ${fmt(propQ)} N·m; the rotor point is ${fmt(vals.rotorRPM)} rpm and ${fmt(rotorQ)} N·m. Lower speed requires higher torque.`);
    const body = $('tbTorqueRows');
    if (body) {
      body.replaceChildren();
      [
        ['Engine shaft', vals.engineRPM, s.engineTorqueNm],
        ['Propeller-side output', s.outputRPM, s.propTorqueNm],
        ['Rotor/load example', vals.rotorRPM, s.rotorTorqueNm]
      ].forEach(row => {
        const tr = document.createElement('tr');
        row.forEach(v => { const td = document.createElement('td'); td.textContent = typeof v === 'number' ? fmt(v, 1) : v; tr.appendChild(td); });
        body.appendChild(tr);
      });
    }
  }
  function init() {
    ['tbPower', 'tbEngineRPM', 'tbGearRatio', 'tbGearEta', 'tbPropEta', 'tbFlightSpeed', 'tbJetThrust', 'tbRotorRPM']
      .forEach(id => $(id)?.addEventListener('input', update));
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.PropTurbopropViz = { update };
})();
