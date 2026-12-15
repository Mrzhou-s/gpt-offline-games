import {coachDetails} from './specials.js';
import {PI,TAU,cos,sin,clamp,lerp,tint,add,mul,sub,mix,norm,cross,Batch} from './core.js';
import {prism,aeroWheel} from './prism.js';
import {uvFor} from './finish.js';
const white=0xffffff,cf=0x303544,dark=0x080b15,trim=0x181b28,silver=0xc6d1e2,gun=0x535c6c;
const sides=[-1,1],axes=[-1.383,1.366];

const steps=(n,from=0,to=1)=>Array.from({length:n+1},(_,i)=>lerp(from,to,i/n));
const gauss=(a,b,r)=>Math.exp(-((a-b)**2)/(r*r));
// Build a loft with per-vertex surface normals, keeping sharp breaks at panel edges.
function sheet(b,us,vs,point,c=white,type=1,decal=-1){
 const grid=vs.map(v=>us.map(u=>point(u,v)));
 const normals=grid.map((row,j)=>row.map((p,i)=>{
  const x=sub(row[Math.min(i+1,row.length-1)],row[Math.max(0,i-1)]);
  const z=sub(grid[Math.min(j+1,grid.length-1)][i],grid[Math.max(0,j-1)][i]);
  return norm(cross(x,z));
 }));
 for(let j=1;j<vs.length;j++)for(let i=1;i<us.length;i++){
  const corners=[[j-1,i-1],[j-1,i],[j,i],[j,i-1]],get=a=>corners.map(([j,i])=>a[j][i]);
  let uv=decal<0?undefined:corners.map(([j,i])=>uvFor(decal,us[i],vs[j]));
  b.face(...get(grid),c,type,uv,get(normals));
 }
}
function mark(b,idx,fn,nu=1,nv=1,team=false,color=white){sheet(b,steps(nu),steps(nv),fn,color,team?10:5,idx)}
function panel(b,point,coords,c=white,t=1){
 let pts=coords.map(v=>point(...v));if(pts.length===4)b.face(...pts,c,t);else for(let i=1;i<pts.length-1;i++)b.tri(pts[0],pts[i],pts[i+1],c,t)
}
function path(b,point,coords,r,c,t=0,facets=5){for(let i=1;i<coords.length;i++)b.rod(point(...coords[i-1]),point(...coords[i]),r,c,t,facets)}
function annulus(b,fn,x,y,ro,ri,z0,z1,c,t=0,n=30){
 const p=(a,r,z)=>fn(x+cos(a)*r,y+sin(a)*r,z);
 for(let i=0;i<n;i++){let a=TAU*i/n,d=TAU*(i+1)/n;b.face(p(a,ro,z0),p(d,ro,z0),p(d,ri,z1),p(a,ri,z1),c,t)}
}
export function wheel(mat,id,hd){
 const b=new Batch(),n=hd?48:16,F=(x,y,z)=>[z,x,y];
 const lathe=(ro,ri,z,v,c,t=0)=>annulus(b,F,0,0,ro,ri,z,v,c,t,n);
 const profile=[[-.16,.205],[-.16,.322],[-.132,.357],[-.103,.366],[.108,.366],[.144,.354],[.163,.331],[.165,.295],[.164,.281]];
 for(let i=1;i<profile.length;i++){let [a,u]=profile[i-1],[d,v]=profile[i];lathe(u,v,a,d,[0,0x0a0e18,0x12151d,0x1a1c26,0x10111b,0x1a1d27,0x21232c,0x161822,0x252531][i])}
 if(id===5){aeroWheel(b,hd,{annulus});return b.mesh(mat)}
 const model=id;id=id%3;
 let metal=[0xa6acba,0xf0f2ff,0xdbaa61,0xffcb8e,0xdb932a,0x000000,0xf4cd97,0x747780,0x88dedb][model];
 lathe(.285,.272,.165,.17,metal,3);lathe(.272,.265,.17,.163,0x30303a);lathe(.265,.237,.163,.122,0x48434a,3);lathe(.237,0,.122,.122,dark);
 lathe(.214,0,.127,.127,0x545e6b,3);lathe(.119,0,.131,.131,trim);
 if(hd){
  for(let z of [-.075,-.028,.028,.075])lathe(.367,.367,z,z+.007,0x040510);
  for(let r of [.288,.329,.333])lathe(r,r-.002,.166,.166,0x313442);
  for(let r of [.209,.139,.109])lathe(r,r-.004,.132,.132,0x343749);
  for(let i=0;i<23;i++){let a=i*TAU/23;for(let j=0;j<3;j++){let r=.156+j*.018;annulus(b,F,r*cos(a+j*.052),r*sin(a+j*.052),.0046,0,.133,.133,dark,0,5)}}
  for(let q of [0,PI]){
    mark(b,7,(u,v)=>{let a=q+(u-.5)*.56,r=.297+v*.029;return F(r*cos(a),r*sin(a),.167)},16,1,false,0xe0e0d2);
    mark(b,6,(u,v)=>{let a=q+PI/2+(u-.5)*1.05,r=.299+v*.021;return F(r*cos(a),r*sin(a),.167)},16,1,false,0x989cac);
  }
 }
 // Recessed, split-Y spokes, rally turbine vanes and forged double blades.
 const count=[5,10,7,8,14,0,9,6,11][model];
 for(let i=0;i<count;i++){
   const a=i*TAU/count,P=(r,s,z)=>F(r*cos(a)-s*sin(a),r*sin(a)+s*cos(a),z);
   const blade=(u,v,k,l,wu,wv,x,y)=>{
     b.face(P(u,k-wu,x),P(v,l-wv,y),P(v,l+wv,y),P(u,k+wu,x),metal,3);
     for(const side of sides)b.face(P(u,k+side*wu,x),P(v,l+side*wv,y),P(v,l+side*(wv+.006),y-.02),P(u,k+side*(wu+.006),x-.02),0x454857,3);
     if(hd)b.face(P(u,k+.002,x+.001),P(v,l+.002,y+.001),P(v,l+wv*.65,y+.001),P(u,k+wu*.65,x+.001),id===1?0x777e94:0x2c2d39)
   };
   if(id===0){blade(.047,.125,0,.008,.029,.024,.157,.168);for(let s of sides)blade(.113,.253,.008+s*.011,.019+s*.063,.012,.016,.167,.172)}
   else if(id===1)blade(.043,.258,0,.026,.011,.028,.155,.171);
   else for(let s of sides)blade(.055,.255,s*.014,.035+s*.033,.011,.012,.157,.172);
 }
 lathe(.076,.054,.161,.166,metal,3);lathe(.054,.039,.166,.174,0x1d2030);lathe(.04,0,.174,.174,id===2?0xe64a21:0x9296a5,3);lathe(.031,0,.177,.177,0x121526);
 if(hd)for(let i=0;i<5;i++)annulus(b,F,.061*cos(i*TAU/5),.061*sin(i*TAU/5),.0082,.0028,.169,.174,silver,3,6);
 return b.mesh(mat)
}
const geometry=[
 // centre heights from nose to tail; each car has different track and wheel crown.
 {front:.585,hood:.768,belt:.788,tail:.826,deck:.881,arch:1.072,hip:1.095,waist:.954,cap:.948,roof:1.284,rz:[-1.02,-.19,.59,1.71]},
 {front:.691,hood:.831,belt:.837,tail:.914,deck:.981,arch:1.048,hip:1.057,waist:.977,cap:.967,roof:1.449,rz:[-1.16,-.43,1.31,2.14]},
 {front:.483,hood:.683,belt:.727,tail:.756,deck:.823,arch:1.051,hip:1.113,waist:.919,cap:.956,roof:1.16,rz:[-1.32,-.39,.346,1.314]}
];
export const outlets=[[[.569,.267,.074],[.738,.267,.074]],[[.698,.272,.102]],[[.111,.403,.092]],[[.569,.267,.074],[.738,.267,.074]],[[.698,.272,.102]],[[.697,.271,.087]],[[.569,.267,.074],[.738,.267,.074]],[[.698,.272,.102]],[[.111,.403,.092]]];
export function body(model,hd){
 if(model===5)return prism(new Batch(),hd,{steps,sheet,panel,path,mark});
 const id=model%3;
 const b=new Batch(),hatch=id===1,exotic=id===2,G=model===6?{...geometry[0],roof:1.233,rz:[-.768,.022,.632,1.681]}:model===7?{...geometry[1],roof:1.562,rz:[-1.184,-.412,1.262,2.199]}:geometry[id],front=-2.31,rear=2.292;
 
 const over=z=>gauss(z,-1.39,.62)+gauss(z,1.391,.639);
 const width=z=>G.waist+(G.arch-G.waist)*gauss(z,-1.4,.71)+(G.hip-G.waist)*gauss(z,1.4,.72)-.078*clamp((-z-1.87)/.44)**2+(G.cap-G.waist-.024)*clamp((z-1.88)/.412)**2;
 const deck=z=>z<-.93?lerp(G.front,G.hood,1-clamp((-z-.93)/1.38)**1.7):z<.78?lerp(G.hood,G.belt,(z+.93)/1.71):lerp(G.belt,G.tail,clamp((z-.78)/1.51))+(G.deck-(G.belt+G.tail)/2)*sin(PI*clamp((z-.78)/1.512));
 const ridge=z=>Math.max(deck(z)+.015,lerp(G.front+.063,.744,clamp((z+2.31)/.56))+.156*over(z)+.075*gauss(z,1.43,.87));
 const pinch=u=>.151*u**4;
 const endOffset=(u,z)=>pinch(u)*(clamp((z-1.93)/.362)-clamp((-z-1.95)/.36));
 const top=(u,z,k=0)=>{
  let a=Math.abs(u),h=deck(z),shoulder=ridge(z),r=clamp((a-.41)/.45);
  const bulge=(.023+.026*over(z))*gauss(a,.834,.136)+.014*gauss(a,.546,.054);
  return [width(z)*u,h+bulge+(shoulder-h)*r*r*(3-2*r)-.093*clamp((a-.884)/.116)**1.7+k,z-endOffset(a,z)]
 };
 const knots=steps(hd?74:27,front,rear);
 const zs=Array.from(new Set([...knots,...axes.flatMap(z=>steps(hd?26:11,0,PI).map(t=>z+.407*cos(t))),-1.04,-.84,-.45,0,.42,.84,1.04,front,rear])).sort((a,b)=>a-b);
 const flare=(y,z)=>{const shoulder=top(1,z)[1];return -.022*gauss(y,.372,.137)-.014*gauss(y,.659,.03)+.013*gauss(y,.568,.067)-.011*clamp((.28-y)*5)+.018*over(z)*gauss(y,shoulder-.03,.1)};
 const flank=(s,y,z,k=0)=>[s*(width(z)+flare(y,z)+k),y,z-endOffset(1,z)];
 for(const s of sides){
  const cols=hd?[0,.11,.26,.38,.47,.53,.588,.667,.73,.8,.844,.879,.9,.925,.945,.965,.982,1]:[0,.42,.55,.715,.84,.91,.96,1];
  sheet(b,cols,zs,(u,z)=>top(u*s,z));
  const side=(v,z)=>{let upper=top(s,z),dz=Math.min(...axes.map(a=>Math.abs(z-a)));
    let foot=dz<.40701?.366+Math.sqrt(Math.max(0,.407**2-dz**2)):.141;
    const y=lerp(foot,upper[1],v),p=flank(s,y,z);p[0]=lerp(p[0],upper[0],clamp((v-.87)/.13));return p};
  sheet(b,hd?[0,.1,.24,.39,.51,.66,.74,.79,.87,.93,.982,1]:[0,.25,.49,.77,1],zs,side);
  for(let z of axes){
    const arc=steps(hd?34:14,0,PI),angles=[-.01,...arc,PI+.01];
    for(let [u,v,c,t] of [[0,1,dark,0],[1,2,trim,8],[2,3,white,1],[3,4,white,1]]){
     const form=(j,k)=>{let a=clamp(k,0,PI),r=[.401,.401,.421,.459,.498][j],y=k<0||k>PI?.128:.366+r*sin(a),Z=z+r*cos(a),x=width(Z)+[-.268,.035,.056,.044,-.014][j];return [s*x,y,Z]};
     sheet(b,[u,v],angles,form,c,t)
    }
    b.box([s*.736,.405,z],.052,.595,.855,dark);
    if(hd&&hatch)for(let j=0;j<9;j++){let a=PI*j/8,at=[s*(width(z+.437*cos(a))+.056),.366+.437*sin(a),z+.437*cos(a)];b.rod(at,add(at,[s*.012,0,0]),.012,silver,3,6,.008)}
   }
  // Side skirts and relief cut through the painted door.
  const S=(z,y,k=.012)=>flank(s,y,z,k);
  const sections=[[-.96,.261,.069],[-.77,.182,.057],[-.15,.151,.054],[.46,.156,.062],[.813,.26,.085],[.969,.279,.074]];
  let last;for(let [z,h,k] of sections){let row=[S(z,h,k),S(z,.151,k+.036),S(z,.099,k+.028),S(z,.099,-.116)];if(last)for(let i=0;i<3;i++)b.face(last[i],last[i+1],row[i+1],row[i],i===0?0x232435:cf,8);last=row}
  path(b,S,[[-.911,.146,.101],[-.56,.125,.107],[.598,.128,.109],[.919,.177,.122]],.012,white,1);
  let crease=[[-.845,.611],[-.482,.568],[.095,.559],[.486,.602],[.841,.693]];
  path(b,S,crease,.0075,tint(white,.78),1,4);
  if(!hatch){
    let scoop=exotic?[[.054,.268,.042],[.43,.55,.054],[.843,.704,.055],[.717,.28,.083]]:[[.276,.252,.047],[.595,.46,.057],[.858,.49,.062],[.782,.257,.083]];
    panel(b,S,scoop,0x414556,9);path(b,S,scoop,.019,cf,8);
    panel(b,S,[[.01,.205,.029],scoop[0],scoop[3],[.948,.189,.107]],white,1);
    panel(b,S,[scoop[3],scoop[2],[.917,.58,.09],[.912,.187,.102]],white,1);
    for(let i=0;i<3;i++)path(b,S,[[.661+i*.042,.305,.081],[.686+i*.042,exotic?.57+i*.021:.443,.073]],.009,gun,8,4);
  }
  if(hd){
    let seam=[[-.879,.727,.01],[-.797,.61],[-.759,.423],[-.711,.242],[.234,.242],[.39,.337],[.468,.571],[.496,.738]];path(b,S,seam,.0041,0x271e2b,0,4);
    let h=hatch?.71:.665;path(b,S,[[.243,h,.017],[.431,h+.021,.02]],.018,dark);path(b,S,[[.25,h+.008,.035],[.42,h+.026,.034]],.0065,silver,3);
    // A functional-looking extraction duct behind each rear tire. The shoulder
    // wraps back onto the rear light well, and the carbon floor continues into the spats.
    sheet(b,steps(9),steps(5),(u,v)=>S(1.889+u*.348+.026*v,.17+.28*v+.079*u*v,.017),0x384050,9);
    for(let j=0;j<3;j++)sheet(b,steps(7),[0,1],(u,v)=>S(1.91+u*.303,.232+.075*j+.062*u+.023*v,.022+.024*v),cf,8);
    sheet(b,steps(7),[0,1],(u,v)=>S(1.835+.451*u,.118+.051*v+.023*u,.053-.017*v),cf,8);
    path(b,S,[[1.877,.161,.052],[2.122,.163,.043],[2.24,.196,.038]],.008,silver,3,4);
    for(let i=0;i<3;i++){
     let z=-.859+i*.066;path(b,S,[[z,.419,.034],[z+.046,.54,.03]],.014,trim,8,4);
    }
  }
  mark(b,3,(u,v)=>S(-.264+(.5-u)*s*.575,.283+.388*v,.031),6,5,true);
  if(hd)mark(b,5,(u,v)=>S(-.166+(.5-u)*s*.785,.169+.049*v,.126),6,1,false,0xe2ebfd);
 }
 // Inner floor. Insets at the nose and tail stay behind their end skins.
 b.box([0,.306,0],1.56,.384,4.29,dark);b.box([0,.119,0],1.86,.08,4.12,cf,8);
 if(model===3)marlin(b,hd,top);
 else if(model!==8)cabin(b,id,hd,G,top,deck,width);
 if(model===4)kaede(b,hd,top);
 for(const end of sides){
  const z=end<0?front:rear,w=width(z);
  const F=(x,y,k=0)=>[x,y,z+end*(k-pinch(Math.abs(x)/w))];
  const across=steps(hd?32:14,-1,1);
  sheet(b,across,[0,.12,.27,.56,.83,.96,1],(u,v)=>{let q=top(u,z),y=lerp(.131,q[1],v);return F(u*w,y,.0015*sin(PI*v))});
  for(const s of sides){
   const rim=(v,y)=>mix(flank(s,y,z),F(w*s,y),v);
   sheet(b,[0,1],steps(6,.132,top(s,z)[1]),rim);
  }
  if(end===1)tail(b,id,hd,F,w,top,G,model);else nose(b,id,hd,F,w,top,G)
 }
 // The exotic's upper wing pivots around its leading edge and extends under braking.
 b.wingStart=b.p.length/3;
 if(model>=6)coachDetails(b,model,top,hd,{sheet,steps,annulus,mark});
 if(model===3||model>=6)b.wingEnd=b.wingStart;else aero(b,id,hd,top,G);return b
}
function cabin(b,id,hd,G,top,deck,width){
 const exotic=id===2,hatch=id===1;
 const [z0,z1,z2,z3]=G.rz,roofY=G.roof,W=exotic?.631:hatch?.728:.679;
 // One curved greenhouse shared by the windscreen, roof skin, backlight and window frames.
 const roof=(u,v,k=0)=>[u*(W+.018*sin(v*PI)),roofY+.031*sin(v*PI)-.053*u**2-.016*v+k,lerp(z1,z2,v)+.084*u*u*(1-2*v)];
 const glass=(back,u,v,k=0)=>{
   const z=back?z3-.104*u*u:z0+.128*u*u,edge=top(u*(back?.809:.847),z,-.006);
   const a=roof(u,back?1:0),p=mix(edge,a,v);
   const bump=sin(v*PI);p[1]+=bump*(back?.026:.032)+k;p[2]+=(back?1:-1)*(.036*bump+k);return p
 };
 const div=steps(hd?20:9,-1,1),turn=steps(hd?12:5);
 sheet(b,div,turn,(u,v)=>roof(u,v));
 for(const back of [false,true]){
  const Gp=(u,v,k=0)=>glass(back,u,v,k);
  sheet(b,div,turn,(u,v)=>Gp(u,v),back?0xb8cdef:0xe3efff,2);
  for(const s of sides)sheet(b,steps(3,0,1),turn,(u,v)=>Gp(s*(.948+u*.052),v,.002),trim,0);
  for(const [lo,hi] of [[.003,.068],[.956,1]])sheet(b,div,[lo,hi],(u,v)=>Gp(u,v,.0015),trim,0);
  if(!back){
   sheet(b,div,[.775,.95],(u,v)=>Gp(u,v,.0025),cf,8);
   mark(b,4,(u,v)=>Gp(.65-u*1.3,.786+v*.16,.005),12,2,true);
   if(hd)for(const s of sides){let start=s>0?-.74:.09;path(b,Gp,[[start,.089,.009],[start+.42,.118,.009],[start+.65,.118,.01]],.007,trim)}
  }else if(exotic){
   for(let j=0;j<7;j++){
    let v=.09+j*.121;sheet(b,steps(10,-.91,.91),[0,1],(u,a)=>Gp(u,v+.089*a,.053-a*.043),cf,8);
    sheet(b,steps(10,-.91,.91),[.037,.053],(u,k)=>Gp(u,v,k),trim,0)
   }
  }else if(hd){
   for(let i=1;i<9;i++)sheet(b,div,[i*.092,i*.092+.004],(u,v)=>Gp(u*.884,v,.004),0x46506a,0);
   mark(b,9,(u,v)=>Gp(-.58+u*1.16,.763+v*.108,.007),12,2,true);
  }
 }
 for(let s of sides){
  let start=glass(false,s,0),end=glass(true,s,0);
  const line=u=>{let z=lerp(start[2],end[2],u),v=mix(start,end,u);v[0]+=s*.04*sin(PI*u);v[1]=Math.max(v[1],top(v[0]/width(z),z)[1]-.009);return v};
  const side=(u,v,k=0)=>{let p=mix(line(u),roof(s,u),v);p[0]+=s*(sin(v*PI)*.024+k);return p};
  sheet(b,steps(18),[0,1],(u,t)=>{let x=line(u);return mix(x,top(s*.938,x[2],-.034),t)},white,1);
  sheet(b,steps(hd?15:8),turn,(u,v)=>side(u,v),0xbacbef,2);
  // Triangular transition panels close the outer edges of both curved windscreens.
  for(let back of [false,true]){
   const corner=(u,v)=>{let a=glass(back,s,v),e=side(back?1:0,v);e[0]+=s*.004;let p=mix(a,e,u);p[0]+=s*.018*sin(PI*u);return p};
   sheet(b,[0,.5,1],turn,corner,white,1);
   const pillar=back?(hatch?.096:exotic?.34:.282):.046;
   sheet(b,steps(5),turn,(u,v)=>side(back?1-u*pillar*(1-v*.53):u*pillar,v,.006),white,1);
   sheet(b,[0,.01],turn,(u,v)=>side(back?1-pillar*(1-v*.53)-u:pillar+u,v,.008),trim,0);
  }
  const pillar=hatch?.545:.637;
  sheet(b,[pillar-.024,pillar+.023],turn,(u,v)=>side(u,v,.008),trim,8);
  for(const [a,q] of [[.013,.074],[.948,1]])sheet(b,steps(18),[a,q],(u,v)=>side(u,v,.012),trim,0);
  // Sculpted mirrors, black stalks and leading edge LED.
  const A=side(.084,.113),base=add(A,[s*.233,.06,-.038]);
  b.rod(A,base,.032,cf,8,6,.046);
  const mirror=(u,v)=>add(base,[s*(.113*cos(u)*cos(v)+.046),.064*sin(v),.109*sin(u)*cos(v)]);
  sheet(b,steps(hd?12:6,-PI,PI),steps(4,-PI/2,0),mirror,cf,8);
  sheet(b,steps(hd?12:6,-PI,PI),steps(4,0,PI/2),mirror,white,1);
  b.box(add(base,[s*.051,0,.089]),.151,.067,.017,silver,3);
  b.rod(add(base,[-.046*s,0,-.086]),add(base,[s*.144,.006,-.076]),.007,0xfdf5df,7,4);
  if(hatch)path(b,(t,k)=>roof(s*.84,t,k),[[.14,.029],[.48,.04],[.89,.028]],.017,cf,8);
 }
 if(hatch){
   // Raised induction scoop
   for(const s of sides)b.face(roof(s*.376,.15),roof(s*.307,.134,.075),roof(s*.228,.448,.023),roof(s*.289,.531),white,1);
   b.face(roof(-.307,.134,.075),roof(.307,.134,.075),roof(.228,.448,.023),roof(-.228,.448,.023),white,1);
   b.face(roof(-.376,.15),roof(.376,.15),roof(.307,.134,.075),roof(-.307,.134,.075),gun,9)
 }else{
   const fin=(s,t)=>{let z=.63+t*.31;return roof(s*(.049-.031*t),z,-.009)};
   for(const s of sides){const a=fin(s,0),v=fin(s,1),q=roof(s*.008,.874,.079),h=roof(s*.012,.842,.074);
    b.face(a,h,q,v,cf,8);b.face(a,h,roof(0,.842,.077),roof(0,.63,.001),trim,0);
    b.rod(a,v,.011,trim,0,5)
   }
 }
}
// Project an outline onto a convex bumper, then grid the inner surface to avoid a
// straight chord clipping through the painted outer skin.
function inset(b,F,left,right,rows,col,type=0,n=6){
 let U=steps(n);for(let j=1;j<rows.length;j++){
  const row=(u,i)=>{let [y,v0,v1,z]=rows[i];return F(lerp(left,right,lerp(v0,v1,u)),y,z)};
  sheet(b,U,[j-1,j],row,col,type)
 }
}
function tail(b,id,hd,F,w,top,G,model){
 const hatch=id===1,exotic=id===2,cy=hatch?.752:exotic?.65:.69,ry=hatch?.125:exotic?.075:.125;
 const across=steps(hd?26:12,-1,1);
 const band=(lo,hi,k,c,t,v=1)=>sheet(b,across,[lo,hi],(u,y)=>F(w*u*v,y,k),c,t);
 // Transverse light well with an undercut lower edge.
 sheet(b,across,[0,.05,.5,.95,1],(u,v)=>F(u*w*.979,cy+ry*(v*2-1)+.033*u**4,.015+.019*sin(PI*v)),0x161320,8);
 for(let s of sides){
  const P=(u,y,k)=>F(s*u,y,k);
  const end=(u,y,k)=>F(s*w*u,y,k);
  sheet(b,steps(8,0,.992),[0,1],(u,v)=>end(u,cy-ry-.036+.038*v+.034*u**4,.044-.038*v),white,1);
  sheet(b,steps(10,0,.98),[0,1],(u,v)=>end(u,cy+ry-.014+.011*u**3+.012*v,.032+.019*v),cf,8);
  if(model===3){
   // The coast car carries broad twin light blades and a bronze surround.
   for(let j=0;j<2;j++){
    const z=.053+j*.008,cy0=.662+j*.069;
    sheet(b,steps(12),[0,1],(u,v)=>P(.239+u*.593,cy0+.025*u*u+v*.028,z),0xff3720,4);
    sheet(b,steps(12),[0,1],(u,v)=>P(.241+u*.582,cy0+.025*u*u+v*.007+.012,z+.002),0xff8760,4);
   }
   path(b,P,[[.22,.794,.046],[.709,.806,.054],[.876,.779,.063],[.899,.628,.069],[.75,.604,.057],[.237,.605,.045]],.012,0xffbf64,3,6);
  }else if(!id){
   for(let [x,r] of [[.487,.097],[.747,.116]]){
    const N=hd?36:17;
    for(let [ro,ri,d,e,c,t] of [[1.12,1.03,.032,.058,0x292334,3],[1.03,.914,.058,.06,0x440c19,0],[.915,.74,.061,.068,0xff1a18,4],[.858,.814,.07,.07,0xff9762,4],[.74,.66,.069,.061,0xcb061b,4],[.66,.497,.061,.054,0x26071c,0],[.51,.342,.065,.069,0xfa0926,4],[.342,.243,.069,.06,0xa30412,4],[.247,0,.06,.057,0x30081b,0]])annulus(b,P,x,cy+.018*(x-.47),r*ro,r*ri,d,e,c,t,N);
    if(hd)for(let j=0;j<25;j++){let a=TAU*j/25;annulus(b,P,x+cos(a)*r*.808,cy+.018*(x-.47)+sin(a)*r*.808,.0034,0,.072,.072,0xffad87,4,5)}
   }
   for(let k=0;k<2;k++)sheet(b,steps(5),[.005,.016],(u,v)=>P(.16+u*.198,cy-.038+k*.045+v,.043),k?0xfe5344:0xffab78,k?4:7);
  }else if(hatch){
   for(let j=0;j<3;j++){
    const x=.386+j*.161;
    for(let [r,c,k] of [[.032,0xfb0527,.053],[.012,0xff9557,.087]]){
     path(b,P,[[x-.04,cy-.077,k],[x+.076,cy+.078,k],[x+.121,cy+.078,k]],r,c,4,6)
    }
   }
   path(b,P,[[.19,cy+.089,.062],[.795,cy+.111,.074],[.9,cy+.043,.069]],.013,0xff3039,4);
  }else{
   for(let [off,thick,c] of [[0,.018,0xf90023],[.002,.006,0xffb568],[-.049,.009,0xff1326]]){
    const q=[[0,.023],[.28,.023],[.433,-.015],[.706,-.015],[.893,.046]];
    for(let j=1;j<q.length;j++)sheet(b,steps(4),[-thick,thick],(v,h)=>P(lerp(q[j-1][0],q[j][0],v),cy+off+h+lerp(q[j-1][1],q[j][1],v),.055+(thick===.006?.006:0)),c,4)
   }
  }
  // Air extraction and charcoal rear bumper. The middle vent is recessed between the aero blades.
  const hi=exotic?.535:cy-ry-.064;
  inset(b,P,exotic?.302:.386,.933,[[.17,.08,.87,.04],[.295,0,.951,.042],[hi-.047,.187,1,.045],[hi,.24,.895,.045]],gun,9);
  sheet(b,steps(8),[0,1],(v,k)=>P(lerp(.446,.878,v),hi-.037-.042*v+.025*k,.05+.02*k),cf,8);
  sheet(b,steps(9),[0,1],(v,k)=>P(.568+.313*v,hi-.013-.043*v+.017*k,.075),0xff1824,4);
  for(let i=0;i<3;i++)sheet(b,steps(4),[0,1],(v,k)=>P(.868-.104*v,.293+i*.042+.016*v+.012*k,.06+.02*k),0x273043,8);
  // Vertical end fins, rear spats and contrasting polished kick line.
  for(let x of [.279,.411,.866,.968]){
    const u=x*w;
    b.face(P(u,.074,.184),P(u,.175,.203),P(u,.274,.081),P(u,.073,-.26),cf,8);
    b.rod(P(u,.069,.18),P(u,.168,.196),.012,0x42485c,8,4);
  }
  sheet(b,steps(10),[0,.35,.84,1],(u,v)=>P(.27+u*.726,.064+.128*v+.055*u**3,.012+.151*v+.051*u*u),cf,8);
  path(b,P,[[.78,.121,.131],[.961,.167,.185],[1.005,.206,.104]],.012,white,1);
  if(hd)for(let j=0;j<4;j++){const x=.31+.029*j;path(b,P,[[x,.537,.057],[x+.023,.518,.059]],.005,0xa8b7cb,3,4)}
  // Titanium exhaust shells with a blue heat-affected lip and a dark bore.
  for(let [x,y,r] of outlets[id]){
   let n=hd?32:14;
   for(let [ro,ri,z,q,c,t] of [[1.07,1.02,.038,.101,0x434756,3],[1.02,1,.101,.158,0x535f98,3],[1,.943,.158,.165,0x8ed5ff,3],[.943,.861,.165,.164,0xf9e3cb,3],[.864,.813,.163,.092,0x232032,0],[.813,0,.092,.09,0x02040a,0]])annulus(b,P,x,y,ro*r,ri*r,z,q,c,t,n)
  }
 }
 band(.103,.182,.062,cf,8,.871);
 // Recessed centre diffuser below the plate.
 sheet(b,steps(16,-1,1),[0,.5,1],(u,v)=>F(u*(.433-.11*v),.079+.131*v,.161-.039*v),cf,8);
 for(let k of [-.327,-.185,.185,.327]){
   b.face(F(k,.044,.212),F(k,.176,.213),F(k,.221,.089),F(k,.048,-.19),cf,8);
   b.rod(F(k,.052,.206),F(k,.171,.206),.008,0x656578,3,4);
 }
 if(exotic)band(.183,.547,.034,gun,9,.541);
 // Recessed, model-specific plate, emblem and racing rain light.
 const py=exotic?.24:hatch?.416:.394,ph=exotic?.133:.169,pw=exotic?.301:.381;
 b.box([0,py,2.342],pw+.074,ph+.043,.071,trim);
 mark(b,0,(u,v)=>[(u-.5)*pw,py+(v-.5)*ph,2.387],6);
 mark(b,1,(u,v)=>F((u-.5)*(exotic?.56:.31),cy+(exotic?-.103:.016)+(v-.5)*.042,.052),4);
 if(!exotic){b.box([0,.139,2.413],.154,.07,.054,dark);for(let i=-3;i<=3;i++)for(let j=0;j<2;j++)b.box([i*.018,.122+j*.024,2.442],.013,.017,.006,0xf61322,4)}
}
function nose(b,id,hd,F,w,top,G){
 const hatch=id===1,exotic=id===2;
 // Negative-space grille and front apron are wrapped around the nose, not stamped flat.
 inset(b,F,-.534,.534,[[.135,.01,.99,.074],[.197,0,1,.059],[.37,.134,.866,.044],[exotic?.408:hatch?.49:.434,.179,.821,.038]],gun,9,14);
 const chin=(u,v)=>F(w*1.096*u,.074+v*.07+.025*u**2,.187-.014*v-.053*u**2);
 sheet(b,steps(30,-1,1),[0,.56,1],chin,cf,8);
 sheet(b,steps(30,-1,1),[0,.56,1],(u,v)=>mix(chin(u,1),F(u*w,.151,-.097),v),0x343844,8);
 for(let s of sides){
  const P=(x,y,k)=>F(s*x,y,k);const h=exotic?.443:hatch?.589:.517;
  inset(b,P,.507,.9,[[.185,0,.92,.097],[.263,.084,1,.076],[h-.108,.274,.983,.055],[h-.071,.31,.873,.049]],0x414c5f,9);
  for(let i=0;i<3;i++)sheet(b,steps(5),[0,1],(u,v)=>P(.616+u*.24,.223+i*.047+.007*u+.017*v,.098+.024*v),0x333e55,8);
  path(b,P,[[.469,.17,.166],[.599,h-.082,.08],[.862,h-.046,.073]],.017,white,1);
  for(let j=0;j<2;j++){
   let y=.206+j*.061;
   sheet(b,steps(4),[0,1],(a,v)=>P(.767+a*.204,y+a*.038-v*.021,.005+v*(.133-.052*a)),cf,8);
  }
  // Recessed swept-back headlamps with twin projectors and wraparound daylight blades.
  const lens=(u,v,k=0)=>P(.348+u*.544+.051*v,h-.063+.025*u+v*(exotic?.079:.116)-.025*u**4,.04+k);
  sheet(b,steps(10),[0,1],(u,v)=>lens(u,v),trim,8);
  if(exotic){
    // Recessed laser blade and a pair of rising light signatures on the wheel crowns.
    for(let i=0;i<2;i++)sheet(b,steps(12),[.12,.25],(u,v)=>lens(.124+u*.822,v+i*.4,.026),0xb2fdff,7);
    for(let i=0;i<2;i++){
     const edge=(u,v,z=0)=>top(s*(.723+.098*i+.081*u+.037*v),-2.279+u*(.342+.082*i),.009+z);
     sheet(b,steps(8),[-.56,1.49],(u,v)=>edge(u,v),trim,8);sheet(b,steps(8),[0,.61],(u,v)=>edge(u,v,.007),0xe1ffff,7)
    }
  }else for(let x of (hatch?[.542,.754]:[.537,.683,.799])){
   const n=hd?24:12,r=hatch?.061:.045;
   for(let [o,i,z,c,t] of [[1,.71,.055,gun,3],[.71,.39,.061,0xa4e8ff,7],[.418,0,.063,0xfbffff,7]])annulus(b,P,x,h+.007,r*o,r*i,z,z+.004,c,t,n)
  }
  for(let [a,q,c,t] of [[-.01,.025,0xe5fcff,7],[.94,1.065,0xbaffff,7]])sheet(b,steps(12),[a,q],(u,v)=>lens(u,v,.029),c,t);
  path(b,P,[[.416,h+.045,.077],[.355,h-.048,.081],[.557,h-.072,.081]],.012,0xdbfbff,7);
  if(hatch){
   path(b,P,[[.508,h-.121,.084],[.883,h-.089,.078]],.016,0xffc325,7);
   for(const [ro,ri,z,c,t] of [[.088,.066,.131,0x434757,8],[.065,.038,.135,0xffbd17,7],[.038,0,.139,0xfff4c5,7]])annulus(b,P,.744,.327,ro,ri,z,z+.007,c,t,18);
  }
  // Vents follow the hood crown, including when viewed from the driver's seat.
  const vent=(u,v,k=0)=>top(s*(.309+.309*u+.056*v),-1.967+v*.665,.009+k);
  sheet(b,steps(6),steps(7),(u,v)=>vent(u,v),cf,8);
  for(let j=0;j<(hatch?4:6);j++){
   let v=.09+j*(hatch?.204:.142);sheet(b,steps(5),[0,1],(u,a)=>vent(.06+u*.88,v+.071*a,.009+a*.016),gun,8);
  }
  if(hd)for(let j=0;j<4;j++){
   let z=-1.638+j*.109;sheet(b,steps(6),[0,1],(u,v)=>top(s*(.754+.138*u),z+.052*v+.047*u,.009),cf,8)
  }
  for(let j=0;j<2;j++)sheet(b,steps(5),[0,1],(u,v)=>P(.061+.299*u,h-.079-j*.044+.021*v,.057),cf,8);
  path(b,P,[[0,h-.024,.068],[.076,h+.003,.052]],.012,silver,3,6)
 }
}
function aero(b,id,hd,top,G){
 const hatch=id===1,exotic=id===2;
 const width=hatch?.877:exotic?1.037:1.065,level=hatch?1.451:exotic?.963:1.207,z=hatch?1.79:exotic?2.163:2.157;
 // An integrated bridge on the exotic, roof-mounted rally visor and a two-element GT foil.
 const foil=(u,v,k=0)=>[width*u,level+.037*u*u+.054*v-.027*sin(v*PI)+k,z+.09*u*u+(v-.51)*(hatch?.429:exotic?.242:.296)];
 for(let s of sides){
  const strut=(d,y,x=0)=>[s*((hatch?.632:exotic?.874:.589)+x),y,z+d];
  if(hatch){
   b.face(strut(-.36,1.336),strut(-.266,level),strut(.158,level+.039),strut(.206,1.115),cf,8);
   path(b,strut,[[-.376,1.348],[-.237,level],[.116,level+.032]],.026,white,1);
  }else if(!exotic){
   for(let x of [-.032,.032]){
    panel(b,strut,[[-.316,.821,x],[-.116,level+.051,x],[-.063,level+.052,x],[-.211,.848,x]],cf,8);
    panel(b,strut,[[-.132,.867,x],[.006,level+.061,x],[.067,level+.061,x],[-.044,.862,x]],cf,8);
    panel(b,strut,[[-.236,.866,x],[-.206,.933,x],[-.073,.955,x],[-.109,.875,x]],cf,8);
    b.rod(strut(-.174,.915,x),strut(-.064,level-.069,x),.009,0xb0cdde,3,5);
    path(b,strut,[[-.283,.889,x],[-.111,level+.048,x],[.074,level+.061,x]],.012,gun,3);
   }
   b.box(strut(-.211,.89),.126,.066,.273,cf,8);
   b.box(strut(-.039,level+.045),.099,.044,.18,cf,8);
  }else{
   for(let i=0;i<3;i++){
    const v=i*.023;panel(b,strut,[[-.211,.748,v],[.036,level+.034,v],[.176,level+.062,v],[.061,.759,v]],cf,8);
   }
   for(let j=0;j<2;j++)sheet(b,steps(7),[0,1],(u,v)=>top(s*(.8-.197*u),1.25+j*.36+v*.26+.061*u,.014),cf,8)
  }
  if(!exotic){
   const outer=(d,h,k=.013)=>[s*(width+k+h*.12),level+h,z+.074+d];
   const corners=[[-.19,-.088],[-.144,.124],[.154,.173],[.228,-.009],[.178,-.088]];
   panel(b,outer,corners,cf,8);panel(b,outer,corners.map(([x,y])=>[x,y,-.012]),cf,8);
   path(b,outer,[...corners,corners[0]],.009,white,1,5);
   mark(b,2,(u,v)=>outer(.014+(.5-u)*s*.26,.054+(v-.5)*.049,.018),3);
  }
 }
 const div=steps(hd?22:10,-1,1);
 sheet(b,div,steps(6),(u,v)=>foil(u,v),cf,8);sheet(b,div,steps(4),(u,v)=>foil(u,v,-.034),cf,8);
 for(let v of [0,1])sheet(b,div,[-.034,0],(u,k)=>foil(u,v,k),v?white:cf,v?1:8);
 if(!hatch&&!exotic){
  sheet(b,div,[0,1],(u,v)=>add(foil(u,1),[0,.016+v*.043,-.04+.09*v]),cf,8);
  sheet(b,div,[-.022,.019],(u,v)=>add(foil(u,1),[0,.053+v,.049]),cf,8);
  mark(b,9,(u,v)=>add(foil(1.39*(u-.5),1),[0,.051+(v-.5)*.043,.058]),16,1);
 }
 if(hd)mark(b,2,(u,v)=>foil((u-.5)*1.11,.738-v*.543,.008),18,5);
 b.wingEnd=b.p.length/3;
 const stopY=hatch?1.383:exotic?.801:.854;
 if(hatch)b.box([0,stopY,1.775],.47,.028,.042,0xfa1233,4);
 else b.box([0,stopY,2.15],.422,.02,.089,0xec0a2b,4);
}
// Marlin: an open-top twin-fairing roadster, yacht-blue and ivory with copper detailing.
function marlin(b,hd,top){
 const tan=0xad592b,blue=0x0b2645,copper=0xfaa455;
 const wind=(u,v)=>[u*(.843-.099*v),.777+.313*v-.058*u*u+.039*sin(PI*v),-.993+v*.435+.237*u*u];
 sheet(b,steps(24,-1,1),steps(6),wind,0xbde3ef,2);
 for(let i of [0,1])for(let j=0;j<20;j++)b.rod(wind(j/10-1,i),wind((j+1)/10-1,i),i?.023:.036,blue,8,6);
 b.box([0,.802,.027],1.491,.031,1.251,0x0b131e);
 b.box([0,.844,-.519],1.41,.124,.216,blue);
 for(const s of sides){
   let p=(x,y,z)=>[s*x,y,z];
   b.rod(wind(s,0),wind(s,1),.033,silver,3,7);b.rod(wind(s,1),p(.824,.803,-.134),.018,blue,8);
   const seat=(u,v)=>p(.388+.213*sin(u)*v,.849+.247*(1-v*v)+.057*cos(u)*v,.36+.139*v*cos(u));
   sheet(b,steps(20,0,TAU),steps(8),seat,tan,0);b.box(p(.388,.912,.349),.384,.134,.14,0x6a3328);
   sheet(b,steps(16,0,TAU),steps(8,-PI/2,PI/2),(a,l)=>p(.388+.132*cos(a)*cos(l),1.033+.116*sin(l),.32+.078*sin(a)*cos(l)),0xb87739,0);
   const arc=a=>p(.388+cos(a)*.211,1.001+.171*sin(a),.507);
   for(let j=0;j<14;j++)b.rod(arc(j*PI/14),arc((j+1)*PI/14),.039,0xc3d3da,3,7);
   for(let j of sides)b.rod(p(.388+j*.211,.801,.506),p(.388+j*.211,1.013,.506),.039,silver,3,7);
   // Sculpted twin headrest humps taper into the rear deck.
   const hump=(u,v)=>{let z=.524+v*1.277,t=top(s*(.425+cos(u)*.281*(1-v*.46)),z,-.01);t[1]+=(.035+.251*sin(u))*(1-v)**1.07;return t};
   sheet(b,steps(16,0,PI),steps(17),hump,white,1);
   for(let i=0;i<14;i++)b.tri(hump(i*PI/14,0),hump((i+1)*PI/14,0),p(.401,.831,.523),blue,8);
   for(let i=0;i<3;i++)sheet(b,steps(7),[0,1],(u,v)=>top(s*(.022+u*.144),.664+i*.109+.066*v,.014),cf,8);
   b.rod(p(.762,.819,-.539),p(1.013,.89,-.588),.023,copper,3);
   sheet(b,steps(16,0,TAU),steps(8,-PI/2,PI/2),(a,l)=>p(1.023+.133*cos(a)*cos(l),.89+.062*sin(l),-.612+.089*sin(a)*cos(l)),blue,8);
   path(b,p,[[.814,.811,-.622],[.816,.82,.562],[.74,.878,.743]],.012,copper,3,5);
   // Narrow pill lamps on the rear flanks, flush lip rather than a large wing.
   for(let k=0;k<12;k++){
    const t=u=>top(u*s,2.228,.027);b.rod(t(k*.079),t((k+1)*.079),.021,blue,8,6)
   }
 }
 // Visored driver with a two-tone racing helmet inside the cockpit.
 const helmet=(a,v)=>[-.385+.167*cos(a)*cos(v),1.114+.187*sin(v),.057+.182*sin(a)*cos(v)];
 for(let [lo,hi,col,tag] of [[-1.57,-.52,0x142238,8],[-.52,-.29,0xeb8929,3],[-.29,.23,0x2c4f7a,2],[.23,.32,0xf9bd74,3],[.32,1.571,white,1]])sheet(b,steps(24,0,TAU),steps(6,lo,hi),helmet,col,tag);
 sheet(b,steps(14,0,TAU),steps(6,-PI/2,PI/2),(a,l)=>[-.384+.251*cos(a)*cos(l),.925+.104*sin(l),.071+.13*sin(a)*cos(l)],blue,8);
 for(let k of sides)b.rod([-.38+k*.212,.935,.037],[-.37+k*.124,.883,-.297],.052,blue,8,8);
 const steer=a=>[-.367+cos(a)*.129,.894+.109*sin(a),-.311+.039*sin(a)];
 for(let i=0;i<20;i++)b.rod(steer(i*PI/10),steer((i+1)*PI/10),.014,trim,0,6);
 for(let k of [-1,0,1])b.rod([-.367,.894,-.311],steer(-PI/2+k*1.98),.015,silver,3,5);
}
function kaede(b,hd,top){
 // Hill-climb car: external cage on the roof, low amber headlight pod,
 // quick-release splash guards and four offset rally beams.
 const bronze=0xf2a33e;
 for(let s of sides){let p=(x,y,z)=>[s*x,y,z];
  path(b,p,[[.565,1.424,-.204],[.562,1.533,-.161],[.553,1.544,.768],[.553,1.43,.839]],.027,trim,8,6);
  for(const z of [-.938,1.829]){
   b.face(p(.795,.349,z),p(1.079,.348,z),p(1.071,.065,z+.047),p(.823,.063,z+.047),0xbc241c);
   b.rod(p(.826,.121,z+.05),p(1.061,.121,z+.05),.012,0xffdb91,0,4)
  }
  for(let pos of [.141,.42]){
   const F=(x,y,z)=>p(pos+x,.679+y,-2.419-z);
   annulus(b,F,0,0,.137,0,-.129,-.132,0x181b22,8,18);
   for(let [ro,ri,z,Z,c,t] of [[.139,.137,-.13,.02,trim,8],[.137,.118,.02,.027,0x899296,3],[.119,.09,.026,.029,0xffb649,7],[.09,.017,.029,.034,0xffefb8,7],[.016,0,.035,.04,white,7]])annulus(b,F,0,0,ro,ri,z,Z,c,t,hd?22:12);
   if(hd)for(let x of [-.068,0,.068])b.rod(F(x,-.098,.042),F(x,.098,.042),.005,0x63504a,0,4)
  }
  b.rod(p(.961,.169,-2.259),p(.714,.094,-2.432),.021,bronze,3);
  b.rod(p(.498,.689,2.306),p(.739,.907,2.228),.019,trim,8);
  for(let j=0;j<3;j++)b.box(p(.73,.382+j*.048,2.282),.17,.016,.029,0xec4d16,4)
 }
 for(let z of [-.155,.272,.76])b.box([0,1.532,z],1.313,.037,.094,trim);
 b.box([0,1.572,-.21],1.272,.096,.122,0x1e222f);for(let i=-9;i<=9;i++)b.box([i*.062,1.574,-.278],.054,.044,.018,Math.abs(i)<7?0xffedd2:0xff6e1e,7);
 b.box([0,.537,-2.381],1.221,.063,.081,cf,8);
 for(let j of [-1,1]){
  b.rod([j*.495,1.451,1.11],[j*.63,1.87,1.23],.008,trim,0,4);
  b.box([j*.517,1.298,1.756],.164,.032,.48,bronze,3);
 }
}
