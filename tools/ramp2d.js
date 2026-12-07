/* Browser adaptation of the documented Ramp2D solver from the reviewed course prototype.
 * Euler equations, MUSCL/minmod reconstruction, HLL fluxes, slip-wall boundaries, SSP-RK2.
 * Ideal inviscid teaching model only; see Lesson 10 limitations. */
(function(){
"use strict";
/**
 * 2-D compressible Euler solver for supersonic flow over a one- or two-ramp
 * compression surface (the external-compression stage of a supersonic inlet).
 *
 * Grid: sheared body-fitted coordinates (xi = x, eta = y - w(x)) so the ramp is
 * an exactly flat wall at eta = 0 (no staircase). With unit Jacobian the Euler
 * equations stay in conservation form:
 *      U_t + F_xi + H_eta = 0,   H = G - w'(x) F.
 * Method: cell-centred finite volume, MUSCL (minmod, primitive variables),
 * HLL flux in the face-normal frame, mirror ghost cells for the slip wall,
 * SSP-RK2 time stepping. Non-dimensional: rho_inf = 1, a_inf = 1, p_inf = 1/gamma.
 *
 * Known limits (shown to the learner in the lesson): inviscid (no boundary layer,
 * no shock/boundary-layer interaction), numerical shock thickness ~3-4 cells,
 * kinks in w'(x) are sharp (second-ramp corner is a point of entropy generation).
 *
 * References (tier B): Toro, Riemann Solvers and Numerical Methods for Fluid
 * Dynamics (HLL, MUSCL); J. D. Anderson, Computational Fluid Dynamics: The Basics
 * with Applications (1995) (coordinate transformation, wedge/ramp flows);
 * Hirsch, Numerical Computation of Internal & External Flows.
 * Verified against the exact theta-beta-M solution in scripts/verify-models.mjs.
 */
const NG = 2;
const minmod = (a, b) => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);
class Ramp2D {
    constructor(nx, params) {
        this.Lx = 3;
        this.gamma = 1.4;
        this.t = 0;
        this.steps = 0;
        this.out = new Float64Array(4);
        this.nx = nx;
        this.ny = Math.round(nx / 2);
        this.dx = this.Lx / nx;
        this.Ly = this.ny * this.dx;
        this.params = { ...params };
        this.W = nx + 2 * NG;
        this.H = this.ny + 2 * NG;
        const N = this.W * this.H;
        const mk = () => [0, 1, 2, 3].map(() => new Float64Array(N));
        this.U = mk();
        this.U1 = mk();
        this.rho = new Float64Array(N);
        this.u = new Float64Array(N);
        this.v = new Float64Array(N);
        this.p = new Float64Array(N);
        this.wp = new Float64Array(this.W);
        this.Fx = [0, 1, 2, 3].map(() => new Float64Array((nx + 1) * this.ny));
        this.Fy = [0, 1, 2, 3].map(() => new Float64Array(nx * (this.ny + 1)));
        this.R = [0, 1, 2, 3].map(() => new Float64Array(N));
        this.setGeometry(params);
    }
    /** wall height w(x) */
    wallY(x) {
        const { x0, x1, theta1, theta2 } = this.params;
        if (x <= x0)
            return 0;
        const t1 = Math.tan(theta1);
        if (theta2 <= 0 || x <= x1)
            return (x - x0) * t1;
        return (x1 - x0) * t1 + (x - x1) * Math.tan(theta1 + theta2);
    }
    wallSlope(x) {
        const { x0, x1, theta1, theta2 } = this.params;
        if (x < x0)
            return 0;
        if (theta2 <= 0 || x < x1)
            return Math.tan(theta1);
        return Math.tan(theta1 + theta2);
    }
    setGeometry(params) {
        this.params = { ...params };
        for (let i = 0; i < this.W; i++) {
            const xc = (Math.min(Math.max(i - NG, 0), this.nx - 1) + 0.5) * this.dx;
            this.wp[i] = i < NG ? 0 : this.wallSlope(xc);
        }
        this.reset();
    }
    reset() {
        const g = this.gamma;
        const { M } = this.params;
        const E = 1 / g / (g - 1) + 0.5 * M * M;
        for (let k = 0; k < this.U[0].length; k++) {
            this.U[0][k] = 1;
            this.U[1][k] = M;
            this.U[2][k] = 0;
            this.U[3][k] = E;
        }
        this.t = 0;
        this.steps = 0;
    }
    setMach(M) {
        this.params.M = M;
        this.reset();
    }
    applyBC(U) {
        const { nx, ny, W, H } = this;
        const g = this.gamma;
        const M = this.params.M;
        const E = 1 / g / (g - 1) + 0.5 * M * M;
        // left / right (all rows incl. ghosts handled after top/bottom below)
        for (let j = NG; j < NG + ny; j++) {
            for (let k = 0; k < NG; k++) {
                const a = j * W + k;
                U[0][a] = 1;
                U[1][a] = M;
                U[2][a] = 0;
                U[3][a] = E;
                const src = j * W + NG + nx - 1;
                const b = j * W + NG + nx + k;
                for (let c = 0; c < 4; c++)
                    U[c][b] = U[c][src];
            }
        }
        // top: zero-gradient
        for (let k = 0; k < NG; k++) {
            for (let i = 0; i < W; i++) {
                const src = (NG + ny - 1) * W + Math.min(Math.max(i, NG), NG + nx - 1);
                const t = (NG + ny + k) * W + i;
                for (let c = 0; c < 4; c++)
                    U[c][t] = U[c][src];
            }
        }
        // bottom: slip-wall mirror (reflect momentum about the wall tangent)
        for (let k = 0; k < NG; k++) {
            for (let i = 0; i < W; i++) {
                const ic = Math.min(Math.max(i, NG), NG + nx - 1);
                const src = (NG + k) * W + ic;
                const dst = (NG - 1 - k) * W + i;
                const w = this.wp[i];
                const s2 = 1 + w * w;
                const nxh = -w / Math.sqrt(s2), nyh = 1 / Math.sqrt(s2);
                const mu = U[1][src], mv = U[2][src];
                const mn = mu * nxh + mv * nyh;
                U[0][dst] = U[0][src];
                U[1][dst] = mu - 2 * mn * nxh;
                U[2][dst] = mv - 2 * mn * nyh;
                U[3][dst] = U[3][src];
            }
        }
        // corners already covered because top/bottom loops span full width
        void H;
    }
    prims(U) {
        const g = this.gamma;
        const N = U[0].length;
        for (let k = 0; k < N; k++) {
            const r = Math.max(1e-6, U[0][k]);
            const u = U[1][k] / r;
            const v = U[2][k] / r;
            this.rho[k] = r;
            this.u[k] = u;
            this.v[k] = v;
            this.p[k] = Math.max(1e-6, (g - 1) * (U[3][k] - 0.5 * r * (u * u + v * v)));
        }
    }
    /** HLL flux in the face-normal frame. out = [mass, momN, momT, E] (per unit face length). */
    hll(rL, unL, utL, pL, rR, unR, utR, pR) {
        const g = this.gamma;
        const aL = Math.sqrt((g * pL) / rL);
        const aR = Math.sqrt((g * pR) / rR);
        const EL = pL / (g - 1) + 0.5 * rL * (unL * unL + utL * utL);
        const ER = pR / (g - 1) + 0.5 * rR * (unR * unR + utR * utR);
        const sL = Math.min(unL - aL, unR - aR);
        const sR = Math.max(unL + aL, unR + aR);
        const o = this.out;
        const f0L = rL * unL, f1L = rL * unL * unL + pL, f2L = rL * unL * utL, f3L = unL * (EL + pL);
        const f0R = rR * unR, f1R = rR * unR * unR + pR, f2R = rR * unR * utR, f3R = unR * (ER + pR);
        if (sL >= 0) {
            o[0] = f0L;
            o[1] = f1L;
            o[2] = f2L;
            o[3] = f3L;
        }
        else if (sR <= 0) {
            o[0] = f0R;
            o[1] = f1R;
            o[2] = f2R;
            o[3] = f3R;
        }
        else {
            const d = 1 / (sR - sL);
            o[0] = (sR * f0L - sL * f0R + sL * sR * (rR - rL)) * d;
            o[1] = (sR * f1L - sL * f1R + sL * sR * (rR * unR - rL * unL)) * d;
            o[2] = (sR * f2L - sL * f2R + sL * sR * (rR * utR - rL * utL)) * d;
            o[3] = (sR * f3L - sL * f3R + sL * sR * (ER - EL)) * d;
        }
    }
    computeResidual(U) {
        this.applyBC(U);
        this.prims(U);
        const { nx, ny, W, rho, u, v, p, Fx, Fy, R, wp } = this;
        const idx = 1 / this.dx;
        const o = this.out;
        // xi faces (standard x-direction flux)
        for (let j = 0; j < ny; j++) {
            const row = (j + NG) * W;
            for (let f = 0; f <= nx; f++) {
                const L = row + f + NG - 1;
                const Rr = L + 1;
                let rL = rho[L], uL = u[L], vL = v[L], pL = p[L];
                let rR = rho[Rr], uR = u[Rr], vR = v[Rr], pR = p[Rr];
                rL += 0.5 * minmod(rho[L] - rho[L - 1], rho[Rr] - rho[L]);
                uL += 0.5 * minmod(u[L] - u[L - 1], u[Rr] - u[L]);
                vL += 0.5 * minmod(v[L] - v[L - 1], v[Rr] - v[L]);
                pL += 0.5 * minmod(p[L] - p[L - 1], p[Rr] - p[L]);
                rR -= 0.5 * minmod(rho[Rr] - rho[L], rho[Rr + 1] - rho[Rr]);
                uR -= 0.5 * minmod(u[Rr] - u[L], u[Rr + 1] - u[Rr]);
                vR -= 0.5 * minmod(v[Rr] - v[L], v[Rr + 1] - v[Rr]);
                pR -= 0.5 * minmod(p[Rr] - p[L], p[Rr + 1] - p[Rr]);
                if (rL < 1e-6 || rR < 1e-6 || pL < 1e-6 || pR < 1e-6) {
                    rL = rho[L];
                    uL = u[L];
                    vL = v[L];
                    pL = p[L];
                    rR = rho[Rr];
                    uR = u[Rr];
                    vR = v[Rr];
                    pR = p[Rr];
                }
                this.hll(rL, uL, vL, pL, rR, uR, vR, pR);
                const o4 = j * (nx + 1) + f;
                Fx[0][o4] = o[0];
                Fx[1][o4] = o[1];
                Fx[2][o4] = o[2];
                Fx[3][o4] = o[3];
            }
        }
        // eta faces: H = G - w' F, i.e. unit normal (-w',1)/s scaled by s = sqrt(1+w'^2)
        for (let f = 0; f <= ny; f++) {
            for (let i = 0; i < nx; i++) {
                const L = (f + NG - 1) * W + i + NG;
                const Rr = L + W;
                const w = wp[i + NG];
                const s = Math.sqrt(1 + w * w);
                const nxh = -w / s, nyh = 1 / s, txh = 1 / s, tyh = w / s;
                let rL = rho[L], uL = u[L], vL = v[L], pL = p[L];
                let rR = rho[Rr], uR = u[Rr], vR = v[Rr], pR = p[Rr];
                rL += 0.5 * minmod(rho[L] - rho[L - W], rho[Rr] - rho[L]);
                uL += 0.5 * minmod(u[L] - u[L - W], u[Rr] - u[L]);
                vL += 0.5 * minmod(v[L] - v[L - W], v[Rr] - v[L]);
                pL += 0.5 * minmod(p[L] - p[L - W], p[Rr] - p[L]);
                rR -= 0.5 * minmod(rho[Rr] - rho[L], rho[Rr + W] - rho[Rr]);
                uR -= 0.5 * minmod(u[Rr] - u[L], u[Rr + W] - u[Rr]);
                vR -= 0.5 * minmod(v[Rr] - v[L], v[Rr + W] - v[Rr]);
                pR -= 0.5 * minmod(p[Rr] - p[L], p[Rr + W] - p[Rr]);
                if (rL < 1e-6 || rR < 1e-6 || pL < 1e-6 || pR < 1e-6) {
                    rL = rho[L];
                    uL = u[L];
                    vL = v[L];
                    pL = p[L];
                    rR = rho[Rr];
                    uR = u[Rr];
                    vR = v[Rr];
                    pR = p[Rr];
                }
                this.hll(rL, uL * nxh + vL * nyh, uL * txh + vL * tyh, pL, rR, uR * nxh + vR * nyh, uR * txh + vR * tyh, pR);
                const o4 = f * nx + i;
                Fy[0][o4] = s * o[0];
                Fy[1][o4] = s * (o[1] * nxh + o[2] * txh);
                Fy[2][o4] = s * (o[1] * nyh + o[2] * tyh);
                Fy[3][o4] = s * o[3];
            }
        }
        for (let j = 0; j < ny; j++) {
            for (let i = 0; i < nx; i++) {
                const k = (j + NG) * W + i + NG;
                const xi = j * (nx + 1) + i;
                const yi = j * nx + i;
                for (let c = 0; c < 4; c++) {
                    R[c][k] = -(Fx[c][xi + 1] - Fx[c][xi]) * idx - (Fy[c][yi + nx] - Fy[c][yi]) * idx;
                }
            }
        }
    }
    maxSpeed() {
        const g = this.gamma;
        let s = 1e-6;
        this.prims(this.U);
        const { nx, ny, W } = this;
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const k = (j + NG) * W + i + NG;
                const a = Math.sqrt((g * this.p[k]) / this.rho[k]);
                const w = this.wp[i + NG];
                const sx = Math.abs(this.u[k]) + a;
                const sy = (Math.abs(this.v[k] - w * this.u[k]) + a * Math.sqrt(1 + w * w));
                s = Math.max(s, sx, sy);
            }
        return s;
    }
    step(cfl = 0.4) {
        const { nx, ny, W } = this;
        const dt = (cfl * this.dx) / this.maxSpeed();
        const { U, U1, R } = this;
        this.computeResidual(U);
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const k = (j + NG) * W + i + NG;
                for (let c = 0; c < 4; c++)
                    U1[c][k] = U[c][k] + dt * R[c][k];
            }
        this.computeResidual(U1);
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const k = (j + NG) * W + i + NG;
                for (let c = 0; c < 4; c++)
                    U[c][k] = 0.5 * (U[c][k] + U1[c][k] + dt * R[c][k]);
            }
        this.t += dt;
        this.steps++;
    }
    /**
     * Fields resampled onto the PHYSICAL (x, y) grid (nx x ny, row 0 = bottom).
     * Cells below the ramp surface are flagged solid.
     */
    fields() {
        const { nx, ny, W } = this;
        const g = this.gamma;
        this.prims(this.U);
        const n = nx * ny;
        const mach = new Float32Array(n);
        const pr = new Float32Array(n);
        const rho = new Float32Array(n);
        const sch = new Float32Array(n);
        const solid = new Uint8Array(n);
        const p0 = 1 / g;
        // primitive fields on the sheared grid
        const sM = new Float32Array(n), sP = new Float32Array(n), sR = new Float32Array(n), sS = new Float32Array(n);
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const k = (j + NG) * W + i + NG;
                const a = Math.sqrt((g * this.p[k]) / this.rho[k]);
                const o = j * nx + i;
                sM[o] = Math.hypot(this.u[k], this.v[k]) / a;
                sP[o] = this.p[k] / p0;
                sR[o] = this.rho[k];
                const gx = (this.rho[k + 1] - this.rho[k - 1]) / (2 * this.dx);
                const gy = (this.rho[k + W] - this.rho[k - W]) / (2 * this.dx);
                sS[o] = Math.hypot(gx, gy);
            }
        for (let j = 0; j < ny; j++) {
            const y = (j + 0.5) * this.dx;
            for (let i = 0; i < nx; i++) {
                const x = (i + 0.5) * this.dx;
                const o = j * nx + i;
                const eta = y - this.wallY(x);
                if (eta < 0) {
                    solid[o] = 1;
                    continue;
                }
                const jf = Math.min(ny - 1.001, Math.max(0, eta / this.dx - 0.5));
                const j0 = Math.floor(jf);
                const fr = jf - j0;
                const a = j0 * nx + i, b = a + nx;
                mach[o] = sM[a] * (1 - fr) + sM[b] * fr;
                pr[o] = sP[a] * (1 - fr) + sP[b] * fr;
                rho[o] = sR[a] * (1 - fr) + sR[b] * fr;
                sch[o] = sS[a] * (1 - fr) + sS[b] * fr;
            }
        }
        return { mach, pr, rho, sch, solid };
    }
    /**
     * Locate the leading oblique shock on column x = xm (pressure crosses the mid-value
     * between free stream and the theoretical post-shock pressure) and return the CFD
     * shock angle in degrees (the shock is anchored at the ramp leading edge).
     */
    measureShockAngle(xm, p2p1Theory) {
        const { nx, ny } = this;
        const f = this.fields();
        const i = Math.min(nx - 1, Math.max(0, Math.round(xm / this.dx - 0.5)));
        const thr = 1 + 0.5 * (p2p1Theory - 1);
        for (let j = ny - 1; j > 0; j--) {
            const a = f.pr[j * nx + i];
            const b = f.pr[(j - 1) * nx + i];
            if (f.solid[j * nx + i] || f.solid[(j - 1) * nx + i])
                continue;
            if (a < thr && b >= thr) {
                const frac = (thr - a) / (b - a);
                const ys = (j + 0.5 - frac) * this.dx;
                return (Math.atan2(ys, xm - this.params.x0) * 180) / Math.PI;
            }
        }
        return null;
    }
}
window.PropRamp2D = Ramp2D;
})();
