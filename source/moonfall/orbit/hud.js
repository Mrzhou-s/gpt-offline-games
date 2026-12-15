// Canvas 2D overlays use the camera's actual basis, not a second approximated projection.
function panelCanvas(el,density=1){
 const {width,height}=el.getBoundingClientRect();
 if(width<1||height<1)return null;
 const r=Math.min(window.devicePixelRatio||1,quality.level<2?1:1.5)*density;
 const ww=Math.max(1,Math.round(r*width)),hh=Math.max(1,Math.round(r*height));
 if(el.width!==ww||el.height!==hh){el.width=ww;el.height=hh}
 const c=el.getContext('2d');c.setTransform(ww/width,0,0,hh/height,0,0);c.clearRect(0,0,width,height);
 return {c,width,height};
}
const mint='#87f1cf',coral='#ff9474',tangerine='#ff9a59',aqua='#86e4ff';
function stroke(c,pts,color,l=1){c.beginPath();for(const a of pts)c.lineTo(a[0],a[1]);c.strokeStyle=color;c.lineWidth=l;c.stroke()}
function circ(c,x,y,r,color,fill=false,width=1){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}}
function text(c,x,y,str,col='#f2f7ff',size=12,alignment='center'){
 c.textAlign=alignment;c.textBaseline='middle';c.font=`500 ${size}px Consolas, 'Microsoft YaHei', monospace`;c.fillStyle=col;c.fillText(str,x,y);
}
function pill(c,x,y,str,col,size=12){
 c.save();c.font=`500 ${size}px Consolas, 'Microsoft YaHei', monospace`;const width=c.measureText(str).width+20;
 c.beginPath();c.roundRect(x-width/2,y-size*.98,width,size*2,5);c.fillStyle='#04101ae0';c.fill();c.strokeStyle=col+'59';c.lineWidth=1;c.stroke();text(c,x,y+1,str,col,size);c.restore();
}
function target(c,x,y,r,color){
 const a=r*.57;
 for(const i of [-1,1])for(const j of [-1,1])stroke(c,[[x+i*a,y+j*r],[x+i*r,y+j*r],[x+i*r,y+j*a]],color,1.6);
}
function reliefMap(world,radius=550,size=344){
 const map=document.createElement('canvas');map.width=map.height=size;
 const c=map.getContext('2d'),im=c.createImageData(size,size),b=im.data;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=(i/size*2-1)*radius,z=(j/size*2-1)*radius,h=world.floor(x,z),slope=world.floor(x+5,z+3)-h;
   const val=O.clamp(.47+slope*.15+h*.001,.04,1),p=(j*size+i)*4;
   b[p]=10+40*val;b[p+1]=16+51*val;b[p+2]=25+59*val;b[p+3]=255;
 }
 c.putImageData(im,0,0);return map;
}
function radar(){
 const g=panelCanvas($('radar'),1.4);if(!g)return;
 const {c,width}=g,k=width/178;c.scale(k,k);c.translate(89,89);
 const range=Math.hypot(s.x,s.z),radius=Math.max(22,range*1.25),mult=74/radius,r=mult*w.m.rad;
 c.save();circ(c,0,0,76,'#09111b',true);c.clip();c.globalAlpha=.65;
 c.drawImage(map,-550*mult,-550*mult,1100*mult,1100*mult);c.globalAlpha=1;
 for(const d of [25,50,75])circ(c,0,0,d,'#a7bbce55');
 stroke(c,[[-76,0],[76,0]],'#c2d6ef5c');stroke(c,[[0,-76],[0,76]],'#c2d6ef5c');
 circ(c,0,0,Math.max(4,r),tangerine+'44',true);circ(c,0,0,Math.max(4,r),tangerine,false,1.7);
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2;stroke(c,[[Math.sin(a)*(r+5),Math.cos(a)*(r+5)],[Math.sin(a)*(r+10),Math.cos(a)*(r+10)]],tangerine,1.4);
 }
 if(drawPath&&forecast){c.setLineDash([3,3]);stroke(c,forecast.path.map(p=>[p.x*mult,p.z*mult]),forecast.s.end==='miss'?coral:'#e4f3ffba',1.35);c.setLineDash([])}
 if(ghost&&showGhost){const p=ghost.frames[Math.min(s.n,ghost.commands.length)];circ(c,p.x*mult,p.z*mult,5,aqua,false,2)}
 c.save();c.translate(s.x*mult,s.z*mult);c.rotate(O.planar(s)>.16?Math.atan2(s.vx,-s.vz):0);
 c.fillStyle='#fff';stroke(c,[[0,-8],[5.5,6],[0,3.5],[-5.5,6],[0,-8]],'#233040',2);c.fill();c.restore();c.restore();
 for(let i=0;i<72;i++){
   const a=TAU*i/72,h=i%9?79:82;
   stroke(c,[[75*Math.sin(a),75*Math.cos(a)],[h*Math.sin(a),h*Math.cos(a)]],i%9?'#ccdcf073':'#ecf4ff',i%9?1:1.6);
 }
 text(c,0,-82,'N','#e2ebff',13);
}
function overlay(cam){
 const g=panelCanvas($('overlay'),quality.level===0?.78:1);if(!g)return;
 const {c,width:W,height:H}=g,mob=W<=760,small=H<405;
 c.lineCap='round';c.lineJoin='round';
 const ship=cam.project([s.x,s.y+3.08,s.z]),pad=cam.project([0,.24,0]);
 function track(path,color,ghostPath){
   const pixels=[];let last=null;
   for(const q of path){
     const p=cam.project([q.x,q.y+Math.min(2.5,Math.max(0,q.gap*.36)),q.z]);
     if(p.z<.75||p.x<-.2*W||p.x>W*1.2||p.y<-.2*H||p.y>H*1.2)continue;
     if(!ghostPath&&view.mode===0&&Math.hypot(p.x-ship.x,p.y-ship.y)<H*.166/view.zoom)continue;
     if(!last||Math.hypot(p.x-last.x,p.y-last.y)>2){pixels.push([p.x,p.y]);last=p}
   }
   if(pixels.length<2)return;
   c.setLineDash(ghostPath?[2,6]:[5,7]);stroke(c,pixels,'#01050b70',3.4);stroke(c,pixels,color,1.65);c.setLineDash([]);
 }
 if(drawPath&&forecast&&!s.end){
   const z=forecast.s,failed=['miss','out'].includes(z.end);
   track(forecast.path,failed?'#ff9167':'#e7f6ffe3',false);
   if(z.end==='miss'){
     const q=cam.project([z.x,z.y,z.z]);
     if(q.z>.5){stroke(c,[[q.x-6,q.y-6],[q.x+6,q.y+6]],coral,2.6);stroke(c,[[q.x-6,q.y+6],[q.x+6,q.y-6]],coral,2.6)}
   }
 }
 if(ghost&&showGhost){
   const t=Math.min(s.n,ghost.commands.length),h=ghost.frames[t];
   const q=cam.project([h.x,h.y+3,h.z]);
   if(q.z>.9&&Math.hypot(q.x-ship.x,q.y-ship.y)>H*.055&&s.n!==0){
     const path=[];for(let i=Math.max(0,t-360);i<Math.min(ghost.frames.length,t+720);i+=18)path.push(ghost.frames[i]);track(path,aqua,true);
     const xf=pose(h).toWorld,loc=p=>{const m=cam.project(xf(p));return [m.x,m.y]};
     c.globalAlpha=.8;
     for(const [x,z] of O.feet){stroke(c,[[x,0,z],[x*.48,2.37,z*.48],[x*.33,4.87,z*.33],[0,5.5,0]].map(loc),aqua,1.3)}
     for(const [r,y] of [[1.34,2.5],[.89,4.98]])stroke(c,[[-r,y,-r],[r,y,-r],[r,y,r],[-r,y,r],[-r,y,-r]].map(loc),aqua,1.3);
     c.globalAlpha=1;
     if(!mob)pill(c,q.x,q.y-O.clamp(2.9*H/q.z,16,125),'对照',aqua,11);
   }
 }
 courseTarget(c,cam);drawRelease(c,cam,W,H);
 const distance=Math.hypot(s.x,s.z);
 if(view.mode===1){
   const x=W*.5,y=H*.5;
   c.save();c.shadowColor='black';c.shadowBlur=5;
   circ(c,x,y,10,'#c7fff4d0',false,1.4);
   for(const i of [-1,1]){stroke(c,[[x+i*17,y],[x+i*47,y]],'#d6fff8dd',1.6);stroke(c,[[x,y+i*16],[x,y+i*27]],'#d6fff8cc',1.5)}
   const pitch=cam.pitch/O.DEG;
   if(!mob)for(let i=5;i<90;i+=5){
      const yy=y+Math.tan((i-pitch)*O.DEG)*H/(2*cam.sy);
      if(yy<.18*H||yy>H*.78)continue;
      for(const sign of [-1,1]){stroke(c,[[x+sign*69,yy],[x+sign*(i%10?80:117),yy]],'#bce8e599');if(i%10===0)text(c,x+sign*135,yy,`−${i}`,'#d7fff7',11)}
   }
   c.restore();
 }
 if(view.mode===2){
   if(!mob&&!drill)text(c,W/2,.107*H,'N  ↑','#fff',14);
   const lim=O.clamp(H/(2*cam.sy*Math.max(ship.z,1))*3.55,8,83);
   target(c,ship.x,ship.y,lim,'#ddf2f9');
 }
 if(!s.end&&distance>Math.max(18,w.m.rad*1.5)){
   const avail=pad.z>=1&&pad.x>44&&pad.x<W-44&&pad.y>20&&pad.y<H*.91;
   if(avail){
     const r=O.clamp(w.m.rad*H/(2*cam.sy*pad.z),8,38);
     if(view.mode!==1&&distance>69){
       const x=pad.x,y=pad.y-r*.51-11;
       if(y>30){
         stroke(c,[[x-6,y-7],[x,y-1],[x+6,y-7]],'#362015',4);
         stroke(c,[[x-6,y-7],[x,y-1],[x+6,y-7]],'#ffac6d',2.15);
         if(!small&&(!mob||x<W*.72))pill(c,x,y-24,`LZ-${w.m.code}  ${Math.round(distance)} m`,'#ffd6aa',mob?10:12);
       }
     }else if(view.mode===1)target(c,pad.x,pad.y,r+4,'#ffb06a');
   }else if(!small){
     const dx=(pad.x-W*.5)*Math.sign(pad.z),dy=(pad.y-H*.5)*Math.sign(pad.z),k=Math.min(W*.286/Math.max(.1,Math.abs(dx)),H*.30/Math.max(.1,Math.abs(dy)));
     const a=Math.atan2(dy,dx);const px=W/2+dx*k,py=H/2+dy*k;
     c.save();c.translate(px,py);c.rotate(a);stroke(c,[[-8,-6],[0,0],[-8,6]],'#ffad6c',2);c.restore();
     pill(c,px-34*Math.cos(a),py-21*Math.sin(a),'LZ-'+w.m.code,'#ffd5ae',10);
   }
 }
}
