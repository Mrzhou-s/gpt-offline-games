import {atmosphereGLSL,wavesGLSL,skyBands} from './atmosphere.js';
import * as T from 'three';
import {U,shader,canvas} from './core.js';
// A full longitude revolution is exactly one texture repeat. Wrap the
// derivative, never the coordinate used for trilinear filtering.
export const longitude=`
 vec2 periodicDelta(vec2 delta){
  delta.x-=floor(delta.x+.5);
  return delta;
 }
 vec3 pano(sampler2D mapTex,vec2 uv){
  return textureGrad(mapTex,uv,periodicDelta(dFdx(uv)),periodicDelta(dFdy(uv))).rgb;
 }`;
const skyUrls=[__SKY0__,__SKY1__,__SKY2__,__WILD0__,__WILD1__,__WILD2__];
export async function loadSky(id,max){
 const img=new Image();img.src=skyUrls[id];await img.decode();
 const src=img.width>max?canvas(max,max/4,c=>c.drawImage(img,0,0,max,max/4)):img;
 const t=new T.Texture(src);t.wrapS=T.RepeatWrapping;t.needsUpdate=true;t.shared=true;
 Object.assign(t.userData,skyBands(src));return t
}
export function makeSky(pan,id,wild=false){let g=new T.Group();const mat=shader({wild:U(+wild),pan:U(pan),time:U(0),type:U(id),sea:U([-14,-49,-10][id])},`
  varying vec3 ray;
  void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,`
  uniform sampler2D pan;uniform float sea,time,type,wild;varying vec3 ray;
  float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
  float wav(vec2 p){vec2 f=fract(p),u=f*f*(3.-2.*f),i=floor(p);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
  ${longitude}
  ${atmosphereGLSL}
  ${wavesGLSL}
  void main(){vec3 d=normalize(ray);float a=atan(d.x,-d.z)*.15915494,y=asin(clamp(d.y,-1.,1.))*.63661977;
    vec2 skyUV=vec2(a,.14444+y);
    if(wild>.5&&type>1.5){
     skyUV.x+=.004*sin(18.8495559*a+time*.16)*smoothstep(.08,.32,y);
    }
    bool cape=type<.5&&wild<.5;
    // Raise the summer cloud towers, keeping the skyline at its true height.
    if(cape)skyUV.y-=.145*max(0.,y-.042)*smoothstep(.02,.19,y);
    vec3 col=pano(pan,skyUV);
    if(cape){
     float cloud=smoothstep(.02,.76,col.r-.17*col.b);
     float high=smoothstep(.0,.44,d.y);
     vec3 blue=mix(vec3(.14,.72,.99),vec3(.054,.247,.766),high);
     vec3 sky=mix(col,blue,.36+.13*high);
     float l=dot(col,vec3(.28,.56,.16));
     vec3 cumulus=mix(vec3(.39,.59,.861),vec3(1.057,1.031,.982),smoothstep(.49,1.,l));
     cumulus=mix(col,cumulus,.57)+vec3(.059,.048,.035)*smoothstep(.89,.99,l);
     col=mix(col,mix(sky,cumulus,cloud),smoothstep(.014,.097,d.y));
     float horizon=1.-smoothstep(.004,.108,abs(d.y-.021));
     col=mix(col,vec3(.535,.818,.993),.17*horizon);
     // A narrow, tapered contrail high above the race line.
     float lon=fract(a+.5)-.5;
     float line=abs(y-.222-.58*lon);
     float width=.00072+fwidth(line);
     col+=vec3(.46,.48,.47)*(1.-smoothstep(0.,width,line))*
          smoothstep(-.208,-.045,lon)*(1.-smoothstep(.121,.264,lon))*(1.-cloud);
    }
    // A small contrast lift for distant ridges in the panorama only.
    float ridge=(1.-smoothstep(.062,.255,d.y))*smoothstep(-.007,.018,d.y);
    if(type<1.5){
     float l=dot(col,vec3(.24,.63,.13));
     col+=ridge*((col-.62)*.116+(col-l)*.09);
    }
    vec3 solar=normalize(type<.5?vec3(.788,.344,-.616):type<1.5?vec3(-.225,.212,-.974):vec3(.47,.64,-.87));
    col=cloudLight(col,d,solar,time,float(type>.5&&type<1.5),float(type>1.5),wild);
    if(d.y<-.005){float dist=(sea-cameraPosition.y)/d.y;vec2 p=cameraPosition.xz+d.xz*dist;
     vec2 uv=vec2(p.x*.62+p.y*.78,p.y*.62-p.x*.78);uv.y+=1.8*sin(uv.x*.144)+.46*sin(uv.x*.43+time*.45);
     float n=wav(uv*vec2(.32,.82)+vec2(time*.17,time*.9))*.49+wav(uv*vec2(.051,.28)-time*.39)*.31+.20*wav(uv*.037);
     float glit=pow(max(0.,dot(normalize(d.xz),type<.5?vec2(.788,-.616):type<1.5?vec2(-.225,-.974):vec2(.53,-.848))),28.);
     float sh=clamp(-d.y*3.4,0.,1.);vec3 water=type<.5?mix(vec3(.072,.586,.766),vec3(.012,.265,.48),sh):type<1.5?mix(vec3(.726,.391,.49),vec3(.25,.17,.44),sh):mix(vec3(.114,.149,.358),vec3(.026,.07,.21),sh);
     float k=clamp(1.2-dist/2000.,0.,1.);water+=vec3(.08,.37,.39)*(n-.43)*k+smoothstep(.71,.75,n)*.31*k+vec3(1.,.84,.65)*(.33+glit)*smoothstep(.86-glit*.48,.89-glit*.41,n)*k*(type<.5?.21:1.);
     if(type<.5){
      if(cape){
       water=mix(water,vec3(.025,.458,.814),.31);
       float fleck=smoothstep(.645,.806,n)*smoothstep(.07,.32,-d.y);
       water+=vec3(.81,.98,1.14)*fleck*(.43+glit)*k;
      }
      float reef=wav(p*.0162+vec2(time*.016,0.));
      float swell=wav(uv*vec2(.028,.23)+vec2(.051,.4)*time);
      water=mix(water,vec3(.038,.812,.75),smoothstep(.22,.81,.34*reef+sh*.68)*(.36+.34*swell));
      float shaft=pow(glit,3.84)*exp(-abs(.184+d.y)*3.77);
      water+=vec3(.74,.704,.54)*shaft*smoothstep(.67-.092*shaft,.79-.08*shaft,n)*k;
      water+=vec3(.68,.87,.91)*smoothstep(.72,.797,swell)*smoothstep(.55,.73,n)*k;
     }else water+=pow(glit,2.)*vec3(.36,.26,.12)*smoothstep(.62,.74,n);
     if(type>1.5){
      float ripple=(n-.5)*.032;
      vec2 horizon=vec2(a+ripple*.29,.152+min(.084,-d.y*.43)+ripple);
      vec3 city=pano(pan,horizon);
      float shaft=pow(max(0.,sin(142.*a+1.59*n)),12.);
      vec3 electric=mix(vec3(.14,.46,.72),vec3(.74,.115,.36),.5+.5*sin(124.*a));
      water=mix(water,city,.29)+electric*shaft*(.12+.82*smoothstep(.51,.78,n));
     }
     if(wild>.5&&type>1.5){
      vec2 lake=vec2(a+(n-.5)*.016,.14444-y+(n-.44)*.042);
      water=mix(vec3(.014,.083,.14),pano(pan,lake),.68)+vec3(.07,.16,.16)*(n-.5);
     }
     vec3 normalSea=surfaceWave(p,time,dist,1.);
     vec3 reflection=reflect(d,normalSea);
     float fresnel=.053+.847*pow(1.-clamp(dot(-d,normalSea),0.,1.),4.);
     vec2 refUv=vec2(atan(reflection.x,-reflection.z)*.15915494,.14444+.63661977*asin(clamp(reflection.y,.012,.98)));
     vec3 reflectedSky=pano(pan,refUv);
     vec3 sunTint=type<.5?vec3(1.75,1.55,1.27):type<1.5?vec3(1.86,.837,.284):vec3(.324,.696,.97);
     water=mix(water,reflectedSky,(.14+.47*fresnel)*(type>1.5?.46:1.));
     water+=glimmer(-d,solar,normalSea,1.76,sunTint);
     if(cape){
      float surf=cirrus(p*.053+vec2(.103,.031)*time);
      float foam=smoothstep(.57,.84,surf+.35*(normalSea.z-.03));
      // The open sea is ray-projected. A continuous shoal field meets
      // the geometric shelf and fades into the sky reflection offshore.
      float bank=wav(p*.011+vec2(12.7,4.6))+.16*surf;
      float depth=mix(7.,.74,smoothstep(.34,.96,bank)*k);
      vec3 shelf=vec3(.045,.917,.893)+vec3(.25,.27,.17)*lightNet(p,time,dist);
      water=coastalWater(water,shelf,depth,abs(d.y));
      water=mix(water,vec3(.153,.915,.841),.24*foam);
      water+=vec3(1.31,1.37,1.34)*smoothstep(.69,.828,n+.27*normalSea.x)*foam*k;
     }
     col=mix(col,water,smoothstep(.006,.052,-d.y));}
    if(type>1.5){
     col*=wild>.5?vec3(.87,.955,.99):vec3(.55,.68,.84);col+=vec3(.018,.038,.051);float moon=max(0.,dot(d,normalize(vec3(.507,.292,-.811))));col+=vec3(.41,.67,.83)*pow(moon,177.)*(wild>.5?.58:1.);
     if(wild>.5){
      float p=fract(time*.081),cx=.13-.25*p,cy=.37-.29*p;
      float trail=abs(y-cy-(a-cx)*1.16);
      col+=vec3(.47,.93,1.1)*exp(-trail*840.)*exp(-abs(a-cx)*46.)*smoothstep(-.002,.001,a-cx)*sin(p*3.14159);
     }
    }else{
     float sun=max(0.,dot(d,solar));
     col+=mix(vec3(.922,.838,.592),vec3(1.12,.67,.19),type)*(pow(sun,110.)*.14+pow(sun,530.)*.39+pow(sun,2014.)*1.78);
     if(cape){
      float halo=pow(sun,32.);
      col+=vec3(.062,.045,.038)*halo+vec3(.35,.4,.42)*pow(sun,760.);
     }
     if(type>.5)col=mix(col,vec3(.975,.45,.25),.07);
    }
    gl_FragColor=vec4(col,1.);}`,{depthWrite:false,depthTest:true});
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),mat);sky.layers.enable(1);sky.renderOrder=1e3;sky.frustumCulled=false;g.add(sky);
 return {g,update(t){mat.uniforms.time.value=t}}
}
