import * as T from 'three';
import {shadowShader} from './lens.js';
// Vehicle finish & markings. Texture coordinates are shared by the high and low detail shells.
import {TAU,canvas,tex,shader,vec,U} from './core.js';
const atlases=[];
export function markings(id){
 if(atlases[id])return atlases[id];
 const name=['KESTREL','VELA','RONIN','MARLIN','KAEDE','PRISM','LINDEN','BISON','LYRA'][id],number=['27','04','08','06','05','77','09','42','01'][id];
 const sheet=canvas(1536,1024,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';
  const font=(text,x,y,sz,color,width,style='900',family='Arial')=>{c.font=`${style} ${sz}px ${family}, sans-serif`;c.fillStyle=color;c.fillText(text,x,y,width)};
  // two-row, stamped vanity plate with reflective surround and mounting screws
  c.fillStyle='#eae5d4';c.fillRect(0,0,512,256);c.fillStyle='#151e30';c.fillRect(7,7,498,242);
  c.fillStyle='#31425c';c.fillRect(12,12,488,52);font('海   岬     /     C O A S T',256,39,32,'#eee9d6',325);
  font(['86 - 27','51 - 04','09 - 08','30 - 06','41 - 05','00 - 77','21 - 09','97 - 42','68 - 01'][id],256,154,160,'#fff4d0',444,'900','Bahnschrift');
  for(const x of [39,473])for(const y of [38,221]){c.fillStyle='#8397a4';c.beginPath();c.arc(x,y,6,0,TAU);c.fill()}
  // letter-spaced flush chrome marque & signature on tail assembly and wing
  font([...name].join('  '),1024,82,102,'#ffffff',989,'italic 1000');
  font('C O A S T    R U S H',1024,197,94,'#edf6ff',980,'italic 1000');
  c.save();c.translate(262,462);c.transform(1,0,-.21,1,0,0);c.strokeStyle='#0b1225';c.lineWidth=22;
  c.font='900 378px Impact, Arial Black, sans-serif';c.strokeText(number,2,7,398);c.fillStyle='#fffef1';c.fillText(number,0,5,398);c.restore();
  font('C R    /    R A C I N G',260,654,39,'#ffffff',416,'italic 900');
  // A little technical typography for the glass, skirts, and tire sidewalls.
  font('COAST',778,365,142,'#ffffff',487,'italic 1000','Arial Black');font('RUSH',1254,365,142,'#ffe130',437,'italic 1000','Arial Black');
  font('V E C T O R   /   '+['G T  -  R S','S  -  4','X  -  8','G  -  6','R S  -  5','E  -  X','G T  -  9','X R','L M  -  1'][id],1024,492,80,'#ffffff',934,'italic 900');
  font('A P E X   •   2 9 5  /  3 0   Z R 2 0',1024,621,50,'#dae5ff',962,'900');
  font('APEX',263,803,151,'#d6d7ca',476,'italic 900','Arial Black');
  font('P R O    T O U R I N G',1024,807,79,'#dee2df',942,'italic 900');
  font('C O A S T     /     P E R F O R M A N C E',768,948,88,'#ffffff',1481,'italic 900');
 });
 const a=tex(sheet,8);a.shared=true;atlases[id]=a;return a
}
const blocks=[[2,2,509,253],[517,10,1530,145],[518,149,1530,254],[5,261,509,690],[518,273,1531,445],[522,449,1530,544],[522,573,1524,672],[6,710,503,880],[524,720,1525,869],[6,891,1531,1015]];
export function uvFor(index,u,v){let [x,y,X,Y]=blocks[index];return [(x+(X-x)*u)/1536,1-(y+(Y-y)*(1-v))/1024]}
export function carMaterial(sky,id,color,stripe){
 return shader({studio:U(null),probeAt:U(new T.Vector3()),occlusion:U(null),lightClip:U(new T.Matrix4()),texel:U(0),sceneID:U(0),sun:U(new T.Vector3()),pan:U(sky),tone:U(vec(color)),stripe:U(stripe),style:U(id),decals:U(markings(id)),night:U(0),brake:U(0),tunnel:U(0),boost:U(0),lift:U(0),echo:U(0)},`
 attribute vec4 color;attribute float wing;uniform float lift; varying vec4 C;varying vec3 N,V,L,localN;varying vec2 vUv;
 void main(){C=color;L=position;vUv=uv;vec3 point=position;point.y+=wing*lift;vec4 w=modelMatrix*vec4(point,1.);V=cameraPosition-w.xyz;N=mat3(modelMatrix)*normal;localN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
 `${shadowShader}
 uniform samplerCube studio;uniform vec3 probeAt,sun;uniform float sceneID;
 uniform sampler2D pan,decals;uniform vec3 tone;uniform float stripe,style,night,brake,boost,tunnel,echo;
 varying vec4 C;varying vec3 N,V,L,localN;varying vec2 vUv;
 vec3 skyAt(vec3 r){return texture2D(pan,vec2(atan(r.x,-r.z)*.159155,.14444+asin(clamp(r.y,.002,.999))*.63662)).rgb;}
 float band(float v,float c,float w,float feather){return 1.-smoothstep(w,w+feather,abs(v-c));}
 float weave(vec2 p){float cell=sin((p.x+p.y)*213.)*sin((p.y-p.x)*352.);return cell*(1.-smoothstep(.002,.009,length(fwidth(p))));}
 void main(){
   vec3 v=normalize(V),n=normalize(N);n*=dot(v,n)<0.?-1.:1.;vec3 r=reflect(-v,n);
   if(style==5.&&abs(L.x)>.72&&L.y<.765&&L.y>.05&&length(vec2(abs(L.z+.0085)-1.3745,max(0.,L.y-.369)))<.391)discard;
   float t=C.a,view=clamp(dot(v,n),0.,1.),fres=pow(1.-view,3.1);
   vec3 pos=cameraPosition-V;
   float shade=night>.88?1.:daylight(pos);
   float key=clamp(dot(n,sun),0.,1.);
   float shine=max(dot(r,sun),0.),h=r.y;float fx=abs(L.x);float fSky=smoothstep(-.06,.11,h);
   vec3 col=C.rgb;
   if(t>.5&&t<3.5||t>7.5&&t<8.5){
    vec3 sky=skyAt(r);
    float k=atan(r.x,-r.z),line=band(h,.046+.018*sin(11.*k),.012,.035);
    float land=smoothstep(.37,.84,sin(k*8.+L.x*.5))*band(h,.105,.063,.036);
    vec3 env=mix(vec3(.053,.065,.115)+vec3(.061)*band(h,-.36,.075,.12),sky*(1.-.47*land),fSky);
    env+=vec3(.74,.82,.82)*(line*.56+band(h,-.128,.018,.023)*.36);
    env=mix(env,vec3(.12,.165,.27)+vec3(.48,.61,.89)*band(h,.51,.021,.059),tunnel*.9);
    // A locally captured lighting probe reflects nearby trees, shops and street lamps.
    vec3 dir=r+clamp(pos-probeAt,vec3(-3.),vec3(3.))*.091;
    vec3 real=textureLod(studio,dir,t<1.5?1.64:t<2.5?.81:1.2).rgb;
    env=mix(env,real,.62+.32*night);
    float sunGloss=(1.52*pow(shine,148.)+.29*pow(shine,18.))*shade;
    vec3 clear=env*(.07+.48*fres)+vec3(1.,.93,.75)*sunGloss*(1.-.76*night);
    if(t<1.5){
      vec3 base=tone*C.rgb;
      if(stripe>.5&&stripe<2.5&&fx<.27&&L.y>.55&&abs(localN.x)<.42&&(fx<.198||fx>.233))base=stripe>1.5?vec3(.065,.083,.113):vec3(.98,.98,.955);
      if(stripe>2.5&&style==6.){
        if(fx<.166||L.y<.216)base=vec3(.992,.926,.686);
        if(abs(fx-.192)<.012||abs(L.y-.243)<.013)base=vec3(.163,.158,.14);
       }else if(stripe>2.5&&style==7.){
        float mark=L.z+L.y*1.17;
        if(L.y>1.34||L.y<.274||abs(mark-.97)<.36)base=vec3(.089,.108,.125);
        if(abs(mark-.51)<.072||abs(fx-.54)<.059)base=vec3(.964,.189,.042);
       }else if(stripe>2.5&&style==8.){
        if(fx<.284||L.y<.26)base=vec3(.039,.082,.139);
        if(abs(fx-.314)<.044||abs(L.y-.319)<.021)base=vec3(.17,.89,.84);
       }else if(stripe>2.5&&style==5.){
         if(abs(L.x)<.011&&L.y>.56)base*=.14;
      }else if(stripe>2.5&&style>3.5){
         float cut=L.z-L.y*1.44;
         if((cut>-.39&&cut<.039&&L.y<1.19)||L.y<.254||L.y>1.33||L.z<-.88&&fx<.338)base=vec3(.92,.102,.036);
         if(cut>.089&&cut<.158||L.z<-.88&&abs(fx-.391)<.027)base=vec3(.99,.56,.065);
         if(cut>.187&&cut<.26&&L.y<1.1)base=vec3(.035,.053,.105);
      }else if(stripe>2.5&&style>2.5){
         if(fx<.19&&abs(localN.x)<.38||L.y<.221)base=vec3(.014,.135,.32);
         if(abs(fx-.24)<.021||abs(L.y-.265)<.017&&fx>.69)base=vec3(1.,.53,.113);
      }else if(stripe>2.5){
       if(abs(localN.x)>.55&&L.y<.895&&abs(L.z)<1.81){
        float z=L.z-1.05*L.y;
        if(z>-.05&&z<.095||z>.21&&z<.274||L.y<.245+.052*(L.z+.91)&&abs(L.z)<.93)base*=vec3(.27,.27,.31);
        if(z>.113&&z<.173||band(L.y-.052*L.z,.318,.007,.002)>.5&&L.z<.35)base=vec3(1.,.89,.55);
       }
       if(abs(localN.x)<.49&&L.y>.5&&L.z<-.92){float x=fx+L.z*.066;if(x<.195)base=vec3(.052,.062,.082);else if(x<.215)base=vec3(.96,.932,.802);}
       if(L.y>1.13&&abs(localN.y)>.79&&L.z<1.35)base=vec3(.055,.074,.116);
      }
      float hlight=smoothstep(-.1,.9,n.y);
      float diffuse=.51+.29*key+.23*hlight+.145*fSky+.12*smoothstep(.14,.41,L.y);
      col=base*diffuse+clear+vec3(.014,.012,.024);
      col+=base*.22*band(h,.03,.031,.053)+vec3(.12,.134,.143)*band(h,.37,.028,.13);
      col+=vec3(.22,.27,.31)*pow(1.-view,5.);
      col*=.78+.22*smoothstep(.11,.48,L.y);col*=1.-smoothstep(.09,.49,-n.y)*.33;
      col+=vec3(.26,.096,.31)*night*band(h,.25,.018,.09);
      if(L.z>1.93&&L.y<.95)col+=vec3(.27,.018,.014)*exp(-abs(L.y-.68)*10.)*(night+tunnel+brake)*.62;
      col=mix(col,vec3(1.)-exp(-1.04*col),.43*smoothstep(2.15,2.9,dot(base,vec3(1.))));
      col+=real*(.056+fres*.126);
      if(style==3.&&L.y>.58)col*=vec3(.746,.822,.865);
      if(sceneID<.5){
       float side=1.-smoothstep(.08,.8,n.y);
       float rim=band(r.y,.094,.008,.046);
       vec3 pearl=vec3(.759,.862,.969)+.156*n.y;
       col=mix(col*pearl,real,.109+.161*fres+.083*side);
       col+=vec3(.43,.61,.76)*rim*.249+vec3(.54,.48,.341)*shade*pow(shine,176.)*.32;
       col+=vec3(.071,.111,.125)*side*band(r.y,-.29,.031,.071);
      }
      if(style==4.&&L.y>.55)col*=vec3(1.,.91,.832);
      if(sceneID>1.5||tunnel>.5){
       float neo=(style==5.||style==8.)?1.:0.;
       vec3 film=base*(.405+.155*key+.16*n.y)+real*(.24+.41*fres)+env*.072;
       film+=pow(max(0.,1.-view),3.)*vec3(.21,.46,.54);
       film+=vec3(.11,.65,.89)*band(h,.22,.008,.056)*(.4+.49*neo);
       film+=vec3(1.,.42,.195)*band(h,.58,.008,.065)*.34;
       film+=vec3(.034,.183,.266)*smoothstep(.68,.98,n.y)*(.218+.19*neo);
       if(neo>.5){
        film+=vec3(.018,.052,.064)*smoothstep(.21,.67,n.y)+vec3(.237,.078,.036)*band(h,-.35,.092,.153);
        film+=vec3(.03,.61,.85)*pow(1.-view,6.8)*.492;
        if(L.z< -1.35&&n.y>.14)film*=.54;
        film+=vec3(.11,.654,.8)*band(dot(n,normalize(vec3(-.56,.9,.21))),.948,.005,.037)*.37;
        film+=vec3(.64,.17,.068)*max(0.,real.r-real.b*.91)*.69;
       }
       col=mix(col,film,night>.8?1.:.7);
      }
    }else if(t<2.5){
      col=(vec3(.012,.027,.061)+env*(.20+.51*fres+.1*smoothstep(.84,1.43,L.y)))*C.rgb;
      col+=vec3(.07,.13,.2)*smoothstep(.84,1.39,L.y)+vec3(.55)*sunGloss;
      if(night>.85)col=vec3(.006,.017,.04)+real*(.32+.38*fres)+vec3(.02,.51,.74)*pow(1.-view,3.);
    }else if(t<3.5){col=C.rgb*(.28+.14*key+.22*n.y+fSky*.33)+env*.52+vec3(sunGloss+.16*fres);}
    else {vec2 a=L.xz;if(abs(localN.x)>.66)a=L.yz;else if(abs(localN.z)>.66)a=L.xy;
      col=C.rgb*(.48+.28*n.y+key*.25)+env*(.079+fres*.24)+vec3(.021*weave(a)+sunGloss*.35);
    }
   } else if(t<.5)col*=.89+.24*key+.07*n.y;
   else if(t<4.5){col*=1.48+brake*.91;col.gb+=brake*vec2(.21,.129);}
   else if(t<5.5||t>9.5&&t<10.5){if(t>9.5&&stripe<2.5)discard;vec4 mark=texture2D(decals,vUv);if(mark.a<.5)discard;col=mark.rgb*C.rgb;}
   else if(t<6.5){if(boost<.01)discard;col=mix(vec3(.049,.17,.96),vec3(.67,1.,1.),smoothstep(.0,.81,vUv.y));}
   else if(t>8.5&&t<9.5){vec2 uv=(abs(localN.x)>.65?L.zy:L.xy)*vec2(42.,54.);uv.x+=.5*mod(floor(uv.y),2.);
    vec2 xy=abs(fract(uv)-.5);float hole=max(xy.x,.59*xy.x+xy.y);col=mix(vec3(.021,.027,.046),C.rgb,smoothstep(.356,.47,hole)*(1.-smoothstep(.14,.7,length(fwidth(uv)))));}
   if(t>10.5&&t<11.5)col=C.rgb*(2.37+boost*.79);
   if(t>10.5&&style==5.&&stripe>2.5&&abs(L.x)>.92&&abs(L.z)<.967)col*=1.+.31*sin(L.z*7.+L.y*9.);
   if(t>10.5&&style==5.&&stripe<2.5&&L.y>.125&&L.y<.6&&abs(L.z)<.87&&abs(L.x)>.89)discard;
   if(t>10.5&&style==5.&&abs(L.z)<.9&&L.y>.124&&L.y<.602&&abs(L.x)>.88)col*=.78;
   if(t>11.5&&t<12.5)col=C.rgb*(1.51+.23*boost);
   if(t>6.5&&t<7.5)col*=1.56;
   if(t<3.5||t>4.5&&t<5.5||t>7.5&&t<10.5){
    if(sceneID<1.5){col*=mix(vec3(.48,.611,.77),sceneID>.5?vec3(1.18,.94,.73):vec3(1.06,1.026,1.),.27+.73*shade);
     if(sceneID>.5)col+=vec3(.76,.313,.083)*pow(1.-view,3.6)*shade*.67;}
    col*=mix(vec3(1.),vec3(.86,.91,1.),night)*mix(vec3(1.),vec3(.61,.65,.79),tunnel);
    col+=vec3(.035,.225,.65)*boost*max(0.,n.z)*(1.-smoothstep(.13,.57,L.y));
   }
   if(echo>.5){if(mod(gl_FragCoord.y,4.)<1.65)discard;col=mix(col,vec3(.12,.94,1.),.57);}
   gl_FragColor=vec4(col,echo>.5?.48:1.);
 }`)
}
