/* A little score for nylon strings, felt piano and the wind between waves.
   Drive song position from the audio clock, and pause that clock with play. */
function musicScene() {
  if(game.mode==='fish')return p.night?'night':'day'+p.zone;
  if(game.mode==='passage')return expedition?.theme?.()||'passage';
  if(game.mode==='flight'&&flightChoice===1)return 'moonFlight';
  if(game.mode==='island'&&p.dusk)return 'night';
  return game.mode;
}
const audio=(()=>{
  let ac,master,score,fx,echo,noise,wire=null;
  let next=0,step=0,lastTheme='',ambienceAt=0;
  const enabled=()=>p.sound && !!ac && ac.state==='running';
  function unlock() {
    if(!p.sound)return;
    try{
      if(!ac) {
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return;
        ac=new Context({latencyHint:'interactive'});
        master=ac.createGain();master.gain.value=.64;
        const comp=ac.createDynamicsCompressor();
        comp.threshold.value=-13;comp.ratio.value=5;
        master.connect(comp).connect(ac.destination);
        fx=ac.createGain();fx.connect(master);
        score=ac.createGain();score.connect(master);
        echo=ac.createDelay(.7);echo.delayTime.value=.344;
        const feedback=ac.createGain();feedback.gain.value=.20;
        echo.connect(feedback);feedback.connect(echo);feedback.connect(score);
        noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);
        const data=noise.getChannelData(0);
        let low=0;
        for(let i=0;i<data.length;i++) {
          low=.56*low+(Math.random()*2-1)*.44;
          data[i]=low;
        }
      }
      master.gain.setTargetAtTime(.67,ac.currentTime,.025);
      score.gain.setTargetAtTime(p.music?.76:0,ac.currentTime,.025);
      if(ac.state==='suspended')ac.resume().catch(()=>{});
    }catch{ ac=null; }
  }
  function adjust(paused) {
    if(!ac)return;
    if(paused || !p.sound) {
      if(ac.state==='running')ac.suspend().catch(()=>{});
    }else unlock();
  }
  function tone(hz,volume,duration,delay=0,voice='sine',dest=fx,endHz=0,pan=0) {
    if(!ac || !p.sound)return;
    const start=ac.currentTime+max(0,delay);
    const osc=ac.createOscillator();
    const amp=ac.createGain();
    osc.type=voice;osc.frequency.value=hz;
    if(endHz)osc.frequency.exponentialRampToValueAtTime(endHz,start+duration*.8);
    const attack=duration>1?.038:.008;
    amp.gain.setValueAtTime(.00001,start);
    amp.gain.exponentialRampToValueAtTime(volume,start+attack);
    amp.gain.exponentialRampToValueAtTime(.00001,start+duration);
    osc.connect(amp);
    if(pan){
      const stereo=ac.createStereoPanner();stereo.pan.value=pan;
      amp.connect(stereo);stereo.connect(dest);
    }else amp.connect(dest);
    if(dest===score)amp.connect(echo);
    osc.start(start);osc.stop(start+duration+.04);
    osc.onended=()=>{osc.disconnect();amp.disconnect();};
  }
  function wash(hz,volume,duration,rise,delay=0,dest=fx) {
    if(!ac || !p.sound)return;
    const start=ac.currentTime+delay,src=ac.createBufferSource();
    src.buffer=noise;src.loop=true;
    const filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=.68;
    filter.frequency.setValueAtTime(hz,start);filter.frequency.exponentialRampToValueAtTime(hz*.46,start+duration);
    const g=ac.createGain();
    g.gain.setValueAtTime(.00001,start);
    g.gain.linearRampToValueAtTime(volume,start+rise*duration);
    g.gain.exponentialRampToValueAtTime(.0001,start+duration);
    src.connect(filter);filter.connect(g);g.connect(dest);
    src.start(start);src.stop(start+duration);
    src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();};
  }
  function strike(hz,volume,duration,delay=0,dest=fx,pan=0) {
    tone(hz,volume,duration,delay,'sine',dest,0,pan);
    tone(hz*2.004,volume*.32,duration*.72,delay+.002,'sine',dest,0,pan);
    tone(hz*3.012,volume*.11,duration*.25,delay,'triangle',dest,0,pan);
  }
  function play(event,hz=392) {
    if(!ac||!p.sound)return;
    switch(event){
      case 'felt':wash(1530,.009,.039,.08);break;
      case 'distant':
        tone(93,.042,2.9,.08,'sine',fx,147,-.65);
        tone(147,.021,3.2,1.2,'sine',fx,78,.65);
        wash(315,.017,2.87,.68);break;
      case 'tap':strike(662,.065,.17);break;
      case 'buy':strike(784,.13,.3);strike(1175,.1,.47,.08);break;
      case 'pick':strike(hz,.16,.53);tone(hz*.5,.13,.15,0,'sine',fx,hz);break;
      case 'bell':strike(hz,.11,.76);break;
      case 'count':tone(330,.19,.15);break;
      case 'whalesong':
        for(let i=0;i<3;i++) {
          const pitch=[98,146.83,130.81][i];
          const pan=(i-1)*.55;
          for(const [part,amplitude] of [[1,.21],[2,.086],[3,.028]]) {
            tone(pitch*part,amplitude,3.4,i*.89,'sine',fx,pitch*part*(i===1?.65:1.55),pan);
          }
          strike(pitch*4,.075,2.13,.18+i*.91,fx,-pan);
        }
        wash(342,.113,4.13,.76);
        break;
      case 'shutter':
        wash(3240,.125,.074,.22);tone(864,.035,.06,0,'triangle',fx,278);
        tone(473,.042,.07,.053,'triangle',fx,169);break;
      case 'pearl':strike(hz,.15,.6);strike(hz*1.5,.075,.6,.09);break;
      case 'soundUp':
        wash(475,.19,1.82,.16);wash(2540,.086,1.62,.38,.18);
        tone(74,.036,.94,.04,'sine',fx,48);break;
      case 'soundDown':
        tone(98,.057,.89,0,'sine',fx,44);
        wash(269,.36,2.38,.051);wash(1670,.17,2.56,.136,.08);
        wash(3600,.069,1.65,.24,.49);break;
      case 'splash':
        wash(2120,.21,.78,.058);wash(502,.28,.91,.08);
        [214,448,540,730].forEach((f,i)=>tone(f,.1,.22,.046*i,'sine',fx,f*1.4));
        break;
      case 'pop':tone(370,.17,.18,0,'sine',fx,925);break;
      case 'sonar':
        [0,.24,.48].forEach((time,i)=>tone(832,.19*.48**i,.91,time,'sine',fx,694));
        wash(680,.075,.87,.12);
        break;
      case 'cast':wash(1994,.15,.46,.44);tone(390,.08,.28,0,'triangle',fx,830);break;
      case 'bite':strike(994,.28,.32);strike(1420,.19,.47,.12);break;
      case 'reel':tone(830,.05,.074,0,'triangle',fx,hz);break;
      case 'danger':tone(194,.17,.2,0,'triangle',fx,75);wash(312,.16,.2,.12);break;
      case 'lost':strike(330,.12,.52);strike(247,.16,.9,.22);break;
      case 'win':
        [1,1.25,1.5,2,2.5].forEach((m,i)=>strike(hz*m,.155,1.16,i*.091));
        break;
      case 'rare':
        [1,1.25,1.5,1.875,2,2.5,3,4].forEach((m,i)=>strike(hz*m,.17,1.75,.094*i));
        wash(1440,.11,1.56,.42);break;
      case 'drum':wash(900,.19,.32,.1);tone(145,.24,.32,0,'sine',fx,56);break;
      default:Lantern.sound(ac,fx,event,hz);
    }
  }
  function night(event,hz=392,delay=0){
    if(ac&&p.sound)Lantern.sound(ac,fx,event,hz,delay);
  }
  const harmony=[[0,4,7,11],[7,11,14,19],[9,12,16,19],[5,9,12,16],[0,4,7,12],[4,7,11,14],[5,9,12,14],[7,12,14,17]];
  const tune=[12,16,19,23,21,19,16,14,12,16,21,24,23,19,14,7];
  const frequency=(k,root)=>root*2**(k/12);
  function countBeat(step,root,delay) {
    if(!enabled()||!p.music)return;
    const degree=[0,5,9,7,0,5,7,0][mod(floor((step-4)/8),8)];
    const bass=frequency(degree-24,root);
    tone(step%4===0?138:94,.09,.23,delay,'sine',score,57);
    wash(4100,.034,.14,.06,delay,score);
    if(step<4)strike(root,.063,.36,delay,score);
    if(step%4===0){
      tone(bass,.135,1.78,delay,'sine',score);
      tone(bass*3,.048,1.31,delay,'triangle',score);
    }
    if(step%2===1)strike(bass*4,.041,.95,delay,score,step%4===1?-.5:.5);
  }
  function tick(theme,quiet=false) {
    if(theme==='duet'){lastTheme=theme;return;}
    if(theme==='passage'||theme==='evening'){
      if(enabled()&&p.music&&ac.currentTime>=ambienceAt){
        wash(theme==='evening'?480:850,.095,5.4,.34,0,score);
        ambienceAt=ac.currentTime+3.67;
      }
      lastTheme=theme;return;
    }
    if(!enabled()||!p.music)return;
    const now=ac.currentTime;
    if(theme!==lastTheme) {
      lastTheme=theme;next=now+.1;step=0;ambienceAt=0;
    }
    const soaring=theme==='flight'||theme==='moonFlight';
    const nightMode=theme==='night'||theme==='river'||theme==='moonFlight';
    const underwater=theme==='dive'||theme==='tank';
    const sail=theme==='sail'||theme==='cruise';
    const stepTime=soaring?.211:theme==='cruise'?.279:sail?.194:nightMode?.42:underwater?.58:.394;
    if(now>=ambienceAt) {
      if(nightMode)Lantern.sound(ac,score,'ambience',196);
      else wash(underwater?170:770,underwater?.10:.065,6.4,.39,0,score);
      ambienceAt=now+(nightMode?8:4.9);
    }
    if(quiet){next=now+.2;return;}
    if(next<now)next=now+.03;
    while(next<now+.14){
      const i=step%8,bar=floor(step/8)%8,chord=harmony[bar];
      const root=nightMode?146.83:underwater?98:theme==='day2'?123.47:130.81;
      const dt=next-now;
      if(i===0) {
        tone(frequency(chord[0]-12,root),.105,4.65,dt,'sine',score);
        if(!nightMode)tone(frequency(chord[2],root)*.999,.047,4.1,dt+.021,'sine',score);
      }
      if((sail||soaring) && i%2===0) {
        tone(131,.126,.26,dt,'sine',score,52);
        wash(4300,.048,.19,.04,dt+.184,score);
      }
      if(soaring) {
        const motif=nightMode?[0,3,7,10,12,15,19,22]:[0,4,7,9,12,16,19,21];
        const degree=motif[[1,2,3,5,4,3,4,6][i]];
        const pitch=frequency(degree+[0,5,0,7][bar%4],root);
        strike(pitch,.052,1.37,dt,score,i%2?-.32:.32);
        if(i%4===0)tone(pitch*.5,.042,2.18,dt,'triangle',score);
      }else if(nightMode) {
        if(i===0||i===5) {
          const key=[0,7,12,15,19,10,5,7][(bar*3+i)%8];
          strike(frequency(key,root),.049,2.9,dt,score,i===0?-.42:.44);
        }
      }else{
        const note=chord[[0,2,1,3,2,1,2,3][i]];
        if(i!==7)strike(frequency(note,root),i%2===0?.058:.039,1.8,dt,score,i%2?.31:-.31);
        if((i===1||i===4)&&!underwater){
          const k=tune[(bar*2+(i===4?1:0))%16];
          strike(frequency(k,root),.063,2.18,dt+.018,score,.17);
        }
      }
      step++;next+=stepTime;
    }
  }
  function hum(tension,spin){
    if(!enabled()||tension<.42){
      if(wire){
        const {wave,amp}=wire,t=ac.currentTime;
        amp.gain.setTargetAtTime(.00001,t,.03);wave.stop(t+.13);wire=null;
      }
      return;
    }
    if(!wire){
      const amp=ac.createGain(),wave=ac.createOscillator();
      amp.gain.value=0;wave.type='sine';
      wave.connect(amp).connect(fx);
      wave.onended=()=>{wave.disconnect();amp.disconnect();};
      wave.start();wire={amp,wave};
    }
    const t=ac.currentTime,d=clamp((tension-.42)*1.72);
    wire.wave.frequency.setTargetAtTime(157+655*d*d+(spin?36:0)+sin(t*46)*d*6,t,.019);
    wire.amp.gain.setTargetAtTime(.032*d*d+.005*d,t,.04);
  }
  function accompany(buffer,lead){
    if(!ac||!p.sound)return null;
    const source=ac.createBufferSource();
    source.buffer=buffer;
    const level=ac.createGain();
    level.gain.value=.89;
    // Not a replacement synth. Duck the struck register in the actual recording.
    const air=ac.createBiquadFilter();
    air.type='highshelf';air.frequency.value=3200;air.gain.value=0;
    const body=ac.createBiquadFilter(),shine=ac.createBiquadFilter();
    body.type='lowshelf';body.frequency.value=540;body.gain.value=0;
    shine.type='highshelf';shine.frequency.value=740;shine.gain.value=0;
    source.connect(body).connect(shine).connect(air).connect(level).connect(master);
    const origin=ac.currentTime;
    source.start(origin+lead);
    let finished=false;
    source.onended=()=>{finished=true;for(const node of [source,body,shine,air,level])node.disconnect();};
    function swell(on,soft=false){
      if(!finished)air.gain.setTargetAtTime(on?(soft?.82:2.9):0,ac.currentTime,.14);
    }
    function miss(lane,soft=false){
      if(finished)return;
      const t=ac.currentTime;
      for(const [param,dip,base] of [[lane<2?body.gain:shine.gain,soft?-1.5:-6,0],[level.gain,soft?.84:.73,.89]]){
        param.cancelScheduledValues(t);
        param.setTargetAtTime(dip,t,.019);
        param.setTargetAtTime(base,t+.114,.059);
      }
    }
    return {time:()=>ac.currentTime-origin,stop:()=>{if(!finished)source.stop();},miss,swell};
  }
  return {unlock,adjust,hum,play,night,tick,countBeat,accompany,get context(){return ac;},get mix(){return master;},get music(){return score;}};
})();
