/* 泊月 · 2-D game physics, fixed step. Velocities: right/down positive, altitude up. */
(function (scope) {
  'use strict';
  const HZ = 120, DT = 1 / HZ, G = 1.62, OUTAGE = 3 * HZ, RAD = Math.PI / 180;
  const LIMIT = { x: 10, v: 2, vx: 1, a: 6 };
  const SITES = [
    {name:'静海平原', code:'01', note:'标准进近',  h:360, x:-212, v:18, vx:12.8, fuel:100, a:-14, cruise:18},
    {name:'虹湾浅滩', code:'02', note:'低空练习',  h:72,  x:36,   v:7,  vx:-4.2, fuel:52, a:9, cruise:9},
    {name:'风暴洋',   code:'03', note:'低燃料进近',h:455, x:325,  v:22, vx:-17.4,fuel:76, a:10, cruise:22}
  ];
  const clamp = (x,min,max) => Math.min(max, Math.max(min,x));
  const capacity = f => 7.15 / (1 + 0.16*f/100);
  function create(site=0, vary={}) {
    const {h,x,v,vx,fuel,a,cruise} = SITES[site];
    const s = {site,h,x,v,vx,fuel,a,cruise,n:0,cut:0,trigger:null,lastCut:null,cuts:0,power:0,auto:true,end:'',...vary};
    s.power = pilot(s).power;
    return s;
  }
  function pilot(s) {
    // Speed envelope with a constant-deceleration terminal segment and a soft final approach.
    const soft = .68, brake = 1.06, cruise = s.cruise;
    const change = (cruise**2-soft**2)/(2*brake);
    const goal = Math.sqrt(soft*soft + 2*brake*Math.max(s.h,0));
    const speed = Math.min(cruise,goal);
    const ff = s.h <= change ? brake*clamp(s.v/goal,0,1.5) : 0;
    let ay = Math.max(0,G + ff + 1.48*(s.v-speed));
    // Horizontal cubic boundary solution, recomputed against the time left on the descent curve.
    const remain = Math.max(0,s.h-change)/cruise + (speed-soft)/brake;
    const t = Math.max(2.2,remain-3.4);
    let ax = -6*s.x/(t*t) - 4*s.vx/t;
    if (s.h<3) ax *= clamp((s.h-.45)/2.55,0,1);
    const angle = clamp(Math.atan2(ax,Math.max(.7,ay))/RAD,-32,32);
    const power = clamp(ay / (capacity(s.fuel)*Math.cos(angle*RAD)),0,1);
    return {angle,power};
  }
  function inject(s) {
    if (s.cut>0 || s.end || s.fuel<=0) return false;
    s.lastCut = s.h; s.cuts++; s.cut=OUTAGE; s.power=0; s.trigger=null;
    return true;
  }
  function verdict(s) {
    return ['x','v','vx','a'].filter(k=>Math.abs(s[k]) > LIMIT[k]);
  }
  function step(s, keys={}) {
    if (s.end) return s;
    if (s.trigger!==null && s.h<=s.trigger+1e-8) inject(s);
    const target = s.auto ? pilot(s) : {angle: ((keys.right?1:0)-(keys.left?1:0))*32, power:keys.burn?1:0};
    s.a += clamp(target.angle-s.a, -54*DT,54*DT);
    s.power = s.cut>0 ? 0 : Math.min(target.power,s.fuel/(6.25*DT));
    const accel = capacity(s.fuel)*s.power;
    const ax = accel*Math.sin(s.a*RAD), av = G-accel*Math.cos(s.a*RAD);
    // Stop at the contact plane, not at the end of the frame below the surface.
    let d = DT;
    if (s.h <= s.v*d + .5*av*d*d) d = clamp(2*s.h/(s.v+Math.sqrt(Math.max(0,s.v*s.v+2*av*s.h))),0,DT);
    s.x += s.vx*d + .5*ax*d*d;
    s.h -= s.v*d + .5*av*d*d;
    s.vx += ax*d; s.v += av*d;
    s.fuel = Math.max(0,s.fuel-6.25*s.power*d);
    if (s.cut) --s.cut;
    ++s.n;
    if (s.h <= 1e-8 || d<DT) {
      s.h=0; s.end=verdict(s).length?'miss':'land';
    } else if (s.h>900 || Math.abs(s.x)>680 || s.n>=HZ*150) s.end='out';
    if (s.end) s.power=0;
    return s;
  }
  function predict(state,keys={}) {
    const s={...state}, pts=[{h:s.h,x:s.x}];
    const horizon = s.n+HZ*62;
    while (!s.end && s.n<horizon) {
      step(s,keys);
      if(s.n%24===0 || s.end) pts.push({h:s.h,x:s.x});
    }
    return {pts,s};
  }
  // Both trials share the exact state at the first integration boundary at or below 110 m.
  // An optional manual pulse on B uses the same controls as live flight, never a velocity edit.
  function trials(lower=84,boostTicks=0) {
    const first=create(0);
    while (first.h>110) step(first);
    function fly(trigger,manualTicks) {
      const s={...first,trigger}, states=[{...s}];
      while (!s.end) {
        s.auto=s.n-first.n>=manualTicks;
        step(s,{burn:!s.auto});
        states.push({...s});
      }
      return states;
    }
    return [fly(lower+1,0),fly(lower,boostTicks)];
  }
  const api={trials,HZ,DT,G,OUTAGE,LIMIT,SITES,RAD,clamp,capacity,create,step,inject,verdict,pilot,predict};
  if (typeof module!=='undefined' && module.exports) module.exports=api; else scope.Moon=api;
})(globalThis);
