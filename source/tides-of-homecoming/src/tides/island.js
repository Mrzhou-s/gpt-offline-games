/* 归潮岛 — plots use integers on a 4×4 lattice; each building can be
   placed once. Moving a building onto another swaps the two in one save. */
const buildings=[
  ['海风小屋',0,'随船送达',()=>true],
  ['曙光灯塔',90,'钓到 3 种鱼',()=>caught()>=3],
  ['薄荷风车',120,'钓到 5 种群岛鱼',()=>caught(0,12)>=5],
  ['沉月小祠',125,'钓到 3 种夜行鱼',()=>caught(12)>=3],
  ['天鲸星台',250,'修通两座水闸',()=>lockCount()>=2||p.crossings>0],
  ['春樱池',105,'一对鱼信或猫信',()=>pairedMail()>0||!!p.sea.replyDone],
  ['琉璃水宫',145,'带回 2 种遗物',()=>relicCount()>=2],
  ['信风旗楼',115,'季风峡湾完赛',()=>p.routes>0||p.sea.galeBest>0],
  ['鲜鱼铺',55,'第一次钓到鱼',()=>p.total>0],
  ['潮声酒馆',150,'修通破浪堤',()=>p.sea.open>0]
];
const townBenefits=[
  '每航行 350 米，返港领木料','港灯视野扩大，海雾减弱','帆布磨损降低 52%','夜钓宽限增加 9 毫秒','海图视野加 38 米，预测鱼汛',
  '闪光概率加 2.5 个百分点','观光门票收入增加 35%','快运时限延长 14 秒','保鲜加 210 秒，售价加 19%','增开稀有与夜钓两道料理'
];
const neighbors=[
  [0,8,'开饭啦'],[1,7,'信风指路'],[2,5,'春风吹樱'],
  [3,9,'月下钟声'],[4,6,'天海同光'],[0,3,'隔海相逢']
];
function pairedMail() {
  return p.records.slice(0,12).filter((r,i)=>r.n&&p.records[i+12].n).length;
}
function builtCount() {return p.town.filter(id=>id>=0).length;}
function neighborsNow(a,b) {
  const i=p.town.indexOf(a),j=p.town.indexOf(b);
  return i>=0&&j>=0&&abs(i%4-j%4)+abs(floor(i/4)-floor(j/4))===1;
}
const houseIcons=[];
function houseTile(c,id,x,y,k) {
  const sx=(id%4)*596,sy=floor(id/4)*750;
  c.drawImage(pictures.houses,sx,sy,596,750,x-k*149,y-k*300,k*298,k*375);
}
function houseIcon(id) {
  if(!houseIcons[id]) {
    const image=surface(185,168);
    houseTile(image.getContext('2d'),id,93,141,id===0||id===8?.715:.49);
    houseIcons[id]=image.toDataURL('image/webp',.91);
  }
  return `<img src="${houseIcons[id]}" class="model" alt="">`;
}
function islandPlans() {
  const cards=buildings.map(([name,price,requirement,unlocked],i)=>{
    const built=p.town.includes(i);
    const ready=built||unlocked();
    const description=built?'已落成 · 搬迁':ready?(price?cash(price):'免费建造'):requirement;
    return command('plan',i,houseIcon(i)+`<span><b>${name}</b><small>${description}</small><span class="planEffect">${townBenefits[i]}</span></span>`,'blueprint '+(built?'built':''),
      !built&&(!ready||price>p.coins));
  });
  panel('建筑图纸',moneyBar(`已建 ${builtCount()}/10 · 搬迁免费`)+
    `<div class="blueprints">${cards.join('')}</div>`+
    actions(command('pageant',0,'母港节装'),command('bonds',0,'邻里组合'),command('close',0,'回到岛上','confirm')),'wide');
}
function islandBonds() {
  const pairs=neighbors.map(([a,b,name],i)=>{
    const owned=p.bonds.includes(i);
    const icons=houseIcon(a)+houseIcon(b);
    return `<div class="row bond ${owned?'selected':''}">${icons}
      <div class="grow"><b>${name}</b><p>${buildings[a][0]} ＋ ${buildings[b][0]}</p></div>
      <span class="accent">${owned?'已点亮':cash(80)}</span></div>`;
  });
  panel('邻里灯会',desc('让两座建筑紧挨着，共用一条地块边界。每对搭档首次相邻时获得 80 金币。点亮全部六对，解锁海岛烟花，双境闪光鱼概率永久增加 4 个百分点。')+
    pairs.join('')+actions(command('plans',0,'选择建筑','confirm'),command('close',0,'回到岛上')));
}
function islandMenu(name) {
  menu.name=name;menu.history=[];
  if(name==='pageant')dressTown();
  else if(name==='bonds')islandBonds();
  else islandPlans();
}
function islandBackdrop(w,h,dusk) {
  const horizon=round(h*.302);
  const sky=surface(w,horizon+1),b=sky.getContext('2d');
  const skyWidth=max(w,horizon*2.27);
  b.drawImage(pictures[dusk?'sky2':'sky1'],(w-skyWidth)*.54,0,skyWidth,horizon+1);
  const x=w*.72,y=horizon*.61,r=min(w*.076,h*.043);
  if(dusk) {
    b.fillStyle='#110a3c49';b.fillRect(0,0,w,horizon);
    moonFace(b,x,y,r,4);
  }else{
    glow(b,x,y,r*4,'#fffcbe',.88);
    oval(b,x,y,r,r,'#fffdeb');
  }
  distantRange(b,w,h*.56,horizon,dusk?2:1);
  const rng=seedRandom(56);
  const ripples=arrayOf(194,()=>[rng(),rng(),rng(),rng()]);
  const water=pictures[dusk?'sea2':'sea1'];
  const air=makeShimmer(w,h,horizon,dusk?2:1);
  return function backdrop(c,t) {
    c.drawImage(sky,0,0);
    refract(c,water,0,horizon,w,h-horizon,t,.8);
    c.fillStyle=linear(c,0,horizon,0,h,dusk?'#5a328f5a':'#00b3bb36',dusk?'#041f55ad':'#0366b085');
    c.fillRect(0,horizon,w,h-horizon);
    air(c,t);
    c.save();c.globalCompositeOperation='lighter';
    for(const [u,v,a,b] of ripples) {
      const xx=mod(u+.012*t*(b-.51),1)*w,yy=horizon+v*(h-horizon);
      c.globalAlpha=(.5+.49*sin(2*t+a*26))*lerp(.13,.53,b);
      curve(c,[xx,yy,xx+a*w*.026,yy],dusk?'#739dff':'#a0fff2',max(1,v*h*.0027));
    }
    c.restore();
    for(let i=0;i<7;i++){
      const t1=t+31*i;
      gull(c,mod(.19+.021*t1,1.15)*w,horizon*(.4+.096*sin(4*i)+.093*cos(.33*t1)),min(w,h)*.0107,t1*2.4,dusk);
    }
    for(const i of [0,1]){
      const scale=min(h,w)*(.046+i*.017);
      const pos=mod(.081+t*.012+i*.5,.28)-.05;
      tinyShip(c,w*(i===0?pos:1-pos),h*(i?.441:.394),scale,t+i*3,dusk?2:1);
    }
  };
}
const gridOrder=arrayOf(16,i=>i).sort((i,j)=>i%4+floor(i/4)-j%4-floor(j/4));
function plotPosition(id) {
  const u=id%4,v=floor(id/4);
  return [(u-v)*112,(u+v-3)*55];
}
function islandGround(c,dusk) {
  const rng=seedRandom(179);
  const ink='#24334a';
  function diamond(x,y,w,h,fill,border,width=1.6) {
    stroke(c,`M${x} ${y-h} l${w} ${h} l${-w} ${h} l${-w} ${-h}Z`,border,width,fill);
  }
  for(const delta of [130,80,34]) {
    diamond(0,41,462+delta,227+delta*.459,dusk?'#718eef0e':'#2affcf17',null);
  }
  for(const dir of [-1,1]){
    c.save();c.scale(dir,1);
    for(let i=0;i<34;i++) {
      const x=(i+.5)*13.8,y=251-x*.49;
      const size=12+rng()*18;
      oval(c,x,y+21,size,size*.36,'#dfffff76');
      oval(c,x,y+23,size*.68,size*.32,'#277197');
    }
    c.restore();
  }
  diamond(0,40,470,231,'#183053',ink,5);
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    for(let i=0;i<32;i++){
      const x=i*14.66,y=230-x*.491;
      const color=dir===1?(i%2?'#7c6b64':'#6a5761'):(i%2?'#bb7756':'#d4946b');
      stroke(c,`M${x} ${y} l15 -7.37 v38 l-15 7.37Z`,ink,1.5,color);
      curve(c,[x+3,y,x+3,y+25],dir===1?'#ec9f685d':'#ffdc8e88',2.3);
    }
    c.restore();
  }
  diamond(0,6,470,231,'#79434c',ink,3);
  diamond(0,0,470,231,'#e4b679','#ffdf96',4);
  for(const id of gridOrder) {
    const [x,y]=plotPosition(id);
    diamond(x,y,104,51,'#d0804e','#faedb3',2);
    diamond(x,y-4,102,50,dusk?'#348780':'#73b35f','#41623e');
    diamond(x,y-6,98,48,dusk?'#5ab196':'#a2cc63','#d7da78');
    for(let j=0;j<63;j++){
      const u=rng()*2-1,v=(1-abs(u))*(rng()*2-1);
      oval(c,x+u*92,y-6+v*44,1+rng()*5,1+rng(),j%7?'#37563527':'#ffed79b0',null,0,j%2?.42:-.42);
    }
  }
  // Plank landing in front, with two pairs of bollards.
  for(let j=0;j<9;j++){
    const x=163+j*9,y=145+j*4.42;
    stroke(c,`M${x} ${y} l58 -28 l9 4.5 l-58 28Z`,'#663343',1.7,j%2?'#d28654':'#ea9a58');
  }
  for(const [x,y] of [[178,153],[233,126],[241,183],[297,156]]) {
    curve(c,[x,y+10,x,y-19],ink,11);
    curve(c,[x,y+7,x,y-19],'#85503b',8);
    oval(c,x,y-19,5.5,3,'#ffc77c',ink);
    oval(c,x,y-24,4,5,'#fff3ae','#bf5833',1.3);
    glow(c,x,y-24,26,'#ffb638',.7);
  }
  for(const j of [0,1,2,3]) {
    for(const dir of [-1,1]){
      const x=dir*(j*112+78),y=181-j*55;
      houseTile(c,10,x,y,.51);
    }
  }
  for(const i of [-3,-1,1,3])houseTile(c,11,i*112,-201+abs(i)*55,.68);
}
function islandBuilding(c,id,x,y,dusk,t,k=1) {
  c.save();c.translate(x,y);c.scale(k,k);
  houseTile(c,id,0,0,.95);
  if(id===2)windmill(c,-13,-109,84,t*2.4);
  if(id===1){
    c.save();c.translate(0,-177);
    c.rotate(-.08+.14*cos(t));
    stroke(c,'M0 0 L-342 -37 L-342 28Z',null,0,linear(c,0,0,-343,0,'#ffec9e55','#fff89900'));
    glow(c,0,0,73,'#ffc756',.75);
    sparkle(c,0,0,22,'#fffddb',t*.5);
    c.restore();
  }
  if(id===5){
    for(let j=0;j<12;j++){
      const q=mod(j*.645+t*.24,1);
      oval(c,sin(j*8+t)*85,-104+q*115,3.9,1.6,'#ffc7c9',null,0,t*3+j);
    }
  }
  if(id===4||id===9) {
    const u=id===4?101:0,v=id===4?-207:-223;
    glow(c,u,v,33,'#ffbc48',.55);
    sparkle(c,u,v,17+4*sin(t*3),'#ffffba',t);
  }
  if(dusk) {
    const pos=id===3?[-64,-78]:id===1?[1,-176]:[-38,-17];
    glow(c,...pos,59,'#ff8f2b',.51+.1*sin(t*4+id));
  }
  c.restore();
}
function harborPreview() {
  const card=surface(700,386),c=card.getContext('2d');
  islandBackdrop(700,386,false)(c,0);
  c.translate(350,253);c.scale(.62,.62);
  islandGround(c,false);
  const town=[4,-1,2,5,1,7,0,8,6,-1,3,9,-1,-1,-1,-1];
  for(const i of gridOrder)if(town[i]>=0)islandBuilding(c,town[i],...plotPosition(i),false,1.5);
  return card.toDataURL('image/webp',.93);
}
// The two quays recede in opposite directions. Reflect each half around
// its own slanted waterline, so the reflection stays in contact with the pier.
function quayReflection(land,unit) {
  const mirror=surface(1000*unit,482*unit);
  const b=mirror.getContext('2d');
  b.scale(unit,unit);b.translate(500,0);
  for(const side of [-1,1]) {
    b.save();
    b.beginPath();b.rect(0,0,side*500,482);b.clip();
    const slope=side*.491,depth=.58;
    b.save();
    b.transform(1,-slope*(1+depth),0,-depth,0,269*(1+depth));
    b.drawImage(land,-500,-450,1000,763);
    b.restore();
    b.globalCompositeOperation='destination-in';
    b.fillStyle=linear(b,0,269,slope*170,439,'#ffffff9e',[.2,'#ffffff68'],[.54,'#ffffff27'],'#ffffff00');
    b.fillRect(-500,0,1000,482);
    b.restore();
  }
  return mirror;
}
function harborTide(c,t,dusk) {
  const foam=dusk?'#a6d8ff':'#e2fffb';
  const rng=seedRandom(384);
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    for(let j=0;j<72;j++){
      const x=6+461*rng();
      const q=mod(rng()+t*.27,1);
      const y=271-x*.491+q*(31+rng()*24);
      const length=4+rng()*18;
      c.globalAlpha=(1-q)*(.23+rng()*.58);
      curve(c,[x-length,y,x+sin(t+x)*4,y-3,x+length,y],foam,1.9);
    }
    c.globalAlpha=1;
    for(const [x,y,r] of [[412,117,9],[491,91,8],[237,243,8]]) {
      const wave=sin(2.1*t+x)*3;
      const red=dir<0?'#ea4b3b':'#04c8a6';
      c.save();c.translate(x,y+wave);c.rotate(.07*sin(t*1.9+y));
      oval(c,0,1,r*2.5,r*.51,'#0e324a78',foam+'ad',1.2);
      oval(c,0,-4,r,r*.74,red,'#2b3952',1.5);
      curve(c,[0,-6,0,-18],'#293145',4);
      curve(c,[0,-9,0,-14],'#fff7ba',3);
      oval(c,0,-19,4,4,red,'#ffee91',1.3);
      if(dusk)glow(c,0,-19,25,red,.42+.18*cos(t*3+x));
      c.restore();
    }
    c.restore();
  }
}
// Keep a small alpha mask for each roof. Picking walks from the closest
// building toward the horizon, in the reverse order of the painter.
const roofs=[];
function hitRoof(id,x,y) {
  if(!roofs[id]){
    const mask=surface(149,188);
    const b=mask.getContext('2d');
    houseTile(b,id,74.5,150,.5);
    roofs[id]=b.getImageData(0,0,149,188).data;
  }
  const u=floor(x/1.9+74.5),v=floor((y+4)/1.9+150);
  return u>=0&&u<149&&v>=0&&v<188&&roofs[id][4*(v*149+u)+3]>128;
}
function makeTown() {
  p.dusk=isEvening();
  let sky,ground,land,mirror,unit,cx,cy;
  let chosen=-1,cursor=5,pop=-1,age=0;
  let showTown=false;
  const actionsBar=$('special');
  function refresh() {
    panelBar(`${icon('island')} 归潮岛　${cash(p.coins)}`,'home');
    const concert=command('intro',7,icon('duet')+(albumReady()?' 来信':' 合奏'),'glass small');
    const picking=chosen>=0;
    const move=p.town.includes(chosen);
    const day=command('dusk',0,icon(p.dusk?'sun':'moon')+(p.dusk?'休息至清晨':'休息至夜晚'),'glass small');
    actionsBar.innerHTML=`<div class="islandSky">${command('pageant',0,'节装','glass small')}${day}${command('islandPhoto',0,icon('camera'),'glass round')}</div>`+
      (picking?`<div class="townActions">${command('cancelPlot',0,'取消','glass small')}<span>${move?'搬迁':'建造'}${buildings[chosen][0]}<small>点地块${move?'移动或互换':'确认建造'}</small></span></div>`:
      `<div class="townActions">${concert}${command('bonds',0,icon('lantern')+' 邻里 '+p.bonds.length+'/6','glass small')}${command('plans',0,icon('island')+' 布置 '+builtCount()+'/10','confirm')}</div>`);
    actionsBar.querySelector('[data-act=islandPhoto]').setAttribute('aria-label','保存海岛照片');
  }
  function resize() {
    const portrait=W/H<1;
    unit=min(W/(portrait?1020:1110),H/(portrait?804:916));
    cx=W*.5;cy=H*.5+unit*79;
    sky=islandBackdrop(W,H,p.dusk);
    ground=surface(1000*unit,763*unit);
    const b=ground.getContext('2d');
    b.scale(unit,unit);b.translate(500,450);
    islandGround(b,p.dusk);
    dressQuay(b,p.dusk);
    if(p.dusk){
      b.globalCompositeOperation='source-atop';
      b.fillStyle='#1223625c';b.fillRect(-505,-455,1010,770);
    }
    land=surface(1000*unit,763*unit);
    mirror=null;
  }
  function pick(id) {
    const [,price,,available]=buildings[id];
    if(!p.town.includes(id)&&(!available()||p.coins<price))return;
    chosen=id;
    cursor=p.town.includes(id)?p.town.indexOf(id):p.town.indexOf(-1);
    closeSheet();clearNotice();refresh();
  }
  function place(i) {
    if(i<0||i>15)return;
    const other=p.town[i];
    if(chosen<0) {
      if(other>=0)pick(other);else islandMenu('plans');
      return;
    }
    const from=p.town.indexOf(chosen);
    const [title,price,,available]=buildings[chosen];
    if(from<0) {
      if(other>=0){notice('请选择一个空地块');return;}
      if(!available()||p.coins<price)return;
      p.coins-=price;
    }else p.town[from]=other;
    p.town[i]=chosen;
    const links=[];
    neighbors.forEach(([a,b,name],index)=>{
      if(!p.bonds.includes(index)&&neighborsNow(a,b)){
        links.push(name);p.bonds.push(index);p.coins+=80;
      }
    });
    pop=i;age=0;chosen=-1;mirror=null;save();refresh();
    if(links.length) {
      const message=p.bonds.length===6?'灯会开幕 · 闪光概率提升':links.join('、')+' · +'+links.length*80+' 金币';
      notice(message,3);audio.play('rare',392);
    }else {
      notice(title+(from<0?' 已落成':' 已就位'),1.33);audio.play('buy');
    }
  }
  function paint(c) {
    sky(c,anim);
    pageantSky(c,anim,p.dusk,cx,cy,unit);
    const b=land.getContext('2d');
    b.clearRect(0,0,land.width,land.height);
    b.drawImage(ground,0,0);
    b.save();b.scale(unit,unit);b.translate(500,450);
    for(const i of gridOrder) {
      const id=p.town[i],[x,y]=plotPosition(i);
      if(chosen>=0&&!showTown)b.globalAlpha=.52;
      if(id>=0) {
        const popIn=i===pop&&!p.motion&&age<.65?1+.092*sin(age*12)*sin(PI*age/.65):1;
        islandBuilding(b,id,x,y-4,p.dusk,anim,popIn);
      }else{
        houseTile(b,i%3?10:11,x+17*(i%2?1:-1),y, .57+sin(i*2)*.19);

      }
      b.globalAlpha=1;
    }
    if(chosen>=0&&!showTown) {
      const canSwap=p.town.includes(chosen);
      for(const i of gridOrder) {
        const [x,y]=plotPosition(i);
        const valid=canSwap||p.town[i]<0;
        if(!valid)continue;
        const color=i===cursor?'#ffe48b':'#bfffee';
        stroke(b,`M${x} ${y-50} l100 50 -100 50 -100 -50Z`,color,i===cursor?5:2.6,i===cursor?'#ffb83766':'#10334566');
        oval(b,x,y,24,20,'#0a334e',color,2.8);
        curve(b,[x-11,y,x+11,y],color,4);
        curve(b,[x,y-10,x,y+10],color,4);
      }
    }
    b.restore();
    if(!mirror&&chosen<0)mirror=quayReflection(land,unit);
    if(mirror)refract(c,mirror,cx-500*unit,cy,unit*1000,round(482*unit),anim,2.54,false,114);
    c.save();c.translate(cx,cy);c.scale(unit,unit);
    harborTide(c,anim,p.dusk);c.restore();
    c.drawImage(land,cx-land.width/2,cy-unit*450);
    if(p.bonds.length===6&&p.dusk&&!p.motion)skyBloom(c,anim);
    const bx=cx+unit*330,by=cy+unit*(187+4*cos(anim*1.83));
    c.save();
    c.globalAlpha=.37;
    refract(c,pictures.cutter,bx-63*unit,by+8*unit,120*unit,round(84*unit),anim,6,true,28);
    c.restore();
    c.drawImage(pictures.cutter,bx-63*unit,by-123*unit,120*unit,137*unit);
  }
  function press(pos){
    if(!pos){if(chosen>=0)place(cursor);else islandMenu('plans');return;}
    const u=(pos[0]*W-cx)/unit,v=(pos[1]*H-cy)/unit;
    if(chosen<0){
      for(let j=gridOrder.length-1;j>=0;j--) {
        const i=gridOrder[j],id=p.town[i];
        const [x,y]=plotPosition(i);
        if(id>=0&&hitRoof(id,u-x,v-y)){pick(id);return;}
      }
    }
    const x=u/112,z=v/55+3;
    const col=round((z+x)*.5),row=round((z-x)*.5);
    if(min(col,row)>=0&&max(col,row)<4)place(row*4+col);
  }
  function button(name,id){
    if(name==='plans'||name==='bonds'||name==='pageant')islandMenu(name);
    if(name==='dress'&&portHere()===0&&seasons[id]){
      const s=p.sea;
      if(!runes(s.charter,id)){
        if(p.coins<seasons[id][1])return;
        p.coins-=seasons[id][1];s.charter|=1<<id;audio.play('buy');
      }
      s.theme=id;chosen=-1;save();closeSheet();refresh();resize();
      audio.play('bell',392);
    }
    if(name==='plan')pick(id);
    if(name==='cancelPlot'){chosen=-1;refresh();}
    if(name==='dusk'){restAt(p.dusk?8:20);p.dusk=isEvening();refresh();resize();audio.play('bell');}
    if(name==='islandPhoto'){
      showTown=true;paint(ctx);takePhoto('归潮岛');showTown=false;
      notice('已拍摄归潮岛全景');
    }
  }
  function key(e) {
    if(e.repeat)return;
    if(e.code==='KeyL')button('dusk');
    if(chosen<0)return;
    cursor=mod(floor(cursor/4)+vertical(),4)*4+mod(cursor%4+horizontal(),4);
  }
  refresh();
  return {resize,paint,press,key,button,tick(dt){age+=dt;if(isEvening()!==p.dusk){p.dusk=isEvening();refresh();resize();}}};
}
