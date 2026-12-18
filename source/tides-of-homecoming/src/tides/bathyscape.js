// A sealed mail chest is always in a known berth, never rolled with the loose loot.
// Each silhouette and the miniature in the aquarium refer to the same object.
const soundBeds=[
  [0,'#094163','#ffe4a1','沉船挡住了急流，先在近处试试声呐。'],
  [0,'#066651','#9affaf','鱼笼下有回流。浅处向右，深处向左。'],
  [1,'#793644','#ffab65','看枫叶，水流每隔几秒就会转向。'],
  [1,'#214376','#a5f7ff','风铃下有上升流，借它浮出水面。'],
  [1,'#076b70','#c0ffc5','水车还在转，轮轴两侧的水流方向相反。'],
  [1,'#4a3686','#ffccec','音瓶会推开水流。声呐能让身边的海水平静。'],
  [2,'#333356','#b2fcff','镜面旁有下沉流，留足上浮的氧气。'],
  [2,'#181449','#c2caed','鲸骨间的海水像呼吸一样，注意涨落。']
];
const mailBox=i=>soundBeds[i][0];
function deepFlow(site,x,y,t,tide){
  const deep=clamp((y-168)/500),a=sin(t*1.61+y/150);
  const phase=t*.94+x*.0067;
  const wave=sin(phase),wave2=cos(phase*.56);
  let push=a*32+12+tide*21,rise=0;
  switch(site){
    case 1:push+=clamp((475-y)/147,-1,1)*58;break;
    case 2:push=18*tide+91*sin(t*.91+.0032*y);break;
    case 3:rise=-95*max(0,cos(x*.0098+1.87))**2;break;
    case 4:push+=clamp((y-502)/283,-1,1)*56;rise=71*cos((x-1781)*.00438+1.3);break;
    case 5:push+=109*max(0,wave)**3;rise=52*wave2;break;
    case 6:push+=46*wave2;rise=102*max(0,cos((x-3000)*.0069))**2;break;
    case 7:push+=92*cos(phase*.562);rise=58*sin(t*.96);break;
  }
  return [deep*push,deep*rise];
}
function reefPainting(site){
  // Layer far structures behind the moving site debris. The top third is
  // deliberately open so the pilot can use the surface as an escape route.
  const layer=surface(1170,685),ctx=layer.getContext('2d');
  const [,,accent]=soundBeds[site],line=accent+'98',gold='#dbb278',wood='#292c45',black='#102940';
  const c=ctx;
  c.translate(585,645);
  c.lineJoin='round';c.lineCap='round';
  const path=(shape,fill,edge=line,width=3)=>stroke(c,shape,edge,width,fill);
  const link=(x,y,a,b,w=4,tint=line)=>curve(c,[x,y,a,b],tint,w);
  const beams=(x,y,r,count,color)=>{
    c.save();c.translate(x,y);
    for(let i=0;i<count;i++){c.rotate(TAU/count);link(0,0,0,r,10,color);}
    c.restore();
  };
  const lamp=(x,y,r)=>{
    glow(c,x,y,r*2.6,accent,.68);
    oval(c,x,y,r,r,accent,'#fffacc',1.6);
  };
  const rand=seedRandom(9201+site*300);
  const rope=(x,y,a,b,sag)=>{
    curve(c,[x,y,(a+x)*.5,min(y,b)+sag,a,b],line,3.5);
  };
  c.save();
  if(site===0||site===2){
    c.translate(0,-44);c.rotate(site===0?-.121:.14);
    if(site===2){
      // The red maple grows through the boat's broken bow.
      const sprig=(x,y,a,L,depth)=>{
        const X=x+sin(a)*L,Y=y-cos(a)*L;
        link(x,y,X,Y,depth*3+2,'#381f35');
        if(depth===0){
          for(let j=0;j<4;j++){
            const w=rand()*31+16;
            oval(c,X+rand()*56-28,Y-6+rand()*31,w,w*.45,
              ['#fe985c','#b94945','#d9503d','#ffbe58'][floor(rand()*4)],null,0,rand()-.48);
          }
        }else{
          sprig(X,Y,a-.31-rand()*.46,L*.742,depth-1);
          sprig(X,Y,a+.24+rand()*.46,L*.71,depth-1);
        }
      };
      sprig(-112,-75,-.24,156,5);
    }
    path('M-486 -155 Q-205 -104 21 -145 L99 -94 L154 -177 Q371 -164 526 -276 Q371 17 72 7 L-276 16Z',wood);
    for(let j=0;j<5;j++)curve(c,[-409+j*28,-131+j*24,39,-43+j*19,362,-99+j*13,472-j*16,-222+j*23],line,3);
    if(site===0){
      for(const [x,top,r] of [[-156,-541,214],[166,-388,132]]){
        link(x,-98,x-91,top,24,wood);link(x-8,-98,x-99,top,4,line);
        link(x-r-64,top+126,x+r-64,top+72,14,'#40364c');
        rope(x-91,top,x-r-16,-137,381);rope(x-91,top,x+r+93,-176,325);
        path('M'+(x-93)+' '+top+'q74 -53 178 -3l-66 24 36 28 -146 -9Z','#bf524e',line,2);
        c.save();c.translate(x-63,top+97);c.rotate(-.13);
        path('M-156 4L157 4 Q113 101 150 176L57 134L44 176L0 134L-38 165L-111 125L-154 145Q-121 78 -156 4','#c0b79899');c.restore();
      }
    }else{
      link(149,-102,230,-366,15,black);rope(230,-366,419,-227,194);
      lamp(262,-288,19);
    }
  }else if(site===1){
    for(const [x,k] of [[-333,.87],[0,1.48],[324,.92]]){
      c.save();c.translate(x,-18);c.scale(k,k);c.rotate(x*.00029);
      rope(-123,-267,38,-427,98);rope(110,-267,38,-427,109);
      path('M-126 -254L-37 -164L-151 -24Q0 15 151 -24L37 -164L126 -254Z','#103d4799',line,6);
      for(let i=-5;i<=5;i++){
        link(i*25,-254,-i*8,-164,3);
        link(-i*8,-164,i*29,-21,3);
        link(i*8,-164,i*29,-21,2);
      }
      for(const [y,r] of [[-259,125],[-164,37],[-21,149]])oval(c,0,y,r,16,null,line,7);
      for(let i=0;i<13;i++){
        const shift=rand()*230-115;
        curve(c,[shift,-21,shift+94,-166,shift-51,-175,shift+16,-272-rand()*104],accent+'bb',5);
      }
      c.restore();
    }
  }else if(site===3){
    for(const x of [-365,365]){
      link(x,12,x,-493,49,black);link(x,12,x,-493,6,line);
    }
    path('M-538 -597Q-133 -463 0 -526Q133 -463 538 -597L462 -493Q0 -378 -462 -493Z','#443249',gold,9);
    for(let i=-3;i<=3;i++){
      const x=i*103,y=-258+cos(i*2)*67;
      link(x,-473,x,y-37,3,gold);
      c.save();c.translate(x,y);
      path('M-49 38Q-33 11 -30 -9A30 30 0 0 1 30 -9Q33 11 49 38Z','#387392',accent,4);
      lamp(0,41,8);link(0,40,0,99);
      path('M-14 87L12 86L21 163L-6 157Z',i%2?'#f57b78':'#9dd3bd',line,2);
      c.restore();
    }
  }else if(site===4||site===6){
    for(let i=-2;i<=2;i++)if(i){
      const x=i*196,y=-101-Math.abs(i)*132;
      path('M'+(x-39)+' 0v'+y+'h78v'+(-y)+'Z',black,line);
      for(let j=0;j<3;j++)link(x-50-j*6,y+6-j*12,x+50+j*6,y+6-j*12,10,line);
    }
    c.translate(0,-295);
    if(site===4){
      beams(0,0,277,16,wood);
      for(let i=0;i<16;i++){
        c.rotate(PI/8);path('M-32 -291 H34 L43 -252 H-39Z','#306268',gold,4);
        link(0,-36,0,-271,3,gold);
      }
    }else{
      oval(c,0,0,238,238,radial(c,0,0,250,'#b1a4e6','#694d9f','#192951'),gold,7);
      for(let i=0;i<12;i++){
        c.rotate(PI/6);
        path('M0 -236L27 -177L0 -74L-27 -177Z',i%2?'#464888':'#5e809d',line);
        link(-36,-248,36,-248,6,gold);
      }
      sparkle(c,0,0,76,accent,.2);
    }
    for(const r of [33,55,221,240,270])oval(c,0,0,r,r,null,r<200?gold:line,6);
  }else if(site===5){
    c.rotate(.16);
    path('M-132 -17C-305 -122 -211 -308 -47 -356V-558H47V-356C211 -308 305 -122 132 -17Z',
      linear(c,-148,0,152,0,'#38296f','#816eafa7','#2b3a76'),accent,6);
    for(let j=0;j<4;j++)link(-61,-540+j*14,61,-540+j*14,8,gold);
    for(let i=0;i<5;i++)curve(c,[-392,-127-i*29,-51,-311-i*28,269,-43-i*23,464,-398-i*27],line,3);
    for(let j=0;j<11;j++){
      const x=j*71-361,y=-126-rand()*157;
      lamp(x,y,9);link(x+8,y,x+8,y-63);link(x+8,y-63,x+21,y-50);
    }
  }else{
    // Paired ribs; a lost juvenile's bell is still tied to the last arch.
    for(let j=0;j<11;j++){
      const x=-506+93*j,k=sin(.27*j+.36);
      oval(c,x,-51,55,28,'#746a86',accent,3);
      const bone=[x,-54,x-115*k,-214*k,x-96*k,-431*k,x+175*k,-519*k];
      curve(c,bone,'#352e59',31*k);curve(c,bone,'#96a4bd',25*k);
      curve(c,bone,'#dad3b1',7*k);oval(c,x+175*k,-519*k,12,13,'#d8d0a8');
    }
    link(298,-380,314,-189,5,gold);lamp(314,-178,18);
  }
  c.restore();
  return layer;
}
function localReef(site){
  const [,ink,accent]=soundBeds[site];
  const painting=reefPainting(site),random=seedRandom(4823+site);
  const motes=arrayOf(120,()=>[random(),random(),random(),random()]);
  return function(c,t,scroll,sx,sy,center,cur){
    c.save();
    c.fillStyle=linear(c,0,0,0,H,ink+'45',ink+'a0','#00051a60');c.fillRect(0,0,W,H);
    const scale=min(H*.00114,W*.00118),x0=(center-scroll)*sx,place=clamp((x0-W*.5)*.57,-W*1.3,W*1.3)+W*.5;
    const w=1170*scale,h=685*scale;
    c.globalAlpha=.71;
    c.drawImage(painting,place-.5*w,H*.817-h,w,h);
    c.globalAlpha=1;
    const drift=Math.sign(cur[0]),fast=abs(cur[0])/135;
    const depth=clamp(abs(cur[1])/67);
    for(let i=0;i<motes.length;i++){
      const [a,b,d,v]=motes[i],angle=5*d+t;
      const x=mod(a*W-scroll*sx*(.1+.4*v)+t*drift*min(36,sx*18)+sin(angle)*sx*8,W);
      const y=mod(b-t*(.026+.019*v)+.035*sin(angle*.59),1)*H;
      const r=(1+d*d*3)*min(W,H)*.0015;
      if(site===2&&i%4===0)oval(c,x,y,r*2.4,r*.89,'#ffb56296',null,0,angle*.47);
      else if(site===1&&i%8===0)glow(c,x,y,r*7,'#8affe0',.38);
      else oval(c,x,y,r*.71,r*.82,accent+'82');
    }
    // Streaks are aligned with the actual local current, including upwellings.
    if(fast+depth>.17){
      c.globalAlpha=clamp(fast+depth,.21,.74);
      const sz=min(sx,sy),k=sz*clamp(fast+depth,.46,1);
      for(let j=0;j<16;j++){
        const x=mod(j*459*sz+cur[0]*sx*t*.138-scroll*sx,W);
        const y=H*(.26+.56*mod(j*.38+.075*sin(t),1));
        curve(c,[x,y,x+cur[0]*k*.74,y+cur[1]*k*.63],accent+'91',max(.7,k*2));
      }
    }
    c.restore();
  };
}
function sealedChest(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);
  const a=t*.77;
  glow(c,0,0,134,'#ffb025',.71+.13*sin(3*t));
  c.rotate(a);
  for(let j=0;j<10;j++){
    c.rotate(TAU/10);
    curve(c,[-16,-82,0,-87,16,-82],'#ffe894dd',2.72);
    sparkle(c,0,-83,j%2?7:11,'#fffde7',-a);
  }
  c.restore();
}
function subDepth(x){return round(clamp((x-145)/720)*96);}
function showCurrent(dx,dy){
  const mag=Math.hypot(dx,dy);
  if(mag<19)return '缓流';
  const arrow=abs(dy)>abs(dx)?dy<0?'↑':'↓':dx<0?'←':'→';
  return (mag>66?'急流':'洋流')+arrow;
}
