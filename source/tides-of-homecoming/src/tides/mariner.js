// Real-time perspective camera shared by the sea, distant islands, and HUD.
// The reflected scene is rendered with an inverted vertical coordinate.
const seaUniforms=`
uniform vec3 eye;
uniform vec3 ahead;
uniform vec3 rightDir;
uniform vec3 upDir;
uniform vec2 lens;
uniform float time;
uniform float night;
uniform vec3 sun;
uniform vec3 ship;
uniform float speed;
uniform float reach;
uniform float fogbank;
uniform float current;
uniform float seaSilk;
uniform vec3 artMode; // luminous inks, high sun, aurora
uniform vec3 monsoon; // rain, swell, leeward angle
uniform vec3 sailTrim; // cross wind, following wind, rig quality
vec3 projectLocal(vec3 p){
  vec3 v=p-eye;
  return vec3(dot(v,rightDir)*lens.x, dot(v,upDir)*lens.y, dot(v,ahead));
}
vec4 projectClip(vec3 p){
  vec3 v=projectLocal(p);
  return vec4(v.xy,1.00037*v.z-.26008,v.z);
}
vec3 haze(){
  vec3 edge=mix(vec3(1.,.654,.55),vec3(.31,.46,.83),night);
  edge=mix(edge,vec3(.65,.84,.93),artMode.y*.86);
  edge=mix(edge,mix(vec3(.91,.72,.62),vec3(.165,.48,.59),night),artMode.x*.59);
  return mix(edge,mix(vec3(.535,.658,.746),vec3(.16,.262,.443),night),max(fogbank,monsoon.x*.67+monsoon.y*.42));
}
vec3 shadowSpace(vec3 p) {
  if(reach>300.)p.xz-=ship.xy;
  return vec3(p.x*.00787,(p.y*.86-p.z*.51)*.01248,-(p.y*.51+p.z*.86)*.00621);
}
`;
const bayVertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 paint;
layout(location=3) in float surfaceId;
uniform vec3 center;
uniform float angle;
uniform float roll;
uniform float pitch;
uniform float scale;
uniform int model;
uniform int passId;
${seaUniforms}
out vec3 world;
out vec3 normalDir;
out vec3 pigment;
flat out float material;
vec2 turn(vec2 p,float angle){
  float s=sin(angle), c=cos(angle);
  return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
vec3 move(vec3 v){
  v.xy=turn(v.xy,roll);
  v.yz=turn(v.yz,pitch);
  v.zx=turn(v.zx,angle);
  return v;
}
void main(){
  vec3 v=pos;
  if(model==1&&surfaceId==2.){
    float u=clamp((v.y-1.22)/3.55,0.,1.);
    float luff=clamp(-sailTrim.y+.2,0.,1.);
    if(v.y<4.78) {
      float belly=sin(u*3.14159)*(.66-v.x*v.x*.21);
      v.z+=sailTrim.y*belly*.37+sailTrim.x*v.x*.17*sin(u*3.14159);
      v.x+=sailTrim.x*.15*belly;
    }else{
      v.z+=sailTrim.y*abs(v.x)*.77;
      v.x*=1.+.52*sailTrim.x;
    }
    v.z+=sin(v.x*3.+time*(4.75+4.*luff)+v.y*1.4)*(.079+.12*luff+.048*monsoon.y)*abs(v.x);
  }
  if(model==4)v.y+=.066*sin(time*3.3+scale*(v.x*1.37+v.z*1.5))/max(scale,1.);
  if(model==6)v.y+=.3*sin(time*2.1+v.z*.72);
  if(model==8) {
    // Travelling body wave: head stays rigid; taper increases the lag.
    float s=clamp((8.-v.z)/21.,0.,1.);
    float a=1.62*time+v.z*.363;
    float b=1.94*time+v.z*.292+.86;
    float amp=.2+1.96*s;
    float wobble=sin(a)*amp;
    float lift=cos(b)*(.29+2.5*s)+.27*cos(v.z*.35);
    float slopeX=cos(a)*amp*.363-sin(a)*.093;
    float slopeY=-sin(b)*(.29+2.5*s)*.292-.119*cos(b)-.095*sin(v.z*.35);
    if(v.z>7.7){
      float q=v.z-7.7;
      wobble=sin(time*1.62+2.795)*.228;
      lift=cos(time*1.94+3.108)*.325-.244-.092*q;
      slopeY=-.092;slopeX=0.;
    }
    v.z-=v.x*slopeX+v.y*slopeY;
    v.x+=wobble;v.y+=lift;
    v.y+=max(0.,abs(v.x)-1.71)*.19*sin(3.62*time+.39*v.z);
  }
  if(model==7) {
    v.x+=sin(v.z*3.1-time*5.5)*.079*v.z;
    v.y+=sin(v.z*1.95-time*3.2)*.067*v.z;
  }
  if(model==5)v.x+=sin(v.z*4.1+time*7.)*.124*max(0.,.51-v.z);
  if(model==2){
    float tail=clamp((1.-v.z)/18.,0.,1.);
    v.y+=sin(time*1.9+.16*v.z)*3.*tail*tail;
    v.y+=max(0.,abs(v.x)-4.1)*.32*sin(time*1.39+.6);
  }
  world=move(v)*scale+center;
  normalDir=move(normal);
  pigment=paint;
  material=surfaceId;
  if(passId==2){
    gl_Position=vec4(shadowSpace(world),1.);
  }else{
    vec3 point=world;
    if(passId==1)point.y=-point.y;
    gl_Position=projectClip(point);
  }
}`;
const bayFragment=`#version 300 es
precision highp float;
precision highp int;
${seaUniforms}
uniform int passId;
uniform int model;
uniform sampler2D shadowDepth;
in vec3 world;
in vec3 normalDir;
in vec3 pigment;
flat in float material;
out vec4 color;
float sunlight(vec3 p) {
  vec3 q=shadowSpace(p)*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
  float visibility=.0;
  vec2 shift=vec2(.00034,.00034);
  for(int i=0;i<4;i++){
    vec2 uv=q.xy+shift;
    visibility+=step(q.z-.00068,texture(shadowDepth,uv).r);
    shift=vec2(-shift.y,shift.x);
  }
  return .25*visibility;
}
void main(){
  if(passId==2){color=vec4(1.);return;}
  // The arched bridge can pass between the chase camera and the mast.
  // Cut away only geometry in the foreground, never the boat itself.
  if(model==0 && passId==0){
    vec3 target=vec3(ship.x,1.8,ship.y)-eye;
    float span=dot(target,ahead);
    float along=dot(world-eye,ahead);
    if(along<span-1.25 && along>0.){
      vec3 offset=world-eye-target*(along/span);
      float radius=length(offset)/max(.3,along);
      float edge=.28+.13*fract(dot(floor(gl_FragCoord.xy),vec2(.754877,.56984)));
      if(radius<edge)discard;
    }
  }
  if(world.y<-.015)discard;
  vec3 edge=eye-world;
  float dist=length(edge);
  vec3 view=edge/max(.01,dist);
  vec3 n=normalize(normalDir);
  if(dot(n,view)<0.)n=-n;
  float lambert=dot(n,vec3(-.08,.51,.856));
  float rim=1.-abs(dot(view,n));
  float shadow=lambert < 0. ? 0. : sunlight(world);
  float ambient=.53+.26*n.y+.126*dot(n,vec3(.85,.1,-.51));
  vec3 fill=mix(vec3(1.19,1.09,1.31),vec3(.42,.63,1.19),night);
  vec3 warm=mix(vec3(1.39,1.05,.55),vec3(.86,.87,1.35),night);
  vec3 base=pigment*fill*ambient+vec3(.025,.037,.093);
  vec3 direct=warm*pigment*max(0.,lambert)*(.11+.76*shadow);
  vec3 col=base+direct;
  col+=pow(max(0.,rim),3.)*.231*warm*(.45+shadow);
  float bounce=.35+.65*max(-n.y,0.);
  float caustic=.51+.26*sin(world.x*2.17+world.y*2.83+time*1.48)
    +.22*sin(world.z*3.64+world.y*2.09+time*2.12);
  col+=vec3(.035,.224,.251)*bounce*caustic*exp(-world.y*.245);
  float glaze=pow(max(0.,dot(-view,sun)),5.);
  col+=vec3(.115,.051,.01)*glaze*(1.-night)*smoothstep(1.,12.,world.y);
  // Firelit piers and soft reflected light from the bridge lanterns.
  float trim=reach>300.?0.:1.-smoothstep(.0,3.6,abs(world.z-11.));
  float arch=3.1+9.7*sqrt(max(0.,1.-world.x*world.x/400.));
  float flame=trim*exp(-.39*abs(world.y-arch))*(1.-smoothstep(18.,21.,abs(world.x)));
  col+=vec3(.55,.113,.052)*flame*(.18+.82*night);
  if(model==1)col+=pigment*vec3(.21,.143,.077);
  if(model==1&&material==2.)col+=vec3(.09,.05,.0)*sailTrim.z;
  if(world.y<1.23)col=mix(col*.7+vec3(.0,.085,.135),col,smoothstep(0.,1.23,world.y));
  if(material==1.)col=pigment*(1.06+.17*night)+vec3(.06);
  if(material==2.)col=mix(col,pigment*vec3(1.28,1.09,.89),.32);
  if(material==7.){
    // Broken, inclined strata giving the cliffs a dry-brush grain.
    vec2 p=world.xz;
    float ridge=world.y+.47*sin(.68*p.x+.32*p.y)+.24*cos(.4*p.x-.78*p.y);
    float wash=sin(ridge*3.3)+.44*sin(ridge*1.67)+.14*sin(ridge*24.+p.x*1.37);
    float paper=fract(sin(dot(floor(world*5.2),vec3(12.1,73.2,31.95)))*313.817);
    float edge=.66+.34*smoothstep(-.2,.79,world.y);
    col*=edge*(1.+.056*wash+(.057*paper-.032)*(1.-smoothstep(12.,82.,dist)));
    col+=vec3(.068,.067,.047)*(smoothstep(.95,1.28,wash)+.53*smoothstep(.6,.94,n.y))*(1.-night);
    col+=vec3(.03,.087,.083)*smoothstep(.26,.96,n.y);
    col+=vec3(.027,.12,.126)*exp(-.39*world.y);
  }
  if(material==3.) {
    float flares=sin(time*6.3+world.y*3.1+world.z);
    col=pigment*(.85+.192*flares);
  }
  if(model==2){
    float flecks=sin(world.x*1.71+world.z*.32+world.y*1.39);
    if(material==0.)col+=vec3(.037,.105,.283)*(.68+.32*flecks);
    col+=vec3(.11,.35,.58)*pow(rim,3.);
    if(material==1.)col+=vec3(.15,.21,.32);
  }
  if(model==8) {
    float band=.57+.43*sin(.8*world.x+world.y*.41+time*2.74);
    col+=vec3(.053,.49,.41)*pow(rim,2.5)*(.5+band*.51);
    col+=pigment*vec3(.32,.295,.22);
    if(material==1.)col+=vec3(.13,.51,.38);
    if(material==2.)col+=vec3(.114,.181,.162)*band;
  }
  if(model==2||model==8){
    // Wet hide catches a broken rim of reflected sky at the waterline.
    float touch=1.-smoothstep(.02,1.51,world.y);
    float rip=sin(4.65*world.x+3.1*world.z-6.3*time+sin(world.y*3.2+world.z*5.1));
    col=mix(col,vec3(.27,.78,.96),touch*(.35+.21*rip));
    col+=vec3(.31,.77,.81)*touch*smoothstep(.34,.89,rip);
  }
  if(model==4)col=mix(pigment*1.26,vec3(.15,.662,.67),.13+.15*sin(time*4.+world.x));
  if(model==6)col=mix(pigment,vec3(.08,.44,.6),.45+.26*sin(time*2.+world.z));
  col*=vec3(1.)-vec3(.26,.12,.056)*monsoon.x-vec3(.09,.07,.05)*monsoon.y;
  float fog=1.-exp(-(.00352+.012*fogbank)*max(0.,dist-14.));
  vec3 atmosphere=mix(vec3(.316,.41,.69),vec3(.089,.18,.46),night);
  atmosphere=mix(atmosphere,haze(),.68*pow(max(0.,dot(-view,sun)),3.));
  col=mix(col,atmosphere,fog);
  col=mix(col,haze(),.81*smoothstep(82.,275.,dist));
  if(material==4.){
    vec3 shade=mix(vec3(.347,.294,.482),vec3(.096,.16,.419),night);
    float strata=sin(world.y*.51+sin(world.x*.046+world.z*.026)*2.2);
    float cap=smoothstep(.17,.57,n.y)*smoothstep(37.,93.,world.y);
    vec3 rock=mix(shade,haze(),.18+.15*n.x+.038*strata);
    rock+=vec3(.28,.212,.17)*cap*(1.-.66*night);
    float band=sin(world.y*.32+.48*sin(world.x*.071+world.z*.057))*.075;
    float grad=exp(-max(world.y,0.)*.029);
    float veil=clamp(.2+.37*smoothstep(120.,500.,dist)+grad*(.49+band)+.35*fogbank,0.,1.);
    col=mix(rock,haze(),veil);
  }
  if(artMode.x>.5&&material!=1.&&model!=3&&model!=8){
    float l=dot(col,vec3(.25,.57,.18));
    vec3 ink=mix(vec3(.018,.066,.156),vec3(.12,.46,.475),smoothstep(.08,.57,l));
    ink=mix(ink,vec3(1.,.864,.65),smoothstep(.49,.98,l));
    float contour=smoothstep(.84,.98,rim)*(1.-smoothstep(21.,132.,dist));
    col=mix(col,ink,model==1?.16:.445);
    col*=1.-contour*.15;
    col+=vec3(.042,.146,.107)*night*pow(max(0.,rim),4.);
  }
  if(passId==1)col*=mix(vec3(.97,.87,1.),vec3(.6,.73,.97),night);
  if(model==3){
    // Ordered coverage gives the wake a luminous dotted edge, retaining depth
    // occlusion from the player's boat and islands without a sorting pass.
    float screen=fract(dot(floor(gl_FragCoord.xy),vec2(.75487767,.56984029)));
    if(screen>.46+.22*rim)discard;
    col=mix(vec3(.035,.81,.99),vec3(.81,1.,1.),.16+rim*.65+.14*sin(world.y*12.-time*5.));
  }
  color=vec4(col,1.);
}`;
const horizonVertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  uv=p;
  gl_Position=vec4(2.*p-1.,.999,1.);
}`;
const horizonFragment=`#version 300 es
precision highp float;
precision highp int;
${seaUniforms}
uniform sampler2D sunsetSky;
uniform sampler2D midnightSky;
uniform sampler2D reflection;
uniform sampler2D waves;
uniform sampler2D shallows;
uniform sampler2D sounding;
uniform vec3 pod;
uniform vec3 fluke;
uniform vec3 riseRing;
uniform vec3 landRing;
uniform vec3 breach;
uniform int passId;
in vec2 uv;
out vec4 color;
const float PI=3.141592654;

vec3 air(vec3 v) {
  float phi=atan(v.x,v.z);
  float theta=asin(clamp(v.y,-1.,1.));
  // Exactly one mirrored texture period around the azimuth.
  float u=.557+phi/PI;
  float q=clamp(1.-theta*mix(1.48,1.71,night),.0,1.);
  float d=length(sun-v);
  vec3 day=texture(sunsetSky,vec2(u,q)).rgb;
  vec3 dark=texture(midnightSky,vec2(u,q)).rgb;
  float away=1.-smoothstep(.7,2.03,d);
  // Preserve cloud brushwork as the late afternoon cools into a blue morning.
  float warmth=clamp(1.1*day.r-.64*day.b,0.,1.);
  float shine=dot(day,vec3(.36,.47,.17));
  vec3 noon=mix(vec3(.089,.39,.733),vec3(.91,.966,1.),smoothstep(.11,.98,shine+.09*warmth));
  day=mix(day,noon,artMode.y*.92);
  vec3 sky=mix(day,dark,night);
  sky=mix(sky*(.77+.23*away),sky,night);
  sky=mix(sky,vec3(.043,.076,.22),smoothstep(.73,1.52,theta));
  sky+=vec3(.63,.21,.071)*exp(-d*7.)*(1.-night);
  sky+=vec3(.05,.27,.313)*exp(-d*6.)*night;
  sky*=mix(vec3(1.),vec3(.53,.68,1.),night*(1.-.74*exp(-d*4.)));
  vec3 cell=floor(v*124.);
  float star=fract(sin(dot(cell,vec3(.831,4.31,1.46)))*13217.16);
  if(star>.91 && v.y>.095){
    float point=length(fract(v*124.)-.5);
    float glow=(1.-smoothstep(.019,.176,point))*smoothstep(.096,.31,v.y);
    sky+=vec3(.9,.98,1.)*glow*night*(.73+.24*sin(time*1.76+star*100.));
  }
  if(artMode.x>.5){
    float wash=clamp(dot(sky,vec3(.26,.55,.19)),0.,1.);
    float pearl=smoothstep(.23,.86,wash);
    vec3 tint=mix(vec3(.022,.079,.215),vec3(.082,.54,.58),smoothstep(.035,.48,wash));
    tint=mix(tint,vec3(1.,.845,.709),pearl);
    sky=mix(sky,tint,.69);
    float e=length(vec2(v.x-sun.x,v.y-sun.y));
    float halo=1.-smoothstep(.0004,.00195,min(abs(e-.114),abs(e-.133)));
    float glimmer=smoothstep(.94,1.,sin(atan(v.y-sun.y,v.x-sun.x)*32.+time*.08));
    sky+=vec3(1.,.83,.49)*halo*(.47+.46*glimmer)*step(.5,dot(v,sun));
    sky+=vec3(.024,.222,.148)*exp(-d*4.)*night;
  }
  if(artMode.z>.5&&night>.25){
    float fold=.3*sin(phi*5.+time*.053)+.19*sin(phi*9.-time*.118);
    float a=.35+.131*sin(4.*phi+fold*3.+time*.081);
    float vail=max(0.,v.y-a);
    float glow=smoothstep(a-.018,a+.024,v.y)*exp(-vail*7.);
    float beam=.74+.15*sin(56.*phi+21.*fold)+.11*cos(174.*phi+time*.51);
    sky+=mix(vec3(.04,.75,.43),vec3(.56,.192,.69),smoothstep(.0,.155,vail))*glow*beam*.69*night;
  }
  float r=mix(.067,.082,night);
  sky=mix(sky,vec3(1.,1.,.88),1.-smoothstep(r-.00085,r+.00085,d));
  float weather=clamp(.83*monsoon.x+.67*monsoon.y+.78*fogbank,0.,1.);
  if(weather>.002){
    float band=sin(v.y*24.+1.5*sin(v.x*6.-time*.21)+v.z*3.);
    vec3 cloud=mix(vec3(.186,.248,.394),vec3(.413,.536,.651),v.y);
    cloud*=1.+band*.067-.1*sin(v.z*14.+time*.09+v.x*8.);
    cloud*=1.-night*.67;
    cloud=mix(haze(),cloud,smoothstep(.015,.44,abs(v.y)));
    sky=mix(sky,cloud,weather*.85);
  }
  return sky;
}
// xy: point hit on the ocean plane. z: age in seconds.
float impactFoam(vec3 at,vec2 p,vec4 chop){
  if(at.z<0.||at.z>5.9)return 0.;
  float t=at.z;
  vec2 v=(p-at.xy)/breach.x;
  if(dot(v,v)>430.)return 0.;
  float d=length(v)+.64*chop.x+.32*chop.w;
  float front=1.+t*(5.9-.48*t);
  float mask=smoothstep(.0,.16,t)*(1.-smoothstep(2.12,5.9,t));
  float wave=abs(front-d);
  float curl=abs(front-d-1.87-.34*chop.y);
  float fleck=smoothstep(-.24,.57,chop.x+chop.z*.63);
  float crest=1.-smoothstep(.04,.67,wave);
  float rim=1.-smoothstep(.022,.37,curl);
  float eddy=(1.-smoothstep(front*.5,front,d))*(1.-smoothstep(1.28,4.47,t));
  return mask*((crest+.67*rim)*(.28+.61*fleck)+eddy*(.19+.75*fleck));
}
vec4 swells(vec2 plane,float t) {
  vec2 a=plane*.024;
  vec2 b=vec2(plane.x*.65-plane.y*.757,plane.x*.757+plane.y*.65)*.028;
  vec4 wave=texture(waves,a+vec2(.015,.038)*t)-.5;
  wave+=.67*(texture(waves,b-vec2(.016,.027)*t)-.5);
  wave+=.25*(texture(waves,a*3.9+vec2(.023,-.062)*t)-.5);
  return wave;
}
void main() {
  vec2 screen=(2.*uv-1.)/lens;
  vec3 v=normalize(ahead+screen.x*rightDir+screen.y*upDir);
  if(passId==1){
    color=vec4(air(vec3(v.x,-v.y,v.z)),1.);
    return;
  }
  if(v.y>-.001){
    color=vec4(air(v),1.);
    return;
  }
  float dist=eye.y/-v.y;
  vec2 p=eye.xz+v.xz*dist;
  vec4 ripple=swells(p,time);
  float attenuation=1./(1.+dist*.022);
  float surge=sin(dot(p,vec2(.6,.24))+time*1.82)+sin(dot(p,vec2(-.53,.56))+time*1.26);
  vec2 normal=ripple.xy*.352+vec2(surge,sin(p.y*.61+time*1.71))*.021;
  float crest=0.;
  if(monsoon.y>.003){
    vec2 w=vec2(sin(monsoon.z),cos(monsoon.z));
    float curved=dot(w,p)*.82-time*3.2+1.54*sin(dot(w.yx,p*vec2(-.24,.29))+time*.9)+1.05*ripple.w;
    normal+=monsoon.y*(.1*normal+vec2(.139,.123)*sin(curved)+ripple.zw*.19);
    crest=smoothstep(.91,1.33,sin(curved)+ripple.b+.31*ripple.a)*monsoon.y*smoothstep(-.32,.35,ripple.g);
  }
  vec3 n=normalize(vec3(normal.x,1.,normal.y));
  float facing=clamp(-dot(v,n),0.,1.);
  float fresnel=pow(1.-facing,3.);
  vec2 warp=normal*vec2(.21,.42)*(.43+attenuation)+.007*surge;
  vec2 mirrored=clamp(uv+warp,.002,.998);
  vec3 mirror=texture(reflection,mirrored).rgb;
  vec3 sky=reflect(v,n);
  float spec=clamp(dot(sky,sun),0.,1.);
  float gleam=pow(spec,1450.);
  float nearSea=clamp((200.-dist)/192.,0.,1.);
  vec3 deep=mix(vec3(.018,.118,.296),vec3(.015,.049,.172),night);
  vec3 light=mix(vec3(.052,.555,.647),vec3(.018,.313,.54),night);
  float slope=clamp(.39+.17*surge+ripple.b,.0,1.);
  if(artMode.x>.5){
    deep=mix(vec3(.016,.184,.225),vec3(.013,.06,.129),night);
    light=mix(vec3(.055,.698,.568),vec3(.036,.445,.413),night);
  }
  vec3 tinted=mix(deep,light,.17+.48*slope)+artMode.y*vec3(.0,.059,.076);
  vec2 tile=(p-vec2(0.,reach>300.?260.:0.))/reach+.5;
  float land=0.;
  if(max(abs(tile.x-.5),abs(tile.y-.5))<.5)land=texture(shallows,tile).r;
  if(reach>300.){
    float east=smoothstep(45.,168.,p.x);
    float west=smoothstep(38.,161.,-p.x);
    tinted+=vec3(.0,.125,.04)*west+vec3(.065,.012,.107)*east;
    tinted+=vec3(.0,.095,.143)*smoothstep(410.,560.,p.y);
  }
  vec3 green=mix(vec3(.097,.741,.703),vec3(.01,.46,.53),night);
  tinted=mix(tinted,green,.87*smoothstep(.02,.88,land));
  vec3 sea=mix(tinted,mirror,.237+.63*fresnel);
  vec3 shine=mix(vec3(1.,.601,.293),vec3(.5,.919,1.),night);
  if(artMode.x>.5){
    shine=mix(vec3(.99,.809,.449),vec3(.6,.98,.76),night);
    float river=smoothstep(.53,.618,abs(ripple.x+ripple.y*.4));
    float line=sin(3.*p.y+time*1.34+ripple.z*5.+sin(p.x*.28));
    sea+=vec3(.25,.81,.63)*river*smoothstep(.61,.99,line)*(.38+.42*night)*nearSea;
  }
  sea+=shine*(.34*pow(spec,24.)+.33*pow(spec,226.)+gleam*1.34);
  sea=mix(sea,vec3(.19,.444,.561)*(1.-.64*night),monsoon.x*.38);
  sea+=crest*vec3(.39,.52,.59)*(1.-.59*night)*(.5+attenuation);
  float froth=smoothstep(.53,.75,land+.092*sin(time*1.87+land*42.+ripple.b*6.));
  froth*=smoothstep(-.04,.37,ripple.b+.29*abs(surge));
  sea=mix(sea,vec3(.781,.989,1.),froth);
  if(reach>300.){
    float strength=1.-smoothstep(2.7,8.8,abs(p.x-(abs(p.y-268.)<63.?sign(p.x)*169.:0.)));
    float currentLines=sin(p.y*3.6-time*26.+ripple.r*6.+.9*sin(p.x))*.5+.5;
    sea+=vec3(.05,.46,.48)*current*strength*(.29+currentLines*currentLines);
    sea+=vec3(.008,.08,.23)*night*smoothstep(.45,.78,slope);
  }
  // The two silhouettes share a hand-drawn mask; bend the tail before
  // applying refraction so the luminous outline breaks with the waves.
  if(fluke.y>0. && dist<125.) {
    vec2 ray=p-pod.xy+normal*.39;
    vec2 axis=vec2(sin(pod.z),cos(pod.z));
    vec2 pos=vec2(dot(ray,vec2(axis.y,-axis.x)),dot(ray,axis))/fluke.x;
    if(abs(pos.x)<12.75 && abs(pos.y)<19.1){
      float tail=clamp(.53-pos.y*.047,0.,1.);
      pos.x+=sin(1.93*time+.29*pos.y)*tail*tail*(.91+2.61*fluke.z);
      pos.y+=sin(time*2.08+.14*pos.y)*(.1+tail*.51);
      vec2 address=vec2((pos.x/25.6+.5+fluke.z)*.5,.5-pos.y/38.4);
      vec3 mask=textureLod(sounding,address,clamp(log2(max(1.,dist*.074)),0.,3.)).rgb;
      vec3 ink=mix(vec3(.011,.068,.176),vec3(.012,.167,.199),fluke.z);
      vec3 lightBand=mix(vec3(.19,.87,1.),vec3(.184,1.,.69),fluke.z);
      float shimmer=.72+.17*sin(time*2.5+pos.y*.75)+.14*surge;
      float aura=exp(-.036*dot(pos*vec2(1.,.55),pos*vec2(1.,.55)));
      vec3 under=ink+lightBand*(.63*mask.g+.13*aura)+mask.b*vec3(.93,.81,.43);
      float cover=fluke.y*(1.-smoothstep(64.,125.,dist))*(1.-.27*fresnel);
      sea=mix(sea,under,mask.r*.86*cover);
      sea+=cover*shimmer*(mask.g*lightBand*(.53+.43*night)+.21*mask.b+.16*lightBand*aura);
      float boil=abs(length(pos*vec2(.97,.27))-(2.5+mod(1.41*time,3.1)))+.16*surge;
      sea+=(1.-smoothstep(.015,.18,boil))*.18*cover*lightBand*shimmer;
    }
  }
  if(breach.x>0.&&dist<154.){
    float frothArc=impactFoam(riseRing,p,ripple)+impactFoam(landRing,p,ripple);
    vec3 moonFoam=mix(vec3(.54,.94,1.),vec3(.49,1.,.86),breach.y);
    sea=mix(sea,moonFoam,clamp(frothArc,0.,.96));
    sea+=moonFoam*.19*frothArc;
  }
  sea=mix(sea,haze(),max(.87*(1.-nearSea),fogbank*smoothstep(16.,116.,dist)));
  // Foamy V wake in the boat's frame and two propeller trails.
  vec2 local=p-ship.xy;
  vec2 dv=vec2(sin(ship.z),cos(ship.z));
  float f=dot(dv,local);
  float side=abs(dot(vec2(dv.y,-dv.x),local));
  float bow=abs(side-1.06+f*.29+ripple.a*.45);
  float trough=1.-smoothstep(.02,.43,bow);
  float foam=trough*smoothstep(-24.,-6.,f)*smoothstep(-1.83,-.47,-f);
  float bubbles=(1.-smoothstep(.1,1.39,side+ripple.g*.74))*smoothstep(-18.,-2.,f)*(1.-smoothstep(-2.,-.3,f));
  float white=clamp((foam+bubbles)*(.65+ripple.b*.84+.11*surge),.0,1.);
  float hull=length(vec2(side,f*.473));
  float ring=abs(hull-1.19-.14*sin(time*2.6)-ripple.g*.29);
  float wash=(1.-smoothstep(.061,.32,ring))*(.366+.46*ripple.b);
  vec3 bubblesTint=vec3(.83,1.,1.);
  if(seaSilk>.5&&f<.0&&speed>.2){
    float braid=abs(side-1.2+f*.26+.37*sin(f*1.12+time*8.));
    float silk=(1.-smoothstep(.0,.95,braid))*smoothstep(-24.,-8.,f)*(1.-smoothstep(-4.,.0,f));
    vec3 thread=seaSilk<1.5?vec3(1.,.43,.039):vec3(.37,.31,1.);
    vec3 shine=seaSilk<1.5?vec3(1.,.92,.36):vec3(.32,1.,1.);
    float flash=pow(max(.0,sin(f*3.7+8.*time+ripple.a*5.)),8.);
    bubblesTint=mix(thread,shine,.55+.44*sin(f*1.72+time*5.2));
    sea+=silk*speed*(thread*.56+shine*(.34+.52*flash));
  }
  sea=mix(sea,bubblesTint,max(white*speed,wash));
  if(dist>305.)sea=mix(sea,air(vec3(v.x,0.,v.z)),smoothstep(305.,598.,dist));
  color=vec4(sea,1.);
}`;
// Wind-aligned, periodic normal map. Independent octaves advect with the camera still.
function waveMap() {
  const n=384;
  const data=new Uint8Array(n*n*4);
  const height=new Float32Array(n*n);
  const rand=seedRandom(3842);
  for(let octave=0;octave<6;octave++){
    const count=7<<octave;
    const field=Float32Array.from({length:count*count},()=>rand()-.5);
    const amp=.71**octave;
    for(let j=0;j<n;j++) {
      const y=j*count/n,y0=floor(y),y1=(y0+1)%count;
      const dy=smooth(y-y0);
      for(let i=0;i<n;i++){
        const x=i*count/n,x0=floor(x),x1=(x0+1)%count;
        const dx=smooth(x-x0);
        const a=lerp(field[y0*count+x0],field[y0*count+x1],dx);
        const b=lerp(field[y1*count+x0],field[y1*count+x1],dx);
        height[j*n+i]+=lerp(a,b,dy)*amp;
      }
    }
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i;
    const x=height[j*n+(i+1)%n]-height[j*n+(i+n-1)%n];
    const y=height[(j+1)%n*n+i]-height[(j+n-1)%n*n+i];
    data[k*4]=round(clamp(.5+x*.94)*255);
    data[k*4+1]=round(clamp(.5+y*1.31)*255);
    data[k*4+2]=round(clamp(.5+height[k]*.62)*255);
    data[k*4+3]=floor(rand()*256);
  }
  return {n,data};
}
function shoalMap(waters=null) {
  const n=waters?1536:768;
  const scale=waters?waters.reach:272;
  const data=new Uint8Array(n*n);
  for(const {x,z,r} of waters?.coast||coastlines){
    const radius=r+13;
    const px=(x/scale+.5)*n,pz=((z-(waters?260:0))/scale+.5)*n,d=Math.ceil(radius/scale*n);
    for(let j=max(0,floor(pz-d));j<min(n,pz+d);j++){
      for(let i=max(0,floor(px-d));i<min(n,px+d);i++){
        const range=Math.hypot(i-px,j-pz)*scale/n;
        const q=clamp((r+11-range)/15);
        data[j*n+i]=max(data[j*n+i],round(q*255));
      }
    }
  }
  return {n,data};
}
function bayCamera(view,w,h){
  const {x,z,yaw,distance,high}=view;
  const bearing=view.lens?.yaw??(yaw+(view.orbit||0));
  const sx=sin(bearing),sz=cos(bearing);
  const portrait=w/h<.9;
  const reach=distance*(portrait?1.29:1);
  // Retract the camera boom over shallow water. Interpolate by closest
  // approach to each island so the view stays continuous through a turn.
  let obstruction=0;
  for(const land of view.waters?.coast||coastlines){
    const dx=x-land.x,dz=z-land.z;
    const along=clamp(sx*dx+sz*dz,0,reach);
    const clearance=Math.hypot(dx-along*sx,dz-along*sz)-land.r;
    const near=smooth(clamp((5.3-clearance)/7.5));
    obstruction=max(obstruction,near*smooth(clamp(along/5)));
  }
  const pull=smooth(obstruction)*(1-view.finale);
  const horizontal=lerp(reach,2.08,pull);
  const underBridge=view.waters?0:smooth(clamp((18-abs(x))/6))*smooth(clamp((27-abs(z-11))/12));
  const perch=Number(high)*(1-underBridge);
  const rise=lerp(reach*lerp(portrait?.39:.416,.95,perch),11.48,pull);
  const eye=view.lens?[x,3.38,z]:[x-sx*horizontal,lerp(rise,6.5,view.finale),z-sz*horizontal];
  const normalTilt=lerp(portrait?.159:.132,.657,perch);
  const regular=Math.atan2(reach*lerp(portrait?.39:.416,.95,perch)-1.2,reach);
  const aim=Math.atan2(rise-1.2,horizontal)-regular+normalTilt+.137*pull;
  const tilt=view.lens?.tilt??lerp(aim,-.113,view.finale);
  const ahead=[sin(bearing)*cos(tilt),-sin(tilt),cos(bearing)*cos(tilt)];
  const right=[cos(bearing),0,-sin(bearing)];
  const up=vecCross(ahead,right);
  const f=view.lens
    ? min(w/h*1.36,1.73)*view.lens.zoom
    : clamp(w/h*1.73,.846,lerp(1.674,1.155,view.finale));
  const lens=[f*h/w,f];
  function screen(x,y,z){
    const vector=[x-eye[0],y-eye[1],z-eye[2]];
    const dot=axis=>vector[0]*axis[0]+vector[1]*axis[1]+vector[2]*axis[2];
    const depth=dot(ahead);
    return [(1+dot(right)*lens[0]/depth)*w*.5,(1-dot(up)*lens[1]/depth)*h*.5,depth];
  }
  return {eye,right,ahead,up,lens,bearing,screen};
}
function whaleOrbit(t) {
  const a=.121*t-.91;
  const x=27*sin(a),z=32+14*cos(a);
  const y=25.8+4.43*sin(t*.29+.53);
  return {x,y,z,yaw:Math.atan2(27*cos(a),-14*sin(a))};
}
function bayLighting(t) {
  return {sun:[.142,.131,.981],night:smooth(clamp(.5-cos(t*TAU/127)*.75))};
}
function rigBay(g,waters=null){
  const materials=[];
  const arrays=[];
  const programs=[];
  const buffers=[];
  const targets=[];
  const depths=[];
  const uniformCache=new Map();
  function shader(type,source){
    const handle=g.createShader(type);
    g.shaderSource(handle,source);
    g.compileShader(handle);
    if(!g.getShaderParameter(handle,g.COMPILE_STATUS)){
      const why=g.getShaderInfoLog(handle);
      g.deleteShader(handle);
      throw new Error(why);
    }
    return handle;
  }
  function program(vertex,fragment){
    const prog=g.createProgram();
    const v=shader(g.VERTEX_SHADER,vertex),f=shader(g.FRAGMENT_SHADER,fragment);
    g.attachShader(prog,v);
    g.attachShader(prog,f);
    g.linkProgram(prog);
    g.deleteShader(v);g.deleteShader(f);
    if(!g.getProgramParameter(prog,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(prog));
    programs.push(prog);
    const names={};
    for(let j=0;j<g.getProgramParameter(prog,g.ACTIVE_UNIFORMS);j++){
      const {name}=g.getActiveUniform(prog,j);
      names[name]=g.getUniformLocation(prog,name);
    }
    uniformCache.set(prog,names);
    return prog;
  }
  const surfaceProgram=program(horizonVertex,horizonFragment);
  const meshProgram=program(bayVertex,bayFragment);
  function texture(filter=g.LINEAR,wrap=g.CLAMP_TO_EDGE){
    const ptr=g.createTexture();
    materials.push(ptr);
    g.bindTexture(g.TEXTURE_2D,ptr);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,wrap);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,wrap);
    return ptr;
  }
  function painting(image){
    const ptr=texture(g.LINEAR,g.MIRRORED_REPEAT);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    return ptr;
  }
  function pattern({n,data},mono=false){
    const ptr=texture(g.LINEAR,g.REPEAT);
    g.texImage2D(g.TEXTURE_2D,0,mono?g.R8:g.RGBA,n,n,0,mono?g.RED:g.RGBA,g.UNSIGNED_BYTE,data);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    return ptr;
  }
  function attach(map,kind){
    const fb=g.createFramebuffer();
    targets.push(fb);
    g.bindFramebuffer(g.FRAMEBUFFER,fb);
    g.framebufferTexture2D(g.FRAMEBUFFER,kind,g.TEXTURE_2D,map,0);
    return fb;
  }
  const sunset=painting(pictures.sky0),midnight=painting(pictures.sky2);
  const calling=waters?painting(spiritMasks()):sunset;
  const waves=pattern(waveMap()),shallow=pattern(shoalMap(waters),true);
  const shadows=texture(g.NEAREST);
  const shadowSize=1536;
  g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,shadowSize,shadowSize,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
  const sunBuffer=attach(shadows,g.DEPTH_ATTACHMENT);
  g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  const ref=texture();
  const mirror=attach(ref,g.COLOR_ATTACHMENT0);
  const zMirror=g.createRenderbuffer();depths.push(zMirror);
  let reflectionWidth=0,reflectionHeight=0;
  function resize(w,h){
    const k=min(.73,sqrt(900000/(w*h)));
    reflectionWidth=max(1,round(w*k));reflectionHeight=max(1,round(h*k));
    g.bindTexture(g.TEXTURE_2D,ref);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,reflectionWidth,reflectionHeight,0,g.RGBA,g.UNSIGNED_BYTE,null);
    g.bindFramebuffer(g.FRAMEBUFFER,mirror);
    g.bindRenderbuffer(g.RENDERBUFFER,zMirror);
    g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,reflectionWidth,reflectionHeight);
    g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,zMirror);
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw new Error('海面缓冲创建失败');
    g.bindFramebuffer(g.FRAMEBUFFER,null);
  }
  function model(data){
    const vao=g.createVertexArray();
    arrays.push(vao);
    g.bindVertexArray(vao);
    const buffer=g.createBuffer();
    buffers.push(buffer);
    g.bindBuffer(g.ARRAY_BUFFER,buffer);
    g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
    for(let i=0;i<4;i++){
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i,i===3?1:3,g.FLOAT,false,40,12*i);
    }
    g.bindVertexArray(null);
    return {vao,count:data.length/10};
  }
  const districts=[];
  function district(data){
    if(!data.length)return;
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
    for(let k=0;k<data.length;k+=10)for(let j=0;j<3;j++){
      const u=data[k+j];
      if(u<lo[j])lo[j]=u;if(u>hi[j])hi[j]=u;
    }
    const [x,y,z]=lo.map((v,j)=>(v+hi[j])*.5);
    districts.push({mesh:model(data),x,y,z,r:Math.hypot(hi[0]-x,hi[1]-y,hi[2]-z)});
  }
  const town=model(makeArchipelago(waters,waters?district:null)),ship=model(makeSkiff());
  const extras=waters?oceanModels(model):null;
  const whale=model(makeTideWhale()),mill=model(makeMillSails()),ring=model(makeBeacon());
  g.disable(g.CULL_FACE);g.disable(g.BLEND);
  function render(camera,view,light,animal){
    const {time,speed,x,z,yaw,lean}=view;
    const {eye,ahead,right,up,lens,bearing}=camera;
    function prepare(prog,pass){
      g.useProgram(prog);
      const uniforms=uniformCache.get(prog);
      const vector=(name,v)=>{if(uniforms[name])g.uniform3fv(uniforms[name],v);};
      vector('eye',eye);vector('ahead',ahead);vector('upDir',up);
      vector('rightDir',right);vector('sun',light.sun);vector('ship',[x,z,yaw]);
      const w=view.visitor;
      vector('pod',w?[w.x,w.z,w.yaw]:[0,0,0]);
      vector('fluke',w?[w.scale,w.light*(.74+.26*w.air),w.jade]:[1,0,0]);
      if(uniforms.breach){
        const pair=waters?impactPair(view):null;
        vector('breach',pair?[pair.k,pair.gem,0]:[0,0,0]);
        if(pair){
          vector('riseRing',pair.rise);
          vector('landRing',pair.fall);
        }
      }
      const noon=waters?smooth(clamp((4.45-abs(localHour()-11.6))/2.68))*(1-light.night):0;
      vector('artMode',waters?[reedInk(view),noon,+p.aurora]:[0,0,0]);
      vector('monsoon',[view.rain||0,view.gust||0,view.weather?.yaw||0]);
      const cross=(view.weather?.yaw||0)-yaw;
      vector('sailTrim',waters?[sin(cross),cos(cross),upgrade(0)/4]:[0,0,0]);
      g.uniform2fv(uniforms.lens,lens);
      g.uniform1i(uniforms.passId,pass);
      g.uniform1f(uniforms.time,time);
      g.uniform1f(uniforms.night,light.night);
      g.uniform1f(uniforms.reach,waters?.reach??272);
      if(uniforms.fogbank)g.uniform1f(uniforms.fogbank,view.mist||0);
      if(uniforms.current)g.uniform1f(uniforms.current,view.flow||0);
      if(uniforms.seaSilk)g.uniform1f(uniforms.seaSilk,waters?p.sea.seaSilk:0);
      if(uniforms.speed)g.uniform1f(uniforms.speed,min(1,abs(speed)/13));
      return uniforms;
    }
    function sampler(id,unit,ptr){
      g.activeTexture(g.TEXTURE0+unit);
      g.bindTexture(g.TEXTURE_2D,ptr);
      g.uniform1i(id,unit);
    }
    function sky(pass) {
      const u=prepare(surfaceProgram,pass);
      sampler(u.sunsetSky,0,sunset);sampler(u.midnightSky,1,midnight);
      sampler(u.sounding,6,calling);sampler(u.waves,2,waves);sampler(u.shallows,3,shallow);
      sampler(u.reflection,4,pass===1?sunset:ref);
      g.disable(g.DEPTH_TEST);
      g.bindVertexArray(null);
      g.drawArrays(g.TRIANGLES,0,3);
    }
    function objects(pass) {
      const u=prepare(meshProgram,pass);
      sampler(u.shadowDepth,5,pass===2?sunset:shadows);
      g.enable(g.DEPTH_TEST);
      function place(mesh,mode,x,y,z,ang=0,roll=0,pitch=0,scale=1) {
        g.uniform3f(u.center,x,y,z);
        g.uniform1i(u.model,mode);
        g.uniform1f(u.scale,scale);
        g.uniform1f(u.angle,ang);
        g.uniform1f(u.roll,roll);
        g.uniform1f(u.pitch,pitch);
        g.bindVertexArray(mesh.vao);
        g.drawArrays(g.TRIANGLES,0,mesh.count);
      }
      place(town,0,0,0,0);
      for(const q of districts){
        const dx=q.x-eye[0],dy=(pass===1?-q.y:q.y)-eye[1],dz=q.z-eye[2];
        const dist=dx*dx+dz*dz;
        if(pass===2){
          if(dist>(213+q.r)**2)continue;
        }else{
          if(dist>(281+q.r)**2)continue;
          const dot=a=>dx*a[0]+dy*a[1]+dz*a[2];
          const depth=dot(ahead);
          if(depth< -q.r||abs(dot(right))*lens[0]>depth+q.r*sqrt(1+lens[0]**2)||
            abs(dot(up))*lens[1]>depth+q.r*sqrt(1+lens[1]**2))continue;
        }
        place(q.mesh,0,0,0,0);
      }
      if(waters){
        placeVoyage(place,view,pass,extras,ship,whale,mill,bearing);
        return;
      }
      place(mill,0,-63.24,14.7,44.88,-.73,time*.65);
      if(view.lens)return;
      place(ship,1,x,sin(time*2.3)*.083,z,yaw,sin(time*1.72)*.032+lean,.031*cos(time*2));
      place(whale,2,animal.x,animal.y,animal.z,animal.yaw,.08*sin(time),.095*sin(time*.41));
      const school=view.finale;
      if(school>.01){
        const dx=sin(animal.yaw),dz=cos(animal.yaw);
        const fawnY=animal.y-6.21+1.12*sin(time*1.05);
        place(whale,2,animal.x-10*dx-5*dz,fawnY,animal.z-10*dz+5*dx,
          animal.yaw+.091,.164*sin(time*.82),.133*cos(.65*time),.45*school);
        place(whale,2,animal.x-22*dx-8*dz,fawnY+2,animal.z-22*dz+8*dx,
          animal.yaw-.22,.17*sin(time),.2*sin(time*.91),.31*school);
      }
      const ghost=view.ghost;
      if(ghost&&pass===0&&!view.photo&&!view.finale&&Math.hypot(ghost.x-x,ghost.z-z)>2.72){
        place(ship,3,ghost.x,sin(time*2.3)*.083,ghost.z,ghost.yaw);
      }
      if(pass!==2&&!view.photo&&!view.finale){
        const pos=postBuoys[view.to];
        place(ring,0,pos[0],.12*sin(2.22*time),pos[1],bearing,0,0,1.32);
      }
    }
    function scene(target,w,h,pass) {
      g.bindFramebuffer(g.FRAMEBUFFER,target);
      g.viewport(0,0,w,h);
      g.clearColor(.14,.27,.52,1.);
      g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      if(pass!==2)sky(pass);
      objects(pass);
    }
    scene(sunBuffer,shadowSize,shadowSize,2);
    scene(mirror,reflectionWidth,reflectionHeight,1);
    scene(null,g.drawingBufferWidth,g.drawingBufferHeight,0);
  }
  function dispose() {
    for(const b of arrays)g.deleteVertexArray(b);
    for(const b of buffers)g.deleteBuffer(b);
    for(const m of materials)g.deleteTexture(m);
    for(const f of targets)g.deleteFramebuffer(f);
    for(const z of depths)g.deleteRenderbuffer(z);
    for(const p of programs)g.deleteProgram(p);
  }
  return {render,resize,dispose};
}
// A 2-D chart renderer keeps navigation playable if hardware acceleration
// is disabled, and also serves as the player's live compass on the voyage.
function drawAtlas(c,x,y,r,view,headingUp) {
  const unit=r/136;
  const rot=headingUp?view.yaw:0;
  const scale=max(.6,r/101);
  c.save();c.translate(x,y);
  c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  c.fillStyle=radial(c,0,0,r,'#12576cd9','#103058ef','#081a31eb');
  c.fillRect(-r,-r,r*2,r*2);
  c.rotate(rot);
  for(let j=-6;j<=6;j++){
    const d=j*r/6;
    curve(c,[-r,d,r,d],'#aae5ff19',.8);
    curve(c,[d,-r,d,r],'#aae5ff19',.8);
  }
  c.scale(unit,-unit);
  for(const rad of [40,80,120])oval(c,0,0,rad,rad,null,'#fdfac333',1.12);
  for(const {x,z,r} of coastlines){
    oval(c,x,z,r,r,'#57ddd534','#96ede567',1.9);
    oval(c,x,z,r*.86,r*.88,'#c9b878','#fbd687',1.25);
    oval(c,x,z,r*.7,r*.75,'#528762');
  }
  curve(c,[-18,11,18,11],'#ff8145',3);
  for(let i=0;i<6;i++){
    const [x,z]=postBuoys[i];
    const found=view.visited.includes(i);
    oval(c,x,z,4.11,4.11,found?'#90ffdf':i===view.to?'#ffcf4c':'#fff1d1','#002641',1.07);
  }
  const [gx,gz]=postBuoys[view.to];
  c.setLineDash(headingUp?[]:[5,5]);
  c.beginPath();c.moveTo(view.x,view.z);
  for(const [x,z] of view.path)c.lineTo(x,z);
  c.lineWidth=headingUp?2.24:1.76;c.strokeStyle='#ffefa9e8';c.stroke();
  c.setLineDash([]);
  for(const [x,z] of view.path.slice(0,-1))oval(c,x,z,2.827,2.827,'#fef5cc');
  oval(c,gx,gz,8.2+2.3*sin(view.time*4),8.2+2.3*sin(view.time*4),null,'#ffe772',2.68);
  if(view.ghost){
    c.save();c.translate(view.ghost.x,view.ghost.z);c.rotate(-view.ghost.yaw);
    stroke(c,'M0 10 L-6 -7 L0 -4 L6 -7Z','#154567',1.6,'#46fffc');
    c.restore();
  }
  c.translate(view.x,view.z);
  c.rotate(-view.yaw);
  stroke(c,'M0 12 L-7.5 -8 L0 -4 L7.5 -8Z','#0a2647',2.3,'#fff7c4');
  c.restore();
  oval(c,x,y,r,r,null,'#f9de9d',1.97*scale);
  oval(c,x,y,r-3*scale,r-3*scale,null,'#fff0c38c',.9*scale);
  c.save();
  if(!headingUp){
    c.textAlign='center';c.textBaseline='middle';
    c.font=`bold ${max(11*pixels,7.8*unit)}px Harbor`;
    c.fillStyle='#fff5d8';c.shadowColor='#061b33';c.shadowBlur=4;
    for(const [i,port] of mailPorts.entries()){
      c.fillStyle=view.visited.includes(i)?'#8affd4':i===view.to?'#ffdf7c':'#fff5d8';
      c.fillText(port.name,x+port.x*unit,y-port.z*unit);
    }
    c.fillStyle='#8dfdd6';c.fillText('鲸歌湾',x,y-32*unit);
  }
  c.restore();
}
function atlasLayout(){
  const r=min(W*.467,H*.366);
  return {x:W/2,y:H*.489,r,unit:r/136};
}
function postalFallback(c,view){
  const t=view.time;
  const night=bayLighting(t).night>.5;
  c.drawImage(pictures[night?'sky2':'sky0'],0,0,W,H*.44+1);
  refract(c,pictures[night?'sea2':'sea0'],0,H*.44,W,H*.56,t);
  const {x,y,r,unit}=atlasLayout();
  drawAtlas(c,x,y,r,view,false);
  if(view.photo)return;
  for(const [j,[bx,bz]] of breezeMarks.entries()){
    if(view.claimed.has(j))continue;
    sparkle(c,x+bx*unit,y-bz*unit,r*.022,'#ffee91');
  }
}
function seaSparkles(c,camera,view,animal,night){
  const k=min(W,H);
  const t=view.time;
  const dot=(x,y,z)=>camera.screen(x,y,z);
  const visible=([x,y,d],extra=0)=>d>.6&&x>=-extra&&x<=W+extra&&y>=-extra&&y<=H+extra;
  function hiddenAt(x,z) {
    const dx=x-camera.eye[0],dz=z-camera.eye[2];
    const length2=dx*dx+dz*dz;
    if(length2<.01)return true;
    const intersects=(cx,cz,r)=>{
      const u=clamp(((cx-camera.eye[0])*dx+(cz-camera.eye[2])*dz)/length2);
      return Math.hypot(camera.eye[0]+dx*u-cx,camera.eye[2]+dz*u-cz)<r;
    };
    const behindSail=intersects(view.x,view.z,1.68)&&camera.eye[1]<7;
    return behindSail||coastlines.some(island=>intersects(island.x,island.z,island.r*.83));
  }
  const beam=dot(-24,18.68,-22.4);
  if(visible(beam,k*.21)){
    const [x,y,d]=beam;
    const r=clamp(2*k/d,k*.008,k*.094);
    c.save();
    const a=cos(t*.74);
    c.translate(x,y);c.rotate(sin(t*.6)*.041);
    const wide=r*8*a;
    const color=linear(c,0,0,wide,.1,'#ffe57885','#ffc24b00');
    stroke(c,`M0 0 L${wide} ${r*.94} L${wide} ${-r*.94}Z`,null,0,color);
    glow(c,0,0,r*2.86,'#ffd116',.65);
    glow(c,0,0,r*.91,'#fff4c1',.74);
    sparkle(c,0,0,r*.55,'#fff5e2',.14);
    c.restore();
  }
  c.save();
  const rng=seedRandom(937);
  for(let i=0;!view.lens&&i<130;i++){
    const q=mod(t*.256+rng(),1);
    const x=animal.x-sin(animal.yaw)*(11+q*26)+(rng()-.5)*6;
    const z=animal.z-cos(animal.yaw)*(11+q*26)+(rng()-.5)*6;
    const y=animal.y-(rng()*.63+.4)*q*8+sin(t*.757+i)*1.9;
    const v=dot(x,y,z);
    if(!visible(v)||v[2]<9)continue;
    const radius=clamp(k*.176/v[2],.51,k*.016);
    c.globalAlpha=(1-q)*.94;
    glow(c,v[0],v[1],radius*2.9,'#9affff',.51);
    sparkle(c,v[0],v[1],radius,'#ffffca',i);
  }
  c.globalAlpha=1;
  const birds=seedRandom(1128);
  for(let i=0;i<37;i++) {
    const a=birds()*TAU+t*.064;
    const xyz=dot(78*sin(a),10.1+birds()*8+sin(t*1.27+i),91*cos(a));
    if(visible(xyz)&&xyz[2]>6&&xyz[1]<H*.334)gull(c,xyz[0],xyz[1],clamp(k*.87/xyz[2],k*.002,k*.021),t*4+i,night>.32);
  }
  if(view.lens||view.photo||view.finale){c.restore();return;}
  breezeMarks.forEach(([x,z],i)=>{
    if(view.claimed.has(i))return;
    const v=dot(x,.984+.19*sin(t*2+i),z);
    if(!visible(v)||v[2]>60||hiddenAt(x,z))return;
    const r=clamp(k*.423/v[2],2,k*.036);
    c.globalAlpha=clamp((55-v[2])*.075);
    glow(c,v[0],v[1],r*2.12,'#81feff',.51);
    oval(c,v[0],v[1],r*.73,r*.73,'#00759496','#93ffff',max(1,r*.079));
    sparkle(c,v[0],v[1],r*.68,'#eafffa',.22);
  });
  c.globalAlpha=1;
  if(view.path.length>1){
    const [tx,tz]=view.path[0];
    const v=dot(tx,1.84+.25*sin(t*3.25),tz);
    if(visible(v)&&!hiddenAt(tx,tz)){
      const r=clamp(k*.7/v[2],k*.014,k*.042);
      glow(c,v[0],v[1],r*1.99,'#ffc042',.56);
      for(let i=0;i<2;i++) {
        const y=v[1]-i*r*.59;
        curve(c,[v[0]-r*.61,y-r*.43,v[0],y],'#ffea91',r*.19);
        curve(c,[v[0],y,v[0]+r*.61,y-r*.43],'#ffea91',r*.19);
      }
    }
  }
  const [x,z]=postBuoys[view.to];
  const end=dot(x,3.78,z);
  if(visible(end)&&end[2]<90&&!hiddenAt(x,z)){
    const r=clamp(1.86*k/end[2],k*.016,k*.143);
    glow(c,end[0],end[1],r*1.53,'#ffca3a',.49);
    sparkle(c,end[0],end[1],r*.48,'#ffffcd',t*.46);
    oval(c,end[0],end[1],r*1.11,r*1.11,null,'#ffc22a8c',k*.0021);
  }
  c.restore();
}
let marineSurface;
function makeBayRenderer(waters=null){
  if(!marineSurface){
    marineSurface=surface(1,1);
    marineSurface.addEventListener('webglcontextlost',event=>event.preventDefault());
  }
  const sea=marineSurface;
  let gl,rig;
  function fallback(error){
    rig?.dispose();rig=null;
    console.warn('已切换到航海图',error.message);
  }
  function prepare(){
    try{
      gl=sea.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false});
      if(gl&&!gl.isContextLost())rig=rigBay(gl,waters);
    }catch(error){fallback(error);}
  }
  function resize(){
    if(!rig||gl.isContextLost())return;
    const k=min(1,sqrt((p.quality==='fine'?3500000:p.quality==='lite'?680000:2100000)/(W*H)));
    sea.width=max(1,round(W*k));sea.height=max(1,round(H*k));
    try{
      rig.resize(sea.width,sea.height);
    }catch(error){fallback(error);}
  }
  function restore(){
    rig=null;
    prepare();resize();
  }
  function active(){return !!rig&&!gl.isContextLost();}
  function paint(c,view) {
    if(!active()){if(!waters)postalFallback(c,view);return false;}
    const camera=bayCamera(view,W,H);
    const light=bayLighting(view.time);
    if(view.dusk!==undefined)light.night=view.dusk;
    const animal=whaleOrbit(view.time);
    rig.render(camera,view,light,animal);
    c.drawImage(sea,0,0,W,H);
    if(waters)waters.effects(c,camera,view);
    else seaSparkles(c,camera,view,animal,light.night);
    return true;
  }
  function stop(){
    sea.removeEventListener('webglcontextrestored',restore);
    rig?.dispose();rig=null;
    sea.width=sea.height=1;
  }
  prepare();
  sea.addEventListener('webglcontextrestored',restore);
  return {paint,resize,stop,active};
}
