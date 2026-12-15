const soilFS=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 pos,local,N,C;
flat in int type;
uniform vec3 sun,car,alternate;
uniform vec4 guide;
uniform float diameter,nearWeight,zoneRadius;
uniform mat3 siteBasis;
uniform sampler2D field;
uniform sampler2D detail,tread,closePrint;
uniform vec3 printWindow;
uniform sampler2DShadow shadows;
uniform mat4 lightVP;
uniform int budget;
out vec4 frag;
${lunarDaylight}
void main(){
 vec2 p=pos.xz;
 vec3 base=normalize(N);
 vec3 u=normalize(siteBasis*vec3(pos.x,1737400.,pos.z));
 vec2 uv=vec2(.5+atan(u.x,u.z)*.159154943,.5-asin(clamp(u.y,-1.,1.))*.318309886);
 vec3 map=textureLod(field,uv,0.).rgb;
 float albedoMap=clamp(dot(map,vec3(.299,.587,.114))-.207,.10,.60)*1.69;
 vec3 a=texture(detail,p*.014).rgb-.5;
 vec3 b=budget>0?texture(detail,p*.064).rgb-.5:vec3(0.);
 vec3 c=budget>1?texture(detail,p*.39).rgb-.5:vec3(0.);
 vec2 uvT=p/diameter+.5;
 float path=texture(tread,uvT).r;
 vec2 slope=a.rg*.69+b.rg*.44+c.rg*.29;
 float bank=0.;
 // Only resolve individual grousers when they occupy several screen pixels.
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 if(printWindow.z>0.&&footprint<.055){
   vec2 v=(p-printWindow.xy)*printWindow.z;
   float blend=(1.-smoothstep(.38,.49,max(abs(v.x),abs(v.y))))*(1.-smoothstep(.022,.055,footprint));
   if(blend>0.){
     // Distort by less than a texel with the same world-locked grain as the soil.
     vec2 at=v+.5+(c.rg*.031+b.gr*.019)*printWindow.z;
     float h=textureLod(closePrint,at,0.).r;
     float cut=smoothstep(.195,.35,h);
     path=mix(path,h*cut*(.93+.35*c.b-.24*b.g),blend);
     bank=blend*smoothstep(.0,.15,h)*(1.-cut)*(.73+c.g);
     if(h>.01){
       vec2 stepUV=vec2(1./float(textureSize(closePrint,0).x),0.);
       vec2 grad=vec2(textureLod(closePrint,at+stepUV.xy,0.).r-textureLod(closePrint,at-stepUV.xy,0.).r,
                      textureLod(closePrint,at+stepUV.yx,0.).r-textureLod(closePrint,at-stepUV.yx,0.).r);
       slope-=grad*(.36*blend);
     }
   }
 }
 slope*=1.-.38*path;
 vec3 n=normalize(base-vec3(slope.x,0.,slope.y));
 float vis=1.;
 vec3 q=.5+.5*(lightVP*vec4(pos+base*.018,1.)).xyz;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(budget>0&&edge<.495){
   float shadow=texture(shadows,vec3(q.xy,q.z-.000065));
   vis=mix(shadow,1.,smoothstep(.37,.49,edge));
 }
 float light=pow(max(0.,dot(n,sun)),.68)*vis;
 float albedo=.75+.48*a.b+.32*b.b+.46*c.b;
 vec2 delta=(p-car.xz);
 float ao=1.-.57*exp(-dot(delta,delta)*.73);
 vec3 col=vec3(.84,.829,.843)*albedo*(vec3(.185,.231,.324)*(.74+.26*base.y)+vec3(1.42,1.29,1.12)*light);
 float reflectance=clamp(.48+albedoMap,.72,1.26);
 float day=dayWeight(u,sun.y,0.)*vis;
 vec3 original=col/(1.+.88*max(vec3(0.),col-.57));
 vec3 daylight=exposedSoil(col*reflectance);
 // Bring sunlit local soil toward the cool distant surface; leave shadows alone.
 daylight*=vec3(.902,.96,1.074)*(1.+.15*(a.b+b.b+c.b));
 daylight*=clamp(1.+.62*dot(siteBasis*n-u,fillDirection),.66,1.28);
 col=mix(original*reflectance,daylight,day)*ao;
 col+=albedo*reflectance*vec3(.059,.138,.23)*(1.-smoothstep(-.32,.18,sun.y));
 // Preserve the colour of the surrounding soil in the packed grooves.
 col*=1.-path*(.655+.075*path);
 col+=vec3(.011,.015,.024)*path+bank*vec3(.061,.07,.086)*(.42+.98*light);
 // Distance from the projected ground point to the footprint and tick marks.
 if(guide.w>0.){
   vec2 q=p-guide.xy;
   float r=length(q),aa=max(.024,fwidth(r));
   float marks=abs(cos(atan(q.y,q.x)*4.));
   float line=1.-smoothstep(.046,.046+aa,abs(r-4.19));
   float ticks=(1.-smoothstep(.022,.022+aa,abs(r-4.51)))*smoothstep(.76,.82,marks);
   float crosshair=(1.-smoothstep(.025,.025+aa,min(abs(q.x),abs(q.y))))*(1.-smoothstep(.25,.81,r));
   float glow=.18*exp(-abs(r-4.19)*3.3)+.043*(1.-smoothstep(3.8,4.22,r));
   vec3 tint=guide.z>0.?vec3(.24,1.,.78):vec3(1.,.61,.16);
   col=mix(col,tint,guide.w*clamp(.84*line+.73*ticks+.78*crosshair+glow,0.,1.));
   if(guide.z<0.&&alternate.z>0.){
     float aim=abs(length(p-alternate.xy)-3.96);
     col=mix(col,vec3(.33,.99,.76),guide.w*.72*(1.-smoothstep(.03,.03+aa,aim)));
   }
 }
 float w=nearWeight*(1.-smoothstep(zoneRadius+130.,zoneRadius+430.,length(p)));
 if(w<.001)discard;
 frag=vec4(col,w);
}`;

// Project two swept contact patches per sample. The same R8 stamp is used for
// the whole site and, at higher budgets, a separate high-resolution window.
const printVS=`#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 ends;
layout(location=2) in vec3 roll;
uniform vec3 windowXZ;
uniform float pixel;
out vec2 meter;
flat out vec3 stamp;
void main(){
 vec2 delta=ends.zw-ends.xy;
 float len=length(delta);
 vec2 f=delta/max(.00001,len);
 float margin=.239+pixel;
 meter=vec2(corner.x*margin,mix(-margin,len+margin,corner.y));
 vec2 center=ends.xy+f*meter.y+vec2(f.y,-f.x)*meter.x;
 gl_Position=vec4((center-windowXZ.xy)*windowXZ.z*2.,0.,1.);
 stamp=vec3(len,roll.x,roll.y*roll.z);
}`;
const printFS=`#version 300 es
precision highp float;
in vec2 meter;
flat in vec3 stamp;
uniform float pixel;
out vec4 frag;
void main(){
 float along=clamp(meter.y,0.,stamp.x);
 float edge=length(vec2(meter.x,meter.y-along));
 float pressure=abs(stamp.z);
 float mark;
 if(pixel>.04){
   // Integrate the sub-pixel ribs into a continuous aerial silhouette.
   mark=(1.-smoothstep(.183-.62*pixel,.183+.62*pixel,edge))*.72*pressure;
 }else{
   // 24 transverse bars on a wheel with a 0.384 m rolling radius.
   float phase=(stamp.y+meter.y*sign(stamp.z))*(24./(6.2831853*.384));
   float bar=1.-smoothstep(.10,.345,abs(fract(phase+.5)-.5));
   float rut=1.-smoothstep(.148,.173,edge);
   float lip=1.-smoothstep(.174,.209,edge);
   float rail=smoothstep(.104,.137,edge);
   mark=mix(.17*lip,(.43+.44*bar+.057*rail)*pressure,rut);
 }
 frag=vec4(mark,0.,0.,1.);
}`;

class WheelPrints{
 constructor(engine,radius){
   const g=this.g=engine.g;
   if(!engine.programs.print)engine.compile('print',printVS,printFS);
   this.prog=engine.programs.print;
   this.diameter=2*(radius+6);
   this.max=g.getParameter(g.MAX_TEXTURE_SIZE);
   this.fb=g.createFramebuffer();
   this.site=this.layer(7,this.diameter,Math.min(this.max,4096));
   this.vao=g.createVertexArray();g.bindVertexArray(this.vao);
   this.corners=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.corners);
   g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,1,1]),g.STATIC_DRAW);
   g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
   this.instances=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.instances);
   this.data=new Float32Array(1800*2*7);
   g.bufferData(g.ARRAY_BUFFER,this.data.byteLength,g.DYNAMIC_DRAW);
   for(const i of [1,2]){
     g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===1?4:3,g.FLOAT,false,28,(i-1)*16);g.vertexAttribDivisor(i,1);
   }
   g.bindVertexArray(null);
   this.phases=new WeakMap();
   this.last=null;
 }
 layer(unit,span,size){
   const g=this.g,tex=g.createTexture();
   g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,tex);
   g.texStorage2D(g.TEXTURE_2D,1,g.R8,size,size);
   for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
   for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.LINEAR);
   return {tex,span,size,x:0,z:0};
 }
 dispose(){
   const g=this.g;
   g.deleteTexture(this.site.tex);if(this.near)g.deleteTexture(this.near.tex);
   g.deleteFramebuffer(this.fb);g.deleteBuffer(this.instances);g.deleteBuffer(this.corners);g.deleteVertexArray(this.vao);
 }
 segments(points,start){
   let n=0;
   for(let i=start;i<points.length;i++){
     const pt=points[i],prev=points[i-1]||pt,[x,z,yaw]=pt;
     const c=Math.cos(yaw),s=Math.sin(yaw),pc=Math.cos(prev[2]),ps=Math.sin(prev[2]);
     // The phase is transient, like contact pressure; save files stay [x,z,yaw].
     const prevPhase=this.phases.get(prev),phase=this.phases.get(pt)||[0,0];
     const weight=Ground.imprints.get(pt)??(.88+Math.min(.19,Math.abs(yaw-prev[2])*4));
     for(let j=0;j<2;j++){
       const side=j ? .962 : -.962,bx=x+side*c,bz=z+side*s;
       let ax=prev[0]+side*pc,az=prev[1]+side*ps;
       let length=Math.hypot(bx-ax,bz-az);
       // Unloading at a different dock must never draw a line across the site.
       let offset=prevPhase?.[j]||0;
       if(length>.65||length<.00001){
         ax=bx-.015*s;az=bz+.015*c;length=.015;
         offset=i?0:phase[j]-length;
       }
       const sign=(bx-ax)*s-(bz-az)*c<0?-1:1;
       this.data.set([ax,az,bx,bz,offset,sign,weight],n);n+=7;
       phase[j]=offset+sign*length;
     }
     this.phases.set(pt,phase);
   }
   return n;
 }
 stamp(layer,count,clear){
   const g=this.g,{u}=this.prog;
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,layer.tex,0);
   g.viewport(0,0,layer.size,layer.size);
   if(clear)g.clearBufferfv(g.COLOR,0,[0,0,0,0]);
   g.uniform3f(u.windowXZ,layer.x,layer.z,1/layer.span);
   g.uniform1f(u.pixel,layer.span/layer.size);
   g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,count);
 }
 update(points,level){
   if(!points.length)return;
   const last=points.at(-1),g=this.g;
   const close=level>=2&&this.max>=2048;
   if(!close&&this.near){g.deleteTexture(this.near.tex);this.near=null}
   const init=close&&!this.near;
   if(this.last===last&&!init)return;
   if(init)this.near=this.layer(8,40,2048);
   const near=this.near;
   const start=points.lastIndexOf(this.last)+1;
   const shift=near&&(init||!start||Math.max(Math.abs(last[0]-near.x),Math.abs(last[1]-near.z))>9);
   if(shift){
     // Snap to the original texel grid to avoid a shimmer when moving the window.
     const texel=near.span/near.size;
     near.x=Math.round(last[0]/texel)*texel;near.z=Math.round(last[1]/texel)*texel;
   }
   const n=this.segments(points,shift?0:start);
   g.disable(g.DEPTH_TEST);g.disable(g.SCISSOR_TEST);g.enable(g.BLEND);g.blendEquation(g.MAX);
   g.useProgram(this.prog.p);g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.instances);
   g.bufferSubData(g.ARRAY_BUFFER,0,this.data,0,n);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);
   if(start<points.length)this.stamp(this.site,n/7,!start);
   if(near)this.stamp(near,n/7,shift);
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindVertexArray(null);
   g.blendEquation(g.FUNC_ADD);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);
   this.last=last;
 }
}
// Ballistic grains. One fixed-capacity pool for both sources, no drag in flight.
function updateSurfaceFX(t,dt,braking=false){
 const a=t.car,p=t.ship,rolling=t.mode==='drive',motion=Ground.motion(a);
 const limit=quality.dustLimit();
 if(!t.dust)t.dust={grains:[],free:[],credit:0,random:O.rng(8711)};
 const pool=t.dust,particles=pool.grains,rnd=pool.random;
 if(!limit||reduced){particles.length=0;pool.credit=0;return false}
 while(particles.length>limit)pool.free.push(particles.pop());
 for(let i=particles.length-1;i>=0;i--){
   const g=particles[i];g.age+=dt;
   g.x+=g.vx*dt;g.z+=g.vz*dt;g.y+=(g.vy-.5*O.G*dt)*dt;g.vy-=O.G*dt;
   if(g.age>=g.life||g.y<t.floor(g.x,g.z)-.01){
     pool.free.push(g);particles[i]=particles.at(-1);particles.pop();
   }
 }
 const speed=Math.abs(a.speed),thrust=!rolling&&p.h>.01?1-O.smooth(.6,13,p.h):0;
 const scuff=rolling?clamp(speed*.10*(1+.55*Math.abs(a.steer)+(braking?.66:0))+motion.grit*2):0;
 pool.credit+=dt*limit*(scuff*1.2+thrust*1.94);
 let count=Math.min(limit-particles.length,Math.floor(pool.credit));
 pool.credit%=1;
 while(count-->0){
   const q=pool.free.pop()||{},ang=rnd()*TAU;
   const axis=rolling?a.yaw+(rnd()-.5)*1.2:ang,d=rolling?(1.2+rnd()*speed*.57)*Math.sign(-a.speed):2.7+rnd()*6.8;
   const r=.79+rnd()*(1.22+p.h*.16);
   const [x,z]=rolling?Ground.at(a,(rnd()<.5?-1:1)*.962,a.speed>=0?1.1:-1.1):[p.x+Math.sin(ang)*r,p.z-Math.cos(ang)*r];
   q.x=x;q.y=t.floor(x,z)+.043;q.z=z;q.vx=Math.sin(axis)*d;q.vz=-Math.cos(axis)*d;
   q.vy=.19+rnd()*(rolling?.79:.46);q.age=0;q.life=.56+rnd()*.57;
   q.width=(rolling?.22:.68)*(.65+rnd());q.alpha=(rolling?.31:.22)*(.44+rnd()*.56);
   particles.push(q);
 }
 return particles.length>0||scuff>0||thrust>0;
}
function drawGrains(t,g,loc,vp,H,sy){
 const pool=t.dust?.grains;
 if(!pool?.length)return;
 const r=renderer,light=clamp(.45+.9*t.sun[1],.3,1);
 let n=0;
 for(const q of pool){
   const u=q.age/q.life;
   r.particles.set([q.x,q.y,q.z,q.width*(1+1.6*u),.87*light,.835*light,.79*light,q.alpha*(1-u)],n);n+=8;
 }
 g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
 g.uniformMatrix4fv(loc.vp,false,vp);g.uniform1f(loc.focal,H/(2*sy));
 g.bindVertexArray(r.sprite);g.bindBuffer(g.ARRAY_BUFFER,r.buf);
 g.bufferData(g.ARRAY_BUFFER,r.particles.subarray(0,n),g.DYNAMIC_DRAW);
 g.drawArrays(g.POINTS,0,n/8);g.bindVertexArray(null);g.disable(g.BLEND);
}
class SurfaceView{
 constructor(engine,terrain,radius){
   const g=engine.g;
   if(!engine.programs.soil)engine.compile('soil',geometryVS,soilFS);
   this.meshes=[terrain.terrain,terrain.stones,roverChassis(),roverWheel(),...[0,1,2].map(fieldEquipment)].map(m=>engine.upload(m));
   this.tracks=new WheelPrints(engine,radius);
 }
 dispose(){
   const g=renderer.g;
   for(const obj of this.meshes){g.deleteVertexArray(obj.vao);g.deleteBuffer(obj.v);g.deleteBuffer(obj.e)}
   this.tracks.dispose();
 }
 draw(t){
   const g=renderer.g,level=quality.level,W=g.drawingBufferWidth,H=g.drawingBufferHeight;
   this.tracks.update(t.car.tracks,level);
   const [field,rocks,body,tire,...props]=this.meshes;
   const a=t.car,{points,m,origin}=Ground.wheels(a,t.floor);
   const objects=[[body,m,origin]];
   for(const [i,p] of points.entries()){
     const yaw=-a.yaw+(1-i%3)*a.steer*-.39;
     const up=m.slice(3,6),axis=norm(cross(up,[Math.sin(yaw),0,Math.cos(yaw)]));
     const back=cross(axis,up),cs=Math.cos(a.roll),sn=Math.sin(a.roll);
     objects.push([tire,[...axis,...add(scale(up,cs),scale(back,sn)),...sub(scale(back,cs),scale(up,sn))],p]);
   }
   for(const obj of a.items){
     const mount=SiteFit.footing(obj,t.floor);
     objects.push([props[obj.type],mount.m,mount.t]);
   }
   const {eye,f,right,up,ship,sx,sy}=localCamera(t,origin,W/H);
   const basis=[...t.east,...t.normal,...t.south];
   const p=t.ship,c=Math.cos(p.yaw),sn=Math.sin(p.yaw);
   if(t.mode==='drive'||tour.mode===0)objects.push([renderer.ship,[c,0,sn,0,1,0,-sn,0,c],ship]);
   const sun=t.sun,F=scale(sun,-1),R=norm(cross(F,Math.abs(F[1])>.9999?Z:Y)),U=cross(R,F);
   const shadowSize=t.mode==='drive'?22:48;
   const center=t.mode==='drive'?origin:[p.x,t.floor(p.x,p.z),p.z];
   const lightVP=viewMatrix(center,R,U,F,shadowSize,shadowSize,true);
   const vp=viewMatrix(eye,right,up,f,sx,sy);
   const use=name=>{const prog=renderer.programs[name];g.useProgram(prog.p);return prog.u};
   const draw=(o,matrix=identity,v=zero)=>{
     g.bindVertexArray(o.vao);g.uniformMatrix3fv(loc.model,false,matrix);g.uniform3fv(loc.offset,v);
     g.drawElements(g.TRIANGLES,o.count,g.UNSIGNED_INT,0);
   };
   let loc;
   g.enable(g.DEPTH_TEST);g.disable(g.BLEND);g.disable(g.SCISSOR_TEST);g.depthMask(true);
   if(level>0){
     g.bindFramebuffer(g.FRAMEBUFFER,renderer.fb);g.viewport(0,0,renderer.res,renderer.res);g.clear(g.DEPTH_BUFFER_BIT);
     loc=use('light');g.uniformMatrix4fv(loc.vp,false,lightVP);
     g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.1,2.6);
     draw(rocks);for(const entry of objects)draw(...entry);g.disable(g.POLYGON_OFFSET_FILL);
   }
   renderer.finish.begin(W,H,level);g.viewport(0,0,W,H);g.clear(g.DEPTH_BUFFER_BIT);
   const weight=1-O.smooth(0,1,Math.log(Math.max(1,p.h/115))/Math.log(1300/115));
   orbitBackdrop(composeSky(tour),basis,scale(eye,.001),right,up,f,sx,sy,(1-O.smooth(40,106,p.h))*t.zone.radius*.001);
   g.clear(g.DEPTH_BUFFER_BIT);
   for(const name of ['soil','mesh']){
     loc=use(name);g.uniformMatrix4fv(loc.vp,false,vp);g.uniformMatrix4fv(loc.lightVP,false,lightVP);
     g.uniform3fv(loc.sun,sun);g.uniform1i(loc.detail,0);g.uniform1i(loc.shadows,3);
     if(name==='soil'){
       const hint=t.preview&&p.h<=15&&t.mode==='hover'&&!pure?t.preview:null;
       const aim=hint?.aim?.dock;
       g.uniform4f(loc.guide,p.x,p.z,hint?.ok?1:-1,hint?O.smooth(0,1.1,p.h):0);
       g.uniform3f(loc.alternate,aim?.x||0,aim?.z||0,aim?1:0);
       const print=this.tracks.near;
       g.uniform1i(loc.closePrint,print?8:7);
       g.uniform3f(loc.printWindow,print?.x||0,print?.z||0,print?1/print.span:0);
       g.uniform1i(loc.budget,level);g.uniform1i(loc.tread,7);g.uniform1f(loc.diameter,this.tracks.diameter);g.uniform3fv(loc.car,origin);
       g.uniformMatrix3fv(loc.siteBasis,false,basis);g.uniform1i(loc.field,4);
       g.uniform1f(loc.zoneRadius,t.zone.radius);g.uniform1f(loc.nearWeight,weight);
       g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
       if(weight>0)draw(field);
       g.disable(g.BLEND);
     }else{
       g.uniform3fv(loc.eye,eye);g.uniform1i(loc.budget,level===1?2:level);
       g.uniform3fv(loc.jet,add(ship,[0,.9,0]));g.uniform1f(loc.power,p.h>0?.61:0);g.uniform1f(loc.night,.04);
       g.uniform1f(loc.padRadius,-20);g.uniform1f(loc.sectorLight,0);
       draw(rocks);for(const entry of objects)draw(...entry);
     }
   }
   g.bindVertexArray(null);g.depthMask(false);
   if(t.dust?.grains.length)drawGrains(t,g,use('sprite'),vp,H,sy);
   if(p.h>.04&&tour.mode===0){
     loc=use('sprite');g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);
     const r=renderer;
     for(let i=0;i<16;i++){
       const q=i/16,brake=t.mode==='hover'?.55:1;
       r.particles.set([p.x,ship[1]+.88-q*Math.min(3.75*brake,p.h+.72),p.z,1.44*(1.-q*.73),.72,.83,1,(1.-q)*.77],i*8);
     }
     g.uniformMatrix4fv(loc.vp,false,vp);g.uniform1f(loc.focal,H/(2*sy));
     g.bindVertexArray(r.sprite);g.bindBuffer(g.ARRAY_BUFFER,r.buf);g.bufferData(g.ARRAY_BUFFER,r.particles.subarray(0,128),g.DYNAMIC_DRAW);
     g.drawArrays(g.POINTS,0,16);g.bindVertexArray(null);g.disable(g.BLEND);
   }
   g.depthMask(true);renderer.finish.end();
 }
}
