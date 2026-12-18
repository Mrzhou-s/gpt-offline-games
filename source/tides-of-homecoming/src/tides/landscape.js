/* Claude's moon calendar and shrine concept. The ink wash and shrine are
   drawn offline. The dynamic reflection samples a combined sky buffer. */
function moonFace(c,x,y,r,phase) {
  c.save();c.translate(x,y);
  const full=phase===4;
  const dark=phase===0;
  glow(c,0,0,r*3.1,'#88e9ed',full?.65:dark?.19:.38);
  glow(c,0,0,r*1.32,'#fff5bc',full?.71:.27);
  oval(c,0,0,r,r,'#163465','#cffcfc',r*.018);
  c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  const terminator=cos(phase*PI/4);
  if(phase>4)c.scale(-1,1);
  c.beginPath();c.arc(0,0,r,-PI/2,PI/2);
  for(let i=0;i<=72;i++){
    const a=i/72*PI;
    c.lineTo(r*terminator*sin(a),r*cos(a));
  }
  c.closePath();
  c.fillStyle=radial(c,-r*.28,-r*.33,2*r,'#ffffee','#fff1c7','#edb18e');
  if(!dark)c.fill();
  c.clip();
  const rnd=seedRandom(13);
  for(let i=0;i<111;i++){
    const a=rnd()*TAU,m=(.35+.69*rnd())*r;
    const dx=m*cos(a),dy=m*sin(a);
    const radius=r*(.009+.13*rnd()**3);
    oval(c,dx,dy,radius,radius*.941,i%2?'#bda07d13':'#d7968213');
  }
  c.restore();
  for(const scale of [1.09,1.155])oval(c,x,y,r*scale,r*scale,null,'#eafce98b',max(.45,r*.007));
  for(let i=0;i<8;i++) {
    const a=i*.125*TAU;
    sparkle(c,x+cos(a)*r*1.154,y+sin(a)*r*1.154,i%2?r*.04:r*.083,'#fff9d0',a);
  }
}
function moonPicture(phase) {
  if(!viewURL['moon'+phase]){
    const pic=surface(148,148);
    moonFace(pic.getContext('2d'),74,74,47,phase);
    viewURL['moon'+phase]=pic.toDataURL();
  }
  return viewURL['moon'+phase];
}

function drawMoonBridge(cx,center,waterline,bridgeW) {
  const tall=bridgeW*480/1260;
  const bridge=surface(bridgeW,tall);
  const span=bridge.getContext('2d');
  span.drawImage(pictures.bridge,0,0,bridgeW,tall);
  span.globalCompositeOperation='destination-in';
  span.fillStyle=linear(span,0,0,bridgeW,0,'#ffffff00',[.083,'#fff'],[.926,'#fff'],'#ffffff00');
  span.fillRect(0,0,bridgeW,tall);
  cx.drawImage(bridge,center-bridgeW*.5,waterline-tall,bridgeW,tall);
}

function makeNightLandscape(W,H,s) {
  const WL=round(H*.495),aspect=W/H;
  const {weather,phase,count}=s;
  const skyLayer=surface(W,WL),cx=skyLayer.getContext('2d');
  const moonX=W*.498,moonY=WL*(aspect<1?.465:.351);
  const moonR=min(W*.112,H*.079);
  const moonFull=phase===4;
  const bridgeW=min(H*1.045,W*(aspect<1?.847:.57));
  const shrineW=min(H*.481,W*(aspect<1?.476:.324));
  const scale=shrineW/800;
  const shrineX=W-shrineW+(aspect<1?shrineW*.144:0);
  const shrineY=WL-714*scale;
  const rng=seedRandom(403);
  const shimmer=makeShimmer(W,H,WL,3);
  const shrineLayer=surface(W,WL);
  const spires=shrineLayer.getContext('2d');
  cx.drawImage(pictures.valley,0,0,W,WL);
  if(weather==='rain'||weather==='mist') {
    cx.fillStyle=weather==='rain'?'#06142d7e':'#78bcb857';cx.fillRect(0,0,W,WL);
  }
  // Starlight and the halo of the lunar dial.
  const rngStar=seedRandom(42);
  for(let i=0;i<(weather==='rain'?37:212);i++){
    const sx=rngStar()*W,sy=rngStar()*WL*.81;
    const radius=min(W,H)*(.00047+rngStar()*.00149);
    const a=.24+.6*rngStar();
    cx.globalAlpha=a;
    if(i%15===0)sparkle(cx,sx,sy,radius*3.51,'#cefffd',.31);
    else oval(cx,sx,sy,radius,radius,'#e4fffd');
  }
  cx.globalAlpha=1;
  moonFace(cx,moonX,moonY,moonR,phase);
  if(weather==='rain') {
    cx.fillStyle='#07152e4c';cx.fillRect(0,0,W,WL);
  }
  glow(cx,moonX,WL,moonR*2.7,'#99ebd6',.6,.4);
  drawMoonBridge(cx,W*.5,WL+3,bridgeW);
  spires.drawImage(pictures.shrine,shrineX,shrineY,shrineW,720*scale);
  // Twelve actual lights, in pairs hanging from the lower eaves.
  const lanternPositions=[[242,489],[605,489],[215,392],[640,392],[262,307],[597,307],
       [290,230],[568,230],[301,170],[551,170],[320,115],[530,115]];
  lanternPositions.forEach(([u,v],i)=>{
    const x=shrineX+u*scale,y=shrineY+v*scale;
    const lit=count>i,r=max(2,scale*9);
    curve(spires,[x,y-r*3,x,y+r*2.4],lit?'#ffc449':'#5d2038',r*.26);
    if(lit)glow(spires,x,y,r*7,'#ff8521',.81);
    oval(spires,x,y,r*.96,r*1.4,lit?'#fff39f':'#6f183c','#fda459',max(.7,r*.21));
    if(lit)sparkle(spires,x,y,r*2.38,'#fffbce');
  });
  cx.drawImage(shrineLayer,0,0);
  const reflection=surface(W,WL);
  const rc=reflection.getContext('2d');
  rc.drawImage(skyLayer,0,0);
  rc.globalCompositeOperation='destination-in';
  rc.fillStyle=linear(rc,0,WL,0,0,'#ffffffdd',[.38,'#ffffff70'],'#ffffff00');
  rc.fillRect(0,0,W,WL);
  const drops=arrayOf(95,()=>({x:rng(),y:rng(),v:rng(),p:rng()*TAU}));
  const skyLanterns=arrayOf(42,()=>({x:rng(),y:rng(),p:rng()*TAU,r:rng()}));
  const haze=arrayOf(24,()=>({x:rng(),y:rng(),v:rng(),r:rng()}));
  const petals=arrayOf(22,()=>({x:rng(),y:rng(),k:rng(),v:rng()}));
  const water=pictures.sea3;
  const dragon=p.dragon?makeSpirit(W*.54,H*.7,true):null;
  return function draw(c,t,s) {
    c.save();
    c.drawImage(skyLayer,0,0);
    if(dragon&&p.dragon&&(spiritMoon()||p.sea.clock<p.sea.spiritUntil)){
      const length=min(W*.557,H*.74);
      const lift=aspect<1?.302:.235;
      dragon(c,W*(.466+.086*sin(t*.114)),H*(lift+.033*sin(t*.47)),length,t);
    }
    if(s.beat>.1)glow(c,moonX,moonY,moonR*2.6,'#f5f8db',s.beat*.28);
    // Waterfall spray travels through the painted mineral pigments.
    c.save();c.globalCompositeOperation='lighter';
    for(const drop of drops) {
      const u=mod(drop.y+t*(.47+drop.v*.55),1);
      const x=W*(.171+(drop.x-.5)*(.04+.023*u));
      const y=WL*(.49+.51*u);
      c.globalAlpha=sin(PI*u)*.38;
      curve(c,[x,y,x-.004*W*u,y+WL*(.017+.04*drop.v)],'#9afff1',max(.55,W*.0009));
    }
    c.restore();
    glow(c,W*.17,WL,WL*.25,'#38d6d8',.48+.07*cos(t*2));
    // Small paper lanterns drifting up from the shrine.
    const lights=9+count*2+(moonFull?8:0);
    for(let i=0;i<lights;i++){
      const a=skyLanterns[i];
      const z=mod(a.y+t*(.013+a.r*.019),1);
      const x=W*(.308+a.x*.62+.014*sin(t*.56+a.p)-.163*z);
      const y=WL*(.856-z*.98);
      if(y<0 || abs(x-moonX)<moonR*1.4&&abs(y-moonY)<moonR*1.2)continue;
      const r=min(H,W)*(.0015+a.r**3*.0045);
      c.save();c.globalAlpha=clamp(sin(z*PI)*1.62);
      glow(c,x,y,r*5.3,'#ff9c38',.86);
      c.translate(x,y);c.rotate(.12*sin(t*.86+a.p));
      c.fillStyle=linear(c,0,-r,0,r,'#fc4c26','#ffb641','#fff9ab');
      c.fillRect(-r*.74,-r,r*1.54,r*2.3);c.restore();
    }
    refract(c,water,0,WL,W,H-WL,t,.68);
    refract(c,reflection,0,WL-1,W,WL,t,.89,true,146);
    shimmer(c,t);
    for(const a of haze) {
      const x=W*(mod(a.x+t*.005,1.4)-.18);
      const y=WL*(.93+a.y*.15);
      const r=H*(.164+.344*a.r);
      glow(c,x,y,r,'#87caf4',weather==='mist'?.27:.056,.109);
    }
    if(weather==='rain'||weather==='mist'){
      c.fillStyle=linear(c,0,WL*.39,0,H,'#bedce100','#8eb5da38','#80bde708');
      c.fillRect(0,0,W,H);
    }
    for(const a of petals){
      const u=mod(a.x-t*.009+.006*cos(t+a.k*14),1);
      const y=WL+(H-WL)*a.y+cos(t*1.6+a.v*4)*5;
      const size=max(1.8,W*.004)*(.5+a.k);
      oval(c,W*u,y,size,size*.34,'#fe87a6b0',null,0,.36*sin(t+a.v*4));
    }
    c.restore();
  };
}
