// Verify the field guide, game and Git LFS trailer without remote content.
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const target='output/playwright/tides/guide/';
fs.mkdirSync(target,{recursive:true});
const url=file=>pathToFileURL(path.resolve(file)).href;
const game='index.html';
const trailer='../../MV/归潮航记.mp4';
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(game)).digest('hex');
const data={hash,results:[],errors:[]};
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  for(const [width,height] of [[1366,768],[1536,864],[390,844]]){
   const mobile=width<600;
   const ctx=await b.newContext({offline:true,viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
   const p=await ctx.newPage();
   p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(0,170))});
   p.on('pageerror',e=>data.errors.push(e.message));
   p.on('request',r=>{if(/^https?:/i.test(r.url()))data.errors.push('Remote URL')});
   p.setDefaultTimeout(13000);
   await p.goto(url('航海手册.html'));
   const click=sel=>p.locator(sel).first()[mobile?'tap':'click']();
   const snap=s=>p.screenshot({path:target+width+'-'+s+'.png'});
   const pictures=await p.evaluate(async()=>{
    const imgs=[...document.querySelectorAll('main img')];
    for(const i of imgs)i.loading='eager';
    await Promise.all(imgs.map(i=>i.decode()));await document.fonts.ready;
    return imgs.map(m=>m.naturalWidth);
   });
   assert.equal(pictures.length,15);
   assert(pictures.every(n=>n>=600));
   assert.equal(await p.locator('meta[name=game-sha256]').getAttribute('content'),hash);
   assert.equal(await p.locator('nav a').first().evaluate(el=>el.href),url(trailer));
   await snap('start');
   for(const value of [100,0,50]){
    await click('[data-pos="'+value+'"]');
    assert.equal(await p.locator('.pair').evaluate(el=>getComputedStyle(el).getPropertyValue('--pos')),value+'%');
   }
   await p.locator('.compare').evaluate(el=>el.scrollIntoView({block:'center'}));await snap('split');
   const r=await p.locator('.pair').boundingBox();
   if(mobile)await p.touchscreen.tap(r.x+r.width*.27,r.y+r.height*.4);
   else await p.mouse.click(r.x+r.width*.27,r.y+r.height*.4);
   assert(Math.abs(Number(await p.locator('.pair input').inputValue())-27)<5);
   const y=r.y+r.height/2;
   if(mobile){
    const c=await ctx.newCDPSession(p);
    for(let i=0;i<=10;i++){
     const x=r.x+r.width*(.27+.047*i);
     await c.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]});
    }
    await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await c.detach();
   }else{
    await p.mouse.move(r.x+r.width*.27,y);await p.mouse.down();
    await p.mouse.move(r.x+r.width*.74,y,{steps:10});await p.mouse.up();
   }
   const drag=Number(await p.locator('.pair input').inputValue());
   assert(Math.abs(drag-74)<6,'Slider drag: '+drag);
   assert.equal(await p.locator('.pair').evaluate(el=>getComputedStyle(el).getPropertyValue('--pos')),drag+'%');
   await click('.phones button');
   const box=await p.locator('dialog[open] img').boundingBox();
   assert(box.width<=width&&box.height<=height);await click('dialog button');
   await p.locator('.phones').evaluate(el=>el.scrollIntoView({block:'center'}));await snap('route');
   await click('.card button');await snap('photo');await click('dialog button');
   await click('a[href="#sight"]');
   assert(await p.locator('#sight').evaluate(e=>e.open));
   await p.locator('.signals').evaluate(el=>el.scrollIntoView({block:'center'}));await snap('signals');
   await click('.signals button');await p.locator('dialog[open]').waitFor();await click('dialog button');
   await p.locator('details').evaluateAll(items=>items.forEach(el=>el.open=true));
   await p.locator('table').evaluate(el=>el.scrollIntoView({block:'center'}));await snap('music');
   const violations=await p.evaluate(()=>[...document.querySelectorAll('header,footer,section,nav,nav a,.switch,table,td,th,h1,h2,h3,button,p,article,figcaption,summary')].filter(el=>{
    const z=el.getBoundingClientRect();return z.width>0&&(z.left< -1||z.right>innerWidth+1||el.scrollWidth>el.clientWidth+2)
   }).map(e=>[e.tagName,e.textContent.slice(0,18)]));
   assert.deepEqual(violations,[]);
   await click('.linerLink');
   await p.locator('.wakefire').evaluate(el=>el.scrollIntoView({block:'center'}));
   const sounds=await p.evaluate(()=>[...document.querySelectorAll('audio')].map(el=>({duration:el.duration,paused:el.paused})));
   assert(sounds.length===2&&sounds.every(q=>q.paused));
   assert(Math.abs(sounds[0].duration-26.029)<.09&&Math.abs(sounds[1].duration-20.899)<.09);
   await click('.wakefire .listen');
   await p.waitForFunction(()=>document.querySelector('.wakefire audio').currentTime>.3);
   assert.equal(await p.locator('.wakefire .timing span').innerText(),'3 + 2');
   const bar=await p.locator('.wakefire .seek').boundingBox();
   if(mobile)await p.touchscreen.tap(bar.x+bar.width*.58,bar.y+19);
   else await p.mouse.click(bar.x+bar.width*.58,bar.y+19);
   await p.waitForFunction(()=>document.querySelector('.wakefire .timing span').innerText==='2 + 3');
   assert.equal(await p.locator('.wakefire .now').count(),1);
   await snap('fire');
   await p.locator('.letter').evaluate(el=>el.scrollIntoView({block:'center'}));
   await click('.letter .listen');
   await p.waitForFunction(()=>document.querySelector('.letter audio').currentTime>.4);
   assert(await p.locator('.wakefire audio').evaluate(a=>a.paused&&a.currentTime>12));
   assert.equal(await p.locator('.letter .timing span').innerText(),'3 + 3');
   assert.equal(await p.locator('.letter .now').count(),1);
   await snap('letter');await click('.letter .listen');
   assert(await p.locator('.letter audio').evaluate(a=>a.paused));
   await click('.letter .still');await p.locator('dialog[open]').waitFor();await click('dialog button');
   await p.locator('nav').evaluate(el=>el.scrollIntoView());
   await click('nav a');
   await p.waitForURL(url(trailer));
   await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2);
   const clip=await p.locator('video').evaluate(async v=>{
    v.muted=true;await v.play();
    return [v.videoWidth,v.videoHeight,v.duration];
   });
   assert(clip[0]===2560&&clip[1]===1080&&Math.abs(clip[2]-116)<.04);
   const video=p.locator('video');
   for(const time of [1.5,46.3,57.1,64.5,87.5,104,114.3]){
    await video.evaluate((v,time)=>{v.currentTime=time},time);
    await p.waitForFunction(t=>{
     const player=document.querySelector('video');
     return !player.seeking&&player.readyState>=2&&player.currentTime>t+.24;
    },time);
    if(width===1536)await snap('trailer-'+time);
   }
   assert(await video.evaluate(v=>v.webkitDecodedFrameCount>0&&v.webkitAudioDecodedByteCount>0));
   await p.goBack();await p.locator('nav .play').waitFor();
   await click('nav .play');await p.locator('#helmSwitch').waitFor({timeout:22000});
   assert.equal(p.url(),url(game));
   data.results.push({width,height,photos:pictures.length,drag,clip,sounds,violations});console.log('OK',width);
   await ctx.close();
  }
  assert.deepEqual(data.errors,[]);
 }finally{
  fs.writeFileSync(target+'audit.json',JSON.stringify(data,null,2));await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
