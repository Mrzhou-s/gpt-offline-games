import {clamp,damp,rng,sin,smooth} from '../core.js';

// Shared engine oscillators, separate tyres and slipstream. Scheduling
// follows audio time so shifts and throttle decay survive low frame rates.
export function tourSound({ctx,sfx,noise,gain,filt,set,rev,drive,wind,tire,skid,flare,filter}){
 const layers=[],rand=rng(63183);
 function band(buffer,hz,q,offset){
  const volume=gain(sfx,0),eq=filt(volume,'bandpass',hz,q);
  const src=ctx.createBufferSource();
  src.buffer=buffer;src.loop=true;src.connect(eq);src.start(0,offset);
  layers.push(volume.gain);
  return (level,frequency,speed=1)=>{
   set(volume.gain,level,.081);set(eq.frequency,frequency,.113);
   set(src.playbackRate,speed,.105)
  }
 }
 // A distance-driven tread: independent impulses with short attack and a
 // long, damped suspension tail. The loop seam is silent on both sides.
 const track=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
 const samples=track.getChannelData(0),rate=ctx.sampleRate;
 for(let t=.01;t<4.8;t+=rand(.008,.092)){
  const hit=rand()**3,f=rand(58,114),level=.14+.48*hit;
  for(let j=0;j<rate*.122;j++){
   const u=j/rate,body=sin(6.283*f*u*(1-u*2.1))*Math.exp(-u*36);
   const grit=rand(-1,1)*Math.exp(-u*136);
   samples[Math.floor(t*rate)+j]+=level*(grit+.76*body)*Math.min(1,u*670)
  }
 }
 const tread=band(noise,365,.76,.37),air=band(noise,1460,.52,1.23);
 const scrub=band(noise,930,.85,.92),rattle=band(track,198,.4,0);
 const gears=[0,12,22,32,43,55,69];
 let last=-1,speed=0,gear=1,shift=-1,load=0,snow=0,sand=0,loose=0;
 function update({p,area,car,auto}){
  const now=ctx.currentTime,v=Math.abs(p.v),first=last<0||now-last>.42;
  const dt=first?.016:clamp(now-last,0,.1);
  last=now;
  if(first||v<1&&speed>4){
   speed=v;gear=1;while(gear<6&&v>gears[gear])gear++;
   shift=-1;snow=+(area===2);sand=+(area===6);loose=p.loose;load=0
  }
  const accel=clamp((v-speed)/Math.max(.001,dt*12),-1,1);
  speed=v;
  let next=gear;
  if(v>gears[gear]&&gear<6)next++;
  else if(v<gears[gear-1]-2.1&&gear>1)next--;
  if(next!==gear&&now-shift>.27){shift=now;gear=next}
  const dip=clamp(1-(now-shift)/.19)**2;
  const cruise=smooth(clamp((v-19)/25)),rush=clamp(v/61);
  const powered=p.gas||p.v<-.2||auto;
  const throttle=p.brake?0:powered ? .64-.34*cruise+.31*Math.max(0,accel)+p.boost*.08 : .07;
  load=damp(load,clamp(throttle),throttle>load?8:4,dt);
  loose=damp(loose,p.loose,14,dt);snow=damp(snow,+(area===2),2,dt);sand=damp(sand,+(area===6),2,dt);
  const rpm=clamp(gear===1?.16+.77*v/gears[1]:.56+.34*(v-gears[gear-1])/(gears[gear]-gears[gear-1]),.16,1);
  const gust=.55*sin(now*.86+car)+.29*sin(now*2.31)+.16*sin(now*3.93+.8);
  const pitch=(26+96*rpm+load*7-8*dip+gust*1.19)*(1+(car%3-1)*.045);
  for(let i=0;i<3;i++)set(rev[i].frequency,pitch*[1,2.011,.499][i]+.47*sin(now*(4+i)),.056);
  set(filter.frequency,250+load*551+202*rush-125*cruise+gust*26,.092);
  set(drive.gain,(.16+.188*load-.044*cruise)*(.99-.41*dip),.044);
  set(wind.gain,rush*rush*(.31+.044*gust),.14);
  set(flare.gain,p.boost*(.018+.064*load),.12);
  const slip=clamp(p.slide*.87+p.brake*.26+Math.abs(p.steer)*rush*.33);
  set(tire.gain,slip*clamp(v/19)*(.46-.36*loose),.052);
  set(skid.frequency,910+490*rush+gust*63);
  air((.045+.117*rush)*rush*(1+.145*gust),990+540*rush+gust*167,.84+.16*rush+.037*gust);
  tread(clamp(v/11)*(.129+.15*rush)*(1-.73*loose),242+348*rush+38*gust,.61+.59*rush);
  const scrubSpeed=clamp(v/15),roll=loose*clamp(v/5);
  scrub(roll*(.24+.12*scrubSpeed+.094*slip-.052*snow),780+493*scrubSpeed+490*snow-374*sand+gust*93,.54+.55*scrubSpeed);
  rattle(roll*(.49+.33*scrubSpeed+.23*slip)*(1-.56*snow+.23*sand),162+168*scrubSpeed+462*sand+88*snow,.31+clamp(v/19,0,1.4));
 }
 return {update,fade(){last=-1;for(const param of layers)set(param,0,.032)}}
}
