/* Lesson 10 interactive 2-D intake / attached-oblique-shock visualizer. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const OUT = '#a63d1f', COOL = '#1f5f6b', INK = '#16171a';
  const fmt = (x, n = 2) => Number.isFinite(x) ? Number(x).toFixed(n) : '—';
  function svgEscape(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function renderChart(id, o) {
    const host = $(id); if (!host) return;
    const W = 480, H = 330, l = 60, r = 14, t = 18, b = 54;
    const X = x => l + (x - o.xmin) / (o.xmax - o.xmin) * (W - l - r);
    const Y = y => H - b - (y - o.ymin) / (o.ymax - o.ymin) * (H - t - b);
    const clip = y => Math.max(o.ymin, Math.min(o.ymax, y));
    let svg = '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="'+id+'Title '+id+'Desc"><title id="'+id+'Title">'+svgEscape(o.title)+'</title><desc id="'+id+'Desc">'+svgEscape(o.desc)+'</desc>';
    (o.xticks || []).forEach(x => { const px=X(x); svg += '<line x1="'+px+'" y1="'+t+'" x2="'+px+'" y2="'+(H-b)+'" stroke="#d6cfc0"/><text x="'+px+'" y="'+(H-b+16)+'" text-anchor="middle" fill="#4a4b50" font-size="10">'+svgEscape((o.xfmt || String)(x))+'</text>'; });
    (o.yticks || []).forEach(y => { const py=Y(y); svg += '<line x1="'+l+'" y1="'+py+'" x2="'+(W-r)+'" y2="'+py+'" stroke="#d6cfc0"/><text x="'+(l-7)+'" y="'+(py+4)+'" text-anchor="end" fill="#4a4b50" font-size="10">'+svgEscape((o.yfmt || String)(y))+'</text>'; });
    svg += '<path d="M'+l+' '+t+'V'+(H-b)+'H'+(W-r)+'" fill="none" stroke="#16171a"/><text x="'+((l+W-r)/2)+'" y="'+(H-9)+'" text-anchor="middle" fill="#16171a" font-size="11">'+svgEscape(o.xlabel)+'</text><text transform="translate(15 '+((t+H-b)/2)+') rotate(-90)" text-anchor="middle" fill="#16171a" font-size="11">'+svgEscape(o.ylabel)+'</text>';
    (o.series || []).forEach(series => {
      let d='', pen=false;
      (series.pts || []).forEach(p => { if(p[1] === null || !Number.isFinite(p[1])) { pen=false; return; } d += (pen?'L':'M')+X(p[0]).toFixed(2)+' '+Y(clip(p[1])).toFixed(2); pen=true; });
      svg += '<path d="'+d+'" fill="none" stroke="'+series.color+'" stroke-width="2.5"'+(series.dash?' stroke-dasharray="'+series.dash+'"':'')+'/>';
      if(series.label) { const p=series.pts[Math.min(series.pts.length-1,Math.floor(series.pts.length*(series.lf||.65)))]; if(p&&Number.isFinite(p[1])) svg += '<text x="'+X(p[0])+'" y="'+(Y(clip(p[1]))+(series.ldy||-8))+'" fill="'+series.color+'" font-size="10" font-weight="700">'+svgEscape(series.label)+'</text>'; }
    });
    (o.marks || []).forEach(m => { if(!Number.isFinite(m.y)) return; const x=X(m.x), y=Y(clip(m.y)); svg += m.sq?'<rect x="'+(x-5)+'" y="'+(y-5)+'" width="10" height="10" fill="white" stroke="'+(m.color||'#a63d1f')+'" stroke-width="2"/>':'<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(m.color||'#a63d1f')+'" stroke="white" stroke-width="2"/>'; if(m.label) svg += '<text x="'+Math.min(W-r-64,x+8)+'" y="'+(y-8)+'" fill="#16171a" font-size="10" font-weight="700">'+svgEscape(m.label)+'</text>'; });
    svg += '</svg>'; host.innerHTML=svg;
  }
  function lin(a, b, n) { return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); }
  function renderTable(id, headers, rows) {
    const host=$(id); if(!host)return;
    const table=document.createElement('table'), thead=document.createElement('thead'), tr=document.createElement('tr');
    headers.forEach(text=>{const th=document.createElement('th');th.scope='col';th.textContent=text;tr.appendChild(th);});
    thead.appendChild(tr);table.appendChild(thead);const tbody=document.createElement('tbody');
    rows.forEach(row=>{const line=document.createElement('tr');row.forEach((text,i)=>{const cell=document.createElement(i?'td':'th');if(!i)cell.scope='row';cell.textContent=text;line.appendChild(cell);});tbody.appendChild(line);});
    table.appendChild(tbody);host.replaceChildren(table);
  }
  function diagram(state, M1, theta) {
    const host = $('intakeDiagram'); if (!host) return;
    const valid = state && state.valid;
    const x0 = 138, y0 = 207, cowlY = 48;
    if (!valid) {
      const msg = state?.warning || 'No attached oblique-shock state is available.';
      host.innerHTML = '<svg viewBox="0 0 640 260" role="img" aria-labelledby="intakeSvgTitle intakeSvgDesc"><title id="intakeSvgTitle">Attached-shock model limit reached</title><desc id="intakeSvgDesc">' + svgEscape(msg) + ' The diagram intentionally does not invent a detached-shock solution.</desc><path d="M215 48H615M138 207L570 74" fill="none" stroke="' + INK + '" stroke-width="4"/><path d="M20 130H108" fill="none" stroke="' + COOL + '" stroke-width="2"/><text x="320" y="135" text-anchor="middle" fill="' + OUT + '" font-size="16" font-weight="700">No attached-shock solution</text><text x="320" y="157" text-anchor="middle" fill="' + INK + '" font-size="12">Detached-shock flow is outside this model</text><text x="320" y="247" text-anchor="middle" fill="' + COOL + '" font-size="10">Schematic only · no detached-shock or viscous-flow solution</text></svg>';
      return;
    }
    const beta = state.betaDeg * Math.PI / 180;
    const turn = theta * Math.PI / 180;
    const shockX = x0 + (y0 - cowlY) / Math.tan(beta);
    const rampEndX = Math.min(570, x0 + (y0 - 64) / Math.max(Math.tan(turn), 1e-6));
    const rampEndY = y0 - Math.tan(turn) * (rampEndX - x0);
    const shock = state.noShock ? '' : '<path d="M' + x0 + ' ' + y0 + 'L' + shockX.toFixed(1) + ' ' + cowlY + '" fill="none" stroke="' + OUT + '" stroke-width="4" stroke-dasharray="9 4"/>';
    const region = state.noShock ? '' : '<path d="M' + x0 + ' ' + y0 + 'L' + shockX.toFixed(1) + ' ' + cowlY + 'H615L' + rampEndX.toFixed(1) + ' ' + rampEndY.toFixed(1) + 'Z" fill="#d9e9df" fill-opacity=".72"/>';
    const streamY = [101, 132, 163];
    const streamlines = streamY.map(y => {
      const crossX = state.noShock ? 0 : x0 + (y0 - y) / Math.tan(beta);
      const endX = state.noShock ? 570 : Math.min(590, crossX + 190);
      const endY = state.noShock ? y : y - Math.tan(turn) * (endX - crossX);
      const d = state.noShock ? 'M22 ' + y + 'H' + endX : 'M22 ' + y + 'H' + crossX.toFixed(1) + 'L' + endX.toFixed(1) + ' ' + endY.toFixed(1);
      return '<path d="' + d + '" fill="none" stroke="' + (state.noShock ? COOL : '#397a73') + '" stroke-width="1.6" marker-end="url(#flowArrow)"/><circle cx="' + (state.noShock ? 56 : crossX.toFixed(1)) + '" cy="' + y + '" r="3" fill="' + COOL + '"/>';
    }).join('');
    const desc = state.noShock
      ? 'Zero ramp turn: there is no shock in this ideal model. The three streamlines remain parallel and the Mach number stays ' + fmt(M1, 2) + '.'
      : 'Freestream streamlines approach horizontally at Mach ' + fmt(M1, 2) + ', cross the dashed oblique shock at beta ' + fmt(state.betaDeg, 1) + ' degrees, then turn upward by ' + fmt(theta, 1) + ' degrees. Downstream Mach is ' + fmt(state.M2, 2) + ' and static pressure ratio is ' + fmt(state.p2p1, 2) + '. The shaded region marks the ideal compressed downstream side.';
    host.innerHTML = '<svg viewBox="0 0 640 260" role="img" aria-labelledby="intakeSvgTitle intakeSvgDesc">' +
      '<title id="intakeSvgTitle">Interactive oblique-shock flow visualization</title><desc id="intakeSvgDesc">' + svgEscape(desc) + '</desc>' +
      '<defs><marker id="flowArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="' + COOL + '"/></marker></defs>' +
      region + '<path d="M215 48H615" fill="none" stroke="' + INK + '" stroke-width="3"/><path d="M' + x0 + ' ' + y0 + 'L' + rampEndX.toFixed(1) + ' ' + rampEndY.toFixed(1) + '" fill="none" stroke="' + INK + '" stroke-width="5"/>' + shock + streamlines +
      '<text x="24" y="84" fill="' + COOL + '" font-size="12" font-weight="700">UPSTREAM · M₁ ' + fmt(M1, 2) + '</text>' +
      '<text x="' + (state.noShock ? 300 : Math.min(450, shockX + 18)).toFixed(1) + '" y="' + (state.noShock ? 109 : 70) + '" fill="' + OUT + '" font-size="11" font-weight="700">' + (state.noShock ? 'θ = 0° · no shock' : 'SHOCK · β = ' + fmt(state.betaDeg, 1) + '°') + '</text>' +
      '<text x="405" y="' + (state.noShock ? 180 : 185) + '" fill="' + INK + '" font-size="12" font-weight="700">DOWNSTREAM · M₂ ' + fmt(state.M2, 2) + '</text>' +
      '<text x="405" y="202" fill="' + INK + '" font-size="11">p₂/p₁ = ' + fmt(state.p2p1, 2) + ' · turn θ = ' + fmt(theta, 1) + '°</text>' +
      '<text x="20" y="230" fill="' + COOL + '" font-size="10">Flow direction →</text><text x="320" y="250" text-anchor="middle" fill="' + COOL + '" font-size="10">Idealized 2-D sketch · no cowl contour, boundary layer, bleed, or shock interaction</text></svg>';
  }
  function update() {
    const M1 = +$('intakeMach').value, theta = +$('intakeTurn').value;
    $('intakeMachOut').textContent = fmt(M1, 2); $('intakeTurnOut').textContent = fmt(theta, 1) + '°';
    const s = window.PropShocks.obliqueShock(M1, theta, 1.4, 'weak');
    const normal = window.PropShocks.normalShock(M1, 1.4);
    const warning = $('intakeWarning');
    warning.hidden = s.valid;
    warning.textContent = s.valid ? '' : s.warning + ' A normal-shock benchmark is still shown for comparison.';
    const val = (id, text) => { $(id).textContent = text; };
    val('intakeBeta', s.valid ? fmt(s.betaDeg, 2) + '°' : '—');
    val('intakeMach2', s.valid ? fmt(s.M2, 3) : '—');
    val('intakePressure', s.valid ? fmt(s.p2p1, 3) : '—');
    val('intakeRecovery', s.valid ? fmt(s.pt2pt1 * 100, 2) + '%' : '—');
    val('intakeNormalRecovery', fmt(normal.pt2pt1 * 100, 2) + '%');
    val('intakeMaxTurn', fmt(window.PropShocks.maxDeflection(M1).thetaDeg, 2) + '°');
    diagram(s, M1, theta);
    const maxTurn = Math.max(1, window.PropShocks.maxDeflection(M1).thetaDeg);
    const turns = Array.from({ length: 61 }, (_, i) => maxTurn * i / 60);
    const curveP0 = turns.map(t => { const q = window.PropShocks.obliqueShock(M1, t, 1.4); return [t, q.valid ? q.pt2pt1 : null]; });
    const curveM2 = turns.map(t => { const q = window.PropShocks.obliqueShock(M1, t, 1.4); return [t, q.valid ? q.M2 : null]; });
    const tickTurns = [0, .25, .5, .75, 1].map(x => maxTurn * x);
    const common = { xmin: 0, xmax: maxTurn, xticks: tickTurns, xfmt: x => fmt(x, 1), xlabel: 'flow turn angle θ (degrees)' };
    renderChart('intakeRecoveryChart', {
      ...common, title: 'Total-pressure recovery across a weak oblique shock',
      desc: 'At Mach ' + fmt(M1, 2) + ', total-pressure recovery decreases as ramp turning angle increases. A normal shock at the same upstream Mach recovers ' + fmt(normal.pt2pt1 * 100, 1) + ' percent.',
      ymin: .5, ymax: 1, yticks: [.5, .6, .7, .8, .9, 1], yfmt: x => Math.round(x * 100) + '%',
      ylabel: 'downstream / upstream total pressure',
      series: [{ pts: curveP0, color: COOL, label: 'weak oblique', lf: .45, ldy: -9 }, { pts: turns.map(t => [t, normal.pt2pt1]), color: OUT, dash: '7 4', label: 'normal shock', lf: .72, ldy: 18 }],
      marks: s.valid ? [{ x: theta, y: s.pt2pt1, label: fmt(s.pt2pt1 * 100, 1) + '%' }] : []
    });
    const maxM2 = Math.max(1, M1);
    renderChart('intakeMachChart', {
      ...common, title: 'Downstream Mach number versus intake ramp turn',
      desc: 'The weak attached-shock branch reduces downstream Mach as the flow is turned. At maximum attached turn, the weak and strong solutions meet.',
      ymin: 0, ymax: Math.ceil(maxM2 * 2) / 2, yticks: lin(0, Math.ceil(maxM2 * 2) / 2, 4),
      xlabel: 'flow turn angle θ (degrees)', ylabel: 'downstream Mach number M₂',
      series: [{ pts: curveM2, color: OUT, label: 'M₂', lf: .6 }],
      marks: s.valid ? [{ x: theta, y: s.M2, label: fmt(s.M2, 2) }] : []
    });
    const tableTurns = [0, maxTurn * .2, maxTurn * .4, maxTurn * .6, maxTurn * .8, maxTurn].map(t => {
      const q = window.PropShocks.obliqueShock(M1, t, 1.4);
      return [fmt(t, 1) + '°', q.valid ? fmt(q.betaDeg, 2) + '°' : '—', q.valid ? fmt(q.M2, 3) : '—', q.valid ? fmt(q.p2p1, 3) : '—', q.valid ? fmt(q.pt2pt1 * 100, 2) + '%' : '—'];
    });
    renderTable('intakeData', ['Turn θ', 'Shock β', 'M₂', 'p₂/p₁', 'p₀₂/p₀₁'], tableTurns);
  }
  function init() {
    if (!$('intakeMach')) return;
    $('intakeMach').addEventListener('input', update); $('intakeTurn').addEventListener('input', update); update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
