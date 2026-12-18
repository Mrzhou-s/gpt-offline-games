// Two printmaking processes share a silhouette and a player's catch record.
// Create the full-resolution plate only when the player opens a print.
function fishImpression(id,night,rng) {
  const src=portrait(id).picture;
  const sheet=surface(1500,990);
  const b=sheet.getContext('2d',{willReadFrequently:true});
  b.imageSmoothingQuality='high';
  b.drawImage(src,0,0,sheet.width,sheet.height);
  const data=b.getImageData(0,0,sheet.width,sheet.height);
  const rgba=data.data;
  const ink=night?[12,31,34]:[42,71,89];
  const gilding=night?[111,133,119]:[255,201,114];
  const light=night?[250,244,211]:[255,252,219];
  const luminance=i=>(rgba[i]*.273+rgba[i+1]*.629+rgba[i+2]*.098)/255;
  const stride=sheet.width*4;
  for(let y=0;y<sheet.height;y++){
    const row=y*stride;
    const streak=night?(rng()-.5)*.09:0;
    const curve=12*cos(y*.017)+y*.35;
    for(let x=0;x<sheet.width;x++){
      const i=row+x*4;
      if(!rgba[i+3])continue;
      const v=luminance(i);
      const grain=rng();
      const edge=x<4||y<4||x>=sheet.width-4||y>=sheet.height-4||
        rgba[i+19]<145||rgba[i-13]<145||rgba[i+stride*4+3]<145||rgba[i-stride*4+3]<145;
      let tint;
      if(night){
        const scratch=sin(x*.016+sin(y*.061)*.7+y*.542);
        const exposed=grain>.843&&scratch>.27&&v>.31;
        if(exposed||grain>.984)rgba[i+3]*=.24;
        tint=clamp(pow(v,.974)*1.12+.14*grain-.12+streak+.064*scratch);
      }else{
        const hatch=(x+curve+sin(x*.017)*5)%8<1.25;
        const line=y%14===0&&v<.57;
        tint=clamp(v*.96+.066+(grain-.5)*.147-(hatch?.34:line?.17:0));
      }
      if(edge)tint=night?.092:.77;
      for(let j=0;j<3;j++){
        rgba[i+j]=tint<.57?lerp(ink[j],gilding[j],tint/.57):
          lerp(gilding[j],light[j],(tint-.57)/.43);
      }
    }
  }
  b.putImageData(data,0,0);
  return sheet;
}

function washPaper(c,rng,id){
  c.fillStyle=radial(c,544,333,702,'#fcf8e8','#f0e5ca','#d9c19a');
  c.fillRect(0,0,1080,720);
  // The paper fibres are much finer than the deckled ridge of the hills.
  for(let j=0;j<26082;j++) {
    const x=rng()*1080,y=rng()*720;
    c.fillStyle=j%3===0?'#6f453d12':'#fff9d936';
    c.fillRect(x,y,rng()**3*6+.42,.38+rng()*.97);
  }
  c.save();
  c.beginPath();c.rect(30,29,1020,662);c.clip();
  const moonX=726+sin(id*3.07)*42,moonY=185+cos(id*1.36)*38;
  const size=93+id%4*11;
  oval(c,moonX,moonY,size,size,linear(c,0,moonY-size,0,moonY+size,'#b33525','#da5333','#e78858'));
  for(let i=0;i<490;i++){
    const a=rng()*TAU,r=size*sqrt(rng());
    c.fillStyle='#fee9b534';
    c.fillRect(moonX+cos(a)*r,moonY+sin(a)*r,rng()*6,.81);
  }
  for(let j=0;j<4;j++) {
    const base=486+j*36;
    const path=new Path2D();
    const shift=rng()*5;
    path.moveTo(-1,base);
    let rough=0;
    for(let u=0;u<1090;u+=2){
      rough=rough*.924+(rng()-.5)*8.6;
      const edge=pow(abs((u-540)/540),2.83);
      const ridge=83+230*edge+64*sin(u*.018+shift)+25*cos(u*.043+shift);
      const y=base-ridge*(.94-j*.141)+rough;
      path.lineTo(u,y);
    }
    path.lineTo(1090,base+40);path.closePath();
    c.fillStyle=linear(c,0,base-330,0,base+40,'#17363855','#354d5033','#cbd5c700');
    c.fill(path);
  }
  for(let j=0;j<13;j++){
    const x=373+rng()*336,y=101+rng()*88;
    const k=2+rng()*9;
    curve(c,[x-k,y-k*.53,x-k*.2,y-k*.37,x,y],'#203c40aa',1.37);
    curve(c,[x,y,x+k*.23,y-k*.61,x+k,y-k*.47],'#203c40aa',1.37);
  }
  // A single pine branch behind the name, with dry-brushed leaves.
  c.save();c.translate(1049,29);
  stroke(c,'M5 8 C-33 33 -16 87 -119 118 Q-78 121 -42 88 L-32 104 Q-30 166 -14 193 Q-29 116 2 59Z',null,0,'#172929');
  for(let j=0;j<23;j++){
    const a=rng();
    const x=-18-a*125,y=35+sqrt(a)*82;
    const b=x-5-rng()*93,d=y-34+rng()*54;
    curve(c,[x,y,x-28,y+6,b,d],'#1e393ada',1+rng()*1.56);
    for(let k=0;k<18;k++){
      const t=rng()*3.4+2,r=8+rng()*25;
      curve(c,[b,d,b+cos(t)*r,d+sin(t)*r],'#1d3d36a0',.45+rng()*1.26);
    }
  }
  c.restore();
  for(let j=0;j<50;j++){
    const x=rng()*1080,y=514+90*rng();
    const w=9+rng()**2*223;
    curve(c,[x,y,x+w*.47,y+2,x+w,y],'#3d6b6542',.46+rng()*1.38);
  }
  for(let i=0;i<56;i++) {
    const u=mod(rng()*.87+.23,1),s=2+rng()*4;
    const x=u*1080,y=191+318*u+sin(u*5)*181+rng()*116;
    oval(c,x,y,s,s*.44,i%2?'#c9432a89':'#b6613569',null,0,i*3.48);
  }
  c.restore();
  c.strokeStyle='#7f633c8e';c.lineWidth=1.32;c.strokeRect(29,29,1022,662);
  c.strokeStyle='#7f633c73';c.lineWidth=.79;c.strokeRect(21,21,1038,678);
}
function celestialChart(c,rng,id) {
  const line='#f6cd77',sky='#133d54';
  c.fillStyle=radial(c,486,335,695,'#28716d',sky,'#061429');
  c.fillRect(0,0,1080,720);
  c.save();
  c.beginPath();c.rect(28,28,1024,664);c.clip();
  for(let x=23;x<=1080;x+=36)curve(c,[x,0,x,720],'#f5cc8226',.76);
  for(let y=23;y<=720;y+=36)curve(c,[0,y,1080,y],'#f5cc8226',.76);
  const ringX=536,ringY=326;
  glow(c,ringX,ringY,342,'#61efdc',.27);
  for(const r of [95,165,211,224,237,348]){
    oval(c,ringX,ringY,r,r,null,line+'63',r===224?2.41:.88);
  }
  for(let j=0;j<120;j++) {
    const a=j*TAU/120;
    const d=j%10===0?211:j%5===0?218:223;
    const pt=r=>[ringX+sin(a)*r,ringY+cos(a)*r];
    curve(c,[...pt(d),...pt(237)],line+'b2',j%5===0?1.5:.71);
    if(j%30===0)stroke(c,'M'+pt(241).join(' ')+' L'+pt(264).join(' '),line,3.12);
  }
  for(let i=0;i<1075;i++){
    const x=rng()*1080,y=rng()*720;
    const r=pow(rng(),4)*1.36+.34;
    oval(c,x,y,r,r,'#faffff8a');
    if(i%57===0)sparkle(c,x,y,r*4.5,'#ffe6a2',.21);
  }
  for(let j=0;j<10;j++) {
    c.beginPath();
    for(let x=0;x<=1080;x+=3){
      const base=464+j*14.8;
      const y=base+sin(x*.014+j*.146+id)*17+sin(x*.025-j*.136)*8;
      c.lineTo(x,y);
    }
    c.lineTo(1090,720);c.lineTo(0,720);c.closePath();
    c.fillStyle='#02192d35';c.fill();
    c.strokeStyle=j%3?'#ffdfa05c':'#76f5de85';c.lineWidth=1.37;c.stroke();
  }
  for(let j=0;j<2;j++){
    let a=0,b=0;
    for(let i=0;i<8;i++){
      const x=j?687+rng()*292:198+rng()*208;
      const y=j?378+rng()*124:91+rng()*163;
      if(i)curve(c,[a,b,x,y],line+'6b',1.07);
      a=x;b=y;
      glow(c,x,y,18,line,.62);
      sparkle(c,x,y,rng()*4+3,'#fff7dd',.088);
    }
  }
  c.restore();
  for(const margin of [20,27,32]){
    c.lineWidth=margin===27?1.9:.78;c.strokeStyle=line;
    c.strokeRect(margin,margin,1080-margin*2,720-margin*2);
  }
  for(const x of [28,1052])for(const y of [28,692]){
    oval(c,x,y,9,9,'#0d3043',line,1.46);
    sparkle(c,x,y,7,line);
  }
}
function artPrint(id) {
  const record=p.records[id],fish=species[id];
  const night=id>=12;
  const rng=seedRandom(48301+id*901);
  const ink=night?'#1b3737':'#ffe5a6';
  const accent=night?'#a43c27':'#9bffee';
  const paper=surface(2160,1440);
  const c=paper.getContext('2d');
  c.scale(2,2);
  if(night)washPaper(c,rng,id);
  else celestialChart(c,rng,id);
  const stamp=fishImpression(id,night,rng);
  c.save();
  c.translate(563,344);c.rotate(-.143+sin(id)*.04);
  c.shadowColor=night?'#47392745':'#01172ade';c.shadowBlur=17;c.shadowOffsetY=7;
  c.drawImage(stamp,-365,-241,730,482);
  c.restore();
  c.textBaseline='middle';c.textAlign='center';c.fillStyle=ink;
  c.font='650 78px Harbor';
  const letters=[...fish.name];
  for(const [i,ch] of letters.entries())c.fillText(ch,109,136+i*83);
  const sealY=149+letters.length*83;
  c.save();
  c.translate(112,sealY);c.rotate(-.084);
  c.fillStyle='#b83c26';c.fillRect(-24,-45,48,90);
  c.lineWidth=2;c.strokeStyle='#fff0bb';c.strokeRect(-21,-42,42,84);
  c.fillStyle='#fff0bb';c.font='650 38px Harbor';
  c.fillText('潮',0,-20);c.fillText('印',0,18);c.restore();
  c.textAlign='right';c.fillStyle=ink;c.font='bold 26px Harbor';
  const length=record.best>0?record.best.toFixed(1)+' cm':levels[fish.tier];
  if(night){c.shadowColor='#fff6e2';c.shadowBlur=6;}
  c.fillText(length,991,night?190:95);
  c.shadowBlur=0;
  c.textAlign='left';
  c.font='650 36px Harbor';
  c.fillText((night?'萤川夜泊':'鲸落群岛')+'　'+(night?'墨色鱼拓':'星海鱼拓'),67,643);
  c.textAlign='right';c.font='bold 21px Harbor';
  c.fillText(ports[zoneOf(id)].name+'　·　'+levels[fish.tier]+'　·　'+String(id+1).padStart(2,'0')+' / 24',1000,644);
  c.fillStyle=accent;
  for(let i=0;i<record.print;i++)sparkle(c,999-i*36,night?233:141,14,accent,.14);
  return paper;
}
function saveImage(image,label) {
  image.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob);
    saveLocalFile('归潮航记-'+label+'-'+Date.now()+'.png',url);
    setTimeout(()=>URL.revokeObjectURL(url),2400);
  });
}

// Hold on a moving fish for one exposure. Accuracy is integrated over time,
// so briefly touching its centre is not enough for a sharp impression.
function printStudio(residents,sizeOf) {
  const host=$('special');
  let target=null,clock=0,exposure=0,integral=0,aim=null,ready=false;
  let albumPage=Number(p.night);
  const span=1.46;
  const hint='点鱼看纪录 · 点水面投喂';
  function normal(){
    target=null;aim=null;ready=false;
    panelBar(`${icon('fish')} ${glassRooms[selectedTank()][0]} · ${residents.length} 种`,'galleryHome');
    host.innerHTML=`<div class="tankTip" id="tenant">${hint}</div>
      <div class="islandSky printTools">
        ${command('folio',0,icon('guide')+' 鱼拓 '+printCount()+'/24','glass small')}
        ${command('frameFish',-1,icon('camera')+' 追拍','confirm small')}
      </div>`;
  }
  function album() {
    const choices=species.slice(albumPage*12,albumPage*12+12).map(f=>{
      const r=p.records[f.id];
      const level=r.print?'★'.repeat(r.print):displayed(f.id)?'追拍':r.n?p.sea.exhibits[f.id]?'其他展缸':'未送展':'未发现';
      const label=r.n?f.name:'？';
      return command(r.print?'inspectPrint':'frameFish',f.id,
        `<img src="${portraitURL(f.id)}" alt=""><small>${label}</small><span>${level}</span>`,
        'entry '+(r.print?'stamped':''),!r.print&&!displayed(f.id));
    }).join('');
    menu.name='folio';menu.history=[];
    panel('鱼拓藏册',tabs(['鲸落群岛','萤川夜泊'],albumPage,'folioSide')+
      `<div class="label">已入册 ${printCount()} / 24<span>选鱼追拍 · 点亮后可保存鱼拓</span></div>`+
      `<div class="grid printGrid">${choices}</div>`,'wide');
  }
  function reveal(id,stars=0,pay=0) {
    if(!p.records[id]?.print)return;
    const record=p.records[id];
    const grade=stars?'本次 '+('★'.repeat(stars))+'　':'';
    const text=grade+'最佳 '+('★'.repeat(record.print));
    const bonus=pay?cash(pay):'';
    const again=stars&&residents.length>1?command('frameFish',-1,'下一条'):displayed(id)?command('frameFish',id,'重新追拍'):'';
    albumPage=Number(id>=12);
    menu.name='impression';menu.history=[];
    panel(species[id].name,`<div id="plate"></div><div class="label"><b class="accent">${text}</b>${bonus}</div>`+
      actions(command('folio',0,'回到藏册'),again,command('savePrint',id,icon('save')+' 保存鱼拓','confirm')),'artwork');
    const preview=artPrint(id);
    preview.setAttribute('aria-label',species[id].name+'的鱼拓');
    $('plate').append(preview);
  }
  let cursor=0;
  function frame(id){
    // Cycle through the whole tank when changing subjects. After a capture
    // start with the next resident whose print still needs more stars.
    const cycle=residents.slice(cursor).concat(residents.slice(0,cursor));
    const next=residents.find(f=>f.id===id) || (target?cycle[0]:
      cycle.sort((a,b)=>p.records[a.id].print-p.records[b.id].print)[0]);
    if(!next)return;
    if(sheet.open)closeSheet();
    target=next;cursor=residents.indexOf(next)+1;
    clock=0;ready=false;aim=null;exposure=0;integral=0;
    clearNotice();
    panelBar(icon('camera')+species[target.id].name+' · 追拍','exitLens');
    $('activityHead').querySelector('button').setAttribute('aria-label','退出追拍');
    host.innerHTML=`<div class="islandSky printTools">
      ${command('folio',0,icon('guide')+' 选鱼','glass small')}
      ${command('frameFish',-1,'换一条','glass small',residents.length===1)}
    </div><div class="tankTip lensTip" id="tenant"></div>`;
    setLabel('tenant','按住金圈里的鱼，跟随它直到拍下');
    audio.play('bell',440);
  }
  const radius=()=>max(sizeOf(target)*.51,min(W,H)*.083,29*pixels);
  function press(at) {
    if(!target||ready)return;
    exposure=0;integral=0;ready=true;
    if(at)aim=at.slice();
    else aim||=[target.x,target.y];
    update(0);
  }
  function release(){
    if(!target||!ready)return;
    ready=false;
    exposure=integral=0;
    setLabel('tenant','按住金圈里的鱼，跟随它直到拍下');
  }
  function update(dt){
    if(!target)return;
    clock+=dt;
    if(horizontal()||vertical()){
      if(!aim)aim=[.5,.5];
      aim[0]=clamp(aim[0]+horizontal()*dt*.46*min(1.3,H/W));
      aim[1]=clamp(aim[1]+vertical()*dt*.46);
    }
    if(!ready)return;
    exposure+=dt;
    const error=Math.hypot((target.x-aim[0])*W,(target.y-aim[1])*H);
    const match=clamp(1-max(0,error/radius()-.15)*.85);
    integral+=match*dt;
    setLabel('tenant',match<.47?'跟紧金圈 · 手指别松开':'对焦中　'+min(100,round(100*exposure/span))+'%');
    if(exposure<span)return;
    const score=integral/exposure;
    release();
    if(score<.41){
      setLabel('tenant','鱼游出了镜头 · 再按住金圈试试');
      audio.play('lost');return;
    }
    const id=target.id;
    const stars=score>.9?3:score>.712?2:1;
    const old=p.records[id].print;
    const pay=max(0,stars-old)*15;
    if(pay){
      p.records[id].print=stars;
      p.coins+=pay;
      save();
    }
    normal();
    audio.play('pearl',523.25);
    reveal(id,stars,pay);
  }
  function paint(c) {
    if(!target)return;
    const x=target.x*W,y=target.y*H;
    const r=radius(),ring=r*(1.2+.037*sin(clock*4));
    c.save();
    c.fillStyle=radial(c,x,y,r*3.7,'#00123200',[.32,'#00123200'],'#00142da3');
    c.fillRect(0,0,W,H);
    c.lineCap='round';
    c.lineWidth=max(2,3*pixels);c.strokeStyle='#ffd365';
    c.shadowColor='#7b4324';c.shadowBlur=6;
    for(let i=0;i<4;i++) {
      const a=i*PI/2;
      c.beginPath();c.arc(x,y,ring,a+.31,a+1.24);c.stroke();
    }
    c.shadowBlur=0;
    if(aim){
      const a=aim[0]*W,b=aim[1]*H;
      const d=.81*r;
      const tint=Math.hypot(a-x,b-y)<.61*r?'#93ffdd':'#fffdea';
      oval(c,a,b,d,d,null,'#f1faf575',1.81*pixels);
      curve(c,[a-7*pixels,b,a+7*pixels,b],tint,pixels*1.96);
      curve(c,[a,b-7*pixels,a,b+7*pixels],tint,pixels*1.96);
      if(ready){
        c.lineWidth=5*pixels;c.strokeStyle=tint;
        c.beginPath();c.arc(a,b,d,-PI/2,TAU*(exposure/span)-PI/2);c.stroke();
      }
    }
    c.restore();
  }
  function button(name,id){
    if(name==='folio')return album();
    if(name==='folioSide'){albumPage=id;return album();}
    if(name==='frameFish')return frame(id);
    if(name==='inspectPrint')return reveal(id);
    if(name==='savePrint')saveImage($('plate').firstElementChild,species[id].name+'鱼拓');
    if(name==='exitLens')normal();
  }
  normal();
  return {button,press,paint,release,update,get subject(){return target;},
    move(at){if(ready)aim=at.slice();}};
}
