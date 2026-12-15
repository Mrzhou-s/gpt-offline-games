import {PI,TAU,cos,sin,rng,add,mul,mix,tint,blend} from './core.js';

// Distances in this module are absolute stations, so jumping to a replay frame
// regenerates exactly the same scenery as driving past it.
export function buildLandmarks(route,lo,hi,b,shadow,show=false){
 const {index:id,w}=route,inside=d=>lo<=d&&d<hi;
 const rod=(a,c,r,col,n=6,r2=r)=>b.rod(a,c,r,col,0,n,r2);
 const post=(a,h,r,col,n=12,r2=r)=>rod(a,add(a,[0,h,0]),r,col,n,r2);
 const top=(p,h)=>add(p,[0,h,0]);
 const rand=rng(9329+lo);
 function circle(center,r,y,h,c,n=24){
  let p=i=>add(center,[r*cos(i*TAU/n),y,r*sin(i*TAU/n)]);
  for(let i=0;i<n;i++){const a=p(i),d=p(i+1);b.face(a,d,top(d,h),top(a,h),tint(c,.87+.14*cos(i*TAU/n)));b.tri(top(a,h),top(d,h),top(center,y+h),tint(c,1.09))}
 }
 function island(x,d,size,level){
  let o=route.xyz(d,x);o[1]=route.sea??-14;
  // A shallow dark contact ring hides the water-to-rock join and gives the
  // small islands a grounded silhouette from elevated roam cameras.
  circle(o,size*1.03,-.86,.2,0x1e3942,18);
  const shape=Array.from({length:36},(_,i)=>{let a=i*TAU/36,r=rand(.83,1.08)*size;return [cos(a)*r,rand(-1,1),sin(a)*r*.76]});
  const rows=[[1.14,-1,0x5fd7e8],[1.07,.4,0xffefc4],[.95,1.4,0x536177],[.76,level*.83,0x354956],[.47,level,0x457847],[0,level+.1,0x79a749]];
  for(let j=1;j<rows.length;j++)for(let i=0;i<36;i++){
   const edge=(i,j)=>{let [a,h]=rows[j],[x,y,z]=shape[i%36];return add(o,[x*a,h+y*(j>1?1.75:.2)*a,z*a])};
   const p=edge(i,j-1),q=edge(i+1,j-1),s=edge(i,j),t=edge(i+1,j),c=rows[j][2],shade=.94+.08*cos(i*TAU/36+d*.03+j*.41);const foot=tint(c,shade*rand(.71,1.04)*(j===3?.66:.83)),crest=tint(c,shade*rand(.83,1.22));
   const tag=j===2||j===3?18:0;
   b.tri(p,q,s,[foot,foot,crest],tag);b.tri(q,t,s,[foot,crest,crest],tag)
  }
  return top(o,level)
 }
 function turbine(x,d,scale){
  let o=route.xyz(d,x);o[1]=route.sea??-14;let h=scale*54;circle(o,3.2*scale,0,4.4,0x323f55,12);circle(o,3.3*scale,4.4,.81,0xffbd25,12);
  post(top(o,3.6),h-3.6,1.88*scale,0xe6eff7,11,.94*scale);let hub=add(o,[0,h,1.9]);b.box(top(o,h),2.85,2.54,5.4,0xc6d5e2);
  const uv=Array.from({length:4},()=>[hub[0],hub[1]]);
  for(let i=0;i<3;i++){
   let a=i*TAU/3+d*.79;
   const p=(r,t)=>add(hub,[(cos(a)*t+sin(a)*r)*scale,(cos(a)*r-sin(a)*t)*scale,2.13]);
   let prev;for(let [r,f,t] of [[0,-.51,.51],[7,-1.24,1.63],[27,.23,1.86],[32,1.04,2.1],[35,1.9,2.18]]){
    let cur=[p(r,f),p(r,t)];if(prev)b.face(...prev,cur[1],cur[0],r===32?0xff653c:0xfffbed,4,uv);prev=cur
   }
  }
  b.rod(hub,add(hub,[0,0,3.35]),2.12,0xebf6ff,0,12,.01)
 }
 function lighthouse(x,d,H){
   let o=island(x,d,42,14);
   circle(o,8.14,-.63,1.04,0x373b39);circle(o,7.61,.41,.33,0x918772);
   circle(o,7,.74,1.56,0xeee1bc);
   for(let i=0;i<8;i++){
    const a=TAU*i/8;
    const footing=add(o,[5.52*cos(a),.67,5.52*sin(a)]);
    b.rod(footing,add(o,[4.91*cos(a),4.47,4.91*sin(a)]),.74,0xbaad95,20,5,.22)
   }
   for(let i=0;i<5;i++)post(top(o,1+H*i/5),H/5,5.2-1.9*i/5,i%2?0xf13d29:0xfff6df,18,5.2-1.9*(i+1)/5);
   for(let i=0;i<5;i++)b.box(add(o,[0,5+H*i/5,5.06-i*.38]),1.04,1.74,.4,0x27354b);
   // Granite footing, shaded sill courses and balcony lip.
   circle(o,6.13,-.38,.64,0x4a535d);
   circle(o,5.84,.26,.28,0xb9b8aa);
   for(let i=0;i<5;i++){
    const sill=add(o,[0,4.06+H*i/5,5.06-i*.38]);
    b.box(sill,1.48,.21,.77,0xffedce);
    b.box(top(sill,-.18),1.26,.15,.58,0x594850)
   const pane=add(o,[0,4.23+H*i/5,5.24-i*.38]);
   b.box(pane,.84,.73,.11,i%2?0xffd58b:0x8fc6ca,15);
   b.box(add(pane,[0,.02,.071]),.09,.68,.035,0x27354b);
   b.box(add(pane,[0,.02,.071]),.76,.075,.035,0x27354b);
   }
   let p=top(o,H+1);circle(p,4.91,-.25,.25,0x39435a);circle(p,5.1,0,1.42,0x162744);circle(p,3.31,1.44,5.38,0xfff5a9);b.box(top(p,4.24),6.43,.31,6.43,0xffce7d,15);circle(p,4.23,6.82,.61,0x422d42);post(top(p,7.43),3.14,4.24,0xe62336,16,.04);
   for(let i=0;i<12;i++){let v=i*TAU/12;post(add(p,[3.41*cos(v),1,3.41*sin(v)]),6,.161,0x2a253a,5);post(add(p,[4.75*cos(v),1,4.75*sin(v)]),2.08,.099,0x394259,4)}
   for(let i=0;i<12;i++){
    const a=i*TAU/12,inner=3.39,outer=4.75;
    rod(add(p,[inner*cos(a),1.94,inner*sin(a)]),add(p,[inner*cos(a+TAU/12),1.94,inner*sin(a+TAU/12)]),.085,0xb4bfbd,5);
    if(i%2===0)rod(add(p,[inner*cos(a),1.12,inner*sin(a)]),add(p,[outer*cos(a),1.12,outer*sin(a)]),.06,0x4c5960,5);
   }
   circle(p,4.8,2.91,.13,0x394259);post(top(p,9.6),5,.125,0x212d42);b.box(add(o,[-10,3,0]),10,6,6,0xffedd3);b.box(add(o,[-10,6,0]),11,1.5,7,0xb63539)
 }
 if(route.roam)return {island,turbine,lighthouse,lamp,pagoda,gate,wheel};
 if(id===0){
  if(show&&inside(0))lighthouse(83,0,39);
  for(const [distance,x] of [[4220,74],[4330,-83],[4490,105],[4560,61],[4690,-84],[4850,85],[4970,63],[5060,114],[7824,66],[7952,-58],[8056,89]])if(inside(distance))turbine(x,distance,rand(.77,1.29));
  for(const [distance,x,h] of [[366,82,44],[1770,96,29],[6200,57,37],[6730,-62,35],[8040,146,33]])if(inside(distance))lighthouse(x,distance,h);
  if(lo>4020&&lo<6900&&lo%160===0)island(rand(65,121),lo+24,rand(21,38),rand(8,21));
  return;
 }
 function lamp(o,scale){const p=h=>top(o,h*scale);post(p(-.85),.23,.26*scale,0x241c2d,7);post(p(-.66),.31*scale,.32*scale,0xff5024,8,.52*scale);b.rod(p(-.35),p(.39),.52*scale,0xff9e25,15,8);post(p(.39),.31*scale,.52*scale,0xfc5226,8,.34*scale);post(p(.7),.15*scale,.35*scale,0x312138,8);for(let i of[-.24,.25])post(p(i),.046*scale,.536*scale,0xcc3626,8);post(p(-1.24),.4*scale,.051,0xe44423,4)}
 function pagoda(d,x,size){let o=route.xyz(d,x,5);
  // Sunlit ledges taper down to the water. The lowest frustum extends below the sea plane.
  if(!route.terrace){
   const drop=o[1]+51;post(top(o,-drop),drop-2,23*size,0x45243d,12,8.85*size);
   for(let i=0;i<4;i++){let half=(13.4-i*1.02)*size;b.box(top(o,-8+i*1.56),half,1.73,half,i%2?0x9a4533:0x652935)}
  }
  for(let i=0;i<5;i++){
   let r=(10.5-i*1.22)*size,c=top(o,i*6*size);
   b.box(c,1.37*r,5*size,1.37*r,0x992a25);b.box(top(c,.23*size),r*1.39,2*size,1.39*r,0xffaf4a);
   for(let j=-3;j<=3;j++)for(let s of [-1,1]){b.box(add(c,[r*j*.215,0,s*r*.7]),.21,4*size,.27,0x59152a);b.box(add(c,[s*r*.7,0,r*j*.215]),.27,4*size,.21,0x59152a)}
   for(let k=0;k<4;k++){
    let a=k*PI/2;const p=(u,z,y)=>add(c,[(u*cos(a)-z*sin(a))*r,y*size,(z*cos(a)+u*sin(a))*r]);
    for(let j=-4;j<4;j++){let roof=(u,h)=>p(u,1,2.03+1.84*u**4+h);let u=j/4,v=u+.25;
     b.face(roof(u,0),roof(v,0),p(v*.41,.41,5.61),p(u*.41,.41,5.61),tint(0x302038,1-.12*k));b.face(roof(u,0),roof(v,0),roof(v,-.37),roof(u,-.37),0xff7130);
    }
   }
   // Door panels, hanging lanterns and upturned eave tips give each tier a
   // distinct temple silhouette without changing its original footprint.
   b.box(add(c,[0,2.27*size,r*.72]),1.24*size,2.18*size,.18,0x24172b);
   b.box(add(c,[0,3.39*size,r*.84]),1.62*size,.22*size,.26,0xffbc59,15);
   for(let s of [-1,1]){
    const lantern=add(c,[s*r*.62,1.52*size,r*.84]);
    b.rod(lantern,add(lantern,[0,-.63*size,0]),.09*size,0x2c1c2d,0,5,.05*size);
    b.box(add(lantern,[0,-.8*size,0]),.22*size,.28*size,.22*size,0xff6c32,15);
    b.rod(add(c,[s*r*.91,2.82*size,0]),add(c,[s*r*1.07,2.82*size,0]),.07*size,0xffc15a,0,5,.035*size);
   }
  }post(top(o,29*size),8*size,.75*size,0xfdb13f,8,.01)
 }
 function gate(d){let a=route.frame(d),p=a.point;
  for(let s of[-1,1]){let x=s*(w+1.56);post(p(x,-1.2),13, .64,0xd62b14,10,.47);post(p(x,-1.2),3.38,.71,0x241935,10);post(p(x,2.11),.19,.74,0xffc043,10);b.box(p(x,11.51),1.49,.53,1.57,0x2f1425);rod(p(x*.8,9.3),p(x*.8,7.51),.062,0x422039);lamp(p(x*.8,7.89),1.29)}
  b.box(p(0,9.52),mul(a.r,24.1),.81,mul(a.f,.66),0xde3917);b.box(p(0,10.38),1.82,2.91,.98,0xffac35);b.box(p(0,10.38),1.51,2.7,1.08,0x381935);
  for(let i=-8;i<8;i++){let x=i*1.74,k=x+1.74,h=u=>11.61+(u/14)**4*1.24;for(let [y,H,c] of [[0,1,0xe34116],[.98,.16,0xffc768],[1.12,.48,0x211932]]){
    const edge=j=>p(j,h(j)+y,-.63);b.face(edge(x),edge(k),top(edge(k),H),top(edge(x),H),c);b.face(top(edge(x),H),top(edge(k),H),p(k,h(k)+y+H,.8),p(x,h(x)+y+H,.8),c)
   }}
  // The curved roof and posts cast their own directional shadows.
 }
 if(id===1){
  if(show){if(inside(-42))gate(-42);if(inside(4))pagoda(4,51,1.93);}
  for(let [d,x,z] of [[335,38,1.25],[1220,48,1.52],[2480,39,1.37],[4912,47,1.17],[5804,35,1.52],[6520,42,1.28],[6956,-63,1.59],[8280,52,1.27],[9520,37,1.38]])if(inside(d))pagoda(d,x,z);
  for(let d of [186,264,332,418,497,1206,1270,1350,5536,5616,5696,5776,5856,5936,6016,6104,6200,6304,7840,7896,7952,8008,8064,9464,9544])if(inside(d))gate(d);
  for(let d=lo;d<hi;d+=16)if(d>=-110&&d<513||d>1184&&d<1428||d>5500&&d<6380||d>7800&&d<8080||d>9190&&d<9740){let f=route.frame(d);
   for(let s of[-1,1]){let x=(w+1.34)*s;post(f.point(x,0),5.1,.134,0x4a1723,7);b.box(f.point(x-.59*s,4.78),mul(f.r,1.92),.22,mul(f.f,.21),0x902720);lamp(f.point(x-s*1.08,3.89),.97)}
  }return
 }
 function wheel(d,x,r){
  const f=route.frame(d),o=f.point(x,r*.93),hot=0xff429a,blue=0x4affed;
  const node=(angle,radius,z=0)=>add(o,add(mul(f.r,radius*cos(angle)),add([0,radius*sin(angle),0],mul(f.f,z))));
  for(let k of[-1,1])for(let v of[-1,1])rod(node(0,0,v*3),f.point(x+k*r*.58,-30,v*12),1.1,0x50429d);
  // The rotor turns in the road-local vertical plane; cabin offsets turn with
  // the rim, but each little gondola stays upright under gravity.
  const start=b.p.length/3,cabins=[];
  for(let i=0;i<64;i++){
    const a=i*TAU/64,u=(i+1)*TAU/64;
    rod(node(a,r,2.33),node(u,r,2.33),.31,0x97edff,5);
    rod(node(a,r),node(u,r,2.33),.137,0xd262d4,4);
    rod(node(u,r),node(a,r,2.33),.13,0x56d6ff,4);
    const lamp=node(a,.943*r,-.31);
    b.box(lamp,.76,.76,.76,i%4===0?0xffe481:0x91eaff);
    if(i%4===0)rod(node(a,.086*r,2.31),node(a,r,2.33),.22,0xdd8bfc,5)
  }
  rod(node(0,0,-2),node(0,0,3.15),r*.066,0x812f99,16);
  rod(node(0,0,-2.02),node(0,0,-2.35),r*.049,0xffe68f,16);
  for(let i=0;i<64;i++){let a=i*TAU/64,u=(i+1)*TAU/64;
   for(let k of[.86,1])rod(node(a,r*k),node(u,r*k),.51,k===1?hot:blue,5);
   rod(node(a,r*.86),node(u,r),.31,0x948cff,4);rod(node(a,r),node(u,r*.86),.29,0x785dff,4);
   if(i%2===0){rod(node(a,r*.08),node(a,r*.86),.12,i%6===0?0x71fffa:0xba75ff,5);
    const center=top(node(a,r,-1.77),-1.94),color=i%4===0?blue:hot;
    const begin=b.p.length/3;
    const part=(x,y,z,w,h,l,c)=>b.box(add(add(top(center,y),mul(f.r,x)),mul(f.f,z)),mul(f.r,w),h,mul(f.f,l),c);
    part(0,0,0,3.37,2.72,2.67,0x262547);
    part(0,1.27,0,3.77,.44,3.02,color);
    part(0,-1.04,0,3.55,.79,2.89,color);
    part(0,-.61,0,3.56,.133,2.91,0xffe2ae);
    for(let s of [-1,1]){
     part(s*1.51,0,-1.39,.156,2.41,.219,0xdda9a0);
     part(s*.796,.19,-1.37,1.37,1.36,.091,i%3?0xae8054:0x5994b1);
     part(s*.81,.79,-1.44,1.35,.08,.083,0xffffde);
     part(s*1.697,.25,0,.096,1.29,2.31,0x4b658b)
    }
    part(0,1.91,.85,.36,1.21,.48,0x665677);
    cabins.push([begin,a,b.p.length/3])
   }
  }
  for(let k of[.11,.06])for(let j=0;j<16;j++)rod(node(j*PI/8,r*k),node((j+1)*PI/8,r*k),.67,0xffca73);
  const px=cos(f.a)*o[0]+sin(f.a)*o[2];
  for(let i=start;i<b.p.length/3;i++){b.u[2*i]=px;b.u[2*i+1]=o[1];b.c[i*4+3]=7+f.a}
  for(let [k,a,end] of cabins)for(let i=k;i<end;i++){
    b.u[2*i]=r*cos(a);b.u[2*i+1]=r*sin(a);b.c[i*4+3]=11+f.a;
  }
 }
 for(let [d,x,r] of [[1860,69,44],[6880,74,48],[7400,-68,43],[11100,94,54]])if(inside(d))wheel(d,x,r);
 for(let d=lo;d<hi;d+=16)if((d>=8864&&d<9600)||(d>=10912&&d<11296)){
  let f=route.frame(d),w0=w+1.32,k=d/16,c=blend(0x27fffb,0xf328bc,.5+.5*sin(k*.37));
  if(route.spans.some(([a,h])=>Math.min(Math.abs(d-a-76),Math.abs(d-h+76))<8)||route.signs.some(p=>Math.abs(p-d)<9))continue;
  for(let s of [-1,1]){const pts=[[s*w0,-.39],[s*w0,5.6],[s*(w0-3.7),9.2],[0,10.41]];
   for(let i=1;i<4;i++){const a=f.point(...pts[i-1]),q=f.point(...pts[i]);rod(a,q,.52,0x39386a,6);rod(add(a,mul(f.f,-.49)),add(q,mul(f.f,-.49)),.192,c,6)}
   shadow.face(f.point(s*w,.031),f.point(s*(w-3),.031),f.point(s*(w-4),.031,4),f.point(s*w,.031,5),c,.129)
  }
 }
}
