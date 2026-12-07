/* Lesson 10 view for the educational 2-D Euler ramp solver. */
(() => {
  const $ = id => document.getElementById(id);
  const inLab = !!$('labRampRun');
  const run = $(inLab ? 'labRampRun' : 'rampRun');
  const second = $(inLab ? 'labRampSecond' : 'rampSecond');
  const status = $(inLab ? 'labRampStatus' : 'rampStatus');
  const frame = $(inLab ? 'labRampField' : 'rampField');
  const secondOut = $(inLab ? 'labRampSecondOut' : 'rampSecondOut');
  const machInput = $(inLab ? 'is-M' : 'intakeMach'), turnInput = $(inLab ? 'is-turn' : 'intakeTurn');
  if (!run || !window.PropRamp2D) return;
  let token = 0;
  const rad = deg => deg * Math.PI / 180;
  const color = p => {
    const t = Math.max(0, Math.min(1, (p - 1) / 2.7));
    const a = [232, 239, 226], b = [179, 70, 36];
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`;
  };
  function draw(solver, fields, angle) {
    const nx = solver.nx, ny = solver.ny, sx = 700 / nx, sy = 225 / ny;
    const parts = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (fields.solid[k]) continue;
      const y = 260 - (j + 1) * sy;
      parts.push(`<rect x="${(10 + i * sx).toFixed(2)}" y="${y.toFixed(2)}" width="${(sx + .12).toFixed(2)}" height="${(sy + .12).toFixed(2)}" fill="${color(fields.pr[k])}"/>`);
    }
    const p = solver.params, x0 = p.x0, x1 = p.x1;
    const wallAt = x => solver.wallY(x);
    const wall = `M10 ${260 - wallAt(0) * 150} L${10 + x0 * 700 / 3} 260 L${10 + x1 * 700 / 3} ${260 - wallAt(x1) * 150} L710 ${260 - wallAt(3) * 150}`;
    const shockText = angle == null ? 'not resolved yet' : `${angle.toFixed(1)}°`;
    frame.innerHTML = `<svg viewBox="0 0 720 300" role="img" aria-labelledby="rampTitle rampDesc" class="ramp-field-svg"><title id="rampTitle">Computed two-dimensional ramp pressure field</title><desc id="rampDesc">Finite-volume Euler simulation of supersonic flow over a ${p.theta2 ? 'two-ramp' : 'single-ramp'} compression surface. Warm colors indicate higher static pressure. Grid ${nx} by ${ny}; the first-shock angle measured numerically is ${shockText}. Inviscid teaching model, not an intake design tool.</desc><defs><marker id="rampArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#1f5f6b"/></marker></defs><rect x="10" y="35" width="700" height="225" fill="#f7f4ed"/>${parts.join('')}<path d="${wall}" fill="none" stroke="#16171a" stroke-width="4"/><path d="M22 18h65" stroke="#1f5f6b" stroke-width="2" marker-end="url(#rampArrow)"/><text x="22" y="32" font-size="11">M₁ = ${p.M.toFixed(2)}</text><text x="690" y="24" text-anchor="end" font-size="11">p / p∞ · low <tspan fill="#b34624">■ high</tspan></text><text x="690" y="286" text-anchor="end" font-size="11">first shock angle: ${shockText}</text></svg>`;
  }
  run.addEventListener('click', () => {
    const current = ++token;
    run.disabled = true;
    const M = Number(machInput.value), turn = Number(turnInput.value);
    const turn2 = Number(second.value);
    const params = { M, theta1: rad(turn), theta2: rad(turn2), x0: .45, x1: 1.5 };
    const solver = new window.PropRamp2D(48, params);
    const reference = window.PropShocks.obliqueShock(M, turn, 1.4, 'weak');
    const theoryAngle = reference.valid ? reference.betaDeg : null;
    const targetSteps = 160;
    status.textContent = `Computing 0 / ${targetSteps} steps…`;
    function chunk() {
      if (current !== token) return;
      const end = Math.min(targetSteps, solver.steps + 40);
      while (solver.steps < end) solver.step();
      status.textContent = `Computing ${solver.steps} / ${targetSteps} steps · nondimensional time ${solver.t.toFixed(2)}…`;
      if (solver.steps < targetSteps) { setTimeout(chunk, 0); return; }
      const fields = solver.fields();
      const measured = reference.valid ? solver.measureShockAngle(.9, reference.p2p1) : null;
      draw(solver, fields, measured);
      const comparison = measured == null || theoryAngle == null ? 'First shock angle not resolved at this turn.' : `First-shock angle: computed ${measured.toFixed(1)}°; weak-shock theory ${theoryAngle.toFixed(1)}°.`;
      status.textContent = `Complete · ${solver.steps} steps · ${comparison} The second ramp adds ${turn2.toFixed(1)}° of turn; no detached-shock limit is modeled.`;
      run.disabled = false;
    }
    setTimeout(chunk, 0);
  });
  second.addEventListener('input', () => { secondOut.textContent = `${Number(second.value).toFixed(1)}°`; });
})();
