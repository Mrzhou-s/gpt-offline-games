// A coda is unlocked through BOTH the mail route and a live regional performance.
// Elapsed audio time drives the wings, the two answering voices, the changing sky
// and the shutter. No simulation ticks, XP or repeated buffs from this player.
const answers=[
  ['挑灯',104,3,8],['分鱼',123,4,8],['床下的海',116,4,8],['晾信',99,3,8],['过涡门',142,5,6]
];
const hasReplySong=i=>!!answers[i]&&runes(p.sea.pairedSongs,i);
function replyPhoto(i){
  const w=1392,h=852;
  const stage=makeFestival(w,h,'answer',i===3?1:i===4?2:0);
  const [title,tempo,meter,bars]=answers[i],duration=60*bars*meter/tempo+1.76;
  return (c,time,poster=false)=>{
    const t=poster?4.82:time;
    const q=poster?.62:clamp(time/duration),measure=max(0,(time-.127)*tempo/60/meter);
    const beat=poster?.74:Math.exp(-mod(measure*meter,1)*5);
    const response=poster?.5:clamp(.5-.53*sin((measure+.34)*PI/2));
    const solo=poster?1:.15+.74*beat;
    const energy=[solo*(1-.82*response),solo*(.18+.82*response)];
    const chorus=poster?1:smooth(clamp((q-.54)*3))*smooth(clamp((1-q)*9));
    c.save();stage(c,t,energy,chorus,null,null,chorus*.55);
    drawLetterBirds(c,w,h,t,q,beat);
    c.fillStyle=linear(c,0,563,0,h,'#0d162800','#08152aef','#040e1c');
    c.fillRect(0,563,w,h-563);
    c.strokeStyle='#ffe5a0ae';c.lineWidth=2;c.strokeRect(17,17,1358,818);
    c.textAlign='center';c.shadowBlur=10;c.shadowColor='#1a0d17';c.fillStyle='#ffde93';
    c.font='740 47px Harbor';c.fillText('纸燕衔书 · '+title,w*.5,719);
    const lines=birdVerses[i];
    c.font='600 29px Harbor';
    for(let j=0;j<2;j++){
      const v=poster?1:smooth(clamp((q-(j?.33:.04))*11));
      c.globalAlpha=v;c.fillStyle=j?'#bbefff':'#ffecce';
      c.fillText(lines[j],w*(j?.737:.263),782+8*(1-v));
    }
    c.globalAlpha=1;sparkle(c,w*.5,772,9+4*beat,'#ffdb83',t*.31);
    if(!poster){
      c.fillStyle='#ffd385';c.fillRect(18,h-20,(w-36)*q,4);
    }
    c.restore();
  };
}
function replyLabel(i){
  return !hasReplySong(i)?'':command('playReply',i,icon('stars')+' 返场 · '+answers[i][0],'confirm small');
}
async function paperDuet(i){
  if(!hasReplySong(i))return;
  expedition?.hush?.();audio.unlock();
  panel('双猫返场 · '+answers[i][0],
    '<canvas class="stagePrint" id="duetFilm" width="1392" height="852" aria-label="纸燕衔书，双猫在栈桥上向对岸回唱"></canvas>'+
    '<p class="text centered" id="duetLine">纸燕起飞了……</p>'+
    actions(command('photoDuet',i,'合影'),command('playReply',i,'重新听'),command('catchReply',i,icon('camera')+' 留住此刻','confirm')),'symphony');
  const screen=$('duetFilm'),c=screen.getContext('2d'),draw=replyPhoto(i);
  const ticket=demoVoice={};
  const [title,tempo,meter,bars]=answers[i];draw(c,0,true);
  const buffer=p.sound?await concertBuffer(setlist.length+i):null;
  if(ticket.cancelled||!screen.isConnected)return;
  const origin=performance.now(),voice=buffer?audio.accompany(buffer,.03):null;
  const length=buffer?.duration||60*bars*meter/tempo+1.76;
  let request,last=-1,line=-1;
  function frame(){
    if(ticket.cancelled||!screen.isConnected)return;
    const elapsed=voice?max(0,voice.time()-.03):(performance.now()-origin)/1000;
    if(elapsed>=length){
      draw(c,0,true);$('duetLine').textContent='两只纸燕，都找到了收信的人。';
      if(demoVoice===ticket)demoVoice=null;
      return;
    }
    const who=elapsed/length>.44?1:0;
    if(line!==who){line=who;$('duetLine').textContent=catNames[who]+'　'+birdVerses[i][who];}
    if(elapsed-last>(p.quality==='lite'?.052:.031)&&!p.motion){
      draw(c,elapsed);last=elapsed;
    }
    request=requestAnimationFrame(frame);
  }
  ticket.stop=()=>{cancelAnimationFrame(request);voice?.stop();};
  frame();
}
function snapReply(i){
  if(!hasReplySong(i)||!$('duetFilm'))return;
  saveImage($('duetFilm'),'双猫返场 · '+answers[i][0]);
}
