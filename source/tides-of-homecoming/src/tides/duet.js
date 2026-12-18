// One shared horizon. The pier, island and both spirits are painted at
// viewport resolution, without a seam between the two skies.
function makeFestival(w,h,stageMode=false,skin=0) {
  if(w<h&&stageMode&&stageMode!=='small'){
    // Set the players on a high footbridge outside the falling-note trapezoid.
    const top=min(w*.96,h*.47),cast=makeFestival(w,top,'small',skin);
    return (c,t,energy,join,spectrum,time,fever)=>{
      c.save();
      c.fillStyle=linear(c,0,0,0,h,'#121d39','#482842','#11203e','#060f2c');
      c.fillRect(0,0,w,h);
      cast(c,t,energy,join,null,time,fever);
      c.fillStyle=linear(c,0,top*.65,0,top,'#15193700','#291e3f');
      c.fillRect(0,top*.65,w,top*.35+1);
      if(spectrum&&!p.motion)spectrum(c,w,h,time,energy);
      c.restore();
    };
  }
  const horizon=round(.47*h);
  const unit=min(h,w);
  const narrow=w<h;
  const dock=round(h*(narrow?.616:.64));
  const sunX=.278*w,moonX=.722*w;
  const r=unit*.052;
  const coast=surface(w,horizon+2);
  const b=coast.getContext('2d');
  const skyWidth=max(w*1.046,horizon*1.87);
  b.drawImage(pictures.sky0,sunX-skyWidth*.557,0,skyWidth,horizon+1);
  b.fillStyle=linear(b,0,0,0,horizon,'#07103644','#090f5300','#ff995d75');
  b.fillRect(0,0,w,horizon);
  distantRange(b,w,h*.57,horizon,0);
  const night=surface(w,horizon+2);
  const n=night.getContext('2d');
  n.drawImage(pictures.valley,moonX-.54*skyWidth,0,skyWidth,horizon+1);
  n.globalCompositeOperation='destination-in';
  n.fillStyle=linear(n,w*.211,0,w*.744,0,'#fff0',[.36,'#ffffff42'],[.68,'#ffffffc4'],'#fff');
  n.fillRect(0,0,w,horizon+2);
  b.drawImage(night,0,0);
  const other=surface(w,horizon+2);
  const a=other.getContext('2d');
  a.drawImage(pictures.sky2,(w-skyWidth)*.52,0,skyWidth,horizon+1);
  a.globalCompositeOperation='destination-in';
  a.fillStyle=linear(a,w*.28,0,w*.73,0,'#fff0','#ffffffda','#fff0');
  a.fillRect(0,0,w,horizon+2);
  b.drawImage(other,0,0);
  const sunY=horizon-r*1.26;
  const moonY=horizon-r*1.54;
  glow(b,sunX,sunY,r*3.5,'#ff9542',.79);
  oval(b,sunX,sunY,r,r,'#fffcd3');
  moonFace(b,moonX,moonY,r,4);
  const rng=seedRandom(65167);
  for(let j=0;j<202;j++) {
    const x=rng()*w,y=rng()*horizon*.73;
    const size=unit*(.00061+rng()**7*.0031);
    b.globalAlpha=.23+rng()*.71;
    sparkle(b,x,y,size,'#fffeda',rng());
  }
  b.globalAlpha=1;
  const shoreWidth=min(w*.258,h*.393);
  const shrine=shoreWidth*.96;
  const edge=surface(w,horizon+3);
  const e=edge.getContext('2d');
  e.save();e.scale(-1,1);
  e.drawImage(pictures.isle0,-shoreWidth,horizon-shoreWidth*.748,shoreWidth,shoreWidth*.757);
  e.restore();
  e.drawImage(pictures.shrine,w-shrine,horizon-shrine*.884,shrine,shrine*.9);
  b.drawImage(edge,0,0);
  const water=surface(w,h-horizon);
  const g=water.getContext('2d');
  g.drawImage(pictures.sea2,0,0,water.width,water.height);
  g.globalAlpha=.41;
  g.fillStyle=linear(g,0,0,w,0,'#ff8454','#743879','#0673a2');
  g.fillRect(0,0,w,water.height);
  g.globalAlpha=1;
  const below=surface(w,horizon);
  const mirror=below.getContext('2d');
  mirror.drawImage(coast,0,0);
  mirror.globalCompositeOperation='destination-in';
  mirror.fillStyle=linear(mirror,0,horizon,0,0,'#ffffffdc',[.43,'#ffffff1d'],'#fff0');
  mirror.fillRect(0,0,w,horizon);
  const decks=surface(w,h-dock+round(.071*unit));
  const d=decks.getContext('2d');
  d.translate(w/2,.071*unit);
  d.scale(unit/900,unit/900);
  const half=w*450/unit;
  d.fillStyle=linear(d,0,0,0,401,'#e19b62','#773947','#301f39','#11142b');
  const floorDepth=(h-dock)*900/unit+5;
  d.fillRect(-half,-3,2*half,floorDepth);
  const count=Math.ceil(half/59);
  for(let i=-count;i<=count;i++){
    const x=i*59;
    curve(d,[x,-3,x*(1+floorDepth*.00132),floorDepth],'#341c31',4.4);
    curve(d,[x+4,-1,x*(1+floorDepth*.00132)+5,floorDepth],'#ffcd8364',2.3);
    for(let j=0;j<7;j++) {
      const q=x+9+rng()*38,y=rng()*340;
      curve(d,[q*(1+y*.0013),y,q*(1+(y+24)*.0013)+rng()*4,y+14,q*(1+(y+46)*.0013),y+46],'#390e333d',1+rng()*3);
    }
  }
  curve(d,[-half,-1,half,-1],'#ffc080',5);
  for(let j=-5;j<=5;j++){
    const x=j*219;
    if(abs(x)<3||abs(x)>half-8)continue;
    oval(d,x,-4,23,9,'#2f1b36');
    stroke(d,`M${x-21} -39 v35 q21 14 42 0 v-35Z`,'#492238',2,linear(d,x-21,0,x+21,0,'#794356','#b96340','#59314b'));
    oval(d,x,-39,21,8,'#e59f59','#552939',2);
    oval(d,x,-39,12,4,null,'#b25641',1.4);
    for(let k=0;k<3;k++)curve(d,[x-21,-28+6*k,x,-14+6*k,x+21,-28+6*k],'#ffc267',3);
  }
  const custom=skin===1?makePostStage(w,h):skin===2?makeFireStage(w,h):null;
  const whale=!custom&&!stageMode&&makeSpirit(w*.5,h*.6,false);
  const dragon=!custom&&!stageMode&&makeSpirit(w*.5,h*.6,true);
  const stars=arrayOf(87,()=>[rng(),rng(),rng()]);
  const scale=stageMode==='small'?w*.00044:stageMode?min(h*.00081,w*.00067):min(h*.000739,w*.00138);
  const spacing=stageMode==='answer'?w*.185:stageMode==='small'?w*.411:stageMode?w*.355:min(w*.215,h*.278);
  return (c,t,energy=[0,0],join=0,spectrum,time,fever=0)=>{
    c.save();
    if(custom)custom(c,t,energy,fever);
    else{
    c.drawImage(coast,0,0);
    refract(c,water,0,horizon,w,h-horizon,t,.96,false,61);
    refract(c,below,0,horizon-1,w,horizon*.84,t,1.6,true,52);
    if(!stageMode){
    const swing=sin(.36*t);
    const animalW=min(w*(.434+.01*join),h*.744);
    const animalY=h*(narrow?.278:.222)-h*.01*join;
    const animalX=w*(.252+.006*join+.011*swing);
    whale(c,animalX,animalY+.025*h*sin(t*.58),animalW,t);
    c.save();c.translate(w,0);c.scale(-1,1);
    dragon(c,animalX,animalY-.024*h*sin(t*.57),animalW,t+.25);
    c.restore();
    }
    }
    c.globalCompositeOperation='lighter';
    for(const [u,v,q] of stars) {
      const a=mod(v+t*.053,1);
      const x=w*(.5+(u-.5)*(.5+.32*a)+.024*sin(a*8+u*12));
      const y=h*(.7-.68*a);
      const side=u<.5?0:1;
      c.globalAlpha=clamp(sin(PI*a)*(.49+.22*cos(v*55+2*t)+energy[side]+join*.34));
      sparkle(c,x,y,(.0025+q**4*.009)*unit,side?'#a3fcff':'#ffe583',a*3);
    }
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    lanternRush(c,w,h,t,fever);
    if(spectrum&&!p.motion)spectrum(c,w,h,time,energy);
    if(stageMode==='poster'){c.restore();return;}
    c.drawImage(decks,0,dock-.071*unit,w,h-dock+.071*unit);
    const right=w*.5+spacing;
    const left=w*.5-spacing;
    const pose=i=>({stage:energy[i]>.58||join>.66?'win':'idle',power:energy[i]});
    const feet=dock+23*scale;
    glow(c,left,feet-scale*147,scale*236,'#ffab4f',.28+energy[0]*.57);
    glow(c,right,feet-scale*147,scale*236,'#54f4fd',.24+energy[1]*.62);
    drawGinger(c,left,feet-9*energy[0]*scale,scale,t,pose(0));
    c.save();c.translate(right,feet-9*energy[1]*scale);c.scale(-1,1);
    drawReedCat(c,0,0,scale*.691,t,pose(1));c.restore();
    c.restore();
    return {spacing,feet,scale};
  };
}
function festivalCard() {
  const canvas=surface(632,386);
  const c=canvas.getContext('2d');
  makeFestival(632,386)(c,2.1);
  return canvas.toDataURL('image/webp',.94);
}

let trackChoice=0,together=false;
const albumReady=()=>caught()===24&&builtCount()===10||bits(p.sea.replyDone)>=2&&!!p.sea.tuned&&crewLinks()>=8;
const concertModes=['听潮','踏浪','风暴'];
const concertIndex=()=>trackChoice*6+Number(together)*3+songDensity;
function duetIntro(){
  expedition?.hush?.();
  const local=trackChoice===setlist.length;
  const ready=!local||!!localSong&&!musicReader;
  const song=setlist[trackChoice],s=p.sea;
  const permitted=local||ownsFolio(trackChoice);
  const album=albumReady()?command('reunite',0,icon('letter')+' 最后一封信','ghost small'):'';
  const songTabs=tabs([...setlist.map((v,i)=>v.title),'本地音乐'],trackChoice,'trackSong');
  const modes=tabs(['单人演奏','双人同屏'],Number(together),'players');
  const setting=local?musicPanel():tabs(concertModes,songDensity,'density');
  const duration=local?localSong?.buffer.duration:song.duration;
  const notes=ready?concertNotes():[];
  const holds=notes.filter(note=>note.len>.05).length;
  const doubles=notes.filter((n,i)=>i&&n.at===notes[i-1].at).length;
  const title=local?'本地音乐':song.title;
  const bpm=local?round(60/(localSong?.beat||1)):song.tempo;
  const top=local?0:s.stats[concertIndex()];
  const stats=top?'　最佳 '+scoreName(top,s.honors[concertIndex()])+' '+(top/100).toFixed(1)+'%':'';
  const headline=!local?`<div class="trackArt"><canvas id="stagePeek" width="864" height="430"></canvas>
    <div><h3>${title}</h3>${bpm} BPM　·　${floor(duration/60)}:${String(floor(duration%60)).padStart(2,'0')}${stats}</div></div>`:'';
  const content=ready?`<div class="beatFacts"><b>${notes.length} 音符</b>　${holds} 长按　${doubles} 双押</div>
    <p class="text">${together?'左席 D F，右席 J K。':'D F J K 或点四轨。'}抵线按键，长条按至尾端，金线双押。70% 过关，${feverNeed(notes.length)} 连击潮涌。</p>`:'';
  const preview=!local&&p.sound?command('listen',trackChoice,icon('sound')+' 试听','ghost'):'';
  const photo=!local&&runes(s.stagePhotos,trackChoice)?command('photoDuet',trackChoice,icon('camera')+' 合影','ghost'):'';
  const cost=folioPrices[trackChoice];
  const unlock=permitted?'':command('buyFolio',trackChoice,(buyHere()?'购谱':'靠港购谱')+' · '+cash(cost),'confirm',!buyHere()||p.coins<cost);
  const start=ready&&permitted?command('start',7,icon('duet')+' 开始演奏','confirm',!notes.length):unlock;
  const bonus=local?'':permitted?'':trackChoice===3?'另可打捞两封湿信笺领谱。':'另可赢得两港祭旗领谱。';
  const extra=!local?chantBenefits[trackChoice]+' · '+(songRegion(trackChoice)?'当前海域可获回响':'在'+tunePlaces[trackChoice]+'过关获得回响'):'';
  const paired=local?'':hasReplySong(trackChoice)?'　纸燕返场已收入合影。':s.replyDone?'　到对应海域过关，可邀双猫返场。':'　送完一封回信，再到对应海域演奏，可邀双猫返场。';
  const info=(!p.sound?'静音中，请在设置开启声音。 ':'')+bonus+(runes(s.halls,hallChoice)?'':'舞台预览中，演奏仍使用'+hallNames[s.backdrop]+'。');
  panel('归潮合奏',`<div class="concertPicker">${songTabs}${headline}${extra?'<div class="stageEffect">'+extra+paired+'</div>':''}
    <div class="musicControls${local?' local':''}">${modes}${setting}</div>${content}${stageOptions(ready)}
    ${actions(album,photo,preview,start)}${info?'<small>'+info+'　'+cash(p.coins)+'</small>':''}</div>`,'symphony');
  if(local)previewWave();else paintStageSample();
}

function reunionLetter() {
  if(!albumReady())return;
  panel('最后一封信',`<article class="postcard">
    <div class="scenic"><img class="horizon" src="${cardImage('duet')}" alt=""></div>
    <div class="postBody">
      <div class="postMeta"><span>归潮岛</span><span>没有寄出的信</span></div>
      <h3>今天不用寄信了</h3>
      <p>桌上有两碗饭，窗外有两片天。我把最后一张信纸折成小船，放进碗里。你伸筷子捞走它，摊开来看，只有四个字。</p>
      <footer>明天见呀</footer>
    </div></article>`+actions(command('meet',0,icon('sun')+' 去码头赴约','confirm')),'narrow');
}
function dinner(c,t,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  const ink='#381d39';
  const red='#ac4128';
  oval(c,0,20,134,24,'#1a102f9b');
  for(const side of [-1,1]){
    curve(c,[side*85,-14,side*85,16],ink,19);
    curve(c,[side*85,-14,side*85,16],red,11);
  }
  oval(c,0,-23,131,34,'#b84222',ink,4);
  oval(c,0,-34,131,34,linear(c,0,-50,0,0,'#ffc06e','#df5e27'),'#ffdf92',3);
  for(const side of [-1,1]){
    c.save();c.translate(side*80,-37);c.scale(side,1);
    glow(c,0,-23,64,'#ffb536',.28);
    for(let j=0;j<3;j++){
      const q=mod(t*.57+j/3,1);
      const a=sin(t*3+j);
      c.globalAlpha=sin(q*PI)*.87;
      curve(c,[j*9-9,-32-q*38,-16*a,-45-q*40,18*a,-63-q*37,4,-78-q*44],'#ffefd6',2.3);
    }
    c.globalAlpha=1;
    oval(c,0,-18,31,12,'#fff6cc',ink,2.8);
    for(let j=0;j<15;j++)oval(c,20*sin(j*2.1),-29+4*sin(j*5),6,6,'#fffbe7');
    stroke(c,'M-32 -20 Q0 -11 32 -20 Q28 3 0 2 Q-28 3 -32 -20Z',ink,3,'#237d99');
    curve(c,[-25,-14,0,-7,25,-14],'#93f1de',2);
    for(let j=0;j<2;j++)curve(c,[4+j*7,-34,-34+j*6,-72],'#803822',4.5);
    c.restore();
  }
  const fire=sin(t*3);
  glow(c,0,-76,138,'#ff982a',.82+.09*fire);
  oval(c,0,-69,37,38,radial(c,2,-78,53,'#fffdb3','#ffb13a','#ff6525'),'#812633',3);
  for(let i=-1;i<=1;i++)curve(c,[i*8,-104,i*41,-68,i*8,-33],'#dd6121',2.1);
  oval(c,0,-103,16,6,'#9b431c','#ffcb6d',3);
  stroke(c,'M0 -103 Q-7 -131 25 -116 Q24 -98 0 -103Z','#496335',2,'#70cb82');
  sparkle(c,4,-75,18+fire*3,'#fffea4');
  c.restore();
}
function startReunion(){
  if(!albumReady())return;
  if(game.mode==='passage')returnToSea=true;
  expedition?.stop?.();expedition=null;
  closeSheet();resetFishing();clearNotice();
  game.mode='reunion';
  panelBar(icon('letter')+' 归潮岛 · 明天见呀','home');
  $('special').innerHTML=`<div class="townActions">${command('memory',0,icon('camera')+' 保存合影','glass small')}${command('intro',7,icon('duet')+' 归潮合奏','confirm')}</div>`;
  let sky,clock=0;
  function paint(c) {
    const t=p.motion?1:smooth(clamp(clock/2.4));
    const {spacing,feet,scale}=sky(c,anim,[.12,.1],t);
    dinner(c,anim,W/2,feet+scale*17,min(scale*1.17,spacing/190));
    if(!p.motion) {
      skyBloom(c,anim);
      lanternFest(c,anim);
    }
    const u=min(W,H);
    c.save();c.textAlign='center';c.textBaseline='middle';
    c.globalAlpha=t;
    c.shadowColor='#080f23';c.shadowBlur=u*.012;
    c.fillStyle='#ffeca8';
    c.font=`650 ${min(u*.091,H*.079)}px Harbor`;
    c.fillText('明天见呀',W*.5,H*(H<460*pixels?.783:.817));
    c.restore();
  }
  expedition={
    tick(dt){clock+=dt;},paint,
    resize(){sky=makeFestival(W,H);},
    button(name){
      if(name==='memory'){
        clock=max(clock,2.4);
        paint(ctx);takePhoto('明天见呀');notice('合影已拍好');
      }
    }
  };
  updateHud();resizeActivity();paint(ctx);audio.night('ritual');
}
