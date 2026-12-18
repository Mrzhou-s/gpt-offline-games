function skyBloom(c,t) {
  // Each burst has its own radial acceleration and fading trail.
  c.save();c.globalCompositeOperation='lighter';
  const unit=min(W,H);
  for(let j=0;j<5;j++) {
    const start=t*.54+j*.94;
    const n=floor(start/2);
    const age=mod(start,2);
    if(age>1.18)continue;
    const rng=seedRandom(91539+j*1241+n*11977);
    const x=W*(j%2?.612+rng()*.28:.07+rng()*.32),y=H*(.13+.23*rng());
    const color=['#ffe087','#fc809c','#a8ffee','#8ed6ff','#e99afa'][mod(j+n,5)];
    const scale=unit*(.061+rng()*.104);
    if(age<.23) {
      const yy=y+(.23-age)*H*.96;
      curve(c,[x,yy,x,yy+.042*H],color,1.64);
      glow(c,x,yy,unit*.025,color,.89);
      sparkle(c,x,yy,unit*.012,'#fff9dd');
      continue;
    }
    const q=(age-.23)/.95;
    const speed=1-(1-q)**3;
    c.globalAlpha=(1-q)**1.4;
    for(let i=0;i<55;i++){
      const angle=TAU*i/55+rng()*.04;
      const d=scale*(i%4===0?.55:1)*(.82+rng()*.26);
      const dx=d*cos(angle),dy=d*sin(angle);
      const height=scale*q*q*.54;
      const headX=x+speed*dx,headY=y+speed*dy+height;
      const tail=1-(1-max(0,q-.093))**3;
      curve(c,[x+tail*dx,y+tail*dy+height*.84,headX,headY],color,unit*.0024);
      sparkle(c,headX,headY,unit*.0046*(1+.5*sin(i+q*26)),i%4?color:'#ffffff',angle);
    }
    glow(c,x,y,scale,color,.59*(1-q));
  }
  c.restore();
}
function lanternFest(c,t) {
  c.save();
  const unit=min(W,H);
  const rng=seedRandom(93281);
  for(let i=0;i<45;i++) {
    const phase=mod(rng()+t*(.062+.048*rng()),1);
    const x=(rng()*.9+.046+sin(i+t*.53)*.052)*W;
    const y=H*(.665-.733*phase);
    const r=unit*(.0036+.013*rng()**3);
    c.save();c.globalAlpha=clamp(3*sin(phase*PI))*.91;
    c.translate(x,y);c.rotate(.105*sin(i+t));
    glow(c,0,0,r*5,'#ff7c13',.52);
    c.scale(r/8,r/8);
    stroke(c,'M-8 -11 Q0 -15 8 -11 L6 10 Q0 14 -6 10Z','#af411f',.7,
      linear(c,0,-11,0,11,'#ef4425','#ff8e37','#fff9ad'));
    curve(c,[-5,-9,-4,10],'#fff18c',.9);
    curve(c,[3,-9,2,10],'#ffdf72',.84);
    oval(c,0,10,5.9,1.4,'#a05337');
    oval(c,0,7,1.67,4,'#ffffcd');
    c.restore();
  }
  c.restore();
}
function landedFish(c) {
  const res=game.result;
  if(game.stage!=='win'||p.motion||!res?.f)return;
  const legendary=res.f.tier===3;
  if(res.complete||res.allNight) {
    if(p.night)lanternFest(c,game.elapsed);
    else skyBloom(c,game.elapsed);
  }
  const q=game.elapsed/((legendary||res.glint)?1.94:1.18);
  if(q>1)return;
  const unit=min(W,H);
  const height=(legendary?.407:.344)*H;
  const u=sin(PI*q);
  const origin=game.cast;
  const size=unit*(.143+.038*res.f.tier)*(1+.24*u);
  const left=lerp(.45,origin.x,.29)*W;
  const x=lerp(left,W*.598,q)+sin(q*PI)*W*.034;
  const y=lerp(H*.716,H*.696,q)-u*height;
  c.save();c.globalAlpha=clamp(6*u);
  const tint=res.glint?'#ffea82':colors[res.f.tier];
  glow(c,x,y,size*.94,tint,.4);
  c.translate(x,y);
  c.rotate(-.69*cos(q*PI));
  if(legendary||res.glint) {
    for(let i=0;i<3;i++){
      const radius=size*(.47+mod(q+i/3,1)*.27);
      oval(c,0,0,radius,radius*.83,null,tint+'64',unit*.0018,q*PI);
    }
    for(let j=0;j<21;j++){
      const a=TAU*j/21+q;
      const r=size*(.51+.134*sin(a*4+q));
      sparkle(c,cos(a)*r,sin(a)*r*.77,unit*(.005+.008*abs(cos(3*a))),tint,q*2);
    }
  }
  swim(c,res.f.id,0,0,size,anim*1.15);
  c.restore();
}
function northernLights(c,t,colors) {
  // Draw nested ribbons from their crest to a transparent upper edge.
  for(let j=0;j<colors.length;j++) {
    const band=H*(.55+j*.046);
    const line=new Path2D();
    for(let i=0;i<=112;i++) {
      const u=i/112;
      const y=band+H*(.077*sin(u*10+t+j*.37)+.064*cos(u*6.1+1.6*t));
      line.lineTo(u*W,y);
    }
    const upper=H*.218;
    const ribbon=new Path2D(line);
    for(let i=112;i>=0;i--) {
      const u=i/112;
      const y=band+H*(.077*sin(u*10+t+j*.37)+.064*cos(u*6.1+1.6*t));
      ribbon.lineTo(u*W,y-upper*.085);
    }
    ribbon.closePath();
    c.save();
    c.fillStyle=colors[j];
    for(let i=0;i<28;i++) {
      c.globalAlpha=(1-i/27)**2*.047;
      c.fill(ribbon);
      c.translate(0,-upper/27);
    }
    c.restore();
    c.save();
    c.lineWidth=max(1,H*.0016);
    c.strokeStyle=colors[j]+'6a';
    c.stroke(line);
    c.restore();
  }
}
function whaleEncore(c,t) {
  const seconds=t;
  const u=clamp(seconds/3.5);
  const colors=['#99fff4','#b2bbff','#ffa8f4','#ffdc9d'];
  const unit=min(W,H);
  c.save();c.globalCompositeOperation='lighter';
  northernLights(c,seconds,colors);
  const rng=seedRandom(134);
  for(let j=0;j<157;j++){
    const a=TAU*rng(),d=rng()**.6;
    const x=cos(a)*d*W*.73,y=sin(a)*d*H*.81;
    c.globalAlpha=sin(PI*u)*.85;
    const at=.075+u**.57;
    const tail=at-.062*(1-u);
    curve(c,[W*.5+x*tail,H*.5+y*tail,W*.5+x*at,H*.5+y*at],colors[j%4],unit*.002);
    sparkle(c,W*.5+x*at,H*.5+y*at,unit*.008*rng(),'#fffad2');
  }
  c.restore();
  skyBloom(c,t+.13);
  c.save();
  c.globalAlpha=clamp((t-.24)*1.54);
  const y=H*.564;
  glow(c,W*.5,y,unit*.43,'#5adcf8',.49,.38);
  c.shadowColor='#191145';c.shadowBlur=14;
  c.fillStyle='#fff2c3';c.textAlign='center';c.textBaseline='middle';
  c.font=`650 ${unit*.118}px Harbor`;
  c.fillText('云海鲸歌',W*.5,y);
  c.font=`bold ${clamp(unit*.026,13*pixels,31*pixels)}px Harbor`;
  c.fillStyle='#e9ffff';
  c.fillText('群鲸回应了你的旋律',W*.5,y+unit*.11);
  c.restore();
}
