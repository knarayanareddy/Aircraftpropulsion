/**
 * render_figs.mjs — rasterise the generated figures so they can be eyeballed.
 * Extracts each <svg> from tools/figures.py's FIG dict and writes PNGs.
 *
 * Run: node tools/render_figs.mjs
 */
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const py = fs.readFileSync('tools/figures.py', 'utf8');
const start = py.indexOf('FIG = {') + 'FIG = '.length;
const end = py.lastIndexOf('}') + 1;
const body = py.slice(start, end);
let FIG;
try {
  FIG = eval('(' + body + ')');
} catch (e) {
  console.error('could not parse FIG:', e.message);
  process.exit(1);
}
const keys = Object.keys(FIG);
console.log('parsed figures:', keys.join(', '));

const outDir = 'docs/figures';
fs.mkdirSync(outDir, { recursive: true });

const CSS = `
  text { font-family: "DejaVu Sans Mono", Menlo, monospace; }
  .lbl { font-size: 9.5px; fill: #4a4b50; }
  .lbl-s { font-size: 8px; fill: #7c7d83; }
  .num { font-size: 10px; fill: #16171a; font-weight: 600; }
  .ttl { font-size: 10px; fill: #16171a; font-weight: 650; }
  .axis { stroke: #7c7d83; stroke-width: .8; fill: none; }
  .grid { stroke: #d6cfc0; stroke-width: .6; fill: none; }
  .curve { stroke: #1f5f6b; stroke-width: 1.8; fill: none; stroke-linejoin: round; stroke-linecap: round; }
  .curve--accent { stroke: #a63d1f; }
  .curve--dash { stroke-dasharray: 3 2.5; }
  .fill-cool { fill: #1f5f6b; fill-opacity: .13; }
  .fill-accent { fill: #a63d1f; fill-opacity: .12; }
  .hair { stroke: #d6cfc0; stroke-width: .7; fill: none; }
  .hair-dash { stroke: #7c7d83; stroke-width: .7; stroke-dasharray: 2.5 2.5; fill: none; }
  .solid { stroke: #4a4b50; stroke-width: 1.1; fill: none; }
  .node { fill: #efeade; stroke: #a63d1f; stroke-width: 1.4; }
  .node--cool { stroke: #1f5f6b; }
  .dot { fill: #a63d1f; }
`;

let n = 0;
for (const [key, fig] of Object.entries(FIG)) {
  if (typeof fig !== 'string') continue;
  const m = fig.match(/<svg[\s\S]*?<\/svg>/);
  if (!m) { console.log('no svg in', key); continue; }
  let svg = m[0];
  // inject css + a paper background
  svg = svg.replace(/(<svg[^>]*>)/, `$1<style>${CSS}</style><rect width="100%" height="100%" fill="#efeade"/>`);
  const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const w = vb ? +vb[1] : 560, h = vb ? +vb[2] : 300;
  fs.mkdirSync('docs/figures/raw', { recursive: true });
  fs.writeFileSync(path.join('docs/figures/raw', key + '.svg'), svg);
  if (!/^\s*<svg/.test(svg)) { console.log('✗ not rooted at <svg>:', key, JSON.stringify(svg.slice(0,60))); continue; }
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: w * 2.6 },
    background: '#efeade',
  });
  const png = resvg.render().asPng();
  const file = path.join(outDir, `${key}.png`);
  fs.writeFileSync(file, png);
  console.log(`✓ ${key.padEnd(16)} ${w}×${h}  ->  ${file}  (${(png.length / 1024).toFixed(0)} KB)`);
  n++;
}
console.log(`\n${n} figures rendered to ${outDir}/`);
