import {canvas,tex,rng,PI,TAU,sin,cos,clamp,blend} from './core.js';
function poly(c,fill,...pts){c.fillStyle=fill;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fill()}
function line(c,col,w,x,y,X,Y){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function ellipse(c,col,x,y,w,h,r=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fill()}
// A periodic relief field for cliff faces, moss and stone terraces.
export function terrainDetail(){
 const n=512,rand=rng(8031),field=new Float32Array(n*n);
 for(let stride=128;stride>=1;stride>>=1){
  const m=n/stride,grid=Float32Array.from({length:m*m},()=>rand(-1,1));
  const get=(x,y)=>grid[(x%m)+m*(y%m)],fade=t=>t*t*(3-2*t);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=x/stride|0,j=y/stride|0,dx=fade(x/stride-i),dy=fade(y/stride-j);
   field[x+n*y]+=Math.pow(stride/128,.33)*((1-dy)*((1-dx)*get(i,j)+dx*get(i+1,j))+dy*((1-dx)*get(i,j+1)+dx*get(i+1,j+1)))
  }
 }
 const t=tex(canvas(n,n,c=>{
  const image=c.createImageData(n,n),d=image.data;
  for(let i=0;i<field.length;i++){
   d[4*i]=128+field[i]*61;
   d[4*i+1]=128+(field[(i+n+3)%field.length]-field[i])*223;
   d[4*i+2]=128+(field[(i+4*n)%field.length]-field[i])*190;
   d[4*i+3]=255;
  }
  c.putImageData(image,0,0);
 }),2);t.shared=true;return t;
}
export function asphalt(){let rand=rng(634);
 const a=tex(canvas(1024,1024,(c,w,h)=>{
   const img=c.createImageData(w,h);for(let i=0;i<w*h;i++){let v=126+(rand()+rand()+rand()-1.5)*43;img.data.set([v,v,v,255],i*4)}c.putImageData(img,0,0);
   for(let i=0;i<65000;i++){let x=rand(0,w),y=rand(0,h);c.fillStyle=rand()<.5?'#06000e2d':'#fffce934';c.fillRect(x,y,rand(1,3),rand(.5,2))}
   for(let i=0;i<25;i++){let x=rand(0,w),y=rand(0,h);let g=c.createRadialGradient(x,y,0,x,y,140);g.addColorStop(0,rand()>.5?'#1f111222':'#fafcff18');g.addColorStop(1,'#22161900');c.fillStyle=g;c.fillRect(0,0,w,h)}
   for(let i=0;i<8;i++){let x=rand(0,w),y=rand(0,h);for(let j=0;j<rand(13,33);j++){let X=x+rand(-2,13),Y=y+rand(-5,13);line(c,'#14142148',rand(.6,1.8),x,y,X,Y);line(c,'#cccacc28',.85,x+2,y,X+2,Y);x=X;y=Y}}
   for(let i=0;i<5;i++){let x=rand(0,w);for(let j=0;j<16;j++)line(c,'#04041b0c',rand(.5,2),x+j,0,x+rand(-21,24)+j,h)}
   // Preserve the original red height channel for rain and reflection.
   // Store two independent, tileable aggregate slopes in G/B. The dry
   // road can now read the height and its normal in a single fetch.
   const packed=c.getImageData(0,0,w,h),d=packed.data;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=(x+y*w)*4;
    d[k+1]=128+1.65*(d[((x+w-1)%w+y*w)*4]-d[((x+1)%w+y*w)*4]);
    d[k+2]=128+1.65*(d[(x+(y+1)%h*w)*4]-d[(x+(y+h-1)%h*w)*4])
   }
   c.putImageData(packed,0,0);
 }),8);a.shared=true;return a}
function frond(c,pal,seed){const rand=rng(seed);let at=t=>[12+t*483,281-77*sin(PI*t)+12*t];
 for(let s of [-1,1])for(let i=0;i<69;i++){
  let t=(i+rand())/72,[x,y]=at(t),r=(.3+.7*sin(PI*t+.12))*rand(.75,1.18)*(1-t*.29),l=s*180*r*(s>0?1.13:.87),u=(104+rand(-14,35))*r;
  const tip=[x+u+.032*l,y+l];let a=rand(8,24);
  poly(c,pal[Math.floor(rand(0,3))],[x-7,y],[x+a,y-3],[x+u*.75+a*.53,y+l*.61],tip,[x+u*.47,y+l*.54]);
  poly(c,pal[Math.floor(rand(2,5))],[x,y],[x+8,y-4],[x+u*.73,y+l*.63],tip);
 }
 for(let i=0;i<20;i++)line(c,pal[4],11-i*.49,...at(i/20),...at((i+1)/20));
}
function broadleaf(c,pal,seed){
 const rand=rng(seed);
 const cloud=(x,y,r,k)=>{
  const p=(x,y,r,light)=>{
   let a=rand(0,TAU),tone=pal[Math.floor(clamp(light,0,4))];
   poly(c,tone,[x-r*cos(a),y-r*sin(a)],[x+r*sin(a)*.63,y-r*cos(a)*.75],[x+r*cos(a),y+r*sin(a)],[x-r*sin(a)*.58,y+r*cos(a)*.75]);
  };
  for(let i=0;i<180;i++){let a=rand(0,TAU),l=r*Math.sqrt(rand()),dx=cos(a)*l,dy=sin(a)*l*.78;
   let t=k+(dx*.54-dy)/r+rand(-.95,.85);p(x+dx,y+dy,rand(3.82,11),t);p(x+dx+rand(-4,4),y+dy-4,rand(1.55,5.1),t+.78)
  }
 };
 const lumps=[];
 for(let i=0;i<165;i++){
  let a=rand(0,TAU),r=rand(0,204),x=256+r*cos(a),y=265+sin(a)*r*.962+rand(-25,21);
  lumps.push([x,y,rand(26,49),clamp((.4-y/512)*2.87+(x-256)/195+rand(1.29,2.71),.21,3.6)])
 }
 for(let l of lumps.sort((a,b)=>b[1]-a[1]))cloud(...l);
}
export function atlas(id,wild=false){const neon=id===2,red=id===1;const rand=rng(3791+id);let sheet=canvas(2048,2048,(c,w,h)=>{
 const tile=(i,fn)=>{c.save();c.translate(i%4*512,Math.floor(i/4)*512);c.beginPath();c.rect(0,0,512,512);c.clip();fn(c);c.restore()};
 tile(0,c=>frond(c,['#083c3e','#096851','#05865a','#2a984c','#a9d358'],41));tile(1,c=>frond(c,['#042636','#043a36','#075943','#097452','#4b9f45'],84));
 const palettes=red?[['#401e40','#771e37','#bc2431','#f54f26','#ffad38'],['#652239','#b12c2e','#e95122','#fa9228','#ffd542']]:neon?[['#0a1030','#0d1b42','#112956','#163a69','#2767a4'],['#170e32','#352360','#513187','#763998','#b65fb7']]:[['#073744','#075345','#29734d','#46a43a','#9bc539'],['#103848','#0e544c','#567d2c','#6ea736','#d1df4b']];
 tile(2,c=>broadleaf(c,palettes[0],41));tile(3,c=>broadleaf(c,palettes[1],113));
 tile(4,c=>{c.fillStyle=neon?'#301d5d':'#152034';c.fillRect(0,0,512,512);c.fillStyle=neon?'#64f4ef':'#ffce26';c.fillRect(0,0,512,22);c.fillRect(0,490,512,22);poly(c,c.fillStyle,[71,42],[263,42],[445,256],[263,470],[71,470],[249,256])});
 tile(5,c=>{c.fillStyle=neon?'#181439':'#14213a';c.fillRect(0,0,512,512);c.save();c.transform(1,0,-.17,1,0,0);c.font='italic 900 438px Impact, sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fffdf8';c.fillText('COAST',181,271,222);c.fillStyle='#ffcd15';c.fillText('RUSH',414,271,204);c.restore()});
 tile(6,c=>{c.fillStyle=neon?'#3c2089':red?'#64213e':'#00796e';c.fillRect(0,0,512,512);c.lineWidth=9;c.strokeStyle='white';c.strokeRect(12,14,488,484);c.fillStyle='#fff';c.font='bold 126px Microsoft YaHei, sans-serif';c.textAlign='center';c.fillText((wild?['花 丘','赤 岩','星 湖']:['晴 岬','绯 叶','星 港'])[id],204,189,290);c.font='bold 67px Arial';c.fillText((wild?['BELLFLOWER','RED MESA','AURORA']:['SUNBREAK','EMBER PASS','STAR PORT'])[id],204,285,280);c.fillRect(55,332,289,7);c.font='bold 98px Arial';c.fillText('01  •  86',201,445,273);poly(c,'white',[382,153],[431,62],[482,153],[448,153],[448,407],[414,407],[414,153])});
 tile(7,c=>{for(let i=0;i<8;i++)for(let j=0;j<8;j++){c.fillStyle=(i+j)%2?'#13192b':'#fffae9';c.fillRect(i*64,j*64,64,64)}});
 for(let i=0;i<2;i++)tile(8+i,c=>{let bg=i?'#fed119':'#12182a';c.fillStyle=bg;c.fillRect(0,0,512,512);c.fillStyle=i?'#17172a':'#fcf9e9';c.font='italic 900 428px Impact, sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText(i?'FINISH':'START',250,282,440)});
 for(let i=0;i<3;i++)tile(10+i,c=>{const colors=['#292350','#141e43','#492050'];c.fillStyle=colors[i];c.fillRect(0,0,512,512);for(let a=0;a<16;a++)for(let j=0;j<25;j++){
   c.fillStyle=rand()<.55?['#0e142f','#26254f','#151135'][Math.floor(rand(0,3))]:['#60aef9','#c09bf4','#ffaa83','#ffdbb0','#ed488d'][Math.floor(rand(0,5))];c.globalAlpha=rand(.21,1);c.fillRect(a*32+3,j*21+4,26,i===2?13:8);c.globalAlpha=1}for(let j=0;j<8;j++){c.fillStyle='#1c122d72';c.fillRect(j*64,0,4,512)}});
 for(let i=0;i<3;i++)tile(13+i,c=>{c.fillStyle=['#d3276c','#28348b','#017581'][i];c.fillRect(0,0,512,512);c.font='italic 900 174px Microsoft YaHei,sans-serif';c.textAlign='center';c.fillStyle=['#ffffe8','#5ffaff','#f8ffa8'][i];c.shadowBlur=22;c.shadowColor=c.fillStyle;c.fillText(['浪潮','飞驰','星 港'][i],246,226,406);c.font='900 italic 96px Arial';c.fillText(['W A V E','R A C E','S T A R'][i],248,376,428);c.strokeStyle=c.fillStyle;c.lineWidth=9;c.strokeRect(22,22,468,468)});
 });const a=tex(sheet,4);a.shared=true;return a
}
export function tileUV(i,reverse=false){let x=i%4*.25,y=.75-Math.floor(i/4)*.25,X=x+.249,Y=y+.249;x+=.001;y+=.001;return reverse?[[X,y],[x,y],[x,Y],[X,Y]]:[[x,y],[X,y],[X,Y],[x,Y]]}


