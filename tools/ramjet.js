/* Simple, transparent ramjet cycle model for the Lesson 05 concept explorer. */
(function () {
  const G=1.4,R=287,CP=1005,TINF=220,PINF=26500,Q=43e6,ETA_B=.99,SIGMA_B=.95;
  const K=(G-1)/G, KT=(G-1)/2, state={mach:2.5,recovery:.9,Tt3:1600};
  function solve(s){
    const a=Math.sqrt(G*R*TINF),V0=s.mach*a,tau=1+KT*s.mach*s.mach;
    const Tt2=TINF*tau,Pt0=PINF*Math.pow(tau,G/(G-1)),Pt2=s.recovery*Pt0,Pt3=SIGMA_B*Pt2;
    const out={mach:s.mach,V0,Tt2,Pt0,Pt2,Pt3,Tt3:s.Tt3,sigmaD:s.recovery,sigmaB:SIGMA_B,V4:null,T4:null,f:null,specificThrust:null,warning:''};
    if(s.Tt3<=Tt2){out.warning='Tₜ₃ does not exceed diffuser-exit Tₜ₂: this state has no positive burner heat addition in the model.';return out;}
    const denom=ETA_B*Q-CP*s.Tt3;
    if(denom<=0){out.warning='The selected combustor temperature makes the simplified fuel-ratio denominator non-positive; no physical fuel-air ratio is reported.';return out;}
    if(Pt3<=PINF){out.warning='No total-pressure ratio remains above ambient after inlet and burner losses, so the assumed adapted-nozzle expansion is unavailable.';return out;}
    const T4=s.Tt3*Math.pow(PINF/Pt3,K),V4=Math.sqrt(Math.max(0,2*CP*(s.Tt3-T4)));
    const f=CP*(s.Tt3-Tt2)/denom,specificThrust=(1+f)*V4-V0;
    Object.assign(out,{T4,V4,f,specificThrust});
    if(specificThrust<0)out.warning='The calculated specific thrust is negative for this chosen state under the adapted-nozzle model; this is a steady idealized balance, not an operability prediction.';
    return out;
  }
  const css=(v,f)=>getComputedStyle(document.documentElement).getPropertyValue(v).trim()||f;
  function draw(canvas,selected){
    if(!canvas)return;const W=canvas.clientWidth||560,H=Math.round(W/1.75),dpr=window.devicePixelRatio||1;
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);const c=canvas.getContext('2d');if(!c)return;
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    const samples=110,values=Array.from({length:samples+1},(_,i)=>{const mach=.5+4.5*i/samples;const r=solve({mach,recovery:state.recovery,Tt3:state.Tt3});return {mach,value:r.specificThrust}}).filter(p=>Number.isFinite(p.value));
    const vmin=Math.min(0,...values.map(p=>p.value)),vmax=Math.max(200,...values.map(p=>p.value)),pad=(vmax-vmin)*.1||20,ymin=vmin-pad,ymax=vmax+pad;
    const l=48,r=W-12,t=16,b=H-33,X=x=>l+(x-.5)/4.5*(r-l),Y=y=>b-(y-ymin)/(ymax-ymin)*(b-t);
    const grid=css('--rule','#d6cfc0'),ink3=css('--ink-3','#7c7d83'),accent=css('--accent','#a63d1f'),cool=css('--cool','#1f5f6b'),ink=css('--ink','#16171a');
    c.strokeStyle=grid;c.lineWidth=.7;c.font='9px ui-monospace,monospace';c.fillStyle=ink3;
    for(let i=0;i<=4;i++){const y=ymin+(ymax-ymin)*i/4;c.beginPath();c.moveTo(l,Y(y));c.lineTo(r,Y(y));c.stroke();c.textAlign='right';c.fillText(Math.round(y).toString(),l-5,Y(y)+3);}
    [0.5,1,2,3,4,5].forEach(x=>{const px=X(x);c.beginPath();c.moveTo(px,t);c.lineTo(px,b);c.stroke();c.textAlign='center';c.fillText(x.toFixed(x===.5?1:0),px,b+13);});
    c.strokeStyle=ink3;c.lineWidth=1;c.beginPath();c.moveTo(l,t);c.lineTo(l,b);c.lineTo(r,b);c.stroke();
    c.fillStyle=ink;c.font='9px ui-monospace,monospace';c.textAlign='center';c.fillText('flight Mach M₀',(l+r)/2,H-4);c.save();c.translate(12,(t+b)/2);c.rotate(-Math.PI/2);c.fillText('specific thrust F / ṁₐ  [N/(kg/s)]',0,0);c.restore();
    if(values.length>1){c.beginPath();c.moveTo(X(values[0].mach),Y(values[0].value));values.slice(1).forEach(p=>c.lineTo(X(p.mach),Y(p.value)));c.strokeStyle=cool;c.lineWidth=2.2;c.stroke();}
    const picked=solve(selected);if(Number.isFinite(picked.specificThrust)){const x=X(selected.mach),y=Y(picked.specificThrust);c.strokeStyle=accent;c.setLineDash([4,3]);c.beginPath();c.moveTo(x,t);c.lineTo(x,b);c.stroke();c.setLineDash([]);c.fillStyle=accent;c.beginPath();c.arc(x,y,4.5,0,Math.PI*2);c.fill();c.fillStyle=ink;c.font='600 9px ui-monospace,monospace';c.textAlign='left';c.fillText(picked.specificThrust.toFixed(0)+' N/(kg/s)',Math.min(x+7,r-105),Math.max(t+12,y-7));}
  }
  const fmt=(x,d=1)=>Number.isFinite(x)?x.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
  function update(){
    const out=solve(state);draw(document.getElementById('ramjetCanvas'),state);
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
    set('labMach',state.mach.toFixed(2));set('labRecovery',state.recovery.toFixed(2));set('labBurner',state.Tt3.toFixed(0)+' K');
    set('rV0',fmt(out.V0,1)+' m/s');set('rTt2',fmt(out.Tt2,1)+' K');set('rPt3',fmt(out.Pt3/1000,1)+' kPa');set('rFuel',out.f===null?'—':out.f.toFixed(4));set('rV4',out.V4===null?'—':fmt(out.V4,1)+' m/s');set('rSpecific',out.specificThrust===null?'—':fmt(out.specificThrust,1)+' N/(kg/s)');
    const warning=document.getElementById('ramjetWarn');if(warning){warning.textContent=out.warning;warning.style.display=out.warning?'block':'none';}
    if(window.PropCite)window.PropCite.record('events','ramjet-lab');
    return out;
  }
  function init(){if(!document.getElementById('ramjetCanvas'))return;[['Mach','mach'],['Recovery','recovery'],['Burner','Tt3']].forEach(([id,key])=>{const input=document.getElementById('in'+id);if(!input)return;input.addEventListener('input',()=>{state[key]=Number(input.value);update();});});window.addEventListener('resize',update);update();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  window.PropRamjet={solve,state,update};
})();
