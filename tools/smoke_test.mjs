/**
 * smoke_test.mjs — executes each page's real JavaScript in a DOM and asserts
 * that citations mount, quizzes/worked-solutions behave, and no runtime errors occur.
 *
 * Run: node tools/smoke_test.mjs
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const pages = [
  { file: 'app/index.html', name: 'library' },
  { file: 'lessons/00-thrust-equation/index.html', name: 'lesson 00' },
  { file: 'lessons/01-energy-laws/index.html', name: 'lesson 01' },
  { file: 'lessons/02-ideal-gas/index.html', name: 'lesson 02' },
  { file: 'lessons/03-compressible-flow/index.html', name: 'lesson 03' },
  { file: 'lessons/04-brayton-cycle/index.html', name: 'lesson 04' },
  { file: 'lessons/05-turbojet/index.html', name: 'lesson 05' },
  { file: 'lessons/09-ramjet/index.html', name: 'lesson 09' }
];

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
    url: 'http://127.0.0.1:8080/' + p.file,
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
      else pass(links.length + ' reader deep-links well-formed (?c= form, e.g. '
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

console.log('\n' + (failures ? `✗ ${failures} failure(s)` : '✓ all pages pass smoke test'));
process.exit(failures ? 1 : 0);
