// Record deterministic samples from race replays, with the in-game synthesizer rendered offline.
const {chromium}=require('playwright');
const {spawn,execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),{once}=require('node:events');
const {pathToFileURL}=require('node:url');
const dir=path.resolve('output/reel-1.6');fs.mkdirSync(dir,{recursive:true});
const ff=process.env.FFMPEG||'ffmpeg';const fps=30,W=1600,H=900;
// The second field is a distance, so edits to a route do not desync the soundtrack.
const clip=[
 [0,64,1,2.88,.65],[0,234,2,1.92,.72],[0,709,6,1.92,.67],[0,1248,1,2.88,.89],[0,1910,4,1.92,.8],
 [1,126,1,2.88,.69],[1,231,1,1.92,.78],[1,578,6,1.92,.62],[1,978,2,1.92,.75],
 [2,97,1,2.88,.84],[2,581,6,1.92,.65],[2,1247,2,1.92,.72],
 [2,2368,1,2.88,.94],[2,5508,1,2.88,.91],[2,0,0,2.88,1]
];
const seconds=clip.reduce((l,v)=>l+v[3],0);
const src=f=>fs.readFileSync(f,'utf8');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});let enc;
 try{
  const context=await browser.newContext({offline:true,viewport:{width:W,height:H}});
  const page=await context.newPage();page.on('pageerror',e=>console.log(e));
  const payload=`
    import {layout} from './src/viewport.js';import {makeView} from './src/view.js';import {makeRoute} from './src/route.js';import {makeRace,gameStep} from './src/race.js';
    import {tape} from './src/replay.js';import {motors} from './src/data.js';import {clamp} from './src/core.js';import {audio} from './src/music.js';import {logo} from './src/icons.js';
    const prefs={quality:2,book:2,paint:[0,2,4,4,4,7,3,1,5],stripe:Array(9).fill(3),car:0,motion:true,cam:0,music:80,sfx:63};
    const draw=document.getElementById('view');layout();const view=makeView(draw,prefs);const reels=[];
    for(let i=0;i<3;i++){
     const route=makeRoute(i,2);let race=makeRace(route,6+i,'single',1),movie=tape(race),p=race.p,k={gas:true,turn:0};
     for(let f=0;f<30000&&!race.finish;f++){
      if(f%9===0){let d=p.d,cv=route.at(d+p.v*.29).k,next=race.pads[race.nextPad],lane=next&&next.d-d<145?next.x:Math.sign(cv)*1.92;
       k.turn=clamp((cv*p.v*p.v*.217+(lane-p.x)*2.46-p.vy*.36)/((7.18+.099*p.v)*motors[6+i].grip),-1,1);
       k.drift=Math.abs(cv)>.005&&Math.abs(p.x)<5.16;k.nitro=p.energy>3&&Math.abs(cv)<.0037&&p.v>28&&d>255;
      }race.step(gameStep,k);movie.record()
     }reels.push({race,movie});
    }
    window.timeline=list=>list.map(([i,m,lens,dur,speed])=>{
     const r=reels[i].movie;let t=0;while(t<r.length&&r.sample(t).p.d<m)t+=.025;
     if(lens===2||lens===3||lens===6){let left=3.84-t%3.84;if(left<dur*speed+.08)t+=left>1?left-dur*speed-.1:left+.04}
     if(lens===6&&i===2){t=3.84*Math.floor(t/3.84)+.66;if(Math.floor(t/3.84)%2)t+=3.84;}
     return [i,t,lens,dur,speed]
    });
    const poster=new Image();poster.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logo().replaceAll('#ffea41','#b6ffff').replaceAll('#ffcb16','#59f5fa').replaceAll('#ff9b09','#1cb8ed').replace('viewBox=','width="690" height="342" viewBox='));
    const c=document.createElement('canvas');c.width=${W};c.height=${H};const ctx=c.getContext('2d');
    window.camera=async (i,menu)=>{await poster.decode();prefs.car=6+i;await view.prepare(i,menu,menu?null:reels[i].race);return reels[i].movie.length};
    window.shoot=(i,st,lens,offset,speed,first)=>{
     let {movie}=reels[i],t=Math.min(movie.length,st+offset*speed);if(lens)view.film(t,1/${fps}*speed,movie.sample(t),lens,first);else view.draw(4+offset,first?1:1/${fps},null,'home');
     ctx.drawImage(draw,0,0);if(!lens){ctx.save();ctx.scale(1.25,1.25);let grad=ctx.createLinearGradient(0,0,740,0);grad.addColorStop(0,'#08133164');grad.addColorStop(1,'#08133100');ctx.fillStyle=grad;ctx.fillRect(0,0,760,720);ctx.shadowBlur=16;ctx.shadowColor='#10152a99';ctx.shadowOffsetY=10;ctx.drawImage(poster,45,141,525,261);ctx.restore()}
     return c.toDataURL('image/jpeg',.956).split(',')[1]
    };
    window.soundtrack=async(list,seconds)=>{let off=new OfflineAudioContext(1,Math.ceil(44100*seconds),44100);let music=audio(prefs,off);music.awake();music.select(0);
     const chunks=[];let base=0;for(const [i,st,lens,dur,speed] of list){chunks.push({i,st,lens,dur,speed,base});base+=dur}
     function step(t){let seg=chunks.filter(c=>c.base<=t).at(-1);let r=reels[seg.i].movie.sample(seg.st+(t-seg.base)*seg.speed);music.update(r,!!seg.lens,{gas:true})}
     step(0);let waits=[];for(let i=1;i<Math.floor(seconds*30);i++){let t=i/30;waits.push(off.suspend(t).then(()=>{step(t);return off.resume()}))}
     let sound=await off.startRendering();await Promise.all(waits);let samples=sound.getChannelData(0),pcm=new Int16Array(samples.length);let peak=samples.reduce((v,x)=>Math.max(Math.abs(x),v),0);if(peak<.02)throw Error('Empty soundtrack');for(let i=0;i<pcm.length;i++)pcm[i]=Math.round(28400*samples[i]/peak);let bytes=new Uint8Array(pcm.buffer);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192));return btoa(s)
    };
  `;
  let js=require('esbuild').buildSync({stdin:{contents:payload,resolveDir:process.cwd()},bundle:true,write:false,minify:true,define:{__ICONS__:'{}',__STREAM__:JSON.stringify(require('esbuild').buildSync({entryPoints:['src/stream.js'],bundle:true,minify:true,write:false}).outputFiles[0].text)}}).outputFiles[0].text;
  for(let i=0;i<3;i++)js=js.replaceAll(`__SKY${i}__`,JSON.stringify('data:image/webp;base64,'+fs.readFileSync(`art/sky${i}.webp`).toString('base64')));
  for(let i=0;i<2;i++)js=js.replaceAll(`__GROVE${i}__`,JSON.stringify('data:image/webp;base64,'+fs.readFileSync(`art/grove${i}.webp`).toString('base64')));
  for(let i=0;i<3;i++)js=js.replaceAll('__WILD'+i+'__',JSON.stringify('data:image/webp;base64,'+fs.readFileSync('art/wild'+i+'.webp').toString('base64')));
  js=js.replaceAll('__SPRAYS__',JSON.stringify('data:image/webp;base64,'+fs.readFileSync('art/sprays.webp').toString('base64')));
  js=js.replaceAll('__BOTANY__',JSON.stringify('data:image/webp;base64,'+fs.readFileSync('art/botany.webp').toString('base64')));
  const temp=path.join(dir,'record.html');fs.writeFileSync(temp,'<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style><canvas id="view"></canvas><script>'+js.replaceAll('</script','<\\/script')+'</script>');
  await page.goto(pathToFileURL(temp).href);clip.splice(0,clip.length,...await page.evaluate(list=>window.timeline(list),clip));let sound=await page.evaluate(([l,s])=>window.soundtrack(l,s),[clip,seconds]);fs.writeFileSync(path.join(dir,'mix.pcm'),Buffer.from(sound,'base64'));
  enc=spawn(ff,['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-f','s16le','-ar','44100','-ac','1','-i',path.join(dir,'mix.pcm'),'-vf',`format=yuv420p,fade=in:0:6,fade=out:${Math.floor((seconds-.52)*fps)}:15`,'-af',`afade=t=out:st=${seconds-1.3}:d=1.3`,'-c:v','libx264','-threads','6','-preset','fast','-crf','20','-c:a','aac','-b:a','160k','-movflags','+faststart','Coast-Rush-1.6.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(enc,'exit');let last=-1,total=0;
  for(let j=0;j<clip.length;j++){
   let [i,st,lens,dur,rate]=clip[j];if(i!==last||!lens){let len=await page.evaluate(([idx,m])=>window.camera(idx,m),[i,!lens]);if(st>len-2.1)st=len-2.1;last=i;console.log('track',i,'length',len)}
   const target=Math.round(clip.slice(0,j+1).reduce((a,v)=>a+v[3],0)*fps),count=target-total;
   for(let f=0;f<count;f++){const buf=Buffer.from(await page.evaluate(args=>window.shoot(...args),[i,st,lens,f/fps,rate,!f]),'base64');if(f===Math.floor(count/2))fs.writeFileSync(path.join(dir,`shot${String(j).padStart(2,'0')}.jpg`),buf);if(!enc.stdin.write(buf))await once(enc.stdin,'drain');total++}
  }
  enc.stdin.end();let [code]=await done;if(code!==0)throw Error('Encoder returned '+code);console.log('frames',total,'duration',seconds);
  execFileSync(ff,['-loglevel','error','-y','-i',path.join(dir,'shot%02d.jpg'),'-vf','scale=416:234,tile=3x5','-frames:v','1',path.join(dir,'shots.jpg')],{windowsHide:true});
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
