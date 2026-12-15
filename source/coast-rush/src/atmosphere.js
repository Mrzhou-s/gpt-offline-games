// Sample two bands of each panorama once when it decodes. These irradiance
// colours are shared by opaque scenery, plants and the moving reflection probes.
import {Vector3} from 'three';
import {canvas} from './core.js';
export function skyBands(img){
 const c=canvas(96,32,(ctx,w,h)=>ctx.drawImage(img,0,0,w,h));
 const pixels=c.getContext('2d').getImageData(0,0,96,32).data;
 function band(start,end){
  const sum=new Vector3();
  for(let i=start*96;i<end*96;i++){
   const k=i*4;sum.x+=pixels[k]**2;sum.y+=pixels[k+1]**2;sum.z+=pixels[k+2]**2
  }
  const scale=1/(255*Math.sqrt((end-start)*96));
  return sum.set(Math.sqrt(sum.x),Math.sqrt(sum.y),Math.sqrt(sum.z)).multiplyScalar(scale)
 }
 return {top:band(3,14),rim:band(23,27)}
}
export function skyLight(sky,ground,level=0){
 return {skyTop:{value:sky.userData.top.clone()},skyRim:{value:sky.userData.rim.clone()},
  bounce:{value:ground},mistLevel:{value:level}}
}
export const daylightGLSL=`
 uniform vec3 skyTop,skyRim,bounce;
 uniform float mistLevel;
 vec3 skylight(vec3 n,vec3 s,vec3 key,float oc,float dusk,float night){
  float up=clamp(n.y,0.,1.),down=clamp(-n.y,0.,1.);
  float sunward=clamp(.5+.5*dot(n.xz,s.xz),0.,1.);
  vec3 zenith=mix(vec3(.405,.592,.82),skyTop,.43);
  vec3 rim=mix(skyRim,vec3(.91,.776,.624),.32+.21*sunward);
  vec3 ground=vec3(.232,.198,.193)+bounce*.51;
  vec3 ambient=mix(rim,zenith,.37+.63*up);
  ambient=mix(ambient,ground,.14+.78*down-.115*up);
  ambient+=vec3(.13,.035,.052)*dusk*(1.-up);
  ambient*=mix(vec3(.96,.96,1.),vec3(.39,.52,.78),night);
  float diffuse=max(0.,dot(n,s));
  float beam=(.25+.29*up+.52*diffuse)*oc;
  return mix(ambient,key,clamp(beam,0.,1.))*(.94+.125*diffuse);
 }
 // Approximate the optical depth of a ray through a low-lying moisture
 // layer at its midpoint. The higher, clearer air carries a bluer tint.
 vec3 aerial(vec3 col,vec3 p,float dist,float facing,vec3 fog,float dusk,float night){
  float path=max(0.,dist-18.);
  float valley=exp2(-max(0.,(cameraPosition.y+p.y)*.5-mistLevel)*.091);
  float phase=pow(max(0.,facing),10.);
  float density=.00083+.00089*valley+.00030*night;
  vec3 cool=mix(fog,skyRim,.34)+vec3(.022,.033,.074)*(1.-night);
  vec3 wet=mix(cool,skyRim,.27);
  vec3 air=mix(cool,wet,valley);
  vec3 gold=mix(vec3(.994,.87,.694),vec3(1.095,.605,.318),dusk);
  air=mix(air,gold,phase*(.53+.18*dusk)*(1.-night));
  return mix(col,air,1.-exp(-path*density));
 }
`;
// Shared by the equirectangular skies, the sea and the free-drive lakes.
// World-space directions keep the light and the reflection in registration.
export const atmosphereGLSL=`
 float airHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
 }
 float airNoise(vec2 p){
  vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(airHash(i),airHash(i+vec2(1,0)),f.x),
             mix(airHash(i+vec2(0,1)),airHash(i+1.),f.x),f.y);
 }
 float cirrus(vec2 p){
  mat2 m=mat2(1.72,1.21,-1.21,1.72);
  return .52*airNoise(p)+.255*airNoise(m*p+7.)+.148*airNoise(m*m*p)+.077*airNoise(m*m*m*p);
 }
 vec3 cloudLight(vec3 color,vec3 dir,vec3 lightDir,float time,float evening,float night,float polar){
  float altitude=dir.y;
  if(altitude<=.004)return color;
  float facing=clamp(dot(dir,lightDir),0.,1.);
  vec2 deck=dir.xz/max(altitude,.034);
  float sheets=cirrus(deck*vec2(.72,2.05)+vec2(.007,-.002)*time);
  float wash=smoothstep(.52,.83,sheets)*smoothstep(.04,.42,altitude);
  vec3 tint=mix(vec3(.95,.982,1.06),vec3(1.28,.624,.334),evening);
  float lit=smoothstep(.45,.86,color.r+.09*color.g);
  float rim=smoothstep(.39,.68,lit)*(1.-smoothstep(.76,1.,lit));
  vec3 silver=tint*(.018+.23*pow(facing,16.))*(lit*.65+1.12*rim);
  silver+=vec3(1.,.318,.165)*evening*pow(facing,7.)*(.08+.31*rim);
  vec3 sky=mix(color,tint,wash*(.34-.15*lit));
  sky+=silver+vec3(.049,.078,.102)*pow(facing,10.)*(1.-.71*lit);
  sky+=tint*(.08+.09*evening)*exp(-altitude*11.)*(.45+.55*facing);
  if(night>.002){
   vec2 star=deck*92.;
   float seed=airHash(floor(star));
   float point=1.-smoothstep(.01,.18,length(fract(star)-.5));
   float glimmer=point*smoothstep(.982,.999,seed)*(.76+.24*sin(time*1.74+seed*532.));
   vec3 dark=color+vec3(.71,.88,1.)*glimmer*smoothstep(.23,.46,altitude);
   if(polar>.001){
    float u=dir.x*.74+dir.z*.61;
    float phase=1.84*dir.z-1.21*dir.x+time*.027;
    float ribbon=altitude-(.295+.11*sin(3.2*u+phase)+.044*sin(8.41*u-phase));
    float arc=smoothstep(-.034,.025,ribbon)*exp(-max(0.,ribbon)*7.7);
    float folds=airNoise(vec2(u*72.+time*.11,phase*3.));
    vec3 glow=mix(vec3(.048,.889,.68),vec3(.376,.287,.946),smoothstep(.021,.222,ribbon));
    dark+=glow*arc*(.086+.206*folds)*polar;
   }
   sky=mix(sky,dark,night);
  }
  return mix(color,sky,smoothstep(.004,.044,altitude));
 }
`;
export const surfGLSL=`
 // Approximate wavelength-dependent transmission through the shallow bed.
 vec3 coastalWater(vec3 deep,vec3 bed,float depth,float incidence){
  float path=depth*inversesqrt(.45+.55*incidence*incidence);
  vec3 transmission=exp(-vec3(1.12,.47,.31)*path);
  return bed*transmission+deep*(1.-transmission);
 }
 float lightNet(vec2 pos,float time,float range){
  vec2 p=pos*2.29;
  vec2 bend=sin(p.yx*vec2(.42,.77)+vec2(-.74,.87)*time);
  p+=1.72*bend+.71*cos(p.yx*.85-time*.47);
  float vein=sin(p.x+.42*time)+cos(p.y-.57*time)+.66*cos(p.x+p.y*.71+time*.32);
  return (1.-smoothstep(.015,.29,abs(vein)))*(1.-smoothstep(26.,91.,range));
 }
 // Multiple swash cycles travel along the shoreline, broken by backwash.
 float swash(vec2 p,float depth,float noise,float t){
  float phase=.78*t+.83*sin(p.x*.44-p.y*.21+t*.21)+1.61*noise;
  float crest=.18+.125*sin(phase)+.066*cos(phase*2.4+noise*2.3);
  float edge=1.-smoothstep(.015,.158,abs(depth-crest+.14*(noise-.5)));
  float fringe=1.-smoothstep(.015,.117,abs(depth-crest-.21-.12*cos(phase*.73)));
  return (.87*edge+.46*fringe)*smoothstep(.24,.73,noise+.075*sin(phase*2.));
 }
`;
export const wavesGLSL=`
 ${surfGLSL}
 vec3 surfaceWave(vec2 xz,float time,float range,float swell){
  const mat2 turn=mat2(.819,.574,-.574,.819);
  vec2 p=turn*xz*mix(1.17,.74,swell);
  float a=p.x*.71+p.y*.36+time*1.29+.42*sin(p.y*.67-time*.61);
  float b=p.y*1.65-.24*p.x-time*1.82+.58*sin(a);
  float c=p.x*3.83+p.y*2.14+time*2.7+.31*sin(b);
  float d=p.x*6.29-p.y*9.17-time*3.96+.91*cos(c);
  float fine=1.-smoothstep(29.,148.,range);
  vec2 slope=vec2(.54,.24)*cos(a)+vec2(-.24,.66)*cos(b)+
    (vec2(.54,.31)*cos(c)+vec2(.42,-.45)*cos(d)*fine)*(.38+.62*fine);
  slope*=mix(.064,.13,swell)*(.24+.76*(1.-smoothstep(82.,572.,range)));
  return normalize(vec3(slope.x,1.,slope.y));
 }
 vec3 glimmer(vec3 eye,vec3 light,vec3 n,float roughness,vec3 tint){
  vec3 halfWay=normalize(eye+light);
  float h=max(0.,dot(n,halfWay));
  // Broaden the narrow solar highlight as waves fall below pixel size.
  float gloss=roughness+min(5.,fwidth(h)*280.);
  float glint=pow(h,1800./gloss)*(roughness/gloss)+.29*pow(h,160./roughness);
  return tint*glint*min(1.,.27+dot(eye,n)*3.);
 }
`;
