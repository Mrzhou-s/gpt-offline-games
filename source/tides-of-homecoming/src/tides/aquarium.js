// Owned exhibit assignment is unique. Tanks are physical rooms, not colour filters.
const glassRooms=[
  ['珊瑚浅海','sun',0,'珊瑚礁间藏着一座古老石拱门。',0],
  ['萤川夜缸','moon',890,'月窗映水，让夜行鱼在这里安家。',1],
  ['深渊巨兽','whale',1860,'深海巨骨上燃着一线幽蓝冷焰。',2]
];
const glassScape=[
  ['风琴海葵','shell',210,'花冠随水波轻颤'],
  ['星砂水柱','bubble',350,'细泡沿缸壁升起'],
  ['引路萤灯','lantern',530,'灯光在藻丛间摇曳'],
  ['金叶珊瑚','stars',760,'金枝间落下薄薄晨光']
];
const curatorList=[
  ['近海来客','展出 2 种鱼',2,()=>exhibitCount(),85],
  ['一点微光','展出 1 种夜行鱼',1,()=>p.sea.exhibits.slice(12).filter(Boolean).length,100],
  ['开幕照','追拍展鱼，收录 2 张鱼拓',2,()=>printCount(),175],
  ['沉船的家','找回 3 件沉宝造景',3,()=>bits(p.sea.decor&255),240],
  ['月窗小夜曲','萤川夜缸入住 3 种夜行鱼',3,()=>p.sea.exhibits.slice(12).filter(i=>i===2).length,335],
  ['巨兽巡礼','深渊巨兽缸住进 2 种传说鱼',2,()=>species.filter(f=>p.sea.exhibits[f.id]===3&&f.tier===3).length,520],
  ['双海博物志','24 种鱼全部参展',24,()=>exhibitCount(),820]
];
const selectedTank=()=>p.sea.showcase;
const displayed=id=>p.sea.exhibits[id]===selectedTank()+1;
const residentsOf=i=>p.sea.exhibits.filter(q=>q===i+1).length;
function aquariumScreen(){
  if(portHere()!==0)return;
  const s=p.sea,room=selectedTank(),n=residentsOf(room);
  const [label,key,price,memo]=glassRooms[room];
  const j=curatorList.findIndex((_,i)=>!runes(s.curator,i)),request=curatorList[j];
  const [task,why,goal,measure,prize]=request||[];
  const cnt=exhibitCount();
  const plan=glassRooms.map(([name,k,cost,tip],i)=>{
    const owns=runes(s.tanks,i);
    return row(k,name,owns?(residentsOf(i)+' 种 · '+tip):tip,
      owns?command('selectRoom',i,i===room?'当前展缸':'切换','ghost small',i===room):command('buyRoom',i,'扩建 '+cash(cost),'confirm small',p.coins<cost));
  }).join('');
  const picks=species.filter(f=>s.exhibits[f.id]).sort((a,b)=>Number(displayed(b.id))-Number(displayed(a.id))).map(f=>{
    return command('assignRoom',f.id,'<img alt="" src="'+portraitURL(f.id)+'"><span>'+f.name+'</span><small>'+(displayed(f.id)?'已入住':'移入本缸')+'</small>','guest '+(displayed(f.id)?'settled':''),displayed(f.id));
  }).join('');
  const extras=glassScape.map(([name,key,cost,tip],i)=>row(key,name,tip+' · 门票 +3',runes(s.decor,8+i)?'已布置':command('scape',i,cash(cost),'ghost small',p.coins<cost))).join('');
  const gifts=reefGifts.filter((_,i)=>runes(s.decor,i));
  panel('浮光水族馆',moneyBar('展出 '+cnt+' / 24　·　每 90 秒 '+ticketYield()+' 金币')+
    actions(command('intro',3,'看鱼 · '+label,'confirm',!n),show('hold','送鱼参展'),command('collect',0,'收票 '+cash(s.tickets),'ghost',!s.tickets))+
    feedback+(request?row('guide','馆长 · '+task,why+'　'+min(goal,measure())+'/'+goal,command('curator',j,'领取 '+cash(prize),'confirm small',measure()<goal)):desc('馆长的委托已全部完成。谢谢你，守护两片海的船长。'))+
    '<h3 class="partsHead">展缸 · '+label+'</h3>'+plan+
    desc('活水舱送来的鱼入住当前展缸。多开一间有鱼的展缸，每轮多收 6 金币。休息时闭馆。')+
    (picks?'<div class="guests">'+picks+'</div>':desc('第一次送鱼？回到活水舱，选择「送展」。'))+
    '<h3 class="partsHead">全馆造景</h3>'+extras+
    desc('沉宝珍藏 '+gifts.length+'/8 · 每件门票 +2　'+(gifts.join('、')||'潜艇返航带回的旧物会陈列在缸底。')));
}
function tankDress(c,t){
  const d=p.sea.decor;
  if(!d)return;
  const s=min(W,H),y=.889*H;
  for(let j=0;j<8;j++)if(runes(d,j)){
    const x=(.14+j*.103)*W+sin(j*5)*s*.018;
    c.save();c.translate(x,y+s*.024*sin(j*2));c.scale(s*.001,s*.001);
    glow(c,0,0,66,'#faa440',.25);
    oval(c,0,8,46,10,'#07172c85');oval(c,0,0,43,8,'#8f5f41','#2c1942',2);
    oval(c,0,-4,43,8,'#efb875','#704556',2);
    const accent=['#f8bb6c','#66eed1','#fd5948','#ffd4ac','#89ffd6','#d6baff','#deefff','#fff5b9'][j];
    switch(j){
      case 0:case 3:
        stroke(c,'M-20 -12Q-12 -17 -13 -32A13 13 0 0 1 13 -32Q12 -17 20 -12Z','#6d495e',2,linear(c,-15,0,15,0,'#b46645',accent,'#a36f51'));
        oval(c,0,-11,5,4,accent);break;
      case 1:case 2:
        for(let k=0;k<10;k++){
          const a=k*.3+t*.21;
          curve(c,[0,-5,k*6-27,-24,(k-5)*5+7*sin(a),-35+12*cos(k*5)],accent,3);
          oval(c,(k-5)*5+7*sin(a),-35+12*cos(k*5),4,10,accent,null,0,sin(a*2));
        }break;
      case 4:case 6:
        oval(c,0,-31,24,24,'#3a637e',accent,3);c.translate(0,-31);
        for(let k=0;k<8;k++){c.rotate(PI*.25);curve(c,[0,0,23,0],accent,2);}
        sparkle(c,0,0,13,'#fffabe',t);break;
      case 5:
        stroke(c,'M-5 -7Q-25 -19 -6 -35V-48H6V-35Q25 -19 5 -7Z',accent,2,'#6e65ddcc');sparkle(c,1,-21,10,'#ffffff',t);break;
      case 7:curve(c,[-26,-4,-11,-66,25,-8],accent,8);break;
    }
    c.restore();
  }
  if(runes(d,8)||runes(d,11)){
    for(let i=0;i<70;i++){
      const x=(i%2?.9:.1)*W+s*.135*sin(35*i),dy=s*(.06+.076*sin(81*i)**2);
      const dx=cos(i*9.3)*s*.04+sin(t*.78+i*.46)*s*.031;
      const golden=runes(d,11)&&(!runes(d,8)||i%3);
      const color=golden?'#f2ae57':'#f45e9b';
      curve(c,[x,.966*H,x+dx*1.4,.92*H-dy*.6,x+dx,.94*H-dy],color+'bb',s*.006);
      oval(c,x+dx,.94*H-dy,s*.006,s*.011,golden?'#ffe7ac':'#fdaed0',null,1,dx*11/s);
    }
  }
  for(const dir of [-1,1]) {
    if(runes(d,9))for(let i=0;i<51;i++){
      const y=H*(.946-.985*mod(i*.78244+t*(.073+i%5*.029),1));
      const x=(dir>0?.924:.075)*W+s*.027*(sin(i*.79)+cos(i+y/s*11));
      const r=s*(.0017+.0053*(i%8/7));
      oval(c,x,y,r,r,'#eafaff29','#b6ffffbd',max(.5,s*.0013));
    }
    if(runes(d,10)){
      const x=(dir>0?.83:.17)*W,yy=H*.821;
      curve(c,[x,.94*H,x,yy],'#241e35',s*.009);
      glow(c,x,yy,s*.18,'#ffa02c',.56+.082*sin(t*1.7));
      oval(c,x,yy,s*.023,s*.029,'#ffbe41','#742a38',s*.004);
      oval(c,x,yy,s*.009,s*.018,'#fff59a');
      oval(c,x,yy-s*.029,s*.022,s*.006,'#2d2949');
    }
  }
}
function makeTank(){
  const room=selectedTank();
  const flakes=[],puffs=[];
  let background,shown=-1,nextFeed=0,clock=0,hush=0;
  const rng=seedRandom(731+room*811);
  const inhabitants=species.filter(f=>displayed(f.id));
  const residents=inhabitants.map((f,i)=>{
    const home=.208+.513*mod(i*.56984029+.19,1);
    const layer=i===0?2:(i%3+2)%3;
    return {id:f.id,x:.119+.762*mod(i*.75487767+.419,1),y:home,home,layer,
      dir:rng()>.5?1:-1,v:rng()*.042+.055,w:.115+.019*f.tier+rng()*.037,
      phase:rng()*TAU,best:p.records[f.id].best};
  }).sort((a,b)=>a.layer-b.layer);
  function fishSize(f){
    const magnification=residents.length<4?1.45:residents.length<9?1.21:residents.length<16?1.09:.94;
    return min(H*1.14,W*1.38)*f.w*(studio.subject===f?1.34:magnification*[.72,.948,1.175][f.layer]);
  }
  const studio=printStudio(residents,fishSize);
  const school=reefSchool(residents,fishSize,911);
  function tick(dt) {
    clock+=dt;
    school.step(dt,flakes,studio.subject);
    studio.update(dt);
    for(let i=flakes.length-1;i>=0;i--){
      const part=flakes[i];
      part.y+=.049*dt;
      part.x+=sin(i+clock*2)*.013*dt;
      if(part.eaten){
        puffs.push({x:part.x,y:part.y,time:clock,phase:i});
        if(clock>hush){audio.play('pop');hush=clock+.121;}
      }
      if(part.y>.87||part.eaten||part.until<clock)flakes.splice(i,1);
    }
    while(puffs.length&&puffs[0].time<clock-.55)puffs.shift();
  }
  function paint(c) {
    background(c,anim,.5+.14*sin(anim*.16));
    glassLight(c,anim,room);
    const subject=studio.subject;
    const s=min(H,W);
    for(let layer=0;layer<3;layer++){
      c.save();
      for(const f of residents) {
        if(f===subject||f.layer!==layer)continue;
        c.globalAlpha=subject?.4:1;
        const w=fishSize(f),x=f.x*W,y=f.y*H;
        if(p.records[f.id].glint){
          glow(c,x,y,w*.7,'#ffb75b',.35);
          for(let j=0;j<3;j++)sparkle(c,x+cos(anim+j*2)*w*.52,y+sin(anim+j*2)*w*.31,w*.041,'#fff6be');
        }
        if(!subject&&f.id===shown)oval(c,x,y,w*.55,w*.38,null,'#f8fff196',1.8);
        school.draw(c,f);
      }
      c.restore();
      if(layer===0)tankDress(c,anim);
      if(layer<2){
        c.fillStyle=linear(c,0,0,0,H,room?'#39669820':'#69eefd21',room?'#0822552c':'#01699d24','#15183722');
        c.fillRect(0,0,W,H);
      }
    }
    if(subject){school.draw(c,subject);studio.paint(c);}
    for(const part of flakes){
      glow(c,part.x*W,part.y*H,s*.028,'#ffc551',.45);
      oval(c,part.x*W,part.y*H,s*.0051,s*.0045,'#ffdb8c','#ce6e26',1);
    }
    for(const q of puffs){
      const r=(clock-q.time)/.55;c.save();c.globalAlpha=clamp(1-r*r);
      for(let i=0;i<5;i++){
        const a=q.phase+i*TAU/5;
        oval(c,q.x*W+s*.05*cos(a)*r,q.y*H+s*.046*(sin(a)-1)*r,s*.005*r,s*.006*r,null,'#fbf3be',max(1,s*.002));
      }
      c.restore();
    }
  }
  function feed(position) {
    if(clock<nextFeed||studio.subject||flakes.length>42)return;
    const [x,y]=position||[.5,.3];
    for(let i=0;i<7;i++)flakes.push({x:clamp(x+rand(-.028,.028),.07,.93),y:clamp(y+rand(-.034,.034),.094,.714),until:clock+7});
    nextFeed=clock+.24;audio.play('pick',554);
  }
  function press(at) {
    if(studio.subject){studio.press(at);return;}
    if(!at){feed();return;}
    const [x,y]=at;
    const target=residents.findLast(f=>Math.hypot((f.x-x)*W,(f.y-y)*H*1.48)<fishSize(f)*.43);
    shown=target?.id??-1;
    $('special').querySelector('[data-act="frameFish"]').dataset.id=shown;
    if(shown>=0){
      const f=species[shown];
      $('tenant').textContent=`${f.name} · ${levels[f.tier]} · ${target.best.toFixed(1)} cm`;
      audio.play('bell',440+f.tier*110);
    }else{
      $('tenant').textContent='点鱼看纪录 · 点水面投喂';feed(at);
    }
  }
  return {
    resize(){background=room===1?lanternGarden(W,H,887):room===2?blackSmokers(W,H):deepWater(W,H);},
    tick,paint,press,
    move(at){if(studio.subject)studio.move(at);else feed(at);},
    button(name,id){if(name==='frameFish')shown=-1;studio.button(name,id);},
    release:studio.release,
    key(e){
      if(e.repeat)return;
      if(e.code==='KeyF'){studio.button('frameFish',shown);shown=-1;}
      if(e.code==='KeyB')studio.button('folio',0);
    }
  };
}
function arrangeRoom(name,id){
  if(portHere()!==0||menu.name!=='aquarium')return;
  const s=p.sea;
  let msg='';
  if(name==='curator'){
    const q=curatorList[id];
    if(!q||id!==curatorList.findIndex((_,i)=>!runes(s.curator,i))||q[3]()<q[2])return;
    s.curator|=1<<id;p.coins+=q[4];msg='谢谢你，船长！委托收入 +'+q[4];
  }else if(name==='scape'){
    const q=glassScape[id];
    if(!q||p.coins<q[2]||runes(s.decor,8+id))return;
    p.coins-=q[2];s.decor|=1<<(8+id);msg='已在全馆布置'+q[0];
  }else if(name==='assignRoom'){
    if(!s.exhibits[id])return;
    s.exhibits[id]=selectedTank()+1;msg=species[id].name+'已移入'+glassRooms[selectedTank()][0];
  }else{
    const q=glassRooms[id];
    if(!q)return;
    if(name==='buyRoom'){
      if(p.coins<q[2]||runes(s.tanks,id))return;
      p.coins-=q[2];s.tanks|=1<<id;
    }
    if(!runes(s.tanks,id))return;
    s.showcase=id;
    msg='当前展缸 · '+q[0]+(residentsOf(id)?'':'　下方点选展鱼移入');
  }
  receipt(msg,aquariumScreen);
}
// Two moving projections of a periodic Voronoi caustic. Build the tile only once.
let ripplePattern;
function seaGlass(){
  if(ripplePattern)return ripplePattern;
  const n=304,m=7,tile=surface(n,n),c=tile.getContext('2d'),data=c.createImageData(n,n);
  const rng=seedRandom(601);
  const cell=arrayOf(m*m,()=>[rng()*.8+.1,rng()*.8+.1]);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=m*i/n+.21*sin(TAU*j/n*2)+.14*cos(TAU*(i+2*j)/n);
    const y=m*j/n+.24*cos(TAU*(2*i+j)/n)+.127*sin(TAU*(3*j-i)/n);
    let d=10,e=10;
    for(let b=floor(y)-1;b<=floor(y)+1;b++)for(let a=floor(x)-1;a<=floor(x)+1;a++){
      const p=cell[mod(b,m)*m+mod(a,m)],val=(x-a-p[0])**2+(y-b-p[1])**2;
      if(val<d){e=d;d=val;}else if(val<e)e=val;
    }
    const w=sqrt(e)-sqrt(d),k=4*(j*n+i);
    data.data[k]=159;data.data[k+1]=248;data.data[k+2]=241;data.data[k+3]=255*(.69*Math.exp(-51*w)+.3*Math.exp(-9*w));
  }
  c.putImageData(data,0,0);
  return ripplePattern=tile;
}
function glassLight(c,t,room){
  const tile=seaGlass(),size=H*.56;
  c.save();c.globalCompositeOperation='lighter';
  for(let k=0;k<2;k++){
    c.save();
    const w=size*(1.53+.042*sin(t*.61+k*2)),h=size*(.36+.019*cos(t*.97+k));
    const dx=mod(t*(k?-.027:.042),1)*w;
    c.transform(1,.019*sin(t*.4+k),.27*sin(t*.72),1,0,-h*(.5-.13*sin(t*.42+k)));
    for(let j=0;j<4;j++){
      c.globalAlpha=[.30,.16,.078,.032][j]*[1,.66,.38][room];
      for(let i=-2;i*w<=W+w;i++)c.drawImage(tile,w*i+dx,h*j,w+.37,h+.27);
    }
    c.restore();
  }
  c.restore();
}
function blackSmokers(w,h){
  // Whalefall in a flooded caldera. The spine and ribs form a receding archway.
  const bg=surface(w,h),c=bg.getContext('2d'),s=min(w,h);
  const rng=seedRandom(38192);
  const r=(a,b)=>lerp(a,b,rng());
  c.fillStyle=linear(c,0,0,0,h,'#167092','#08385b','#081b38','#071031','#321e47');
  c.fillRect(0,0,w,h);
  glow(c,w*.44,h*.57,h*.55,'#125fbd',.8);glow(c,w*.51,0,h*.55,'#28ffff',.83);
  for(let i=0;i<24;i++){
    const x=r(-.12,1)*w,b=h*r(.04,.18);
    stroke(c,`M${x} 0h${b}l${-.19*h} ${h*.92}h${-b*2.4}Z`,null,0,linear(c,x,0,x-.23*h,h*.84,'#60fff711','#0668c700'));
  }
  for(let k=0;k<3;k++) {
    for(let i=0;i<28;i++){
      const x=r(-.07,1)*w,edge=Math.pow(abs(x/w-.5)*2,1.7),d=r(.04,.18)*s;
      const y=(r(.53,.76)+k*.12-edge*r(.23,.56))*h;
      const col=['#0e3457','#0c2448','#081532'][k];
      c.globalAlpha=.74;
      stroke(c,`M${x-d} ${h} L${x-d*.35} ${y+.17*s} L${x} ${y} l${d*.51} ${s*.045} L${x+d*.77} ${y+.18*s} L${x+1.46*d} ${h}Z`,null,0,col);
      stroke(c,`M${x} ${y} l${d*.51} ${s*.045} l${d*.24} ${s*.265}Z`,null,0,'#299daf28');
    }
  }
  c.globalAlpha=1;
  const side=w*.5-h*.06;
  for(let i=12;i>=0;i--){
    const a=i/12,b=1-.84*a;
    const x=side-s*.11*b*b,y=h*(.677+.26*b),ry=s*(.032+b*.6);
    c.save();c.translate(x,y);c.scale(b,b);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);c.rotate(.09*sin(i/3));
      const arm=s*(.407+.15*sin(i*2.71)*.1);
      const bone=`M0 0 C${arm*.78} ${-s*.047} ${arm*1.47} ${-s*.42} ${arm*.54} ${-s*.59} C${arm*1.3} ${-s*.39} ${arm*.62} ${-s*.107} 0 ${-s*.104}Z`;
      c.globalAlpha=.23+.77*b;
      stroke(c,bone,'#69e2f341',s*.0029,linear(c,0,0,arm,0,'#17234d','#246688','#366786','#122846'));
      curve(c,[arm*.54,-s*.59,arm*1.43,-s*.43,arm*.8,-s*.037,0,0],'#61c5d984',s*.0031);
      c.restore();
    }
    oval(c,0,-s*.055,s*.066,s*.054,'#184069','#509ab8',s*.004);
    oval(c,0,-s*.055,s*.031,s*.028,'#09284b');
    c.restore();
  }
  for(let i=0;i<650;i++){
    const x=r(0,1)*w,y=r(.85,1.03)*h,hue=abs(x/w-.5);
    const rad=s*r(.005,.074);
    oval(c,x,y-hue*h*.04,rad,rad*.49,linear(c,x,y-rad,x,y+rad,'#293c65','#141d3c','#080d28'));
  }
  const flares=[];
  for(let i=0;i<32;i++){
    const x=(i%2?.86:.12)*w+s*r(-.187,.15),y=h*r(.865,1),rr=s*r(.013,.05),len=s*r(.05,.27);
    const a=r(-.44,.44);
    c.save();c.translate(x,y);c.rotate(a);
    stroke(c,`M-${rr} 0 L${-rr*.55} ${-len} h${rr*1.1} L${rr} 0Z`,null,0,linear(c,0,-len,0,0,'#995181','#36204a','#120d37'));
    oval(c,0,-len,rr*.55,rr*.16,'#ffb28f','#ff759b',rr*.1);
    flares.push([x+len*sin(a),y-len*cos(a),rr]);
    c.restore();
  }
  const sparks=arrayOf(173,()=>[rng(),rng(),r(.017,.12),s*r(.00073,.0039)]);
  return function(c,t){
    c.drawImage(bg,0,0);
    for(const [x,y,k] of flares)glow(c,x,y,k*4,'#fc3478',.38+.12*sin(t*1.4+x));
    for(const [x,y,v,r] of sparks){
      const yy=h*mod(y-v*t,1),xx=w*x+.035*s*sin(t*.53+yy/s*6);
      oval(c,xx,yy,r,r,(y>.3?'#6cefffbf':'#ff9acecc'));
    }
    glow(c,w*.51,h*.66,h*.22,'#37d4ff',.51+.139*sin(t*.8));
  };
}
