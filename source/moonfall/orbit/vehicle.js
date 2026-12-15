function roverChassis(){
 const k=kit(),{box,rod,cy}=k;
 // Ceramic hull, inset battery pack, two folding photovoltaic wings.
 box([0,.73,0],[1.53,.49,2.24],SHADOW,1);
 box([0,1.00,0],[1.64,.45,2.36],WHITE);
 box([0,1.07,0],[1.66,.126,2.385],AMBER);
 box([0,1.24,.04],[1.73,.075,2.33],ALLOY,1);
 box([0,1.32,.35],[1.49,.096,1.42],INK);
 for(let x=-1;x<=1;x+=2){
   box([x*1.05,1.32,.3],[.64,.067,1.73],WHITE);
   box([x*.68,1.38,.32],[1.31,.06,1.64],SHADOW);
   for(let j=0;j<3;j++)for(let h=0;h<4;h++)box([x*(.262+j*.417),1.416,-.275+h*.397],[.396,.025,.375],GLASS,6);
   for(const z of [-1.01,0,1.01]){
     rod([x*.52,.71,z-.25],[x*.96,.42,z],.083,ALLOY,1);
     rod([x*.83,.52,z-.08],[x*.979,.39,z],.094,SHADOW,1,9);
     rod([x*.83,.69,z+.066],[x*.957,.395,z],.048,GOLD,1,8);
     rod([x*.60,.83,z+.12],[x*.928,.43,z],.048,AMBER,1);
   }
   for(const z of [-1,1]){
     box([x*.64,.99,1.19*z],[.22,.2,.06],INK);
     box([x*.64,.99,1.23*z],[.157,.105,.04],z<0?0x99eaff:0xff501b,4);
   }
   rod([x*.735,1.3,-1.02],[x*.735,1.74,-1.02],.042,ALLOY,1);
   cy(x*.735,-1.02,1.74,1.82,.053,x<0?0x5beaf5:0xff8329,4);
 }
 box([0,.899,1.19],[.86,.26,.098],INK);
 for(let i=0;i<9;i++)box([.083*(i-4),.9,1.247],[.031,.194,.031],ALLOY,1);
 box([0,.662,1.19],[1.52,.10,.113],ALLOY,1);
 cy(.12,-.82,1.24,1.47,.286,GOLD,2);
 cy(.12,-.82,1.47,2.17,.118,WHITE,1);
 cy(.12,-.82,1.71,1.81,.14,AMBER);
 box([.12,2.22,-.82],[.78,.36,.42],WHITE);
 box([.12,2.22,-.605],[.59,.204,.04],SHADOW,1);
 for(let i=-1;i<=1;i+=2){
   const x=.12+i*.203;
   rod([x,2.21,-1.02],[x,2.21,-1.11],.139,INK,1,18);
   rod([x,2.21,-1.11],[x,2.21,-1.12],.102,GLASS,3,18);
   box([x,2.22,-.58],[.123,.055,.02],0x51b9e8,4);
 }
 cy(-.54,.99,1.38,1.77,.053,GOLD,1);cy(-.54,.99,1.77,2.71,.014,WHITE);
 cy(-.54,.99,2.68,2.75,.034,0xffaf36,4);
 return k.finish();
}
function roverWheel(){
 const k=kit();
 const axle=(l,r,rad,color,t=1)=>k.rod([l,0,0],[r,0,0],rad,color,t,24);
 axle(-.152,.152,.349,0x292831,0);
 for(const d of [-1,1]){
   axle(d*.15,d*.17,.29,ALLOY);axle(d*.17,d*.18,.248,SHADOW);
   axle(d*.18,d*.214,.125,AMBER);axle(d*.214,d*.225,.069,ALLOY);
 }
 for(let j=0;j<24;j++){
   const a=j*TAU/24,y=Math.cos(a),z=Math.sin(a);
   k.rod([-.16,.359*y,.359*z],[.16,.359*y,.359*z],.025,0x595a60,0,5);
   if(j%3===0)for(const d of [-1,1])k.rod([d*.19,.10*y,.10*z],[d*.185,.24*y,.24*z],.019,ALLOY,1,5);
 }
 return k.finish();
}
function fieldEquipment(type){
 const k=kit(),{box,rod,cy,quad}=k;
 const ivory=0xf2ede1, black=0x141e2a, brass=0xc08136,orange=0xe95b21, metal=0x9caab2;
 const band=(y,r,h,c,t=1)=>cy(0,0,y,y+h,r,c,t,20);
 const polar=(a,h,r)=>[r*Math.cos(a),h,r*Math.sin(a)];
 // Telescoping support, elastomer boots and ribbed feet.
 for(let i=0;i<3;i++){
   const a=i*TAU/3+.31,p=polar(a,.09,.59),[x,,z]=p;
   cy(x,z,-.105,.088,.118,black,1,10,.091);
   cy(x,z,.088,.137,.088,brass,1,12,.056);
   rod(p,polar(a,.49,.154),.047,metal,1,8);
   rod(polar(a,.27,.402),polar(a,.49,.154),.059,ivory,0,8);
   rod(polar(a,.187,.491),polar(a,.17,.082),.021,black,1,6);
   rod(polar(a,.20,.088),polar(a,.32,.324),.016,brass,1,6);
   rod(polar(a,.422,.218),polar(a,.472,.17),.062,orange,0,8);
 }
 band(.115,.135,.37,black);band(.42,.194,.135,metal);band(.534,.195,.044,brass);
 if(type===0){
   // A wire-stiffened pennant with stitched hems and a crescent insignia.
   band(.574,.054,2.36,metal);band(.59,.069,.43,black);
   for(const h of [.58,.97,1.78,2.78])band(h,.075,.084,brass);
   band(2.91,.066,.075,ivory);band(2.98,.04,.044,0xff9933,4);
   const left=-.15, width=1.035;
   rod([-.19,2.825,0],[.91,2.825,0],.024,metal,1,10);
   rod([0,2.47,0],[.374,2.825,0],.017,brass,1);
   const at=(u,v)=>[left+width*u,2.79-.747*v-.06*Math.sin(u*2.3)*v,.071+.05*Math.sin(12*u+v*.61)*(.15+.85*v)];
   for(let i=0;i<42;i++)for(let j=0;j<29;j++){
     const u=i/42,v=j/29,x=u-.51,y=(v-.51)*.72;
     const logo=Math.hypot(x,y)<.21&&Math.hypot(x-.065,y+.048)>.172;
     const stripe=Math.abs(y+.36*x-.018)<.015&&Math.abs(x)<.32;
     const color=logo||stripe||j===0||j===28?ivory:i<3?black:j>24?brass:orange;
     const n=norm([-.6*Math.cos(12*u+v*.61)*v,.021,1]);
     quad(at(u,v),at(u+1/42,v),at(u+1/42,v+1/29),at(u,v+1/29),color,7,n);
   }
   for(let j=0;j<6;j++)rod([-.125+j*.194,2.82,0],at(.024+j*.187,.027),.013,black,1,6);
 }else if(type===1){
   band(.58,.25,.102,black);band(.68,.229,.47,ivory,0);
   band(.727,.24,.17,orange,0);band(1.14,.274,.079,black);
   for(let i=0;i<12;i++){
     const a=i*TAU/12;
     rod(polar(a,.92,.234),polar(a,1.104,.234),.024,black,1,6);
     if(i%2)rod(polar(a,1.20,.241),polar(a,1.81,.241),.017,brass,1,7);
   }
   band(1.22,.204,.59,0x0d5868,3);
   for(let j=0;j<6;j++)band(1.24+j*.094,.209,.064,0x23ecd9,4);
   band(1.81,.281,.075,black);band(1.884,.254,.044,ivory,0);
   cy(0,0,1.926,2.042,.252,metal,1,16,.08);
   band(2.04,.072,.075,0x76fff4,4);
   for(const sign of [-1,1]){
     const x=sign*.398;
     box([x,1.167,0],[.35,.046,.48],metal,1);
     for(const j of [-1,1])box([x,1.198,j*.111],[.316,.02,.202],GLASS,6);
     rod([0,.74,0],[x,1.145,0],.024,brass,1);
   }
 }else{
   band(.58,.142,.65,metal);band(.69,.188,.32,black);
   for(let j=0;j<4;j++)band(.72+j*.075,.196,.024,brass);
   box([0,.846,.143],[.45,.275,.21],ivory);
   box([0,.871,.256],[.355,.142,.026],GLASS,6);
   for(const sign of [-1,1]){
     rod([sign*.07,1.01,0],[sign*.246,1.53,-.125],.052,ivory);
     rod([sign*.246,1.53,-.125],[0,1.53,0],.074,black,1);
   }
   // Paraboloid in a tilted frame. The feed rests at the focus.
   const o=[0,1.62,0],axis=norm([0,.61,.79]),v=cross(axis,X);
   const pt=(a,r,off=0)=>add(o,add(scale(axis,.45*r*r+off),add(scale(X,r*Math.cos(a)),scale(v,r*Math.sin(a)))));
   const feed=add(o,scale(axis,.56));
   for(let i=0;i<36;i++){
     const a=i*TAU/36,b=(i+1)*TAU/36;
     for(let j=0;j<6;j++){
       const r=.064+j*.107;
       quad(pt(a,r),pt(a,r+.107),pt(b,r+.107),pt(b,r),i%6===0?0xc0c8d0:ivory,0);
     }
     rod(pt(a,.706),pt(b,.706),.021,metal,1,6);
     if(i%3===0)rod(pt(a,.087,-.026),pt(a,.694,-.024),.018,black,1,6);
     if(i%12===0)rod(pt(a,.683),feed,.016,black,1,6);
   }
   rod(o,add(o,scale(axis,.1)),.106,brass,1);
   rod(feed,add(feed,scale(axis,.145)),.087,brass,1,16,.054);
   rod(feed,add(feed,scale(axis,-.074)),.049,black,1,14,.085);
 }
 return k.finish();
}
