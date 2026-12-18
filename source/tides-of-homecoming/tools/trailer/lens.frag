#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D frame;
uniform vec2 texel;
uniform vec3 lightPoint;
uniform vec4 optics; // focus, iris, diffusion, exposure in stops
uniform vec2 mood;   // midnight, storm flash

float luma(vec3 x){return dot(x,vec3(.24,.65,.11));}
vec3 bright(vec3 x){return x*smoothstep(.49,.94,luma(x));}
vec3 lensBlur(vec2 tc,vec4 source) {
    // Alpha holds z/(z+6), before the browser composites the canvas.
    float focus=optics.x/(optics.x+6.);
    float radius=min(24.,abs(focus-source.a)*optics.y);
    if(radius<.65)return source.rgb;
    vec3 sum=source.rgb*source.rgb;
    float mass=1.;
    vec2 offset=vec2(0.,1.);
    float level=max(0.,log2(radius)-2.3);
    for(int i=0;i<24;++i){
        offset=mat2(-.737369,.67549,-.67549,-.737369)*offset;
        float dist=sqrt((float(i)+.5)/24.);
        vec4 tap=textureLod(frame,tc+offset*dist*radius*texel*vec2(.83,1.),level);
        float weight=mix(.21,1.,smoothstep(-.10,-.014,tap.a-source.a));
        weight*=1.+5.*smoothstep(.67,1.,luma(tap.rgb));
        sum+=tap.rgb*tap.rgb*weight;
        mass+=weight;
    }
    return sqrt(sum/mass);
}
void main() {
    vec4 source=textureLod(frame,uv,0.);
    vec3 c=lensBlur(uv,source);
    vec2 p=uv-.5;
    vec2 aspect=vec2(texel.y/texel.x,1.);
    vec3 veil=vec3(0.);
    for(int i=0;i<4;i++){
        float level=float(i)+2.6;
        vec3 b=textureLod(frame,uv,level).rgb;
        veil+=bright(b)*.24;
    }
    // One anamorphic highlight, attenuated behind buildings and sails.
    vec2 light=lightPoint.xy;
    vec2 away=(uv-light)*aspect;
    float activeLight=lightPoint.z*smoothstep(0.,.07,min(min(light.x,1.-light.x),min(light.y,1.-light.y)));
    activeLight*=smoothstep(.62,.97,luma(textureLod(frame,clamp(light,0.,1.),4.).rgb));
    vec3 tint=mix(vec3(1.,.68,.29),vec3(.41,.77,1.),mood.x);
    float spread=length(away);
    float flare=exp(-spread*3.55)*.19+exp(-abs(away.y)*210.-abs(away.x)*2.7)*.16;
    float bead=length((p+(light-.5)*.73)*aspect);
    flare+=.035*(1.-smoothstep(.029,.074,bead))+.041*exp(-abs(bead-.156)*97.);
    c+=tint*activeLight*flare+veil*(.64+.36*tint)*optics.z;
    c+=mood.y*mix(vec3(.3,.47,.67),vec3(.89,.94,1.),uv.y)*(.30+.65*luma(c));
    float val=luma(c);
    c=mix(vec3(val),c,1.11);
    c=(c-.38)*1.11+.38;
    c*=exp2(optics.w);
    c+=vec3(.012,.025,.034)*(1.-smoothstep(.0,.57,val));
    c*=1.-.215*dot(p,p)*1.75;
    // Roll off the shoulder. Preserve fine contrast in sea foam.
    vec3 peak=max(c-.735,0.);
    c=min(c,vec3(.735))+.295*(1.-exp(-peak/.295));
    color=vec4(max(c,vec3(.0)),1.);
}
