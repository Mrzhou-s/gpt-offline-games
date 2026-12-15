import * as T from 'three';
import {canvas,dispose} from '../core.js';
import {makeCar} from '../car.js';
import {paints} from '../data.js';

// One small studio in the existing renderer. Only render a new still on
// demand, leaving the live camera, suspension and reflection probes alone.
export function showroom(render,prefs,sky){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(22,2,.1,30);
 const width=800,height=400,target=new T.WebGLRenderTarget(width,height,{depthBuffer:true});
 const pixels=new Uint8Array(width*height*4),images=new Map();
 const panels=Array.from({length:6},(_,i)=>canvas(128,128,(ctx,w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);
  for(const [y,c] of [[0,'#bdd8e7'],[.36,'#edf8fc'],[.48,'#849ab2'],[.51,'#283445'],[.82,'#101322'],[1,'#364350']])g.addColorStop(y,c);
  ctx.fillStyle=i===2?'#d2e6f7':i===3?'#242a38':g;ctx.fillRect(0,0,w,h);
  if(i===3)return;
  ctx.fillStyle='#fff';ctx.fillRect(12,27,102,8);ctx.fillRect(54,39,69,2);
  if(i!==2){ctx.fillStyle='#203047';ctx.fillRect(i%2?35:72,40,23,32)}
 }));
 const box=new T.CubeTexture(panels);box.shared=true;box.needsUpdate=true;
 function still(id,rear){
  const key=id*2+Number(rear);
  if(images.has(key))return images.get(key);
  const model=makeCar(id,paints[prefs.paint[id]][1],prefs.stripe[id],sky);
  model.uni.studio.value=box;
  model.uni.sun.value.set(1,.85,rear?.48:-.48).normalize();
  model.update(0,0,0,0,0,0,0,0);
  scene.add(model.root);
  const z=rear?1:-1;
  cam.position.set(6.62,2.47,z*5.38);cam.lookAt(0,id===7?.81:.64,z*.39);
  const previous=render.getRenderTarget(),color=render.getClearColor(new T.Color()),alpha=render.getClearAlpha();
  try{
   render.setRenderTarget(target);render.setClearColor(0,0);
   render.render(scene,cam);
   render.readRenderTargetPixels(target,0,0,width,height,pixels);
   const image=canvas(width,height,ctx=>{
    const data=ctx.createImageData(width,height),stride=width*4;
    for(let y=0;y<height;y++)data.data.set(pixels.subarray(y*stride,(y+1)*stride),(height-y-1)*stride);
    ctx.putImageData(data,0,0)
   });
   if(images.size>=6)images.delete(images.keys().next().value);
   images.set(key,image);
   return image
  }finally{
   render.setRenderTarget(previous);render.setClearColor(color,alpha);
   dispose(model.root)
  }
 }
 return {still,close(){images.clear();box.dispose();target.dispose()}}
}
