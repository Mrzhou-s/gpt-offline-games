import {makeRace} from './race.js';
import {clamp} from './core.js';
import {clock,motors} from './data.js';
import {icon} from './icons.js';
// The two drivers use the very same road, clock and 120 Hz simulation, but a separate
// camera spring and individual drift / nitro budgets. Contacts are resolved once per step.
export function makeDuel(route,car1,car2,level,events){
 const race=(i,car)=>makeRace(route,car,'duel',level,(name,arg)=>{if(name==='finish'||name==='count'&&i)return;events(name,{...arg,seat:i})});
 let left=race(0,car1),right=race(1,car2),a=left.p,b=right.p;left.peer=b;right.peer=a;a.x=-2.35;b.x=2.35;
 let d={players:[left,right],mode:'duel',route,level,vehicle:car1,ai:[],time:0,count:left.count,p:a,rank:1,finish:false,limit:0,echo:()=>null,recover:()=>left.recover()};
 d.step=(dt,k)=>{if(d.finish)return;left.step(dt,k);right.step(dt,k.p2);d.time=Math.max(left.time,right.time);d.count=left.count;
  if(!a.finish&&!b.finish){let z=a.d-b.d,x=a.x-b.x,lim=route.w-1.13;
   if(!a.reset&&!b.reset&&Math.abs(z)<4.53&&Math.abs(x)<2.06){
    let sx=Math.sign(x)||1,sz=Math.sign(z)||1;
    if(4.53-Math.abs(z)<2.06-Math.abs(x)){
     let lead=z>0?a:b,tail=lead===a?b:a,dv=Math.max(0,tail.v-lead.v);tail.d=lead.d-4.54;lead.v+=dv*.32;tail.v-=dv*.75;
     lead.vy+=sx*sz*.19;tail.vy-=sx*sz*.19;
    }else{
     let push=sx*(2.075-Math.abs(x))*.5;a.x=clamp(a.x+push,-lim,lim);b.x=clamp(b.x-push,-lim,lim);
     a.vy+=sx*.32;b.vy-=sx*.32;
    }
    if((d.lastBump??-1)+.48<d.time){d.lastBump=d.time;events('bump',{dir:-sx,seat:0})}
   }
  }
  if(a.finish||b.finish){d.limit+=dt;if(a.finish&&b.finish||d.limit>12){d.finish=true;d.winner=a.finish&&b.finish&&Math.abs(a.finish-b.finish)<.001?0:!b.finish||a.finish&&a.finish<b.finish?1:2;events('finish',{})}}
 };
 return d
}
const titles=['A / D 转向　 S 刹车　 空格漂移　 左 Shift 加速','← / → 转向　 ↓ 刹车　 , 漂移　 . 加速'];
export function twinHUD(g){const r=g.race;return `<div class="race twin"><div class="vignette"></div><button data-do="pause" class="pause-duel" aria-label="暂停">${icon('pause')}</button>${r.players.map((c,i)=>`<section class="seat seat${i}"><div class="seat-name"><b>P${i+1}</b> ${motors[c.vehicle].cn} <small id="gap${i}"></small></div><b id="time${i}"></b><p id="info${i}"></p><div class="pace"><i id="val${i}">0</i> KM/H <div>${icon('lightning')}<meter id="bar${i}" min="0" max="100" value="42"></meter></div></div><div class="bindings">${titles[i]}</div><div class="thin"><i id="line${i}"></i></div></section>`).join('')}<div id="count"></div></div>`}
export function twinMeters(g){let r=g.race,ids=s=>document.getElementById(s),notifications=['',''],timers=[0,0];let notes={launch:'完美起步！',pad:'氮气补给 +21',release:'漂移短喷',recover:'回到赛道'};
 function event(n,{seat=0}){if(notes[n]){notifications[seat]=notes[n];timers[seat]=.76}}
 function draw(dt){ids('count').textContent=r.count>0?(r.count>3?'':Math.ceil(r.count)):r.time<.8?'GO!':'';
  for(let i=0;i<2;i++){let a=r.players[i].p,b=r.players[1-i].p,s=r.players[i],gap=a.d-b.d;timers[i]-=dt;
   ids('val'+i).textContent=Math.round(a.v*3.6);ids('bar'+i).value=a.energy;ids('line'+i).style.width=clamp(a.d/r.route.length)*100+'%';ids('time'+i).textContent=clock(a.finish||s.time);
   ids('gap'+i).textContent=a.finish?'已冲线':Math.abs(gap)<1?'并驾齐驱':(gap>0?'领先 ':'落后 ')+Math.floor(Math.abs(gap))+' M';
   ids('info'+i).textContent=a.finish?'FINISH!':r.limit>0?`冲线倒计时 ${Math.ceil(12-r.limit)} s`:timers[i]>0?notifications[i]:a.drift>.68?'松开短喷':a.draft>.5?'尾流蓄能':a.gas?'NITRO':'';
  }
  document.querySelector('.twin').classList.toggle('started',r.time>5.5)
 }
 return {draw,event,msg(m){notifications=[m,m];timers=[1.2,1.2]}}
}
