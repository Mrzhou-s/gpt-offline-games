/* Native WebGL 2 pipeline. Terrain data and the four landing probes share the same mesh. */
const geometryVS=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float kind;
uniform mat4 vp;
uniform mat3 model;
uniform vec3 offset;
out vec3 pos,local,N,C;
flat out int type;
void main(){
  local=position;pos=model*position+offset;N=model*normal;C=color;type=int(kind+.5);gl_Position=vp*vec4(pos,1.);
}`;
const geometryFS=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 pos,local,N,C;
flat in int type;
uniform vec3 sun,eye,jet;
uniform float sectorLight,padRadius;
uniform float power,night;
uniform int budget;
uniform mat4 lightVP;
uniform sampler2D detail;
uniform sampler2DShadow shadows;
out vec4 frag;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float ss(vec3 v){
 vec3 q=.5+.5*(lightVP*vec4(v,1.)).xyz;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.498||q.z<.01||q.z>.99)return 1.;
 if(budget<3)return texture(shadows,vec3(q.xy,q.z-.00015));
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(shadows,vec3(q.xy+vec2(i,j)*.00046,q.z-.00011));
 return mix(s/9.,1.,smoothstep(.42,.49,edge));
}
void main(){
 vec3 n=normalize(N),tint=C;
 if(type==8){
   // Red stores the stone's diffuse value, green its azimuth, blue distance from the soil.
   float foot=smoothstep(.02,.33,C.b);
   float shade=C.r*(.51+.49*foot);
   if(budget>0){
     vec2 p=pos.xz+pos.y*vec2(.45,.72);
     float s=C.g*2.-1.,c=sqrt(max(.0,1.-s*s));
     vec3 g=texture(detail,mat2(c,s,-s,c)*p*.53).rgb-.5;
     if(budget>1)g+=.66*(texture(detail,(pos.zy+pos.x*.53)*2.51).rgb-.5);
     n=normalize(n+vec3(g.x,g.z,g.y)*.68);
     shade*=1.+.52*g.z+.12*g.x;
   }
   float diffuse=max(0.,dot(n,sun));
   float shadow=budget>1?ss(pos+n*.026):1.;
   vec3 ash=mix(vec3(.67,.68,.74),vec3(.94,.97,1.),foot);
   frag=vec4(ash*shade*(vec3(.23,.31,.44)+vec3(1.23,1.13,1.)*sqrt(diffuse)*shadow),1.);
   return;
 }
 if(type==7){
   float translucent=.62+.48*abs(dot(n,sun));
   frag=vec4(tint*translucent,1.);return;
 }
 if(budget==0&&type!=5){
   float lambert=sqrt(max(0.,dot(n,sun)));
   vec3 rgb=tint*(vec3(.23,.31,.44)+vec3(1.23,1.13,1.)*lambert);
   if(type==3||type==6)rgb=vec3(.07,.28,.52)*(.8+.5*lambert);
   if(type==2)rgb+=vec3(.27,.12,.025);
   if(type==4)rgb=C;
   frag=vec4(rgb,1.);return;
 }
 vec3 delta=eye-pos;float dist=length(delta);vec3 V=delta/max(dist,.001);
 float ao=1., shade=1.,shine=.12,gloss=27.;
 vec3 jetD=pos-jet;
 if(type==5){
   vec2 st=pos.xz;
   vec3 a=texture(detail,st*.0103).rgb-.5;
   if(budget==0){
     float sunlit=max(.0,dot(n-vec3(.76*a.r,0.,.76*a.g),sun));
     frag=vec4(vec3(.76,.77,.83)*(.74+.48*a.b)*(vec3(.11,.18,.27)+vec3(1.41,1.17,.92)*sqrt(sunlit)*C.g)*C.r,1.);return;
   }
   if(budget<2){
     vec3 b=texture(detail,st*.052).rgb-.5;
     vec3 N1=normalize(n-vec3(.72*a.r+.48*b.r,0.,.72*a.g+.48*b.g));
     float light=.11+1.32*sqrt(max(.0,dot(N1,sun)))*C.g;
     vec3 stone=vec3(.80,.71,.67)*(.73+.36*a.b+.26*b.b)*light*C.r+vec3(.02,.069,.11);
     frag=vec4(mix(stone,vec3(.12,.15,.2),smoothstep(500.,4600.,dist)*.75),1.);return;
   }
   vec3 b=texture(detail,st*.0438).rgb-.5;
   vec3 c=texture(detail,st*.228).rgb-.5;
   vec2 slope=a.rg*.65+b.rg*.60+c.rg*.49;
   n=normalize(n-vec3(slope.x,0.,slope.y));
   float m=texture(detail,st*.00216).b-.52;
   float alb=.76+.30*a.b+.27*b.b+.24*c.b+.49*m;
   tint=vec3(.755,.748,.758)*alb;
   shade=C.g;ao=C.r;
   shine=.036;gloss=5.;
 }else if(type==1){shine=.38;gloss=42.;}
 else if(type==2){
   vec2 uv=(local.xy+local.yz*vec2(.27,.9))*7.;
   vec2 f=fract(uv);float h=hash(floor(uv)+step(f.x,f.y)*.375);
   n=normalize(n+.63*(vec3(h,fract(h*71.),fract(h*37.))-.5));
   tint*=.82+.39*h;shine=.83;gloss=13.;
 }else if(type==3){
   float R=reflect(-V,n).y;
   tint=mix(vec3(.01,.035,.09),vec3(.28,.61,.86),.12+pow(max(0.,1.-abs(dot(V,n))),1.5)+.45*smoothstep(-.45,-.04,-R));
   shine=1.4;gloss=103.;
 }else if(type==6){
   vec2 g=abs(fract(vec2(abs(local.x)*5.,local.z*10.))-.5);
   float grid=smoothstep(.411,.49,max(g.x,g.y));
   vec3 film=mix(vec3(.019,.072,.18),vec3(.118,.376,.63),.5+.5*sin(3.*local.x+V.x*6.));
   frag=vec4(film+vec3(.18,.26,.37)*grid+.18*max(dot(n,sun),0.),1.);return;
 }else if(type==4){frag=vec4(C*1.17+.14,1.);return;}
 float diffuse=dot(n,sun);
 float vis=budget>=2?ss(pos+normalize(N)*.025):1.;
 if(budget<2&&jet.y<16.&&pos.y<.15&&length(pos.xz)<16.)vis*=smoothstep(1.4,4.2,length(pos.xz-jet.xz+jet.y*sun.xz));
 float lit=smoothstep(-.08,.04,diffuse)*pow(max(.0,diffuse),.65)*min(vis,shade);
 vec3 ambient=vec3(.136,.217,.325)*(.47+.53*max(n.y,0.))*(1.-.31*night);
 vec3 reflected=vec3(.099,.148,.247)*max(0.,dot(n,normalize(vec3(.34,-.54,.6))));
 if(type==5){ambient*=.76;reflected*=.21;}
 float spec=pow(max(dot(n,normalize(sun+V)),0.),gloss)*shine*step(.0,diffuse)*min(vis,shade);
 vec3 rgb=tint*(ambient+reflected+mix(vec3(1.32,1.18,1.067),vec3(.79,1.14,1.54),night)*lit)*ao+spec*vec3(1.,.94,.82);
 if(type==3){
   float h=reflect(-V,n).y;
   rgb+=tint*.8+vec3(.55,.76,.86)*exp(-abs(h+.07)*21.)+vec3(.027,.074,.11);
 }
 if(type==2)rgb+=vec3(.32,.13,.02)*(.6+.4*n.y);
 if(type!=5){
   float rim=pow(1.-max(0.,dot(n,V)),2.6);
   rgb+=rim*(vec3(.202,.355,.622)+vec3(.63,.27,.045)*max(0.,dot(sun,n)));
   if(budget>0&&(type==0||type==1)){
     float wear=texture(detail,(local.xy+local.yz*.35)*.17).b;
     rgb*=.92+.15*wear;
   }
 }
 if(type!=5){
   rgb+=pow(max(0.,1.-abs(dot(n,V))),3.)*vec3(.084,.124,.172);
   if(length(pos-jet)<7.){
     rgb+=tint*vec3(.108,.137,.192)*(.25+.75*max(0.,n.z));
     rgb*=.83;
     if(budget>0&&(type==0||type==1)){
       float seam=smoothstep(.477,.5,abs(fract(2.9*local.y)-.5));
       rgb*=1.-seam*.12;
     }
   }
 }
 float r=length(pos.xz);
 if(padRadius>=0.&&r<17.&&abs(pos.y)<.3){
   rgb+=tint*(.16+.29*night);
   if(type==1){
      float brushed=texture(detail,pos.xz*.069).b;
      rgb*=.62+.41*brushed;
   }
 }
 if(jetD.y<0.&&! (type==4)){
   float d=dot(jetD,jetD);rgb+=power*vec3(1.,.48,.1)*max(.1,dot(n,normalize(-jetD)))*13./(1.+d);
 }
 if(type==5){
    float fog=smoothstep(240.,2900.,dist);
    vec3 mist=mix(vec3(.120,.188,.305),vec3(.074,.10,.21),night);
    rgb=mix(rgb,mist*(.76+.59*lit),fog*.79);
    rgb+=sectorLight*vec3(.098,.061,.018)*smoothstep(750.,3300.,dist);
    float beacon=exp(-abs(length(pos.xz)-padRadius)*.49-abs(pos.y)*.4);
    rgb+=vec3(.58,.24,.055)*beacon;
    rgb*=1.-.22*smoothstep(3.,68.,-pos.y);
 }
 rgb=rgb/(1.+.74*max(vec3(0.),rgb-.71));
 frag=vec4(rgb,1.);
}`;
const skyVS=`#version 300 es
out vec2 uv;
void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;gl_Position=vec4(uv,.999999,1.);}`;
const skyFS=`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 fwd,right,up,planet,sun;
uniform float scene;
uniform int grade;
uniform vec2 dims;
uniform sampler2D stars,earth;

out vec4 frag;
void main(){
 vec3 d=normalize(fwd+uv.x*right*dims.x+uv.y*up*dims.y);
 bool globe=scene<0.;
 vec3 v=globe?vec3(dot(d,vec3(.35,-.92,.17)),dot(d,vec3(-.92,-.38,-.07)),-d.z):d;
 vec3 w=v*v;w*=w*w;w/=max(.0001,dot(w,vec3(1.)));
 vec3 col=texture(stars,vec2(.51+.48*v.x,.57-.78*v.y)).rgb*w.z;
 if(grade!=0||w.z<.90){
   col+=texture(stars,v.yz*vec2(.45,.48)+.5).rgb*w.x+texture(stars,v.xz*vec2(.46,.48)+.5).rgb*w.y;
 }
 col=col*vec3(.90,1.08,1.27)/(1.+col*.84)+vec3(.001,.004,.012);
 if(grade>=2){
   // The small-scale star layer crosses the dark dust bands independently.
   vec3 st=texture(stars,v.xy*vec2(.354,.43)+vec2(.467,.411)).rgb;
   col+=max(st-.53,vec3(0.))*.27;
 }
 if(globe)col*=vec3(.54,.58,.68);
 if(!globe)col*=.69;
 if(scene==3.)col*=.76;
 if(scene==1.)col=col.bgr*vec3(.98,.83,1.21);
 if(scene==2.)col=col*vec3(.74,1.32,1.31);
 // Local reflected light over the peaks, subdued away from the key light.
 vec3 rise=scene==1.?normalize(vec3(.26,.054,-1.)):normalize(vec3(-.39,.070,-1.));
 if(scene==3.)rise=normalize(vec3(.587,.095,-1.));
 float glow=1.-max(0.,dot(d,rise));
 float rim=abs(d.y-.025);
 if(!globe){
   vec3 dusk=scene==2.?vec3(.06,.44,.74):scene==1.?vec3(.93,.19,.09):vec3(1.,.48,.162);
   col+=dusk*(.23*exp(-rim*10.-glow*3.)+.38*exp(-rim*23.-glow*18.));
   col+=vec3(.075,.126,.20)*exp(-rim*7.);
 }
 // Shade the distant sky before any opaque body. Suppress stars in the glare.
 vec3 solar=scene==3.?rise:sun;
 float k=dot(d,solar);
 float r=length(d-solar);
 float aa=max(.0004,fwidth(r));
 if(k>.77){
   float size=globe?.018:.021;
   float edge=1.-smoothstep(size-aa,size+aa,r);
   float corona=exp(-r*8.)*.31+exp(-r*29.)*.71+.47*exp(-r*74.);
   float streak=exp(-abs(dot(d-solar,up))*390.-r*6.)*.23;
   float dusk=globe?.46:.82;
   col*=smoothstep(.015,.30,r);
   col+=mix(vec3(1.,.80,.55),vec3(1.,.46,.17),dusk)*(corona+streak);
   col=mix(col,vec3(1.,1.,.956),edge);
 }
 float e=dot(d,planet);
 if(e>.805){
   vec3 a=normalize(cross(planet,vec3(0.,1.,0.))),b=cross(a,planet);
   float rad=globe?.135:(scene==1.?.113:.132);
   vec2 c=vec2(dot(a,d),-dot(b,d))/rad;
   if(globe)c=mat2(-.4472,-.8944,.8944,-.4472)*c;
   float rr=length(c);
   float facing=clamp(.42-.51*c.x-.48*c.y,0.,1.);
   col+=vec3(.024,.236,.59)*facing*exp(-abs(rr-.838)*4.);
   vec4 tex=texture(earth,vec2(.5)+c*.5);
   vec3 body=tex.rgb*vec3(.99,1.11,1.1)+vec3(.008,.017,.04);
   col=mix(col,body,tex.a);
   col+=vec3(.28,.68,1.)*(.055+.91*facing)*exp(-abs(rr-.831)*87.);
   col+=vec3(.06,.21,.46)*exp(-abs(rr-.836)*12.)*facing;
 }

 frag=vec4(col,1.);
}`;
const particleVS=`#version 300 es
precision highp float;
layout(location=0) in vec4 locationSize;
layout(location=1) in vec4 tint;
uniform mat4 vp;uniform float focal;
out vec4 C;
void main(){vec4 clip=vp*vec4(locationSize.xyz,1.);gl_Position=clip;gl_PointSize=clamp(locationSize.w*focal/max(.001,clip.w),1.0,256.);C=tint;}`;
const particleFS=`#version 300 es
precision highp float;
in vec4 C;out vec4 frag;
void main(){vec2 uv=gl_PointCoord-.5;float d=dot(uv,uv);frag=vec4(C.rgb,C.a*max(0.,exp(-14.*d)-.031));}`;
const identity=[1,0,0,0,1,0,0,0,1],zero=[0,0,0];
const {Vector3,Matrix4,Matrix3,Euler,PerspectiveCamera,OrthographicCamera}=LunarGeometry;
const lens=new PerspectiveCamera(60,1,.12,13600);
const sunlight=new OrthographicCamera(-47,47,47,-47,-345,345);
function pose(s){
 const {HUB}=Orbit;
 const world=new Matrix4().makeRotationFromEuler(new Euler(s.p,0,s.r,'XYZ'));
 const hub=new Vector3(0,-HUB,0).applyMatrix4(world).add(new Vector3(s.x,s.y+HUB,s.z));
 world.setPosition(hub);
 return {m:new Matrix3().setFromMatrix4(world).elements,t:hub.toArray(),toWorld:p=>new Vector3(...p).applyMatrix4(world).toArray()};
}
function viewMatrix(eye,r,u,f,sx,sy,ortho=false,near=.12){
 const camera=ortho?sunlight:lens;
 if(ortho){camera.left=-sx;camera.right=sx;camera.top=sy;camera.bottom=-sy}
 else{camera.near=near;camera.aspect=sx/sy;camera.fov=Math.atan(sy)*360/Math.PI}
 camera.position.fromArray(eye);camera.up.fromArray(u);
 camera.lookAt(...add(eye,f));camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
 return new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
}
function cameraFor(view,w,s,cssW,cssH){
 const {smooth,clamp,mix}=Orbit,portrait=(!view.hero&&cssW<700)||cssH>cssW,ratio=cssW/cssH;
 let sy=portrait?.749:.50,sx=sy*ratio,focus=[s.x,s.y+3.14,s.z],yaw=view.yaw,pitch=view.pitch;
 const close=1-smooth(9,85,s.y),orient=w.site===1?-1:1;
 let distance=(portrait?21.8:20.9)*view.zoom+close*6,xc=portrait?-.088:-.243*orient,yc=portrait?.07:.105;
 if(view.paired){xc=0;yc=.025;distance=(portrait?16.4:19.3)*view.zoom+close*2.5}
 if(view.mode===0){
   const direction=Math.atan2(-w.m.x,w.m.z);
   yaw+=direction-orient*(portrait?.097:.226);
   pitch+=.086+close*.49+(w.site===1?.015:0);
   if(view.orbit)yaw+=view.orbit;
   if(view.hero){
     sy=portrait?.68:.43;sx=sy*ratio;
     yaw=view.yaw;pitch=view.pitch;distance=(portrait?22.8:20.6)*view.zoom*Math.max(1.,.53/sx);
     xc=portrait?-.075:.458;yc=portrait?.397:-.059;
   }
   if(view.shot){
     const shot=view.shot;
     sy=shot.fov;sx=sy*ratio;yaw=shot.yaw;pitch=shot.pitch;
     distance=shot.d*Math.max(1,.66/sx);xc=portrait?0:shot.x;yc=shot.y;
   }
 }else if(view.mode===1){
   yaw+=Math.atan2(-w.m.x,w.m.z);
   pitch+=Math.min(1.54,Math.atan2(Math.max(0,s.y)+4,Math.hypot(s.x,s.z)+3));
   xc=yc=0;distance=0;focus=pose(s).toWorld([0,4.7,-1.36]);sy=.645*view.zoom;sx=sy*ratio;
 }else{
   yaw=0;pitch=Math.PI/2;xc=yc=0;
   const d=Math.hypot(s.x,s.z);focus=[s.x*.5,s.y+3,s.z*.5];
   distance=Math.max(28,((d*.66+15)/Math.min(sx,sy)))*view.zoom;
 }
 pitch=clamp(pitch,-.49,Math.PI/2);
 const f=[Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],r=[Math.cos(yaw),0,Math.sin(yaw)],u=cross(r,f);
 const eye=sub(focus,scale(add(f,add(scale(r,sx*xc),scale(u,sy*yc))),distance));
 eye[1]=Math.max(w.surface(eye[0],eye[2])+1.7,eye[1]);
 const vp=viewMatrix(eye,r,u,f,sx,sy),projection=new Matrix4().fromArray(vp),point=new Vector3();
 function project(v){
   const z=dot(f,sub(v,eye));point.fromArray(v).applyMatrix4(projection);
   return {x:(1+point.x)*cssW*.5,y:(1-point.y)*cssH*.5,z};
 }
 return {eye,f,r,u,sy,sx,vp,project,yaw,pitch};
}
class Renderer{
 constructor(canvas,images){
   this.node=canvas;const g=this.g=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
   if(!g)throw new Error('WebGL 2 不可用');
   quality.init(g);this.programs={};
   const compile=(name,vs,fs)=>{
     const p=g.createProgram();
     for(const [kind,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
       const sh=g.createShader(kind);g.shaderSource(sh,src);g.compileShader(sh);
       if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
       g.attachShader(p,sh);g.deleteShader(sh);
     }
     g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
     const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
       const id=g.getActiveUniform(p,i).name;u[id]=g.getUniformLocation(p,id);
     }
     this.programs[name]={p,u};
   };
   this.compile=compile;compile('mesh',geometryVS,geometryFS);compile('light',geometryVS,'#version 300 es\nprecision highp float;void main(){}');
   compile('sky',skyVS,skyFS);compile('sprite',particleVS,particleFS);this.finish=new LensPass(this);
   for(const [index,img] of images.entries()){
     g.activeTexture(g.TEXTURE0+index);const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
     if(index===2)for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
   }
   this.res=1024;g.activeTexture(g.TEXTURE3);this.shadow=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.shadow);
   g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,this.res,this.res,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
   for(const [k,v] of [[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
   this.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.shadow,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('无法创建阴影缓冲');g.bindFramebuffer(g.FRAMEBUFFER,null);
   this.ship=this.upload(makeShip());this.sprite=g.createVertexArray();g.bindVertexArray(this.sprite);this.buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.buf);
   for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,i*16)}
   g.bindVertexArray(null);this.particles=new Float32Array(8*650);
 }
 upload(src){
   const g=this.g,vao=g.createVertexArray();g.bindVertexArray(vao);const v=g.createBuffer(),e=g.createBuffer();
   g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,src.vertices,g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,src.indices,g.STATIC_DRAW);
   for(let i=0;i<4;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===3?1:3,g.FLOAT,false,40,i*12)}g.bindVertexArray(null);
   return {vao,v,e,count:src.indices.length,lamps:src.lamps,tiles:src.tiles};
 }
 load(w){
   const g=this.g;if(this.w===w)return;
   if(this.world)for(const o of this.world){g.deleteVertexArray(o.vao);g.deleteBuffer(o.v);g.deleteBuffer(o.e)}
   this.world=[tiledSurface,scatter,infrastructure,w=>infrastructure(w,true)].map(fn=>this.upload(fn(w)));this.w=w;this.sun=norm(w.m.sun);
 }
 render(s,view,time,half=null,sharedCamera=null){
   const w=this.w,g=this.g,H=g.drawingBufferHeight,full=g.drawingBufferWidth;
   const startX=half===1?Math.floor(full/2):0,W=half===null?full:half===0?Math.floor(full/2):full-startX;
   const cam=sharedCamera||cameraFor(view,w,s,this.node.clientWidth,this.node.clientHeight);
   const ship=pose(s),jet=ship.toWorld([0,.91,0]);
   const f=scale(this.sun,-1),r=norm(cross(f,Y)),u=cross(r,f),L=viewMatrix([s.x,s.y,s.z],r,u,f,47,47,true);
   const start=name=>{const prog=this.programs[name];g.useProgram(prog.p);return prog.u};
   const draw=(o,loc,m=identity,v=zero)=>{g.bindVertexArray(o.vao);g.uniformMatrix3fv(loc.model,false,m);g.uniform3fv(loc.offset,v);g.drawElements(g.TRIANGLES,o.count,g.UNSIGNED_INT,0)};
   g.enable(g.DEPTH_TEST);g.disable(g.BLEND);g.depthMask(true);
   let loc;
   const level=quality.level;
   if(level>=2){
   g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,this.res,this.res);g.clear(g.DEPTH_BUFFER_BIT);
   loc=start('light');g.uniformMatrix4fv(loc.vp,false,L);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.1,2.6);
   // Distant relief already has static solar occlusion in the vertex colours.
   if(s.gap<74)draw(this.world[2],loc);
   if(level===3&&s.gap<38)draw(this.world[1],loc);
   draw(this.ship,loc,ship.m,ship.t);g.disable(g.POLYGON_OFFSET_FILL);
   }
   this.finish.begin(W,H,level,half!==null);g.viewport(startX,0,W,H);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);g.bindVertexArray(null);
   if(half!==null){g.enable(g.SCISSOR_TEST);g.scissor(startX,0,W,H)}
   g.enable(g.DEPTH_TEST);loc=start('mesh');g.uniformMatrix4fv(loc.vp,false,cam.vp);g.uniformMatrix4fv(loc.lightVP,false,L);
   g.uniform1i(loc.detail,0);g.uniform1i(loc.shadows,3);g.uniform3fv(loc.sun,this.sun);g.uniform3fv(loc.eye,cam.eye);g.uniform3fv(loc.jet,jet);g.uniform1f(loc.power,s.throttle);g.uniform1f(loc.night,w.site===2?1:0);g.uniform1f(loc.padRadius,w.m.rad);g.uniform1f(loc.sectorLight,view.hero?1.75:w.site===0?1:.15);
   g.uniform1i(loc.budget,level);g.uniformMatrix3fv(loc.model,false,identity);g.uniform3fv(loc.offset,zero);
   drawTerrain(g,this.world[0],cam,level);
   if(level>=2&&s.gap<90)draw(this.world[1],loc);
   // Far away, draw the silhouette instead of subpixel struts; keep all beacons.
   const far=Math.hypot(...cam.eye)>[145,215,420,850][level];
   draw(this.world[far?3:2],loc);if(view.mode!==1)draw(this.ship,loc,ship.m,ship.t);
   g.bindVertexArray(null);g.depthMask(false);
   loc=start('sky');g.uniform3fv(loc.fwd,cam.f);g.uniform3fv(loc.right,cam.r);g.uniform3fv(loc.up,cam.u);g.uniform2f(loc.dims,cam.sx,cam.sy);
   g.uniform1i(loc.stars,1);g.uniform1i(loc.earth,2);
   const planet=view.hero?(W<H?[.468,.14,-1]:[.196,.192,-1]):w.site===1?[-.51,.185,-1]:w.site===2?[.485,.17,-1]:[.444,.184,-1];
   g.uniform3fv(loc.planet,norm(planet));g.uniform1f(loc.scene,view.hero?3:w.site);g.uniform1i(loc.grade,level);g.uniform3fv(loc.sun,this.sun);g.drawArrays(g.TRIANGLES,0,3);
   loc=start('sprite');g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);g.depthMask(false);
   let n=0;
   const sprite=(p,d,R,G,B,a)=>{this.particles.set([p[0],p[1],p[2],d,R,G,B,a],n);n+=8};
   function lamp(l,model){
     const p=model?ship.toWorld(l.p):l.p,q=sub(p,cam.eye),dist=Math.hypot(...q),v=add(p,scale(q,-.19/Math.max(.1,dist)));
     const k=l.blink?.35+.7*Math.max(0,Math.cos(l.blink*time*3.8))**6:1;
     const c=rgb(Number.parseInt(l.c.slice(1),16));sprite(v,l.r+dist*.015,...c,.74*k);sprite(v,l.r*.16+dist*.005,1,c[1]*1.42,c[2]*1.5,1.46*k);
   }
   for(const l of this.world[2].lamps)lamp(l,false);
   const sweep=(time*1.05)%1;
   for(let j=0;j<8;j++){
     const z=w.m.rad+6+j*12;
     const flash=Math.max(0,1-Math.abs(j/8+sweep-.96)*5)**2;
     if(flash>0)for(const side of [-1,1]){
       const x=z*w.m.x/w.m.z+side*9.8;
       sprite([x,w.floor(x,z)+.77,z],5.8,.38,.88,1,flash);
     }
   }
   if(view.mode!==1){for(const l of this.ship.lamps)lamp(l,true);
     if(s.throttle>.003){
       const length=.85+6.6*s.throttle;
       sprite(jet,4.2,1,.36,.08,.5);sprite(jet,1.7,.54,.82,1,.89);
       for(let i=0;i<48;i+=level<2?3:1){
         const a=i/48,amp=(1-a)**2,p=ship.toWorld([Math.sin(time*40+i*12)*.046*a,.82-a*length,Math.cos(time*33+i)*.064*a]);
         sprite(p,(.76+a*1.31)*(1+.08*Math.sin(time*57+i)),1,.16+amp*.54,.03+amp*.29,(level<2?.72:.27)*amp);
       }
     }
   }
   if(s.gap<13&&s.throttle>.02){
     const strength=(1-s.gap/13)*Math.min(1,s.throttle*3.4);
     for(let i=0;i<211;i+=level<2?4:1){
       const a=39.215*i,life=(i*.811+time*(.58+(i%13)/22))%1,R=life*(8+i%14),x=s.x+R*Math.sin(a),z=s.z+R*Math.cos(a);
       sprite([x,w.surface(x,z)+.11+Math.sin(life*Math.PI)*(.12+i%7*.154),z],.6+life*3.7,.66,.64,.61,strength*.245*(1-life));
     }
   }
   g.uniformMatrix4fv(loc.vp,false,cam.vp);g.uniform1f(loc.focal,H/(2*cam.sy));g.bindVertexArray(this.sprite);
   g.bindBuffer(g.ARRAY_BUFFER,this.buf);g.bufferData(g.ARRAY_BUFFER,this.particles.subarray(0,n),g.DYNAMIC_DRAW);g.drawArrays(g.POINTS,0,n/8);
   g.bindVertexArray(null);g.disable(g.BLEND);g.depthMask(true);g.disable(g.SCISSOR_TEST);this.finish.end();return cam;
 }
}
