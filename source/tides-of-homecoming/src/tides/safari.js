function compressExposure(image) {
  // The original framebuffer remains available for a full-size PNG on the
  // review screen. Keep smaller WebP proofs alongside the other save data.
  let k=min(1,1152/max(image.width,image.height));
  const photo=surface(1,1);
  const c=photo.getContext('2d');
  for(;;){
    photo.width=max(1,round(image.width*k));
    photo.height=max(1,round(image.height*k));
    c.imageSmoothingQuality='high';
    c.drawImage(image,0,0,photo.width,photo.height);
    const src=photo.toDataURL('image/webp',.91);
    if(src.length<=247000||min(photo.width,photo.height)===1)return src;
    k*=.79;
  }
}
function safariPoster(frames) {
  const poster=surface(2160,1440);
  const c=poster.getContext('2d',{willReadFrequently:true});
  c.scale(2,2);
  c.textAlign='center';c.textBaseline='middle';
  celestialChart(c,seedRandom(47),7);
  c.imageSmoothingQuality='high';
  c.font='650 52px Harbor';c.fillStyle='#ffe9ae';
  c.fillText('鲸 海 留 影',540,81);
  for(const x of [375,705]){
    const d=x<540?-1:1;
    curve(c,[x+22*d,82,x+160*d,82],'#ffdc938c',1);
    sparkle(c,x,82,9,'#ffe291');
  }
  const upright=frames.filter(img=>img.height>img.width).length>=2;
  // Use tall, side-by-side prints for vertical photographs. For wide shots
  // the two small frames sit beside a larger, full-height cover image.
  const boxes=upright?[[56,139,310,480],[385,139,310,480],[714,139,310,480]]:
    [[56,137,566,483],[642,137,382,232],[642,388,382,232]];
  frames.forEach((img,i)=>{
    const [x,y,w,h]=boxes[i],wild=sightings[i];
    const {name,port}=wild;
    const large=h>300;
    c.save();
    c.fillStyle='#071b31';c.fillRect(x-3,y-3,w+6,h+6);
    c.beginPath();c.rect(x,y,w,h);c.clip();
    const scale=max(w/img.width,h/img.height);
    const iw=img.width*scale,ih=img.height*scale;
    c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
    c.fillStyle=linear(c,x,y+h*.64,x,y+h,'#00071800','#00081ba6','#010c21ef');
    c.fillRect(x,y+h*.64,w,h*.36);
    c.fillStyle='#fff0c5';c.font=(large?'38':'29')+'px Harbor';
    c.textAlign='left';c.fillText(name,x+14,y+h-(large?55:38));
    c.fillStyle='#e1ebf4';c.font=(large?'16':'13')+'px Harbor';
    c.fillText(mailPorts[port].name,x+16,y+h-(large?23:14));
    c.textAlign='right';c.fillStyle='#ffe185';c.font=(large?'33':'25')+'px Harbor';
    c.fillText(p.portfolio[i].score+' 分',x+w-14,y+h-(large?41:27));
    c.restore();
    c.strokeStyle='#f9d083';c.lineWidth=1.8;
    c.strokeRect(x-2,y-2,w+4,h+4);
    c.strokeStyle='#fff6c0a9';c.lineWidth=.8;
    c.strokeRect(x+4,y+4,w-8,h-8);
  });
  c.font='650 25px Harbor';c.fillStyle='#fae0a3';c.textAlign='left';
  c.fillText('落日钓场  ·  双境',58,658);
  c.textAlign='right';
  c.fillText('鲸海邮路',1021,658);
  sparkle(c,540,658,11,'#ffe291');
  return poster;
}
async function safariBook() {
  const choice=menu.page;
  const title=['影集',...sightings.map(s=>s.name)];
  panel('鲸海留影',tabs(title,choice,'section')+
    '<div id="wildAlbum" role="status">冲印中…</div>'+
    actions(command('downloadBook',0,icon('save')+' 保存'+title[choice],'confirm',true)),'safariBook');
  const container=$('wildAlbum');
  const frames=p.portfolio.map(({src})=>{
    const img=new Image();
    img.src=src;
    return img;
  });
  try{
    await Promise.all(frames.map(img=>img.decode()));
    if(!container.isConnected)return;
    const photo=frames[choice-1];
    const result=choice?surface(photo.width,photo.height):safariPoster(frames);
    if(choice)result.getContext('2d').drawImage(photo,0,0);
    result.setAttribute('aria-label',title[choice]);
    container.replaceChildren(result);
    paper.querySelector('[data-act=downloadBook]').disabled=false;
  }catch{
    if(container.isConnected)container.textContent='影集损坏，可在海兽摄影中重新拍摄。';
  }
}

// The three observation posts share the shipping lanes. Each creature
// follows a path in spherical coordinates relative to the anchored boat.
const safariHelp='按住海面或用方向键掌舵，驶入金环停船。拖动画面或按方向键取景，滚轮或 + / − 调远近。姿态条变金时点快门，空格或 F 也能拍。';
const sightings=[
  {port:0,name:'日帆鳐',picture:'sunray',color:'#ffd05b',yaw:.064,elevation:.237,zoom:1.4,dusk:0,
    note:'它向着灯塔展开双翼，古老的太阳纹就亮了起来。'},
  {port:4,name:'沉月蛟',picture:'dragon',color:'#5ff4f4',yaw:.48,elevation:.294,zoom:1.8,dusk:1,
    note:'水下的灯火一盏盏浮起，沿着它的鳞片向月亮游去。'},
  {port:2,name:'星海鲸',picture:'whale',color:'#a2ceff',yaw:-1.23,elevation:.246,zoom:1.6,dusk:.46,
    note:'它身上那条由金星连成的航线，正好是你来时的路。'}
];
function makeWildCamera(view,renderer,depart){
  const special=$('special');
  special.insertAdjacentHTML('beforeend',`<div id="viewfinder" hidden>
    <div id="lensMeter" class="glass"><b id="lensName"></b>
      <span>姿态</span><i><i id="poseBar"></i></i><b id="lensScore"></b>
    </div>
    <div id="lensControls">
      <div class="glass zoomDial">
        ${command('lensZoom',-1,'−','')}<b id="lensZoom"></b>${command('lensZoom',1,'+','')}
      </div>
      ${command('lensFind',0,icon('target')+'寻踪','glass small')}
      ${command('shutter',0,icon('camera')+'快门','confirm')}
    </div>
    <div id="focusNote" class="flyHint"></div>
  </div>`);
  const hud=$('viewfinder');
  const pose=$('poseBar');
  const dec=hud.querySelector('[data-id="-1"]'),inc=hud.querySelector('[data-id="1"]');
  dec.setAttribute('aria-label','缩小');inc.setAttribute('aria-label','放大');
  const marks=[],frames=[];
  let subject,paintAnimal,alternate,drag=null,frameTime=0,phase=0,take=null;
  function resizeGlide(){
    paintAnimal=makeSpirit(W*.87,H*.81,subject.picture==='dragon',pictures[subject.picture]);
  }
  function open(){
    subject=sightings[marks.length];
    resizeGlide();
    frameTime=0;
    phase=rand(0,TAU);
    const side=marks.length===1?-1:1;
    view.lens={yaw:subject.yaw-.274*side,tilt:-.055,zoom:1};
    view.dusk=subject.dusk;
    hud.hidden=false;
    setLabel('lensName',subject.name);
    setLabel('bayTime',mailPorts[subject.port].name);
    zoom(0);
    clearNotice();resetKeys();audio.play('sonar');
  }
  function zoom(step){
    const lens=view.lens;
    lens.zoom=clamp(round(lens.zoom*5)+step,4,12)/5;
    setLabel('lensZoom',lens.zoom.toFixed(1)+'×');
    dec.disabled=lens.zoom<=.8;
    inc.disabled=lens.zoom>=2.4;
    if(step)audio.play('tap');
  }
  function pan(x,y) {
    const lens=view.lens;
    lens.yaw=mod(lens.yaw+x+PI,TAU)-PI;
    lens.tilt=clamp(lens.tilt+y,-.94,.38);
  }
  function move(point) {
    if(!drag)return;
    const [fx,fy]=bayCamera(view,W,H).lens;
    pan(2*(drag[0]-point[0])/fx,2*(drag[1]-point[1])/fy);
    drag=point;
  }
  function tick(dt){
    frameTime+=dt*(p.motion?.39:p.relax?.68:1);
    const turn=dt*.89/view.lens.zoom;
    pan(horizontal()*turn,vertical()*turn);
  }
  function target(){
    const t=frameTime;
    const yaw=subject.yaw+sin(.54*t+phase)*.188+sin(.37*t)*.063;
    const altitude=subject.elevation+.069*sin(.89*t+phase*.63)+.044*sin(t*1.13);
    const extension=.5+.5*cos(t*2.05+phase);
    return {yaw,altitude,extension};
  }
  function find(){
    const animal=target();
    view.lens.yaw=animal.yaw;
    view.lens.tilt=-animal.altitude;
    drag=null;
    audio.play('bell',552);
  }
  function compose(){
    const camera=bayCamera(view,W,H);
    const {yaw,altitude,extension}=target();
    const range=14*cos(altitude);
    const [x,y,depth]=camera.screen(view.x+sin(yaw)*range,3.38+sin(altitude)*14,view.z+cos(yaw)*range);
    const sizeHint=min(.68*W,1.01*H);
    const size=sizeHint*view.lens.zoom/subject.zoom*(.955+.045*extension)*14/max(depth,4);
    const gap=Math.hypot((x-W*.5)/W,(y-H*.5)/H);
    const bodyHeight=size*pictures[subject.picture].height/pictures[subject.picture].width;
    const complete=depth>2&&gap<=.265&&min(x,W-x)>=size*.478&&min(y,H-y)>=bodyHeight*.47;
    const focus=round(50*clamp(1-(gap-.027)*3.19));
    const scale=round(30*clamp(1-(abs(size/sizeHint-1)-.041)*1.98));
    const timing=round(20*extension);
    return {x,y,depth,size,extension,complete,focus,scale,timing,
      score:complete?focus+scale+timing:0,
      dx:mod(yaw-view.lens.yaw+PI,TAU)-PI,dy:-altitude-view.lens.tilt};
  }
  // The fallback is also pannable and zoomable when WebGL is unavailable.
  function backdrop(c) {
    if(renderer.active()){renderer.paint(c,view);return;}
    if(!alternate)alternate=makeSea(1700,980,[0,2,1][marks.length]);
    const {yaw,tilt,zoom}=view.lens;
    const angle=mod(yaw-subject.yaw+PI,TAU)-PI;
    const k=max(W/1700,H/980)*(1.1+.66*(zoom-.8));
    c.save();
    c.translate((W-1700*k)*clamp(.5+angle*.57),(H-980*k)*clamp(.54+tilt*.68));
    c.scale(k,k);alternate(c,view.time,false);c.restore();
  }
  function apparition(c,{x,y,size,depth,extension}){
    if(depth<=2||x<-size||x>W+size||y<-size||y>H+size)return;
    const t=frameTime;
    c.save();
    const rng=seedRandom(1943+marks.length);
    const flame=subject.color;
    glow(c,x,y,size*.69,flame,.19,.51);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<93;i++) {
      const life=mod(rng()+t*.217,1);
      const u=x-size*(.302+life*.79);
      const v=y+size*((rng()-.48)*(.048+.32*life)+.041*sin(life*9-t*2.06));
      c.globalAlpha=(1-life)*(.79+.21*sin(t*2+i));
      const r=size*(.0017+rng()**3*.012);
      glow(c,u,v,2.64*r,flame,.59);
      sparkle(c,u,v,r,'#fff9ca',.43*i);
    }
    c.restore();
    c.save();c.translate(x,y);
    c.rotate(.064*sin(.77*t+phase)-.036);
    c.scale(1,.855+extension*.145);
    paintAnimal(c,0,0,size,t+phase);
    c.restore();
    if(extension>.69){
      const strength=(extension-.69)/.31;
      const u=x+size*.273,v=y-size*.058;
      glow(c,u,v,size*.16,flame,.6*strength);
      sparkle(c,u,v,size*.036*strength,'#ffffca',t*.7);
    }
  }
  function guide(c,frame){
    const {x,y,size,complete,score,extension,dx,dy,depth}=frame;
    const s=min(W,H);
    const tint=complete?'#8effdc':'#fff9d9';
    const hidden=depth<=2||x<0||x>W||y<0||y>H;
    const width=min(W*.68,H*1.01);
    const tall=width*pictures[subject.picture].height/pictures[subject.picture].width;
    const px=W*.5,py=H*.5;
    c.save();
    c.fillStyle=radial(c,px,py,Math.hypot(px,py),'#080e1b00',[.56,'#08172800'],'#010e279c');
    c.fillRect(0,0,W,H);
    c.shadowColor='#05172b';c.shadowBlur=pixels*3;
    c.lineCap='round';
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=px+a*width*.5,v=py+b*tall*.54;
      curve(c,[u,v,u-a*.048*s,v],tint,2.3*pixels);
      curve(c,[u,v,u,v-b*.043*s],tint,2.3*pixels);
      curve(c,[px+a*.011*s,py,px+a*.025*s,py],tint,1.7*pixels);
      curve(c,[px,py+b*.011*s,px,py+b*.025*s],tint,1.7*pixels);
    }
    if(hidden){
      c.translate(px,py);c.rotate(Math.atan2(dy,dx));
      c.translate(.16*s,0);c.scale(.047*s,.047*s);
      stroke(c,'M-.4 -.57 L.72 0 L-.4 .57 L-.16 0Z','#715331',.07,'#ffd667');
    }
    c.restore();
    const golden=extension>=.84;
    pose.style.transform='scaleX('+extension+')';
    pose.classList.toggle('golden',golden);
    setLabel('lensScore',score?score+' 分':'待对焦');
    const hint=hidden?'沿箭头转动镜头，或点寻踪':
      size>width*1.16?'缩小镜头 · 让它完整入画':
      !complete||frame.focus<41?'拖动画面或按方向键 · 移到框中央':
      frame.scale<24?'放大镜头 · 让它贴近取景框':
      golden?'姿态舒展 · 现在拍！':'保持居中 · 等姿态条变金';
    setLabel('focusNote',hint);
  }
  function paint(c,frame=compose(),showGuide=true){
    backdrop(c);
    apparition(c,frame);
    if(showGuide)guide(c,frame);
  }
  function shutter(){
    if(game.paused)return;
    const frame=compose();
    if(!frame.complete){
      notice(frame.size>min(W*.83,H*1.19)&&frame.depth>2?'先缩小镜头，再将它移到中央':'让海兽完整进入取景框',1.1);
      audio.play('tap');return;
    }
    audio.play('shutter');
    const image=surface(W,H);
    paint(image.getContext('2d'),frame,false);
    take={score:frame.score,image};
    const detail=`构图 ${frame.focus}/50　远近 ${frame.scale}/30　姿态 ${frame.timing}/20`;
    const buttons=actions(command('close',0,'重拍'),command('saveWild',0,icon('save')+'保存'),
      command('keepWild',0,marks.length===2?'完成影集':'收录并出航','confirm'));
    menu.name='wildprint';menu.history=[];
    panel(subject.name+' · '+frame.score+' 分',
      `<div id="wildPhoto"></div><div class="wildCaption"><b>${detail}</b><span>${subject.note}</span></div>${buttons}`,'exposure');
    $('wildPhoto').append(image);
  }
  function keep(){
    if(!take||menu.name!=='wildprint')return;
    marks.push(take.score);
    frames.push(take);
    take=null;alternate=null;paintAnimal=null;
    view.lens=null;
    hud.hidden=true;
    closeSheet();audio.play('pearl',556);
    depart(marks);
  }
  function collection(previous){
    return frames.map(({score,image},i)=>{
      if(previous?.[i].score>score)return previous[i];
      return {score,src:compressExposure(image)};
    });
  }
  function button(name,id){
    if(name==='saveWild'&&take&&menu.name==='wildprint')saveImage(take.image,subject.name);
    if(name==='keepWild')keep();
    if(name==='lensZoom')zoom(id);
    if(name==='lensFind')find();
    if(name==='shutter')shutter();
  }
  function key(code){
    if(code==='KeyF')shutter();
    if(code==='KeyR')find();
    if(code==='Equal'||code==='NumpadAdd')zoom(1);
    if(code==='Minus'||code==='NumpadSubtract')zoom(-1);
  }
  return {open,tick,move,paint,shutter,key,button,collection,press(point){drag=point;},release(){drag=null;}};
}
