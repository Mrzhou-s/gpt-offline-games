'use strict';
const by=id=>document.getElementById(id);
const {clamp,RAD,HZ,DT,SITES,LIMIT,step,create,inject,predict,verdict}=Moon;
const mono='Consolas, "Liberation Mono", monospace';
const gfx={};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

const digits=(n,d=1)=>Math.abs(n).toFixed(d);
const frameFor=(id)=>{
  const el=by(id), {width:w,height:h}=el.getBoundingClientRect();
  const r=Math.min(2,Math.max(1,devicePixelRatio||1));
  if(!w||!h)return null;
  el.width=Math.round(w*r);el.height=Math.round(h*r);
  const ctx=el.getContext('2d',{alpha:false});ctx.setTransform(r,0,0,r,0,0);
  return {el,ctx,w,h,r};
};
function glow(c,x,y,r,color,alpha=1,squash=1){
  c.save();c.translate(x,y);c.scale(1,squash);c.globalAlpha*=alpha;
  const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
}
function line(c,x,y,x1,y1,color,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
function poly(c,coords,fill){c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fillStyle=fill;c.fill()}
function faded(c,x,y,w,h,stops){const g=c.createLinearGradient(x,y,x,y+h);for(const [k,v] of stops)g.addColorStop(k,v);c.fillStyle=g;c.fillRect(x,y,w,h)}
function cover(c,img,x,y,w,h){const a=Math.max(w/img.width,h/img.height),dw=img.width*a,dh=img.height*a;c.drawImage(img,x+(w-dw)*.5,y+(h-dh)*.5,dw,dh)}
function backdrop(f){
  const {el,w,h,r,mini,mob,site,gnd}=f;
  const bg=document.createElement('canvas');bg.width=el.width;bg.height=el.height;
  const c=bg.getContext('2d',{alpha:false});c.scale(r,r);f.bg=bg;
  c.fillStyle='#04070d';c.fillRect(0,0,w,h);cover(c,gfx.stars,0,0,w,h);
  const other=site!==0;
  if(!mini){
    const d=mob?Math.min(w*.275,h*.232):Math.min(h*.33,w*.175), x=(mob?(other?.22:.777):(other?.33:.68))*w, y=(mob?.32:.255)*h;
    glow(c,x,y,d*.86,'#4064a0',.15);
    c.drawImage(gfx.earth,x-d/2,y-d/2,d,d);
    if(!mob){for (const u of [.252,.5,.748])for(const v of [.085,.592]){
      const px=w*u,py=h*v;c.strokeStyle='#bccce75c';line(c,px-4,py,px+4,py,'#acbcd14d');line(c,px,py+4,px,py-4,'#acbcd14d');
    }}
  }
  const th=h*(mini?.51:mob?.52:.53),tw=Math.max(th*2.83,w*(site===1?1.28:1.015)),tx=(w-tw)*(site===1?.09:site===2?.88:.5);
  const oy=gnd-th*.585;
  if(site===2){c.save();c.translate(w,0);c.scale(-1,1)}
  c.drawImage(gfx.terrain,tx,oy,tw,th);
  if(site===2)c.restore();
  faded(c,0,oy+th*.45,w,h-oy-th*.45,[[0,'#05081100'],[.38,'#060a1270'],[1,'#06090ff7']]);
  if(mob||mini)faded(c,0,h*.78,w,h*.22,[[0,'#080b1000'],[.65,'#060a11b5'],[1,'#060a11']]);
  const vignette=c.createRadialGradient(w*.5,h*.43,Math.min(w,h)*.21,w*.5,h*.43,Math.hypot(w,h)*.61);
  vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#0001047a');c.fillStyle=vignette;c.fillRect(0,0,w,h);
}
function view(id,site=0,mini=false){
  const f=frameFor(id);if(!f)return null;
  const {w,h}=f, mob=!mini&&matchMedia('(max-width:760px)').matches&&!matchMedia('(max-height:570px) and (orientation:landscape)').matches;
  const base=SITES[site];
  const size=mini?Math.min(w*.34,h*.257):mob?Math.min(.284*w,.213*h):Math.min(w*.157,h*.285,270);
  const gnd=h*(mini?.807:mob?.793:.811);
  const pad=w*(mini?.54:site===0?(mob?.635:.588):(mob?.37:.425));
  const lift=gnd-h*(mini?.49:mob?.466:.454);
  const scale=(mini?w*.25/48:w*(mob?.3:.24)/Math.abs(base.x));
  f.site=site;f.mini=mini;f.mob=mob;f.gnd=gnd;f.pad=pad;f.size=size;
  f.point=(s)=>{
    const px=pad+s.x*scale, edge=.162*w;
    const x=px<edge?edge*.52+edge*.48*Math.exp((px-edge)/(.48*edge)):px>w-edge?w-edge*.52-edge*.48*Math.exp((w-edge-px)/(.48*edge)):px;
    const frac=Math.log1p(Math.max(0,s.h)*5/(mini?110:base.h))/Math.log(6);
    const py=gnd-lift*frac;
    return {x,y:Math.max(py,size+(mob?.15:.04)*h)};
  };
  backdrop(f);return f;
}
function restoreBG(f){const c=f.ctx;c.save();c.resetTransform();c.drawImage(f.bg,0,0);c.restore()}
function pad(c,f,t,s){
  const {size,mini,mob,gnd:y,pad:x}=f;
  const scale=size/180, w=111;
  c.save();c.translate(x,y);c.scale(scale,scale);
  glow(c,18,9,170,'#04060a',.98,.13);
  poly(c,[-w,0,-w+13,-7,w-16,-7,w,0,w+102,18,-w+8,13],'#040610c9');
  poly(c,[-w,0,-w+14,-8,w-14,-8,w,0,w-13,7,-w+14,7],'#828790');
  poly(c,[-w+5,0,-w+16,-6,w-16,-6,w-5,0,w-16,4,-w+14,4],'#202631');
  poly(c,[-w,0,-w+14,5,w-14,5,w,0,w,7,w-14,13,-w+14,13,-w,7],'#161c25');
  poly(c,[-w,0,-w+14,5,w-14,5,w,0,w,2,w-14,7,-w+14,7,-w,2],'#d7dbe2');
  for(let i=-91;i<93;i+=12)poly(c,[i,7,i+6,7,i+2,12,i-4,12],'#b97b32');
  c.save();c.scale(1,.105);c.lineWidth=5;c.strokeStyle='#d4c485';c.beginPath();c.arc(0,-6,45,0,2*Math.PI);c.stroke();c.restore();
  line(c,-53,-1,53,-1,'#ddd5c1',1.6);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(const sx of [74,104]){
      const top=sx===74?7:20;
      c.fillStyle='#0b0b0f';c.fillRect(sx-3,-top-2,6,top+5);c.fillStyle='#c7bfa3';c.fillRect(sx-1.5,-top,2,top);
      c.fillStyle='#ffc06a';c.fillRect(sx-3,-top-2,6,3);glow(c,sx,-top,17,'#ff651c',1);
      glow(c,sx,-top,6,'#ffe393',.94);dot(c,sx,-top,2.1,'#fffbda');
      if(sx===104){line(c,91,-2,103,-14,'#c5bbaa',1.8);line(c,102,-top,102,-top-17,'#ff973e73');line(c,96,-top-2,134,-top-2,'#ff9f4436');}
    }
    c.restore();
  }
  if(!mini){
    c.save(); const fade=clamp((s.h/SITES[s.site].h-.12)*6,0,1); c.globalAlpha=fade;
    c.scale(1/scale,1/scale);
    const rise=Math.max(30,size*.225);
    const txt=`LZ-${SITES[s.site].code}`;
    c.font=`bold ${mob?11:13}px ${mono}`;c.textAlign='center';c.textBaseline='middle';c.shadowColor='#03060b';c.shadowBlur=7;
    c.fillStyle='#ffd5ae';c.fillText(txt,0,-rise-15);
    c.beginPath();c.moveTo(-6,-rise-3);c.lineTo(0,-rise+3);c.lineTo(6,-rise-3);c.strokeStyle='#ff924c';c.lineWidth=2;c.stroke();
    c.globalAlpha=1;c.font=`${mob?11:13}px ${mono}`;c.fillStyle=fade===0&&Math.abs(s.x)>LIMIT.x?'#ffaf78':'#d0deec';
    let labelX=0,labelY=Math.max(22,size*.156);
    if(!s.auto&&!s.end&&(mob||f.h<500)){labelX=Math.min(f.w-x-38,w*scale+32);labelY=0}
    c.fillText(`${Math.abs(s.x)<.05?'◎':s.x<0?'→':'←'} ${digits(s.x,Math.abs(s.x)<20?1:0)} m`,labelX,labelY);c.restore();
  }
  c.restore();
}
function path(c,f,pts,past,bad){
  if(!pts||pts.length<2)return;
  c.save();c.beginPath();const off=f.size*.42;
  for(let i=0;i<pts.length;i++){
    const s=pts[i],q=f.point(s),k=1-Math.exp(-s.h*4/SITES[f.site].h);
    c.lineTo(q.x,q.y-off*k);
  }
  c.lineWidth=past?1.3:1.65;c.strokeStyle=past?'#95a8bb80':bad?'#ffad778c':'#d3deeaaf';c.lineCap='round';c.setLineDash(past?[1,6]:f.mob?[3,6]:[4,8]);c.stroke();c.restore();
}
function tail(c,power,time,mini){
  const length=58+power*140+(Math.sin(time*41)*6+Math.cos(time*89)*4)*(reduced?0:1);
  c.save();c.translate(0,131);c.globalCompositeOperation='lighter';
  glow(c,0,11,86,'#fe6a24',.24,1.6);glow(c,0,1,50,'#ffbc63',.42,.36);
  for(let i=0;i<5;i++){
    const b=32-i*5.6,len=length*(1.6-i*.24), outer=54-i*11;
    const g=c.createLinearGradient(0,0,0,len);g.addColorStop(0,i>1?'#ffffeefa':'#ffcf9abd');g.addColorStop(.24,i>2?'#fff9acd4':'#ff7b2959');g.addColorStop(.76,'#ff6c1311');g.addColorStop(1,'#ff5b0600');
    c.fillStyle=g;c.beginPath();c.moveTo(-b,0);c.quadraticCurveTo(-outer,len*.41,0,len);c.quadraticCurveTo(outer,len*.41,b,0);c.closePath();c.fill();
  }
  for(let i=0;i<(mini?18:40);i++){
    const v=(i*2.147+time*(.99+i%4*.18))%1;
    const dx=Math.sin(i*33.6)*(12+v*53),y=v*length*1.75;
    line(c,dx,y,dx*1.06,y+6,`rgba(255,171,85,${(1-v)*.51})`,1.6);
  }
  c.restore();
}
function ship(c,f,s,time){
  const p=f.point(s),{x,y}=p, {size,gnd,mini}=f;
  const ang=s.a*RAD, lift=clamp(1-(y>0?(gnd-y)/size:1),0,1)*Math.abs(Math.sin(ang))*.36*size;
  const air=Math.max(0,gnd-y)/size;
  glow(c,x+9,gnd+2,size*.57,'#030306',clamp(.85-air,0,.86),.074);
  if (air<.67&&s.power>0){
    c.save();c.globalCompositeOperation='screen';
    glow(c,x,gnd-3,size*.57,'#ff9543',(.68-air)*.65,.08);
    for(let i=0;i<58;i++){
      const phase=(time*(.86+i%3*.27)+i*23.126)%1,dir=i%2?1:-1;
      const dx=dir*size*(.12+phase*(.56+i%5*.1)),dy=Math.sin(phase*Math.PI)*size*.016*(1+i%7);
      glow(c,x+dx,gnd-dy,2+size*.068*phase,'#dcd4c7',(.67-air)*.55*(1-phase),.44);
    }c.restore();
  }
  c.save();c.beginPath();c.rect(0,0,f.w,gnd+2);c.clip();
  c.translate(x,y-size*.447-lift);c.rotate(ang);c.scale(size/480,size/480);
  if(s.power>.001 && !s.end)tail(c,s.power,time,mini);
  c.drawImage(gfx.craft,-240,-224,480,448);
  if(!s.end){
    c.globalCompositeOperation='lighter';const pulse=reduced?1:Math.pow(Math.max(0,Math.sin(time*4.3)),12);
    glow(c,76,-202,8+pulse*16,'#ff552e',.96);glow(c,-146,-16,20,'#ff5c18',.86);glow(c,151,3,15,'#a9eeff',.69);
    if(s.power>.001){glow(c,0,136,41,'#ff9a54',.68,.54);line(c,-31,131,31,131,'#fff7d1',4)}
  }
  c.restore();
}
function render(f,s,t,history,forecast){
  if(!f)return;
  const c=f.ctx;restoreBG(f);
  if(history&&history.length>1)path(c,f,history,true,false);
  if(forecast&&!s.end){
    const pts=forecast.pts, safe=forecast.s.end==='land';
    path(c,f,pts,false,!safe);
    if(!safe&&forecast.s.h===0){
      const {x,y}=f.point(forecast.s);line(c,x-6,y-5,x+6,y+5,'#ff895c',2);line(c,x+6,y-5,x-6,y+5,'#ff895c',2);
    }
  }
  pad(c,f,t,s);ship(c,f,s,t);
}
