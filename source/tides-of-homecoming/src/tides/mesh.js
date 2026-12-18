// Coordinates are in metres. +z points to the horizon, +y is up.
const mailPorts=[
  {name:'曙光塔',x:-23,z:-23,r:12,dock:[-7,-23],top:3.3,color:'#ffa950',stamp:'灯塔亮了，船只可以回家了。'},
  {name:'珊瑚街',x:28,z:-13,r:15,dock:[9,-13],top:2.6,color:'#ff8395',stamp:'猫店长捎来了一篮柑橘。'},
  {name:'天鲸星台',x:6,z:82,r:16,dock:[5,62],top:4.2,color:'#b597ff',stamp:'星台寄来一张会唱歌的海图。'},
  {name:'薄荷风丘',x:-66,z:48,r:17,dock:[-45,46],top:4.8,color:'#80f7cd',stamp:'风磨好的面粉刚好够烤两份面包。'},
  {name:'千灯祠',x:79,z:43,r:16,dock:[60,36],top:4.1,color:'#f57543',stamp:'守夜人点了一盏引路灯。'},
  {name:'落玉瀑',x:61,z:-70,r:15,dock:[47,-57],top:3.4,color:'#64d8ff',stamp:'瀑布后的回声，原来是鲸的歌。'}
];
const bridgeFootings=[-21,21].map(x=>({x,z:11,r:9,top:3.2}));
const seaStacks=[
  [-52,-77,9,17],[-43,-72,4,7],[-84,-16,7,18],[-92,-11,5,11],
  [-33,86,6,12],[-29,92,4,6],[44,70,8,13],[50,75,4,7],
  [98,-23,9,16],[90,-29,4,8],[-8,-103,5,11]
].map(([x,z,r,top])=>({x,z,r,top}));
const coastlines=[...mailPorts,...bridgeFootings,...seaStacks];
const postBuoys=[...mailPorts.map(port=>port.dock),[0,32]];
const breezeMarks=[
  [0,-38],[0,-5],[0,11],[0,26],[-25,37],[-35,41],[-40,13],[-30,0],
  [-20,53],[27,51],[42,43],[54,17],[20,-40],[34,-49],[65,-5],
  [71,-36],[-13,-52],[12,-72],[0,46],[2,54]
];
const seaWood='#784132',deepWood='#41233c',brass='#ffc562',stucco='#ffe6be',skyGlass='#294573';
const doorLight='#ffbd50';
const lampColor='#ffed9b';
function vecUnit(x,y,z) {
  const d=Math.hypot(x,y,z)||1;
  return [x/d,y/d,z/d];
}
function vecCross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
function meshTint(hex){
  const c=parseInt(hex.slice(1),16);
  return [c>>16,(c>>8)&255,c&255].map(n=>n/255);
}

// Batches are packed once. Positions, face normals, sRGB paint and a material
// identifier share a single vertex buffer per independently moving object.
function shipyard() {
  let vertices=[];
  let origin=[0,0,0],yaw=0;
  const colors=new Map();
  function tint(color) {
    if(!colors.has(color))colors.set(color,meshTint(color));
    return colors.get(color);
  }
  function local([x,y,z]){
    return [origin[0]+cos(yaw)*x+sin(yaw)*z,origin[1]+y,origin[2]+cos(yaw)*z-sin(yaw)*x];
  }
  function at(x,y,z,angle,draw) {
    const prev=origin,rotation=yaw;
    origin=local([x,y,z]);yaw+=angle;
    draw();
    yaw=rotation;origin=prev;
  }
  function point(p,n,rgb,material){
    vertices.push(p[0],p[1],p[2],n[0],n[1],n[2],rgb[0],rgb[1],rgb[2],material);
  }
  function face(points,paint,material=0) {
    const world=points.map(local);
    const [a,b,c]=world;
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
    const v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=vecUnit(...vecCross(u,v));
    const rgb=tint(paint);
    for(let i=2;i<world.length;i++){
      point(a,n,rgb,material);point(world[i-1],n,rgb,material);point(world[i],n,rgb,material);
    }
  }
  function skin(a,b,paint,material=0) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const color=Array.isArray(paint)?paint[i%paint.length]:paint;
      face([a[i],b[i],b[j],a[j]],color,material);
    }
  }
  function rect(x,y,z,w,d) {
    return [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
  }
  function box(x,y,z,w,h,d,paint,material=0) {
    const bottom=rect(x,y-h/2,z,w,d);
    const top=rect(x,y+h/2,z,w,d);
    skin(bottom,top,paint,material);
    face(bottom,paint,material);
    face(top,paint,material);
  }
  function ellipse(x,y,z,rx,rz,count=12,angle=0){
    return arrayOf(count,i=>{
      const a=angle+TAU*i/count;
      return [x+sin(a)*rx,y,z+cos(a)*rz];
    });
  }
  function column(x,y,z,base,top,height,paint,count=12,material=0,angle=0){
    const bottom=ellipse(x,y,z,base,base,count,angle);
    const roof=ellipse(x,y+height,z,top,top,count,angle);
    skin(bottom,roof,paint,material);
    if(top>.01)face(roof,paint,material);
  }
  function ball(x,y,z,rx,ry,rz,paint,bands=6,count=10,material=0){
    let last;
    for(let i=0;i<=bands;i++){
      const a=PI*(i/bands-.5);
      const r=max(.005,cos(a));
      const ring=ellipse(x,y+ry*sin(a),z,rx*r,rz*r,count);
      if(last)skin(last,ring,paint,material);
      last=ring;
    }
  }
  function rod(a,b,r,paint,material=0,endRadius=r,sides=5) {
    const d=vecUnit(...b.map((v,i)=>v-a[i]));
    const u=vecUnit(...vecCross(d,abs(d[1])>.82?[1,0,0]:[0,1,0]));
    const v=vecCross(d,u);
    const ring=(center,size)=>arrayOf(sides,i=>{
      const t=TAU*i/sides;
      return center.map((p,k)=>p+size*(u[k]*cos(t)+v[k]*sin(t)));
    });
    skin(ring(a,r),ring(b,endRadius),paint,material);
  }
  function hoop(x,y,z,r,tube,tilt,paint,material=0,count=32){
    let last;
    for(let i=0;i<=count;i++){
      const a=i*TAU/count;
      const end=[x+r*cos(a),y+r*sin(a)*cos(tilt),z+r*sin(a)*sin(tilt)];
      if(last)rod(last,end,tube,paint,material,tube,6);
      last=end;
    }
  }
  function pack() {
    const data=new Float32Array(vertices);
    vertices=[];
    return data;
  }
  return {at,face,skin,rect,box,ellipse,column,ball,rod,hoop,pack};
}
function makeArchipelago(waters=null,emit=null) {
  const yard=shipyard();
  const {at,face,skin,box,ellipse,column,ball,rod,hoop}=yard;
  const rng=seedRandom(1956);
  const any=list=>list[floor(rng()*list.length)];
  const red='#d84934',navy='#164556',blue='#226d83';
  const rockColors=['#543d63','#734a67','#a76768','#6a4b68','#84546b'];
  const earth=['#ffb558','#c27556','#e58653'];
  const grass=['#6baa56','#92b844','#528b51'];
  const crowns=['#487d42','#98b936','#2a7761','#487f65','#87ae33'];
  const tiles=['#ea5231','#ee8550','#a93931','#c34c38',blue];
  const walls=[stucco,'#dd8757','#fff2d3','#f7b486','#fed29b'];
  function cypress(x,y,z,k) {
    column(x,y,z,.15*k,.09*k,k*1.7,seaWood,6);
    const leaf=any(['#136659','#276246','#145552','#0c5450']);
    column(x,y+k*.49,z,.56*k,.41*k,k*1.7,leaf,7);
    column(x,y+k*2.18,z,.41*k,.015,k*1.25,leaf,7);
  }
  function tree(x,y,z,size,blossom=false) {
    rod([x,y,z],[x,y+1.65*size,z],size*.153,seaWood,0,size*.091);
    for(let j=0;j<4;j++){
      const a=TAU*(j/3+.119);
      const r=j===3?0:size*.53;
      const paint=blossom?any(['#fd90a0','#fb759b','#ffbcab']):any(crowns);
      const Y=y+(1.56+j*.235)*size;
      const X=x+sin(a)*r,Z=z+cos(a)*r;
      rod([x,y+size*.67,z],[X,Y,Z],size*.078,deepWood);
      ball(X,Y,Z,size*.77,size*(.62+rng()*.28),size*.81,paint,4,7);
    }
  }
  function shrub(x,y,z,size,pink=false) {
    ball(x,y,z,size,size*.68,size*.86,pink?'#fa5c69':any(crowns),3,6);
    if(size>.55)ball(x+size*.44,y+size*.37,z,size*.59,size*.53,size*.56,pink?'#fc8da2':'#95b64b',3,6);
  }
  function cliff(port,rough=false) {
    if(waters)return carveHeadland(yard,port,rough);
    const {r,top}=port;
    const sides=rough?10:22;
    const corners=arrayOf(sides,i=>[TAU*i/sides,.946+rng()*.078,rng()*.49]);
    const ring=(radius,height,noise=0)=>corners.map(([a,amp,k])=>[
      sin(a)*amp*r*radius,height+k*noise,cos(a)*r*amp*radius
    ]);
    const bottom=ring(1,-1.8),mid=ring(.943,.26),base=ring(.88,top*.48,1);
    const lip=ring(rough?.584:.799,top-.42),field=ring(rough?.451:.78,top);
    skin(bottom,mid,rough?rockColors:earth);
    skin(mid,base,rockColors);
    skin(base,lip,rockColors.slice(2));
    skin(lip,field,grass);
    face(field,rough?'#418763':'#87ad4c');
    for(let j=0;j<sides;j++){
      const [a]=corners[j];
      const u=sin(a)*r*.923,v=cos(a)*r*.923;
      const size=r*(.084+rng()*.135);
      const h=min(top*.95,r*(.11+.14*rng()));
      if(j%3){
        column(u,-.52,v,size,size*.74,h,any(rockColors),6);
        if(j%2===1)shrub(u,h-.53,v,size*.59);
      }
      if(!rough&&j%2)shrub(u*.785,top,v*.785,.52+rng()*.7,j%5===0);
    }
  }
  function lamp(x,y,z,k=1){
    column(x,y,z,.1*k,.07*k,2.21*k,deepWood,6);
    column(x,y+1.86*k,z,.28*k,.328*k,.14*k,brass,8);
    column(x,y+2*k,z,.253*k,.301*k,.57*k,doorLight,8,1);
    column(x,y+2.57*k,z,.43*k,.085*k,.27*k,navy,8);
    ball(x,y+2.88*k,z,.091*k,.16*k,.091*k,brass,4,5);
  }
  function fence(points,y) {
    for(const [i,[x,z]] of points.entries()){
      column(x,y,z,.088,.1,.95,stucco,5);
      if(!i)continue;
      const [px,pz]=points[i-1];
      for(const h of [.27,.82])rod([x,y+h,z],[px,y+h,pz],.064,stucco);
    }
  }
  function jetty(port) {
    const {x,z,dock:[u,v],r,top}=port;
    const dist=Math.hypot(u-x,v-z);
    at(x,0,z,Math.atan2(u-x,v-z),()=>{
      const start=r*.64;
      for(let i=0;i<12;i++){
        const q=i/11;
        box(0,lerp(top,.63,q),lerp(start,r+1,q),2.25,.268,.71,any(['#bc7251','#e1a567','#955035']));
      }
      for(let j=0;j<15;j++) {
        box(0,.59,lerp(r-.25,dist-2.36,j/14),3.45,.21,.258,j%2?'#d0884a':'#e7a965');
      }
      for(const dir of [-1,1]){
        for(let j=0;j<3;j++){
          const e=lerp(r-.24,dist-2.35,j/2);
          column(1.61*dir,-1,e,.162,.18,2.22,seaWood,7);
          column(1.61*dir,.773,e,.185,.185,.22,stucco,7);
          if(j===2)lamp(1.61*dir,1.22,e,.82);
        }
      }
    });
  }
  function house(x,y,z,w,h,d,color,roof,angle=0) {
    at(x,y,z,angle,()=>{
      box(0,h/2,0,w,h,d,color);
      box(0,.166,0,w+.23,.332,d+.23,deepWood);
      box(0,h-.09,0,w+.2,.19,d+.16,seaWood);
      const ridge=w*.313;
      for(const side of [-1,1]){
        const X=w*.5*side,Z=d*.5*side;
        face([[-w/2,h,Z],[w/2,h,Z],[0,h+ridge,Z]],color);
        const l=X+.31*side;
        const b=d/2+.32;
        face([[l,h-.16,-b],[l,h-.16,b],[0,h+ridge,b],[0,h+ridge,-b]],roof);
        for(let i=1;i<=4;i++){
          const t=i*.2;
          const edge=[l*t,lerp(h+ridge,h-.16,t)];
          rod([...edge,-b],[...edge,b],.045,roof);
        }
        for(const a of [-1,1]){
          rod([l,h-.16,b*a],[0,h+ridge,b*a],.091,stucco);
        }
      }
      rod([0,h+ridge,-d*.55-.19],[0,h+ridge,d*.55+.19],.119,roof);
      box(w*.26,h+.39,d*.19,.51,1.62,.53,color);
      box(w*.26,h+1.16,d*.19,.655,.194,.692,seaWood);
      for(let side=0;side<4;side++){
        at(0,0,0,side*PI/2,()=>{
          const span=side%2?d:w;
          const depth=side%2?w:d;
          const front=-depth*.5-.027;
          for(let i=0;i<2;i++) {
            const u=(i-.5)*span*.46;
            const door=side===0&&i===1;
            const mid=door?1.13:h*.55;
            const high=door?2.18:1.08;
            box(u,mid,front,.775,high,.098,door?seaWood:skyGlass);
            box(u,mid+.114,front-.054,.537,door?.62:.694,.057,door?navy:doorLight,door?0:1);
            box(u,mid-high*.5,front-.124,.962,.119,.34,stucco);
            if(!door){
              box(u,mid,front-.095,.064,high,.045,deepWood);
              box(u,mid+.091,front-.094,.665,.07,.05,deepWood);
              for(const s of [-1,1]){
                box(u+.513*s,mid,front-.044,.238,.92,.12,blue);
              }
            }
          }
        });
      }
    });
  }
  function village(r,top,houses) {
    for(let i=0;i<houses;i++){
      const phi=i*TAU/houses+.27;
      const x=r*.53*sin(phi),z=r*.53*cos(phi);
      const h=2.72+rng()*2.78;
      house(x,top,z,3.22+rng()*1.4,h,3.59+rng(),any(walls),any(tiles),phi+PI);
      const a=phi-PI/houses;
      cypress(sin(a)*r*.57,top,cos(a)*r*.57,.87+rng()*.83);
      shrub(x*1.24,top+.27,z*1.19,.74,i%2===0);
    }
  }
  function tower(height,x=0,z=0){
    const layers=7;
    for(let j=0;j<layers;j++){
      const y=j*height/layers;
      const r=2.46-j*.103;
      column(x,y,z,r,r-.1,height/layers+.012,j%2?red:stucco,20);
      if(j%2===0)for(let i=0;i<5;i++)at(x,y,z,TAU*i/5,()=>{
        box(0,.94,r-.087,.56,1.01,.19,deepWood);
        box(0,.94,r+.016,.35,.718,.04,'#6cc7df');
      });
    }
    column(x,height-.4,z,1.72,2.42,.73,navy,24);
    column(x,height+.31,z,2.57,2.57,.32,brass,24);
    column(x,height+.65,z,1.7,1.7,.47,deepWood,16);
    column(x,height+1.1,z,1.52,1.52,2.32,lampColor,16,1);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      column(x+sin(a)*1.62,height+.95,z+cos(a)*1.62,.073,.073,2.57,deepWood,5);
      column(x+sin(a)*2.35,height+.57,z+cos(a)*2.35,.053,.053,1.18,navy,5);
    }
    hoop(x,height+1.69,z,2.35,.077,PI/2,navy,0,16);
    column(x,height+3.31,z,1.95,1.95,.24,navy,20);
    column(x,height+3.54,z,2.18,.28,1.57,red,20);
    column(x,height+5.01,z,.126,.091,1.4,brass,9);
    ball(x,height+6.38,z,.18,.3,.18,brass,4,9);
  }
  function eastRoof(y,w){
    const trim='#fab956',slate='#1b4961';
    const frame=arrayOf(25,i=>{
      const t=i/6;
      const u=mod(t,1)*2-1;
      const a=floor(t)*PI/2;
      const x=cos(a)*u+sin(a),z=cos(a)-sin(a)*u;
      return [x,y,z,abs(u)**3];
    });
    const roof=(width,dy,lift)=>frame.map(([x,y,z,t])=>[width*x,y+dy+lift*t,width*z]);
    const corners=roof(w,0,.18*w);
    const upper=roof(w*.51,w*.3,.091*w);
    const base=roof(w*.995,-.124,.18*w);
    skin(base,corners,trim);
    skin(corners,upper,slate);
    face(upper,blue);
    for(let j=0;j<24;j++){
      rod(corners[j],upper[j],j%6?.043:.11,j%6?blue:trim);
      if(j%6)continue;
      const [u,v,f]=corners[j];
      ball(u,v,f,.13,.23,.13,brass,5,6);
      rod([u,v,f],[u,v-.49,f],.021,deepWood);
      ball(u,v-.71,f,.223,.363,.223,'#ff6130',5,7,1);
    }
  }
  function pagoda(levels,start=4.2){
    let y=0;
    for(let j=0;j<levels;j++) {
      const span=start-j*.426;
      const width=span*.577;
      const h=j===0?4.6:3.34;
      box(0,y+h/2,0,width*2,h,width*2,'#b92c29');
      for(let i=0;i<4;i++)at(0,y,0,i*PI*.5,()=>{
        for(let j=-1;j<2;j++){
          const x=width*.607*j;
          box(x,h*.58,width,width*.448,h*.51,.13,deepWood);
          box(x,h*.58,width+.076,width*.33,h*.396,.092,doorLight,1);
          box(x,h*.58,width+.13,.072,h*.4,.039,seaWood);
        }
        for(const side of [-1,1])column(width*side,0,width,.145,.135,h,red,9);
      });
      box(0,y+.23,0,span*1.55,.37,span*1.55,navy);
      box(0,y+.481,0,span*1.51,.15,span*1.51,brass);
      y+=h-.5;
      eastRoof(y,span);
      y+=span*.3;
    }
    column(0,y,0,1.81,.172,1.71,navy,8);
    for(let i=0;i<5;i++)column(0,y+1.71+i*.45,0,.52-.061*i,.16,.45,brass,10);
    ball(0,y+4.03,0,.21,.53,.21,lampColor,6,8,1);
  }
  function clockHall() {
    const rose='#bb4e48';
    box(0,3.1,0,7.9,6.21,7.54,stucco);
    box(0,6.21,0,8.5,.5,8.11,rose);
    box(0,8.46,0,3.41,4.56,3.41,stucco);
    column(0,10.76,0,3.09,.34,5.18,blue,4,0,PI*.25);
    column(0,15.64,0,.12,.1,2.35,brass,7);
    ball(0,17.88,0,.36,.44,.36,brass);
    for(let side=0;side<4;side++)at(0,0,0,side*PI*.5,()=>{
      hoop(0,8.81,-1.81,1.15,.106,0,navy);
      ball(0,8.81,-1.757,1.09,1.09,.116,lampColor,10,20,1);
      rod([0,8.81,-1.913],[0,9.69,-1.913],.091,navy);
      rod([0,8.81,-1.913],[.64,8.43,-1.913],.084,navy);
      for(let j=-2;j<=2;j++)column(j*1.65,0,-3.94,.192,.142,6.25,rose,8);
    });
  }
  function observatory() {
    column(0,0,0,5.6,5.6,1.43,navy,20);
    column(0,1.43,0,5.5,5.5,.22,brass,20);
    column(0,1.65,0,4.54,4.32,7.1,'#535283',16);
    for(let i=0;i<16;i++)at(0,0,0,i*TAU/16,()=>{
      box(0,5.79,4.43,.93,3.65,.141,'#66daea',1);
      box(0,5.82,4.533,.1,3.76,.13,brass);
      column(.884,1.46,4.59,.204,.209,7.38,'#b9a391',6);
    });
    column(0,8.76,0,5.35,5.35,.54,brass,24);
    column(0,9.3,0,5.13,2.11,3.86,navy,24);
    column(0,13.16,0,2.37,1.23,1.19,brass,24);
    at(0,18.03,0,.49,()=>{
      hoop(0,0,0,4.84,.155,.516,brass);
      hoop(0,0,0,4.29,.105,-1.08,stucco);
      hoop(0,0,0,4.45,.13,1.02,brass);
      rod([0,-5,0],[0,6,0],.082,brass);
      ball(0,0,0,2.73,2.73,2.73,'#5ecaf5',13,22,1);
      hoop(0,0,0,2.82,.12,1.31,brass);
      for(let i=0;i<6;i++) {
        const a=TAU*i/6;
        ball(4.84*sin(a),4.14*cos(a),2.39*cos(a),.41,.41,.41,brass);
      }
    });
  }
  function mill(){
    column(0,0,0,4.36,2.94,10.35,stucco,14);
    column(0,2.18,0,4.21,4.18,.27,seaWood,14);
    column(0,9.82,0,3.31,3.31,.8,navy,14);
    column(0,10.61,0,3.89,.114,5.14,'#b83d35',14);
    column(0,15.62,0,.085,.073,1.21,brass,6);
    for(let i=0;i<7;i++)at(0,0,0,TAU*i/7,()=>{
      box(0,5.13,3.64,.94,1.57,.261,blue);
      box(0,5.13,3.797,.51,1.048,.113,doorLight,1);
    });
  }
  function falls(r,top) {
    for(let j=0;j<14;j++){
      const a=TAU*((j+.6)/18+.115);
      const radius=r*(.4+.19*rng());
      const h=9+14*rng();
      const x=sin(a)*radius,z=cos(a)*radius;
      column(x,top,z,3.71,2.45,h,any(rockColors),7);
      column(x,top+h,z,2.55,2.46,.56,any(grass),7);
      tree(x,top+h+.45,z,1.33,j%2===0);
    }
    for(let j=0;j<12;j++){
      const x=-4.34+.756*j;
      const y=top+12.1+sin(j*1.46)*.29;
      const z=3.27+rng()*.71;
      const end=r+1.65+rng()*.52;
      face([[x,y,z],[x+.94,y,z],[x+.84,top+.23,r*.695],[x,top+.09,r*.695]],
        j%2?'#56ccde':'#85ffff',3);
      face([[x,top+.38,r*.684],[x+.94,top+.38,r*.684],[x+.85,-.11,end],[x,-.11,end]],'#50ddea',3);
      ball(x,.16,end,.68,.59,.71,'#e5ffff',4,7,3);
    }
    at(0,0,-2.56,0,()=>column(0,top,0,6.43,5.74,12.26,skyGlass,12));
  }
  function bridge(){
    const parts=52;
    let prev;
    for(let i=0;i<=parts;i++){
      const a=PI*i/parts;
      const x=-20*cos(a),y=3.1+9.7*sin(a);
      const upper=y+1.08,lower=y-.97;
      const frame=[[x,lower,-2.11],[x,upper,-2.11],[x,upper,2.11],[x,lower,2.11]];
      if(prev) {
        skin(prev,frame,red);
        for(const side of [-1,1]){
          const z=2.16*side;
          for(const h of [0,1.02,1.58])rod([prev[1][0],prev[1][1]+h,z],[x,upper+h,z],h?.136:.19,h>1.3?brass:red);
          rod([prev[1][0],prev[1][1]-.45,z],[x,upper-.45,z],.152,navy);
          rod([prev[1][0],prev[0][1],z],[x,lower,z],.11,brass);
          box(x,upper+.78,z,.186,1.67,.186,red);
          if(i%5===1) {
            ball(x,upper+1.86,z,.208,.314,.208,brass,5,7);
            rod([x,upper-.92,z],[x,upper-2.16,z],.052,brass);
            ball(x,upper-2.49,z,.372,.597,.372,'#ff7142',6,9,1);
            column(x,upper-3.21,z,.128,.078,.36,brass,6,1);
          }
        }
      }
      prev=frame;
    }
  }
  for(const [index,port] of (waters?.islands||mailPorts).entries()){
    const i=port.style??index;
    const {x,z,r,top}=port;
    at(x,0,z,0,()=>{
      cliff(port);
      if(i===0){
        at(-1,top,.6,0,()=>tower(13.19));
        house(4.4,top,.52,3.96,3.13,4.1,stucco,red,.16);
        house(-4.25,top,-3.7,3.15,3.01,3.48,'#faba5d',navy,.11);
        fence(arrayOf(13,j=>[sin(.55+j*.19)*8,cos(.55+j*.19)*8]),top);
        for(let j=0;j<8;j++){
          const t=j*TAU/8;
          if(j===2)continue;
          if(j%2)cypress(6.47*sin(t),top,6.47*cos(t),1.65);
          else tree(6.74*sin(t),top,6.74*cos(t),1.31);
        }
      }
      if(i===1){
        village(r,top,9);at(0,top,0,0,clockHall);
      }
      if(i===2){
        at(0,top,0,0,observatory);
        for(let j=0;j<11;j++)cypress(10*cos(j*.559),top,10*sin(j*.559),1.27+rng()*.8);
        house(-6.7,top,-5,3.6,3.67,4.28,stucco,blue);
      }
      if(i===3){
        at(0,top,0,-.73,mill);
        for(let j=0;j<9;j++) {
          const a=.27+TAU*j/9;
          if(j===2)continue;
          tree(sin(a)*10,top,cos(a)*10,1+rng());
        }
        house(-7.6,top,3.4,4.9,3.39,4.17,'#ffce75',red,1.3);
        for(let j=0;j<3;j++) {
          const u=-2.6+j*2.22;
          for(let k=0;k<10;k++)shrub(u,top+.03,(k-4.5)*.44+8,.33,k%2===1);
        }
      }
      if(waters&&port===tradingPorts[2]){
        at(0,top,0,1.02,()=>moonPort(yard));
        for(let j=0;j<17;j++){
          const a=TAU*j/17;
          if(abs(a-4.71)>.31)tree(sin(a)*19.42,top,cos(a)*19.42,1.28+rng(),j%4!==0);
        }
      }else if(i===4) {
        at(0,top,0,PI/4,()=>pagoda(5));
        for(let j=0;j<11;j++) {
          const a=.3+j*TAU/11;
          tree(sin(a)*10.28,top,cos(a)*10.28,1.1+rng()*.89,j%3!==0);
        }
      }
      if(i===5)at(0,0,0,-.34,()=>falls(r,top));
      if(i===6||i===7)tidalMonument(yard,port,rng,tree,house);
    });
    if(port.dock)jetty(port);
    if(emit)emit(yard.pack());
  }
  if(waters){
    // Bin reefs by locality, so only visible districts reach the GPU.
    const belts=new Map();
    for(const stack of waters.rocks){
      const key=floor(stack.x/91)+32*floor(stack.z/91);
      if(!belts.has(key))belts.set(key,[]);
      belts.get(key).push(stack);
    }
    for(const group of belts.values()){
      for(const stack of group)at(stack.x,0,stack.z,0,()=>cliff(stack,true));
      if(emit)emit(yard.pack());
    }
    buildGates(yard,waters,emit);
    return yard.pack();
  }
  for(const [i,foot] of bridgeFootings.entries()){
    at(foot.x,0,foot.z,0,()=>{
      cliff(foot);
      at(0,foot.top,0,PI*.25,()=>pagoda(2,2.9));
      for(let j=0;j<6;j++) {
        const a=j*TAU/6+.174;
        tree(sin(a)*5.64,foot.top,cos(a)*5.64,1.39+rng()*.45,(i+j)%2);
      }
    });
  }
  at(0,0,11,0,bridge);
  for(const stack of seaStacks)at(stack.x,0,stack.z,0,()=>{
    cliff(stack,true);
    tree(0,stack.top,0,1.3);
    shrub(2,stack.top,0,1.05);
  });

  // A broken outer caldera keeps a recognisable horizon at every bearing.
  for(let layer=0;layer<2;layer++){
    const count=layer?93:58;
    for(let i=0;i<count;i++){
      const a=i*TAU/count;
      const cluster=.51+.35*cos(6*a+1)+.14*sin(13*a);
      const dist=(layer?295:210)+rng()*43;
      const h=12+(layer?64:36)*(.22+.78*cluster)*(.36+rng()*.83);
      const rad=12+rng()*23;
      at(sin(a)*dist,-8,cos(a)*dist,a,()=>{
        const ledge=(radius,height,offset)=>ellipse(offset*rad,h*height,0,rad*radius,rad*.73*radius,9)
          .map(([x,y,z])=>[x,y+rng()*h*.135,z]);
        const base=ledge(1.36,-.32,0);
        const middle=ledge(.71,.579,.077);
        const ridge=ledge(.4,.83,.142);
        const summit=ledge(.093,1,-.05);
        skin(base,middle,'#415994',4);
        skin(middle,ridge,layer?'#806185':'#61587a',4);
        skin(ridge,summit,h>36?'#e8a9a4':'#82698e',4);
        face(summit,'#e7a895',4);
      });
    }
  }
  return yard.pack();
}
function makeMillSails(){
  const yard=shipyard();
  const {rod,face,ball}=yard;
  ball(0,0,.08,.662,.662,.472,brass,7,12);
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    const p=(x,y,z=0)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z];
    rod(p(0,0),p(0,8.83),.157,seaWood);
    face([p(-1.63,2),p(0,1.3),p(0,8.7),p(-1.63,8.7)],stucco);
    rod(p(-1.63,2),p(-1.63,8.7),.092,seaWood);
    for(let j=0;j<9;j++){
      const k=2+j*.83;
      rod(p(-1.64,k),p(.12,k),.08,seaWood);
    }
  }
  return yard.pack();
}
function makeSkiff(){
  const yard=shipyard();
  const {skin,face,column,rod,ball,hoop,box}=yard;
  const bone='#ffdda3',dark='#592634',teal='#11697c';
  const cross=(y,w,l)=>arrayOf(24,i=>{
    const a=i*TAU/24;
    const bow=cos(a);
    return [sin(a)*w*(1-.271*bow),y+.22*max(bow,0)**3,l*bow];
  });
  const bottom=cross(-.37,.68,1.41);
  const cover=cross(.45,1.073,2.21);
  const deck=cross(.515,1.08,2.275);
  skin(bottom,cross(.23,1,2.03),dark);
  skin(cross(.01,.9,1.863),cover,teal);
  skin(cover,deck,brass);
  face(deck,'#cd7f48');
  for(let j=-4;j<=4;j++){
    const z=j*.369;
    const half=sqrt(1-(z/2.3)**2)*(1-z*.109)*1.049;
    rod([-half,.535,z],[half,.535,z],.018,dark);
  }
  for(let j=0;j<24;j++){
    const [x,y,z]=deck[j],next=deck[(j+1)%24];
    rod([x,y,z],[x,y+.22,z],.051,dark);
    rod([x,y+.22,z],[next[0],next[1]+.22,next[2]],.075,bone);
    if(j%4===0){
      rod([x,y+.22,z],[x,y+.32,z],.088,brass);
      ball(x,y+.38,z,.086,.09,.086,'#ffc861',3,6,1);
    }
  }
  column(0,.53,.39,.08,.041,4.67,seaWood,9);
  column(0,4.97,.39,.073,.073,.27,brass,9);
  ball(0,5.25,.39,.087,.11,.087,brass,5,7);
  face([[.015,5.15,.39],[.015,4.79,.39],[1.22,4.937,.42]],'#fc3937',2);
  for(const side of [-1,1]) {
    rod([0,1.4,.238],[1.49*side,1.19,.24],.039,seaWood);
    rod([0,4.69,.38],[1.49*side,1.19,.24],.019,brass);
    rod([0,3.79,.339],[.89*side,.65,-.99],.016,bone);
    const sail=(q,u)=>{
      const w=(1-q**1.74)*1.39+.026;
      return [side*(.048+w*u),1.36+3.34*q-.15*u+.08*sin(PI*u),
        .26+sin(PI*q)*(.36+.16*sin(PI*u))+.19*sin(PI*u)];
    };
    for(let row=0;row<15;row++)for(let j=0;j<9;j++){
      const v=row/15,u=j/9;
      const border=row===0||row===14||j===8||j===0;
      const circle=(((u-.451)*1.21)**2+((v-.42)*2.11)**2)<.17;
      let color=side>0?'#fff3c8':'#e84125';
      if(border)color='#ffb73d';
      else if(circle)color=side>0?'#e94b27':'#fff3bf';
      else if(row===1||row===12)color=side<0?'#f67631':'#ffcd84';
      face([sail(v,u),sail(v+1/15,u),sail(v+1/15,u+1/9),sail(v,u+1/9)],color,2);
    }
    rod([side*.18,4.4,.269],[1.42*side,1.27,.264],.012,'#f9965b');
  }
  hoop(0,.756,-2.237,.209,.059,0,brass);
  box(0,.58,-2.14,.52,.36,.23,dark);
  // The skipper wears the same navy tricorn as the cat on the pier.
  const orange='#ffa129',ink='#112d4a';
  ball(0,.919,-1.29,.331,.426,.35,teal);
  ball(0,1.364,-1.331,.488,.408,.419,orange,8,13);
  for(const side of [-1,1]){
    column(side*.351,1.51,-1.35,.225,.01,.448,orange,5);
    for(let j=0;j<2;j++)rod([side*.41,1.413-j*.132,-1.49],[side*.19,1.421-j*.132,-1.736],.046,'#b75027');
  }
  column(0,1.673,-1.325,.493,.338,.28,ink,9);
  column(0,1.682,-1.325,.503,.49,.032,brass,12);
  column(0,1.922,-1.325,.375,.388,.05,brass,10);
  // A bandana, ears, a round bell and a pale brush on the striped tail.
  for(const side of [-1,1]){
    const a=[side*.23,1.62,-1.52],b=[side*.592,1.69,-1.452];
    const tip=[side*.49,2.045,-1.323],front=[side*.357,1.657,-1.083];
    face([a,b,tip],orange);
    face([a,front,tip],'#ee7724');
    face([front,b,tip],orange);
    face([b,front,a],orange);
    ball(.216*side,1.396,-.979,.077,.118,.066,'#46232b',5,9);
    ball(.22*side,1.441,-.92,.035,.045,.026,bone,4,6,1);
    rod([.21*side,1.297,-.978],[.58*side,1.339,-.943],.012,deepWood);
    rod([.26*side,1.276,-.98],[.55*side,1.206,-.953],.012,deepWood);
  }
  ball(0,1.248,-.925,.196,.124,.111,bone);
  ball(0,1.315,-.816,.063,.044,.034,'#783541');
  ball(0,1.178,-1.287,.395,.098,.398,'#ef3132');
  ball(0,1.027,-.901,.084,.089,.084,brass);
  face([[.12,1.199,-1.529],[.18,1.063,-1.566],[.56,1.15,-1.847],[.9,1.01,-2.023],[.79,1.276,-1.9]],'#ff3f25',2);
  rod([.25,.804,-1.43],[.63,.741,-1.826],.079,orange);
  rod([.63,.741,-1.826],[.734,.858,-1.856],.086,'#c55220');
  rod([.734,.858,-1.856],[.736,1.024,-1.891],.082,bone);
  ball(.736,1.024,-1.891,.082,.092,.082,bone);
  return yard.pack();
}
function makeTideWhale(){
  const yard=shipyard();
  const {ellipse,face,ball,rod}=yard;
  const random=seedRandom(529);
  const knots=[
    [-15,.11,.12,.87],[-12,1.03,.61,.32],[-8,1.97,1.56,-.24],
    [-4,2.86,2.46,-.31],[-1.46,3.64,3.11,-.15],[1,4.16,3.6,0],[5,4.56,4.07,.16],[9,3.85,3.423,.47],
    [11,2.88,2.53,.32],[12.6,1.39,1.31,.15],[13,.07,.07,.051]
  ];
  const rings=knots.map(([z,w,h,y])=>ellipse(0,0,0,w,h,24).map(([x,,u])=>[x,y+u,z]));
  const midnight='#102b67',dawn='#377d99',edge='#fddda2';
  for(let j=1;j<rings.length;j++){
    const prev=rings[j-1],ring=rings[j];
    for(let k=0;k<24;k++){
      const next=(k+1)%24;
      const t=cos((k+.5)*TAU/24);
      const tone=t<-.4?(k%2?'#bcd7eb':'#d7eced'):t<.19?dawn:t>.62?'#1f345a':midnight;
      face([prev[k],prev[next],ring[next],ring[k]],tone);
    }
  }
  for(const s of [-1,1]){
    const wing=[[s*2.51,-1.39,4.34],[s*4.24,-.84,4.12],[s*8.16,-1.71,1.89],[s*10.64,-2.79,-2.45],[s*7.1,-2.51,-1.76],[s*4.17,-1.819,.337]];
    const tail=[[0,.79,-11.97],[s*3.37,1.14,-13.6],[s*7.6,1.54,-16.93],[s*3.57,.83,-16.5],[0,.91,-15.31]];
    for(const points of [tail,wing]){
      const center=points===tail?[s*2.84,1.62,-14.82]:[s*6.65,-1.01,.74];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        face([a,b,center],i%2?dawn:midnight);
        rod(a,b,.101,edge,1);
      }
    }
    ball(s*3.989,.26,7.91,.36,.52,.51,edge,7,9,1);
    ball(s*4.17,.25,7.93,.36,.353,.412,'#091934',7,9);
    ball(s*4.48,.358,8.02,.088,.103,.111,'#fff8cb',4,6,1);
    const jaw=[[4.13,-.65,6.8],[4.02,-.54,8.06],[3.57,-.51,9.57],
      [2.76,-.365,11.13],[1.36,-.24,12.62],[.075,-.08,13.04]];
    for(let i=1;i<jaw.length;i++){
      const [x,y,z]=jaw[i-1],[u,v,w]=jaw[i];
      rod([s*x,y,z],[s*u,v,w],.067,'#0d2247');
    }
    for(let i=0;i<8;i++){
      const d=(i+1)*.265;
      const pts=knots.slice(2,-1).map(([z,w,h,y],j)=>{
        const a=PI-d*.453;
        return [s*sin(a)*w*1.017,y+cos(a)*h*1.018,z];
      });
      for(let j=1;j<pts.length;j++)rod(pts[j-1],pts[j],.042,'#85aabe');
    }
  }
  const back=[...knots].slice(1,-1);
  for(let j=1;j<back.length;j++){
    const [z,w,h,y]=back[j-1],b=back[j];
    for(let k=0;k<23;k++){
      const t=random(),a=(random()-.5)*PI*1.24;
      const r=random()**3*.136+.041;
      const x=sin(a)*lerp(w,b[1],t),v=cos(a)*lerp(h,b[2],t)+lerp(y,b[3],t);
      ball(x,v+.051,lerp(z,b[0],t),r,r,r,'#f6ffff',3,5,1);
    }
  }
  face([[-.279,2.69,-1.98],[.37,2.9,-3.13],[.18,4.76,-4.82],[-.417,1.78,-6.27]],midnight);
  return yard.pack();
}
function makeBeacon(){
  const yard=shipyard();
  const {column,ball,hoop}=yard;
  column(0,-.26,0,.49,.41,.62,'#ef4625');
  column(0,.36,0,.42,.42,.121,'#fff4ce');
  column(0,.48,0,.286,.111,.552,brass);
  ball(0,1.117,0,.18,.198,.18,lampColor,6,8,1);
  hoop(0,2.86,0,1.397,.071,0,'#fff091',1);
  for(let i=0;i<8;i++){
    const angle=i*TAU/8;
    ball(1.42*sin(angle),2.86+1.42*cos(angle),0,.119,.119,.119,brass,4,7,1);
  }
  return yard.pack();
}
