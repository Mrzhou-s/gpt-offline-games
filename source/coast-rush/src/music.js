import {clamp,damp,rng,TAU} from './core.js';
import {tourSound} from './roam/sound.js';
// Written in semitones. Each score has an A and B section, a changing bass line,
// new voicings every two bars, and a brighter lead on the final eight bars.
export const scores=[
 {name:'Saltwater Radio',bpm:125,root:45,chords:[[0,3,7,10],[-4,0,3,7],[-9,-5,-2,2],[-2,2,5,9]],motif:[12,15,19,22,19,15,14,15,12,10,7,10,14,12,10,7]},
 {name:'Vermilion Sky',bpm:138,root:42,chords:[[0,3,7,10],[-2,2,5,9],[-4,0,3,7],[-5,-2,2,5]],motif:[19,15,14,15,19,22,24,22,19,17,14,10,7,10,14,17]},
 {name:'After Midnight',bpm:148,root:41,chords:[[0,3,7,10],[-5,-2,2,5],[-4,0,3,7],[-2,2,5,9]],motif:[7,12,10,12,15,19,24,22,15,14,12,10,7,10,14,15]}
];
export function rpm(v){let k=v*3.6,shift=[0,57,99,146,191,239,349],gear=shift.findIndex(f=>k<f);if(gear<1)gear=6;let f=(k-shift[gear-1])/(shift[gear]-shift[gear-1]);return {gear,n:clamp(gear===1?.139+f*.861:.589+f*.411)}}
export function audio(prefs,offline=null){let ctx,master,music,sfx,noise,drive,wind,tire,flare,skid,rev=[],index=0,next=0,tick=0,lastGear=1,idle=true,active=false,echo,filter;let rand=rng(173);const hz=n=>440*2**((n-69)/12);
 function gain(parent,vol=1){let v=ctx.createGain();v.gain.value=vol;v.connect(parent);return v}
 function filt(to,kind,f,q=.49){let a=ctx.createBiquadFilter();a.type=kind;a.frequency.value=f;a.Q.value=q;a.connect(to);return a}
 function osc(type,to,f){let a=ctx.createOscillator();a.type=type;a.frequency.value=f;a.connect(to);return a}
 function loop(to,f,b){let n=ctx.createBufferSource();n.buffer=noise;n.loop=true;let a=filt(to,'bandpass',f,b);n.connect(a);n.start();return a}
 let tour,touring=false;
 function awake(){
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  try{ctx=offline||new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});let compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-13;compressor.ratio.value=3.5;compressor.connect(ctx.destination);master=gain(compressor,.52);music=gain(master,0);sfx=gain(master,0);
   noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);let d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rand(-1,1);
   drive=gain(sfx,0);filter=filt(drive,'lowpass',950,.6);
   let wave=ctx.createPeriodicWave(new Float32Array(13),new Float32Array([0,.86,.45,.19,.36,.128,.16,.119,.18,.05,.018,.023,.025]));
   for(let i=0;i<3;i++){let n=osc('triangle',gain(filter,[.55,.17,.165][i]),66);n.setPeriodicWave(wave);n.start();rev.push(n)}
   wind=gain(sfx,0);tire=gain(sfx,0);flare=gain(sfx,0);skid=loop(tire,1540,5.7);loop(wind,490,.41);loop(flare,2680,.89);loop(gain(filter,.13),186,.5);
   echo=ctx.createDelay(.7);echo.delayTime.value=.34;let fb=gain(echo,.26);echo.connect(fb);echo.connect(gain(music,.27));next=ctx.currentTime+.08;volume();
  }catch(e){ctx=null}
 }
 function set(param,value,speed=.04){param.setTargetAtTime(value,ctx.currentTime,speed)}
 function volume(){if(!ctx)return;set(master.gain,prefs.mute||document.hidden?0:.66);set(music.gain,prefs.music*.006*(idle?.74:1));set(sfx.gain,prefs.sfx*.0083)}
 function note(parent,time,pitch,dur,vol,type='sine',end=0,attack=.007,cut=0,send=false){let env=gain(parent,0);let n=osc(type,cut?filt(env,'lowpass',cut):env,pitch);env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(vol,time+attack);env.gain.exponentialRampToValueAtTime(.0001,time+dur+.01);if(end)n.frequency.exponentialRampToValueAtTime(end,time+dur*.9);if(send)env.connect(echo);n.start(time);n.stop(time+dur+.033)}
 function hiss(parent,time,dur,vol,pitch,type='highpass'){let env=gain(parent,0);let a=ctx.createBufferSource();a.buffer=noise;a.connect(filt(env,type,pitch,.7));env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(vol,time+.002);env.gain.exponentialRampToValueAtTime(.0001,time+dur);a.start(time,rand(0,.9));a.stop(time+dur+.01)}
 function step(i,t){let song=scores[index],len=15/song.bpm,bar=Math.floor(i/16)%32,j=i%16,base=song.root,section=Math.floor(bar/8),ch=song.chords[(Math.floor(bar/2)+(section===2?2:0))%4],f=base+ch[0],fill=bar%8===7;
   if(j===0||j%4===0&&section!==2||j===10||fill&&j===14){note(music,t,157,.36,.78,'sine',35);note(music,t,67,.24,.36,'sine',44);hiss(music,t,.034,.12,4000)}
   if(j===4||j===12||fill&&[10,14,15].includes(j)){note(music,t,192,.171,.174,'triangle',105);hiss(music,t,.21,.29,1240);hiss(music,t+.012,.11,.12,4100);hiss(music,t+.021,.29,.107,1950)}
   if(j%2===0||section%2||fill)hiss(music,t,j%4===2?.133:.053,j%4===2?.111:.041,6630);
   if(j%2===0||j===11||j===15){let freq=hz(f+(j===6||j===15?12:0)-12);note(music,t,freq,len*2.57,.272,'sawtooth',0,.009,319);note(music,t,freq,len*2.23,.216,'sine')}
   if(j===0||j===6||j===12){for(let s of ch){let q=hz(base+s+12);note(music,t,q,len*(j===0?12:8),.068,'sawtooth',0,.095,1230);note(music,t,q*1.007,len*10,.063,'triangle',0,.121,1200)}}
   if(section!==2&&j%2===1){let q=hz(base+24+ch[[0,1,2,3,2,1,3,2][j>>1]]);note(music,t,q,len*3.53,.082,'triangle',0,.009,0,true)}
   if((section!==0||bar>3)&&([0,3,6,8,11,14].includes(j)||fill&&j===15)){
    let noteId=(Math.floor(j/2)+8*(bar%2)+[0,0,2,4][section])%16;let q=hz(base+12+song.motif[noteId]);let hold=[0,8,14].includes(j)?5.25:3.2;
    note(music,t,q,len*hold,.105,'triangle',0,.02,0,true);note(music,t,q*1.004,len*hold,.047,'sawtooth',0,.044,1860,true);
   }
 }
 function fx(name,opts={}){if(!ctx||prefs.mute||!prefs.sfx)return;let t=ctx.currentTime;
  const tone=(f,d=.14,v=.28,to=0,delay=0,type='sine')=>note(sfx,t+delay,f,d,v,type,to);
  switch(name){case 'click':tone(545,.084,.22,970);tone(1020,.121,.121,1510,.041);break;
   case 'back':tone(520,.137,.19,258);break;
   case 'count':tone(opts.n?544:1088,opts.n?.21:.56,.36);tone(opts.n?1088:2176,.2,.085);break;
   case 'pad':case 'launch':case 'release':tone(253,.29,.21,962);tone(508,.37,.143,1360,.068);hiss(sfx,t,.32,.22,1450);break;
   case 'boost':hiss(sfx,t,.46,.37,744,'bandpass');tone(66,.39,.394,188);break;
   case 'bump':case 'wall':{let m=name==='wall'?1:.5;hiss(sfx,t,.29,m*.68,749,'bandpass');tone(135,.32,.6*m,31);hiss(sfx,t+.02,.139,.27*m,2300);break}
   case 'finish':for(let i=0;i<6;i++)tone(hz([60,64,67,71,74,79][i]),.91,.279,0,i*.116,'triangle');break;
   case 'split':tone(815,.23,.133);tone(1260,.26,.12,0,.073);break;
   case 'shift':tone(84,.11,.15,51);hiss(sfx,t,.085,.09,822,'bandpass');break;
  }
 }
 function update(race,run,keys){if(!ctx||!offline&&ctx.state!=='running')return;
  if(idle===run){idle=!run;volume()}
  const now=ctx.currentTime;if(next<now-.07)next=now+.02;
  while(next<now+.16){if(!prefs.mute&&prefs.music&&!document.hidden)step(tick,next);tick++;next+=15/scores[index].bpm}
  if(run&&race?.mode==='drive'){
   tour??=tourSound({ctx,sfx,noise,gain,filt,set,rev,drive,wind,tire,skid,flare,filter});
   touring=active=true;tour.update(race);return
  }
  if(touring){tour.fade();touring=false}
  if(!run||!race){if(active){for(let a of [drive,tire,wind,flare])set(a.gain,0);active=false}return}
  let p=race.p,sh=rpm(p.v),r=race.count>0&&keys.manual?.656+Math.sin(now*17)*.093:sh.n,base=31+107*r,revving=keys.gas||p.gas;
  if(lastGear!==sh.gear&&sh.gear>lastGear)fx('shift');lastGear=sh.gear;
  let v=clamp(p.v/85);active=true;
  for(let i=0;i<3;i++)set(rev[i].frequency,base*[1,2.009,.498][i]+Math.sin(now*(5+2*i))*.79,.037);
  set(filter.frequency,250+v*360+(revving?460:0));set(drive.gain,(revving?.409:.255)+v*.021);set(tire.gain,(p.slide*.81+p.brake*.29)*v);set(skid.frequency,950+560*v+Math.sin(now*16)*49);set(wind.gain,v*v*.33);set(flare.gain,p.boost*.23);
 }
 return {awake,volume,update,fx,select(i){index=i;tick=0;if(ctx)next=ctx.currentTime+.056},get index(){return index},get playing(){return ctx?.state==='running'&&!prefs.mute&&prefs.music>0}}
}
