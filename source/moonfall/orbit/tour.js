// Daylight exposure for the near-side regolith only. The ground patch and
// orbit mesh use the same lunar coordinates and falloff across the handoff.
const lunarDaylight=`
float dayWeight(vec3 radial,float elevation,float km){
 return smoothstep(0.,.21,radial.z)*smoothstep(.015,.54,elevation)*(1.-smoothstep(45.,620.,km));
}
// A luminance shoulder before the lens pass avoids clipping all three
// channels separately. Preserve the cool reflected light in shadow.
const vec3 fillDirection=vec3(.56,-.75,.34);
vec3 exposedSoil(vec3 surface){
 float y=dot(surface,vec3(.2126,.7152,.0722));
 float excess=max(0.,y-.34);
 return surface*(1.-.70*excess/max(.34,y));
}
`;
// Globe geometry uses a camera-centred polar mesh on a sphere. Changing latitude
// only rotates its basis: existing buffers and surface textures remain on the GPU.
const globeVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 ring;
uniform sampler2D field;
uniform mat3 basis;
uniform mat4 proj;
uniform float radius,extent,relief,follow,patchRadius;
uniform vec3 light;
uniform float alt;
out float day;
out vec3 normalWorld;
${lunarDaylight}
out float rangeKM;
vec2 coords(vec3 n){return vec2(.5+atan(n.x,n.z)*.159154943,.5-asin(clamp(n.y,-1.,1.))*.318309886);}
float heightAt(vec3 u){return textureLod(field,coords(u),0.).a*23.-11.;}
void main(){
 float f=ring.z;
 float angle=extent*(f*f*.988+.012*f);
 vec3 local=vec3(ring.x*sin(angle),cos(angle),ring.y*sin(angle));
 normalWorld=basis*local;
 // Broad, smooth daylight mask: evaluate once per ring vertex, not per pixel.
 day=dayWeight(normalWorld,dot(normalWorld,light),alt);
 float h=heightAt(normalWorld)*relief;
 vec3 q=local*(radius+h);q.y-=radius+heightAt(basis[1])*relief*follow;
 rangeKM=angle*radius;
 if(patchRadius>0.)q.y-=.19*(1.-smoothstep(patchRadius,patchRadius+.12,rangeKM));
 gl_Position=proj*vec4(q,1.);
}`;
const globeFS=`#version 300 es
precision highp float;
in float day;
in vec3 normalWorld;
in float rangeKM;
uniform sampler2D field,detail;
uniform vec3 light;
uniform float alt;
uniform bool tide;
uniform vec3 coasts[3];
uniform int budget;
out vec4 frag;
${lunarDaylight}
void main(){
 vec3 n=normalize(normalWorld);
 vec2 uv=vec2(.5+atan(n.x,n.z)*.159154943,.5-asin(clamp(n.y,-1.,1.))*.318309886);
 vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);
 vec4 map=textureGrad(field,uv,dx,dy);
 vec3 e=normalize(vec3(n.z+.0000001,0.,-n.x)),south=cross(e,n);
 vec2 sl=map.rb-.502;
 float albedo=clamp(dot(map.rgb,vec3(.299,.587,.114))-.207,.10,.60)*1.69;
 float fade=1.-smoothstep(26.,330.,alt+rangeKM);
 if(fade>.001){
   vec3 w=n*n;w*=w*w;w/=dot(w,vec3(1.));
   vec3 p=n*21.;
   vec3 grit=texture(detail,p.xy).rgb*w.z+texture(detail,p.yz).rgb*w.x+texture(detail,p.xz).rgb*w.y-.5;
   if(budget>0){
     p*=4.57;
     grit+=.61*(texture(detail,p.xy).rgb*w.z+texture(detail,p.yz).rgb*w.x+texture(detail,p.xz).rgb*w.y-.5);
   }
   sl+=grit.rg*.35*fade;albedo+=grit.b*.32*fade;
 }
 // World-locked microrelief in kilometres. Blending the tangent gradients
 // across all three planes avoids a seam at the equator or a singular pole.
 vec3 micro=vec3(0.);
 float close=1.-smoothstep(9.,42.,alt+rangeKM);
 if(close>.0){
   vec3 w=pow(abs(n),vec3(6.));w/=dot(w,vec3(1.));
   vec3 p=n*1737.4;
   for(int i=0;i<3;i++){
     if(i>budget)break;
     float tile=i==0?6.63:(i==1?1.58:.397);
     vec3 u=p/tile;
     float bias=i==0?.13:.52;
     vec3 a=texture(detail,u.yz,bias).rgb-.5,b=texture(detail,u.zx,bias).rgb-.5,c=texture(detail,u.xy,bias).rgb-.5;
     float k=close*(i==0?.94:i==1?.55:.26);
     micro+=k*(vec3(0.,a.r,a.g)*w.x+vec3(b.g,0.,b.r)*w.y+vec3(c.r,c.g,0.)*w.z);
     albedo+=k*dot(w,vec3(a.b,b.b,c.b))*.46;
   }
 }
 vec3 shaded=normalize(n-(sl.x*e+sl.y*south)*2.28-micro*1.01);
 float direct=dot(light,shaded),l=dot(light,n);
 float sun=smoothstep(-.22,.035,l)*sqrt(max(0.,direct));
 float ambient=.21+.08*smoothstep(-.32,.1,l);
 // Cast short terrain shadows with 5 height samples along a low sun.
 if(budget>=2&&sun>.001&&l<.62&&alt<700.){
   vec3 tangent=normalize(light-l*n);
   float shade=1.,h0=textureLod(field,uv,0.).a;
   for(int i=0;i<5;i++){
     float k=2.7*exp2(float(i));
     vec3 v=normalize(n+tangent*(k/1737.4));
     vec2 st=vec2(.5+atan(v.x,v.z)*.159154943,.5-asin(clamp(v.y,-1.,1.))*.318309886);
     float dz=23.*(textureLod(field,st,0.).a-h0);
     shade=min(shade,1.-smoothstep(.02,.195,dz*1.42/k-l-k/3474.8));
   }
   sun*=mix(1.,mix(.37,1.,shade),1.-smoothstep(310.,700.,alt));
 }
 vec3 c=albedo*(vec3(.45,.78,1.34)*ambient+sun*mix(vec3(1.59,1.34,1.14),vec3(1.28,1.31,1.35),smoothstep(.13,.74,l)));
 float fill=1.-smoothstep(-.42,.03,l);
 c+=vec3(.52,.63,.74)*albedo*fill*sqrt(max(0.,dot(shaded,normalize(vec3(.38,.65,-.66)))))*.85;
 if(tide){
    float strength=smoothstep(.895,.991,max(dot(n,coasts[0]),max(dot(n,coasts[1]),dot(n,coasts[2]))));
    float polar=smoothstep(.895,.991,dot(n,coasts[1])),red=smoothstep(.895,.991,dot(n,coasts[2]));
    vec3 reflection=mix(vec3(.033,.39,.55),vec3(.41,.13,.50),.5+.5*sin(n.x*14.+n.z*12.));
    reflection=mix(mix(reflection,vec3(.04,.48,.45),polar),vec3(.63,.145,.185),red);
    float ridge=clamp((shaded.y-n.y)*1.73+.34,.0,1.);
    c=mix(c,c*vec3(.76,.83,.96)+reflection*albedo*(.14+.48*ridge),strength);
 }
 c*=.93+.12*map.a;
 c*=1.+.31*close*dot(micro,normalize(vec3(.56,-.75,.34)));
 float twilight=1.-smoothstep(.12,.5,l);
 float air=smoothstep(40.,530.,rangeKM)*(1.-smoothstep(120.,810.,alt));
 c=mix(c,vec3(.17,.23,.36)+vec3(.32,.143,.039)*twilight,air*.32);
 c*=mix(vec3(1.03,.97,1.),vec3(.82,1.,1.2),1.-smoothstep(-.25,.18,l));
 c=mix(c,vec3(.115,.136,.18)*(.5+sun),smoothstep(148.,1200.,rangeKM)*.22*(1.-smoothstep(130.,950.,alt)));
 vec3 original=c/(1.+.25*max(vec3(0.),c-.86));
 if(day>0.){
   // The unlit hemisphere and distant views skip the extra relief work.
   float rim=dot(shaded-n,fillDirection);
   vec3 daylight=exposedSoil(c)*vec3(1.018,1.,.974)*clamp(1.+.72*rim,.65,1.26);
   original=mix(original,daylight,day);
 }
 frag=vec4(original,1.);
}`;
function buildRings(g,columns,rows){
 const vertices=new Float32Array((columns+1)*(rows+1)*3),indexes=new Uint16Array(columns*rows*6);
 let p=0,k=0;
 for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
   const angle=TAU*j/columns;
   vertices[p++]=Math.sin(angle);vertices[p++]=-Math.cos(angle);vertices[p++]=i/rows;
   if(i<rows&&j<columns){const a=i*(columns+1)+j,b=a+columns+1;indexes[k++]=a;indexes[k++]=b;indexes[k++]=a+1;indexes[k++]=a+1;indexes[k++]=b;indexes[k++]=b+1}
 }
 const vao=g.createVertexArray();g.bindVertexArray(vao);const v=g.createBuffer(),e=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,12,0);
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,indexes,g.STATIC_DRAW);g.bindVertexArray(null);
 return {vao,count:indexes.length};
}
// The orbital background is rendered even when the player is driving. The
// near patch is inserted in the same tangent frame, in metres instead of km.
function vista(t,aspect,portrait){
 const dip=Math.acos(Luna.R/(Luna.R+t.height)),global=O.smooth(480,2460,t.height);
 const sy=O.mix(portrait?.721:.515,Math.max(.64,.54/aspect),global)*t.zoom;
 const pitch=clamp((t.mode===2?Math.PI/2:O.mix(dip+(t.cinema?.105:-.043),Math.PI/2,global))+t.pitch,-Math.PI/2,Math.PI/2);
 return {sy,pitch,global};
}
function orbitBackdrop(t,basis,eye,right,u,f,sx,sy,siteRadius=0){
   const r=globe.engine,g=r.g,level=quality.level,up=basis.slice(3,6);
   const world=v=>[0,1,2].map(i=>v[0]*basis[i]+v[1]*basis[i+3]+v[2]*basis[i+6]);
   const use=id=>{const {p,u}=r.programs[id];g.useProgram(p);return u};
   const height=t.height,R=Luna.R,dip=Math.acos(R/(R+Math.max(0,height))),global=O.smooth(480,2460,height);
   const sunWorld=t.sun||Luna.sun(t.light),relief=1.45-global*.4;
   let loc=use('globe');const sizes=[[88,58],[140,88],[208,136],[288,210]];
   const mesh=globe.meshes[level]||(globe.meshes[level]=buildRings(g,...sizes[level]));
   const proj=viewMatrix(eye,right,u,f,sx,sy,false,O.mix(.003,.12,O.smooth(.12,1.5,height)));
   g.uniform1f(loc.patchRadius,siteRadius);
   g.uniformMatrix4fv(loc.proj,false,proj);g.uniformMatrix3fv(loc.basis,false,basis);g.uniform3fv(loc.light,sunWorld);
   g.uniform1f(loc.follow,Luna.follow(height));g.uniform1f(loc.radius,R);g.uniform1f(loc.extent,Math.min(1.54,dip+.225));g.uniform1f(loc.relief,relief);
   g.uniform1i(loc.tide,t.tide?1:0);
   if(t.tide)g.uniform3fv(loc['coasts[0]'],globe.centres);
   g.uniform1f(loc.alt,height);g.uniform1i(loc.field,4);g.uniform1i(loc.detail,0);g.uniform1i(loc.budget,level);
   g.bindVertexArray(mesh.vao);g.drawElements(g.TRIANGLES,mesh.count,g.UNSIGNED_SHORT,0);g.bindVertexArray(null);
   // Depth-test the star field last. Most of it is hidden by the Moon.
   g.depthMask(false);loc=use('sky');
   g.uniform3fv(loc.fwd,world(f));g.uniform3fv(loc.right,world(right));g.uniform3fv(loc.up,world(u));g.uniform2f(loc.dims,sx,sy);
   g.uniform1f(loc.scene,-1);g.uniform1i(loc.grade,level);g.uniform1i(loc.stars,1);g.uniform1i(loc.earth,2);g.uniform3fv(loc.planet,[0,0,1]);g.uniform3fv(loc.sun,sunWorld);g.drawArrays(g.TRIANGLES,0,3);
   if(t.tide)drawTide(globe,up,basis,proj,relief*Luna.follow(height),t);
   g.depthMask(true);

}
class GlobeView{
 constructor(r,[img,atlas]){
   const g=r.g;this.engine=r;this.atlas=atlas;this.meshes=[];
   r.compile('globe',globeVS,globeFS);r.compile('curtain',curtainVS,curtainFS);
   this.elevation=sampleRelief(img);
   this.bands=tideSites();this.centres=new Float32Array(this.bands.flatMap(v=>v.u));
   g.activeTexture(g.TEXTURE4);this.map=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.map);
   g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 }
 draw(t){
   const r=this.engine,g=r.g,W=g.drawingBufferWidth,H=g.drawingBufferHeight,level=quality.level;
   const up=t.u,back=scale(t.f,-1),east=norm(cross(t.f,up)),basis=[...east,...up,...back];


   const use=id=>{const {p,u}=r.programs[id];g.useProgram(p);return u};
   const {sy,pitch,global}=vista(t,W/H,W<H),sx=sy*W/H,dir=t.look;
   const f=[Math.sin(dir)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(dir)*Math.cos(pitch)],right=[Math.cos(dir),0,Math.sin(dir)],u=cross(right,f);
   const sunWorld=t.sun||Luna.sun(t.light);
   const energy=t.tide?this.bands.reduce((v,a)=>Math.max(v,O.smooth(.895,.991,dot(up,a.u))),0):0;
   r.finish.begin(W,H,level);g.viewport(0,0,W,H);g.disable(g.SCISSOR_TEST);g.disable(g.BLEND);
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);
   const frameDist=(W<H?19:24)*Math.max(1,.62/sx)*(1+global*1.33)*(t.pull||1);
   const offset=t.mode===0?sub([0,3.26,0],scale(add(add(f,scale(right,sx*(t.offset||0))),scale(u,-sy*(.211+global*.36))),frameDist)):[0,3.26,0];
   orbitBackdrop(t,basis,add([0,t.height,0],scale(offset,.001)),right,u,f,sx,sy);
   let loc;
   if(t.mode!==0){r.finish.end();return}
   // The spacecraft is drawn in its own metre-scale depth range (terrain in km).
   const body=pose({x:0,y:0,z:0,p:(-.20-.14*clamp(t.speed/24,0,1))*O.smooth(1.6,3.3,t.height),r:t.bank});
   const eye=offset;
   const vp=viewMatrix(eye,right,u,f,sx,sy),jet=body.toWorld([0,.87,0]);
   g.clear(g.DEPTH_BUFFER_BIT);loc=use('mesh');g.uniformMatrix4fv(loc.vp,false,vp);g.uniformMatrix4fv(loc.lightVP,false,vp);
   g.uniform1i(loc.detail,0);g.uniform1i(loc.shadows,3);g.uniform1i(loc.budget,level?1:0);g.uniform3fv(loc.sun,[dot(sunWorld,east),dot(sunWorld,up),dot(sunWorld,back)]);g.uniform3fv(loc.eye,eye);g.uniform3fv(loc.jet,jet);g.uniform1f(loc.power,.28);g.uniform1f(loc.night,.84*energy);g.uniform1f(loc.sectorLight,0);g.uniform1f(loc.padRadius,0);
   g.bindVertexArray(r.ship.vao);g.uniformMatrix3fv(loc.model,false,body.m);g.uniform3fv(loc.offset,body.t);g.drawElements(g.TRIANGLES,r.ship.count,g.UNSIGNED_INT,0);
   loc=use('sprite');g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);g.depthMask(false);
   let count=0;
   for(const l of r.ship.lamps){const p=body.toWorld(l.p);r.particles.set([...p,l.r*1.6,...rgb(parseInt(l.c.slice(1),16)),.91],count);count+=8}
   const force=.27+.72*clamp(t.speed/38,0,1);
   for(let i=0;i<21;i++){
     const a=i/21,xyz=body.toWorld([Math.sin(i*27+t.elapsed*4)*.051,.81-a*(1.46+force*3.7),a*a*1.23]);
     r.particles.set([...xyz,1.24+a*.81,.46+.54*(1-a),.59+.38*(1-a),1,.69*(1-a)**2],count);count+=8;
   }
   g.uniformMatrix4fv(loc.vp,false,vp);g.uniform1f(loc.focal,H/(2*sy));g.bindVertexArray(r.sprite);g.bindBuffer(g.ARRAY_BUFFER,r.buf);g.bufferData(g.ARRAY_BUFFER,r.particles.subarray(0,count),g.DYNAMIC_DRAW);g.drawArrays(g.POINTS,0,count/8);
   g.bindVertexArray(null);g.disable(g.BLEND);g.depthMask(true);r.finish.end();
 }
}
let tour=null,rememberTour=null,globe=null,loadingTour=false,tourStatus=0,selectedPlace=null;
const travelKeys=new Map(),pilotKeys={KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',KeyW:'faster',KeyS:'slower',KeyE:'rise',KeyQ:'sink',ArrowUp:'rise',ArrowDown:'sink',ShiftLeft:'boost',ShiftRight:'boost'};
const tourInput={};
function held(){
 for(const key of Object.values(pilotKeys))tourInput[key]=false;
 for(const v of travelKeys.values())tourInput[v]=true;
 for(const b of document.querySelectorAll('[data-tour-key]'))b.classList.toggle('held',!!tourInput[b.dataset.tourKey]);
}
function clearTravel(){travelKeys.clear();held()}
function playTour(run){
 if(!tour)return;
 tour.running=run;lastRaf=performance.now();tourStatus=0;dirty=true;
 if(!run){clearTravel();put('coords',prettyCoords(Luna.geo(tour.u)));}
 $('tourPause').innerHTML=icon(run?'pause':'play')+'<span>'+(run?'暂停巡游':'继续巡游')+'</span>';
 audio.update();
}
async function enterTour(resume=true){
 if(!ready||loadingTour||tour||dead)return;
 loadingTour=true;opened()?.close();stop();sync();if(pure)hideUI(false);
 try{
   if(!globe){
     $('orbit').inert=true;toggle('loading',true);$('loading').querySelector('span').textContent='正在载入全月地形…';
     await loadGlobe();
   }
   tour=resume&&rememberTour||Luna.create();rememberTour=null;clearTravel();
   $('orbit').classList.add('cruising');toggle('tourRoot',true);toggle('tourDeck',true);toggle('sticks',false);
   put('mission','环月巡游');put('number','∞');
   $('destination').title='打开全月地图（G）';title('tourEnter','返回着陆');$('tourEnter').title='返回着陆（T）';$('tourEnter').querySelector('span').textContent='返回着陆';
   if(tour.suspended){tour.suspended=false;enterRover(false,true);if(tour.height===0)setPhase('landed')}
   playTour(true);fit();refreshTour();dirty=true;quality.resetSamples();
 }catch(e){console.error(e);msg('全月地图载入失败，请重新打开离线版。');if(tour)leaveTour()}
 finally{$('orbit').inert=false;toggle('loading',false);loadingTour=false}
}
function leaveTour(){
 if(rover){tour.suspended=true;releaseSurface()}
 if(tour){tour.autoV=0;tour.goHeight=null;tour.nextLanding=null;tour.landDest=null;tour.afterClimb=null}
 if(!tour)return;
 if(pure)hideUI(false);opened()?.close();playTour(false);rememberTour=tour;tour=null;
 $('orbit').classList.remove('cruising','nearMoon');toggle('tourRoot',false);toggle('tourDeck',false);
 $('destination').title='选择任务';title('tourEnter','环月巡游');$('tourEnter').title='环月巡游（T）';$('tourEnter').querySelector('span').textContent='环月巡游';
 put('number',w.m.code);sync();fit();invalidate();render(performance.now());
}
function tourView(k){
 tour.mode=k;tour.look=tour.pitch=0;tour.zoom=1;dirty=true;toggle('tourHome',false);
 for(const b of document.querySelectorAll('[data-view]'))pressed(b,+b.dataset.view===k);
}
function adjustSpeed(v){if(!tour)return;cancelPassage();tour.targetV=clamp(v,0,250);tour.goal=null;tour.arrived='';if(!tour.running)playTour(true);dirty=true}
function changeHeight(h){
 cancelPassage();tour.landDest=null;tour.autoV=0;tour.afterClimb=null;tour.nextLanding=null;tour.descending=false;
 if(rover||tour.height<2.5){climbBack();tour.goHeight=h;return}
 const wasGlobal=tour.targetH>=2000;
 if(!wasGlobal&&h>=2000)tour.localView=tour.mode;
 tour.destinationH=null;tour.targetH=h;if(!tour.running)playTour(true);
 tourView(h>=2000?1:wasGlobal?(tour.localView??0):tour.mode);
}
function prettyCoords({lat,lon}){return fmt(lat,2)+'°'+(lat>=0?'N':'S')+'  '+fmt(lon,2)+'°'+(lon>=0?'E':'W')}
function navMap(full=false){
 const a=panelCanvas($(full?'globalMap':'flightMap'));if(!a)return;
 const {c,width:W,height:H}=a,m=full?1:.7;
 c.drawImage(globe.atlas,0,0,W,H);c.fillStyle='#04112244';c.fillRect(0,0,W,H);
 const xy=v=>{const {lat,lon}=Luna.geo(v);return [W*(.5+lon/360),H*(.5-lat/180)]};
 const route=(vectors,col,thickness)=>{
   c.beginPath();let last,prevY;
   for(const v of vectors){
     const [x,y]=xy(v);
     if(last===undefined)c.moveTo(x,y);
     else if(Math.abs(x-last)>W*.5){
       // Split a date-line crossing at the two map edges, not across the map.
       const shift=x<last?W:-W;
       c.lineTo(x+shift,y);c.moveTo(last-shift,prevY);c.lineTo(x,y);
     }else c.lineTo(x,y);
     last=x;prevY=y;
   }
   c.strokeStyle=col;c.lineWidth=thickness;c.stroke();
 };
 for(let i=1;i<12;i++)stroke(c,[[i*W/12,0],[i*W/12,H]],'#c8dceb29');
 for(let i=1;i<6;i++)stroke(c,[[0,i*H/6],[W,i*H/6]],'#c8dceb29');
 route([...tour.route,tour.u],'#80dfff',m*1.9);
 if(full||activeTrip){
   const plan=full&&atlasTab==='paths'?passages[tripPreview]:activeTrip?.p;
   if(plan){
     route(Array.from({length:91},(_,i)=>plan.sample(i/90)),'#90f2d6',m*2.5);
     const [x,y]=xy(plan.start);circ(c,x,y,4*m,'#86fbe0',true);
   }
   for(const band of globe.bands){
     const [x,y]=xy(band.u);
     const color='rgb('+band.low.map(k=>Math.round(k*255)).join(',')+')';
     for(const shift of [-W,0,W]){
       circ(c,x+shift,y,10*m,color,false,1.35);circ(c,x+shift,y,6*m,color,false,1);
     }
   }
 }
 for(const [i,spot] of Luna.sights.entries()){
   const [x,y]=xy(spot.u);circ(c,x,y,m*4,'#071421',true);
   circ(c,x,y,m*2.65,album.has(i)?'#7ff8d0':'#e8f1ff',true);
 }
 const target=full?(atlasTab==='paths'?null:selectedPlace):tour.goal;
 if(target){
   const [x,y]=xy(target.u),f=Luna.toward(tour,target.u),d=Luna.angle(tour.u,target.u);
   if(d>1e-6){const points=[];for(let i=0;i<=84;i++)points.push(Luna.turn(tour.u,f,d*i/84));c.setLineDash([5,4]);route(points,'#ffb16e',m*1.9);c.setLineDash([])}
   circ(c,x,y,7*m,'#ff9b59',false,2);circ(c,x,y,3*m,'#ffae68',true);
 }
 const [x,y]=xy(tour.u);
 for(const off of [-W,0,W]){c.save();c.translate(x+off,y);c.rotate(Luna.bearing(tour.u,tour.f)*Luna.D);c.scale(m,m);c.beginPath();c.moveTo(0,-11);c.lineTo(6.5,7);c.lineTo(0,4);c.lineTo(-6.5,7);c.closePath();c.strokeStyle='#06101e';c.lineWidth=3;c.stroke();c.fillStyle='#aaf4ff';c.fill();c.restore()}
}
function pickPoint(dest){
 const i=Luna.sights.indexOf(dest);
 const zone=Sectors.at(dest);
 put('fieldNote',zone.type+' · '+zone.radius+' m　'+(i<0?'自选坐标':fieldNotes[i]));
 selectedPlace=dest;navMap(true);put('spotName',dest.name);put('spotPos',prettyCoords(dest)+'  ·  '+fmt(Luna.angle(tour.u,dest.u)*Luna.R,0)+' km');
 for(const b of $('places').children)pressed(b,Luna.sights[+b.dataset.spot]===dest);
}
function tourDialog(id,page='map'){
 if(rover)parkRover();
 clearTravel();$(id).showModal();audio.update();
 if(id==='moonMap'){
   selectedPlace=tour.goal||Luna.sights.reduce((a,b)=>dot(a.u,tour.u)>dot(b.u,tour.u)?a:b);
   toggle('takeHelm',!!activeTrip);atlasPage(page);
 }
}
function beginTrip(warp){
 if(!selectedPlace||!tour)return;
 cancelPassage();noticeUntil=0;
 const dest=selectedPlace;
 tour.autoV=0;tour.landDest=null;tour.afterClimb=null;tour.nextLanding=null;tour.descending=false;
 if(rover&&warp)releaseSurface();
 if(!warp&&(rover||tour.height<2.5)){$('moonMap').close();tour.afterClimb=dest;climbBack();return}
 if(warp){Luna.place(tour,dest.lat,dest.lon,dest.az);tour.height=tour.targetH=dest.height||45;tour.speed=tour.targetV=0;tour.arrived=dest.name;tour.arrivalTime=tour.elapsed}
 else Luna.to(tour,dest);
 $('moonMap').close();tourView(0);playTour(true);refreshTour();
}
function refreshTour(){
 const t=tour;if(!t)return;
 const geo=Luna.geo(t.u),heading=Math.round(Luna.bearing(t.u,t.f))%360,closest=Luna.sights.reduce((a,b)=>dot(a.u,t.u)>dot(b.u,t.u)?a:b);
 put('heading',['北','东北','东','东南','南','西南','西','西北'][Math.round(heading/45)%8]+'  '+String(heading).padStart(3,'0')+'°');
 $('tape').style.backgroundPositionX=(-heading*2)+'px';put('coords',prettyCoords(geo));
 put('heightLabel',t.height>=24?'基准高度':'离地高度');
 put('altTour',t.height<1?fmt(t.height*1000)+' m':fmt(t.height,t.height<100?1:0)+' km');
 put('speedTour',rover?fmt(t.speed*1000)+' m/s':fmt(t.speed,t.height<10?2:t.speed<20?1:0)+' km/s');
 const parked=rover?.mode==='landed',steering=!!(t.autoV||t.landDest);
 const label=parked?'下车驾驶':t.landDest?'取消进近':steering?'停止升降':'辅助下降';
 put('deployLabel',label);title('deploy',label);
 toggle('resumeOrbit',!!rover||t.autoV<0||t.height<2.5);
 toggle('nearMotion',!!rover&&!parked);
 $('orbit').classList.toggle('nearMoon',!!rover);
 if($('tourExit').dataset.local!==String(!!rover)){
   $('tourExit').dataset.local=String(!!rover);
   $('tourExit').querySelector('span').textContent=rover?'返航':'返回';
   title('tourExit',rover?'升空返航':'退出巡游');
 }
 put('mission',parked?'已着陆':rover?'近地飞行':'环月巡游');
 put('sector',Math.abs(geo.lon)<=90?'月球正面':'月球背面');
 const d=Luna.angle(t.u,closest.u)*Luna.R;
 atlasHUD(t);
 const info=parked?rover.zone.name+' · 已着陆':t.landDest?'进近 '+t.landDest.name+' · '+fmt(Luna.angle(t.u,t.landDest.u)*Luna.R,1)+' km':activeTrip?activeTrip.p.name+' · '+Math.ceil(activeTrip.p.seconds-activeTrip.time)+' s':t.goal?'飞往 '+t.goal.name+' · '+fmt(Luna.angle(t.u,t.goal.u)*Luna.R,0)+' km':t.arrived?'已抵达 '+t.arrived:d<160?closest.name+' · '+fmt(d,0)+' km':'自由巡游';
 put('routeLabel',info);put('mileage',fmt(t.dist,0)+' km');
 const hint=rover?.until>performance.now()?rover.notice:!t.running?'巡游暂停':rover||t.autoV||t.landDest?'':t.arrived&&t.elapsed-t.arrivalTime<3?(innerWidth<500?'按 ＋ 继续':'已抵达 · 加速继续飞行'):t.elapsed<6&&!t.goal&&!t.arrived?(innerWidth>760?'A / D 转向　W / S 变速　Q / E 升降':innerWidth<380?'拖动环顾':'左右转向 · 上下升降'):'';
 put('tourNote',hint);toggle('tourNote',!!hint);
 for(const b of document.querySelectorAll('[data-h]'))pressed(b,Math.abs(+b.dataset.h-t.targetH)<.2);
 const ceiling=Math.max(.001,Luna.speedLimit(t.height));
 put('speedLabel',rover?'水平速度':ceiling<249?'低空限速':'巡游速度');
 const v=Math.sqrt(Math.min(1,t.targetV/ceiling))*1000;range($('tourThrottle'),v,1000);$('tourThrottle').setAttribute('aria-valuetext',fmt(Math.min(t.targetV,ceiling),2)+' km/s');
 navMap();
}
function tourFrame(dt,now){
 if(opened())return;
 const t=tour;
 if(t.running){
   const inFlight=t.speed>0||!!t.goal;
   const wasMoving=!!t.autoV||!!t.verticalHeld;
   const moving=inFlight||Math.abs(t.targetH-t.height)>.01||Math.abs(t.turn)+Math.abs(t.bank)>.001;
   if(travelKeys.size)cancelPassage();
   if(activeTrip){passageStep(t,dt);dirty=true}else continuousStep(dt,tourInput);
   if(t.afterClimb&&!rover&&t.height>=2.5){Luna.to(t,t.afterClimb);t.afterClimb=null;t.autoV=0}
   if(rover&&updateSurfaceFX(rover,dt))dirty=true;
   if(rover?.cameraMix){rover.cameraMix=Math.max(0,rover.cameraMix-dt*1.1);dirty=true}
   if(t.elapsed>=noticeUntil&&!$('discovery').hidden){toggle('discovery',false);atlasHUD(t)}
   if(moving||t.speed||travelKeys.size||tideEnabled&&!reduced&&now-lastDraw>=(quality.level?40:100))dirty=true;
   if((inFlight&&!t.speed&&!t.goal)||(wasMoving&&!t.autoV&&!t.verticalHeld))tourStatus=0;
 }
 // A parked ship needs no repeated 3D passes, even while a text hint expires.
 if(!pure&&(!tourStatus||!t.running||now-tourStatus>85)&&(dirty||!tourStatus||t.running&&!$('tourNote').hidden)){
   refreshTour();tourStatus=now;
 }
 if(!dirty)return;
 if(rover)rover.view.draw(rover);else globe.draw(composeSky(t));
 survey(t);lastDraw=now;
 if(audio.enabled)audio.update();dirty=false;
}
function returnFromFlight(){
 if(rover||tour.autoV<0||tour.height<2.5)climbBack();
 else leaveTour();
}
function tourKey(e){
 if(!tour||opened())return;
 const k=e.code,v=pilotKeys[k];
 if(v){e.preventDefault();if(!e.repeat){travelKeys.set(k,v);held();if(!tour.running)playTour(true)}return}
 const simple={KeyB:descendAction,KeyN:()=>tourDialog('moonMap','paths'),KeyV:toggleTide,KeyJ:photo,Space:()=>playTour(!tour.running),KeyP:()=>hideUI(!pure),KeyT:returnFromFlight,KeyG:()=>tourDialog('moonMap'),Digit1:()=>tourView(0),Digit2:()=>tourView(1),Digit3:()=>tourView(2),KeyC:()=>tourView((tour.mode+1)%3),KeyR:()=>tourView(tour.mode),Slash:()=>tourDialog('howTour'),Escape:()=>{if(pure)hideUI(false);else playTour(!tour.running)}};
 if(simple[k]){e.preventDefault();if(!e.repeat)simple[k]()}
}
function bindTour(){
 bindAtlas();
 $('tide').onclick=toggleTide;$('takePhoto').onclick=photo;
 $('tourEnter').onclick=()=>tour?leaveTour():enterTour();$('goTour').onclick=enterTour;$('tourExit').onclick=returnFromFlight;
 $('destination').onclick=()=>tour?tourDialog('moonMap'):missionMenu();$('instructions').onclick=()=>tour?tourDialog('howTour'):modal('guide');
 $('openMap').onclick=$('miniMap').onclick=()=>tourDialog('moonMap');$('tourHelp').onclick=()=>tourDialog('howTour');$('tourContinue').onclick=()=>playTour(true);
 $('tourPause').onclick=()=>playTour(!tour.running);$('tourHome').onclick=()=>tourView(tour.mode);$('tourClean').onclick=()=>hideUI(true);
 $('sunSwitch').onclick=()=>{tour.light=(tour.light+1)%3;tour.sun=Luna.sun(tour.light,tour.u);if(rover)rover.sun=rover.frame.local(tour.sun);$('sunSwitch').querySelector('span').textContent=['晨光','日照','暮光'][tour.light];dirty=true};
 $('tourThrottle').oninput=e=>adjustSpeed(Luna.speedLimit(tour.height)*(Number(e.target.value)/1000)**2);
 $('faster').onclick=()=>adjustSpeed(Math.min(Luna.speedLimit(tour.height),Math.max(Math.min(1,Luna.speedLimit(tour.height)*.22),tour.targetV*1.45+Math.min(.35,Luna.speedLimit(tour.height)*.1))));$('slower').onclick=()=>adjustSpeed(Math.min(tour.targetV,Luna.speedLimit(tour.height))/1.45-Math.min(.35,Luna.speedLimit(tour.height)*.1));
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>tourView(+b.dataset.view);
 for(const b of document.querySelectorAll('[data-h]'))b.onclick=()=>changeHeight(+b.dataset.h);
 for(const b of document.querySelectorAll('[data-tour-key]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);travelKeys.set(e.pointerId,b.dataset.tourKey);held();if(!tour.running)playTour(true)};
   for(const n of ['pointercancel','pointerup','lostpointercapture'])b.addEventListener(n,e=>{if(travelKeys.delete(e.pointerId))held()});
   b.oncontextmenu=e=>e.preventDefault();
 }
 Luna.sights.forEach((spot,i)=>{const b=document.createElement('button');b.textContent=spot.name;b.dataset.spot=i;b.onclick=()=>pickPoint(spot);$('places').appendChild(b)});
 $('globalMap').onclick=e=>{
   if(atlasTab!=='map')return;
   const box=e.target.getBoundingClientRect(),lat=90-180*clamp((e.clientY-box.top)/box.height,0,1),lon=360*clamp((e.clientX-box.left)/box.width,0,1)-180;
   const nearest=Luna.sights.reduce((a,b)=>Math.hypot(a.lat-lat,a.lon-lon)<Math.hypot(b.lat-lat,b.lon-lon)?a:b);
   const hit=Math.hypot(nearest.lat-lat,nearest.lon-lon)*box.width/360<5;
   pickPoint(hit?nearest:{name:'自选航点',lat,lon,u:Luna.normal(lat,lon)});
 };
 $('warp').onclick=()=>beginTrip(true);$('setCourse').onclick=()=>beginTrip(false);
 for(const id of ['moonMap','howTour','displayPanel']){
   $(id).addEventListener('close',()=>{lastRaf=performance.now();dirty=true;clearTravel();audio.update()});
 }
 new ResizeObserver(()=>{if(tour&&$('moonMap').open)navMap(true)}).observe($('globalMap'));
}
