// The texture is shared by free drive and the fixed circuits. The height
// gradient follows world axes so the sun glints stay put through a drift.
export const reliefGLSL=`
 vec3 palmSkin(vec3 base,vec2 uv){
  float scar=uv.y*1.73+.047*sin(uv.x*18.8496+.72*uv.y);
  float edge=abs(fract(scar)-.5);
  float near=1.-smoothstep(.14,.51,fwidth(scar));
  float band=smoothstep(.036,.092,edge)-1.;
  float grain=.024*cos(uv.x*125.664+sin(scar));
  return base*(.957+near*(band*.37+grain+.083*smoothstep(.044,.09,edge)*(1.-smoothstep(.1,.18,edge))));
 }
 // Asphalt uses a shorter repeat for mineral facets than for repairs.
 vec3 roadNormal(sampler2D gritMap,vec3 pos,vec3 normal,float range,float wet){
  vec2 slope=texture2D(gritMap,pos.xz*.287).gb-.502;
  float fine=1.-smoothstep(7.,47.,range);
  return normalize(normal+vec3(slope.x,0.,slope.y)*(.31-.23*wet)*fine);
 }
 float tireBand(float lateral,float width,float jitter){
  float lane=width*.5;
  float offset=abs(mod(abs(lateral),lane)-.5*lane+jitter*.14);
  return 1.-smoothstep(.056,.437,abs(offset-.78));
 }
 vec3 gritFinish(vec3 c,vec3 n,vec3 eye,vec3 s,float d,float oc,
                 float track,float edge,float fleck,float resurfaced,float snow,float desert){
  float closeUp=1.-smoothstep(14.,61.,d);
  float gloss=pow(clamp(dot(n,normalize(s+eye)),0.,1.),94.);
  float sparkle=smoothstep(.084,.232,fleck);
  float repair=smoothstep(.663,.748,resurfaced+fleck*.28);
  c*=1.-.082*track+closeUp*(.34*fleck-.084*repair);
  c+=vec3(1.,.904,.765)*oc*(.055*track+.19*sparkle*closeUp)*(.14+gloss);
  float drift=smoothstep(.65,1.04,edge+(.52*resurfaced+.95*fleck-.24)*closeUp);
  vec3 dirt=mix(vec3(.56,.467,.329),vec3(.71,.348,.199),desert);
  dirt=mix(dirt,vec3(.56,.71,.88),snow);
  return mix(c,dirt*(.54+.39*oc+fleck),drift*(.53+.36*snow));
 }
 vec3 velvet(vec3 n,vec3 eye,vec3 s,float oc){
  float fiber=1.-clamp(dot(n,eye),0.,1.);
  float back=clamp(.5-.5*dot(s,eye),0.,1.);
  return vec3(.186,.168,.076)*fiber*fiber*(.17+.83*back*back)*oc;
 }
 vec3 groundRelief(sampler2D pattern,vec3 p,vec3 normal,float range){
  if(range>265.)return normal;
  vec3 axis=normal*normal;axis*=axis;
  axis/=max(.0001,axis.x+axis.y+axis.z);
  vec3 turf=texture2D(pattern,p.xz*.852).rgb;
  if(axis.y>.972){
   vec3 grain=vec3(turf.g-.5,0.,turf.b-.5);
   return normalize(normal+grain*.48*(1.-smoothstep(48.,173.,range)));
  }
  vec3 gravel=turf*axis.y+
    texture2D(pattern,p.zy*vec2(.421,.844)).rgb*axis.x+
    texture2D(pattern,p.xy*vec2(.421,.844)).rgb*axis.z;
  vec3 strata=texture2D(pattern,vec2(p.x*.043-p.z*.085,p.y*.319+gravel.b*.083)).rgb;
  float coarse=(strata.g-.5)*.42+(gravel.r-.5)*.65;
  float fine=(gravel.g-.5)*.61+(gravel.b-.5)*.34;
  vec3 grain=vec3(coarse,fine,(strata.r-.5)*.34-(gravel.b-.5)*.55);
  float strength=(1.-smoothstep(65.,250.,range))*(1.36-.51*abs(normal.y));
  return normalize(normal+strength*(grain-normal*dot(normal,grain)));
 }
 float cloudShade(sampler2D pattern,vec3 pos,vec3 sunDir,float seconds){
  vec2 p=pos.xz-sunDir.xz*pos.y/max(.21,sunDir.y);
  p+=vec2(-1.22,.53)*seconds;
  vec2 warp=texture2D(pattern,p*.0063+.119).gb;
  float base=texture2D(pattern,p*.00192+warp*.071).r;
  return smoothstep(.411,.584,base*.77+warp.x*.23);
 }
 // Radial slope for two offset lattices of raindrop impacts.
 vec2 ringSlope(vec2 p,float seconds){
  vec2 tile=floor(p);
  vec3 h=fract(tile.xyx*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  h=fract((h.xxy+h.yzz)*h.zyx);
  vec2 r=fract(p)-.5-(h.xy-.5)*.48;
  float age=fract(h.z+seconds*.96),d=length(r);
  float front=d-age*.24;
  float band=cos(149.*front)*exp(-abs(front)*59.);
  return r/max(.001,d)*band*(1.-smoothstep(.25,1.,age));
 }
`;
