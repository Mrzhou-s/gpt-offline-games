// Close-up prop. Use the same whale illustration on both paper panels.
in vec3 paperLocal;
uniform sampler2D cutout;
vec3 litPaper(vec3 body) {
    float y=paperLocal.y;
    float az=atan(paperLocal.x,-paperLocal.z);
    float pi=3.14159265;
    float phase=az*.5/pi;
    float seam=abs(fract(phase*8.+.5)-.5);
    float rib=exp(-seam*42.);
    vec3 brass=vec3(.86,.357,.073);
    if(y>.5||y<.149) {
        float rim=exp(-abs(y-.144)*300.)+exp(-abs(y-.513)*330.)+.62*exp(-abs(y-.043)*330.)+.24*exp(-abs(y-.072)*470.);
        return body+brass*(rim*.81+.081*abs(sin(az*4.)));
    }
    float v=1.-(y-.12)/.377;
    float u=fract((az-.5)/pi+.5);
    vec2 q=(vec2(u,v)-vec2(.5,.456))*vec2(-1.42,1.78)+.5;
    vec4 img=texture(cutout,clamp(q,0.,1.));
    float trim=abs(v-.5);
    // Linen fibres, thin bamboo splints and a hand-printed wave border.
    float edge=smoothstep(.424,.447,trim);
    float knot=exp(-abs(trim-.396)*266.);
    float wave=abs(v-.814+.037*sin(az*7.)+.02*cos(az*13.));
    float crest=exp(-wave*131.)+.65*exp(-abs(wave-.042)*262.);
    float glow=exp(-pow(abs(v-.464)*2.8,2.));
    float fleck=fract(sin(dot(floor(vec2(az*126.,y*684.)),vec2(73.241,51.82)))*24911.);
    float lines=abs(sin(az*122.+.1*sin(y*71.)));
    float shimmer=.47+.24*sin(16.*time)+.17*cos(31.*time);
    vec3 fire=mix(vec3(1.,.326,.106),vec3(1.33,.916,.404),glow*(.88+.22*shimmer));
    fire*=.926+.074*cos(8.*az);
    fire*=.947+fleck*.071+lines*.046-.38*rib;
    vec3 printInk=mix(vec3(.48,.107,.069),vec3(1.16,.609,.194),img.r*.8+img.g*.2);
    fire=mix(fire,printInk,img.a*.92);
    fire=mix(fire,brass*.66,clamp(edge*.85+knot*.77+crest*.76,0.,1.));
    return fire;
}
