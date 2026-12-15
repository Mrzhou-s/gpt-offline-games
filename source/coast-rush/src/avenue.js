// All storefronts, signs and apartments are drawn locally, then packed into a single map.
import {canvas,tex,rng,PI,TAU,cos,sin,add,mul,mix,tint,lerp} from './core.js';
const colors=['#fff7d9','#ff415b','#4fe8ff','#ffd685','#ffc6be','#a486ff'];
const ink='#071827';
export function cityMap(){const random=rng(87247);
 const sheet=canvas(2048,3072,(c,w,h)=>{
  const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  const circle=(x,y,r,f)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=f;c.fill()};
  const poly=(fill,...p)=>{c.fillStyle=fill;c.beginPath();for(const pt of p)c.lineTo(...pt);c.closePath();c.fill()};
  const text=(s,x,y,size,f,limit=491,font='900',family='Microsoft YaHei')=>{c.fillStyle=f;c.textAlign='center';c.textBaseline='middle';c.font=`${font} ${size}px "${family}",Arial,sans-serif`;c.fillText(s,x,y,limit)};
  const frame=(inset,col,l=6)=>{c.strokeStyle=col;c.lineWidth=l;c.strokeRect(inset,inset,512-2*inset,512-2*inset)};
  const gradient=(x,y,X,Y,stops)=>{let g=c.createLinearGradient(x,y,X,Y);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g};
  const tile=(i,fn)=>{c.save();c.translate(i%4*512,Math.floor(i/4)*512);c.beginPath();c.rect(0,0,512,512);c.clip();fn(i);c.restore()};
  // Window bays, blinds, interior lights and rooftop access panels.
  for(let i=0;i<6;i++)tile(i,()=>{
    let bg=['#192735','#193044','#162534','#22303a','#0f2335','#363442'][i];rect(0,0,512,512,bg);
    const n=[6,8,5,6,9,5][i],m=[8,9,7,6,11,9][i],s=512/n,t=512/m;
    for(let j=0;j<m;j++){
     let pane=['#c49e74','#679fb3','#ffdb92','#70b8db','#accdcc'][Math.floor(random(0,5))];
     rect(0,j*t+1,512,3,'#0b1521');rect(0,j*t+5,512,1,'#53616a');
     for(let k=0;k<n;k++){
      const x=k*s+3,y=j*t+9,l=s-7,h=t-15;let on=random()<(i<2?.55:.28);
      rect(x-2,y-2,l+4,h+4,'#09131e');rect(x,y,l,h,on?gradient(x,y,x,y+h,[pane,'#384951']):gradient(x,y,x,y+h,['#0a1420','#143045']));
      if(on){rect(x+3,y+1,l*.69,2,'#efffffd2');for(let a=0;a<6;a++){rect(x+random(0,l*.82),y+h-random(2,h*.4),l*.16,h*.2,'#05102049')}
       if(random()<.5){let num=random(2,10);for(let a=1;a<num;a++)rect(x,y+a*3,l,1,'#0c121d70')}
      }
      rect(x+2,y-1,2,h,'#03081985');rect(x+l*.58,y,2,h,'#0a1223cc');rect(x-3,y+h,l+5,2,'#414551');
      if(i===3&&j%2){rect(x-5,y+h*.66,l+12,3,'#0d1421');for(let a=0;a<6;a++)rect(x+l*a/6,y+h*.66,2,h*.38,'#0c1c29')}
     }
    }
    if(i%2===1)for(let k of [5,503]){rect(k,0,7,512,'#141b27');rect(k,0,2,512,'#647682')}
  });
  for(let i of [6,7])tile(i,()=>{
    let warm=i===7;rect(0,0,512,512,'#101824');rect(0,95,512,388,gradient(0,95,0,465,warm?['#813c2f','#efc480','#5e4133','#251e29']:['#3f6785','#82c7cf','#495568','#141f2d']));
    for(let j=0;j<4;j++){
     let y=238+j*56;rect(0,y,512,12,'#141828');rect(0,y,512,2,warm?'#ffb784':'#b5f1ee');
     for(let x=0;x<512;x+=12)rect(x,y-random(12,35),random(6,12),18,colors[Math.floor(random(0,6))]+'98')
    }
    for(let k=0;k<8;k++){let x=k*68;rect(x,84,12,428,'#0b1621');rect(x+8,97,1,380,'#bcc2bf');poly('#c6e7ff1c',[x+11,116],[x+64,116],[x+64,246],[x+11,419]);rect(x+4,105,58,5,'#f4fbef')}
    rect(0,430,512,19,warm?'#cc3326':'#00b5e8');rect(0,458,512,5,'#cad8dc');rect(0,12,512,48,'#232836');rect(0,71,512,8,'#b7efee');
    text(warm?'港 町 食 堂   /   DINER':'S U R G E   /   2 4',256,45,38,'#fff7dc');
  });
  // Large illustrated posters. Their palette is reflected by the street and bodywork.
  tile(8,()=>{
   rect(0,0,512,512,gradient(0,0,0,512,['#102452','#13709e','#e5ebd8']));circle(287,226,145,'#fff0bd');
   for(let j=0;j<4;j++){let p=[];for(let x=0;x<=524;x+=4){let y=335+19*j-128*Math.exp(-((x-260)**2)/6800)+13*sin(x*.028+j)+random(-3,3);p.push([x,y])}poly(['#fbefe2','#6590b6','#15638f','#19466f'][j],...p,[512,512],[0,512])}
   for(let k=0;k<26;k++){let x=random(0,496),y=random(389,510);rect(x,y,random(6,62),random(2,6),'#eeffffa0')}
   text('雲 海',246,92,124,'#fff8e6',461,'900','STKaiti');text('A B O V E    T H E    C L O U D S',252,179,20,'#2d3042',360);frame(13,'#ffeec8',3)
  });
  tile(9,()=>{rect(0,0,512,512,'#fb493b');circle(256,266,217,'#671826');for(let j=0;j<18;j++){c.save();c.translate(256,256);c.rotate(j*TAU/18);poly('#ffb955',[0,18],[-20,210],[20,210]);c.restore()}
   rect(12,106,488,287,'#cd242b');text('夜 市',256,229,166,'#ffead3',452);text('N I G H T   M A R K E T',256,348,39,'#ffdeb4',402);frame(8,'#fff0ca',6)});
  tile(10,()=>{rect(0,0,512,512,'#0e2330');for(let j=0;j<20;j++){let y=42+j*20;rect(26,y,452,3,'#1c636d')}
   for(let i=0;i<4;i++){let x=134+i*75;poly(i===3?'#ff7538':'#6afaff',[x,32],[x+94,32],[x+2,202],[x-92,202])}
   text('VOLT',251,323,178,'#edffff',450,'italic 900','Arial Black');text('R A C I N G   D I V I S I O N',252,448,28,'#70e9f7');frame(8,'#98faff',7)});
  tile(11,()=>{rect(0,0,512,512,gradient(0,0,512,512,['#ffdda4','#f75390','#313287']));circle(310,212,168,'#ffe3ac');for(let j=0;j<60;j++){let x=random(0,512);rect(x,random(219,410),random(9,27),277,random()<.3?'#852d65':'#1c1b4c')}
   for(let j=0;j<19;j++){let x=random(0,512);rect(x,random(279,410),3,55,'#e13285')}
   text('港湾電台',257,99,92,'#311832',455);text('F M   8 6 . 7',249,436,70,'#ffdcaf',461,'900','Arial Black');frame(11,'#fff9cc',4)});
  const strips=[['潮汐','ホテル','#e83449','#ffdf88'],['光速','競技場','#184589','#86f5ff'],['星港','一番街','#fff3cf','#b31f38'],['深夜','食堂','#ffb848','#491b29'],['電影','劇場','#1c2a57','#ff6b96'],['東海','百貨','#227977','#ffeeaa'],['麺屋','赤丸','#c72526','#ffe9ba'],['極光','写真館','#fbede6','#27387b']];
  strips.forEach(([up,down,base,txt],i)=>tile(12+i,()=>{
    rect(0,0,512,512,base);frame(16,txt,7);frame(30,txt,3);rect(66,222,380,4,txt);
    for(let [j,s] of [up,down].entries())for(let [k,ch] of [...s].entries())text(ch,256,(j?239:42)+(k+.5)*(j?231:172)/s.length,(j?230:181)/s.length,txt,302,'900');
    // The long vertical sign maps to a narrow surface; pre-stretch glyphs below.
    let im=canvas(512,512,x=>x.drawImage(c.canvas,-(i%4)*512,-Math.floor((i+12)/4)*512));
    c.drawImage(im,185,39,142,435,55,39,402,435);
  }));
  tile(20,()=>{rect(0,0,512,512,'#510f19');frame(14,'#ff4037',21);text('星 港 夜 市',256,250,338,'#ffdb86',470,'900')});
  tile(21,()=>{rect(0,0,512,512,'#092636');frame(19,'#63e7ef',10);text('海 岬 交 通',256,217,248,'#c3fff6',458);text('SUNBREAK  EXPRESS',256,403,115,'#ffeea9',453,'900','Arial')});
  tile(22,()=>{rect(0,0,512,512,'#091a26');for(let y=0;y<512;y+=9)rect(0,y,512,2,'#1a4254');text('M I D N I G H T',245,179,162,'#ff6679',473,'italic 900','Arial');text('H O T E L',250,342,167,'#f5c791',452,'900','Arial');frame(10,'#ffc28c')});
  tile(23,()=>{rect(0,0,512,512,'#fc9c38');circle(249,230,197,'#191e31');text('湾',246,224,265,'#ffebdd',414);text('B  A  Y    •    0  7',250,456,48,ink)});
 });const map=tex(sheet,4);map.shared=true;return map
}
const UV=i=>{let x=(i%4+.008)/4,y=1-(Math.floor(i/4)+.992)/6,r=.984/4,h=.984/6;return [[x,y],[x+r,y],[x+r,y+h],[x,y+h]]};
export function cityBlock(b,route,d,s,rand){
 const f=route.frame(d),R=mul(f.r,s),Z=mul(f.f,s),u=route.w+rand(5.25,8.38),p=(x,y,z=0)=>f.point(s*(x+u),y,z*s);
 const box=(x,y,z,w,h,l,c,t=0)=>b.box(p(x,y,z),mul(R,w),h,mul(Z,l),c,t);
 const sign=(x,y,z,w,h,i,front=false,t=14,slant=0)=>{
   const a=front?p(x+Math.sign(z)*w/2,y,z):p(x+slant/2,y,z+w/2),q=front?p(x-Math.sign(z)*w/2,y,z):p(x-slant/2,y,z-w/2);
   const v1=add(a,[0,h,0]),v2=add(q,[0,h,0]);b.face(a,q,v2,v1,0xffffff,t,UV(i))
 };
 // Building lots are staggered to leave room for the elevated railway and hotel terraces.
 const n=rand(14.85,17.45),h=rand(23,59),skin=Math.floor(rand(0,6)),paint=rand()<.5?0x172535:0x263144;
 box(6,h*.5-3,0,11.8,h+6,n,paint);box(0,5.56,0,.79,.86,n+.35,0x0b1623);
 for(let y=6;y<h-1;y+=20){let height=Math.min(20,h-y);sign(-.02,y,0,n,height,skin,false,13);
  for(let side of [-1,1])sign(6,y,side*(n*.5+.08),11.78,height,skin,true,13);
  box(-.27,y+.05,0,.56,.23,n+.22,0x374657);
  for(let a of [-1,1])box(-.19,y+height*.5,a*(n*.5-.15),.38,height,.37,0x121c2b)
 }
 box(5.79,h+.1,0,12.79,.78,n+.7,0x273143);box(4.1,h+1.46,2.7,5.6,3.5,5.41,0x122338);
 if(rand()<.55)box(-.29,h-.51,0,.13,.16,n,rand()<.56?0x6af6ff:0xec4c52,15);
 const warm=rand()<.41;
 for(let j of [-1,1]){
  const storefront=d===-72&&s===-1?j===-1?8:3:(Math.abs(d/8)+j+(s+1)*2)%9;
  if(storefront<2){
   box(-.241,2.08,n*.245*j,.47,4.44,n*.489,0x1a2a39);
   for(let k=0;k<16;k++)box(-.517,k*.218+.314,n*.245*j,.088,.049,n*.486,0x465266);
   sign(-.621,.51,n*.245*j,Math.min(5.14,n*.377),3.13,(j<0?10:11),false,16)
  }else if(storefront<5){
   box(-.18,2.04,n*.245*j,.62,4.2,n*.487,0x122636);
   for(let k of [-1,1]){box(-.62,2.22,n*.245*j+k*1.141,.24,3.48,1.99,0x0e1a2a);box(-.758,2.54,n*.245*j+k*1.141,.08,2.11,1.65,0x1e3651);box(-.764,2.11,n*.245*j+k*.32,.093,.81,.053,0xebbe67)}
   box(-.82,3.93,n*.245*j,.47,.121,6.69,warm?0xfe8152:0x51dff7,15);
   sign(-.86,.67,n*.245*j+2.91,.96,2.9,warm?15:17,false,14)
  }else sign(-.12,-.13,n*.245*j,n*.489,4.92,warm?7:6,false,16);
  box(-.76,4.23,n*.245*j,1.79,.29,n*.477,paint);box(-1.65,4.17,n*.245*j,.12,.073,n*.45,warm?0xffdd89:0x8bedff,15);
 }
 // Lightboxes, offset signs perpendicular to the road and bolted mounting rails.
 let row=rand()<.54?20:rand()<.5?21:22;
 if(d===-72)row=21;
 if(rand()<.71||d===-72){box(-.829,5.06,.73,.55,1.6,10.2,0x192b33);sign(-1.12,4.31,.73,10,1.5,row)}
 const poster=rand()<.12?23:Math.floor(rand(8,12));let Y=rand(6.1,10.32),sz=rand(5.24,9.52),Z0=rand(-2.51,2.51);
 if(rand()<.8){box(-.47,Y+sz*.56,Z0,.84,sz*1.16,sz+.21,0x0a1220);sign(-.93,Y,Z0,sz,sz*1.12,poster,false,14);
  box(-1.02,Y+sz*1.12,Z0,.42,.115,sz,.0+0x51565e);
  for(let k of [-1,1])box(-1.13,Y+sz*1.14,Z0+sz*.34*k,.417,.117,.8,0xfff8e2,15)
 }
 for(let k=0;k<(rand()<.52?2:1);k++){
   let z=k?5.82:-6.53,x=-rand(1.7,3.33),y=rand(4.83,8.89),w=rand(1.64,2.32),h=rand(6.26,9.72),tile=Math.floor(rand(12,20));
   box(x,y+h/2,z,w+.11,h+.19,.44,0x403e4a);
   for(let side of [-1,1]){
    let a=p(x+side*w/2,y,z+side*.245),q=p(x-side*w/2,y,z+side*.245);b.face(a,q,add(q,[0,h,0]),add(a,[0,h,0]),0xffffff,14,UV(tile));
   }
   sign(x-w*.5-.07,y,z,.49,h,tile,false,16);
   for(let v of [.15,.86])box(x/2,y+h*v,z,-x,.135,.114,0x26313c)
 }
 const y0=rand(13,18);if(rand()<.45){box(-.45,y0+4.3,5.9,.79,10,2.77,0x394256);sign(-.89,y0,5.9,2.4,8.96,Math.floor(rand(12,20)))}
 for(let j=0;j<3;j++){let a=3.8+j*2.38;box(-1.48,.54,a,.15,1.45,.16,0x323642);box(-1.48,.98,a,.166,.15,.18,0xffaf41,15)}
 // Small facade details carry the scale of a lived-in waterfront block into
 // the racing view. They stay on the building apron, outside the road edge.
 const streetGlow=.5+.5*sin(d*.071+s*.9),accent=streetGlow>.54?0xffbd68:0x72e9f3;
 for(let floor=0;floor<2;floor++){
  const y=7.25+floor*15.6,side=floor%2?-1:1;
  box(-1.08,y,side*2.1,4.22,.18,2.8,0x0a1522);
  box(-1.18,y+.29,side*2.1,4.46,.12,.16,accent,15);
  for(let rail=-1;rail<=1;rail++)box(-1.18,y+.73,side*(2.1+rail*.98),.08,.94,.08,0x506578);
  box(-1.18,y+.93,side*2.1,4.52,.08,.1,0xa4b8bc);
  for(let potted of [-1,1]){
   box(-1.35,y+.26,side*(2.1+potted*1.34),.38,.32,.44,0x9b4937);
   box(-1.36,y+.56,side*(2.1+potted*1.34),.46,.24,.5,streetGlow>.5?0x3f9864:0x4f7c96);
  }
 }
 // External air-conditioning units and drain pipes break up the broad
 // vertical wall while keeping the original lot footprint intact.
 for(let k=0;k<3;k++){
  const y=9.1+k*14.7,z=(k%2?-1:1)*(n*.31);
  box(-.98,y,z,.72,.56,1.02,0x6e777c);
  box(-1.37,y+.12,z,.11,.16,1.16,0xb6c2bc);
  b.rod(p(-1.44,y-.48,z+n*.08),p(-1.44,y+.02,z+n*.08),.035,0x758a8e,0,5,.035);
 }
 // A rooftop tank and antenna silhouette read against the sky on long
 // coastal straights and give the night facade a recognisable skyline.
 const roofX=2.25,roofZ=-n*.28;
 b.rod(p(roofX,h+.7,roofZ),p(roofX,h+3.05,roofZ),.24,0x4b5660,0,8,.24);
 b.box(p(roofX,h+3.22,roofZ),1.38,.54,1.38,0x8d9690);
 b.rod(p(roofX,h+3.48,roofZ),p(roofX,h+4.35,roofZ),.04,accent,15,5,.04);
 if(streetGlow>.68){
  const neonX=-1.62,neonZ=n*.18;
  box(neonX,h*.42,neonZ,.18,h*.76,.18,accent,15);
  box(neonX-.18,h*.42,neonZ,.08,h*.61,.08,0xfff2c1,15);
 }
}
export function boulevard(b,route,n,lo,hi,show){
 const random=rng(413+n*877),w=route.w;
 for(let d=lo+8;d<hi;d+=16)if(!route.isBridge(d)&&!route.isTube(d)){
  for(let s of [-1,1])cityBlock(b,route,d,s,random);
 }
 if(show&&lo<=-83&&hi> -83){
  // Staggered marquee arrows sit on the apron of the closed night-market avenue.
  const p=route.frame(-83).point;
  for(let j=0;j<3;j++){
   const x=2.96+.97*j;
   for(let s of [-1,1]){
    const a=p(x+.33,1.38+s*.67),q=p(x-.33,1.38),h=p(x+.02,1.38),t=p(x+.68,1.38+s*.67);
    b.face(a,q,h,t,0x3ef9fd,15);
    b.rod(a,q,.042,0xfffbe9,15,5);
   }
  }
 }
 // A ring of incandescent bulbs with dark enamel sides, hanging over the shopping street.
 const stations=show?[-168,-102,-27,66]:route.nightGates;
 for(const d of stations)if(d>=lo&&d<hi&&!route.isTube(d)&&!route.isBridge(d)){
  const f=route.frame(d),u=w+1.22,p=(x,y,z=0)=>f.point(x,y,z);
  for(const s of [-1,1]){
    b.rod(p(s*u,.1),p(s*u,8.45),.272,0x761d2b,0,9);
    let path=[[u,2],[u,7.34],[u-.23,7.99],[u-.9,8.91],[u-2.1,9.35],[0,9.58]];
    for(let [idx,x] of path.entries())if(idx){let a=path[idx-1],v=[s*x[0],x[1]],q=[s*a[0],a[1]];
      b.rod(p(...v),p(...q),.327,0x912032,0,8);let count=Math.ceil(Math.hypot(x[0]-a[0],x[1]-a[1])/.352);
      for(let f0=0;f0<count;f0++){let m=mix(p(...v),p(...q),f0/count);b.box(m,.194,.17,.712,0xff3937,15)}
    }
  }
  b.box(p(0,7.96),mul(f.r,11.17),1.96,mul(f.f,.57),0x752231);
  for(let s of [-1,1]){let a=p(s*5.4,7.11,s*.295),q=p(-s*5.4,7.11,s*.295);b.face(a,q,add(q,[0,1.69,0]),add(a,[0,1.69,0]),0xffffff,14,UV(20))}
 }
}
