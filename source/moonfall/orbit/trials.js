// Challenge initial conditions and reference flights are entirely input sequences.
(function(root){
 'use strict';
 const O=root.Orbit||require('./sim.js'),B=root.Box||require('./record.js');
 const definitions=[
  {name:'修正纵漂',span:12,prep:[],steps:[[0,300],[4,180],[2,120]],target:4,brief:'平台在北偏东，飞船正向北滑行。'},
  {name:'侧滑制动',span:8,prep:[[2,180]],steps:[[0,180],[1,540]],target:2.5,brief:'越岭后出现向东的侧滑，目标在西侧。'},
  {name:'暗区归心',span:14,prep:[[1,138],[8,186]],steps:[[0,300],[4,120],[2,240]],target:1.5,brief:'经历计划断推，剩余燃料有限，目标在东北侧。'}
 ];
 function feed(w,track,script){
  for(const [dir,ticks] of script)for(let k=0;k<ticks;k++){
   if(track.frames.at(-1).end)throw Error('Invalid trial: contact before input ended');
   B.append(track,w,(O.AID<<7)|dir);
  }
 }
 function generate(w){
  const d=definitions[w.site],base=B.fly(w),start=B.split(base,base.commands.length-d.span*O.HZ);
  feed(w,start,d.prep);const n=start.commands.length;
  const demo=B.split(start,n);feed(w,demo,d.steps);
  while(!demo.frames.at(-1).end)B.append(demo,w,O.AID<<7);
  return {d,n,start,demo,site:w.site};
 }
 function judge(trial,log){
  const s=log.frames.at(-1),from=trial.n,cmds=log.commands;
  if(!s.end||from>=s.n||trial.site!==log.site||!trial.start.commands.every((v,i)=>cmds[i]===v))return null;
  const segment=cmds.slice(from);
  if(segment.some(c=>(c>>7)===O.AUTO))return null;
  const err=Math.hypot(s.x,s.z),elapsed=(s.n-from)/O.HZ;
  const touched=segment.some(c=>c&63);
  const success=s.end==='land'&&touched&&err<=trial.d.target;
  const stars=success?1+Number(err<=trial.d.target*.6)+Number(err<=trial.d.target*.3):0;
  return {success,err,elapsed,used:trial.start.frames.at(-1).fuel-s.fuel,fuel:s.fuel,touched,stars};
 }
 const api={definitions,generate,judge};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Trials=api;
})(globalThis);
