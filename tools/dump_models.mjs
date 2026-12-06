// Runs the shipped JS models (including turbojet, turbofan, turboprop/turboshaft, ramjet, cycle, core and lab)
// in a stub-DOM VM and prints their numeric outputs as JSON for tools/verify_models.py to compare.
import vm from 'node:vm'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
function sandbox() {
  const el = () => new Proxy({ value: '0', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, setAttribute() {}, getContext: () => null, clientWidth: 520, dataset: {} },
    { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => el() : undefined)), set: (t, k, v) => { t[k] = v; return true; } });
  const document = { readyState: 'complete', getElementById: () => el(), querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, documentElement: {}, body: { getAttribute: () => 'x' }, currentScript: null };
  const w = { document, addEventListener() {}, devicePixelRatio: 1, navigator: {}, localStorage: { getItem: () => null, setItem() {} }, getComputedStyle: () => ({ getPropertyValue: () => '' }) };
  w.window = w; w.self = w;
  return vm.createContext(Object.assign(w, { Math, console, document }));
}
function load(file, isHtml) {
  const ctx = sandbox(); let src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (isHtml) src = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  try { vm.runInContext(src, ctx); } catch (e) { /* DOM-driven init may fail in the stub; exported solvers are already set */ }
  return ctx.window;
}
const out = { turbojet: [], ramjet: [], cycle: [], core: [], turbofan: [], turboprop: [], lab: {} };
const tj = load('tools/turbojet.js').PropTurbojet;
for (const PRc of [4, 6, 8, 10, 12, 16]) for (const T04 of [1100, 1250, 1400, 1600]) out.turbojet.push({ in: { PRc, T04, mAir: 25 }, out: tj.solve({ PRc, T04, mAir: 25 }) });
out.turbojet.push({ in: { PRc: 16, T04: 600, mAir: 25 }, out: tj.solve({ PRc: 16, T04: 600, mAir: 25 }) });
const rj = load('tools/ramjet.js').PropRamjet;
for (const mach of [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]) for (const recovery of [0.6, 0.8, 0.9, 1]) for (const Tt3 of [1200, 1600, 2000]) out.ramjet.push({ in: { mach, recovery, Tt3 }, out: rj.solve({ mach, recovery, Tt3 }) });
const core = load('tools/core.js').PropCore;
if (core) for (const PRc of [4, 6, 8, 10, 12, 14]) for (const etaC of [.75, .82, .86, .93]) for (const T04 of [1100, 1300, 1400, 1700]) {
  const input = { PRc, etaC, T04 }; out.core.push({ in: input, out: core.solve(input) });
}
const tp = load('tools/turboprop.js').PropTurboprop;
if (tp) for (const PshaftKW of [500, 1200, 2400]) for (const engineRPM of [12000, 18000, 24000]) for (const gearRatio of [8, 12, 15, 20]) {
  const input = { PshaftKW, engineRPM, gearRatio, gearboxEta: .98, propEta: .82, V0: 130, residualJetN: 400, rotorRPM: 400 };
  out.turboprop.push({ in: input, out: tp.solve(input) });
}
const tf = load('tools/turbofan.js').PropTurbofan;
if (tf) for (const BPR of [0, 1, 5, 10]) for (const V0 of [150, 250, 300]) for (const Vcore of [400, 500, 700]) for (const Vbypass of [350, 450]) {
  const input = { BPR, V0, Vcore, Vbypass }; out.turbofan.push({ in: input, out: tf.solve(input) });
}
const cy = load('tools/cycle.js').PropCycle;
if (cy) for (const PR of [4, 12, 30, 45]) for (const T3 of [900, 1500]) { const s = cy.solve({ PR, T3, ec: 0.9, et: 0.9 }); out.cycle.push({ in: { PR, T3, ec: .9, et: .9 }, out: { T: s.T, wc: s.wc, wt: s.wt, wnet: s.wnet, qin: s.qin, etaTh: s.etaTh } }); }
const lab = load('app/lab.html', true).PropLab;
if (lab) {
  out.lab.brayton = [[12, 1500, .9, .9], [30, 1600, .9, .9], [40, 1500, .9, .9], [12, 1500, .95, .9], [45, 900, .7, .9]].map(a => ({ in: a, out: lab.brayton({ PR: a[0], T3: a[1], ec: a[2], et: a[3] }) }));
  out.lab.bypass = [0, 2, 5, 12].map(b => ({ in: b, out: lab.bypass({ bpr: b, V0: 250, Vx: 180 }) }));
  out.lab.areaMach = [0.5, 1, 2, 3].map(m => ({ in: m, out: lab.areaMach(m) }));
  out.lab.nozzle = [1, 1.5, 1.818, 1.893, 3.95].map(n => ({ in: n, out: lab.nozzle(n) }));
  out.lab.thrust = [{ F: 120000, V0: 250, Vj: 650 }, { F: 120000, V0: 250, Vj: 450 }].map(a => ({ in: a, out: lab.thrust(a) }));
  out.lab.argmax = [lab.argmaxWork(1500, 1, 1), lab.argmaxWork(1500, .9, .9)].map(p => ({ PR: p.PR, w: p.r.wnet }));
  out.lab.NCRIT = lab.NCRIT;
}
console.log(JSON.stringify(out));
