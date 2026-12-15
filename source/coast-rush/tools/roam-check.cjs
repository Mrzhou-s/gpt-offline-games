const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[3]||'output/v17/release');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 for(const mobile of [false,true]){
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,viewport:mobile?{width:390,height:844}:{width:1440,height:810}});
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const $=cmd=>p.locator('[data-do="'+cmd+'"]:visible').first();
  const click=async cmd=>mobile?await $(cmd).tap():await $(cmd).click();
  const go=cmd=>click('tour:'+cmd);
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('coastrush-roam-1')));
  const shot=async name=>{await p.waitForTimeout(220);await p.screenshot({path:path.join(dir,(mobile?'m':'d')+name+'.jpg'),quality:95,scale:'css'})};
  const pixels=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>{
   const c=document.createElement('canvas');c.width=128;c.height=72;
   const ctx=c.getContext('2d'),v=document.getElementById('view');ctx.drawImage(v,0,0,128,72);
   const a=ctx.getImageData(0,0,128,72).data;let hash=0,sum=0;
   for(let i=0;i<a.length;i+=4){hash=Math.imul(31,hash)+a[i];sum+=a[i]+a[i+1]+a[i+2]}
   ok([sum/(128*72*3),hash,v.width/v.height])
  })));
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await $('roam').waitFor();await p.waitForTimeout(870);await shot('home');
  await click('settings');await click('quality:1');await click('back');
  const racing=await p.evaluate(()=>localStorage.getItem('coastrush-v2'));
  await click('roam');await $('tour:map').waitFor();await shot('entry');
  assert.equal(await p.locator('#ride,#rank,#time').count(),0);
  const start=await pixels();assert(start[0]>18&&start[2]>1);
  if(mobile){
   const cdp=await p.context().newCDPSession(p);
   const a=await p.locator('[data-pad=gas]').boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2}]});
   await p.waitForTimeout(1230);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await p.keyboard.down('w');await p.waitForTimeout(1340);await p.keyboard.up('w')
  }
  assert.notEqual(start[1],(await pixels())[1]);assert(Number(await p.locator('#w-speed b').innerText())>0);
  await go('map');await shot('chart');assert.equal(await p.locator('.w-pin').count(),18);
  await go('pick:4');await go('carNext');await shot('route');
  await go('auto');await p.locator('#w-goal b').waitFor();await p.waitForTimeout(1190);
  await shot('autopilot');
  if(mobile)await p.setViewportSize({width:844,height:390});
  await p.keyboard.down('d');await p.waitForTimeout(320);await p.keyboard.up('d');
  assert.match(await p.locator('#w-goal').innerText(),/导航/);
  await go('cancel');await go('map');await go('pick:4');await go('jump');
  await $('tour:camera').waitFor();await shot('snow');
  assert.match(await p.locator('#w-title').innerText(),/极光雪岭/);
  await go('camera');await go('higher');await go('zoom');await shot('photo');
  for(let n=0;n<2;n++){
   if(n===1)await go('carVis');
   const download=p.waitForEvent('download');await go('capture');
   const file=path.join(dir,(mobile?'m':'d')+'-capture'+n+'.png');
   await (await download).saveAs(file);const arr=fs.readFileSync(file);
   assert(arr.length>45000);assert(arr.readUInt32BE(16)>arr.readUInt32BE(20))
  }
  await go('clean');await p.locator('.cameraMode.clean').waitFor();await p.mouse.click(320,160);
  await go('back');await go('map');await shot('stamp');await go('leave');await $('roam').waitFor();
  const data=await state();assert(data.stamps.includes(4)&&data.visited.includes(8)&&data.odometer>2);
  assert.equal(await p.evaluate(()=>localStorage.getItem('coastrush-v2')),racing);
  await p.reload();await $('roam').waitFor();await click('roam');await $('tour:map').waitFor();
  assert.match(await p.locator('#w-title').innerText(),/极光雪岭/);
  if(mobile){await p.setViewportSize({width:568,height:320});await go('map');await shot('small');await go('back')}
  await go('leave');await $('choose').waitFor();await click('choose');await click('begin');
  await p.locator('#ride').waitFor();await shot('race');assert.deepEqual(errors,[]);
  console.log('PASS',mobile?'mobile':'desktop',start[0].toFixed(1),data);
  await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
