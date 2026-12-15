// Display budget only. None of these settings modifies integration or collision data.
const quality={choice:'auto',level:2,slow:false,count:0,lag:0,stalls:0,stamp:0,
 dustLimit(){return [0,28,84,144][this.level]},
 init(gl){
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   const device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
   this.slow=/swiftshader|llvmpipe|software|basic render|lavapipe/i.test(device);
   try{const choice=localStorage.getItem('moonfall:display:1');if(['auto','lite','high'].includes(choice))this.choice=choice}catch{}
   this.apply(false);
 },
 apply(save=true){
   this.level=this.choice==='high'?3:this.choice==='lite'?(this.slow?0:1):this.slow?0:2;
   this.resetSamples();
   if(save)try{localStorage.setItem('moonfall:display:1',this.choice)}catch{}
 },
 resetSamples(){this.count=this.lag=this.stalls=this.stamp=0},
 observe(now,live){
   if(!live||!this.level||this.choice==='high'){this.resetSamples();return}
   const last=this.stamp;this.stamp=now;
   const dt=now-last;if(!last||dt<=0||dt>1500)return;
   // A browser can hide the GPU name. React early on very slow devices.
   this.stalls=dt>80?this.stalls+1:0;
   this.count++;if(dt>28)this.lag++;
   if(this.stalls>=4||this.count>=20){
     if(this.stalls>=4||this.lag>=12){this.level=this.stalls>=4?0:this.level-1;fit()}
     this.resetSamples();
   }
 },
 size(c){
   const w=c.clientWidth,h=c.clientHeight,level=this.level;
   $('orbit').classList.toggle('economy',level<2);
   const dpr=Math.min([.68,.88,1.12,1.6][level]*(devicePixelRatio>1?1.18:1),Math.sqrt([176000,530000,1200000,2600000][level]/Math.max(1,w*h)));
   const x=Math.max(2,Math.round(w*dpr)),y=Math.max(2,Math.round(h*dpr));
   if(c.width!==x||c.height!==y){c.width=x;c.height=y}
 },
 bind(){
   for(const button of document.querySelectorAll('[data-display]'))button.onclick=()=>{
     this.choice=button.dataset.display;this.apply();fit();$('displayPanel').close();
   };
   $('displayGear').onclick=()=>{
     if(tour)tourDialog('displayPanel');else modal('displayPanel');
     for(const b of document.querySelectorAll('[data-display]'))pressed(b,b.dataset.display===this.choice);
     put('budgetLabel',['轻量渲染','流畅渲染','均衡渲染','高清渲染'][this.level]+'  ·  '+$('space').width+' × '+$('space').height);
   };
 }
};
// Each 40-square patch keeps its outer edge at unit spacing, including at the
// two adjacent sides of corner cells. Neighbouring LODs can never open a crack.
function patchIndices(n,B,k){
 const buf=[],tri=(a,b,c)=>buf.push(a,b,c);
 for(let y=0;y<B;y+=k)for(let x=0;x<B;x+=k){
   const a=y*n+x,b=a+k*n,c=a+k,d=b+k;
   if(k===1||x>0&&x+k<B&&y>0&&y+k<B){tri(a,b,c);tri(c,b,d);continue}
   const m=a+k/2*(n+1);
   if(x===0){for(let t=0;t<k;t++)tri(m,a+t*n,a+(t+1)*n)}else tri(m,a,b);
   if(y+k===B){for(let t=0;t<k;t++)tri(m,b+t,b+t+1)}else tri(m,b,d);
   if(x+k===B){for(let t=0;t<k;t++)tri(m,d-t*n,d-(t+1)*n)}else tri(m,d,c);
   if(y===0){for(let t=0;t<k;t++)tri(m,c-t,c-t-1)}else tri(m,c,a);
 }
 return buf;
}
function tiledSurface(w){
 const n=w.N,B=40,tiles=[],levels=[1,2,4,8].map(k=>patchIndices(n,B,k));
 const buf=new Uint32Array(levels.reduce((total,p)=>total+p.length,0)*((n-1)/B)**2);
 for(let j=0;j<n-1;j+=B)for(let i=0;i<n-1;i+=B){
   const minX=w.axis[i],maxX=w.axis[i+B],minZ=w.axis[j],maxZ=w.axis[j+B];let lo=Infinity,hi=-Infinity;
   for(let dz=0;dz<=B;dz++)for(let dx=0;dx<=B;dx++){
     const y=w.height[(j+dz)*n+i+dx];lo=Math.min(lo,y);hi=Math.max(hi,y);
   }
   tiles.push({x:(minX+maxX)/2,y:(hi+lo)/2,z:(minZ+maxZ)/2,dx:(maxX-minX)/2,dy:(hi-lo)/2,dz:(maxZ-minZ)/2,base:j*n+i,ranges:[]});
 }
 // Adjacent patches of the same detail level are one contiguous draw range.
 let ptr=0;
 for(const patch of levels)for(const tile of tiles){
   tile.ranges.push([patch.length,ptr]);
   for(let i=0;i<patch.length;i++)buf[ptr++]=tile.base+patch[i];
 }
 return {vertices:landscape(w,false).vertices,indices:buf,tiles,lamps:[]};
}
function visiblePatch(t,m){
 for(let i=0;i<3;i++)for(let s=-1;s<=1;s+=2){
   const a=m[3]+s*m[i],b=m[7]+s*m[4+i],c=m[11]+s*m[8+i],d=m[15]+s*m[12+i];
   if(a*t.x+b*t.y+c*t.z+d+Math.abs(a)*t.dx+Math.abs(b)*t.dy+Math.abs(c)*t.dz<-.04)return false;
 }
 return true;
}
function drawTerrain(g,mesh,cam,level){
 g.bindVertexArray(mesh.vao);
 const eye=cam.eye,step=[42,100,240,385][level];
 let first=0,length=0;
 for(const t of mesh.tiles){
   if(!visiblePatch(t,cam.vp))continue;
   const x=Math.max(0,Math.abs(t.x-eye[0])-t.dx),y=Math.max(0,Math.abs(t.y-eye[1])-t.dy),z=Math.max(0,Math.abs(t.z-eye[2])-t.dz);
   const dist=(x*x+y*y+z*z)/(step*step);
   const lod=dist<1?0:dist<4?1:dist<15?2:level>=2?2:3;
   const [count,offset]=t.ranges[lod];
   if(offset!==first+length){
     if(length)g.drawElements(g.TRIANGLES,length,g.UNSIGNED_INT,first*4);
     first=offset;length=0;
   }
   length+=count;
 }
 if(length)g.drawElements(g.TRIANGLES,length,g.UNSIGNED_INT,first*4);
}
