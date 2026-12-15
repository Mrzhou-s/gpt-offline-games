// Two flowing sheets per region. Positions use lunar coordinates in kilometres.
// Only the folds and emission vary with time. Flight changes the view matrix.
const curtainVS=`#version 300 es
precision highp float;
uniform mat4 proj;
uniform mat3 basis,frame;
uniform sampler2D field;
uniform float clock,span,relief,seed,altitude;
out vec3 ribbon;
out float distanceKM;
out float facing;
void main(){
 float k=float(gl_InstanceID);
 float t=float(gl_VertexID/2)/384.*2.-1.;
 float v=float(gl_VertexID%2);
 float a=t*7.+seed+k*.64;
 float fold=sin(a+.4*sin(2.3*a)+clock*.042);
 float bow=sin(2.6*a-clock*.07)+.5*sin(4.7*a+clock*.097);
 float drift=76.*fold+19.*bow+92.*k;
 float slope=76.*cos(a+.4*sin(2.3*a)+clock*.042)*(1.+.92*cos(2.3*a))
            +19.*(2.6*cos(2.6*a-clock*.07)+2.35*cos(4.7*a+clock*.097));
 vec3 n=normalize(frame[0]*1737.4+frame[1]*(t*span)+frame[2]*drift);
 float base=77.+26.*sin(a*1.65+clock*.073)+13.*bow+24.*fold+16.*k;
 float h=max(32.,base)+v*(154.+38.*fold);
 vec3 u=basis[1];
 vec2 uv=vec2(.5+atan(u.x,u.z)*.159154943,.5-asin(clamp(u.y,-1.,1.))*.318309886);
 float surface=textureLod(field,uv,0.).a*23.-11.;
 vec3 point=n*(1737.4+h)-u*(1737.4+surface*relief);
 vec4 clip=proj*vec4(transpose(basis)*point,1.);
 gl_Position=clip;
 vec3 toPoint=point-u*altitude;
 vec3 tangent=frame[1]*(span/7.)+frame[2]*slope;
 distanceKM=length(toPoint);
 facing=dot(normalize(cross(n,tangent)),normalize(toPoint));
 ribbon=vec3(t,v,k);
}`;
const curtainFS=`#version 300 es
precision highp float;
in vec3 ribbon;
in float distanceKM;
in float facing;
uniform float clock,seed;
uniform vec3 lowTint,highTint;
out vec4 frag;
void main(){
 float x=ribbon.x,y=ribbon.y,k=ribbon.z;
 float a=7.*x+seed+1.7*k;
 float f=a+.39*sin(1.5*a-clock*.065)+.1*sin(3.7*a+.131*clock);
 float flow=clock*.36;
 float phase=f*45.+y*2.;
 float filaments=.74+(.16*sin(phase-flow)+.09*sin(phase*2.4+flow))*(1.-smoothstep(.4,2.3,fwidth(phase)));
 float folds=.58+.26*sin(f*1.56+flow*.43)+.16*cos(4.2*f-flow*.8);
 float energy=(.22+folds*.85)*filaments*(1.-.45*k);
 energy*=smoothstep(.0,.26,abs(facing));
 float band=smoothstep(0.,.071,y)*exp(-y*4.3)+.31*exp(-abs(y-.064)*47.)+.13*exp(-y*2.7);
 float edge=smoothstep(0.,.045,y)*(1.-smoothstep(.43,1.,abs(x)))*(1.-smoothstep(.53,1.,y));
 float fade=smoothstep(8.,81.,distanceKM)*(1.-smoothstep(730.,1700.,distanceKM));
 vec3 tip=mix(lowTint,highTint,.48+.49*sin(a*.78+.7*k+flow*.17));
 vec3 tint=mix(tip,vec3(.21,.17,.77),smoothstep(.06,.48,y));
 frag=vec4(tint*band*energy*edge*fade,.0);
}`;
// Centre latitude, longitude, bearing of the long axis, half span, palette.
function tideSites(){
 return [
  [-19.4,-89,4,665,[.085,.88,.88],[.73,.31,.84]],
  [-74,12,92,588,[.21,.94,.78],[.14,.48,1]],
  [4,-161,29,540,[.98,.39,.24],[.64,.19,.81]]
 ].map(([lat,lon,az,span,low,high],i)=>{
   const a=Luna.create();Luna.place(a,lat,lon,az);
   return {u:a.u,frame:[...a.u,...a.f,...Luna.cross(a.f,a.u)],span,low,high,seed:1.5+i*2.7};
 });
}
function drawTide(view,up,basis,proj,relief,t){
 const g=view.engine.g,prog=view.engine.programs.curtain,u=prog.u;
 g.useProgram(prog.p);
 g.uniformMatrix4fv(u.proj,false,proj);g.uniformMatrix3fv(u.basis,false,basis);
 g.uniform1i(u.field,4);g.uniform1f(u.relief,relief);g.uniform1f(u.altitude,t.height);g.uniform1f(u.clock,reduced?0:t.elapsed);
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_COLOR);
 for(const band of view.bands){
   if(dot(up,band.u)<.27)continue;
   g.uniformMatrix3fv(u.frame,false,band.frame);g.uniform1f(u.span,band.span);g.uniform1f(u.seed,band.seed);
   g.uniform3fv(u.lowTint,band.low);g.uniform3fv(u.highTint,band.high);
   g.drawArraysInstanced(g.TRIANGLE_STRIP,0,770,quality.level===0?1:2);
 }
 g.disable(g.BLEND);
}
let tideEnabled=false;
function toggleTide(){
 if(!tour)return;
 tideEnabled=!tideEnabled;
 pressed($('tide'),tideEnabled);$('orbit').classList.toggle('starlit',tideEnabled);
 audio.tone(tideEnabled?554:440,.36);if(tideEnabled)audio.tone(832,.62,.14);
 dirty=true;
}
function composeSky(t){
 if(!tideEnabled||front)return t;
 return {...t,tide:true};
}
function photo(){
 if(!tour||dead)return;
 // Redraw before capture: the WebGL canvas is intentionally not preserved between frames.
 const t=composeSky(tour);
 if(rover)rover.view.draw(rover);else globe.draw(t);
 const {lat,lon}=Luna.geo(t.u),stamp=Date.now();
 $('space').toBlob(blob=>{
   if(!blob)return;
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='Moonfall-'+lat.toFixed(2)+'_'+lon.toFixed(2)+'_'+stamp+'.png';
   document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 },'image/png');
 audio.tone(970,.13);dirty=true;
}
