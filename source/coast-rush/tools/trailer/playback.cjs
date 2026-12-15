// Check both deliverables with the local Edge decoder and all network access disabled.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const targets=['Coast-Rush-1.7.4-Trailer.mp4','output/trailer/Coast-Rush-Share.mp4'];
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const stats=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  const requests=[];
  page.on('request',r=>{if(/^https?:/i.test(r.url()))requests.push(r.url())});
  for(const name of targets){
   await page.goto(pathToFileURL(path.resolve(name)).href,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:10000});
   const sample=await page.evaluate(async()=>{
    const v=document.querySelector('video');
    v.muted=true;v.pause();
    const times=[];
    for(const at of [1.49,15.7,27.3,41.5,53.95,57.5]){
     const seek=new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true}));
     v.currentTime=at;await seek;
     if(Math.abs(v.currentTime-at)>.12)throw Error('Seek failure');
     await v.play();
     await new Promise(resolve=>setTimeout(resolve,255));
     if(v.currentTime<at+.08 || v.error)throw Error('Playback did not advance');
     v.pause();times.push(+v.currentTime.toFixed(3));
    }
    return {duration:v.duration,width:v.videoWidth,height:v.videoHeight,times,frames:v.getVideoPlaybackQuality().totalVideoFrames};
   });
   if(Math.abs(sample.duration-60)>.05||!sample.frames||requests.length)throw Error('Invalid playback');
   stats.push({name,...sample});console.log(stats.at(-1))
  }
  fs.writeFileSync('output/trailer/playback.json',JSON.stringify({stats,requests},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

