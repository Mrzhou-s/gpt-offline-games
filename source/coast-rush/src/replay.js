import {clamp,lerp} from './core.js';
import {clock} from './data.js';
import {icon} from './icons.js';
// Replays use the completed physics frames rather than re-simulating driver inputs.
// Only the current event lives in memory. The personal ghost is stored separately.
const fields=['d','x','v','vy','angle','steer','brake','boost','slide','grip','energy','reset','crash'];
const rate=20;
export function tape(r){
 const frames=[],stride=fields.length,actors=[r.p,...r.ai],poses=actors.map(()=>({}));
 function record(){if(r.count>0||r.time+1e-6<frames.length/rate||frames.length>rate*480)return;
   const f=new Float32Array(actors.length*stride);actors.forEach((actor,i)=>fields.forEach((k,j)=>f[i*stride+j]=actor[k]||0));frames.push(f)
 }
 function sample(time){const t=clamp(time*rate,0,frames.length-1),i=Math.floor(t),A=frames[i],B=frames[Math.min(i+1,frames.length-1)];poses.forEach((p,index)=>{fields.forEach((k,j)=>{let q=index*stride+j;p[k]=lerp(A[q],B[q],t-i)})});return {p:poses[0],ai:poses.slice(1),route:r.route,echo:()=>null,count:0,finish:false}}
 return {record,sample,get length(){return (frames.length-1)/rate}}
}
export const lenses=['自动运镜','追车','侧后方','车头','航拍','路肩','贴地跟拍'];
export function replayUI(g){return `<div class="film"><header><button class="tool" aria-label="返回成绩" data-do="back"><span>${icon('back')}</span></button><h1>比赛回放</h1><em>REPLAY</em></header><nav class="tools"><button class="tool" data-do="shot" title="保存无界面照片" aria-label="保存照片"><span>${icon('photo')}</span></button></nav><div class="deck"><button data-do="toggleFilm" aria-label="播放或暂停">${icon(g.film.play?'pause':'play')}</button><strong id="filmTime">00:00</strong><input type="range" id="seek" min="0" max="${g.tape.length}" step="0.01" value="${g.film.t}" aria-label="回放进度"><strong>${clock(g.tape.length).slice(0,-4)}</strong><button data-do="rate">${g.film.speed}×</button><button data-do="lens">${lenses[g.film.lens]}</button></div></div>`}
export function advanceFilm(g,view,dt,silent=false){let f=g.film,skip=f.last==null||Math.abs(f.last-f.t)>.21;let t=g.tape.length;
 if(f.play)f.t=Math.min(t,f.t+dt*f.speed);if(f.t>=t&&f.play){f.play=false;document.querySelector('[data-do=toggleFilm]').innerHTML=icon('play')}
 let r=g.tape.sample(f.t);f.last=f.t;
 view.film(f.t,skip?0:f.play?dt*f.speed:0,r,f.lens,skip,silent);
 document.getElementById('filmTime').textContent=clock(f.t).slice(0,-4);document.getElementById('seek').value=f.t;
 if(!silent)g.music.update(r,f.play,{gas:true});
}
