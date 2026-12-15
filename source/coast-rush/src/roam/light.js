import {underTyres} from '../under-tyres.js';
import {reliefGLSL} from '../relief.js';
import {atmosphereGLSL,wavesGLSL,daylightGLSL} from '../atmosphere.js';
import {longitude} from '../sky.js';
import {shadowShader} from '../lens.js';
export const skyVertex=`
 varying vec3 ray;
 void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`;
export const panorama=`
 uniform sampler2D s0,s1,s2,s3;
 uniform vec4 weights;
 uniform vec3 sun;
 uniform float dusk,midnight,elapsed,polar;
 varying vec3 ray;
 ${longitude}
 ${atmosphereGLSL}
 void main(){
  vec3 d=normalize(ray);
  float u=atan(d.x,-d.z)*.15915494,h=asin(clamp(d.y,-1.,1.))*.63661977;
  vec2 uv=vec2(u+.0025*sin(18.8495559*u+.08*elapsed)*smoothstep(.09,.41,h),.14444+h);
  vec2 du=periodicDelta(dFdx(uv)),dv=periodicDelta(dFdy(uv));
  vec3 sky=vec3(0.);
  if(weights.x>0.)sky=textureGrad(s0,uv,du,dv).rgb*weights.x;
  if(weights.y>0.)sky+=textureGrad(s1,uv,du,dv).rgb*weights.y;
  if(weights.z>0.)sky+=textureGrad(s2,uv,du,dv).rgb*weights.z;
  if(weights.w>0.)sky+=textureGrad(s3,uv,du,dv).rgb*weights.w;
  sky=cloudLight(sky,d,sun,elapsed,dusk,midnight,polar);
  float alignment=max(0.,dot(d,sun));
  vec3 light=mix(vec3(.92,.86,.59),vec3(1.,.53,.179),dusk);
  sky+=light*(.14*pow(alignment,118.)+.56*pow(alignment,710.)+1.3*pow(alignment,2600.))*(1.-midnight);
  sky+=vec3(.18,.28,.41)*midnight*pow(alignment,180.);
  sky=mix(sky,sky*vec3(.72,.86,1.),midnight*.56);
  gl_FragColor=vec4(sky,1.);
 }`;
export const landVertex=`
 uniform float elapsed,pass;
 ${underTyres}
 attribute vec4 color;
 varying vec2 U;varying vec4 C;varying vec3 P,N;
 void main(){
  C=color;P=position;N=normal;U=uv;
  // These surfaces cannot contribute to the reflection or depth map.
  if(pass==4.&&color.w==36.||pass>0.&&color.w>=43.&&color.w<47.){gl_Position=vec4(2.,2.,2.,1.);return;}
  if((pass==1.||pass==3.)&&(color.w==30.||color.w==31.||color.w==32.||color.w==36.||color.w==39.||color.w==41.||color.w==42.||
     color.w==26.||pass==1.&&color.w==25.)){
   gl_Position=vec4(2.,2.,2.,1.);return;
  }
  if(color.w==17.||color.w==33.||color.w==34.||color.w==26.||color.w==25.){
   float amp=mod(uv.y,.5)*2.;
   P.xz+=vec2(.14,.069)*sin(position.x*.33+position.z*.61+elapsed*1.84)*amp*amp;
  }else if((color.w==38.||color.w==46.)&&uv.y>0.){
   float compression=flattening(P.xz);
   if(color.w==46.&&uv.x<0.)compression=max(compression,smoothstep(32.,82.,distance(P.xz,cameraPosition.xz)));
   P.y-=(uv.y+.064)*compression;
   N=mix(N,vec3(0.,1.,0.),compression);
   P.xz+=vec2(.025,.012)*sin(P.x*.71+P.z*.89+elapsed*1.47)*uv.x*uv.y*(1.-compression);
  }else if(color.w>5.&&color.w<12.5){
   bool gondola=color.w>9.;
   float axis=color.w-(gondola?11.:7.);
   vec2 r=vec2(cos(axis),sin(axis));
   vec2 local=gondola?uv:vec2(dot(position.xz,r),position.y)-uv;
   float a=elapsed*.085;
   vec2 m=mat2(cos(a),sin(a),-sin(a),cos(a))*local-local;
   P.xz+=r*m.x;P.y+=m.y;
  }else if(color.w==4.){
   float a=elapsed*.46;
   P.xy=uv+mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy-uv);
  }else if(color.w==21.&&P.y>35.)P.y+=.73*sin(elapsed*.39);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`;
export const landFragment=`
 uniform sampler2D road,detail,cover,canopy,autumn,plants,atlas,facade,puddle;
 uniform float pass,polish,elapsed,polar,midnight,dusk,rangeEnd,braking,beams;
 uniform vec3 fogCol,sun,driver,forward,seaTint;
 uniform mat4 mirrorClip,lakeClip;
 uniform sampler2D lakeMap;
 uniform float lakeLight;
 ${wavesGLSL}
 varying vec2 U;varying vec4 C;varying vec3 P,N;
 ${shadowShader}
 ${reliefGLSL}
 ${daylightGLSL}
 // A convex, tapered leaf with a pale midrib. Offset layers break up
 // regular spacing on tea bushes, including the shaded sides of the row.
 float teaLeaf(vec2 st){
  vec2 tile=floor(st);
  vec3 hash=fract(vec3(tile.xyx)*vec3(.1031,.1030,.0973));
  hash+=dot(hash,hash.yzx+33.33);
  vec2 seed=fract((hash.xx+hash.yz)*hash.zy);
  vec2 dir=normalize(seed-.5+vec2(.001));
  vec2 v=fract(st)-.5+(seed-.5)*.22;
  vec2 l=abs(vec2(dot(v,dir),dot(v,vec2(dir.y,-dir.x))));
  float surface=1.-smoothstep(.195,.248,l.y+2.8*l.y*l.x+.98*l.x*l.x);
  return surface*(.72+seed.x*.42-l.y*1.66-.59*l.x+.27*(1.-smoothstep(.0,.019,l.y)));
 }
 vec3 reflected(float noise){
  vec4 p=mirrorClip*vec4(P,1.);
  vec2 st=p.xy/p.w*.5+.5;
  st+=vec2(.015,.139)*noise;
  float edge=min(min(st.x,st.y),1.-max(st.x,st.y));
  return texture2D(puddle,st).rgb*smoothstep(.0,.077,edge);
 }
 void main(){
  float t=floor(C.a+.5);
  bool street=t==31.||t==32.||t==41.||t==42.,liquid=t==36.,terrain=t==30.||t==39.;

  if(P.y<-.09||pass==4.&&P.y<.02)discard;
  vec3 V=cameraPosition-P;float d=length(V);V/=max(.0001,d);
  if(t==43.||t==44.){
   if(d<rangeEnd-78.||d>1910.)discard;
   vec3 n=normalize(N)*sign(N.y);
   vec3 base=C.rgb*(.74+.25*max(0.,dot(n,sun)));
   if(t==44.)base=mix(vec3(.556,.726,.76),seaTint,.63)*(.94+.08*sin(P.x*.011+P.z*.014));
   base*=mix(vec3(1.),vec3(.34,.44,.62),midnight);
   gl_FragColor=vec4(aerial(base,P,d,dot(-V,sun),fogCol,dusk,midnight),1.);return;
  }
  if(d>rangeEnd)discard;
  if(d>rangeEnd-77.&&fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))<smoothstep(rangeEnd-77.,rangeEnd,d))discard;
  vec3 n=normalize(N);if(n.y<0.&&(terrain||street))n=-n;
  if(dot(n,V)<0.&&!terrain&&!street)n=-n;
  vec3 col=C.rgb;
  bool leaf=t==17.||t==25.||t==26.||t==33.||t==34.||t==2.;
  vec4 art;
  if(leaf){
   if(t==25.||t==26.)art=texture2D(plants,U);
   else if(t==2.)art=texture2D(atlas,U);
   else if(t==17.)art=texture2D(canopy,U);
   else art=texture2D(autumn,U);
   if(art.a<.35)discard;
  }
  if(pass==1.){gl_FragColor=vec4(1.);return;}
  // Probe captures and the road mirror use a separate lighting pass.
  // Use vertex colour and one diffuse term outside the main camera.
  if(pass==2.||pass==3.){
   if(leaf)col*=art.rgb;
   if(t==31.)col=vec3(.269,.296,.338);
   if(liquid)col=seaTint;
   if(t==13.||t==14.||t==16.)col*=texture2D(facade,U).rgb;
   if(t==15.)col*=1.72;
   else col*=skylight(n,sun,vec3(1.18,1.086,.991),1.,dusk,0.);
   col*=mix(vec3(1.),vec3(1.1,.77,.64),dusk)*mix(vec3(1.),vec3(.28,.39,.64),midnight);
   gl_FragColor=vec4(col,1.);return;
  }
  vec3 warm=mix(vec3(1.16,1.079,.987),vec3(1.28,.83,.557),dusk);
  vec3 key=mix(warm,vec3(.415,.573,.808),midnight);
  vec3 dark=mix(vec3(.48,.61,.757),vec3(.61,.435,.47),dusk);
  dark=mix(dark,vec3(.173,.24,.425),midnight);
  float light=1.;
  if(pass==0.&&!liquid&&d<94.){
   // Grazing sunlight cannot cast a second hard, stretched silhouette
   // on a hillside already facing away from it.
   float receive=terrain?smoothstep(-.03,.255,dot(n,sun)):1.;
   light=mix(1.,daylight(P),receive*(1.-.9*midnight));
  }
  if(pass==0.&&(terrain||t==23.||t==18.))n=groundRelief(detail,P,n,d);
  if(pass==0.&&midnight<.99&&!leaf)light*=1.-.29*(1.-midnight)*(1.-cloudShade(detail,P,sun,elapsed));
  vec3 diffuse=skylight(n,sun,key,light,dusk,midnight);
  // At the lake's reflected resolution, wind distortion spans many
  // pixels of ground cover. Keep the large forms, beach and snow line.
  if(pass==4.&&(terrain||street)){
   if(terrain){
    float a=texture2D(detail,P.xz*.071).r;
    col=mix(col*vec3(.96,.94,.91),vec3(.7,.615,.448),.65*(1.-smoothstep(.0,3.2,P.y)));
    col=mix(col,vec3(.76,.86,1.),U.y)*(.84+.34*a);
   }else if(t==31.)col=mix(vec3(.269,.296,.338),vec3(.133,.157,.21),midnight);
   gl_FragColor=vec4(aerial(col*diffuse,P,d,dot(-V,sun),fogCol,dusk,midnight),1.);return;
  }
  if(street){
   vec3 rel=P-driver;
   float along=dot(rel,forward),x=dot(rel,vec3(-forward.z,0.,forward.x));
   float roadWidth=max(.5,10.*C.r);
   float track=t==31.&&C.r<.9?tireBand(U.x*roadWidth,roadWidth,sin(U.y*.091)*.29):0.;
   n=roadNormal(road,P,n,d,midnight*.37+track*.42);
   float facing=max(0.,dot(reflect(-V,n),sun));
   float fres=pow(1.-clamp(dot(n,V),0.,1.),4.);
   vec2 warp=texture2D(detail,P.xz*.0091).gb-.5;
   float grit=texture2D(road,P.xz*.18+warp*.047).r-.5;
   float wear=texture2D(detail,P.xz*.024+warp*.086).r-.49;
   float fleck=d<66.?(texture2D(cover,mat2(.32,-.18,.18,.32)*P.xz).g-.52)*(1.-smoothstep(37.,66.,d)):0.;
   if(t==31.){
    col=mix(vec3(.269,.296,.338),vec3(.133,.157,.21),midnight)*(1.+1.09*grit+.105*wear+.33*fleck);
    col*=mix(diffuse,mix(dark,key,light*.82),midnight);
    col+=vec3(.096,.115,.156)*fres*(1.-midnight*.72)+warm*pow(facing,43.)*.244*light*(1.-midnight);
    if(C.r<.9&&pass==0.){
     float edge=smoothstep(.78-.082*C.g,1.005,abs(U.x));
     col=gritFinish(col,n,V,sun,d,light,track,edge,grit,wear+.45,C.g,C.b);
    }
    if(polish>.5&&pass==0.&&d<126.){
     float dampness=smoothstep(.37,.65,wear+.45)*.58+.21;
     col+=reflected(grit+wear*.121)*(.019+fres*.049+midnight*.21)*mix(dampness,1.,midnight)*(1.-smoothstep(46.,126.,d));
    }
   }else if(t==41.){
    float slab=smoothstep(.014,.034,min(fract(U.y*.4),1.-fract(U.y*.4)));
    float groove=1.-smoothstep(.02,.09,abs(U.x-1.14));
    col*=diffuse*(.83+.17*slab+.55*grit+.21*fleck-.24*groove)*(1.-.18*abs(n.y));
   }else if(t==42.)col*=diffuse*(1.+grit*.83);
   else{
    vec3 gritBed=texture2D(cover,P.xz*.289).rgb;
    float roughness=gritBed.g+.18*gritBed.b;
    float seam=abs(U.x)-2.+.27*wear;
    float ditch=1.-smoothstep(.035,.31,abs(seam-.29+grit*.36));
    col*=diffuse*(.53+grit*.71+.82*roughness-.24*ditch+.34*fleck);
    col=mix(col,vec3(.46,.63,.81)*diffuse,polar*smoothstep(.28,.82,seam+roughness-.39));
   }
   if(pass==0.&&driver.y>-1000.){
    col*=1.-.63*exp(-pow(abs(x)*.931,4.)-pow(abs(along)*.448,4.));
    col+=vec3(.87,.029,.018)*exp(-abs(along+2.6)-abs(abs(x)-.69)*1.62)*(.088+midnight*.185+braking*.32);
    col+=vec3(.246,.34,.456)*beams*smoothstep(2.3,6.,along)*(1.-smoothstep(6.,43.,along))*(1.-smoothstep(.8+along*.08,2.+along*.3,abs(x)));
   }
  }else if(terrain){
   vec3 a=texture2D(detail,P.xz*.071).rgb;
   vec3 b=texture2D(detail,vec2(P.x*.221+P.z*.15,P.z*.221-P.x*.15)).rgb;
   vec3 c=texture2D(detail,P.xz*.913+vec2(.251,-.16)).rgb;
   float slope=clamp(1.-n.y,0.,1.);
   vec3 roughN=normalize(n+vec3(b.r-c.b,0.,c.g-b.b)*(.26+.54*slope));
   diffuse*=1.+.38*(dot(roughN,sun)-dot(n,sun));
   float strata=.5+.5*sin(P.y*1.83+P.x*.17+P.z*.11+2.4*a.g);
   float dry=clamp(.33+.45*strata+.28*b.r+.16*P.y*.018,0.,1.);
   float rock=smoothstep(.48,.91,slope+.16*(c.r-.5));
   vec3 grass=mix(vec3(.16,.265,.13),vec3(.36,.45,.19),a.g*.72+b.b*.28);
   vec3 soil=mix(vec3(.31,.23,.16),vec3(.58,.42,.24),b.r*.72+c.g*.28);
   vec3 stone=mix(vec3(.25,.29,.28),vec3(.57,.53,.43),c.r*.76+a.b*.24);
   vec3 ground=mix(grass,soil,dry);
   ground=mix(ground,stone,rock);
   float shore=1.-smoothstep(-.8,3.2,P.y);
   vec3 sand=mix(vec3(.57,.51,.37),vec3(.79,.7,.49),a.r*.55+b.g*.45);
   col*=diffuse*(.739+.32*a.r+.175*b.g+.102*c.b);
   float arid=smoothstep(.0,.38,C.r-C.g);
   col=mix(col,ground*diffuse,.22+.39*rock);
   col*=1.+arid*(.12*strata+.047*sin(P.y*5.4+b.r*3.)-.06);
   vec3 macro=texture2D(detail,P.xz*.0073+a.bg*.041).rgb;
   vec3 meanCover=vec3(.449,.534,.389);
   vec3 coverA=meanCover,coverB=meanCover;
   if(d<78.){
    float fine=1.-smoothstep(46.,78.,d);
    coverA=mix(meanCover,texture2D(cover,P.xz*.289).rgb,fine);
    coverB=mix(meanCover,texture2D(cover,mat2(.32,-.18,.18,.32)*P.xz).rgb,fine);
   }
   float blades=mix(coverA.r,coverB.r,smoothstep(.31,.74,a.r))-.505;
   float grains=coverA.g+.18*coverA.b-.53;
   float moisture=smoothstep(.27,.73,macro.r+.26*(a.r-.5)-.12*slope);
   float field=(1.-rock)*(1.-U.y)*(1.-arid)*(1.-midnight);
   col*=mix(vec3(1.),mix(vec3(1.12,1.034,.88),vec3(.745,.947,.941),moisture),field);
   col*=1.+field*(.79*blades+.09*(macro.g-.5))+(1.-field)*grains*.32;
   col+=vec3(.081,.086,.027)*field*max(0.,blades)*light;
   col+=velvet(roughN,V,sun,light)*field*(.66+.6*a.r);
   float verge=1.-smoothstep(.64,3.37,U.x+(b.r-.5)*1.13+(c.g-.5)*.52);
   col=mix(col,soil*diffuse*(.73+.52*c.r),verge*.78);
   if(U.y>0.){float crystal=smoothstep(.62,.82,c.g)*pow(max(0.,dot(reflect(-V,roughN),sun)),12.);
   col=mix(col,vec3(.78,.881,1.)*(.79+.26*a.g+.16*c.r)*mix(diffuse,vec3(.61,.82,1.1),.41)+.66*crystal,U.y*(1.-.72*rock));}
   col=mix(col,sand*diffuse,shore*.72);
   if(t==39.){
    float smear=clamp(U.x-3.,0.,1.);
    float loose=1.-smoothstep(.02,.99,smear+(a.r-.5)*.45+(coverA.b-.42)*.21);
    vec3 fill=vec3(.55,.506,.436)*diffuse*(.95+.66*grains+.27*(coverB.g-.52));
    col=mix(col,mix(fill,vec3(.46,.63,.81)*diffuse,polar),loose);
   }
   float wetBand=1.-smoothstep(.09,.79,P.y+.22*(a.r-.5)+.097*sin(elapsed+P.x*.68));
   col*=1.-.29*wetBand;
   col+=key*wetBand*light*(.16*pow(max(0.,dot(reflect(-V,roughN),sun)),26.)+.055);
   col=mix(col,seaTint,.24*shore*(1.-smoothstep(-.2,1.4,P.y)));
   if(wetBand>0.)col+=vec3(.52,.57,.62)*wetBand*(1.-.78*midnight)*swash(P.xz,-P.y,a.g,elapsed);
   if(pass==0.&&driver.y>-1000.){
    vec3 off=P-driver;
    float X=dot(off,vec3(-forward.z,0.,forward.x)),Z=dot(off,forward);
    col*=1.-.57*exp(-pow(abs(X)*.877,4.)-pow(abs(Z)*.435,4.)-abs(off.y)*.74);
   }
  }else if(liquid){
   // Different wind patches turn ripples away from parallel wave trains.
   vec2 fetch=texture2D(detail,P.xz*.0037+elapsed*.00077).rg-.5;
   vec2 ripples=P.xz+fetch*1.37+.59*sin(P.zx*.148+elapsed*.29);
   vec3 wave=surfaceWave(ripples,elapsed,d,0.);
   wave.xz*=.31+.69*(1.-smoothstep(23.,139.,d));
   wave=normalize(wave+vec3(fetch.x,0.,fetch.y)*.064);
   vec2 ripple=P.xz+wave.xz*1.78;
   float a=texture2D(detail,ripple*vec2(.042,.091)+elapsed*vec2(.018,.054)).g;
   float b=texture2D(detail,mat2(.017,.021,-.021,.017)*ripple-elapsed*.014).r;
   float h=a*.66+b*.34;
   float depth=max(0.,U.x),shore=1.-smoothstep(.04,1.87,depth);
   float incidence=clamp(dot(V,wave),0.,1.);
   float fres=.046+.83*pow(1.-incidence,4.);
   vec3 deep=seaTint*vec3(.69,.83,.98)*(.83+.24*h);
   vec3 sand=mix(vec3(.64,.69,.52),vec3(.85,.81,.56),b);
   vec3 bed=mix(sand,vec3(.064,.894,.772),smoothstep(.0,.95,depth));
   bed*=mix(vec3(1.),vec3(.22,.38,.66),midnight);
   float net=lightNet(ripple,elapsed,d);
   bed+=vec3(.234,.286,.181)*net*(1.-midnight);
   col=coastalWater(deep,bed,depth,incidence);
   col+=vec3(.061,.18,.174)*(1.-midnight)*depth*exp(-depth*.73);
   vec3 mirrorColor=mix(skyTop,skyRim,pow(1.-incidence,2.));
   if(lakeLight>.5&&pass==0.){
    vec4 projected=lakeClip*vec4(P,1.);
    vec2 uv=projected.xy/max(.01,projected.w)*.5+.5;
    uv+=wave.xz*vec2(.086,.227)+vec2(.008,.029)*(h-.5)*(1.-smoothstep(85.,310.,d));
    float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    vec3 reflectance=texture2D(lakeMap,uv).rgb*.5+.25*(texture2D(lakeMap,uv+vec2(.0016,.0038)).rgb+texture2D(lakeMap,uv-vec2(.0016,.0038)).rgb);
    mirrorColor=mix(mirrorColor,reflectance,smoothstep(.006,.068,edge)*(1.-smoothstep(260.,354.,d)));
   }
   col=mix(col,mirrorColor,(.184+fres*.71)*(.32+.68*smoothstep(.0,1.8,depth)));
   col+=glimmer(V,sun,wave,1.31,mix(warm,vec3(.369,.607,1.),midnight));
   float foam=swash(P.xz,depth,h,elapsed);
   col=mix(col,vec3(.91,1.075,1.14)*mix(vec3(1.),vec3(.31,.58,.78),midnight),foam*shore);
   // Break up the night plankton band at the scale of a breaking wave.
   float wake=smoothstep(.15,.65,b+.13*sin(P.z*.37+P.x*.27+elapsed));
   col+=vec3(.014,.42,.61)*midnight*wake*smoothstep(.57,.88,a)*(.59+.74*shore);
   col*=.54+.46*light;
  }else if(leaf){
   vec3 pigment=art.rgb;
   if(t==33.)pigment=mix(vec3(.351,.087,.163),vec3(1.46,1.09,1.32),clamp(.11+art.r*.97,0.,1.));
   col*=pigment*mix(dark,key,light*.79)*(.74+mod(U.y,.5)*.61);
   col+=warm*.135*pow(max(0.,dot(-V,sun)),6.)*light*art.r;
  }else if(t==28.){
   col=palmSkin(col,U)*diffuse;
  }else if(t==40.){
   float ring=1.-smoothstep(.018,.068,abs(fract(P.y*1.45)-.5));
   col*=diffuse*(.87+.17*sin(P.x*28.+P.z*31.)-.39*ring);
  }else if(t==45.){
   col*=mix(dark,key,.43+.51*light);
   col+=vec3(.11,.08,.07)*(1.-midnight)*light;
  }else if(t==38.){
   vec2 leafCoord=mat2(3.5,-1.1,1.2,3.1)*P.xz+P.y*vec2(1.9,.8);
   vec3 leaves=texture2D(detail,leafCoord).rgb;
   float fresh=smoothstep(.13,.69,U.y),veins=(leaves.r-.5)*(1.-.84*U.x);
   float rim=pow(max(0.,dot(-V,sun)),4.);
   float pattern=0.;
   if(d<42.&&U.x<.5){
    vec2 st=mat2(5.6,-1.9,2.1,5.7)*P.xz+P.y*vec2(3.17,4.37);
    st+=.13*sin(st.yx*1.71)+.22*leaves.gb;
    pattern=(max(teaLeaf(st),.78*teaLeaf(mat2(.9,.76,-.76,.9)*st+.39))-.32)*(1.-smoothstep(16.,42.,d));
   }
   col*=diffuse*(.73+.32*fresh+.59*veins+.13*(leaves.g-.5)+pattern*.49);
   col+=key*vec3(.054,.062,.011)*max(0.,pattern)*fresh*light;
   col+=key*vec3(.065,.078,.016)*fresh*(.22+rim*.78)*light;
  }else if(t==37.){
   vec2 grid=vec2(P.x+P.z,P.y)*vec2(.416,.349);
   float on=fract(sin(dot(floor(grid),vec2(.217,1.171)))*4317.);
   vec2 pane=abs(fract(grid)-.5);
   col=mix(col*.55,mix(vec3(.15,.54,.78),vec3(1.,.65,.344),on),step(.48,on)*step(pane.x,.349)*step(pane.y,.27));
  }else if(t==35.){
   vec3 R=reflect(-V,n);
   float rim=pow(1.-abs(dot(V,n)),2.);
   col*=.31+.47*max(0.,R.y)+.27*sin(P.y*.42);
   col+=vec3(.11,.39,.56)*rim+vec3(.09,.49,.52)*pow(max(0.,dot(R,sun)),14.);
  }else if(t==15.)col*=1.72;
  else if(t==13.||t==14.||t==16.)col*=texture2D(facade,U).rgb*(t==13.?.89:1.47);
  else if(t>5.&&t<12.5)col*=1.46;
  else if(t==47.){
   vec2 world=vec2(abs(n.x)>.5?P.z:P.x,P.y);
   float damp=texture2D(detail,world*.084).r;
   vec2 blocks=world*vec2(.62,1.52)+.045*(texture2D(detail,world*.41).gb-.5);
   blocks.x+=.5*mod(floor(blocks.y),2.);
   vec2 uv=fract(blocks),edge=min(uv,1.-uv);
   float bevel=min(edge.x*2.34,edge.y);
   float near=1.-smoothstep(36.,94.,d);
   float mortar=(1.-smoothstep(.014,.041,bevel))*near;
   float stone=fract(sin(dot(floor(blocks),vec2(13.173,27.915)))*771.91);
   float shade=texture2D(detail,world*.357).r;
   col*=diffuse*(.68+.21*stone+.19*damp+.24*shade-.46*mortar);
   col+=key*light*near*.091*smoothstep(.941,.992,uv.y)*(1.-mortar);
   col*=1.-.32*(1.-smoothstep(.0,2.18,P.y+damp*.5));
  }else if(t==23.||t==18.||t==20.){
   float r=texture2D(detail,vec2((P.x+P.z)*.042,P.y*.12)).r;
   col*=diffuse*(.83+.25*r+.064*cos(P.y*2.73+r+sin(P.z*.43)));
   float wash=1.-smoothstep(.02,1.21,P.y+.12*sin(elapsed*1.46+P.x*.91)+.26*(r-.5));
   col*=1.-wash*.36;
   col+=key*wash*light*(.18*pow(1.-abs(dot(V,n)),3.)+.14*lightNet(P.xz,elapsed,d));
  }else col*=diffuse;
  gl_FragColor=vec4(aerial(max(col,vec3(0.)),P,d,dot(-V,sun),fogCol,dusk,midnight),1.);
 }`;

