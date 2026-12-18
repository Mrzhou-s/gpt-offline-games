const $ = id => document.getElementById(id);
const TAU = 2 * Math.PI;
const {sin,cos,abs,min,max,round,floor,pow,sqrt,PI} = Math;
const clamp = (x,lo=0,hi=1) => max(lo,min(hi,x));
const lerp = (a,b,t) => a+(b-a)*t;
const smooth = t => t*t*(3-2*t);
const mod = (a,b) => ((a%b)+b)%b;
const rand = (a,b) => lerp(a,b,Math.random());
const sample = values => values[floor(Math.random()*values.length)];

function seedRandom(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
}
function surface(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=max(1,round(w));
  canvas.height=max(1,round(h));
  return canvas;
}
function stroke(c,path,color,width=1,fill) {
  const p=typeof path==='string' ? new Path2D(path) : path;
  if(fill) { c.fillStyle=fill; c.fill(p); }
  if(color && width>0) { c.strokeStyle=color; c.lineWidth=width; c.stroke(p); }
  return p;
}
function curve(c,pts,color,width=1) {
  c.beginPath();
  c.moveTo(pts[0],pts[1]);
  if(pts.length===6)c.quadraticCurveTo(...pts.slice(2));
  else if(pts.length===8)c.bezierCurveTo(...pts.slice(2));
  else c.lineTo(pts[2],pts[3]);
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}
function oval(c,x,y,rx,ry,fill,edge,width=1,rotation=0) {
  c.beginPath();
  c.ellipse(x,y,max(0,rx),max(0,ry),rotation,0,TAU);
  if(fill) { c.fillStyle=fill;c.fill(); }
  if(edge && width>0) { c.lineWidth=width;c.strokeStyle=edge;c.stroke(); }
}
function stops(gradient,colors) {
  colors.forEach((color,i)=>{
    if(Array.isArray(color))gradient.addColorStop(...color);
    else gradient.addColorStop(i/(colors.length-1),color);
  });
  return gradient;
}
function linear(c,x,y,xx,yy,...colors) {
  return stops(c.createLinearGradient(x,y,xx,yy),colors);
}
function radial(c,x,y,r,...colors) {
  return stops(c.createRadialGradient(x,y,0,x,y,r),colors);
}
function glow(c,x,y,r,color,alpha=1,aspect=1) {
  if(r<=0 || alpha<=0)return;
  c.save();
  c.translate(x,y);
  c.scale(1,aspect);
  c.globalCompositeOperation='lighter';
  c.globalAlpha*=clamp(alpha);
  c.fillStyle=radial(c,0,0,r,color,[.33,color+'4d'],color+'00');
  c.fillRect(-r,-r,r*2,r*2);
  c.restore();
}
const starPath=new Path2D('M0 -1 Q.09 -.08 .74 0 Q.07 .08 0 1 Q-.09 .08 -.74 0 Q-.08 -.08 0 -1');
function sparkle(c,x,y,r,color,rotation=0) {
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(r,r);
  c.fillStyle=color;c.fill(starPath);c.restore();
}
const pictures=Object.create(null);
async function loadPictures(data) {
  await Promise.all(Object.entries(data).map(async ([key,src])=>{
    const img=new Image();
    img.src='data:image/webp;base64,'+src;
    await img.decode();
    pictures[key]=img;
  }));
}
