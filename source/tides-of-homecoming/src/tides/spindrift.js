const podJumps=[
    [0,5.57,.59,2,37,646,5.9],[.32,6.5,.65,-49,-8,640,6.8],
    [2.13,6.6,.55,-31,18,621,5.22],[4.22,6.35,.46,-18,29,639,6.1],
    [5.27,5.11,.38,-39,-3,625,4.79]
  ];
// Two impact points in world space. Rings are composited by the sea shader,
// so they stay below hulls and rocks; the broken crown uses the same clock.
function impactPair(v){
  const m=v.calling,pod=v.festival>0;
  if(v.race||(!pod&&(!m||v.time<m.t||v.time-m.t>9.4)))return null;
  const age=pod?v.festival:v.time-m.t;
  const k=pod?1.43:m.k,x=pod?-.5:m.x,z=pod?631:m.z;
  const dir=pod?PI/2:m.a+m.side*PI/2;
  function impact(d,stamp){
    return [x+sin(dir)*k*d,z+cos(dir)*k*d,age-stamp];
  }
  // Leading edge of muzzle at the surface, not the geometric centre.
  return {k,dir,gem:pod?0:+!!m.jade,
    rise:impact(pod?-13.95:-10.6,pod?1.11:1.03),
    fall:impact(pod?14.4:13.9,pod?6.52:m.jade?4.82:4.53)};
}
function impactStep(v,dt){
  const pair=impactPair(v);
  if(!pair)return;
  for(const [i,[x,z,t]] of [pair.rise,pair.fall].entries()){
    if(t>=0&&t<dt&&Math.hypot(x-v.x,z-v.z)<97)audio.play(i?'soundDown':'soundUp');
  }
}
function drawSpindrift(c,cam,v){
  const pair=impactPair(v);
  if(!pair)return;
  const player=cam.screen(v.x,2.5,v.z);
  const near=(x,z)=>clamp((Math.hypot(x-v.x,z-v.z)-9)/11);
  const gust=sin((v.weather?.yaw||0)-cam.bearing)*(v.weather?.strength||0);
  function breakWater(at,k,seed,drop=false,small=false){
    const [x,z,age]=at;
    const scale=small?.59:k>.99?1.27:1;
    const t=age/scale;
    if(t<0||t>3.7)return;
    const [u,y,d]=cam.screen(x,.08,z);
    if(d<8||d>138||!lineOfSight(cam,x,1.6,z))return;
    const unit=H*cam.lens[1]*.5*k/d;
    if(u<-unit*14||u>W+unit*14||y<0||y>H+unit*9)return;
    const opacity=(small?.68:1)*near(x,z)*smooth(clamp((138-d)/48))*(1-.55*(v.mist||0));
    if(opacity<.01)return;
    const rng=seedRandom(seed);
    // A rolling, translucent Hokusai-like lip with little fingers of spray.
    // Every jet has a distinct take-off time, azimuth and flight time.
    c.save();c.translate(u,y);c.scale(unit,unit);
    const envelope=opacity*clamp(t*3.75)*smooth(clamp((3.4-t)/1.95));
    const fade=pair.gem?'#32fbdb':'#7fddff';
    glow(c,0,-.84,9.3,fade,envelope*.42,.43);
    const pitch=clamp(cam.eye[1]/d,.045,.64);
    const count=small?17:p.motion?23:33;
    for(let j=0;j<count;j++){
      const a=TAU*(j+rng()*.74)/count;
      const dx=cos(a),dy=sin(a)*pitch,span=(drop?1.9:1.54)+rng()*.68;
      const delay=rng()*.94+.14*abs(dx),q=(t-delay)/span;
      const peak=(2.7+4.4*rng())*(drop?1.14:.93)*(.57+.43*abs(dx));
      const radius=1.21+1.92*rng(),throwR=3.77+6.73*rng(),thick=.4+rng()*1.6;
      const lamp=rng();
      if(q<=0||q>=1)continue;
      const f=4*q*(1-q),r=radius+q*throwR;
      const bx=dx*(radius+q*throwR*.24),by=dy*r;
      const tx=dx*r+q*q*gust*1.4,ty=by-peak*f;
      const w=thick*(1-q*.73),alpha=opacity*sqrt(f)*(.44+.38*lamp);
      c.globalAlpha=alpha;
      c.fillStyle=linear(c,bx,by+.13,tx,ty,'#0a99dd08',pair.gem?'#1fd4ba8d':'#41bdff7d','#ddffff');
      c.beginPath();c.moveTo(bx-w,by);
      c.quadraticCurveTo(bx-w*.38,lerp(by,ty,.57),tx,ty);
      c.quadraticCurveTo(bx+w*.7,lerp(by,ty,.36),bx+w,by);
      c.fill();
      c.globalAlpha*=.74;
      oval(c,tx,ty,w*.16,w*.28,'#eeffff',null,0,dx*.58);
      if(abs(dy)<pitch*.6){
        c.beginPath();c.moveTo(bx,by);
        c.quadraticCurveTo(bx,by-peak*f*.57,tx,ty);
        c.lineWidth=.046+.067*lamp;c.strokeStyle='#bbf5ff';c.stroke();
      }
    }
    const n=small?36:p.motion?57:162;
    for(let j=0;j<n;j++){
      const a=TAU*rng(),dt=t-rng()*1.35,q=dt/(1.39+rng()*1.02);
      const h=(1.6+7.89*rng())*(drop?1.06:.91);
      const r=1.2+q*(2.67+8.22*rng()),size=.023+.107*rng()**2;
      if(q<=0||q>=1)continue;
      const xx=r*cos(a)+gust*q*q*1.7,yy=sin(a)*pitch*r-h*4*q*(1-q);
      if(d>player[2]&&abs(u+xx*unit-player[0])<H*.046&&yy*unit+y>player[1]-H*.211)continue;
      c.globalAlpha=opacity*sqrt(sin(q*PI));
      oval(c,xx,yy,size,size*(1+1.42*abs(1-2*q)),j%13?'#f3ffff':'#ffdda0',null,0,(1-2*q)*cos(a)*.73);
    }
    c.restore();
  }
  breakWater(pair.rise,pair.k,8013);
  breakWater(pair.fall,pair.k,9904,true);
  if(v.festival)for(const [t,len,s,x1,x2,z] of podJumps){
    const a=v.festival-t;
    breakWater([lerp(x1,x2,.13)+s*8,z,a-len*.125],s,2222+z,false,true);
    breakWater([lerp(x1,x2,.66)+s*10,z,a-len*.662],s,891+z,true,true);
  }
}
