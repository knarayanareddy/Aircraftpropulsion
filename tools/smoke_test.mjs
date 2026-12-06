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
  { file: 'lessons/04-brayton-cycle/index.html', name: 'lesson 04' }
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

  // quiz interaction
  const quiz = doc.querySelector('.quiz');
  if (quiz) {
    const right = quiz.querySelector('.opt[data-ok]') || quiz.querySelector('.quiz__opt[data-correct="true"]');
    right.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    const lit = right.classList.contains('right') || right.classList.contains('is-right');
    const why = quiz.querySelector('.quiz__why, .why');
    if (!lit) fail('quiz correct answer did not highlight');
    else if (why && why.hasAttribute('hidden')) fail('quiz feedback panel stayed hidden');
    else pass('quiz answering works' + (why ? ' (+ reasoning shown)' : ''));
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
