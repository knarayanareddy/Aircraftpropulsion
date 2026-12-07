/* Perfect-gas normal and attached oblique-shock relations for Lesson 10.
   Steady, inviscid, adiabatic shocks; gamma is constant. No boundary layer,
   inlet geometry, bleed, distortion, or shock/boundary-layer interaction model. */
(function () {
  'use strict';
  function normalShock(M1, gamma = 1.4) {
    if (!(Number.isFinite(M1) && M1 > 1) || !(gamma > 1)) {
      return { valid: false, warning: 'A compressive normal shock requires upstream Mach number above one and gamma above one.' };
    }
    const M1sq = M1 * M1;
    const p2p1 = 1 + 2 * gamma / (gamma + 1) * (M1sq - 1);
    const rho2rho1 = (gamma + 1) * M1sq / ((gamma - 1) * M1sq + 2);
    const T2T1 = p2p1 / rho2rho1;
    const M2sq = (1 + .5 * (gamma - 1) * M1sq) / (gamma * M1sq - .5 * (gamma - 1));
    const M2 = Math.sqrt(M2sq);
    const pt2pt1 = p2p1 * Math.pow((1 + .5 * (gamma - 1) * M2sq) / (1 + .5 * (gamma - 1) * M1sq), gamma / (gamma - 1));
    return { valid: true, M1, M2, p2p1, rho2rho1, T2T1, pt2pt1 };
  }
  function thetaAtBeta(M1, beta, gamma) {
    const s = Math.sin(beta), c2 = Math.cos(2 * beta);
    const numerator = 2 * (Math.cos(beta) / s) * (M1 * M1 * s * s - 1);
    const denominator = M1 * M1 * (gamma + c2) + 2;
    return Math.atan(numerator / denominator);
  }
  function maxDeflection(M1, gamma = 1.4) {
    if (!(Number.isFinite(M1) && M1 > 1)) return { valid: false, warning: 'Upstream Mach number must be supersonic.' };
    const mu = Math.asin(1 / M1), low = mu + 1e-7, high = Math.PI / 2 - 1e-7;
    let bestBeta = low, bestTheta = 0;
    const n = 5000;
    for (let i = 0; i <= n; i++) {
      const beta = low + (high - low) * i / n;
      const theta = thetaAtBeta(M1, beta, gamma);
      if (theta > bestTheta) { bestTheta = theta; bestBeta = beta; }
    }
    return { valid: true, betaRad: bestBeta, thetaRad: bestTheta, betaDeg: bestBeta * 180 / Math.PI, thetaDeg: bestTheta * 180 / Math.PI };
  }
  function solveBranch(M1, thetaRad, gamma, branch, limit) {
    const mu = Math.asin(1 / M1), lo = branch === 'weak' ? mu + 1e-9 : limit.betaRad;
    const hi = branch === 'weak' ? limit.betaRad : Math.PI / 2 - 1e-9;
    let a = lo, b = hi;
    for (let i = 0; i < 70; i++) {
      const mid = (a + b) / 2, val = thetaAtBeta(M1, mid, gamma);
      if (branch === 'weak') {
        if (val < thetaRad) a = mid; else b = mid;
      } else {
        if (val > thetaRad) a = mid; else b = mid;
      }
    }
    return (a + b) / 2;
  }
  function obliqueShock(M1, thetaDeg, gamma = 1.4, branch = 'weak') {
    if (!(Number.isFinite(M1) && M1 > 1) || !(Number.isFinite(thetaDeg) && thetaDeg >= 0) || !(gamma > 1)) {
      return { valid: false, attached: false, warning: 'Use upstream Mach above one, non-negative flow turn, and gamma above one.' };
    }
    if (thetaDeg === 0) return { valid: true, attached: true, noShock: true, M1, M2: M1, thetaDeg: 0, betaDeg: Math.asin(1 / M1) * 180 / Math.PI, p2p1: 1, rho2rho1: 1, T2T1: 1, pt2pt1: 1, branch: 'none' };
    const limit = maxDeflection(M1, gamma);
    if (thetaDeg > limit.thetaDeg + 1e-8) {
      return { valid: false, attached: false, M1, thetaDeg, maxTurnDeg: limit.thetaDeg, warning: 'No attached oblique-shock solution at this turn angle. Reduce the ramp turn or treat the inlet as a detached-shock case.' };
    }
    const thetaRad = thetaDeg * Math.PI / 180;
    const useBranch = thetaDeg >= limit.thetaDeg - 1e-6 ? 'weak' : branch;
    const betaRad = solveBranch(M1, thetaRad, gamma, useBranch, limit);
    const Mn1 = M1 * Math.sin(betaRad), ns = normalShock(Mn1, gamma);
    const M2 = ns.M2 / Math.sin(betaRad - thetaRad);
    return { valid: true, attached: true, noShock: false, branch: useBranch, M1, M2, thetaDeg,
      betaDeg: betaRad * 180 / Math.PI, Mn1, Mn2: ns.M2, p2p1: ns.p2p1,
      rho2rho1: ns.rho2rho1, T2T1: ns.T2T1, pt2pt1: ns.pt2pt1,
      maxTurnDeg: limit.thetaDeg, maxTurnBetaDeg: limit.betaDeg };
  }
  window.PropShocks = { normalShock, obliqueShock, maxDeflection, thetaAtBeta };
})();
