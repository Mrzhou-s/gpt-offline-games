// Small flat-shaded mesh builder. World and vehicle parts are baked into indexed batches.
import * as T from 'three';
export const PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), lerp=(a,b,u)=>a+(b-a)*u, smooth=x=>x*x*(3-2*x), damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-dt*k)), mod=(v,n)=>((v%n)+n)%n;
export function rng(seed){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return lerp(a,b,seed/4294967296)}}
export const add=([a,b,c],[x,y,z])=>[a+x,b+y,c+z],sub=([a,b,c],[x,y,z])=>[a-x,b-y,c-z],mul=([a,b,c],f)=>[a*f,b*f,c*f],mix=([a,b,c],[x,y,z],f)=>[lerp(a,x,f),lerp(b,y,f),lerp(c,z,f)],cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],norm=v=>mul(v,1/(Math.hypot(...v)||1)),rgb=c=>typeof c==='number'?[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]:c, tint=(c,k)=>mul(rgb(c),k),blend=(a,b,f)=>mix(rgb(a),rgb(b),f),vec=c=>new T.Vector3(...rgb(c));
const baseUV=[[0,0],[1,0],[1,1],[0,1]];
export class MeshData {
 constructor(){this.p=[];this.c=[];this.i=[];this.u=[];this.n=[]}
 face(a,b,c,d,color,type=0,uv=baseUV,normal){const k=this.p.length/3,sz=d?4:3,cl=rgb(color);let N=normal||norm(cross(sub(b,a),sub(c,a)));this.i.push(k,k+1,k+2);if(d)this.i.push(k+2,k+3,k);
  for(let j=0;j<sz;j++){const pt=[a,b,c,d][j],n=Array.isArray(N[0])?N[j]:N,l=Array.isArray(cl[0])?cl[j]:cl;this.p.push(...pt);this.c.push(l[0],l[1],l[2],type);this.u.push(...uv[j]);this.n.push(...n)}return this}
 tri(a,b,c,col,type=0){this.face(a,b,c,null,col,type)}
 box(o,x,y,z,co,t=0){if(typeof x==='number')x=[x,0,0];if(typeof y==='number')y=[0,y,0];if(typeof z==='number')z=[0,0,z];let a=mul(x,.5),b=mul(y,.5),c=mul(z,.5),p=[];for(let i=0;i<8;i++)p.push(add(add(add(o,i&1?a:mul(a,-1)),i&2?b:mul(b,-1)),i&4?c:mul(c,-1)));const s=l=>t?tint(co,1):tint(co,l);this.face(p[4],p[5],p[7],p[6],s(.91),t);this.face(p[1],p[0],p[2],p[3],s(.86),t);this.face(p[2],p[6],p[7],p[3],s(1.14),t);this.face(p[0],p[1],p[5],p[4],s(.52),t);this.face(p[0],p[4],p[6],p[2],s(.79),t);this.face(p[5],p[1],p[3],p[7],s(.7),t);return this}
 rod(a,b,r,c,t=0,n=6,r2=r){let w=norm(sub(b,a)),u=norm(cross(w,Math.abs(w[1])>.99?[1,0,0]:[0,1,0])),v=cross(w,u),A,B;for(let i=0;i<=n;i++){const l=i*TAU/n,m=add(mul(u,cos(l)),mul(v,sin(l))),C=add(a,mul(m,r)),D=add(b,mul(m,r2));if(i)this.face(A,C,D,B,t?c:tint(c,.87+m[1]*.17+m[0]*.1),t);A=C;B=D}return this}
 pack(){
  const idx=this.p.length/3>=65535?Uint32Array:Uint16Array;
  return [new Float32Array(this.p),new Float32Array(this.c),new Float32Array(this.u),new Float32Array(this.n),new idx(this.i)]
 }
}
export function unpack([p,c,u,n,i]){
 const geo=new T.BufferGeometry();
 for(const [name,array,size] of [['position',p,3],['color',c,4],['uv',u,2],['normal',n,3]])geo.setAttribute(name,new T.BufferAttribute(array,size));
 geo.setIndex(new T.BufferAttribute(i,1));geo.computeBoundingSphere();return geo
}
export class Batch extends MeshData {
 geo(){return unpack(this.pack())}
 mesh(mat){return new T.Mesh(this.geo(),mat)}
}
export function canvas(w,h,paint){const el=document.createElement('canvas');el.width=w;el.height=h;const c=el.getContext('2d');paint(c,w,h);return el}
export function tex(c,a=4){let t=new T.CanvasTexture(c);t.anisotropy=a;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
export function shader(uniforms,vertexShader,fragmentShader,options={}){return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,...options})}
export const U=value=>({value});
export function dispose(group){const geo=new Set(),mats=new Set(),textures=new Set();group.traverse(obj=>{if(obj.geometry&&!obj.geometry.userData.shared)geo.add(obj.geometry);if(obj.material)mats.add(obj.material)});geo.forEach(g=>g.dispose());mats.forEach(m=>{if(m.shared)return;for(let u of Object.values(m.uniforms||{}))if(u.value?.isTexture&&!u.value.shared)textures.add(u.value);if(m.map&&!m.map.shared)textures.add(m.map);m.dispose()});textures.forEach(t=>t.dispose());group.removeFromParent()}
