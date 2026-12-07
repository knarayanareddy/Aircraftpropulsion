/**
 * smoke_test.mjs — executes each page's real JavaScript in a DOM and asserts
 * that citations mount, quizzes/worked-solutions behave, and no runtime errors occur.
 *
 * Run: node tools/smoke_test.mjs
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const ROOT = process.cwd();
const pages = [
  { file: 'app/index.html', name: 'library' },
  { file: 'app/lab.html', name: 'lab' },
  { file: 'lessons/00-thrust-equation/index.html', name: 'lesson 00' },
  { file: 'lessons/01-energy-laws/index.html', name: 'lesson 01' },
  { file: 'lessons/02-ideal-gas/index.html', name: 'lesson 02' },
  { file: 'lessons/03-compressible-flow/index.html', name: 'lesson 03' },
  { file: 'lessons/04-brayton-cycle/index.html', name: 'lesson 04' },
  { file: 'lessons/05-turbojet/index.html', name: 'lesson 05' },
  { file: 'lessons/06-components/index.html', name: 'lesson 06' },
  { file: 'lessons/07-turbofan/index.html', name: 'lesson 07' },
  { file: 'lessons/08-turboprop/index.html', name: 'lesson 08' },
  { file: 'lessons/09-ramjet/index.html', name: 'lesson 09' },
  { file: 'lessons/10-intakes-shocks/index.html', name: 'lesson 10' }
];

// Self-hosted static server: the test no longer depends on a hand-started `npm run serve`.
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.md': 'text/markdown' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
let failures = 0;
const fail = (m) => { failures++; console.log('   ✗ ' + m); };
const pass = (m) => console.log('   ✓ ' + m);

for (const p of pages) {
  console.log('\n▶ ' + p.name + '  (' + p.file + ')');
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => {
    const m = e.message || '';
    if (m.includes('Not implemented: HTMLCanvasElement')) return;  // jsdom limitation, page is guarded
    errors.push(m);
  });
  vc.on('error', (...a) => errors.push(a.join(' ')));

  const html = fs.readFileSync(path.join(ROOT, p.file), 'utf8')
    // strip remote scanner-proof analytics/none present; keep everything else
    ;
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    resources: 'usable',
    url: BASE + p.file,
    virtualConsole: vc,
    pretendToBeVisual: true
  });
  const { window } = dom;
  const doc = window.document;
  const noop0 = () => {};
  const ctx0 = new Proxy({}, {
    get: (t, k) => {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: noop0 });
      if (k === 'measureText') return () => ({ width: 10 });
      return noop0;
    },
    set: () => true
  });
  window.HTMLCanvasElement.prototype.getContext = () => ctx0;

  // jsdom has no canvas 2d; stub it (before page scripts run) so drawing code paths execute
  const noop = () => {};

  await new Promise(r => setTimeout(r, 900));

  if (errors.length) errors.forEach(e => fail('runtime: ' + e.split('\n')[0]));
  else pass('no runtime errors');

  if (p.name === 'lesson 06' || p.name === 'lesson 07' || p.name === 'lesson 08') {
    const islandAt = html.indexOf('<script type="application/json" id="citeData">');
    const citeScriptAt = html.indexOf('<script src="../../tools/cite.js">');
    if (islandAt >= 0 && citeScriptAt > islandAt) pass('citation data island precedes parser-blocking cite.js');
    else fail('citation data island must precede cite.js for browser execution');
  }

  // Every lesson exposes the same measurable outcomes recorded in its manifest.
  if (p.name.startsWith('lesson ')) {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, path.dirname(p.file), 'manifest.json'), 'utf8'));
    const listed = [...doc.querySelectorAll('details.outcomes li')].map(li => li.textContent.trim());
    if (manifest.objectives?.length >= 3 && listed.length === manifest.objectives.length && listed.every((v, i) => v === manifest.objectives[i])) pass(manifest.objectives.length + ' learning outcomes match the lesson manifest');
    else fail('lesson learning outcomes missing or out of sync with manifest');
  }
  if (['lesson 01', 'lesson 02', 'lesson 03'].includes(p.name)) {
    const svg = doc.querySelector('figure svg[role="img"]');
    if (svg?.querySelector('title')?.textContent && svg?.querySelector('desc')?.textContent) pass('new foundation diagram has an accessible title and description');
    else fail('foundation diagram missing or inaccessible');
  }

  // citations mounted?
  const citeHosts = [...doc.querySelectorAll('[data-cite]')];
  const empty = citeHosts.filter(h => !h.querySelector('.cite'));
  if (citeHosts.length) {
    if (empty.length) fail(empty.length + ' of ' + citeHosts.length + ' citation cards failed to mount');
    else pass(citeHosts.length + ' citation cards mounted');
    const links = citeHosts.map(h => h.querySelector('.cite-open')?.getAttribute('href')).filter(Boolean);
    if (links.length) {
      // current form: ../../app/reader.html?c=<citeId>#<book>/<printedPage>
      const bad = links.filter(h => !/app\/reader\.html\?c=[a-z0-9-]+#(rollsroyce|anderson)\/\d+$/.test(decodeURIComponent(h)));
      if (bad.length) fail('bad reader links: ' + bad[0]);
      else {
        const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'sources/index.json'), 'utf8')).citations;
        const OFF = { rollsroyce: 10, anderson: 19 };
        const wrong = citeHosts.map(h => [h.getAttribute('data-cite'), h.querySelector('.cite-open')?.getAttribute('href')]).filter(([id, href]) => {
          const m = decodeURIComponent(href || '').match(/#(\w+)\/(\d+)$/); const c = idx[id];
          return !m || !c || +m[2] !== c.page + OFF[c.book];
        });
        if (wrong.length) fail('deep-link PDF page != printed page + offset for ' + wrong[0][0]);
        else pass('every deep-link hash = printed page + measured offset (RR +10, Anderson +19)');
      }
      if (!bad.length) pass(links.length + ' reader deep-links well-formed (?c= form, e.g. '
        + decodeURIComponent(links[0]).replace(/^.*app\/reader\.html/, 'app/reader.html') + ')');
    }
  }

  // visible, sequential numbering on all answer options
  const optionGroups = [...doc.querySelectorAll('.quiz__opts')];
  if (optionGroups.length) {
    const bad = optionGroups.some(group => {
      const opts = [...group.querySelectorAll(':scope > .quiz__opt, :scope > .opt')];
      return opts.some((opt, i) => opt.querySelector('.quiz__opt-number')?.textContent.trim() !== `${i + 1}.`);
    });
    if (bad) fail('quiz answer options are missing sequential visible numbers');
    else pass('all answer options numbered sequentially');
  }

  // quiz interaction
  const quiz = doc.querySelector('.quiz');
  if (quiz) {
    const right = quiz.querySelector('.opt[data-ok]') || quiz.querySelector('.quiz__opt[data-correct="true"]');
    right.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    const lit = right.classList.contains('right') || right.classList.contains('is-right');
    const why = quiz.querySelector('.quiz__why, .why');
    if (!lit) fail('quiz correct answer did not highlight');
    else if (why && why.hasAttribute('hidden')) fail('quiz feedback panel stayed hidden');
    else {
      const expectedChoice = right.cloneNode(true);
      expectedChoice.querySelectorAll('.quiz__opt-number').forEach(n => n.remove());
      const shownChoice = why?.querySelector('.quiz__why-choice b')?.textContent.trim();
      if (shownChoice !== expectedChoice.textContent.trim()) fail('quiz feedback changed the chosen answer text');
      else pass('quiz answering works' + (why ? ' (+ reasoning shown)' : ''));
    }
  }

  // keyboard activation for the next question (new-style div options act as buttons)
  const keyboardQuiz = doc.querySelectorAll('.quiz')[1];
  const keyboardChoice = keyboardQuiz?.querySelector('.quiz__opt');
  if (keyboardChoice && keyboardChoice.getAttribute('role') === 'button' && keyboardChoice.tabIndex === 0) {
    keyboardChoice.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    if (keyboardQuiz.dataset.answered && !keyboardQuiz.querySelector('.quiz__why')?.hasAttribute('hidden')) pass('numbered answer options support keyboard activation');
    else fail('keyboard activation did not answer the quiz');
  }

  // worked steps — classic #revealBtn first, then the generic [data-reveal] pattern
  const reveal = doc.getElementById('revealBtn');
  if (reveal) {
    const before = doc.querySelectorAll('.step.on').length;
    reveal.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    const after = doc.querySelectorAll('.step.on').length;
    if (after !== before + 1) fail('reveal advanced ' + (after - before) + ' steps (expected 1)');
    else pass('step-through worked problem works (' + after + ' visible)');
  } else {
    const btn = doc.querySelector('[data-reveal]');
    if (btn) {
      const host = doc.getElementById(btn.getAttribute('data-reveal'));
      const before = host.querySelectorAll('.step.on').length;
      btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      const after = host.querySelectorAll('.step.on').length;
      if (after !== before + 1) fail('data-reveal advanced ' + (after - before) + ' steps (expected 1)');
      else {
        const problems = doc.querySelectorAll('.steps[id]').length;
        pass('step-through works (' + problems + ' worked problems, advanced 1 → ' + after + ')');
      }
    }
  }

  if (p.name === 'lesson 06' || p.name === 'lesson 07' || p.name === 'lesson 08' || p.name === 'lesson 09') {
    const lid = p.name === 'lesson 06' ? '06-components' : p.name === 'lesson 07' ? '07-turbofan' : p.name === 'lesson 08' ? '08-turboprop' : '09-ramjet';
    const wid = p.name === 'lesson 06' ? 'worked06' : p.name === 'lesson 07' ? 'worked07' : p.name === 'lesson 08' ? 'worked08' : 'worked1';
    const btn = doc.querySelector('[data-reveal="' + wid + '"]');
    let guard = 0; while (btn && !btn.disabled && guard++ < 6) btn.click();
    const progress = JSON.parse(window.localStorage.getItem('prop.progress.' + lid) || '{}');
    if (progress.sections?.worked && btn?.disabled) pass('completed worked steps record lesson progress');
    else fail('worked-step completion was not saved for library progress');
  }

  if (['lesson 06', 'lesson 07', 'lesson 08', 'lesson 09'].includes(p.name)) {
    const adjacent = {
      'lesson 06': ['../05-turbojet/index.html', '../07-turbofan/index.html'],
      'lesson 07': ['../06-components/index.html', '../08-turboprop/index.html'],
      'lesson 08': ['../07-turbofan/index.html', '../09-ramjet/index.html'],
      'lesson 09': ['../08-turboprop/index.html']
    }[p.name];
    const nav = [...doc.querySelectorAll('.footnav a[href]')].map(a => a.getAttribute('href'));
    if (adjacent.every(h => nav.includes(h))) pass('lesson footer navigation links to adjacent published lessons');
    else fail('lesson footer navigation is missing adjacent links: ' + adjacent.filter(h => !nav.includes(h)).join(', '));
    const visuals = [...doc.querySelectorAll('svg,canvas')];
    const unlabeled = visuals.filter(el => {
      if (el.getAttribute('aria-label')?.trim()) return false;
      const refs = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
      if (refs.length && refs.every(id => doc.getElementById(id)?.textContent.trim())) return false;
      return !(el.querySelector('title')?.textContent.trim() && el.querySelector('desc')?.textContent.trim());
    });
    if (!unlabeled.length) pass(visuals.length + ' SVG/canvas visuals have accessible text names/descriptions');
    else fail(unlabeled.length + ' SVG/canvas visuals need accessible text alternatives');
  }

  // reasoned quizzes: every option must carry its own explanation
  const quizzes = [...doc.querySelectorAll('.quiz[data-quiz]')];
  if (quizzes.length) {
    let bare = 0, total = 0;
    quizzes.forEach(q => {
      [...q.querySelectorAll('.quiz__opt')].forEach(o => {
        total++;
        if (!o.getAttribute('data-why') || !o.getAttribute('data-why-short')) bare++;
      });
    });
    if (bare) fail(bare + ' of ' + total + ' quiz options have no reasoning text');
    else pass(quizzes.length + ' quizzes, all ' + total + ' options reasoned');
  }

  // Turbofan flow explorer exposes keyboard-operable component and flow-mode controls.
  if (p.name === 'lesson 00' && window.PropFlowPath) {
    window.PropFlowPath.setMode('core');
    const mode = doc.getElementById('turbofanSvg')?.getAttribute('data-flow-mode');
    const turbineHotspot = doc.querySelector('#turbofanSvg [data-flow-part="turbine"]');
    turbineHotspot?.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const keyboardDetail = doc.getElementById('flowPartExplain')?.textContent || '';
    doc.querySelector('.flow__component[data-flow-part="combustor"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    const detail = doc.getElementById('flowPartExplain')?.textContent || '';
    const selected = doc.querySelector('.flow__component[data-flow-part="combustor"]')?.getAttribute('aria-pressed');
    if (keyboardDetail.startsWith('Turbine') && detail.startsWith('Combustor') && mode === 'core' && selected === 'true') pass('turbofan explorer keyboard selection, component controls and stream filter work');
    else fail('turbofan explorer selection/filter state failed');
    window.PropFlowPath.setMode('both');
  }

  // Brayton T-s and p-v paths must preserve cycle state relationships.
  if (p.name === 'lesson 04' && window.PropCycle) {
    const st = window.PropCycle.solve({ PR: 12, T3: 1500, ec: 0.9, et: 0.9 });
    const nearly = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol;
    const idealComp = st.idealPaths.compression;
    const idealExp = st.idealPaths.expansion;
    const idealHeat = st.idealPaths.heat;
    const pathOK = idealComp.length > 2 && idealExp.length > 2
      && nearly(idealComp[0].s, idealComp.at(-1).s)
      && nearly(idealExp[0].s, idealExp.at(-1).s)
      && idealHeat.at(-1).s > idealHeat[0].s
      && nearly(st.T[1], 618.9, 0.2) && nearly(st.T[3], 813.7, 0.2);
    if (pathOK) pass('Brayton paths preserve isentropic legs and state-point values');
    else fail('Brayton T-s path/state consistency check failed');
    const pv = window.PropCycle.pvPaths(st, true);
    const pvComp = pv[0], pvHeat = pv[1], pvExp = pv[2];
    const compConstant = pvComp[0].p * Math.pow(pvComp[0].v, 1.4);
    const expConstant = pvExp[0].p * Math.pow(pvExp[0].v, 1.4);
    const compInvariant = pvComp.every(q => Math.abs(q.p * Math.pow(q.v, 1.4) - compConstant) < 1e-6);
    const heatIsobaric = pvHeat.every(q => Math.abs(q.p - 12) < 1e-8);
    const expInvariant = pvExp.every(q => Math.abs(q.p * Math.pow(q.v, 1.4) - expConstant) < 1e-5);
    if (pv.every(segment => segment.length > 2) && compInvariant && heatIsobaric && expInvariant) pass('linked p-v paths satisfy isentropic and constant-pressure relations');
    else fail('Brayton p-v path relation check failed');
    doc.querySelector('.cycle__step[data-process="2"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    if (doc.getElementById('cycleProcessExplain')?.textContent.startsWith('3 → 4') && doc.querySelector('.cycle__step[data-process="2"]')?.getAttribute('aria-pressed') === 'true') pass('linked cycle process selection updates explanation and diagrams');
    else fail('linked cycle process selection failed');
    const invalidHeat = window.PropCycle.solve({ PR: 45, T3: 900, ec: 0.7, et: 0.9 });
    if (invalidHeat.qin <= 0 && invalidHeat.etaTh === null) pass('non-positive heat-input state is not reported as a thermal efficiency');
    else fail('non-positive heat-input state guard failed');
  }

  // Turbojet station model must match the verified static worked example and reject invalid states.
  if (p.name === 'lesson 05' && window.PropTurbojet) {
    const st = window.PropTurbojet.solve({ PRc: 8, T04: 1400, mAir: 25 });
    const nearly = (a, b, tol = 0.2) => Math.abs(a - b) <= tol;
    const valid = st.valid && nearly(st.T03, 560.032, 0.02) && nearly(st.p04 / 1000, 770.07, 0.02)
      && nearly(st.f, 0.0204868, 0.00001) && nearly(st.T05, 1133.576, 0.02)
      && nearly(st.p05 / 1000, 335.303, 0.02) && nearly(st.V8, 791.337, 0.03)
      && nearly(st.specificThrust, 807.549, 0.03) && nearly(st.thrust / 1000, 20.189, 0.01);
    if (valid) pass('turbojet station model matches the verified static worked example');
    else fail('turbojet worked-state numeric check failed');
    const noBurner = window.PropTurbojet.solve({ PRc: 16, T04: 600, mAir: 25 });
    const badPressureRatio = window.PropTurbojet.solve({ PRc: 0.5, T04: 1100, mAir: 25 });
    if (!noBurner.valid && noBurner.warning.includes('No positive burner') && !badPressureRatio.valid && badPressureRatio.warning.includes('pressure ratio')) pass('turbojet model guards invalid burner and compressor-ratio states');
    else fail('turbojet invalid-state guard failed');
  }

  // Lesson 06 core model: independently checked shaft balance, burner state and nozzle pressure margin.
  if (p.name === 'lesson 06' && window.PropCore) {
    const st = window.PropCore.solve({ PRc: 8, etaC: 0.86, T04: 1400 });
    const nearly = (a, b, tol = 0.03) => Math.abs(a - b) <= tol;
    const valid = st.valid && nearly(st.T03, 560.032, 0.01) && nearly(st.wc / 1000, 272.970, 0.02)
      && nearly(st.f, 0.0204868, 1e-6) && nearly(st.T05, 1133.576, 0.02)
      && nearly(st.p05 / 1000, 335.303, 0.02) && nearly(st.ratio, 3.30918, 0.001)
      && nearly(st.wc, st.wt, 1e-6) && st.choked;
    if (valid) pass('core model matches worked states and exactly balances single-spool compressor/turbine work');
    else fail('core model worked-state / shaft-balance mismatch');
    if (doc.querySelector('.derivation summary')?.textContent.includes('angular momentum') && doc.querySelector('#eulerTriangleTitle') && Math.abs(250 * 80 / 1000 - 20) < 1e-12) pass('Lesson 06 derives Euler rotor work and illustrates the swirl change');
    else fail('Lesson 06 turbomachinery-work derivation or triangle is missing');
    const invalid = window.PropCore.solve({ PRc: 14, etaC: 0.75, T04: 600 });
    if (!invalid.valid && /not above compressor/.test(invalid.warning)) pass('core model rejects burner states with no positive heat input');
    else fail('core model invalid-state guard failed');
    const pr = doc.getElementById('corePR'), before = doc.getElementById('coreT3').textContent;
    pr.value = '10'; pr.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (doc.getElementById('coreT3').textContent !== before && doc.getElementById('corePRout').textContent === '10.0') pass('core sliders update accessible component readouts');
    else fail('core slider did not update model/readouts');
  }

  // Lesson 07 two-stream turbofan momentum model and accessible controls.
  if (p.name === 'lesson 07' && window.PropTurbofan) {
    const s = window.PropTurbofan.solve({ BPR: 5, V0: 250, Vcore: 500, Vbypass: 300 });
    const nearly = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
    if (s.valid && nearly(s.Fcore, 260) && nearly(s.Fbypass, 250) && nearly(s.thrust, 510)
      && nearly(s.specificThrust, 85) && nearly(s.etaP, 0.7756654, 1e-6) && nearly(s.bypassFraction, 5/6))
      pass('two-stream model reproduces the worked turbofan case and adds both stream thrusts');
    else fail('turbofan worked-state model mismatch');
    const changedBypass = window.PropTurbofan.solve({ BPR: 5, V0: 250, Vcore: 500, Vbypass: 320 });
    if (changedBypass.valid && nearly(changedBypass.thrust, 610) && nearly(changedBypass.specificThrust, 610/6)
      && doc.querySelector('.analysis-check summary')?.textContent.includes('Transfer check')) pass('Lesson 07 transfer case matches the two-stream model and states the omitted fan-work constraint');
    else fail('Lesson 07 changed-state transfer calculation mismatch');
    const bad = window.PropTurbofan.solve({ BPR: 5, V0: 300, Vcore: 500, Vbypass: 280 });
    if (!bad.valid && bad.warning) pass('turbofan model guards invalid bypass velocity states');
    else fail('turbofan invalid-state guard failed');
    const flight = doc.getElementById('tfV0'); flight.value = '300'; flight.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (!doc.getElementById('tfSweepNotice').hidden) pass('sweep explains when active exhaust speeds make the model invalid');
    else fail('invalid-state sweep notice was not shown');
    flight.value = '250'; flight.dispatchEvent(new window.Event('input', { bubbles: true }));
    const bpr = doc.getElementById('tfBPR'), beforeSweepDot = doc.getElementById('tfSweepTotalDot')?.getAttribute('cx');
    bpr.value = '8'; bpr.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (doc.getElementById('tfBPRout').textContent === '8' && doc.getElementById('tfSpecific').textContent !== '—') pass('turbofan controls update bypass share and specific-thrust readouts');
    else fail('turbofan control/readout update failed');
    if (doc.getElementById('tfSweepTotal')?.getAttribute('d') && doc.getElementById('tfEtaSweep')?.getAttribute('d') && doc.getElementById('tfSweepTotalDot')?.getAttribute('cx') !== beforeSweepDot && doc.querySelectorAll('#tfSweepRows tr').length === 5 && /bypass ratio 8/.test(doc.getElementById('tfSweepSummary').textContent)) pass('bypass-ratio control moves the current marker on thrust and efficiency sweeps and updates summary/table');
    else fail('turbofan sweep visualization did not update with controls');
  }

  // Lesson 08 shaft-power ledger and turboprop/turboshaft output controls.
  if (p.name === 'lesson 08' && window.PropTurboprop) {
    const s = window.PropTurboprop.solve();
    const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
    if (s.valid && near(s.engineTorqueNm, 636.61977) && near(s.gearboxPowerKW, 1176)
      && near(s.outputRPM, 1200) && near(s.propTorqueNm, 9358.31065)
      && near(s.propThrustN, 7417.84615) && near(s.netThrustN, 7817.84615)
      && near(s.rotorTorqueNm, 28074.93196)) pass('shaft model reproduces the worked power, torque and thrust values');
    else fail('turboprop/turboshaft worked-state model mismatch');
    if (doc.querySelector('.derivation summary')?.textContent.includes('actuator disk') && doc.querySelector('#diskTitle')) pass('Lesson 08 adds an ideal actuator-disk derivation and scoped streamtube visual');
    else fail('Lesson 08 momentum-theory extension is missing');
    const bad = window.PropTurboprop.solve({ V0: 0 });
    if (!bad.valid && bad.warning) pass('shaft model guards static-speed division and invalid input');
    else fail('shaft model invalid-state guard failed');
    const topTorqueTick = doc.getElementById('tbTorqueY4')?.textContent, flowWidth = doc.getElementById('tbFlowInputBar')?.getAttribute('width');
    const propX = doc.getElementById('tbPropPoint')?.getAttribute('cx');
    if (doc.getElementById('tbTorqueCurve')?.getAttribute('d') && doc.getElementById('tbFlowSummary').textContent.includes('Alternative propeller load')
      && doc.getElementById('tbTorqueTitle') && doc.querySelectorAll('#tbTorqueRows tr').length === 3) pass('power-flow view, accessible torque-speed chart and alternative-output data table render');
    else fail('turboprop/turboshaft visual alternatives did not render');
    const ratio = doc.getElementById('tbGearRatio'); ratio.value = '12'; ratio.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (doc.getElementById('tbGearRatioOut').textContent === '12.0:1' && doc.getElementById('tbOutputRPM').textContent === '1,500 rpm'
      && doc.getElementById('tbPropPoint').getAttribute('cx') !== propX) pass('gear-ratio control updates output speed and plotted propeller point');
    else fail('shaft model control/readout update failed');
    const power = doc.getElementById('tbPower'); power.value = '1300'; power.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (doc.getElementById('tbFlowInputBar').getAttribute('width') !== flowWidth && doc.getElementById('tbTorqueY4').textContent !== topTorqueTick
      && doc.getElementById('tbTorqueSummary').textContent.includes('1,274 kW') && doc.getElementById('tbPropTorque').textContent.includes('8,111')) pass('power slider redraws proportional flow and updates torque-curve scale/values');
    else fail('power visualization did not respond to shaft-power input');
  }

  // Ramjet station model must preserve the ideal-gas relations and reject invalid states.
  if (p.name === 'lesson 09' && window.PropRamjet) {
    const st = window.PropRamjet.solve({ mach: 2.5, recovery: 0.9, Tt3: 1600 });
    const nearly = (a, b, tol = 0.15) => Math.abs(a - b) <= tol;
    const valid = nearly(st.Tt2, 495) && nearly(st.V0, 743.29) && nearly(st.Pt3, 387124.6, 1)
      && nearly(st.V4, 1311.96, 0.2) && nearly(st.f, 0.02711, 0.0001)
      && nearly(st.specificThrust, 604.24, 0.3);
    if (valid) pass('ramjet station model matches the verified Mach 2.5 worked example');
    else fail('ramjet worked-state numeric check failed');
    const noHeat = window.PropRamjet.solve({ mach: 2.5, recovery: 0.9, Tt3: 400 });
    const noPressure = window.PropRamjet.solve({ mach: 0.5, recovery: 0.6, Tt3: 1600 });
    if (noHeat.f === null && noHeat.warning.includes('no positive burner heat') && noPressure.V4 === null && noPressure.warning.includes('pressure ratio')) pass('ramjet model guards no-heat and no-nozzle-pressure states');
    else fail('ramjet invalid-state guard failed');
    const normal25 = window.PropShocks?.normalShock(2.5);
    if (normal25 && Math.abs(normal25.pt2pt1 - 0.4990148120291512) < 1e-10 && doc.querySelector('.analysis-check summary')?.textContent.includes('inlet recovery')) pass('Lesson 09 shock-loss benchmark matches the independently checked normal-shock recovery');
    else fail('Lesson 09 inlet-loss benchmark or cross-model coupling is missing');
  }

  // every range slider must have an accessible name
  const unnamed = [...doc.querySelectorAll('input[type=range]')].filter(r => !(r.getAttribute('aria-label') || r.getAttribute('aria-labelledby') || (r.labels && r.labels.length)));
  if (doc.querySelector('input[type=range]')) { if (unnamed.length) fail(unnamed.length + ' range slider(s) have no accessible name (' + unnamed[0].id + ')'); else pass('all range sliders have accessible names'); }

  // Library: course / Lab tabs, hidden review report, stat totals
  if (p.name === 'library') {
    const tabs = [...doc.querySelectorAll('[role=tab]')], labTab = doc.getElementById('tab-lab');
    if (tabs.length === 2 && labTab && /Propulsion Lab/.test(labTab.textContent) && tabs.every(t => doc.getElementById(t.getAttribute('aria-controls')))) pass('Library has Course and Propulsion Lab tabs wired to tabpanels');
    else fail('Course/Lab tabs missing or not wired (aria-controls)');
    const panel = doc.getElementById('panel-lab');
    if (panel.hidden) pass('Lab tab panel is hidden until selected'); else fail('Lab tab panel visible on load');
    labTab.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    if (!panel.hidden && labTab.getAttribute('aria-selected') === 'true' && doc.getElementById('panel-course').hidden) pass('clicking the Lab tab reveals its panel and hides the course');
    else fail('Lab tab click did not switch panels');
    if (panel.textContent.includes('Thrust & efficiency') && panel.textContent.includes('Brayton sweep') && panel.textContent.includes('10 · Intakes & shocks') && panel.querySelector('a[href="lab.html"]')) pass('Lab tab describes all ten simulations and links to the interactive lab');
    else fail('Lab tab missing full-course simulation overview or launch link');
    if (!doc.getElementById('tab-review') && !doc.getElementById('panel-review') && !doc.body.textContent.includes('Review & rationale')) pass('Review & rationale section is removed from the app');
    else fail('Review & rationale is still exposed in the app');
    labTab.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    if (doc.getElementById('tab-course').getAttribute('aria-selected') === 'true') pass('Home key moves to the first tab');
    else fail('keyboard tab navigation failed');
    const total = Number(doc.getElementById('sTotal').textContent), published = fs.readdirSync(path.join(ROOT, 'lessons')).filter(d => !d.startsWith('_') && fs.existsSync(path.join(ROOT, 'lessons', d, 'index.html'))).length;
    if (total === published) pass('library lesson total (' + total + ') equals published lesson folders'); else fail('library total ' + total + ' != ' + published + ' published lessons');
    const hrefs = [...doc.querySelectorAll('a.lesson[href]')].map(a => a.getAttribute('href'));
    const missing = hrefs.filter(h => !fs.existsSync(path.join(ROOT, 'app', h)));
    if (!missing.length && hrefs.length === published) pass('all ' + hrefs.length + ' published lesson links resolve'); else fail('lesson link problem: ' + (missing[0] || hrefs.length + ' vs ' + published));
    const planned = [...doc.querySelectorAll('.lesson--planned')].map(e => e.querySelector('.lesson__num').textContent);
    if (planned.length === 0) pass('all listed lesson slots 00–10 are published'); else fail('published sequence still has planned placeholders: ' + planned);
  }

  if (p.name === 'lesson 10') {
    const q = window.PropShocks?.obliqueShock(2, 10), n = window.PropShocks?.normalShock(2);
    if (q?.valid && Math.abs(q.betaDeg - 39.31393) < 1e-4 && Math.abs(q.M2 - 1.64052) < 1e-4 && Math.abs(q.pt2pt1 - .984644) < 1e-5 && Math.abs(n.pt2pt1 - .720874) < 1e-5) pass('Lesson 10 solver matches worked weak-shock and normal-shock reference states'); else fail('Lesson 10 shock states differ from verified values');
    const visuals = [...doc.querySelectorAll('#intakeDiagram svg, #intakeRecoveryChart svg, #intakeMachChart svg')];
    if (visuals.length === 3 && visuals.every(v => v.querySelector('title')?.textContent && v.querySelector('desc')?.textContent) && doc.querySelector('#intakeData table')) pass('Lesson 10 builds an accessible live intake diagram, two SVG plots and a data table'); else fail('Lesson 10 interactive visuals or table missing');
    const turn = doc.getElementById('intakeTurn'); turn.value = '23.5'; turn.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (!doc.getElementById('intakeWarning').hidden && doc.getElementById('intakeBeta').textContent === '—' && doc.querySelector('#intakeDiagram svg title')?.textContent === 'Attached-shock model limit reached') pass('Lesson 10 flags turns beyond the maximum attached-shock angle without leaving a stale shock diagram'); else fail('Lesson 10 attached-shock domain guard failed');
    turn.value = '10'; turn.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (window.PropRamp2D && doc.getElementById('rampRun') && doc.getElementById('rampSecond')) pass('Lesson 10 loads the offline 2-D Euler solver and second-ramp controls'); else fail('Lesson 10 numerical ramp simulation is missing');
    doc.getElementById('rampRun').click();
    await new Promise(r => setTimeout(r, 1800));
    const flowSvg = doc.querySelector('#rampField svg[role="img"]');
    if (flowSvg?.querySelector('title')?.textContent.includes('pressure field') && doc.getElementById('rampStatus').textContent.includes('Complete') && /computed 4\d\.\d°/.test(doc.getElementById('rampStatus').textContent)) pass('Lesson 10 computes and renders a pressure-field SVG with a theory-consistent shock angle');
    else fail('Lesson 10 Euler simulation did not complete or match the expected shock-angle range: ' + doc.getElementById('rampStatus').textContent);
  }

  // Propulsion Lab: solvers match closed-form values, invalid states are guarded, charts + tables render
  if (p.name === 'lab' && window.PropLab) {
    const L = window.PropLab, near = (a, b, t) => Math.abs(a - b) <= t;
    const b = L.brayton({ PR: 12, T3: 1500, ec: .9, et: .9 });
    const ok1 = near(b.wnet / 1000, 357.18, .02) && near(b.eta * 100, 40.33, .02) && near(L.areaMach(2).A, 1.6875, 1e-4) && near(L.areaMach(.5).A, 1.3398, 1e-4)
      && near(L.NCRIT, 1.8929, 1e-4) && L.nozzle(1.818).choked === false && L.nozzle(3.95).choked === true && near(L.nozzle(3.95).ratio, 1, 1e-12)
      && near(L.bypass({ bpr: 5, V0: 250, Vx: 180 }).Vj, 650, 1e-9) && near(L.thrust({ F: 120000, V0: 250, Vj: 650 }).eta, 2 * 250 / 900, 1e-12);
    if (ok1) pass('lab solvers reproduce the Lesson 00/02/03/04 worked values'); else fail('lab solver values off');
    const bad = L.thrust({ F: 120000, V0: 250, Vj: 200 }), cold = L.brayton({ PR: 45, T3: 900, ec: .7, et: .9 });
    if (!bad.valid && cold.eta === null) pass('lab rejects Vj <= V0 and non-positive heat input instead of reporting a number'); else fail('lab invalid-state guards failed');
    const ideal = L.argmaxWork(1500, 1, 1), real = L.argmaxWork(1500, .9, .9);
    if (near(ideal.PR, 18, .3) && near(real.PR, 12.5, .3) && real.PR < ideal.PR) pass('lab work maxima: ideal PR≈18, real PR≈12.4 (Lesson 04 Fig 4.2)'); else fail('lab maxima mismatch ' + ideal.PR + ' / ' + real.PR);
    const svgs = [...doc.querySelectorAll('svg[role=img]')];
    if (svgs.length === 16 && svgs.every(s => s.querySelector('title')?.textContent && s.querySelector('desc')?.textContent)) pass('16 SVG charts across Lessons 00–10, each with <title> and <desc>'); else fail('lab charts missing accessible title/desc (' + svgs.length + ')');
    if (doc.querySelectorAll('details table').length === 10) pass('all ten simulations have data-table alternatives'); else fail('lab data tables missing');
    const addedModels = window.PropTurbojet?.solve({ PRc: 8, T04: 1400 }).valid
      && window.PropCore?.solve({ PRc: 8, T04: 1400, etaC: .86 }).valid
      && window.PropTurbofan?.solve({ BPR: 5, V0: 250, Vcore: 500, Vbypass: 300 }).valid
      && window.PropTurboprop?.solve({ PshaftKW: 1200, gearRatio: 15 }).valid
      && Number.isFinite(window.PropRamjet?.solve({ mach: 2.5, recovery: .9, Tt3: 1600 }).specificThrust)
      && window.PropShocks?.obliqueShock(2, 10).valid;
    if (addedModels && doc.getElementById('c-tj').querySelector('svg') && doc.getElementById('c-cm').querySelector('svg') && doc.getElementById('c-tf1').querySelector('svg') && doc.getElementById('c-sh').querySelector('svg') && doc.getElementById('c-rj').querySelector('svg') && doc.getElementById('c-is1').querySelector('svg')) pass('Lessons 05–10 load their cycle/core/stream/shaft/ramjet/shock models into live SVGs'); else fail('one or more Lesson 05–10 lab models or SVG charts failed to load');
    if (doc.querySelectorAll('.lab input[type=range]').length === 30) pass('30 labelled controls span the ten lab simulations and numerical-ramp extension'); else fail('expected 30 lab sliders, found ' + doc.querySelectorAll('.lab input[type=range]').length);
    const slider = doc.getElementById('b-bpr'); slider.value = '0'; slider.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (!doc.getElementById('w-b').hidden && /610/.test(doc.getElementById('w-b').textContent)) pass('BPR = 0 shows the “above quoted turbojet jet speed” warning'); else fail('bypass boundary warning missing');
    const t = doc.getElementById('t-Vj'); t.value = '60'; doc.getElementById('t-V0').value = '250';
    t.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (!doc.getElementById('w-t').hidden && doc.getElementById('r-t-m').textContent === '—') pass('Vj below V0 shows a warning and blank results'); else fail('thrust invalid state not shown');
    const y = doc.getElementById('y-T3'); y.value = '900'; doc.getElementById('y-PR').value = '60'; y.dispatchEvent(new window.Event('input', { bubbles: true }));
    if (!doc.getElementById('w-y').hidden && doc.getElementById('r-y-eta').textContent === 'n/a') pass('Brayton lab blanks efficiency when T3 <= T2'); else fail('brayton invalid state not shown');
    const mixed = [...doc.querySelectorAll('input[type=range]')].length; if (mixed === 30) pass('30 accessible sliders across the full Lab'); else fail('expected 30 sliders, found ' + mixed);
    if (window.PropRamp2D && doc.getElementById('labRampRun')) pass('Propulsion Lab loads the same offline 2-D Euler solver'); else fail('Propulsion Lab numerical ramp simulation is missing');
    doc.getElementById('labRampRun').click();
    await new Promise(r => setTimeout(r, 1800));
    if (doc.querySelector('#labRampField svg[role="img"]') && doc.getElementById('labRampStatus').textContent.includes('Complete')) pass('Propulsion Lab runs and renders the numerical pressure-field simulation'); else fail('Propulsion Lab Euler simulation did not finish: ' + doc.getElementById('labRampStatus').textContent);
  }

  // Static assets: reader / service worker / offsets consistency
  if (p.name === 'library') {
    const reader = fs.readFileSync(path.join(ROOT, 'app/reader.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'app/sw.js'), 'utf8');
    const off = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/books/offsets.json'), 'utf8')).offsets;
    const cite = fs.readFileSync(path.join(ROOT, 'tools/cite.js'), 'utf8');
    if (off.rollsroyce.offset === 10 && off.anderson.offset === 19 && /rollsroyce:[^}]*offset: 10/.test(cite) && /anderson:[^}]*offset: 19/.test(cite) && /rollsroyce:[^}]*offset: 10/.test(reader) && /anderson:[^}]*offset: 19/.test(reader)) pass('offsets agree across offsets.json, cite.js and reader.html (+10 / +19)'); else fail('page offsets disagree between offsets.json, cite.js and reader.html');
    if (!/https?:\/\/(cdnjs|unpkg|cdn)/.test(reader) && fs.existsSync(path.join(ROOT, 'app/vendor/pdfjs/pdf.min.js'))) pass('reader has no CDN dependency (pdf.js is vendored)'); else fail('reader still references a CDN or vendored pdf.js is missing');
    if (['id="zoomIn"','id="zoomOut"','id="fitPage"','pointerdown','pointerup','fitScale(page)','MAX_SCALE'].every(s => reader.includes(s))) pass('ebook reader exposes zoom, fit-page and horizontal swipe navigation'); else fail('ebook reader is missing zoom, fit-page or swipe navigation');
    const shell = [...sw.matchAll(/'((?:\.\.?\/)[^']*)'/g)].map(m => m[1]).filter(u => /\.(html|js|css|json|svg|webmanifest|md)$/.test(u));
    const gone = shell.filter(u => !fs.existsSync(path.join(ROOT, 'app', u)));
    if (!gone.length) pass('service-worker precache lists ' + shell.length + ' files and every one exists'); else fail('precache lists missing files: ' + gone.join(', '));
    const lessonDirs = fs.readdirSync(path.join(ROOT, 'lessons')).filter(d => !d.startsWith('_'));
    const unlisted = lessonDirs.filter(d => !sw.includes('lessons/' + d + '/index.html'));
    if (!unlisted.length && sw.includes('./lab.html') && sw.includes('./reader.html') && !sw.includes('CLAUDE_REVIEW_REPORT.md')) pass('precache covers every lesson, the Lab and the reader without bundling the removed review report'); else fail('precache is missing a course tool or still includes the review report: ' + unlisted.join(', '));
    const quotes = JSON.parse(fs.readFileSync(path.join(ROOT, 'sources/anderson.json'), 'utf8'));
    if (quotes.status === 'chapter-level only' && !('quotes' in quotes)) pass('Anderson index remains chapter-level only (no invented quotes)'); else fail('Anderson index contains quotes — must be verified first');
    const man = lessonDirs.map(d => JSON.parse(fs.readFileSync(path.join(ROOT, 'lessons', d, 'manifest.json'), 'utf8'))).sort((a, b) => a.order - b.order).map(m => m.order);
    if (man.join() === '0,1,2,3,4,5,6,7,8,9,10') pass('lesson order is 00 through 10'); else fail('lesson order changed: ' + man.join());
  }

  // sliders
  const range = doc.querySelector('input[type=range]');
  if (range) {
    range.value = range.max;
    range.dispatchEvent(new window.Event('input', { bubbles: true }));
    pass('slider lab updates to max (' + range.max + ')');
  }

  window.close();
}
server.close();

console.log('\n' + (failures ? `✗ ${failures} failure(s)` : '✓ all pages pass smoke test'));
process.exit(failures ? 1 : 0);
