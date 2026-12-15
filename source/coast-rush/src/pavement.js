import {reliefGLSL} from './relief.js';
import {daylightGLSL,surfGLSL} from './atmosphere.js';
import * as T from 'three';
import {U,vec} from './core.js';
import {sunPaths,shadowShader} from './lens.js';
export function weather(id,signs){return {facade:U(signs),mirrorClip:U(new T.Matrix4()),lightClip:U(new T.Matrix4()),puddle:U(null),occlusion:U(null),pass:U(0),texel:U(0),polish:U(0),sun:U(vec(sunPaths[id]).normalize()),driver:U(new T.Vector3()),forward:U(new T.Vector3()),braking:U(0),nitro:U(0)}}
export const streetShader=`
 uniform sampler2D road,atlas,facade,puddle,canopy,detail,plants;uniform vec3 fogCol,eye,aim,sun,driver,forward;uniform float widthOfRoad,rangeEnd,wild,mode,pass,beams,shelter,elapsed,polish,nitro,braking;
 uniform mat4 mirrorClip;
 varying vec2 U;varying vec4 C;varying vec3 P,normalW;
 ${shadowShader}
 ${reliefGLSL}
 ${daylightGLSL}
 ${surfGLSL}
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+31.41);return fract((q.x+q.y)*q.z);}
 float peak(vec3 v){return max(max(v.x,v.y),v.z);}
 vec3 reflection(vec3 v,float noise,float broken,float d){
   vec4 uv4=mirrorClip*vec4(P,1.);vec2 uv=uv4.xy/uv4.w*.5+.5;
   float k=.56+.78*clamp(1.-d/26.,.0,1.);
   float distort=clamp(.63+broken*1.43,.157,1.1)*k;
   uv+=distort*vec2(noise*.026,noise*.152+broken*.029);
   vec2 blur=vec2(.0014,.009)*distort;
   vec3 c=texture2D(puddle,uv).rgb*.34;
   c+=.19*(texture2D(puddle,uv-blur).rgb+texture2D(puddle,uv+blur).rgb);
   c+=.14*(texture2D(puddle,uv+blur*2.7).rgb+texture2D(puddle,uv-blur*2.7).rgb);
   float edge=min(min(uv.x,uv.y),1.-max(uv.x,uv.y));
   return c*smoothstep(-.005,.05,edge)*(1.-smoothstep(44.,145.,d));
 }
 void main(){
  float t=C.a;
  float waterY=mode<.5?-14.:mode<1.5?-49.:-10.;
  if(P.y<waterY-.36)discard;
  vec3 v=cameraPosition-P;float d=max(.001,length(v));v/=d;
  vec3 col=C.rgb;bool night=mode>1.5,dusk=mode>.5&&!night;
  bool mirror=pass>2.5;bool ground=t>.5&&t<1.5;
  if((mirror||pass==1.)&&(ground||t>2.5&&t<3.5))discard;
  if(pass==1.){if(t==27.||t>24.5&&t<26.5&&texture2D(plants,U).a<.46)discard;
   if(t>16.5&&t<17.5&&texture2D(canopy,U).a<.42)discard;
   if(t>1.5&&t<2.5&&texture2D(atlas,U).a<.5)discard;gl_FragColor=vec4(1.);return;}
  if(mirror&&dot(P-eye,vec3(-aim.y*aim.x,1.,-aim.z*aim.y))<-.77)discard;
  vec3 n=normalize(normalW);if(dot(n,v)<0.)n=-n;
  float sky=max(dot(-v,sun),0.);
  float oc=night||pass!=0.?1.:daylight(P);
  if(!night&&pass==0.&&t<24.5)oc*=.73+.27*cloudShade(detail,P,sun,elapsed);
  if((t>17.5&&t<18.5)||(t>21.5&&t<24.5))n=groundRelief(detail,P,n,d);
  float sunFacing=max(dot(n,sun),0.);
  vec3 key=dusk?vec3(1.23,.93,.7):vec3(1.17,1.109,1.);
  vec3 shade=dusk?vec3(.63,.535,.708):vec3(.461,.602,.774);
  bool cape=mode<.5&&wild<.5;
  if(cape){
   key=vec3(1.246,1.158,1.018);
   shade=vec3(.401,.585,.83);
   sunFacing=mix(sunFacing,smoothstep(.155,.555,sunFacing),.32);
  }
  vec3 diffuse=skylight(n,sun,key,oc,float(dusk),float(night));
  if(ground&&pass==2.){
   col=night?vec3(.067,.102,.159):dusk?vec3(.331,.18,.184):vec3(.269,.298,.34);
  }else if(ground){
   vec2 coord=U*14.5;
   float grit=texture2D(road,U*2.05).r-.5;
   float rough=texture2D(road,coord*vec2(.211,.053)).r-.5;
   float water=texture2D(road,coord*vec2(.29,.88)).r-.5;
   float stain=sin(P.z*1.71+sin(P.x*1.982))*sin(P.x*.62+P.z*.3)*.13+sin(P.x*1.2-P.z*.15)*.103;
   float pool=clamp(.46+rough*2.16+stain+water*1.02,0.,1.);
   float streak=texture2D(detail,coord*vec2(.143,.014)).g-.5;
   float mark=tireBand(coord.x,widthOfRoad,streak);
   float edge=smoothstep(5.7,8.3,abs(coord.x));
   vec3 asphalt=night?vec3(.074,.099,.135):dusk?vec3(.304,.252,.285):vec3(.254,.281,.316);
   col=asphalt*(1.04+grit*1.18+rough*1.02+water*.57-.148*mark-edge*.27+streak*(.168+.261*edge));
   if(!night)col*=diffuse;
   float expansion=abs(fract(coord.y/37.84+coord.x*.003)-.5);
   col*=1.-.13*(1.-smoothstep(.00016,.0016+fwidth(expansion),expansion))*(1.-smoothstep(15.,48.,d));
   bool rainy=night&&wild<.5;
   bool icy=night&&wild>.5;
   vec3 nm=roadNormal(road,P,n,d,rainy?pool:mark*.54);
   if(!night){
    float margin=smoothstep(widthOfRoad-1.75,widthOfRoad+.08,abs(coord.x));
    col=gritFinish(col,nm,v,sun,d,oc,mark,margin,grit,rough+.5,0.,wild*mode);
    // Warm strip lights supply indirect illumination in the enclosed bore.
    col+=vec3(.038,.043,.051)*shelter;
   }
   vec2 ripple=vec2(0.);
   if(rainy&&d<32.&&shelter<.99){
    ripple=(ringSlope(P.xz*1.58,elapsed)+ringSlope(P.zx*2.16+.37,elapsed).yx)*pool*(1.-smoothstep(12.,32.,d))*(1.-shelter);
    nm=normalize(nm+vec3(ripple.x,0.,ripple.y)*.089);
    col+=vec3(.071,.128,.173)*length(ripple);
   }
   if(icy){
    float powder=texture2D(detail,coord*vec2(.456,.14)).r;
    float snow=smoothstep(.46,.95,edge+powder*.58-.11*mark);
    col=mix(col,vec3(.31,.437,.588)*(.61+.65*powder),snow*.89);
   }
   float fres=pow(1.-clamp(dot(nm,v),0.,1.),3.5);
   float glossy=pow(max(0.,dot(reflect(-v,nm),sun)),dusk?24.:34.);
   if(!night){col+=mix(vec3(.825,.745,.61),vec3(1.,.51,.18),mode)*oc*glossy*(.349+.89*rough+.108*pool+.24*streak);col+=(dusk?.075:.11)*fres;}
   if(polish>.1&&pass==0.&&d<146.){
    vec3 reflected=reflection(v,(grit*.87+water*.92)*(rainy?1.-.71*pool:1.)+ripple.x*.12+ripple.y*.14,rough-stain,d);
    float refl=night?(.112+.249*pool+.171*fres+.061*streak):dusk?.049+.098*pool+.11*fres:.043+.097*pool+.084*fres;
    if(rainy)col*=1.-.22*pool;
    if(icy)refl*=1.-edge*.88;
    col+=reflected*refl*mix(.89,1.22,pool)*(night?vec3(.99,1.05,1.1):vec3(.91));
   }
   if(night&&wild<.5){
    col+=vec3(.027,.034,.046)*shelter;
    float lamp=pow(.5+.5*cos(coord.y*.15708),8.);float near=exp(-abs(abs(coord.x)-5.3)*.21);
    col+=vec3(.118,.178,.231)*lamp*near;
    col+=mix(vec3(.31,.044,.069),vec3(.0,.226,.318),step(0.,coord.x))*edge*(.25+.7*lamp+.18*sin(P.z*4.));
   }
   if(pass==0.){
    float pulse=pow(.5+.5*cos(coord.y*.7854),3.);
    if(beams>.06)col+=mix(vec3(.044,.074,.119),vec3(.136,.067,.022),dusk?1.:0.)*pulse*beams*(.42+.58*edge);
    vec3 delta=P-driver;float z=dot(delta,forward),x=dot(delta,vec3(-forward.z,0.,forward.x));
    col*=1.-.67*exp(-pow(abs(x)*1.01,4.)-pow(abs(z)*.51,4.));
    if(!night){
      float lightX=dot(sun,vec3(-forward.z,0.,forward.x)),lightZ=dot(sun,forward);
      float across=abs(x+lightX*.59/max(.24,sun.y)),along=abs(z+lightZ*.54/max(.25,sun.y));
      float silhouette=(1.-smoothstep(.89,1.27,across))*(1.-smoothstep(1.88,2.48,along));
      col*=1.-silhouette*oc*(dusk?.35:.417);
    }
    float back=exp(-pow(abs(abs(x)-.715)*1.6,2.)-abs(z+2.58)*1.23);
    col+=vec3(1.,.036,.024)*back*(.052+braking*.19+(night?.23:0.));
    col+=vec3(.013,.56,1.)*exp(-abs(z+3.29)-x*x)*nitro*.52;
    if(night){float halo=exp(-max(0.,abs(z)-1.04)*2.6-abs(abs(x)-1.)*3.6);
     col+=vec3(.0,.37,.52)*halo*.37;}
   }
  }else if(t==28.){
   col=palmSkin(col,U)*diffuse;
  }else if(t>26.5){
   float gravel=texture2D(detail,P.xz*1.17).r;
   float ditch=1.-smoothstep(.013,.24,abs(U.x-.38+.064*gravel));
   col*=diffuse*(.63+.86*gravel-.41*ditch);
  }else if(t>24.5){
   vec4 growth=texture2D(plants,U);
   if(growth.a<.31)discard;
   float tip=mod(U.y,.5)*2.;
   if(t<25.5)col*=growth.rgb*vec3(.57,.65,.86)*(.48+.47*tip);
   else{
    col*=growth.rgb*mix(shade,key,oc)*(.45+.71*tip);
    col+=vec3(.17,.105,.024)*tip*pow(sky,4.)*oc;
   }
  }else if(t>23.5){
   col*=mix(vec3(.194,.328,.546),vec3(.879,.937,.99),clamp(.32+.58*n.y+.36*sunFacing,.0,1.));
   vec3 frost=texture2D(detail,P.xz*.57+P.y*.11).rgb;
   vec3 grain=normalize(n+vec3(frost.g-.5,0.,frost.r-.5)*.54);
   col*=.92+.17*frost.b;
   col+=vec3(.0,.066,.056)*smoothstep(.4,.9,n.y);
   col+=vec3(.49,.72,1.)*smoothstep(.6,.82,frost.g)*pow(max(0.,dot(reflect(-v,grain),sun)),18.);
  }else if(t>22.5){
   float stratum=P.y*1.9+.61*sin(P.x*.34)+.25*sin(P.z*.78);
   vec3 rock=texture2D(detail,vec2(P.x*.075+P.z*.103,P.y*.21)).rgb;
   vec3 grit=texture2D(detail,P.xz*.23+rock.rb*.17).rgb;
   float slope=clamp(1.-n.y,0.,1.);
   float weather=.5+.5*sin(stratum+rock.b*2.7+grit.g*1.9);
   vec3 stone=mix(vec3(.28,.31,.29),vec3(.59,.53,.42),rock.r*.68+grit.b*.32);
   vec3 moss=mix(vec3(.16,.27,.12),vec3(.38,.48,.2),grit.g);
   col*=diffuse*(.73+.28*rock.g+.2*grit.r+.086*sin(stratum)+.042*cos(stratum*3.6));
   col=mix(col,stone*diffuse,.39+.34*slope);
   col=mix(col,moss*diffuse,smoothstep(.45,.86,1.-slope)*.2*(1.-weather));
   col+=vec3(.073,.053,.062)*(1.-sunFacing)+vec3(.05,.037,.018)*weather*slope;
  }else if(t>21.5){
   vec3 soil=texture2D(detail,P.xz*.043).rgb;
   float rows=sin(.63*P.x+P.z*.29+1.3*sin(.125*P.z));
   float band=smoothstep(.12,.63,soil.r+.21*rows);
   vec3 flowers=mix(vec3(.32,.189,.568),vec3(.797,.61,.925),soil.g*.67+.24*rows);
   float slope=clamp(1.-n.y,0.,1.);
   vec3 loam=mix(vec3(.25,.2,.14),vec3(.54,.39,.22),soil.r*.73+soil.b*.27);
   col=mix(col,loam,smoothstep(.34,.92,slope)*.23);
   col=mix(col,flowers,band*.87)*diffuse*(.68+.64*soil.b)+velvet(n,v,sun,oc)*(.58+.42*band);
  }else if(t>20.5){
   col*=.89+.13*oc;
  }else if(t>19.5){
   vec2 wall=vec2(P.x*.123+P.z*.087,P.y*.18);
   vec3 cement=texture2D(detail,wall).rgb;
   col*=diffuse*(.85+.23*cement.r+.132*(cement.g-.5));
  }else if(t>18.5){
   float surf=texture2D(road,U*vec2(.52,.87)+vec2(elapsed*.031,.093*elapsed)).r;
   float froth=texture2D(detail,P.xz*vec2(.28,.49)+elapsed*vec2(.154,.06)).g;
   float depth=U.y>=6.?(U.y-6.)*1.41:max(.0,.51+waterY-P.y);
   float foam=swash(P.xz,depth,.39*surf+.61*froth,elapsed*1.53);
   vec3 lagoon=coastalWater(vec3(.014,.498,.715),vec3(.112,.808,.752),depth,abs(v.y));
   lagoon+=vec3(.14,.248,.19)*lightNet(P.xz,elapsed,d)*exp(-depth);
   float wash=smoothstep(.34,.83,.51*surf+.49*froth);
   vec3 base=U.y>=6.?lagoon:col*vec3(.62,.91,.94);
   col=mix(base,vec3(1.08,1.16,1.22),clamp(foam+wash*(.13+.65*exp(-depth)),0.,1.));
  }else if(t>17.5){
   vec2 coord=vec2(P.z+P.x*.63,P.y+.15*P.x-.063*P.z);
   vec3 rock=texture2D(detail,coord*vec2(.064,.113)).rgb;
   vec3 grit=texture2D(detail,coord*.41).rgb;
   float seam=sin(P.y*2.46+.85*sin(P.z*.55)+.68*sin(P.x*.92)+4.*rock.r);
   col*=diffuse*(.81+.29*rock.r+.19*(rock.g-rock.b)+.055*seam+.16*(grit.r+grit.g-1.));
   vec3 rough=normalize(n+.36*(grit-.5));
   col*=1.+.42*(dot(sun,rough)-dot(sun,n));
   float turf=smoothstep(.29,.78,rough.y+.26*(rock.g-.5))*smoothstep(waterY+2.,waterY+8.,P.y);
   vec3 loam=mix(vec3(.261,.184,.119),vec3(.414,.337,.221),grit.g);
   vec3 grass=mode<.5?vec3(.176,.421,.187):vec3(.597,.242,.094);
   col=mix(col,mix(loam,grass,smoothstep(.22,.79,rock.r+.21*rough.y))*diffuse*(.77+.51*grit.g),turf*.68);
   col+=velvet(n,v,sun,oc)*turf;
   float wash=waterY+.41+.29*sin(P.x*.54+P.z*.82+elapsed*1.86)+.43*(grit.b-.5);
   float wet=1.-smoothstep(wash,wash+.81,P.y);
   col*=1.-.45*wet;
   col+=wet*(.18+.37*grit.r)*pow(max(0.,dot(reflect(-v,rough),sun)),40.)*key*oc;
   col+=vec3(.052,.123,.15)*wet*pow(1.-abs(dot(rough,v)),3.);
   col=mix(col,vec3(.097,.49,.51),.67*(1.-smoothstep(waterY,waterY+4.5,P.y)));
   col+=vec3(.72,.861,.89)*(1.-smoothstep(.037,.29,abs(P.y-wash)))*smoothstep(.32,.64,grit.r);
  }else if(t>16.5){
   vec4 spray=texture2D(canopy,U);
   if(spray.a<mix(.38,.294,smoothstep(38.,169.,d)))discard;
   vec3 pigment=spray.rgb;
   float backlight=pow(sky,5.);
   vec3 rim=dusk?vec3(1.,.38,.045):vec3(.68,.56,.125);
   float edge=1.-smoothstep(.43,.96,spray.a);
   float level=mod(U.y,.5)*2.;
   col*=pigment*mix(shade,key,.37+.63*oc)*(.81+.28*level);
   col+=rim*(.066+backlight*.72)*(.53+edge)*oc*peak(pigment);
  }else if(t>12.5){
   if(t>14.5&&t<15.5)col*=1.8;
   else{vec3 raw=texture2D(facade,U).rgb;float l=peak(raw);
    if(t<13.5)col=raw*(.628+.61*smoothstep(.4,.96,l))*C.rgb;
    else if(t<14.5)col=(raw*raw*.59+raw*.73)*mix(1.1,1.58,smoothstep(.59,.999,l));
    else col=raw*(.617+.75*smoothstep(.39,1.,l));
   }
  }else if(t>1.5&&t<2.5){
   vec4 art=texture2D(atlas,U);if(art.a<.395||U.y>.75&&d<3.4&&pass==0.)discard;col*=art.rgb;
   bool leaves=U.y>.75;
   if(leaves){
    float bias=.21+.77*oc;
    col*=mix(shade,key,bias);
    col+=(dusk?vec3(.85,.302,.043):vec3(.21,.26,.054))*pow(sky,4.)*oc*peak(art.rgb);
    col*=1.-.14*pow(.5+.5*sin(P.y*5.+sin(P.x*1.9)*sin(P.z*3.4)),2.);
   }else if(night){col*=.76+.45*smoothstep(.53,.98,peak(art.rgb));if(U.x<.25&&U.y>.5)col*=1.49;}
   else col*=mix(diffuse,key,.24);
  }else{
   if(t>2.5&&t<3.5){col+=(texture2D(road,U).r-.5)*.37;
    if(abs(n.y)<.35&&mode==0.&&P.y<eye.y-1.){
      float rock=texture2D(road,vec2(P.x*.027+P.z*.067,P.y*.098)).r;
      col*=.74+.47*rock+.127*sin(P.y*1.5+sin(P.x*.13))+sin(P.z*.53)*.063;
      col=mix(col,vec3(.235,.622,.672),.64*(1.-smoothstep(waterY,waterY+7.,P.y)));
    }}
   if(night){float l=peak(col);col*=l>.89?(1.23+.26*(1.-min(col.g,col.b))):l>.62?1.:.771;
    if(l<.51)col+=vec3(.008,.024,.04)*(.5+.5*sin(P.y*2.+P.z*.35));
   }else{
    col*=diffuse;
    if(dusk&&C.g>.55&&C.r>.87)col+=vec3(.52,.21,.036);
    if(t==0.&&d<46.)col+=vec3(.053,.057,.066)*pow(max(0.,dot(reflect(-v,n),sun)),19.)*oc;
   }
  }
  if(beams>.01&&pass==0.){
   vec3 p=P-driver;float a=dot(forward,p),r=length(p-forward*a);
   float cone=smoothstep(1.9,4.1,a)*(1.-smoothstep(7.,48.,a))*(1.-smoothstep(.84+a*.148,2.21+a*.31,r));
   col+=vec3(.166,.225,.274)*beams*cone;
  }
  // Keep the entire scene in the same air. The sky light tints the haze,
  // never adds to it, and never falls through into moonlit materials.
  if(cape){
   float green=smoothstep(.023,.21,col.g-max(col.r,col.b));
   col*=mix(vec3(1.),vec3(.953,1.054,1.067),green);
  }
  col=aerial(col,P,d,sky,fogCol,float(dusk),float(night));
  if(d>rangeEnd-94.){
   float coverage=fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)));
   if(coverage<smoothstep(rangeEnd-94.,rangeEnd,d))discard;
  }
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
 }`;
