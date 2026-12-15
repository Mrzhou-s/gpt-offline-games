import {clamp,lerp,damp,smooth,PI,sin,cos,rng} from './core.js';
import {motors,tracks,drivers,clock} from './data.js';
export const awards=[12,9,7,5,4,3,2,1];
export const gameStep=1/120;
export function bands(route){let l=[];for(let i=0;i<route.length/300;i++){let d=route.index===2?214+i*323:279+i*316;if(d+160>route.length)break;
 let k=route.at(d+23).k,dir=Math.abs(k)>.002?Math.sign(k):i%2===0?1:-1;l.push({d,x:dir*route.w*.459})}return l}
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
function startPos(i,count){let d=(count-i-1)*6.29;return {d,x:count>1?(i%2===0?-2.23:2.23):0,v:0,vy:0,steer:0,angle:0,dir:0,slide:0,brake:0,boost:0,bump:0,finish:0,tag:i}}
export function makeRace(route,vehicle,mode,level,events=()=>{},oldBest=null){
 const n=mode==='time'||mode==='duel'?1:8,def=motors[vehicle],limit=route.w-1.12,random=rng(358+route.index*391);
 let p={...startPos(n-1,n),tag:7,energy:42,drift:0,grip:0,driftTime:0,mini:0,push:0,gas:false,crash:0,reset:0,draft:0,flash:0,launch:0},ai=[];
 for(let i=0;i<n-1;i++){let c=startPos(i,n);Object.assign(c,{car:route.book===2?[8,6,7,5,3,4,6+route.index][i]:[2,3+route.index,0,3+(route.index+1)%3,1,3+(route.index+2)%3,3+route.index][i],livery:[[1,2,0,3,5,7,4],[4,0,1,5,2,3,7],[1,2,6,4,0,3,7]][route.index][i],skill:1-.016*i,phase:random(0,6.28),react:random(.035,.33),pace:random(.993,1.006),lastX:c.x,slow:0});ai.push(c)}
 const pads=bands(route),all=[...ai,p],record=[],ghost=oldBest?.trace;
 let state={route,p,ai,all,level,mode,time:0,count:3.5,vehicle,rank:n,finish:false,order:[],pads,nextPad:0,driftTotal:0,longest:0,passes:0,hits:0,top:0,used:0,splits:[],record,best:oldBest,sector:0,delta:null,paced:false};
 function emit(type,data={}){events(type,data)}
 function finish(car){if(car.finish)return;car.finish=state.time-(car.d-route.length)/(car.v||1);state.order.push(car.tag);if(car===p){state.finish=true;state.rank=state.order.length;for(let a of ai.filter(c=>!c.finish).sort((a,b)=>b.d-a.d))state.order.push(a.tag);emit('finish')}}
 function updateAI(c,dt){if(state.time<c.react)return;
  if(c.finish){c.d=Math.min(route.length+168,c.d+c.v*dt);c.boost=0;c.angle=damp(c.angle,0,6,dt);return}
  let d=c.d,t=state.time,at=route.at(d),next=route.at(d+46),k=Math.max(Math.abs(at.k)*.79,Math.abs(next.k),Math.abs(route.at(d+90).k)*.74);
  let mod=[.897,1.038,1.168][level],cruise=(69.4+route.index*.66)*c.skill*c.pace*mod;
  let corner=Math.sqrt((31.4+route.index*2.38)*mod*mod/(k+.0002));
  let lane=c.tag%2===0?-1:1;
  const racingLine=clamp((next.k+at.k)*61,-1,1)*limit*.47;
  let goal=lerp(c.tag%2===0?-2.23:2.23,racingLine+sin(c.phase+d*.009)*2.58+sin(t*.301+c.phase*3)*1.42,clamp((d-49)/167));
  for(let o of all)if(o!==c&&!o.finish){let gap=o.d-d,dy=o.x-c.x;
   if(gap>-3.9&&gap<21&&Math.abs(dy)<2.7){let dir=Math.abs(dy)<.1?lane:-Math.sign(dy);if(Math.abs(o.x+dir*2.72)>limit)dir=-dir;
    goal=lerp(goal,o.x+dir*2.73,clamp((21-gap)/13)*.94)}
  }
  goal=clamp(goal,-limit+.39,limit-.39);
  c.vy=damp(c.vy,clamp((goal-c.x)*1.45,-5.67,5.67),5,dt);c.x=clamp(c.x+c.vy*dt,-limit,limit);
  c.angle=damp(c.angle,c.vy/(c.v+5)+at.k*3.87,8,dt);
  let catchup=clamp((p.d-d)/106,-1,1)*(level===0?1.9:3.47),push=(sin(c.phase*4+t*.73)>.866&&d>230&&k<.0058&&c.slow<=0)||route.length-d<201&&d<p.d+6;
  let target=Math.min(cruise,corner)+catchup+(push?7.61:0)+1.2*sin(t*.91+c.phase);
  if(c.slow>0){target*=.85;c.slow-=dt}
  c.boost=damp(c.boost,push?1:0,7,dt);c.brake=c.v>target+2?1:0;
  c.v=clamp(c.v+clamp((target-c.v)*2.26,-17,(14.4-.128*c.v)*c.skill*mod+(push?5:0))*dt,0,92);
  c.d+=c.v*dt*(1+at.k*c.x);c.bump-=dt;if(d>=route.length||c.d>=route.length)finish(c)
 }
 function move(dt,keys){
  const at=route.at(p.d),v=p.v;
  let brake=keys.brake?1:0,throttle=keys.gas&&!brake;
  p.steer=damp(p.steer,keys.turn,keys.turn?9.8:12.8,dt);p.brake=brake;
  p.bump-=dt;p.crash=Math.max(0,p.crash-dt);p.mini=Math.max(0,p.mini-dt);p.reset=Math.max(0,p.reset-dt);
  p.push=Math.max(0,p.push-dt);p.flash=Math.max(0,p.flash-dt);
  let drifting=keys.drift&&v>15&&!brake&&(p.dir||Math.abs(keys.turn)>.28)&&p.crash<.23;
  if(drifting){if(!p.dir)p.dir=Math.sign(keys.turn);p.driftTime+=dt}
  else if(p.dir){
   if(p.drift>.68&&p.crash<=0){let pow=clamp((p.drift-.45)/1.6);p.mini=.35+.72*pow;emit('release',{large:pow>.63});}
   state.longest=Math.max(state.longest,p.driftTime);p.driftTime=0;p.drift=0;p.dir=0;
  }
  p.slide=damp(p.slide,drifting?1:0,drifting?5.8:7.9,dt);p.grip=damp(p.grip,p.dir,7.4,dt);
  let draft=false;for(let a of state.peer?[state.peer]:ai)if(!a.finish&&a.d-p.d>3.7&&a.d-p.d<32&&Math.abs(a.x-p.x)<2.19&&v>18)draft=true;
  p.draft=damp(p.draft,draft?1:0,draft?3.42:5.53,dt);
  if(drifting){let quality=clamp(.32+Math.max(0,p.dir*at.k)*122,.26,1.15)*clamp(v/38,.4,1);p.drift+=dt*quality;state.driftTotal+=dt;p.energy+=dt*(8+quality*12)*def.drift}
  p.energy=clamp(p.energy+dt*(p.draft*14.8+(v>13?.76:.0)),0,100);
  let gas=!!(keys.nitro&&(p.energy>5||p.gas&&p.energy>.06)&&v>6&&!brake);p.gas=gas;
  if(gas){p.energy=Math.max(0,p.energy-dt*27.2);state.used+=dt}
  let boost=brake?0:gas||p.push>0?1:p.mini>0?.65:0;
  p.boost=damp(p.boost,boost,boost>0?13:5,dt);
  let slide=p.slide;let max=def.speed/3.6+boost*19.7+p.draft*2.72;
  const latMax=(7.18+.099*v)*def.grip*(1+.36*slide)*clamp(v/16,.0,1);
  let turn=lerp(p.steer,p.grip*.34+p.steer*.79,slide);
  const side=at.k*v*v*([.143,.217,.241][level]/def.grip)*(1-.19*slide);
  let target=clamp(turn*latMax-side,-22,22);
  p.vy=damp(p.vy,target,lerp(6.1,3.28,slide)*def.grip,dt);p.x+=dt*p.vy;
  let desiredYaw=p.vy/Math.max(22,v)*.63+p.grip*(.267+def.drift*.093)+p.steer*.054+at.k*3.32;
  p.angle=damp(p.angle,clamp(desiredYaw,-.56,.56),9,dt);
  let drive=(throttle||boost>0?((17.7-12.9*clamp(v/max)**1.16)*def.acc):v>.01?-7.7:0);
  if(throttle&&v>max-2.95)drive=Math.min(drive,(max-v)*1.97);
  let load=Math.abs(turn)*.78+Math.abs(p.vy)*.067;
  drive+=boost*16.7-(brake?30.1:0)-Math.max(0,v-19)*.017*load-(v>0?at.h*8:0);
  if(drifting)drive-=Math.max(1.31,(v-30)*.232);
  if(p.launch>0){drive+=6.73;p.launch-=dt}
  if(v>max+.1)drive=Math.min(drive,-2.9-(v-max)*.46);
  p.v=clamp(v+dt*drive,0,Math.max(91,def.speed/3.6+20));
  if(Math.abs(p.x)>limit){let dir=Math.sign(p.x);p.x=dir*limit;
   if(p.bump<=0&&v>4){let loss=clamp(.175+Math.abs(p.vy)*.012,.13,.34);p.v*=1-loss;p.vy=-dir*clamp(1.65+Math.abs(p.vy)*.38,2,8);p.bump=.65;p.crash=.37;p.mini=0;p.push=0;state.hits++;emit('wall',{dir})}
   else{p.vy=-dir*.63;p.v=Math.max(0,p.v-24*dt)}
  }
  p.d+=dt*p.v*(1+at.k*p.x)*clamp(1-Math.pow(p.vy/(p.v+12),2)*.33,.8,1);
  let pad=pads[state.nextPad];if(pad&&p.d>pad.d-1){if(Math.abs(p.x-pad.x)<2.15){p.energy=Math.min(100,p.energy+21);p.push=.42;p.flash=.47;state.nextPad++;emit('pad')}else if(p.d>pad.d+9)state.nextPad++}
  for(let c of ai){let dif=c.d-p.d,dx=p.x-c.x;
   if(c.finish||Math.abs(dif)>4.67||Math.abs(dx)>2.09||p.reset>0)continue;
   if(Math.abs(dif)<4.49&&Math.abs(dx)<2.04){
    const dir=Math.sign(dx)||1,penalty=2.05-Math.abs(dx);
    if(Math.abs(dif)>3.17&&Math.abs(dx)<1.51&&penalty>4.49-Math.abs(dif)){
      if(dif>0){let dv=Math.max(0,p.v-c.v);p.v-=dv*.62;c.v+=dv*.4;p.d=c.d-4.5;c.x=clamp(c.x-dir*.04,-limit,limit);p.vy+=dir*.16;if(dv>4&&p.bump<=0){p.bump=.24;emit('bump',{dir})}}
      else{let dv=Math.max(0,c.v-p.v);c.v-=dv*.83;p.v=Math.min(p.v+dv*.1,p.v+1);c.d=p.d-4.5;c.x=clamp(c.x-dir*.08,-limit,limit)}
    }else{p.x=clamp(p.x+dir*penalty*.38,-limit,limit);c.x=clamp(c.x-dir*penalty*.62,-limit,limit);if(c.bump<=0){p.vy+=dir*1.86;c.vy-=dir*2.33;c.bump=.44;c.slow=.24;emit('bump',{dir})}}
   }
  }
  state.top=Math.max(p.v,state.top);
  if(p.d>=route.length)finish(p)
 }
 function step(dt,keys){if(state.finish)return;
  if(state.count>0){let prev=state.count;state.count=Math.max(0,state.count-dt);if(Math.ceil(prev)!==Math.ceil(state.count))emit('count',{n:Math.ceil(state.count)});
   if(state.count<.39&&keys.manual&&!state.held)state.paced=true;state.held=keys.manual;
   if(!state.count&&state.paced){p.launch=1.43;emit('launch')}return}
  state.time+=dt;for(let c of ai)updateAI(c,dt);
  move(dt,keys);
  if(!state.finish){let rank=1+ai.filter(c=>c.d>p.d).length;if(rank<state.rank){state.passes++;emit('pass',{n:rank})}state.rank=rank}
  if(mode==='time'&&state.time>=record.length*.1&&record.length<4800){record.push([Math.round(p.d*10),Math.round(p.x*100),Math.round(p.angle*1000),p.boost>.15?1:0])}
  if(state.sector<3&&p.d>=route.length*(state.sector+1)*.25){const old=oldBest?.splits?.[state.sector];state.delta=old?state.time-old:null;state.splits.push(state.time);state.sector++;emit('split',{n:state.sector,delta:state.delta})}
 }
 function echo(){let t=state.time*10,i=t|0;if(!ghost||i>=ghost.length-1)return null;const v=k=>lerp(ghost[i][k],ghost[i+1][k],t-i);return {x:v(1)*.01,d:v(0)*.1,angle:v(2)*.001,boost:v(3),v:Math.max(0,ghost[i+1][0]-ghost[i][0])}}
 function recover(){if(state.finish||state.count>0||p.reset>0)return;p.x=0;p.vy=p.angle=p.steer=p.dir=p.slide=p.grip=0;p.v=Math.min(16,p.v*.53);p.reset=1.4;p.driftTime=p.drift=p.push=p.mini=0;emit('recover')}
 return Object.assign(state,{step,echo,recover})
}
export function standings(scores){return scores.map((pts,tag)=>({pts,tag,name:tag===7?'你':drivers[tag]})).sort((a,b)=>b.pts-a.pts||b.tag-a.tag)}

