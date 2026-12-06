/* Interactive Brayton explorer: linked T-s and p-v diagrams from one state model. */
(function () {
  const G = 1.4, CP = 1005, R = 287, T1 = 288;
  const CP_ENTROPY = G * R / (G - 1);
  const PROCESS = [
    '1 → 2 · Compression: pressure and temperature rise. The ideal reference is isentropic; the real compressor path moves to higher entropy.',
    '2 → 3 · Heat addition: the ideal cycle adds heat at constant pressure. A real combustor has a total-pressure loss, omitted from this baseline model.',
    '3 → 4 · Expansion: the turbine extracts work. The ideal reference is isentropic; the real turbine exhausts at a higher temperature and entropy.',
    '4 → 1 · Heat rejection: the closed-cycle model returns to its starting state at low pressure. An open engine instead exhausts its gas and takes in fresh air.'
  ];
  const state = { PR: 12, T3: 1500, ec: 0.9, et: 0.9 };
  let selectedProcess = 0;

  function solve(s) {
    const k = (G - 1) / G, PR = s.PR, T3 = s.T3;
    const T2i = T1 * Math.pow(PR, k), T2 = T1 + (T2i - T1) / s.ec;
    const T4i = T3 * Math.pow(1 / PR, k), T4 = T3 - s.et * (T3 - T4i);
    const ent = (T, pr) => CP_ENTROPY * Math.log(T / T1) - R * Math.log(pr);
    const s1 = ent(T1, 1), s2 = ent(T2, PR), s3 = ent(T3, PR), s4 = ent(T4, 1);
    const s2i = ent(T2i, PR), s3i = s3, s4i = ent(T4i, 1);
    const samples = 48, path = fn => Array.from({ length: samples + 1 }, (_, i) => fn(i / samples));
    const nc = Math.log(T2 / T1) / Math.log(PR), nt = Math.log(T4 / T3) / Math.log(1 / PR);
    const realPaths = {
      compression: path(f => { const p = Math.pow(PR, f), T = T1 * Math.pow(p, nc); return { s: ent(T, p), T }; }),
      heat: path(f => { const T = T2 + (T3 - T2) * f; return { s: ent(T, PR), T }; }),
      expansion: path(f => { const p = PR * Math.pow(1 / PR, f), T = T3 * Math.pow(p / PR, nt); return { s: ent(T, p), T }; }),
      rejection: path(f => { const T = T4 + (T1 - T4) * f; return { s: ent(T, 1), T }; })
    };
    const idealPaths = {
      compression: path(f => { const p = Math.pow(PR, f), T = T1 * Math.pow(p, k); return { s: ent(T, p), T }; }),
      heat: path(f => { const T = T2i + (T3 - T2i) * f; return { s: ent(T, PR), T }; }),
      expansion: path(f => { const p = PR * Math.pow(1 / PR, f), T = T3 * Math.pow(p / PR, k); return { s: ent(T, p), T }; }),
      rejection: path(f => { const T = T4i + (T1 - T4i) * f; return { s: ent(T, 1), T }; })
    };
    const wc = CP * (T2 - T1), wt = CP * (T3 - T4), qin = CP * (T3 - T2), wnet = wt - wc;
    return { PR, s: [s1, s2, s3, s4], si: [s1, s2i, s3i, s4i], T: [T1, T2, T3, T4], Ti: [T1, T2i, T3, T4i], realPaths, idealPaths, T2i, T4i, wc, wt, qin, wnet, etaTh: qin > 0 ? wnet / qin : null, backs: wc / wt };
  }
  const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  function canvasSize(canvas) {
    const dpr = window.devicePixelRatio || 1, W = canvas.clientWidth || 520, H = Math.round(W / 1.65);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d'); if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    return { ctx, W, H };
  }
  function path(ctx, points, X, Y) {
    if (!points || !points.length) return;
    ctx.beginPath(); ctx.moveTo(X(points[0]), Y(points[0]));
    points.slice(1).forEach(p => ctx.lineTo(X(p), Y(p)));
  }
  function drawAxes(ctx, W, H, xTicks, yTicks, X, Y, xLabel, yLabel, xFormat, yFormat) {
    const l = 42, r = W - 12, t = 12, b = H - 28;
    ctx.strokeStyle = cssVar('--rule', '#d6cfc0'); ctx.lineWidth = .65;
    yTicks.forEach(v => { ctx.beginPath(); ctx.moveTo(l, Y(v)); ctx.lineTo(r, Y(v)); ctx.stroke(); });
    xTicks.forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), t); ctx.lineTo(X(v), b); ctx.stroke(); });
    ctx.strokeStyle = cssVar('--ink-3', '#7c7d83'); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(l, t); ctx.lineTo(l, b); ctx.lineTo(r, b); ctx.stroke();
    ctx.fillStyle = cssVar('--ink-3', '#7c7d83'); ctx.font = '9px ui-monospace,monospace';
    ctx.textAlign = 'right'; yTicks.forEach(v => ctx.fillText(yFormat(v), l - 5, Y(v) + 3));
    ctx.textAlign = 'center'; xTicks.forEach(v => ctx.fillText(xFormat(v), X(v), b + 12));
    ctx.fillStyle = cssVar('--ink-2', '#4a4b50'); ctx.font = '9px ui-monospace,monospace';
    ctx.fillText(xLabel, (l + r) / 2, H - 3);
    ctx.save(); ctx.translate(11, (t + b) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(yLabel, 0, 0); ctx.restore();
  }
  const keys = ['compression', 'heat', 'expansion', 'rejection'];
  function drawTs(canvas, st) {
    if (!canvas) return;
    const size = canvasSize(canvas); if (!size) return;
    const { ctx, W, H } = size, l = 42, r = W - 12, t = 12, b = H - 28;
    const all = [...Object.values(st.realPaths), ...Object.values(st.idealPaths)].flat();
    const sMin = Math.min(0, ...all.map(p => p.s)) - 8, sMax = Math.max(500, ...all.map(p => p.s)) + 8;
    const xTicks = Array.from({length: 6}, (_,i) => sMin + (sMax-sMin)*i/5);
    const Xs = v => l + (v - sMin) / (sMax - sMin) * (r - l);
    const Ys = v => b - (v - 250) / 1750 * (b - t);
    const X = p => Xs(p.s), Y = p => Ys(p.T);
    drawAxes(ctx, W, H, xTicks, [300,700,1100,1500,1900], Xs, Ys, 'entropy s (J kg⁻¹ K⁻¹)', 'temperature T (K)', v => String(Math.round(v)), v => String(v));
    const ideal = st.idealPaths, real = st.realPaths;
    const idealLoop = keys.flatMap((key,i) => i ? ideal[key].slice(1) : ideal[key]);
    path(ctx, idealLoop, X, Y); ctx.closePath(); ctx.fillStyle = 'rgba(31,95,107,.08)'; ctx.fill();
    keys.forEach((key, i) => {
      path(ctx, ideal[key], X, Y); ctx.strokeStyle = i === selectedProcess ? cssVar('--accent','#a63d1f') : 'rgba(90,95,100,.4)'; ctx.lineWidth = i === selectedProcess ? 1.8 : 1; ctx.setLineDash([4,3]); ctx.stroke();
    });
    ctx.setLineDash([]);
    keys.forEach((key, i) => {
      path(ctx, real[key], X, Y); ctx.strokeStyle = i === selectedProcess ? cssVar('--accent','#a63d1f') : 'rgba(31,95,107,.45)'; ctx.lineWidth = i === selectedProcess ? 3 : 1.6; ctx.stroke();
    });
    st.T.forEach((T, i) => {
      const point = { s: st.s[i], T }, x = X(point), y = Y(point);
      ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fillStyle = cssVar('--paper','#f7f4ed'); ctx.fill(); ctx.strokeStyle = cssVar('--ink','#16171a'); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = cssVar('--ink','#16171a'); ctx.font = 'bold 10px ui-monospace,monospace'; ctx.textAlign = i === 1 ? 'right' : 'left'; ctx.fillText(String(i + 1), x + (i === 1 ? -6 : 6), y - 5);
    });
  }
  function pvPaths(st, isIdeal) {
    const PR = st.PR, T2 = isIdeal ? st.Ti[1] : st.T[1], T3 = st.T[2], T4 = isIdeal ? st.Ti[3] : st.T[3];
    const k = (G - 1) / G, mC = isIdeal ? k : Math.log(T2 / T1) / Math.log(PR), mT = isIdeal ? k : Math.log(T4 / T3) / Math.log(1 / PR);
    const seq = (fn, n = 48) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
    const vState = (T,p) => ({ v: T / T1 / p, p });
    return [
      seq(f => { const p = Math.pow(PR,f); return vState(T1*Math.pow(p,mC),p); }),
      seq(f => vState(T2+(T3-T2)*f,PR)),
      seq(f => { const p=PR*Math.pow(1/PR,f); return vState(T3*Math.pow(p/PR,mT),p); }),
      seq(f => vState(T4+(T1-T4)*f,1))
    ];
  }
  function drawPv(canvas, st) {
    if (!canvas) return;
    const size = canvasSize(canvas); if (!size) return;
    const {ctx,W,H}=size,l=42,r=W-12,t=12,b=H-28;
    const vmax=Math.max(5,st.T[2]/T1,st.T[3]/T1)+.15, xticks=Array.from({length:6},(_,i)=>vmax*i/5);
    const Xv=v=>l+Math.max(0,Math.min(vmax,v))/vmax*(r-l), Yp=v=>b-Math.max(0,Math.min(48,v))/48*(b-t);
    const X=p=>Xv(p.v), Y=p=>Yp(p.p);
    drawAxes(ctx,W,H,xticks,[0,12,24,36,48],Xv,Yp,'specific volume v / v₁','pressure p / p₁',v=>v.toFixed(1),v=>String(v));
    const ideal=pvPaths(st,true), real=pvPaths(st,false), accent=cssVar('--accent','#a63d1f'), cool=cssVar('--cool','#1f5f6b');
    const loop=ideal.flatMap((arr,i)=>i?arr.slice(1):arr);
    path(ctx,loop,X,Y); ctx.closePath(); ctx.fillStyle='rgba(31,95,107,.09)'; ctx.fill();
    ideal.forEach((points,i)=>{path(ctx,points,X,Y);ctx.strokeStyle=i===selectedProcess?accent:'rgba(90,95,100,.5)';ctx.lineWidth=i===selectedProcess?1.8:1;ctx.setLineDash([4,3]);ctx.stroke()});ctx.setLineDash([]);
    real.forEach((points,i)=>{path(ctx,points,X,Y);ctx.strokeStyle=i===selectedProcess?accent:cool;ctx.globalAlpha=i===selectedProcess?1:.55;ctx.lineWidth=i===selectedProcess?3:1.6;ctx.stroke()});ctx.globalAlpha=1;
    const states=[real[0][0],real[0][real[0].length-1],real[1][real[1].length-1],real[2][real[2].length-1]];
    states.forEach((p,i)=>{const x=X(p),y=Y(p);ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fillStyle=cssVar('--paper','#f7f4ed');ctx.fill();ctx.strokeStyle=cssVar('--ink','#16171a');ctx.lineWidth=1.1;ctx.stroke();ctx.fillStyle=cssVar('--ink','#16171a');ctx.font='bold 10px ui-monospace,monospace';ctx.textAlign=i===1?'right':'left';ctx.fillText(String(i+1),x+(i===1?-6:6),y-5)});
  }
  function fmt(v,d){return v.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d})}
  function update() {
    const st=solve(state);
    drawTs(document.getElementById('tsCanvas'),st); drawPv(document.getElementById('pvCanvas'),st);
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v};
    set('oPR',state.PR.toFixed(1));set('oT3',fmt(state.T3,0)+' K');set('oT2',fmt(st.T[1],0)+' K');set('oT4',fmt(st.T[3],0)+' K');
    set('oWc',fmt(st.wc/1000,2)+' MJ/kg');set('oWt',fmt(st.wt/1000,2)+' MJ/kg');set('oWn',fmt(st.wnet/1000,2)+' MJ/kg');set('oEta',st.etaTh===null?'n/a':(st.etaTh*100).toFixed(1)+' %');set('oBw',(st.backs*100).toFixed(0)+' %');
    const warn=document.getElementById('backWarn');
    if(warn){const msg=st.qin<=0?'T₃ does not exceed compressor-exit T₂, so this state has no positive combustor heat input in the model; thermal efficiency is not reported.':st.wnet<=0?'Net cycle work is zero or negative: modeled turbine work is insufficient to drive the compressor without external shaft input. This steady balance is not a transient starting model.':'';warn.style.display=msg?'block':'none';warn.textContent=msg;}
    if(window.PropCite)window.PropCite.record('events','ts-lab');
  }
  function chooseProcess(i){selectedProcess=i;document.querySelectorAll('.cycle__step').forEach((btn,j)=>{btn.classList.toggle('is-active',j===i);btn.setAttribute('aria-pressed',j===i?'true':'false')});const explain=document.getElementById('cycleProcessExplain');if(explain)explain.textContent=PROCESS[i];update();}
  function init(){
    if(!document.getElementById('tsCanvas'))return;
    ['PR','T3','ec','et'].forEach(k=>{const el=document.getElementById('in'+k);if(!el)return;el.addEventListener('input',()=>{state[k]=parseFloat(el.value);const lab=document.getElementById('lab'+k);if(lab)lab.textContent=k==='PR'?state[k].toFixed(1):k==='T3'?state[k].toFixed(0)+' K':state[k].toFixed(2);update()})});
    document.querySelectorAll('.cycle__step').forEach((btn,i)=>btn.addEventListener('click',()=>chooseProcess(i)));
    window.addEventListener('resize',update);update();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  window.PropCycle={solve,state,update,chooseProcess,pvPaths};
})();
