#version 300 es
precision highp float;

uniform float clock;
uniform bool droplet;
uniform sampler2D lettering,whaleMap,dragonMap,clouds;
in vec2 uv;
out vec4 color;

const float TAU=6.283185307;
const vec3 honey=vec3(1.,.68,.27);
const vec3 ice=vec3(.26,.88,1.);
const vec2 aspect=vec2(2560./1080.,1.);
float hash(vec2 q) {
    vec3 p=fract(q.xyx*vec3(.1239,.1031,.13787));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
}
float noise(vec2 q) {
    vec2 a=fract(q),b=floor(q);
    a=a*a*(3.-2.*a);
    return mix(mix(hash(b),hash(b+vec2(1,0)),a.x),
      mix(hash(b+vec2(0,1)),hash(b+vec2(1,1)),a.x),a.y);
}
float fog(vec2 p) {
    mat2 k=mat2(1.58,1.27,-1.27,1.58);
    return .56*noise(p)+.28*noise(k*p)+.13*noise(k*k*p)+.066*noise(k*k*k*p);
}
mat2 turn(float angle){return mat2(cos(angle),sin(angle),-sin(angle),cos(angle));}
float glow(float v,float width){return exp(-abs(v)/width);}
float star(vec2 v,float r) {
    vec2 p=abs(v)/r;
    return exp(-length(p)*3.)+.79*exp(-min(p.x+21.*p.y,p.y+23.*p.x));
}
float motes(vec2 p,float n,float seed) {
    vec2 g=p*n,cell=floor(g);
    float rnd=hash(cell+seed);
    vec2 spot=.24+.52*vec2(fract(rnd*78.41),fract(rnd*27.3));
    vec2 d=fract(g)-spot;
    float intensity=.5+.5*sin(clock*(.56+1.44*rnd)+30.*rnd);
    float core=exp(-dot(d,d)*1240.);
    return (.15+.85*intensity)*smoothstep(.61,.99,rnd)*(core+.17*exp(-dot(d,d)*101.));
}
vec4 spirit(bool jade,vec2 p) {
    float t=clock,side=jade?1.:-1.;
    float approach=exp(-max(0.,t-.75)*.77);
    vec2 origin=vec2(side*(.919+.37*approach-.0025*t),.034*sin(t*.89+side)+.009);
    vec2 q=turn(side*(.48+.13*sin(t*.48+side)))*(p-origin);
    q.x*=-side;
    q=q/vec2(.717,jade?.334:.292)+.5;
    float tail=1.-smoothstep(.07,.93,q.x);
    q.y+=tail*sin(t*1.71+q.x*6.5)*(jade?.154:.14);
    q.y+=tail*tail*.047*cos(q.x*13.-t*2.26+side);
    q.x+=tail*.022*cos(t*.97+q.y*4.);
    if(min(q.x,q.y)<0.||max(q.x,q.y)>1.)return vec4(0);
    vec4 tex=jade?textureLod(dragonMap,q,0.):textureLod(whaleMap,q,0.);
    float k=length((q-vec2(.7,.48))*vec2(1.,.41));
    float gleam=glow(fract(t*.22+k*.69)-.42,.024);
    tex.rgb+=ice*gleam*.29;
    tex.a*=smoothstep(.63,2.31,t);
    return tex;
}
// A reflection of the two signal lamps. With the camera a few centimetres
// above the surface the same circular wave reads as a travelling ellipse.
vec3 afterStorm(vec2 p){
    float t=clock-.435;
    float swell=max(t,0.);
    p*=1.-swell*.076;
    vec2 q=p-vec2(.023,.053);
    vec2 sea=vec2(q.x,3.9*q.y)/(1.+1.36*q.y);
    float wave=length(sea);
    float grit=fog(sea*vec2(5.,11.5)+clock*.29);
    float height=fog(vec2(2.9*p.x,p.y*24.)+clock*.12+grit*.21);
    float r=wave+.052*(grit-.5);
    float splash=.82*sqrt(1.52*swell);
    float mist=glow(p.y,.26+.18*height);
    vec3 cyan=vec3(.38,.81,1.);
    vec3 gold=vec3(1.,.603,.244);
    vec3 col=vec3(.006,.018,.052)+vec3(.014,.104,.235)*mist*height*height;
    float wind=glow(q.y+.042,.113)*glow(q.x,.483);
    col+=cyan*wind*pow(max(0.,height),4.)*.48;
    for(int i=0;i<5;i++){
        float k=float(i);
        float ri=splash*(1.-.146*k);
        float dis=r-ri;
        float width=.005+.003*k+.038*abs(q.y);
        float focus=mix(.18,1.,glow(q.y-.08,.31));
        float scale=focus*exp(-swell*.83-k*.48)*smoothstep(0.,.17,ri);
        vec3 hue=mix(cyan,gold,smoothstep(.05,.54,q.x+.16*sin(ri*9.)));
        col*=1.-.79*glow(dis-.027,.036)*scale;
        col+=hue*scale*(glow(dis,width)+glow(dis,.048)*.27)*(.4+grit);
        col+=hue*glow(dis+.034,.003)*scale*.35;
    }
    col+=cyan*.72*glow(q.x,.006+.21*abs(q.y))*glow(q.y,.263)*height*height;
    float fall=min(0.,t);
    float centre=-.013+fall*(1.91+.71*fall)-.119*sin(min(3.142,swell*8.8));
    vec2 bead=(q-vec2(0.,centre))*vec2(1.,.71);
    float diameter=.018-.009*step(0.,t);
    float life=1.-smoothstep(.28,.41,swell);
    float ring=glow(length(bead)-diameter,.0022);
    col+=life*(cyan*ring+.86*star(bead+vec2(.005,.009),.024)
        +cyan*.26*glow(length(bead),.053));
    float instant=exp(-abs(t)*14.);
    col+=cyan*instant*(glow(wave,.16)+glow(q.y,.004)*glow(q.x,.54));
    for(int i=0;i<22;i++){
        float rnd=hash(vec2(i,19))+.05;
        float x=(fract(rnd*83.)-.5)*swell*1.16;
        float y=swell*(1.52*swell-rnd*.82);
        float radius=mix(.001,.005,fract(rnd*27.));
        vec2 local=q-vec2(x,y);
        col+=cyan*glow(length(local),radius)*step(y,0.)*(1.-smoothstep(.18,.49,swell));
    }
    col+=cyan*.51*motes(p+vec2(.05,-.087)*clock,9.,83.);
    col*=1.-.64*smoothstep(.18,1.32,length(p*vec2(1.,2.)));
    return col;
}
void main(){
    float t=clock;
    vec2 tc=vec2(uv.x,1.-uv.y);
    vec2 p=(tc-.5)*aspect;
    if(droplet){color=vec4(afterStorm(p),1.);return;}
    float r=length(p);
    float a=atan(p.y,p.x);
    float impact=exp(-abs(t-1.5)*4.18);
    float awaken=smoothstep(0.,1.58,t);
    float drift=fog(p*vec2(2.3,3.7)+vec2(t*.044,-t*.061));
    float cloud=fog(p*vec2(4.,7.)+vec2(t*.065,1.-t*.067)+drift*1.37);
    vec3 sky=texture(clouds,tc*vec2(.75,.94)+vec2(.105+.0047*t,.0)).rgb;
    vec3 col=mix(vec3(.006,.022,.069),vec3(.022,.194,.237),cloud*.79+.15);
    col+=sky*vec3(.15,.155,.264);
    col+=vec3(.066,.164,.189)*glow(r-.42,.168)*(.13+cloud);
    col+=vec3(.37,.162,.066)*glow(p.y-.132,.22)*pow(drift,3.)*1.94;
    float fan=pow(max(0.,sin(a*15.+t*.175+sin(a*17.+t*.11)*.62)),3.);
    col+=(ice*.051+vec3(.051,.011,.021))*fan*glow(r-.389,.23)*(cloud+.36);
    col*=.58+.42*awaken;
    col+=mix(ice,honey,step(0.,-p.x))*motes(p+vec2(.01,.03)*t,22.,23.1)*.88;
    col+=vec3(.87,.92,1.)*motes(p+vec2(.003,.009)*t,53.,4.2)*.74;

    // The brass dial resolves from a single wavefront to a marked compass.
    float radius=.343+.36*exp(-2.71*t)+.05*exp(-1.91*max(t-1.5,0.));
    float di=abs(r-radius);
    float ar=a+t*.049;
    float ticks=abs(fract(ar/TAU*120.+.5)-.5);
    float major=abs(fract(ar/TAU*12.+.5)-.5);
    float notch=mix(.006,.029,1.-smoothstep(.003,.017,major));
    float ring=glow(di,.00082)+.65*glow(abs(di-.012),.00072)
      +.48*glow(abs(di-.043),.00057);
    ring+=.66*glow(ticks,.049)*smoothstep(.015,.017,r-radius)
      *(1.-smoothstep(notch+.017,notch+.019,r-radius));
    vec3 brass=mix(vec3(.39,.619,.68),honey,.5+.5*cos(a*2.+.12));
    float arc=(.34+.43*pow(abs(sin(a)),3.))*smoothstep(.1,1.41,t);
    col+=brass*(ring+.18*glow(di,.012))*arc;
    for(int i=0;i<12;i++){
        float phi=TAU*float(i)/12.-t*.049;
        vec2 q=p-vec2(cos(phi),sin(phi))*(radius+.043);
        col+=honey*star(q,.014+.004*sin(phi*3.+t))*.87*awaken;
    }
    vec2 jewel=p-vec2(0.,-radius+.029);
    col+=honey*star(jewel,.048)*1.71*awaken;
    float diamond=abs(abs(jewel.x)+.65*abs(jewel.y)-.015);
    col+=honey*glow(diamond,.00122)*awaken;

    // Moving paper-and-ink illustrations from the game's two shores.
    vec4 creature=spirit(p.x>0.,p);
    col=mix(col,creature.rgb,creature.a*.94);
    col*=1.-.61*(1.-smoothstep(.18,.73,r));
    for(int i=0;i<6;i++){
        float fi=float(i);
        float x=p.x+fi*.032;
        float path=.252+.035*sin(5.*x+fi*.27-t*.58)
          +.041*cos(2.87*x+.39*t)-.038*abs(x)+.011*fi;
        float d=abs(p.y-path);
        float wave=glow(d,.0008)+glow(d,.0088)*.083;
        float head=glow(x-.83*sin(t*.76-fi*.14),.064);
        col+=mix(honey,ice,smoothstep(-.25,.36,p.x))*(wave*(.136+head)+head*glow(d,.022)*.28)
          *smoothstep(.21,.87,abs(p.x))*awaken;
    }
    col+=.46*honey*motes(p+vec2(sin(p.y*8.+t*.71)*.014,t*.039),31.,7.)*awaken;
    float flash=impact*(glow(r,.5)+.72*glow(p.y+.016,.012)*glow(p.x,.67));
    col+=honey*flash*.93;

    // Tight silver-gold edges, weathered interior and a travelling specular.
    float scale=1.+.083*exp(-1.81*max(t-1.49,0.))-.0048*(t-3.);
    vec2 mark=p/(aspect*scale)+.5;
    float paper=fog(p*vec2(24.,86.));
    float grain=hash(floor(p*vec2(1300.,1800.)));
    float boundary=(t-1.30)*1.36-.81-p.x+.097*paper+.027*grain;
    mark.y+=.072*exp(-max(t-1.23,0.)*5.5)*sin(21.*p.x+1.36*t);
    vec4 mask=texture(lettering,mark);
    vec3 plates=mask.rgb*mask.a;
    float bevel=texture(lettering,mark+vec2(0.,.0012)).a-texture(lettering,mark-vec2(0.,.0016)).a;
    float halo=textureLod(lettering,mark,5.2).a;
    float skim=glow(p.x+p.y*.41-(t-4.86)*.49,.069);
    float reveal=smoothstep(-.021,.08,boundary);
    float edge=glow(boundary,.058);
    vec3 foil=mix(vec3(.78,.419,.091),vec3(1.,.984,.79),clamp(.51-p.y*2.52+paper*.43+.061*grain,0.,1.));
    foil+=bevel*.152+.068*grain+.57*skim+edge;
    col=mix(col,col*.44,halo*reveal);
    col+=honey*(halo*.159*reveal+.53*edge*halo+skim*halo*.4);
    col=mix(col,foil,plates.r*reveal);
    col=mix(col,vec3(.91,.226,.114),plates.g*smoothstep(2.1,2.42,t));
    float fine=smoothstep(2.47,3.28,t);
    if(tc.y>.78)fine=smoothstep(4.,5.,t);
    col=mix(col,vec3(1.,.88,.69),plates.b*fine);
    float edgeFade=dot(tc-.5,tc-.5);
    col*=1.-.63*edgeFade;
    color=vec4(col,1.);
}
