/* ============================================================================
   quizfigs.js — consequence diagrams for check-yourself questions.
   Each renderer gets (args, <svg viewBox="0 0 320 150">).
   The point is not decoration: the diagram shows what the answer *does*.
   ========================================================================== */
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  function el(svg, tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e);
    return e;
  }
  function text(svg, x, y, s, attrs = {}) {
    const t = el(svg, 'text', Object.assign({ x, y }, attrs));
    t.textContent = s;
    return t;
  }
  const pts = (X, Y, list) => list.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');

  // ---- 1. T-s diagram: shape of the cycle at a given PR ------------------
  function tsCycle(args, svg) {
    const PR = args.PR || 12, T1 = 288, T3 = args.T3 || 1500, G = 1.4, EC = 0.9, ET = 0.9;
    const k = (G - 1) / G, R = 287, CPs = G * R / (G - 1), n = 32;
    const T2i = T1 * Math.pow(PR, k), T2 = T1 + (T2i-T1)/EC;
    const T4i = T3 * Math.pow(PR,-k), T4 = T3 - ET*(T3-T4i);
    const s = (T,p) => CPs*Math.log(T/T1)-R*Math.log(p);
    const s2=s(T2,PR), s3=s(T3,PR), s4=s(T4,1);
    const s2i=s(T2i,PR), s4i=s(T4i,1);
    const smax=Math.max(s3,s4,1)*1.08, tmin=250, tmax=Math.max(1750,T3*1.08);
    const X=v=>32+(v/smax)*272, Y=T=>130-((T-tmin)/(tmax-tmin))*100;
    const line=(arr,col,dash=false)=>el(svg,'polyline',{points:pts(X,Y,arr),fill:'none',style:`stroke:${col};stroke-width:1.6;fill:none${dash?';stroke-dasharray:3 2':''}`});
    const idealComp=Array.from({length:n+1},(_,i)=>[s2i,T1+(T2i-T1)*i/n]);
    const idealHeat=Array.from({length:n+1},(_,i)=>{const T=T2i+(T3-T2i)*i/n;return[s(T,PR),T]});
    const idealExp=Array.from({length:n+1},(_,i)=>[s4i,T3-(T3-T4i)*i/n]);
    const idealReject=Array.from({length:n+1},(_,i)=>{const T=T4i-(T4i-T1)*i/n;return[s(T,1),T]});
    const nc=Math.log(T2/T1)/Math.log(PR), nt=Math.log(T4/T3)/Math.log(1/PR);
    const realComp=Array.from({length:n+1},(_,i)=>{const p=Math.pow(PR,i/n),T=T1*Math.pow(p,nc);return[s(T,p),T]});
    const realHeat=Array.from({length:n+1},(_,i)=>{const T=T2+(T3-T2)*i/n;return[s(T,PR),T]});
    const realExp=Array.from({length:n+1},(_,i)=>{const p=PR*Math.pow(1/PR,i/n),T=T3*Math.pow(p/PR,nt);return[s(T,p),T]});
    const realReject=Array.from({length:n+1},(_,i)=>{const T=T4-(T4-T1)*i/n;return[s(T,1),T]});
    const ideal=idealComp.concat(idealHeat.slice(1),idealExp.slice(1),idealReject.slice(1));
    el(svg,'polygon',{points:pts(X,Y,ideal),stroke:'none',style:'fill:rgba(31,95,107,0.10)'});
    el(svg,'line',{x1:30,y1:134,x2:310,y2:134,style:'stroke:#7c7d83;stroke-width:.8'});
    el(svg,'line',{x1:30,y1:24,x2:30,y2:134,style:'stroke:#7c7d83;stroke-width:.8'});
    text(svg,170,146,'entropy →',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:7px'});
    text(svg,12,80,'T',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:8px'});
    [idealComp,idealHeat,idealExp,idealReject].forEach(a=>line(a,'#b9b1a0',true));
    [realComp,realHeat,realExp,realReject].forEach((a,i)=>line(a,i===1?'#a63d1f':'#1f5f6b'));
    [[0,T1,'1'],[s2,T2,'2'],[s3,T3,'3'],[s4,T4,'4']].forEach(([a,b,l])=>{
      el(svg,'circle',{cx:X(a),cy:Y(b),r:2.5,style:'fill:#efeade;stroke:#a63d1f;stroke-width:1'});
      text(svg,X(a)+4,Y(b)-3,l,{style:'fill:#16171a;font-size:7px;font-weight:600'});
    });
    text(svg,170,15,`PR ${PR.toFixed(1)} · T₃ ${Math.round(T3)} K`,{'text-anchor':'middle',style:'fill:#a63d1f;font-size:7.5px'});
    text(svg,170,24,'real solid · ideal dashed · shade = ideal reversible cycle',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:6.2px'});
  }

  // ---- 2. Area-velocity: which way must the duct go? ---------------------
  function ductShape(args, svg) {
    const M = args.M != null ? args.M : 0.6;
    const accelerating = args.accelerate !== false;
    const supersonic = M > 1;
    // dA/A = (M^2-1) dV/V : accelerating + supersonic => area must grow
    const grows = accelerating ? supersonic : !supersonic;

    const x0 = 58, x1 = 268, mid = 78;
    const hL = 22, hR = grows ? 34 : 13;   // half-heights

    el(svg, 'polygon', {
      points: `${x0},${mid - hL} ${x1},${mid - hR} ${x1},${mid + hR} ${x0},${mid + hL}`,
      style: 'fill:rgba(31,95,107,0.12);stroke:#1f5f6b;stroke-width:1.8'
    });
    // flow arrow
    el(svg, 'line', { x1: 40, y1: mid, x2: 54, y2: mid, style: 'stroke:#7c7d83;stroke-width:1' });
    el(svg, 'polygon', { points: `54,${mid} 48,${mid - 3} 48,${mid + 3}`, style: 'fill:#7c7d83' });

    text(svg, 160, 20, 'M = ' + M.toFixed(1) + ' · ' + (accelerating ? 'accelerating' : 'diffusing'),
      { 'text-anchor': 'middle', style: 'fill:#1f5f6b;font-size:9px;font-weight:600' });
    text(svg, 160, 136, grows ? 'area must INCREASE' : 'area must DECREASE',
      { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:9px;font-weight:600' });
    text(svg, 160, 148, grows ? 'a diverging duct' : 'a converging duct',
      { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
  }

  // ---- 3. Jet plume: same thrust, different exhaust ----------------------
  function jetPlume(args, svg) {
    const fast = args.fast !== false;
    const R = fast ? 6 : 18;
    const L = fast ? 150 : 78;

    // engine body
    el(svg, 'rect', { x: 30, y: 75 - 15, width: 40, height: 30, rx: 2,
      style: 'fill:#efeade;stroke:#16171a;stroke-width:1' });
    text(svg, 50, 79, 'core', { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:7px' });

    // plume: spreads as it mixes out
    el(svg, 'polygon', {
      points: `70,${75 - R} ${70 + L},${75 - R * 1.55} ${70 + L},${75 + R * 1.55} 70,${75 + R}`,
      style: `fill:${fast ? 'rgba(166,61,31,0.18)' : 'rgba(31,95,107,0.18)'};stroke:${fast ? '#a63d1f' : '#1f5f6b'};stroke-width:1.4`
    });

    text(svg, 160, 22, fast ? 'small mass, high Vj' : 'large mass, low Vj',
      { 'text-anchor': 'middle', style: 'fill:#16171a;font-size:8px;font-weight:600' });
    text(svg, 160, 132, fast ? 'Vj / V0 large → low ηp' : 'Vj / V0 ≈ 1 → high ηp',
      { 'text-anchor': 'middle', style: `fill:${fast ? '#a63d1f' : '#3f6b3a'};font-size:8.5px;font-weight:600` });
    text(svg, 160, 122, 'same thrust F = ṁ(Vj − V0)',
      { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
  }

  // ---- 4. Surge margin: is the operating point inside the map? -----------
  function surgeMargin(args, svg) {
    const bad = args.shift < 0;

    el(svg, 'line', { x1: 34, y1: 130, x2: 308, y2: 130, style: 'stroke:#7c7d83;stroke-width:.8' });
    el(svg, 'line', { x1: 34, y1: 22, x2: 34, y2: 130, style: 'stroke:#7c7d83;stroke-width:.8' });
    text(svg, 12, 78, 'PR', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    text(svg, 175, 143, 'corrected mass flow', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });

    // speed lines: near-vertical at low flow, then flat, then falling off
    const lines = [
      { y: 40, x0: 74, peak: 122, end: 232 },
      { y: 76, x0: 68, peak: 124, end: 244 },
      { y: 112, x0: 62, peak: 126, end: 256 }
    ];
    lines.forEach(L => {
      el(svg, 'polyline', {
        points: `${L.x0},${L.y} ${L.peak},${L.y + 2} ${L.end},${L.y + 26}`,
        style: 'stroke:#1f5f6b;stroke-width:1.5;fill:none'
      });
    });
    // surge line: bows LEFT as pressure ratio rises, as real maps do
    el(svg, 'polyline', {
      points: '62,112 66,76 78,40',
      style: 'stroke:#a63d1f;stroke-width:1.8;fill:none;stroke-dasharray:4 2'
    });
    text(svg, 96, 34, 'surge line', { style: 'fill:#a63d1f;font-size:7.5px' });

    if (bad) {
      el(svg, 'circle', { cx: 52, cy: 74, r: 5, style: 'fill:#a63d1f' });
      text(svg, 52, 60, 'stalled', { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px;font-weight:600' });
      text(svg, 175, 14, 'left of the surge line → rotating stall',
        { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px' });
    } else {
      el(svg, 'circle', { cx: 150, cy: 84, r: 5, style: 'fill:#3f6b3a' });
      text(svg, 160, 80, 'operating point', { style: 'fill:#3f6b3a;font-size:8px' });
      text(svg, 175, 14, 'inside the map → stable running',
        { 'text-anchor': 'middle', style: 'fill:#3f6b3a;font-size:7.5px' });
    }
  }

  window.QUIZ_FIGURES = { tsCycle, ductShape, jetPlume, surgeMargin };
})();

/* ---- extra renderers appended: misconception frames + compressor work ---- */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(svg, tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e); return e;
  }
  function tx(svg, x, y, s, attrs = {}) {
    const t = el(svg, 'text', Object.assign({ x, y }, attrs));
    t.textContent = s; return t;
  }
  function arrow(svg, x1, y1, x2, y2, col, w) {
    el(svg, 'line', { x1, y1, x2, y2, style: `stroke:${col};stroke-width:${w};fill:none` });
    const a = Math.atan2(y2 - y1, x2 - x1), L = 9;
    el(svg, 'polygon', {
      points: `${x2},${y2} ${x2 - L * Math.cos(a - 0.42)},${y2 - L * Math.sin(a - 0.42)} ${x2 - L * Math.cos(a + 0.42)},${y2 - L * Math.sin(a + 0.42)}`,
      style: `fill:${col}`
    });
  }

  // --- lesson 01 Q1/Q3: compressor work vs pressure ratio ---
  // mode: "eta" (efficiency vs PR, the ideal curve + the real one), "work" (wc vs PR)
  function compWork(args, svg) {
    const mode = args.mode || 'eta';
    const k = 0.4 / 1.4, T1 = 288, cp = 1005;
    const X = pr => 40 + ((pr - 2) / 38) * 258;
    if (mode === 'work') {
      const Y = w => 122 - (w / 700) * 88;
      el(svg, 'line', { x1: 36, y1: 124, x2: 306, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
      el(svg, 'line', { x1: 36, y1: 22, x2: 36, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
      const pts = [];
      for (let pr = 2; pr <= 40; pr += 1) {
        const wc = cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000;
        pts.push(`${X(pr).toFixed(1)},${Y(wc).toFixed(1)}`);
      }
      el(svg, 'polyline', { points: pts.join(' '), style: 'stroke:#a63d1f;stroke-width:1.9;fill:none' });
      tx(svg, 168, 16, 'compressor work rises with PR', { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px' });
      tx(svg, 168, 140, 'pressure ratio →', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
      tx(svg, 14, 74, 'w c', { style: 'fill:#7c7d83;font-size:7px' });
      const pr = args.PR || 12;
      el(svg, 'circle', { cx: X(pr), cy: Y(cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000), r: 4, style: 'fill:#16171a' });
      tx(svg, X(pr) + 7, Y(cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000) + 3,
        Math.round(cp * (T1 * Math.pow(pr, k) - T1) / 0.9 / 1000) + ' kJ/kg',
        { style: 'fill:#16171a;font-size:7px' });
    } else {
      const T2i = Number(args.T2i || 586), T2 = Number(args.T2 || 620);
      const idealRise = T2i - T1, realRise = T2 - T1;
      const eta = idealRise / realRise;
      const base=112, scale=66/realRise, bars=[idealRise,realRise], xs=[92,194];
      el(svg,'line',{x1:52,y1:113,x2:270,y2:113,style:'stroke:#7c7d83;stroke-width:.8'});
      bars.forEach((v,i)=>{
        const h=v*scale,y=base-h,col=i?'#a63d1f':'#1f5f6b';
        el(svg,'rect',{x:xs[i],y,width:44,height:h,style:`fill:${col}22;stroke:${col};stroke-width:1`});
        tx(svg,xs[i]+22,y-4,`${v.toFixed(0)} K rise`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
        tx(svg,xs[i]+22,127,i?'real':'isentropic',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:7px'});
      });
      tx(svg,160,16,`compressor efficiency ηc = ΔTideal/ΔTreal = ${eta.toFixed(3)}`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
      tx(svg,160,143,`T₁ ${T1} K · T₂i ${T2i} K · T₂ ${T2} K`,{'text-anchor':'middle',style:'fill:#7c7d83;font-size:6.5px'});
    }
  }

  // --- lesson 01 Q2: constant pressure vs constant volume ---
  function heatPath(args, svg) {
    const cv = args.cv === true;
    el(svg, 'line', { x1: 34, y1: 124, x2: 306, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
    el(svg, 'line', { x1: 34, y1: 22, x2: 34, y2: 124, style: 'stroke:#7c7d83;stroke-width:.8' });
    tx(svg, 14, 74, 'p', { style: 'fill:#7c7d83;font-size:8px' });

    if (cv) {
      // Otto: heat added at constant volume = vertical line, pressure climbs
      const barX = 110;
      el(svg, 'line', { x1: barX, y1: 111, x2: barX, y2: 44, style: 'stroke:#a63d1f;stroke-width:2.4' });
      arrow(svg, barX, 100, barX, 58, '#a63d1f', 2.4);
      tx(svg, barX + 8, 68, 'pressure climbs', { style: 'fill:#a63d1f;font-size:7px' });
      tx(svg, barX + 8, 80, 'volume fixed', { style: 'fill:#7c7d83;font-size:7px' });
      tx(svg, 168, 24, 'constant volume = piston engine', { 'text-anchor': 'middle', style: 'fill:#a63d1f;font-size:7.5px;font-weight:600' });
      tx(svg, 168, 136, 'Otto cycle — not a gas turbine', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    } else {
      // Brayton: heat at constant pressure = horizontal line, gas expands
      const barY = 62;
      el(svg, 'line', { x1: 62, y1: barY, x2: 262, y2: barY, style: 'stroke:#1f5f6b;stroke-width:2.4' });
      arrow(svg, 150, barY, 212, barY, '#1f5f6b', 2.4);
      tx(svg, 162, barY + 13, 'pressure constant, gas expands', { 'text-anchor': 'middle', style: 'fill:#1f5f6b;font-size:7px' });
      tx(svg, 168, 24, 'constant pressure = gas turbine', { 'text-anchor': 'middle', style: 'fill:#1f5f6b;font-size:7.5px;font-weight:600' });
      tx(svg, 168, 136, 'Brayton cycle — an open duct, not a cylinder', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:7px' });
    }
  }

  // --- lesson 02 Q1: duct geometry, tiny version with numbers ---
  function ductNum(args, svg) {
    const v1 = args.v1 || 100, v2 = args.v2 || 150, narrow = args.narrow !== false;
    const x0 = 70, x1 = 250, mid = 76;
    const hL = 26, hR = narrow ? 16 : 38;
    el(svg, 'polygon', {
      points: `${x0},${mid - hL} ${x1},${mid - hR} ${x1},${mid + hR} ${x0},${mid + hL}`,
      style: 'fill:rgba(31,95,107,0.12);stroke:#1f5f6b;stroke-width:1.8'
    });
    tx(svg, 56, 60, v1 + ' m/s', { 'text-anchor': 'end', style: 'fill:#16171a;font-size:7.5px' });
    tx(svg, 262, 60, v2 + ' m/s', { 'text-anchor': 'start', style: 'fill:#16171a;font-size:7.5px' });
    tx(svg, 160, 20, 'M ≈ 0.3 → 0.44  (subsonic)', { 'text-anchor': 'middle', style: 'fill:#7c7d83;font-size:8px' });
    tx(svg, 160, 132, narrow ? 'converging: A falls, V rises' : 'diverging: would decelerate subsonic flow',
      { 'text-anchor': 'middle', style: `fill:${narrow ? '#3f6b3a' : '#a63d1f'};font-size:8px;font-weight:600` });
  }

  // --- lesson 02 Q3: density with altitude ---
  function lapseBars(args, svg) {
    const rho0 = 1.2256, rho1 = 22632 / (287 * 216.65);
    const X = [62, 144], base=112, hmax=82;
    const vals=[rho0,rho1];
    tx(svg,160,18,'illustrative density inputs',{ 'text-anchor':'middle',style:'fill:#16171a;font-size:8px;font-weight:600'});
    el(svg,'line',{x1:40,y1:112,x2:220,y2:112,style:'stroke:#7c7d83;stroke-width:.8'});
    vals.forEach((rho,i)=>{
      const hh=rho/rho0*hmax, col=i?'#1f5f6b':'#a63d1f';
      el(svg,'rect',{x:X[i],y:base-hh,width:44,height:hh,style:`fill:${col}22;stroke:${col};stroke-width:1.3`});
      tx(svg,X[i]+22,base+11,i?'state B':'state A',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:6.5px'});
      tx(svg,X[i]+22,base-hh-4,`${rho.toFixed(3)} kg/m³`,{'text-anchor':'middle',style:`fill:${col};font-size:7px`});
    });
    tx(svg,252,48,'same A and V',{ 'text-anchor':'middle',style:'fill:#16171a;font-size:6.7px'});
    tx(svg,252,60,'ṁ ratio = ρB/ρA',{ 'text-anchor':'middle',style:'fill:#16171a;font-size:6.7px'});
    tx(svg,252,74,`${(rho1/rho0).toFixed(2)} in this model`,{'text-anchor':'middle',style:'fill:#a63d1f;font-size:6.7px'});
    tx(svg,160,136,'fixed-area, fixed-speed continuity comparison',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:7px'});
  }

  const add = { compWork, heatPath, ductNum, lapseBars };
  window.QUIZ_FIGURES = Object.assign(window.QUIZ_FIGURES || {}, add);
})();

/* ---- model-based quantitative diagrams (units and parameters explicit) ---- */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(svg, tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e); return e;
  }
  function tx(svg, x, y, s, attrs = {}) {
    const n = el(svg, 'text', Object.assign({ x, y }, attrs));
    n.textContent = s; return n;
  }
  const lineStyle = 'stroke:#7c7d83;stroke-width:.8;fill:none';
  const path = (svg, points, style) => el(svg, 'polyline', { points: points.map(p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), style });

  function workBalance(args, svg) {
    const PR0 = Number(args.PR || 12), T3 = Number(args.T3 || 1500);
    const ec = Number(args.ec || 0.9), et = Number(args.et || 0.9);
    const g=1.4, k=(g-1)/g, cp=1005, T1=288;
    const wc = pr => cp*T1*(Math.pow(pr,k)-1)/ec/1000;
    const wt = pr => et*cp*T3*(1-Math.pow(pr,-k))/1000;
    const net = pr => wt(pr)-wc(pr);
    const X=pr=>34+(pr-1)/49*276, Y=w=>122-w/1000*88;
    el(svg,'line',{x1:34,y1:124,x2:310,y2:124,style:lineStyle});
    el(svg,'line',{x1:34,y1:24,x2:34,y2:124,style:lineStyle});
    path(svg,Array.from({length:50},(_,i)=>{const x=1+i;return [X(x),Y(wc(x))]}),'stroke:#1f5f6b;stroke-width:1.7;fill:none');
    path(svg,Array.from({length:50},(_,i)=>{const x=1+i;return [X(x),Y(wt(x))]}),'stroke:#a63d1f;stroke-width:1.7;fill:none');
    tx(svg,10,74,'kJ/kg',{style:'fill:#7c7d83;font-size:6px'});
    tx(svg,42,34,'compressor work  w_c',{style:'fill:#1f5f6b;font-size:7px'});
    tx(svg,42,45,'turbine work  w_t',{style:'fill:#a63d1f;font-size:7px'});
    tx(svg,171,143,'pressure ratio →',{ 'text-anchor':'middle',style:'fill:#7c7d83;font-size:7px'});
    const yy=Y(Math.max(0,Math.min(900, (wc(PR0)+wt(PR0))/2)));
    el(svg,'line',{x1:X(PR0),y1:24,x2:X(PR0),y2:124,style:'stroke:#16171a;stroke-width:.8;stroke-dasharray:2 2'});
    el(svg,'circle',{cx:X(PR0),cy:Y(wc(PR0)),r:3.2,style:'fill:#1f5f6b'});
    el(svg,'circle',{cx:X(PR0),cy:Y(wt(PR0)),r:3.2,style:'fill:#a63d1f'});
    tx(svg, X(PR0)+5, yy, `PR ${PR0} · net ${net(PR0).toFixed(0)} kJ/kg`,{style:'fill:#16171a;font-size:6.5px'});
    tx(svg,170,16,`T₃ ${T3} K · ηc ${ec.toFixed(2)} · ηt ${et.toFixed(2)}`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
  }

  function lightUp(args, svg) {
    const PR=Number(args.PR||12), T3=Number(args.T3||600), ec=Number(args.ec||.9), et=Number(args.et||.9);
    const g=1.4,k=(g-1)/g,cp=1005,T1=288;
    const wc=cp*T1*(Math.pow(PR,k)-1)/ec/1000;
    const factor=et*cp*(1-Math.pow(PR,-k))/1000;
    const Tcrit=wc/factor;
    const wn=T=>factor*T-wc;
    const X=T=>38+(T-500)/1100*270, Y=w=>106-(w+130)/100*74;
    el(svg,'line',{x1:38,y1:108,x2:308,y2:108,style:lineStyle});
    el(svg,'line',{x1:38,y1:25,x2:38,y2:108,style:lineStyle});
    const pts=[]; for(let T=500;T<=1600;T+=10) pts.push([X(T),Y(wn(T))]);
    path(svg,pts,'stroke:#1f5f6b;stroke-width:1.8;fill:none');
    el(svg,'line',{x1:38,y1:Y(0),x2:308,y2:Y(0),style:'stroke:#a63d1f;stroke-width:1;stroke-dasharray:3 2'});
    el(svg,'line',{x1:X(Tcrit),y1:25,x2:X(Tcrit),y2:108,style:'stroke:#a63d1f;stroke-width:1;stroke-dasharray:2 2'});
    el(svg,'circle',{cx:X(T3),cy:Y(wn(T3)),r:4,style:`fill:${wn(T3)>=0?'#3f6b3a':'#a63d1f'}`});
    tx(svg,172,17,`PR ${PR} · net work crosses zero at ${Tcrit.toFixed(0)} K`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
    tx(svg,173,143,`T₃ (K) · selected ${T3} K: ${wn(T3)>=0?'+':''}${wn(T3).toFixed(1)} kJ/kg`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
  }

  function compressorEta(args, svg) {
    const eta=Number(args.eta||.88), T1=Number(args.T1||288), PR=Number(args.PR||12), g=1.4;
    const T2i=T1*Math.pow(PR,(g-1)/g), T2=T1+(T2i-T1)/eta;
    const vals=[T2i-T1,T2-T1], max=Math.max(vals[1]*1.17,300);
    const x=[92,194], base=113, scale=70/max;
    el(svg,'line',{x1:52,y1:113,x2:270,y2:113,style:lineStyle});
    vals.forEach((v,i)=>{
      const y=base-v*scale;
      el(svg,'rect',{x:x[i],y,width:45,height:v*scale,style:`fill:${i?'rgba(166,61,31,.25)':'rgba(31,95,107,.22)'};stroke:${i?'#a63d1f':'#1f5f6b'};stroke-width:1`});
      tx(svg,x[i]+22,y-4,`${v.toFixed(0)} K`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
      tx(svg,x[i]+22,127,i?'real rise':'ideal rise',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:7px'});
    });
    tx(svg,160,17,`compressor ηc = ${eta.toFixed(2)} · PR ${PR}`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
    tx(svg,160,144,`T₂i ${T2i.toFixed(1)} K · T₂ ${T2.toFixed(1)} K`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
  }

  function realVsIdeal(args, svg) {
    const PR0=Number(args.PR||30), T3=Number(args.T3||1500), eta=Number(args.eta||.9);
    const g=1.4,k=(g-1)/g,cp=1005,T1=288;
    const eff=pr=>{
      const T2i=T1*Math.pow(pr,k), T2=T1+(T2i-T1)/eta;
      const wt=eta*cp*T3*(1-Math.pow(pr,-k));
      const wc=cp*(T2-T1);
      return 100*(wt-wc)/(cp*(T3-T2));
    };
    const ideal=pr=>100*(1-Math.pow(pr,-k));
    const X=pr=>34+(pr-4)/56*276, Y=e=>119-e/75*90;
    el(svg,'line',{x1:34,y1:121,x2:310,y2:121,style:lineStyle});
    el(svg,'line',{x1:34,y1:25,x2:34,y2:121,style:lineStyle});
    path(svg,Array.from({length:57},(_,i)=>{const p=4+i;return[X(p),Y(ideal(p))]}),'stroke:#b9b1a0;stroke-width:1.5;stroke-dasharray:3 2;fill:none');
    path(svg,Array.from({length:57},(_,i)=>{const p=4+i;return[X(p),Y(eff(p))]}),'stroke:#1f5f6b;stroke-width:1.8;fill:none');
    el(svg,'line',{x1:X(PR0),y1:25,x2:X(PR0),y2:121,style:'stroke:#a63d1f;stroke-width:.9;stroke-dasharray:2 2'});
    el(svg,'circle',{cx:X(PR0),cy:Y(eff(PR0)),r:3.5,style:'fill:#a63d1f'});
    tx(svg,160,16,`T₃ ${T3} K · ηc = ηt = ${eta.toFixed(2)}`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
    tx(svg,160,140,`PR ${PR0}: ideal ${ideal(PR0).toFixed(1)}% · real ${eff(PR0).toFixed(1)}%`,{'text-anchor':'middle',style:'fill:#16171a;font-size:7px'});
    tx(svg,166,146,'pressure ratio →',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:6.5px'});
  }

  window.QUIZ_FIGURES = Object.assign(window.QUIZ_FIGURES || {}, {
    workBalance, lightUp, compressorEta, realVsIdeal
  });
})();

/* ---- lesson 03: the picked hypothesis against the thermodynamic relation ---- */
(function () {
  const NS='http://www.w3.org/2000/svg';
  function el(svg,tag,a){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);svg.appendChild(e);return e;}
  function tx(svg,x,y,s,a={}){const e=el(svg,'text',Object.assign({x,y},a));e.textContent=s;return e;}
  function soundTemp(args,svg){
    const model=args.model||'temperature', X=T=>42+(T-180)/180*240, Y=a=>118-(a-250)/130*82;
    el(svg,'line',{x1:40,y1:121,x2:290,y2:121,style:'stroke:#7c7d83;stroke-width:.8'});
    el(svg,'line',{x1:40,y1:25,x2:40,y2:121,style:'stroke:#7c7d83;stroke-width:.8'});
    const pts=[];for(let T=180;T<=360;T+=3)pts.push(`${X(T).toFixed(1)},${Y(Math.sqrt(1.4*287*T)).toFixed(1)}`);
    el(svg,'polyline',{points:pts.join(' '),style:'stroke:#1f5f6b;stroke-width:1.8;fill:none'});
    const a=Math.sqrt(1.4*287*288), x=X(288), y=Y(a);
    el(svg,'circle',{cx:x,cy:y,r:4,style:'fill:#a63d1f'});
    tx(svg,x+5,y-5,`288 K → ${a.toFixed(1)} m/s`,{style:'fill:#16171a;font-size:6.5px'});
    tx(svg,164,18,'a = √(γRT): actual relation',{ 'text-anchor':'middle',style:'fill:#1f5f6b;font-size:7.5px'});
    let msg=model==='pressure'?'picked: pressure (but p cancels)':model==='mass'?'picked: mass flow (not a state property)':'picked: temperature';
    tx(svg,164,141,msg,{'text-anchor':'middle',style:`fill:${model==='temperature'?'#3f6b3a':'#a63d1f'};font-size:7px`});
    tx(svg,164,151,'T (K) →',{ 'text-anchor':'middle',style:'fill:#7c7d83;font-size:6px'});
  }
  function stagnation(args,svg){
    const model=args.model||'1.2', candidate=model==='equal'?1:model==='double'?2:1.2;
    const X=M=>42+M/2.5*240,Y=r=>118-(r-1)/1.5*82;
    el(svg,'line',{x1:40,y1:121,x2:290,y2:121,style:'stroke:#7c7d83;stroke-width:.8'});
    el(svg,'line',{x1:40,y1:25,x2:40,y2:121,style:'stroke:#7c7d83;stroke-width:.8'});
    const pts=[];for(let i=0;i<=100;i++){const M=i*.025;pts.push(`${X(M).toFixed(1)},${Y(1+.2*M*M).toFixed(1)}`)}
    el(svg,'polyline',{points:pts.join(' '),style:'stroke:#1f5f6b;stroke-width:1.8;fill:none'});
    el(svg,'line',{x1:X(0),y1:Y(candidate),x2:X(2.5),y2:Y(candidate),style:'stroke:#a63d1f;stroke-width:1;stroke-dasharray:3 2'});
    el(svg,'circle',{cx:X(1),cy:Y(1.2),r:4,style:'fill:#3f6b3a'});
    tx(svg,X(1)+6,Y(1.2)-4,'M=1: 1.20',{style:'fill:#3f6b3a;font-size:6.5px'});
    tx(svg,164,17,'T₀/T = 1 + 0.2M² (air)',{'text-anchor':'middle',style:'fill:#1f5f6b;font-size:7.3px'});
    tx(svg,164,141,`picked claim: ratio ${candidate.toFixed(1)} · physical at M=1: 1.2`,{'text-anchor':'middle',style:`fill:${candidate===1.2?'#3f6b3a':'#a63d1f'};font-size:6.6px`});
    tx(svg,164,151,'Mach number →',{'text-anchor':'middle',style:'fill:#7c7d83;font-size:6px'});
  }
  window.QUIZ_FIGURES=Object.assign(window.QUIZ_FIGURES||{},{soundTemp,stagnation});
})();
