// Render the production mixer in a disconnected browser, no audio device
// required. Run with NODE_PATH pointing to the local Playwright installation.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {buildSync}=require('esbuild');
const out='output/playwright/v175';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const code=buildSync({entryPoints:['src/music.js'],bundle:true,write:false,format:'iife',globalName:'mix'}).outputFiles[0].text;
 const br=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await br.newPage({offline:true});
  await p.addScriptTag({content:code});
  const {levels,peak,wav}=await p.evaluate(async()=>{
   const rate=32000,seconds=24;
   const ctx=new OfflineAudioContext(1,rate*seconds,rate),prefs={music:0,sfx:75,mute:false};
   const player=mix.audio(prefs,ctx);player.awake();
   const state={mode:'drive',car:2,area:0,p:{v:0,brake:0,gas:true,slide:0,boost:0,steer:0,loose:0}};
   const a=state.p;
   function update(t){
    const stop=t>=18&&t<19;
    a.v=t<5?t*8.8:t<8?44:t<10?44+(t-8)*8.5:t<12?61:t<14?61-23*(t-12):15;
    a.boost=+(t>=8&&t<12);
    a.gas=t<12||t>=14;
    a.loose=+(t>=15&&t<18);
    state.area=t>=17?6:t>=16?2:0;
    const mute=t>=20&&t<21;
    if(mute!==prefs.mute){prefs.mute=mute;player.volume()}
    if(t>=22&&t<23&&prefs.sfx!==0){prefs.sfx=0;player.volume()}
    if(t>=23&&prefs.sfx===0){prefs.sfx=75;player.volume()}
    player.update(stop?null:state,!stop,{})
   }
   update(0);
   const stops=[];
   for(let i=1;i<seconds*25;i++)stops.push(ctx.suspend(i/25));
   const done=ctx.startRendering();
   for(let i=0;i<stops.length;i++){
    await stops[i];update((i+1)/25);await ctx.resume()
   }
   const samples=(await done).getChannelData(0),levels=[];
   let peak=0;
   for(let i=0;i<seconds;i++){
    let sum=0,h=0,count=0;
    for(let k=i*rate+rate*.54;k<(i+1)*rate;k++){
     const f=samples[k];sum+=f*f;h+=(f-samples[k-1])**2;count++
    }
    levels.push({rms:Math.sqrt(sum/count),treble:Math.sqrt(h/count)})
   }
   const arr=new Uint8Array(44+samples.length*2),view=new DataView(arr.buffer);
   function str(i,s){for(let k=0;k<s.length;k++)arr[i+k]=s.charCodeAt(k)}
   str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data');
   for(const [i,x] of [[4,arr.length-8],[16,16],[24,rate],[28,rate*2],[40,samples.length*2]])view.setUint32(i,x,true);
   for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,x,true);
   let data='';
   for(let k=0;k<samples.length;k++){
    peak=Math.max(peak,Math.abs(samples[k]));view.setInt16(44+2*k,32767*samples[k],true)
   }
   for(let i=0;i<arr.length;i+=16384)data+=String.fromCharCode(...arr.subarray(i,i+16384));
   return {levels,peak,wav:btoa(data)}
  });
  fs.writeFileSync(out+'/driving.wav',Buffer.from(wav,'base64'));
  fs.writeFileSync(out+'/sound.json',JSON.stringify({levels,peak},null,2));
  console.log('Peak',peak);
  for(const n of [5,7,10,11,14,15,16,17,18,19,20,21,22,23])console.log(n,levels[n].rms.toFixed(5),levels[n].treble.toFixed(5));
  assert(Number.isFinite(peak)&&peak>.02&&peak<.97);
  for(const i of [18,20,22]){assert(levels[i].rms<.00005);assert(levels[i+1].rms>.001)}
  assert(levels[10].treble>levels[7].treble);
  assert(levels[15].treble>levels[14].treble*1.4);
  assert(levels[16].treble>levels[17].treble);
  console.log('PASS: cruise, boost, gravel, snow, sand, map, mute and SFX fader')
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
