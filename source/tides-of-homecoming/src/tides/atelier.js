/* Shape and pigment tools for original layered backgrounds, cutouts and props. */
function atelier(width,height,scale=2,seed=111) {
  const canvas = document.createElement('canvas');
  canvas.width=width*scale;
  canvas.height=height*scale;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.scale(scale,scale);
  c.lineCap='round';
  c.lineJoin='round';
  function rng(low=0,high=1) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return low+(high-low)*seed/4294967296;
  }
  function choice(a) {
    return a[Math.floor(rng(0,a.length))];
  }
  function ramp(g,colors) {
    if(typeof colors==='string') colors=colors.split(' ');
    colors.forEach((v,i) => {
      const [color,pos]=v.split(':');
      g.addColorStop(pos===undefined?i/(colors.length-1):+pos,'#'+color);
    });
    return g;
  }
  function G(x,y,xx,yy,colors) {
    return ramp(c.createLinearGradient(x,y,xx,yy),colors);
  }
  function R(x,y,r,colors) {
    return ramp(c.createRadialGradient(x,y,0,x,y,r),colors);
  }
  function draw(p,fill,stroke,line=1) {
    if(fill) { c.fillStyle=fill; c.fill(p); }
    if(stroke && line>0) { c.strokeStyle=stroke; c.lineWidth=line; c.stroke(p); }
    return p;
  }
  function P(points,fill,stroke,line) {
    if(typeof points==='string') return draw(new Path2D(points),fill,stroke,line);
    const path=new Path2D();
    path.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1]);
    if(fill)path.closePath();
    return draw(path,fill,stroke,line);
  }
  function L(points,color,line) { return P(points,null,color,line); }
  function E(x,y,rx,ry,color,angle=0,stroke,line) {
    const p=new Path2D();
    p.ellipse(x,y,Math.abs(rx),Math.abs(ry),angle,0,Math.PI*2);
    return draw(p,color,stroke,line);
  }
  function B(x,y,w,h,color) { c.fillStyle=color;c.fillRect(x,y,w,h); }
  function halo(x,y,r,color,strength=1,aspect=1) {
    c.save();
    c.globalCompositeOperation='lighter';
    c.globalAlpha*=strength;
    c.translate(x,y);
    c.scale(1,aspect);
    E(0,0,r,r,R(0,0,r,color+' '+color+'43:.36 '+color+'00'));
    c.restore();
  }
  function star(x,y,r,color,angle=0) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(r,r);
    P('M0 -1 Q.05 -.09 .71 0 Q.06 .08 0 1 Q-.07 .07 -.71 0 Q-.07 -.06 0 -1',color);
    c.restore();
  }
  function grain(amount=5,soft=0) {
    const img=c.getImageData(0,0,canvas.width,canvas.height);
    const a=img.data;
    let offset=0;
    for(let i=0;i<a.length;i+=4) {
      if(!a[i+3]) continue;
      offset=offset*soft+rng(-amount,amount);
      for(let j=i;j<i+3;j++) a[j]+=offset;
    }
    c.putImageData(img,0,0);
  }
  function done(quality=.95) {return canvas.toDataURL('image/webp',quality);}
  return {canvas,c,rng,choice,G,R,P,L,E,B,halo,star,grain,done};
}
