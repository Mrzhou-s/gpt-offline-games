// Second pass for failed single-pulse recoveries. Whole ticks, real pilot inputs only.
(function(root){
 'use strict';
 const O=root.Orbit||require('./sim.js'),B=root.Box||require('./record.js');
 const {advance,HZ}=O;
 const first=[272,280,282,281,144,128,276,273,274];
 const second=[280,281,282,272,256,128,144,160,276,273,274];
 const lengths1=[60,120,240,300,360,420,480,180,30,90,150,210,270,330,390,450];
 const lengths2=[60,180,300,480,720,30,90,120,150,210,240,270,330,360,420,540,600,660];
 function* search(w,bad){
   const end=bad.frames.at(-1),begin=end.last+O.LOCK;
   if(end.last<0||begin>=end.n||end.end!=='miss')return {error:'没有可用的重启后航段。',count:0};
   const base=bad.frames[begin];let count=0,best=null;
   // Reuse the first segment for all second inputs. Stop at the first convincing
   // landing, otherwise keep the candidate with the best worst normalized margin.
   for(const d1 of lengths1)for(const c1 of first){
     const mid={...base};while(!mid.end&&mid.n<begin+d1)advance(w,mid,c1);
     if(mid.end){yield ++count;continue}
     for(const c2 of second){
       if(c1===c2)continue;
       for(const d2 of lengths2){
         const z={...mid},handover=begin+d1+d2;
         while(!z.end&&z.n<handover)advance(w,z,c2);
         if(!z.end){while(!z.end)advance(w,z,0)}
         count++;
         if(z.end==='land'&&z.n>=handover){
           const margin=1-Math.max(Math.abs(z.vy)/O.LIMITS.v,O.planar(z)/O.LIMITS.h,O.tilt(z)/O.LIMITS.tilt,O.contacts(w,z).reach/w.m.rad);
           const value=margin+Math.min(.3,z.fuel/50);
           if(!best||value>best.value)best={begin,cmd:c1,first:d1,second:c2,len:d1+d2,margin,value};
         }
         yield count;
         if(best&&best.value>=.26)return {...best,count};
       }
     }
   }
   return best?{...best,count}:{count,error:'在已测试的两段操作中也未找到解。'};
 }
 function fly(w,bad,policy,duration=policy.len){
   const log=B.split(bad,policy.begin);
   while(!log.frames.at(-1).end){
     const i=log.commands.length-policy.begin;
     B.append(log,w,i>=duration?0:i<policy.first?policy.cmd:policy.second);
   }
   return log;
 }
 // Preserve the fast single-stage answer and never search beyond terminal contact.
 function* solve(w,bad){
   const simple=yield* B.recover(w,bad);
   if(!simple.error||!simple.count)return simple;
   const pair=search(w,bad);let step;
   while(!(step=pair.next()).done)yield simple.count+step.value;
   const result=step.value;
   return {...result,singleCount:simple.count,pairCount:result.count,count:simple.count+result.count};
 }
 function replay(w,bad,p,duration=p.len){
   if(!duration)return bad;
   return p.second?fly(w,bad,p,duration):B.simulatePolicy(w,bad,{begin:p.begin,cmd:p.cmd,len:duration});
 }
 function description(p,len=p.len){
   if(!len)return '无干预';
   const part=(cmd,n)=>B.describe(cmd)+' '+(n/HZ).toFixed(2)+' 秒';
   if(!p.second||len<=p.first)return part(p.cmd,len);
   return part(p.cmd,p.first)+'，再'+part(p.second,len-p.first);
 }
 const api={search,fly,first,second,lengths1,lengths2,solve,replay,description};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Stages=api;
})(globalThis);
