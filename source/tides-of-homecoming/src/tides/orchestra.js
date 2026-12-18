// Pre-rendered original scores. A single audio clock drives notes and the backing band.
const scoreFiles=/* MUSIC */;
const songBuffers=new Map();
function concertBuffer(index){
  if(!audio.context)return Promise.resolve(null);
  if(!songBuffers.has(index)){
    const raw=atob(scoreFiles[index]);
    const data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    const request=audio.context.decodeAudioData(data.buffer).catch(()=>{
      songBuffers.delete(index);
      return null;
    });
    if(songBuffers.size>=3)songBuffers.delete(songBuffers.keys().next().value);
    songBuffers.set(index,request);
  }
  return songBuffers.get(index);
}
let demoVoice=null;
function cancelDemo(){
  if(!demoVoice)return;
  demoVoice.cancelled=true;
  demoVoice.stop?.();demoVoice=null;
  const button=paper.querySelector('[data-act="listen"]');
  if(button)button.innerHTML=icon('sound')+' 试听';
}
async function previewScore(index){
  if(demoVoice){cancelDemo();return;}
  audio.unlock();
  const ticket=demoVoice={};
  const btn=paper.querySelector('[data-act="listen"]');
  if(btn)btn.innerHTML=icon('pause')+' 停止';
  const buffer=await concertBuffer(index);
  if(ticket.cancelled)return;
  if(!buffer){cancelDemo();return;}
  ticket.stop=audio.accompany(buffer,.03)?.stop;
  setTimeout(()=>{if(demoVoice===ticket)cancelDemo();},buffer.duration*1000+200);
}
function passageBand(){
  let voice=null,next=-1,request=0;
  function retire(){
    if(voice){
      const {source,amp}=voice;
      const now=audio.context.currentTime;
      amp.gain.cancelScheduledValues(now);
      amp.gain.setTargetAtTime(0,now,.28);
      source.stop(now+1.48);voice=null;
    }
  }
  function update(index){
    if(!p.sound||!audio.context||!p.music){
      if(next!==-1)stop();
      return;
    }
    if(index===next)return;
    next=index;
    const current=++request;
    concertBuffer(index).then(buffer=>{
      if(!buffer||current!==request)return;
      const ac=audio.context;
      const source=ac.createBufferSource(),amp=ac.createGain();
      source.buffer=buffer;source.loop=true;
      amp.gain.value=.0001;
      amp.gain.setTargetAtTime(.37,ac.currentTime,.97);
      source.connect(amp).connect(audio.music);
      source.onended=()=>{source.disconnect();amp.disconnect();};
      source.start();
      retire();voice={source,amp};
    });
  }
  function stop(){next=-1;request++;retire();}
  return {stop,update};
}
function scoreChords(song,density,duo){
  const beat=60/song.tempo;
  const byTick=new Map();
  for(const [tick,midi,length,weight] of song.events){
    const note=byTick.get(tick)||{tick,weight:0,midi:0,length:0,layers:0};
    if(note.weight<weight){
      note.midi=midi;note.length=length;note.weight=weight;
    }
    note.layers++;
    byTick.set(tick,note);
  }
  const notes=[],lockUntil=[-1,-1,-1,-1];
  let prev=-1,lastTime=-3,lastPair=-3,lastHold=-3;
  const gap=[.325,.168,.094][density],rest=[.236,.15,.113][density];
  const times=[...byTick.values()].sort((a,b)=>a.tick-b.tick);
  for(const ev of times){
    const {tick,midi,length,weight,layers}=ev;
    const lead=weight===3,down=tick%(song.meter*12)===0;
    if(density===0&&!lead&&!down)continue;
    if(density===1&&!lead&&tick%6!==0)continue;
    const at=.13+tick*beat/12;
    if(at-lastTime<gap-.001)continue;
    const free=[0,1,2,3].filter(i=>at-lockUntil[i]>rest);
    if(!free.length)continue;
    // Melodic contours ascend across the keys; rhythmic answers change hands.
    let want=lead?clamp(round((midi-66)/5),0,3):(prev<2?2:0)+Number(tick%12>0);
    if(prev===want&&at-lastTime<.39)want=(want+2)%4;
    const lane=free.sort((a,b)=>abs(want-a)-abs(want-b)||lockUntil[a]-lockUntil[b])[0];
    const longOK=length>=[20,16,12][density]&&lead&&at>lastHold+[2.7,1.31,.76][density];
    const len=longOK?max(.29,beat*length/12-.077):0;
    const pair=(density>0||duo)&&layers>1&&(down||layers>=3||duo&&weight===3)
      &&at-lastPair>beat*(duo?1.1:density===1?2:1.15)&&at>.3;
    const other=free.filter(i=>floor(i/2)!==floor(lane/2)).sort((a,b)=>lockUntil[a]-lockUntil[b])[0];
    const dual=pair&&other!==undefined&&!(lockUntil.some(v=>v>at)&&!duo);
    notes.push({at,lane,len,dual,accent:down});
    lockUntil[lane]=at+len;
    if(len)lastHold=at;
    if(dual){
      notes.push({at,lane:other,len:0,dual:true,accent:down});
      lockUntil[other]=at;lastPair=at;
    }
    lastTime=at;prev=lane;
  }
  return notes;
}
function concertNotes(){
  if(trackChoice<setlist.length)return scoreChords(setlist[trackChoice],songDensity,together);
  return mapToKeys(localSong,together,songDensity).notes;
}
function feverNeed(count){return max(5,min([22,32,48][songDensity],Math.ceil(count*.42)));}
const keyLanes=['KeyD','KeyF','KeyJ','KeyK'];
function keyboardWidth(){return min(W*.926,H*.787);}
function drawConcertTrack(c,s){
  const {clock,notes,beat,lead,first,combo,hit,held,fast,judge}=s;
  const width=keyboardWidth(),top=(W<H?.137:.094)*H,base=.809*H,span=base-top;
  const cell=width/4,mid=W*.5;
  const perspective=t=>clamp(.53+.47*t,.28,1.15);
  const point=(i,t)=>[mid+cell*(i-2)*perspective(t),top+span*t];
  const phase=mod(clock,beat)/beat;
  const ember=s.fever;
  const label=clamp(cell*.162,14*pixels,25*pixels);
  const colors=['#ff9445','#ffdd77','#7ffad0','#57cafa'];
  const inside=(q,t)=>smooth(clamp((t-q)/.21));
  c.save();
  c.fillStyle=linear(c,0,0,0,H,'#03102780','#0317320f','#0e102f38','#030d24cc');
  c.fillRect(0,0,W,H);
  function polygon(points,paint,outline,line=1){
    c.beginPath();
    for(const p of points)c.lineTo(...p);
    c.closePath();
    if(paint){c.fillStyle=paint;c.fill();}
    if(outline){c.strokeStyle=outline;c.lineWidth=line;c.stroke();}
  }
  const block=(i,j,u,v)=>[point(i,u),point(j,u),point(j,v),point(i,v)];
  polygon(block(0,4,0,1.31),linear(c,0,top,0,H,'#13173300',[.14,'#142542d9'],[.65,'#08172bec'],'#030c24fd'));
  for(let j=0;j<4;j++){
    const lit=held[j]?.37:.042+.22*hit[j].energy;
    c.globalAlpha=lit;
    polygon(block(j,j+1,0,1.25),linear(c,0,top,0,base,'#ffffff00',colors[j]));
    c.globalAlpha=1;
  }
  for(let j=0;j<=4;j++){
    const [x,y]=point(j,.03),[x1,y1]=point(j,1.24);
    const color=ember>.15&&(j===0||j===4)?'#ffe08f':j===0?'#ffb55e':j===4?'#75f6df':j===2?'#eee3c184':'#9bb5d654';
    const g=linear(c,x,y,x1,y1,'#eeeeff00',color);
    curve(c,[x,y,x1,y1],g,(j%2?1.13:2.5+ember*2.6)*pixels);
  }
  for(let k=Math.ceil((clock-.12-s.origin)/beat);k<=(clock+fast-s.origin)/beat;k++){
    if(k<0)continue;
    const t=1-(k*beat+s.origin-clock)/fast;
    c.globalAlpha=.26*inside(0,t);
    curve(c,[...point(0,t),...point(4,t)],k%s.meter===0?'#ffeca3':'#7eaccb',pixels*(k%s.meter===0?2:1));
  }
  c.globalAlpha=1;
  glow(c,mid,base,width*.57,'#ffe6bf',.26+.1*(1-phase),.11);
  curve(c,[...point(-.09,1),...point(4.09,1)],'#fff3bc',2.6*pixels);
  c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<4;i++){
    const [x,y]=point(i+.5,1),color=colors[i];
    const r=min(cell*.263,H*.049);
    const value=hit[i].energy;
    glow(c,x,y,r*2.3,color,value*.66);
    c.save();c.translate(x,y);c.rotate(PI/4);
    c.fillStyle=held[i]?color:'#13243e';
    c.strokeStyle=color;c.lineWidth=2.33*pixels;
    c.fillRect(-r*.69,-r*.69,r*1.38,r*1.38);
    c.strokeRect(-r*.69,-r*.69,r*1.38,r*1.38);
    c.restore();
    if(value>.02){
      c.globalAlpha=value;
      const b=r*(1+(1-value)*1.32);
      oval(c,x,y,b,b*.81,null,color,pixels*2);
      if(!p.motion)for(let j=0;j<9;j++){
        const a=j*TAU/9;
        sparkle(c,x+cos(a)*b*1.33,y+sin(a)*b*1.33-b*.42,r*.13,color,a+clock*.62);
      }
      c.globalAlpha=1;
    }
    c.fillStyle=held[i]?'#122643':'#fffbe6';
    c.font='700 '+label+'px Harbor';
    c.fillText(['D','F','J','K'][i],x,y+pixels);
  }
  let lastPair=-1,lastX=0;
  for(let j=first;j<notes.length;j++){
    const q=notes[j];
    if(q.at>clock+fast+.02)break;
    if(q.state>=2)continue;
    const r=1-(q.at-clock)/fast;
    const t=q.state===1?1:min(1.097,r);
    if(t<0)continue;
    const lane=q.lane,col=colors[lane];
    const [x,y]=point(lane+.5,t),k=cell*perspective(t);
    c.globalAlpha=inside(0,t)*clamp((1.097-t)*11);
    if(q.len){
      const end=max(0,r-q.len/fast);
      if(end<1){
        const tail=block(lane+.262,lane+.738,end,t);
        polygon(tail,linear(c,0,top,0,base,col+'82',col+'c9'),col,pixels*1.45);
        curve(c,[...point(lane+.5,end),x,y],'#ffffff9f',pixels*2.51);
        const [u,v]=point(lane+.5,end);
        oval(c,u,v,k*.111,k*.047,'#fff2c2');
      }
    }
    if(q.dual){
      if(lastPair===q.at)curve(c,[lastX,y,x,y],'#ffdb75',2.5*pixels);
      lastPair=q.at;lastX=x;
    }
    const thickness=min(k*.124,H*.019);
    const d=k*.386;
    const color=linear(c,x,y-thickness,x,y+thickness,'#fffbed',col,col);
    if(q.dual)glow(c,x,y,d*1.75,'#ffce66',.45,.28);
    polygon([[x-d,y],[x-.75*d,y-thickness],[x+.75*d,y-thickness],[x+d,y],[x+.75*d,y+thickness],[x-.75*d,y+thickness]],color,q.dual?'#fff6ae':'#e9faff',1.15*pixels);
    if(q.len)curve(c,[x-d*.21,y+thickness*.34,x,y-thickness*.34,x+d*.21,y+thickness*.34],'#193155',2*pixels);
    else if(q.dual)sparkle(c,x,y,thickness*.99,'#8a4e18',.03);
    c.globalAlpha=1;
  }
  const units=min(H,W);
  c.shadowColor='#05102c';c.shadowBlur=6*pixels;
  const large=min(.096*units,H*.087);
  if(clock<-.28){
    const left=Math.ceil(-clock/lead*4);
    c.fillStyle='#fff4bf';c.font='700 '+large+'px Harbor';
    c.fillText(String(left),mid,H*.44);
  }else if(combo>2){
    const cx=W<H?W*.5:(W-width)*.255,cy=W<H?H*.111:H*.765;
    c.globalAlpha=.88;
    c.fillStyle='#fff5d1';c.font='800 '+large*.72+'px Harbor';
    c.fillText(combo,cx,cy);
    c.fillStyle='#bdebe1';c.font='600 '+label*.68+'px Harbor';
    if(ember>.1)c.fillStyle='#ffdb6f';
    c.fillText(ember>.1?'潮 涌  FEVER':'连 击',cx,cy+large*.6);
    c.globalAlpha=1;
  }
  const parts=s.duo?2:1;
  for(let j=0;j<parts;j++){
    const result=judge[j];
    const dt=clock-result.at;
    if(dt<.48){
      c.globalAlpha=clamp(2-dt*4.12);
      c.fillStyle=result.color;
      c.font='bold '+min(label*1.02,width*.061)+'px Harbor';
      c.fillText(result.label,mid+(parts===1?0:(j-.5)*width*.51),H*.924-min(1,dt*7)*H*.01,width*(parts===1?.84:.46));
      c.globalAlpha=1;
    }
  }
  c.restore();
}
function makeConcert(){
  cancelDemo();
  const local=trackChoice===setlist.length;
  const song=local?{title:'本地音乐',tempo:60/localSong.beat,duration:localSong.buffer.duration,meter:4}:setlist[trackChoice];
  const notes=concertNotes();
  const spectrum=local?spectrumPlayer(localSong):null;
  const scoreKey=local?songDensity+Number(together)*3:concertIndex();
  const stats=local?localSong.best:p.sea.stats;
  const beat=60/song.tempo,lead=max(1.95,4*beat);
  const band=[.184,.149,.121][songDensity],pure=[.074,.059,.046][songDensity];
  const parts=[0,0],touches=new Map();
  const s={notes,beat,lead,clock:-lead,first:0,combo:0,meter:song.meter,duo:together,
    hit:arrayOf(4,()=>({energy:0})),held:[false,false,false,false],
    fast:[1.94,1.52,1.21][songDensity]/rollScale(),origin:local?localSong.phase||0:.13,
    fever:0,hot:false,waveStart:-10,need:feverNeed(notes.length),judge:arrayOf(2,()=>({at:-20,label:''}))};
  let sky,source=null,loading=true,ended=false;
  let bestRun=0,pureHits=0,drift=0,loose=0,misses=0,earned=0;
  let early=0,late=0,waves=0;
  function surge(on){
    if(s.hot===on)return;
    s.hot=on;source?.swell(on,local);
    if(on){s.waveStart=s.clock;waves++;if(!local)audio.play('distant');}
  }
  const lanes=arrayOf(4,id=>notes.filter(q=>q.lane===id));
  const cursor=[0,0,0,0];
  for(const q of notes)q.state=0;
  const offset=p.sea.songOffset*.001;
  function play(buffer){
    if(ended)return;
    source=buffer?audio.accompany(buffer,lead):null;
    loading=false;
    if(!buffer&&p.sound)notice('音频解码失败 · 当前采用静音谱面',3);
    hud();
  }
  const waiting=local?Promise.resolve(localSong.buffer):p.sound?concertBuffer(trackChoice):Promise.resolve(null);
  panelBar(`${icon('duet')} <b id="concertHits"></b><span id="concertCombo"></span>`);
  $('special').innerHTML=`<div class="recital"><b>${song.title}</b>　${round(song.tempo)} BPM
    <i style="--part:0%" id="recitalLine"></i></div>
    <div class="handLabels" ${together?'':'hidden'}><span>一席　D F</span><span>二席　J K</span></div>`;
  function accuracy(){
    return clamp((earned-loose*.22)/notes.length);
  }
  function hud(){
    $('concertHits').textContent=loading?'准备乐队…':(accuracy()*100).toFixed(2)+'%';
    $('concertCombo').textContent=(s.hot?'潮涌 ':'命中 ')+(parts[0]+parts[1])+'/'+notes.length;
    $('concertCombo').classList.toggle('tideGold',s.hot);
  }
  function stop(){
    ended=true;source?.stop();source=null;touches.clear();
  }
  function finish(){
    if(ended)return;
    stop();
    const hits=parts[0]+parts[1],rating=round(accuracy()*10000),clear=rating>=7000;
    const high=rating>stats[scoreKey];
    stats[scoreKey]=max(rating,stats[scoreKey]);
    const firstPass=clear&&!local&&!runes(p.sea.music,trackChoice);
    if(clear){
      p.concerts++;
      if(!local){
        p.sea.music|=1<<trackChoice;
        completeSong(trackChoice);
        if(trackChoice<3){
          const i=trackChoice+Number(together)*3;
          p.duets[i]=max(p.duets[i],floor(rating/100));
        }
      }
    }
    const full=hits===notes.length&&loose===0;
    const honor=full?(pureHits===hits?2:1):0;
    if(!local)p.sea.honors[scoreKey]=max(honor,p.sea.honors[scoreKey]);
    // No income for failing a score or replaying a tiny imported loop.
    const earned=round((46+songDensity*51+hits*.62+pureHits*.34)*(full?1.22:1));
    const reward=!clear?0:local?(hits<24||song.duration<18?0:min(380,earned,floor(song.duration*3.2),hits*2)):min(495,earned);
    p.coins+=reward;save();
    let msg=high?'刷新纪录':'最佳 '+(stats[scoreKey]/100).toFixed(2)+'%';
    if(firstPass)msg+='<br>航行蓄风加快';
    if(clear&&!local)msg+=songRegion(trackChoice)?'<br>乐章回响已点亮':'<br>在'+tunePlaces[trackChoice]+'演奏可点亮乐章回响';
    if(clear&&!local)msg+='<br>'+chantBenefits[trackChoice]+' · '+round(p.sea.chants[trackChoice]-p.sea.clock)+' 秒'+(songRegion(trackChoice)&&p.sea.replyDone?' · 回信加长 20 秒':'')+
      '<br>'+command('photoDuet',trackChoice,icon('camera')+' 看演出合影','ghost small')+replyLabel(trackChoice);
    const detail=`<b class="tideGold">${scoreName(rating,honor)}　${song.title}</b> · ${concertModes[songDensity]}<br>左侧 ${parts[0]} 音 · 右侧 ${parts[1]} 音 · 最长连击 ${bestRun}<br>精准 ${pureHits} · 接住 ${hits-pureHits} · 漏音 ${misses} · 误触 ${loose}<br>Early 提前 ${early} · Late 落后 ${late} · 潮涌 ${waves} 次${hits?'<br>平均偏差 '+round(drift*1000/hits)+' ms':''}`;
    audio.play(clear?'rare':'lost');
    finishActivity('duet',clear?'两岸和鸣':'曲终潮落',(rating/100).toFixed(2)+'%',detail,reward,msg);
  }
  function result(lane,label,color){
    s.judge[together?floor(lane/2):0]={at:s.clock,color,label};
  }
  function conclude(q,hit){
    if(q.state>=2)return;
    q.state=hit?2:3;
    if(hit){
      const delta=abs(q.deviation);
      const precise=delta<=pure;
      parts[floor(q.lane/2)]++;drift+=q.deviation;
      if(precise)pureHits++;else if(q.deviation<0)early++;else late++;
      earned+=precise?1:delta<band*.69?.81:.58;
      bestRun=max(bestRun,++s.combo);
      if(s.combo>=s.need)surge(true);
      s.hit[q.lane].energy=1;
      result(q.lane,precise?'精准':q.deviation<0?'Early 提前':'Late 落后',precise?'#fff492':'#8cf6fc');
    }else{
      s.combo=0;misses++;surge(false);source?.miss(q.lane,local);
      result(q.lane,q.deviation!==undefined?'松早了':'漏音','#ff9082');
    }
    cursor[q.lane]++;
    while(s.first<notes.length&&notes[s.first].state>=2)s.first++;
    hud();
  }
  function clock(){
    return source?source.time()-lead-offset:s.clock;
  }
  function strike(lane){
    if(ended||loading||sheet.open||game.paused||s.held[lane])return;
    s.held[lane]=true;
    s.hit[lane].energy=.46;
    const now=clock(),stream=lanes[lane];
    if(now<-.22)return;
    let q=stream[cursor[lane]];
    while(q&&q.state===0&&now-q.at>band){
      conclude(q,false);q=stream[cursor[lane]];
    }
    if(q?.state===1)return;
    if(!q||q.at-now>band){
      loose++;s.combo=0;surge(false);hud();result(lane,'抢拍','#ff9e8c');return;
    }
    q.deviation=now-q.at;
    if(local)audio.play('felt');
    if(q.len){
      q.state=1;result(lane,'长按','#fdeda8');
    }else conclude(q,true);
  }
  function lift(lane){
    if(!s.held[lane])return;
    s.held[lane]=false;
    if(ended||sheet.open||game.paused)return;
    const q=lanes[lane][cursor[lane]];
    if(q?.state===1)conclude(q,clock()>=q.at+q.len-band*.75);
  }
  function tick(dt){
    if(loading||ended)return;
    s.clock=source?clock():s.clock+dt;
    s.fever=lerp(s.fever,Number(s.hot),1-Math.exp(-dt*5));
    for(let i=0;i<4;i++){
      s.hit[i].energy=max(0,s.hit[i].energy-dt*3.29);
      const lane=lanes[i];
      let q;
      while(q=lane[cursor[i]]){
        if(q.state===0&&s.clock>q.at+band)conclude(q,false);
        else if(q.state===1&&s.clock>=q.at+q.len)conclude(q,s.held[i]||q.pausedHold);
        else break;
      }
    }
    $('recitalLine').style.setProperty('--part',100*clamp(s.clock/song.duration)+'%');
    const tail=notes[notes.length-1];
    if(s.clock>=max(tail.at+tail.len+.7,song.duration-(local?0:1.9)))finish();
  }
  function paint(c){
    const energy=[max(s.hit[0].energy,s.hit[1].energy),max(s.hit[2].energy,s.hit[3].energy)];
    sky(c,anim,energy,clamp(s.combo/56),spectrum,s.clock,s.fever);
    drawConcertTrack(c,s);
  }
  function touchDown(pointer,position){
    if(sheet.open||game.paused)return;
    const lane=clamp(floor(2+(position[0]-.5)*W*4/keyboardWidth()),0,3);
    touches.set(pointer,lane);strike(lane);
  }
  function touchUp(pointer){
    const lane=touches.get(pointer);
    if(lane===undefined)return;
    touches.delete(pointer);
    if(![...touches.values()].includes(lane))lift(lane);
  }
  waiting.then(play);
  hud();
  return {
    stop,paint,tick,touchDown,touchUp,
    resize(){sky=makeFestival(W,H,true,p.sea.backdrop);},
    key(event){
      const lane=keyLanes.indexOf(event.code);
      if(lane!==-1&&!event.repeat)strike(lane);
    },
    keyup(event){
      const lane=keyLanes.indexOf(event.code);
      if(lane!==-1)lift(lane);
    },
    release(){
      if(game.paused||sheet.open)return;
      // The audio clock is suspended in menus. Finish an active hold across
      // a focus change without a phantom early release or a stuck keyboard key.
      touches.clear();
      for(let j=0;j<4;j++){
        const q=lanes[j][cursor[j]];
        if(q?.state===1&&s.held[j])q.pausedHold=true;
        s.held[j]=false;
      }
    }
  };
}
