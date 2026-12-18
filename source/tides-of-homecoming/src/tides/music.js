// Generate a transient map and a 24-band spectrum from decoded local PCM.
// Everything inside this function also runs in a standalone Web Worker.
function listenToMusic(samples, rate) {
  const length=1024;
  const hop=Math.round(rate/50);
  const frames=Math.ceil(samples.length/hop);
  const bars=24;
  const bands=new Float32Array(frames*bars);
  const real=new Float32Array(length);
  const imag=new Float32Array(length);
  const reverse=new Int16Array(length);
  const windowing=new Float32Array(length);
  const twiddleCos=new Float32Array(length/2);
  const twiddleSin=new Float32Array(length/2);
  const binBand=new Uint8Array(length/2);
  const power=new Float32Array(bars);
  const previous=new Float32Array(length/2);
  const flux=new Float32Array(frames);
  const low=new Float32Array(frames);
  const gain=new Float32Array(bars);
  for(let i=0;i<length;i++) {
    reverse[i]=reverse[i>>1]>>1|(i&1?length>>1:0);
    windowing[i]=.5-.5*Math.cos(i*2*Math.PI/(length-1));
    if(i<length/2) {
      twiddleCos[i]=Math.cos(Math.PI*2*i/length);
      twiddleSin[i]=-Math.sin(Math.PI*2*i/length);
      binBand[i]=Math.min(bars-1,Math.floor(bars*Math.log1p(i/3)/Math.log1p(length/6)));
    }
  }
  function transform(center){
    imag.fill(0);
    for(let i=0;i<length;i++)real[reverse[i]]=(samples[center+i-length/2]||0)*windowing[i];
    for(let span=2;span<=length;span*=2){
      const half=span/2;
      const stride=length/span;
      for(let start=0;start<length;start+=span){
        for(let x=start,index=0;x<start+half;x++,index+=stride){
          const y=x+half;
          const a=twiddleCos[index],b=twiddleSin[index];
          const rx=real[y]*a-imag[y]*b;
          const ix=real[y]*b+imag[y]*a;
          real[y]=real[x]-rx;imag[y]=imag[x]-ix;
          real[x]+=rx;imag[x]+=ix;
        }
      }
    }
  }
  for(let i=0;i<frames;i++){
    transform(i*hop);
    let sum=0,bass=0;
    power.fill(0);
    for(let j=1;j<length/2;j++){
      const band=binBand[j];
      const energy=real[j]*real[j]+imag[j]*imag[j];
      power[band]+=energy;
      const mag=Math.sqrt(energy);
      const change=Math.max(0,mag-previous[j]);
      const weight=1/(1+.02*previous[j]);
      sum+=change*weight*(j<8?2.1:j<93?1:.52);
      if(j<8)bass+=change;
      previous[j]=mag;
    }
    flux[i]=sum;
    low[i]=bass;
    for(let j=0;j<bars;j++) {
      const v=Math.log1p(Math.sqrt(power[j]));
      bands[i*bars+j]=v;
      gain[j]=Math.max(gain[j],v);
    }
  }
  const spectrum=new Uint8Array(frames*bars);
  for(let i=0;i<bands.length;i++){
    const v=bands[i]/(.15+gain[i%bars]*.84);
    spectrum[i]=Math.min(255,Math.round(255*v));
  }

  // Compare an onset to its own neighbourhood, so a quiet verse can
  // remain playable after a loud chorus. Keep original timing and dynamics.
  const envelope=new Float32Array(frames);
  let average=0,peak=0;
  for(let i=0;i<frames;i++){average+=flux[i];peak=Math.max(peak,flux[i]);}
  average/=frames;
  const events=[];
  if(peak<.01)return null;
  for(let i=0;i<frames;i++){
    const from=Math.max(0,i-17),to=Math.min(frames,i+18);
    let floor=0;
    for(let j=from;j<to;j++)floor+=flux[j];
    floor/=(to-from);
    const strength=Math.max(0,flux[i]-.99*floor)/(floor*.84+average*.23+peak*.006);
    envelope[i]=Math.min(6,strength);
    if(strength<.2||flux[i]<peak*.009)continue;
    if((flux[i-1]||0)>flux[i]||(flux[i+1]||0)>=flux[i])continue;
    events.push({at:i*hop/rate,power:strength,heavy:low[i]/flux[i]});
  }
  if(events.length<3)return null;

  // Half-wave spectral flux autocorrelation estimates the beat length.
  // Refine the winning bin with sub-frame interpolation for a stable lead-in.
  function correlation(lag) {
    let value=0;
    for(let i=lag;i<frames;i++)value+=envelope[i]*envelope[i-lag];
    return value;
  }
  let best=0,tempoLag=25;
  const scores=[];
  for(let lag=15;lag<=49;lag++){
    const raw=correlation(lag)+.48*correlation(lag*2)+.22*correlation(lag*3);
    const bias=1-.23*Math.min(1,Math.abs(Math.log2(lag/25)));
    const score=raw*bias;
    scores[lag]=score;
    if(lag>=16&&lag<=48&&score>best){tempoLag=lag;best=score;}
  }
  const a=scores[tempoLag-1],b=scores[tempoLag],c=scores[tempoLag+1];
  const shift=(c-a)/Math.max(.001,2*(2*b-a-c));
  const period=tempoLag+Math.max(-.5,Math.min(.5,shift));
  const beat=period*hop/rate;
  // Circular mean locks grid lines to the dominant attack phase rather than
  // assuming the imported recording begins exactly on the first downbeat.
  let rx=0,ry=0;
  for(const e of events){
    const a=e.at*2*Math.PI/beat,v=e.power*(1+Math.min(1,e.heavy*5));
    rx+=Math.cos(a)*v;ry+=Math.sin(a)*v;
  }
  const phase=(Math.atan2(ry,rx)/(2*Math.PI)+1)%1*beat;
  return {events,beat,phase,spectrum,secondsPerFrame:hop/rate};
}
// The fast Fourier transform is computed once, so even the spectrum is
// sample-aligned on slower devices and after a paused performance.
function tidePetals(c,w,h,t,bands,energy,bass) {
  const unit=min(w,h),cy=h*.524,cx=w/2;
  c.save();
  c.translate(cx,cy);
  c.globalCompositeOperation='source-over';
  for(let side=0;side<2;side++){
    c.save();
    if(!side)c.scale(-1,1);
    const color=side?'#53ffe6':'#ffc04d';
    const strong=side?'#b9fff5':'#fff1b0';
    const hit=energy[side];
    const reach=w*.476;
    const strand=new Path2D();
    const petals=new Path2D();
    strand.moveTo(0,0);
    const z=unit*(.015+.029*bass);
    for(let i=0;i<24;i++){
      const u=(i+.55)/24;
      const x=u*reach;
      const v=bands[i]/255;
      const bend=sin(u*11-t*1.55);
      const wave=z*bend*sin(u*PI);
      const height=unit*(.006+v*(.046+.025*hit))*(.71+.29*sin(PI*u));
      const end=x+height*(.35+.36*u);
      strand.lineTo(x,wave);
      petals.moveTo(x,wave);
      petals.quadraticCurveTo(x+height*.11,wave-height*.83,end,wave-height);
      petals.quadraticCurveTo(x+height*.27,wave-height*.42,x,wave);
      c.globalAlpha=.29+.53*v;
      if(v>.27)sparkle(c,end,wave-height,unit*(.001+v*.0041),strong,t*.68);
      c.globalAlpha=.23+.41*v;
      curve(c,[x,wave,end,wave+height*.55],color,max(1,unit*.0019));
    }
    c.globalAlpha=.31+.22*hit;
    c.fillStyle=color;c.fill(petals);
    c.lineWidth=max(.8,unit*.0011);
    c.strokeStyle=strong;c.stroke(petals);
    c.globalAlpha=.6;
    c.lineWidth=max(1.15,unit*.0021);
    c.stroke(strand);
    c.globalAlpha=1;
    for(let i=0;i<5;i++) {
      const a=(i+.48)*.302+.048*sin(t*2+i);
      const r=unit*(.075+.026*bass+.023*hit+.021*bands[i*4]/255);
      c.save();
      c.rotate(a);
      const petal=new Path2D();
      petal.moveTo(0,0);
      petal.bezierCurveTo(-.25*r,-.38*r,-.14*r,-.74*r,0,-r);
      petal.bezierCurveTo(.152*r,-.72*r,.204*r,-.41*r,0,0);
      c.fillStyle=linear(c,0,0,0,-r,color+'92',color+'0c',strong+'93');
      c.fill(petal);
      c.strokeStyle=strong+'c5';c.stroke(petal);
      sparkle(c,0,-r,unit*(.0025+.003*bass),strong,t*.76);
      c.restore();
    }
    c.restore();
  }
  glow(c,0,0,unit*(.053+.063*bass),'#ffe3b8',.6);
  sparkle(c,0,0,unit*(.01+.016*bass),'#fffbd4',.14);
  c.restore();
}
function spectrumPlayer(track){
  const values=new Uint8Array(24);
  return (c,w,h,t,energy)=>{
    if(t<0||t>track.buffer.duration)return;
    const base=floor(t/track.secondsPerFrame)*24;
    for(let j=0;j<24;j++) {
      const amplitude=track.spectrum[base+j]||0;
      values[j]=max(amplitude,values[j]*.85);
    }
    const bass=(values[1]+values[2]+values[3])/765;
    tidePetals(c,w,h,t,values,energy,bass);
  };
}

function mapToKeys(track,duo,speed) {
  const {events,beat}=track;
  // Non-maximum suppression leaves space to see the next note.
  const gap=[clamp(beat*1.1,.55,.83),clamp(beat*.52,.205,.47),clamp(beat*.31,.132,.265)][speed];
  const blocked=new Set();
  const selected=[];
  const byStrength=[...events].sort((a,b)=>b.power-a.power);
  const radius=Math.ceil(gap/track.secondsPerFrame);
  for(const event of byStrength){
    const frame=round(event.at/track.secondsPerFrame);
    if(blocked.has(frame))continue;
    if(event.power<[.69,.38,.23][speed]&&selected.length>=3)break;
    selected.push(event);
    for(let i=frame-radius+1;i<frame+radius;i++)blocked.add(i);
  }
  selected.sort((a,b)=>a.at-b.at);
    const notes=[];
  let previous=-1,lastPair=-10,lastHold=-10;
  const until=Array(4).fill(-1);
  for(const [i,e] of selected.entries()){
    const at=e.at;
    const pitch=e.heavy>.08?i%2:e.heavy<.015?2+i%2:(i+1)%4;
    const lanes=[0,1,2,3].filter(k=>at>until[k]+.17);
    const lane=lanes.sort((a,b)=>abs(pitch-a)-abs(pitch-b)||until[a]-until[b])[0];
    if(lane===undefined)continue;
    const room=min(track.buffer.duration,selected[i+1]?.at??track.buffer.duration)-at;
    const length=room>beat*.94&&at-lastHold>beat*2.3?min(beat*2.25,room-.095):0;
    if(length>0)lastHold=at;
    const press=lanes.find(l=>floor(l*.5)!==floor(lane*.5)&&l!==previous);
    const dual=(duo||speed>0)&&press!==undefined&&at-lastPair>beat*(duo?1.78:2.5)&&
      (e.power>1.66||at-lastPair>beat*7);
    notes.push({at,lane,len:length,dual});
    until[lane]=at+length;
    if(dual){
      notes.push({at,lane:press,len:0,dual:true});
      until[press]=at;lastPair=at;
    }
    previous=lane;
  }
  return {notes,beat};
}

let localSong=null,songDensity=1;
let musicReader=null,musicError='';
function cancelMusicRead(){
  musicReader?.abort();
  musicReader=null;
}
function analyzePCM(buffer,signal) {
  const mono=buffer.getChannelData(0).slice();
  if(buffer.numberOfChannels>1) {
    const other=buffer.getChannelData(1);
    let cross=0;
    for(let i=0;i<mono.length;i+=29)cross+=mono[i]*other[i];
    const weight=cross>=0?.5:-.5;
    for(let i=0;i<mono.length;i++)mono[i]=mono[i]*.5+other[i]*weight;
  }
  const run=`onmessage=e=>{
    const result=(${listenToMusic.toString()})(e.data.samples,e.data.rate);
    postMessage(result,result?[result.spectrum.buffer]:[]);
  }`;
  if(typeof Worker==='undefined')return Promise.resolve(listenToMusic(mono,buffer.sampleRate));
  const address=URL.createObjectURL(new Blob([run],{type:'text/javascript'}));
  let worker;
  try {
    worker=new Worker(address);
  } catch {
    return Promise.resolve(listenToMusic(mono,buffer.sampleRate));
  } finally {URL.revokeObjectURL(address);}
  return new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>reject(new Error('cancelled')),{once:true});
    worker.onmessage=e=>resolve(e.data);
    worker.onerror=e=>reject(new Error(e.message));
    worker.postMessage({samples:mono,rate:buffer.sampleRate},[mono.buffer]);
  }).finally(()=>worker.terminate());
}

async function readSong(event) {
  const picker=event.target,file=picker.files[0];
  picker.value='';
  if(!file||!sheet.open||menu.name!=='intro'||selectedTrip!==7)return;
  cancelMusicRead();
  const job=musicReader=new AbortController();
  musicError='';
  trackChoice=setlist.length;
  duetIntro();
  try{
    const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const decoder=new Decoder(2,1,32000);
    const data=await file.arrayBuffer();
    if(job.signal.aborted)return;
    const buffer=await decoder.decodeAudioData(data);
    if(job.signal.aborted)return;
    const analysis=await analyzePCM(buffer,job.signal);
    if(!analysis) {
      musicError='没有听到足够的节拍，请换一段节奏更清晰的音乐。';
      return;
    }
    localSong={...analysis,buffer,title:file.name.replace(/\.[^.]+$/,''),best:[0,0,0,0,0,0]};
  }catch{
    if(!job.signal.aborted)musicError='无法读取音频，请换用浏览器能播放的 MP3 或 WAV 文件。';
  }finally{
    if(job===musicReader) {
      musicReader=null;
      if(sheet.open&&menu.name==='intro'&&selectedTrip===7)duetIntro();
    }
  }
}

function musicPanel() {
  if(musicReader)return '<p class="text" role="status">正在听取节奏，绘制潮汐乐谱…</p>';
  const error=musicError?`<p class="text" role="alert">${musicError}</p>`:'';
  const choose=command('chooseSong',0,icon('duet')+(localSong?' 换一首':' 选择音乐文件'),'ghost small');
  if(!localSong)return error+desc('选择电脑或手机上的音乐，按鼓点和旋律生成乐谱。音频只在本页处理。')+actions(choose);
  const track=mapToKeys(localSong,together,songDensity);
  const n=track.notes.length,seconds=round(localSong.buffer.duration);
  const time=floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const best=localSong.best[songDensity+Number(together)*3];
  const status=p.sound?'':' · 静音中';
  return error+`<div class="musicPick"><b id="localTitle"></b>${choose}</div>`+
    '<canvas width="848" height="78" id="wavePreview" aria-label="节奏预览"></canvas>'+
    tabs(concertModes,songDensity,'density')+
    `<b class="accent">${time} · ${n} 音 · 本页最佳 ${(best/100).toFixed(2)}%${status}</b>`;
}
function previewWave() {
  const canvas=$('wavePreview');
  if(!canvas)return;
  $('localTitle').textContent=localSong.title;
  const c=canvas.getContext('2d'),bars=140;
  const spectrum=localSong.spectrum;
  const count=spectrum.length/24;
  c.fillStyle=linear(c,0,0,canvas.width,0,'#ffad54','#ffdb89','#90fbdf','#74b9fe');
  for(let i=0;i<bars;i++){
    const start=floor(i/bars*count),end=max(start+1,floor((i+1)/bars*count));
    let sum=0;
    for(let j=start;j<end;j++)for(let b=0;b<24;b++)sum+=spectrum[j*24+b];
    const height=clamp(sum/(end-start)/24/126,.06,1)*35;
    c.fillRect(i*canvas.width/bars,39-height,4,height*2);
  }
}
