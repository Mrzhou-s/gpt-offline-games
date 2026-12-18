/* Water is shaded once, then refracted in screen space. The same function
   moves reflections in both worlds, including the lantern boat. */
function refract(c,image,x,y,w,h,t,roughness=1,reflection=false,rows=86) {
  const sh=image.height;
  const step=max(1,round(h/rows));
  const k=w*roughness/1320;
  c.save();
  if(reflection) {
    c.translate(0,y*2+h);
    c.scale(1,-1);
  }
  const padding=Math.ceil(13*k);
  for(let i=0;i<h;i+=step) {
    const u=i/h;
    const depth=reflection ? 1-u : u;
    const sway=sin(t*1.1+i*.17)*1.8+sin(t*1.8+u*18)*3.1+sin(i*.63-t*2)*2;
    const a=reflection ? 1.25 : .17+depth;
    const dx=round(sway*k*a);
    const dy=sin(31*u+t)*1.3+sin(u*103-t)*.88;
    const size=min(step,h-i);
    const sy=clamp(sh*(i+dy*a*roughness)/h,0,sh-size*sh/h);
    c.drawImage(image,0,sy,image.width,size*sh/h,x+dx-padding,y+i,w+2*padding,size);
  }
  c.restore();
}
function makeShimmer(W,H,waterY,zone) {
  const next=seedRandom(17);
  const night=zone===3;
  const sourceX=night?.498:.557;
  const warm=['#ffed9b','#fffbd0','#d7f9ff','#a2f6ff'][zone];
  const cool=['#bffaff','#9ffff2','#a1fbff','#9bfbfa'][zone];
  const dots=Array.from({length:night?230:320},(_,i)=>{
    const v=pow(next(),1.45);
    const sky=i%4!==0;
    const spread=(next()+next()+next()-1.5)*(.10+v*.25);
    return {
      x:sky?(sourceX+spread)*W:next()*W,y:lerp(waterY,H,v),
      scale:min(W,H)*(.0004+next()**3*.0026)*(1+v),
      phase:next()*TAU,speed:1.8+next()*2,v,
      bright:i%11===0,color:sky&&v<.49?warm:cool
    };
  });
  return function shimmer(c,t) {
    c.save();c.globalCompositeOperation='lighter';
    for(const m of dots) {
      const p=sin(m.phase+t*m.speed);
      if(p<-.24)continue;
      const size=m.scale*(.68+p*.33);
      const x=m.x+sin(m.phase+t*.7)*8*(.3+m.v);
      const y=m.y+cos(m.phase+t*1.06)*(1+2*m.v);
      c.fillStyle=m.color;c.globalAlpha=clamp((p+.24)*(.72-.37*m.v)*(night?.67:1));
      c.fillRect(x-size*1.6,y,size*3.2,max(.8,size*.46));
      if(m.bright && p>.4) {
        sparkle(c,x,y,(p-.4)*size*4.7,m.color,.22);
        glow(c,x,y,size*7,m.color,.38);
      }
    }
    c.restore();
  };
}
function gull(c,x,y,r,t,light) {
  const a=sin(t)*.49;
  c.save();c.translate(x,y);c.scale(r,r);
  c.rotate(.18*cos(t*.54));c.lineCap='round';
  c.beginPath();
  c.moveTo(-1,-.2-a);c.quadraticCurveTo(-.34,-.48-a*.45,0,.06);
  c.quadraticCurveTo(.49,-.61-a*.45,1,-.34-a);
  c.lineWidth=.143;c.strokeStyle=light?'#faf1da':'#4b3653';c.stroke();
  oval(c,-.05,.02,.22,.108,light?'#fff9d9':'#5f3554');
  c.restore();
}
function tinyShip(c,x,y,size,t,zone) {
  c.save();
  c.translate(x,y+sin(t)*1.5);c.scale(size/60,size/60);c.rotate(.041*sin(t));
  const color=['#9b4250','#3779a5','#392d83'][zone];
  const light=['#fff2b1','#fffdec','#b2d9ff'][zone];
  glow(c,-1,1,39,light,.26,.17);
  curve(c,[-31,1,10,1,64,3],light,1);
  stroke(c,'M-27 -6 L24 -6 L18 1 L-17 1Z',color,1,color);
  curve(c,[0,-5,0,-67],color,1.6);
  stroke(c,'M-2 -60 L-31 -11 Q-12 -15 -3 -9 Z M3 -54 Q26 -34 21 -13 L3 -10Z',color,.65,light);
  stroke(c,'M3 -52 L4 -14 Q15 -19 21 -15Z',null,0,'#ff905880');
  stroke(c,'M0 -67 L19 -63 L0 -60Z',null,0,'#fa6544');
  c.globalAlpha=.46;
  for(let i=0;i<9;i++)curve(c,[-10+sin(i+t)*6,4*i+4,9+cos(i+t)*6,4*i+4],i%3?color:light,2);
  c.restore();
}
function distantRange(c,W,H,horizon,zone) {
  const rng=seedRandom(zone+31);
  const colors=[
    ['#ffa370','#bc6377','#68446b','#2c3157'],
    ['#c9f4ec','#7fc8d3','#349caf','#165281'],
    ['#efa8d4','#ac72bf','#53429b','#232e72']
  ][zone];
  for(let j=0;j<4;j++){
    const height=H*[.26,.19,.13,.083][j];
    const base=horizon+j*H*.006;
    const unit=max(1,W/1000);
    let walk=.41;
    const path=new Path2D();
    path.moveTo(-1,base);
    for(let x=-1;x<W+unit;x+=unit) {
      const u=x/W;
      const distance=clamp((abs(u-.535)-j*.112-.022)*3.4);
      const peak=cos(27*u-j*.45+zone)*.14+cos(56*u+j*1.61)*.087+sin(136*u+j)*.036;
      walk=clamp(walk*.961+(.012+rng()*.017)+(rng()-.5)*.064,.15,.81);
      const amount=(walk+peak)*distance**1.06;
      const forest=j>1 ? (rng()<.04?1:.23)*rng()*H*.018 : 0;
      const y=base-max(0,height*amount+forest*distance);
      path.lineTo(x,y);
    }
    path.lineTo(W+2,base);path.closePath();
    const fill=linear(c,0,base-height,0,base,colors[j],colors[j]+(j===3?'fe':'ba'));
    stroke(c,path,null,0,fill);
  }
}
function armillary(c,x,y,r,t) {
  c.save();c.translate(x,y);
  glow(c,0,0,r*3.4,'#739eff',.66);
  for(let i=0;i<3;i++){
    const angle=t*.22+i*TAU/3;
    oval(c,0,0,r,r*.42,null,'#fae0b6',r*.036,angle);
    glow(c,cos(angle)*r,sin(angle)*r,r*.45,'#ffabee',.85);
    oval(c,cos(angle)*r,sin(angle)*r,r*.094,r*.094,'#fff7e0');
  }
  oval(c,0,0,r*.34,r*.34,'#fcf0ff');
  sparkle(c,0,0,r*.88,'#fff6d3',-t*.32);
  c.restore();
}
function windmill(c,x,y,r,t) {
  c.save();c.translate(x,y);c.scale(r/120,r/120);c.rotate(t*.28);
  for(let i=0;i<6;i++) {
    c.rotate(TAU/6);
    stroke(c,'M0 -119 L0 -34 Q12 -44 32 -98 Z','#5f4446',1.1,'#fff8d6');
    curve(c,[0,-111,28,-95],'#ea7d51',3.7);
    curve(c,[0,0,0,-122],'#613b42',4);
    curve(c,[1,0,1,-122],'#e6a067',1.6);
  }
  oval(c,0,0,10,10,'#c95937','#583041',2.8);
  oval(c,0,0,5,5,'#fff0ac');
  c.restore();
}

// The whole whale follows a flexible backbone. Its stars and trailing
// particles inherit the local bend, including the keystones on both flukes.
function makeWhale(W,H,zone) {
  const width=round(min(W*(W/H<1?.77:.5),H*.87));
  const height=round(width*448/1100);
  const body=surface(width+4,height+round(.18*height)+4);
  const b=body.getContext('2d');
  const img=pictures.whale;
  const rng=seedRandom(763);
  const motes=Array.from({length:150},()=>[rng(),rng(),rng(),rng()]);
  const gleams=[[.181,.51],[.403,.841],[.591,.329],[.721,.656],[.922,.415],[.769,.173]];
  const tint=['#ffde99','#ffffb9','#fda6fb'][zone];
  function offset(x,t) {
    return round((sin(t*1.37-x*4.2)*.077+sin(t*.8+x*3)*.017)*height*(1-x)**1.65+height*.09);
  }
  let prev=-1;
  return function skyWhale(c,t) {
    if(t-prev>.033 || t<prev) {
      b.clearRect(0,0,body.width,body.height);
      const dx=max(2,round(width/138));
      for(let x=0;x<width;x+=dx) {
        const size=min(dx,width-x);
        const q=offset(x/width,t);
        b.drawImage(img,x/width*img.width,0,size/width*img.width,img.height,x,q,size,height);
      }
      prev=t;
    }
    c.save();
    const portrait=W/H<1;
    const x=W*(portrait?.494:.468)+sin(.087*t)*width*.082;
    const y=H*(portrait?.269:.245)+cos(.45*t)*H*.014;
    c.translate(x,y);
    c.rotate(-.112+sin(.31*t)*.046);
    c.translate(-width*.5,-height*.59);
    // Stardust left in the whale's wake.
    c.save();c.globalCompositeOperation='lighter';
    for(const [a,d,phase,r] of motes) {
      const u=mod(a+t*.066,1);
      const xx=width*(.754-1.15*u);
      const yy=height*(.53+(d-.38)*(.22+u*.89)+sin(phase*5+t-u*7)*.07);
      const radius=width*(.0004+.005*r**4);
      c.globalAlpha=min(1,sin(u*PI)*1.38)*(.57+.38*sin(t*2+phase*16));
      if(r>.86)sparkle(c,xx,yy,radius*2.1,tint,phase);
      else oval(c,xx,yy,radius,radius,tint);
    }
    c.restore();
    c.drawImage(body,0,0);
    if(zone>0) {
      c.save();c.globalAlpha=.42;
      glow(c,.59*width,.33*height,.27*width,zone===1?'#43f1ff':'#bc47f7');
      c.restore();
    }
    gleams.forEach(([a,d],i)=>{
      const v=max(0,sin(t*1.9+i*1.7));
      if(!v)return;
      const u=width*a,j=height*d+offset(a,t);
      glow(c,u,j,width*.057,tint,v*.5);
      sparkle(c,u,j,width*.024*v,'#fffce2',.17);
    });
    c.restore();
  };
}

function makeSea(W,H,zone) {
  const horizon=round(H*.523);
  const base=surface(W,H);
  const b=base.getContext('2d');
  const aspect=W/H;
  const skyW=max(W,horizon*1.65);
  b.drawImage(pictures['sky'+zone],.557*(W-skyW),0,skyW,horizon+1);
  const light=['#fffed9','#ffffee','#f1faff'][zone];
  const color=['#ffb646','#fffbaa','#83daff'][zone];
  const sunX=.557*W,sunY=.858*horizon;
  const r=min(H*.061,W*.082);
  glow(b,sunX,sunY,r*3.22,color,.72);
  oval(b,sunX,sunY,r,r,light);
  glow(b,sunX,sunY,r*1.5,color,.37);
  if(zone===2) {
    const stars=seedRandom(521);
    for(let i=0;i<300;i++) {
      const x=stars()*W,y=stars()*horizon*.67;
      const size=stars()**5*W*.001;
      if(i%29===0) sparkle(b,x,y,2+stars()*5,light);
      else oval(b,x,y,1+size,1+size,'#fffbed95');
    }
  }
  const shore=surface(W,round(horizon+H*.021));
  distantRange(shore.getContext('2d'),W,H,horizon,zone);
  const whale=makeWhale(W,H,zone);
  const shimmer=makeShimmer(W,H,horizon,zone);
  const water=pictures['sea'+zone];
  const isle=pictures['isle'+zone];
  const size=min(H*.611,W*(aspect<1?.526:.373));
  const height=size*530/700;
  const x=W-size+(aspect<1?size*.11:0);
  const line=round(H*.564),y=round(line-height);
  const s=size/700;
  const mirror=surface(size,height);
  const g=mirror.getContext('2d');
  g.drawImage(isle,0,0,size,height);
  g.globalCompositeOperation='destination-in';
  g.fillStyle=linear(g,0,height,0,0,'#ffffffae','#ffffff26','#ffffff00');
  g.fillRect(0,0,size,height);
  const flock=seedRandom(51);
  const birds=Array.from({length:13},()=>[flock(),flock(),flock(),flock()]);
  const breeze=zone===1?1.48:1;
  return function drawSea(c,t,showWhale=true) {
    c.save();
    c.drawImage(base,0,0);
    refract(c,water,0,horizon,W,H-horizon,t*breeze,.71);
    c.drawImage(shore,0,0);
    if(showWhale)whale(c,t);
    for(const [u,v,k,a] of birds){
      const dir=k>.6?-1:1;
      const xx=(mod(u+.016*t*dir,1.2)-.1)*W;
      const yy=(.33+v*.12+sin(t*.61+u*TAU)*.023)*H;
      gull(c,xx,yy,min(W,H)*(.0021+.009*a),t*(2+k)+a*9,xx<.16*W || xx>.775*W);
    }
    tinyShip(c,(.364+.035*sin(.08*t))*W,H*.537,min(W,H)*.037,t*.85,zone);
    tinyShip(c,(.66+.057*sin(.065*t))*W,H*.56,min(W,H)*.056,t*1.1,zone);
    refract(c,mirror,x,line-4,size,round(height*.72),t,2.9,true,52);
    shimmer(c,t);
    c.drawImage(isle,x,y,size,height);
    if(zone===0) {
      const u=x+373*s,v=y+144*s;
      c.save();c.globalCompositeOperation='lighter';
      c.globalAlpha=.52+.24*sin(t*.5);
      const angle=sin(t*.51)*.09;
      c.translate(u,v);c.rotate(angle);
      const beam=linear(c,0,0,-W*.25,0,'#fff3aa96','#ffda8608','#ffda8600');
      const extent=W*.29,dy=max(12,extent*.127);
      stroke(c,`M0 0 L${-extent} ${-dy} V${dy}Z`,null,0,beam);
      c.restore();
      glow(c,u,v,s*55,'#ff9a4a',.56+.27*cos(t));
      sparkle(c,u,v,s*24,'#fffeb9',.3);
    }else if(zone===1) windmill(c,x+373*s,y+172*s,128*s,t);
    else armillary(c,x+383*s,y+100*s,s*54,t);
    c.restore();
  };
}
