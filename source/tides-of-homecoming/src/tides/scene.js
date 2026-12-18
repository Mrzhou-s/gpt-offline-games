let scene,W,H,pixels=1,anim=0;
const canvas=$('world');
const ctx=canvas.getContext('2d',{alpha:false});
const ripples=[];
const minnows=arrayOf(21,i=>{
  const rng=seedRandom(i*1117+9754);
  return {
    x:rng(),y:.612+rng()*.285,dir:rng()>.36?-1:1,
    w:.024+rng()*.045,rate:.012+rng()*.018,phase:rng()*TAU
  };
});
function disturb(x,y,power=1) {
  ripples.push({x,y,power,time:game.time});
  if(ripples.length>14)ripples.shift();
}
function drawRipples(c) {
  const unit=min(H,W*1.2);
  for(let j=ripples.length-1;j>=0;j--){
    const r=ripples[j], t=game.time-r.time;
    if(t>1.02){ ripples.splice(j,1);continue; }
    c.save();c.translate(W*r.x,H*r.y);
    const scale=unit*r.power;
    const color=p.night?'#8cffea':'#fffac1';
    c.globalAlpha=.86*(1-t)**2;
    for(let i=0;i<3;i++){
      const rx=scale*(.008+t*(.086-i*.024));
      oval(c,0,0,rx,rx*.236,null,color,max(1,unit*.002));
    }
    if(t<.6&&!p.motion) {
      for(let i=0;i<15;i++) {
        const u=sin(76.1*i);
        const x=u*scale*(.004+.097*t);
        const y=scale*(t*t*.65-t*(.147+.21*(i%5)/4));
        if(y>0)continue;
        const k=unit*(.00092+.00075*(i%4));
        oval(c,x,y,k,k*1.69,color,null,0,u*.46);
      }
    }
    c.restore();
  }
}
function drawShoals(c,t,night) {
  const unit=min(H,W*1.16);
  const [u,v]=schoolAt(game.time);
  c.save();
  for(let i=0;i<minnows.length;i++) {
    const fish=minnows[i];
    const x=(mod(fish.x+fish.dir*t*fish.rate,1.25)-.125)*W;
    const y=(fish.y+.014*sin(t*.48+fish.phase))*H;
    const r=fish.w*unit;
    const id=night?12+i%9:p.zone*4+i%3;
    c.globalAlpha=clamp(.14+(y/H-.62)*.85);
    swim(c,id,x,y,r,t+fish.phase,fish.dir,true);
    c.globalAlpha*=.39;
    oval(c,x+r*.084,y-r*.073,r*.104,r*.021,'#7effff',null,0,fish.dir*.14);
  }
  c.restore();
  if(!resting()||night||game.mode!=='fish'||game.photo)return;
  const radius=min(W*.072,H*.09),x=u*W,y=v*H;
  c.save();c.translate(x,y);
  for(let i=0;i<5;i++){
    const a=t*.59+i*2.36;
    c.globalAlpha=.51;
    swim(c,p.zone*4+i%3,cos(a)*radius*.62,sin(a)*radius*.21,radius*(.4+(i%3)*.12),a*3,sin(a)>0?-1:1,true);
  }
  c.globalAlpha=1;
  glow(c,0,0,radius*1.28,'#29ffdb',.38,.49);
  for(let i=0;i<3;i++){
    const phase=mod(t*.46+i/3,1);
    c.globalAlpha=(1-phase)*.66;
    const r=(.41+.68*phase)*radius;
    oval(c,0,0,r,r*.35,null,'#b1fff6',max(1,radius*.021));
  }
  c.globalAlpha=1;
  for(let i=0;i<5;i++){
    const a=i*19.65,r=radius*(.047+.05*sin(a+t*2.5));
    sparkle(c,radius*.81*cos(a),sin(a)*radius*.31,r,'#ffffa8',.28);
  }
  c.restore();
}
function drawBobber(c,x,y,t,s) {
  const unit=clamp(min(H*.00126,W*.00208),.54,2.3);
  c.save();c.translate(x,y);c.scale(unit,unit);
  const air=s.stage==='cast';
  const fishOn=['reel','bite','song'].includes(s.stage);
  const night=p.night,signal=night?'#8dfcdd':'#ffe897';
  if(!air) {
    // Keep the bobber distinct from the bridge and lighthouse reflections.
    c.save();c.scale(1,.72);
    c.fillStyle=radial(c,0,-14,68,'#06182eaf','#07203966','#11274200');
    c.fillRect(-69,-83,138,138);c.restore();
    glow(c,0,0,92,signal,night&&s.lit?.32:.19,.46);
    if(s.tug>0&&s.tug<1&&!s.slow){
      const q=s.tug;
      c.globalAlpha=(1-q)*.92;
      oval(c,0,0,22+q*48,7+q*17,null,'#fff2a8',3.1-q);
      c.globalAlpha=1;
    }
    for(let i=0;i<3;i++){
      const a=(i/3+t*.57)%1;
      c.globalAlpha=(1-a)*.82;
      oval(c,0,0,15+a*47,5+a*11,null,signal,2.2);
    }
    c.globalAlpha=1;
    oval(c,1,4,17,4,'#031e468c');
  }
  c.rotate(sin(t*(fishOn?12:2))*(fishOn?.29:.083));
  if(fishOn)c.translate(0,3+abs(sin(t*6))*5);
  const outline='#371d31';
  curve(c,[0,-9,0,-36],outline,6);
  curve(c,[0,-8,0,-37],signal,2.7);
  const lacquer=night?'#fa6525':'#fa452a';
  oval(c,0,-11,11,14,linear(c,-9,-17,6,0,'#fff19e',lacquer,'#b7202b'),outline,2.8);
  oval(c,0,-38,5.3,5.3,lacquer,outline,2.3);
  stroke(c,'M-10 -13 Q0 -9 10 -13 L10 -7 Q0 -3 -10 -7Z',null,0,'#fff7d9');
  oval(c,-4,-18.5,2.5,3.7,'#ffffcf',null,0,.48);
  glow(c,0,-38,32,'#ff9c2f',night&&s.lit?.89:.37);
  c.restore();
  if(s.stage==='bite'){
    const k=unit*(1+.08*sin(t*12));
    c.save();c.translate(x,y-77*unit);c.scale(k,k);
    glow(c,0,0,59,'#ffbe3a',.76);
    oval(c,0,0,23,23,'#feaf34','#fff3ba',3);
    c.fillStyle='#442135';c.font='900 39px Harbor';c.textAlign='center';c.fillText('!',0,14);
    c.restore();
  }
}
// Reserve the meter's actual screen area, including browser zoom and safe insets.
let floatLimit=.8;
function alignMeter() {
  const bar=$('playMeter');
  if(bar.hidden||!H){floatLimit=.8;return;}
  const box=bar.getBoundingClientRect();
  floatLimit=box.top>innerHeight*.5?clamp((box.top-34)/innerHeight,.57,.8):.8;
}
function driftWithFish(s,t) {
  const q=game.stage==='reel'?s.progress:s.hits/s.chart.times.length;
  const swell=s.move?sin(PI*s.phase):0;
  const zig=s.move==='double'?sin(TAU*s.phase)*.055:0;
  const offset={dash:.109,dive:.054,drift:-.061,leap:-.047}[s.move]||0;
  const dx=p.motion?0:offset*swell+zig+sin(t*3.8+s.angle)*.018;
  const dy=p.motion?0:(s.move==='dive'?.041*swell:0)+cos(t*4.52)*.012;
  s.x=clamp(lerp(s.initialX,.55,q)+dx,.481,.942);
  const surfaceY=lerp(s.initialY,.713,q)+dy;
  s.y=lerp(surfaceY,min(surfaceY,floatLimit),smooth(clamp(t*3.4)));
}
function sceneryState() {
  const s=game.cast,stage=game.stage;
  const flying=stage==='cast';
  const pulling=stage==='reel',song=stage==='song';
  const castAge=clamp(game.elapsed/.54);
  const power=pulling?s.tension:song?game.pulse*.84:stage==='bite'?.42:0;
  const lift=flying?sin(castAge*PI):pulling?power*.41:game.pulse*.15;
  if(pulling||song)driftWithFish(s,game.elapsed);
  const bobX=resting()?.675:s.x,bobY=resting()?.696:s.y;
  const fx=W*(bobX+sin(anim*1.32)*.003);
  const nibble=stage==='wait'&&s.nibbleAt?sin(PI*clamp((game.elapsed-s.nibbleAt)/.19)):0;
  const fy=H*(bobY+cos(anim*2.67)*.004+.012*nibble+(stage==='bite'?.032:0));
  const tug=stage==='wait'&&s.nibbleAt?clamp((game.elapsed-s.nibbleAt)/.44):0;
  return {fx,fy,stage,lift,power,castAge,tug,lit:p.lit,count:caught(12),beat:game.pulse,
    slow:p.motion,dt:0,...shoreAlmanac()};
}
function rebuildScene(s=sceneryState()) {
  if(!W || !pictures.whale)return;
  ripples.length=0;
  if(p.night){
    const boat=makeNightBoat(W,H);
    scene={sky:makeNightLandscape(W,H,s),actor:boat.draw,front:boat.front,silver:boat.silver,phase:s.phase,weather:s.weather};
  }else scene={sky:makeSea(W,H,p.zone),actor:makeSailor(W,H,p.zone)};
}

function fightingFish(c,s,k) {
  const bait=game.cast;
  const size=min(W,H)*(.077+bait.fish.tier*.028);
  const phase=bait.phase;
  const leap=bait.move==='leap'&&!p.motion;
  const deep=bait.move==='dive';
  const crest=sin(phase*PI);
  const x=s.fx+size*.173;
  const y=s.fy+9*k;
  c.save();
  c.globalAlpha=deep?.53-.4*crest:.5;
  swim(c,bait.fish.id,x,y,size,anim*2,-1,true);
  c.globalAlpha=1;
  if(leap){
    const h=min(H*.194,size*1.42);
    c.save();c.translate(x,y-h*crest);
    c.rotate(.72*cos(phase*PI));
    c.globalAlpha=min(1,crest*4);
    glow(c,0,0,size*1.18,bait.fish.light,.4);
    swim(c,bait.fish.id,0,0,size*(1+.25*crest),anim*1.64,-1);
    c.restore();
  }
  const age=game.elapsed-bait.lastWave;
  if(age<.56&&!p.motion) {
    const q=age/.56;
    c.globalAlpha=1-q;
    const r=size*(.2+q*1.19);
    oval(c,x,y,r,r*.32,null,'#fff0ac',k*3);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      sparkle(c,x+r*cos(a),y+r*.34*sin(a)-size*q*.7,k*(3+7*q),'#fff8a6',q*PI);
    }
  }
  c.restore();
}
function paintFishery(c,dt) {
  const s=sceneryState();
  if(p.night&&(scene.phase!==s.phase||scene.weather!==s.weather))rebuildScene(s);
  shoreSkyLabel(s);
  s.dt=dt;
  c.save();
  scene.sky(c,anim,p.night?s:chanting(2)||spiritMoon());
  if(!p.night&&s.air.sky===1){
    c.fillStyle=linear(c,0,H*.08,0,H*.86,'#d4e7f100',[.45,'#b1cad979'],'#92b5d406');
    c.fillRect(0,0,W,H);
  }
  drawShoals(c,anim,p.night);
  scene.silver?.(c,anim,s);
  const [x,y]=scene.actor(c,anim,s);
  const air=s.stage==='cast',reeling=s.stage==='reel';
  const k=clamp(min(H*.00111,W*.00204),.49,2.3);
  if(air) {
    const q=smooth(s.castAge);
    s.fx=lerp(x,s.fx,q);
    s.fy=lerp(y,s.fy,q)-H*sin(q*PI)*.26;
  }
  const mid=(x+s.fx)*.5+W*.021+sin(anim*1.22)*W*.004;
  const sag=H*(air?-.15:reeling?.004:.043);
  const curveY=(y+s.fy)*.5+sag;
  const drop=reeling?0:24*k;
  const points=[x,y,mid,curveY,s.fx,s.fy-drop];
  curve(c,points,p.night?'#081628a1':'#271739a6',2.51*k);
  curve(c,points,p.night?'#ffdf9ecf':'#fff8d4da',1.21*k);
  if(['reel','song','bite'].includes(s.stage))fightingFish(c,s,k);
  drawBobber(c,s.fx,s.fy,anim,s);
  drawRipples(c);
  scene.front?.(c,anim,s);
  landedFish(c);
  if(s.air.sky===2||s.air.sky===4)rainVeil(c,{rain:s.air.sky===2?.8:.46,time:anim,weather:s.air,yaw:p.sea.yaw});
  if(p.aurora&&p.crossings&&!p.motion){
    const rng=seedRandom(2541);
    for(let i=0;i<56;i++) {
      const v=mod(rng()+anim*(.027+rng()*.038),1);
      const x=W*(rng()+.071*sin(v*4+i));
      const y=H*v;
      const size=(1+sin(anim*1.58+i))*H*.0047;
      const color=['#9affd5','#ff9cf3','#ffd88c','#a0ccff'][i%4];
      c.globalAlpha=sin(v*PI)*.68;
      glow(c,x,y,size*4,color,.39);sparkle(c,x,y,size,color,v*3);
    }
    c.globalAlpha=1;
  }
  if(game.stage==='win'&&game.elapsed<1.72&&!p.motion) {
    const rng=seedRandom(42);
    const q=game.elapsed/1.72;
    for(let i=0;i<49;i++){
      const vx=(rng()-.5)*W*.71,vy=rng()*.36+.27;
      const u=W*.5+vx*q,v=H*(.59-vy*q+q*q*.85);
      c.globalAlpha=1-q;
      sparkle(c,u,v,(3+9*rng())*k,i%3?'#fff89c':'#c2ffff',q*i);
    }
  }
  c.restore();
}
function vignette(c) {
  if(game.photo)return;
  c.fillStyle=linear(c,0,0,0,H,'#030d2466',[.193,'#09164000'],[.68,'#07162b00'],[.85,'#03133151'],'#010c26db');
  c.fillRect(0,0,W,H);
  if(game.flash>0&&!p.motion) {
    c.save();c.globalAlpha=.23*game.flash;
    c.fillStyle='#fffbac';c.fillRect(0,0,W,H);c.restore();
  }
}
