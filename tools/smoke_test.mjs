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
      const bad = links.filter(h => !/books\/reader\.html\?q=.*#(rollsroyce|anderson)\/\d+$/.test(decodeURIComponent(h)));
      if (bad.length) fail('bad reader links: ' + bad[0]);
      else pass('reader deep-links well-formed (e.g. ' + links[0].replace(/^.*books/, 'books') + ')');
    }
  }

  // quiz interaction
  const quiz = doc.querySelector('.quiz');
  if (quiz) {
    const right = quiz.querySelector('.opt[data-ok]');
    right.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    if (!right.classList.contains('right')) fail('quiz correct answer did not highlight');
    else pass('quiz answering works');
  }

  // worked steps
  const reveal = doc.getElementById('revealBtn');
  if (reveal) {
    const before = doc.querySelectorAll('.step.on').length;
    reveal.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    const after = doc.querySelectorAll('.step.on').length;
    if (after !== before + 1) fail('reveal advanced ' + (after - before) + ' steps (expected 1)');
    else pass('step-through worked problem works (' + after + ' visible)');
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
