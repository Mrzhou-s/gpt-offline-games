/* The black box stores control events, never trusted transforms or scores. */
(function(root){
'use strict';
const O=root.Orbit||(typeof module!=='undefined'&&require('./sim.js'));
const {advance,create,HZ,DEADLINE,missions}=O;
const format='moonfall.orbit/2.0',MAX_FILE=480000;
function start(w){return {site:w.site,frames:[create(w)],commands:[],events:[]}}
function append(log,w,cmd){
 const prev=log.frames.at(-1);if(prev.end)return prev;
 const s=advance(w,{...prev},cmd);
 if(s.mode!==prev.mode)log.events.push({n:prev.n,change:s.mode});
 if(s.cuts>prev.cuts)log.events.push({n:prev.n,fault:true,scheduled:prev.n===w.m.fault&&prev.n>0});
 log.commands.push(cmd);log.frames.push(s);return s;
}
function split(log,n){
 return {site:log.site,commands:log.commands.slice(0,n),frames:log.frames.slice(0,n+1),events:log.events.filter(e=>e.n<n)};
}
function fly(w,fault=-1,base=null){
 const log=base&&fault>=0?split(base,fault):start(w);
 while(!log.frames.at(-1).end)append(log,w,log.commands.length===fault?64:0);
 return log;
}
function pack(log){
 const segments=[];
 for(const cm of log.commands){const prev=segments.at(-1);if(prev&&prev[0]===cm)prev[1]++;else segments.push([cm,1])}
 return {format,site:log.site,ticks:log.commands.length,segments};
}
function validate(data){
 const error=()=>{throw new Error('记录格式或版本不符，原飞行已保留。')};
 if(!data||data.format!==format||!Number.isInteger(data.site)||!missions[data.site]||!Number.isInteger(data.ticks)||data.ticks<0||data.ticks>DEADLINE||!Array.isArray(data.segments)||data.segments.length>data.ticks)error();
 let n=0;for(const seg of data.segments){
   if(!Array.isArray(seg)||seg.length!==2)error();const [cmd,count]=seg;
   if(!Number.isInteger(cmd)||cmd<0||cmd>=384||!Number.isInteger(count)||count<1)error();
   n+=count;if(n>data.ticks)error();
 }
 if(n!==data.ticks)error();return true;
}
function unpack(w,data){
 validate(data);if(w.site!==data.site)throw new Error('场景不匹配');const log=start(w);
 for(const [cmd,num] of data.segments)for(let j=0;j<num;j++){
   if(log.frames.at(-1).end)throw new Error('着陆后不应再有指令，未载入记录。');append(log,w,cmd);
 }
 return log;
}
// One sampled fault per flight. The mandatory UMBRA blackout is not removed.
function probe(w,basic,n){
 const s={...basic.frames[n]};if(s.n!==n||s.end||s.cut||(w.m.fault>0&&n===w.m.fault))return null;
 advance(w,s,64);while(!s.end)advance(w,s,0);
 return {n,end:s.end,v:s.vy,h:O.planar(s),tilt:O.tilt(s),on:s.on,ticks:s.n,fuel:s.fuel,fail:O.issues(s)};
}
// Latest *sampled* state whose continuation with automatic control succeeds.
// User inputs after the cut point are intentionally discarded — scheduled faults stay.
function rescue(w,log,n){
 for(let i=Math.floor(Math.min(n,log.commands.length-1)/30)*30;i>=0;i-=30){
   const s={...log.frames[i]};while(!s.end)advance(w,s,0);if(s.end==='land')return i;
 }return null;
}
// Counterfactual search: leave the whole fault-affected prefix alone. At the first
// enabled tick, hold one reproducible real input, then hand back to automatic.
// This finite, auditable policy family is not a proof of global solvability.
const actions=[272,144,128,160,280,276,273,274,281,282,277,278,136,132,129,130];
const targetMargin=.1;
function describe(cmd){
 const dirs=[[1,'西'],[2,'东'],[4,'北'],[8,'南']].filter(([k])=>k&cmd).map(([,v])=>v).join('');
 if(cmd===256)return '手动回正并松开点火';
 return cmd>>7===O.DIRECT?`手动${dirs?'向'+dirs+'倾斜并':'回正并'}点火`:('辅助'+(dirs?'向'+dirs+'平移':cmd&16?'上升':cmd&32?'下降':'松手缓降'));
}
function simulatePolicy(w,bad,policy){
 const {begin,cmd,len}=policy,log=split(bad,begin);
 while(!log.frames.at(-1).end)append(log,w,log.commands.length<begin+len?cmd:0);
 return log;
}
function* recover(w,bad){
 const final=bad.frames.at(-1),begin=final.last+O.LOCK;
 if(final.end==='land'||final.last<0)return {error:'无需搜索',count:0};
 if(begin>=final.n)return {error:'引擎恢复前已触地，重启后没有可操作的时间。',count:0};
 const state=bad.frames[begin];
 let best=null,count=0;
 for(let len=6;len<=360;len+=6){
   for(const cmd of actions){
     const s={...state};
     while(!s.end)advance(w,s,s.n<begin+len?cmd:0);
     count++;
     if(s.end==='land'&&s.n>=begin+len){
       const margin=1-Math.max(Math.abs(s.vy)/O.LIMITS.v,O.planar(s)/O.LIMITS.h,O.tilt(s)/O.LIMITS.tilt,O.contacts(w,s).reach/w.m.rad);
       if(!best||margin>best.margin)best={begin,cmd,len,margin};
     }
     yield count;
   }
   if(best&&best.margin>=targetMargin)break;
 }
 return best?{...best,count}:{error:'在这组单段操作中未找到解。可以尝试在更早的时刻接管。',count};
}
function table(log){
 let text='\ufefftick,t_s,x_east_m,y_m,z_south_m,vx_mps,vy_mps,vz_mps,clearance_m,roll_deg,pitch_deg,tilt_deg,fuel_pct,thrust_pct,cut_remaining_s,mode,command_for_next_step,end\r\n';
 for(const s of log.frames){
   const values=[s.n/HZ,s.x,s.y,s.z,s.vx,s.vy,s.vz,s.gap,s.r/O.DEG,s.p/O.DEG,O.tilt(s),s.fuel,s.throttle*100,s.cut/HZ];
   text+=[s.n,...values.map(v=>v.toFixed(5)),['auto','assist','direct'][s.mode],log.commands[s.n]??'',s.end].join(',')+'\r\n';
 }return text;
}
// Mark instruction boundaries, merging simultaneous events (e.g. restart and takeover).
function markers(log){
 const groups=new Map();
 const mark=(n,label)=>{if(!groups.has(n))groups.set(n,[]);groups.get(n).push(label)};
 for(const event of log.events){
   if(event.fault)mark(event.n,event.scheduled?'计划断推':'断推');
   else if(event.change!==undefined)mark(event.n,['自动','辅助','手动'][event.change]);
 }
 for(let n=1;n<log.frames.length;n++){
   const a=log.frames[n-1],b=log.frames[n];
   if(a.cut&&!b.cut&&!b.end)mark(n,'引擎重启');
   if(a.fuel>0&&!b.fuel)mark(n,'燃料耗尽');
 }
 const last=log.frames.at(-1);if(last.end)mark(last.n,last.end==='out'?'越界':'触地');
 return Array.from(groups,([n,labels])=>({n,labels})).sort((a,b)=>a.n-b.n);
}
function recordedPath(log,from){
 const final=log.frames.at(-1),path=[];
 for(let i=from;i<final.n;i+=24)path.push(log.frames[i]);
 path.push(final);return {s:final,path};
}
const api={format,MAX_FILE,start,append,split,fly,recover,simulatePolicy,describe,actions,pack,validate,unpack,probe,rescue,table,markers,recordedPath};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Box=api;
})(globalThis);
