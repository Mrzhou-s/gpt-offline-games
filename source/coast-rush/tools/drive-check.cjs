// Run against the local QA build. CDP handles several simultaneous, real
// browser touch contacts including sliding and asynchronous touch-end.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const dir='output/playwright/v175';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({offline:true,viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const errors=[],cdp=await p.context().newCDPSession(p);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error'||/INVALID_|feedback loop/i.test(m.text()))errors.push(m.text().slice(0,900))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const ready=()=>p.waitForFunction(()=>window.qa&&!qa.g.busy);
 const go=async cmd=>{await p.locator('[data-do="'+cmd+'"]:visible').first().tap();await ready()};
 const tour=cmd=>go('tour:'+cmd);
 const shoot=async name=>{await p.waitForTimeout(180);await p.screenshot({path:dir+'/'+name+'.jpg',quality:95})};
 const pad=async(name,id)=>{
  const box=await p.locator('[data-pad='+name+']').boundingBox();
  assert(box&&box.height>42&&box.width>42,'hit area '+name);
  return {x:box.x+box.width/2,y:box.y+box.height/2,id}
 };
 const read=()=>p.evaluate(()=>qa.inputs());
 const check=async want=>{
  const got=await read();
  for(const [k,v] of Object.entries(want))assert.equal(k==='turn'?Math.sign(got.turn):got[k],v,JSON.stringify({got,want}));
 };
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const press=(...t)=>touch('touchStart',...t),move=(...t)=>touch('touchMove',...t),lift=(...t)=>touch('touchEnd',...t);
 const released={manual:false,turn:0,brake:false,nitro:false,drift:false};
 async function drive(race,arrows=false){
  const gas=await pad('gas',1),left=await pad('left',2),right=await pad('right',2),brake=await pad('brake',3);
  const drift=await pad('drift',4),nitro=await pad('nitro',5);
  await press(gas);await press(gas,left);await check({manual:true,turn:-1});
  if(arrows)assert.equal((await read()).turn,-1);
  else assert(Math.abs((await read()).turn)<1);
  await move(gas,right);await check({manual:true,turn:1});
  await press(gas,right,brake,drift,nitro);
  await check({manual:true,turn:1,brake:true,drift:true,nitro:true});
  await shoot((race?'race':'tour')+(arrows?'-arrows':'-wheel'));
  await lift(brake);await check({manual:true,turn:1,brake:false,drift:true,nitro:true});
  await lift(right);await check({manual:true,turn:0,nitro:true,drift:true});
  await lift(nitro);await check({manual:true,drift:true,nitro:false});
  await lift(drift);await check({manual:true,drift:false});
  await lift();await check(released);
  await press(gas);await move({...nitro,id:1});await check({manual:true,nitro:true});
  await move(gas);await check({manual:true,nitro:false});
  await move({...drift,id:1});await check({manual:true,drift:true});
  await lift();await check(released);
  const twin={...gas,id:6,x:gas.x+5};
  await press(gas,twin);await lift(gas);await check({manual:true});
  await touch('touchCancel');await check(released);
  await press(gas,left);await lift(gas);await check({manual:false,turn:-1});
  await lift();await check(released);
  console.log('5 contacts + individual releases, sweep, cancel, shared gas',race?'race':'roam',arrows?'arrows':'wheel')
 }
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'output/v175/qa.html')).href);await ready();
 await go('settings');await go('auto:0');await go('steering:0');await go('back');
 await go('roam');await drive(false);
 const gas=await pad('gas',1);await press(gas);
 await p.setViewportSize({width:844,height:375});await p.waitForTimeout(110);await check({manual:true});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(110);await check(released);await lift();
 await drive(false);await p.setViewportSize({width:844,height:390});await shoot('tour');
 await tour('map');await shoot('map');
 const position=()=>p.evaluate(()=>{
  const board=document.getElementById('w-board').getBoundingClientRect(),marker=document.getElementById('w-position'),b=marker.getBoundingClientRect();
  const {p}=qa.g.tour.t,angle=new DOMMatrix(getComputedStyle(marker).transform);
  return {x:b.x+b.width/2-board.x-board.width*(.5+p.x/8500),z:b.y+b.height/2-board.y-board.height*(.5+p.z/8500),a:Math.cos(p.yaw)-angle.a,b:Math.sin(p.yaw)-angle.b}
 });
 for(const layout of [[844,390],[568,320],[1280,720]]){
  await p.setViewportSize({width:layout[0],height:layout[1]});await p.waitForTimeout(110);
  const v=await position();assert(Math.hypot(v.x,v.z)<.06&&Math.hypot(v.a,v.b)<1e-5,JSON.stringify(v));
  await shoot('map-'+layout[0]);await tour('showCar');await shoot('studio-'+layout[0]);await tour('showCar')
 }
 await p.setViewportSize({width:844,height:390});await tour('carNext');
 const hashes=new Set(),stats=[];
 for(let i=0;i<9;i++){
  await tour('carPick:'+i);
  const img=await p.evaluate(()=>{
   const c=document.querySelector('.w-stand canvas'),rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   let hash=0,count=0,x0=1e3,x1=0,y0=1e3,y1=0;
   for(let k=0;k<rgba.length;k+=4)if(rgba[k+3]>196){
    const x=k/4%c.width,y=Math.floor(k/4/c.width);
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    count++;hash=Math.imul(31,hash)+rgba[k]
   }
   return {hash,count,x0,x1,y0,y1,id:qa.g.tour.t.car,saved:JSON.parse(localStorage.getItem('coastrush-roam-1')).car}
  });
  assert.equal(img.id,i);assert.equal(img.saved,i);assert(img.count>30000);
  hashes.add(img.hash);stats.push(img);
  await shoot('car-'+i);
 }
 assert.equal(hashes.size,9);console.log('nine cars',stats);
 await tour('reverseView');await shoot('rear');await tour('carPrev');await tour('drive');
 await p.waitForFunction(()=>qa.g.tour.t.mode==='drive');
 // Dry verge, well away from the current navigation route.
 await p.evaluate(()=>{const t=qa.g.tour.t;t.p.x-=51;t.p.z+=37;t.p.yaw=-1.27;t.locate()});
 await tour('map');const diff=await position();console.log('projected error',diff);assert(Math.hypot(diff.x,diff.z)<.06);
 await tour('pick:12');await tour('nav');await tour('map');
 const start=await p.evaluate(()=>({...qa.g.tour.t.p}));
 const {nearestRoad,distance,angleDiff}=await import('../src/roam/atlas.js');
 const {flood}=await import('../src/roam/trip.js');
 assert(!flood(start.x,start.z));
 const expected=nearestRoad(start);
 await tour('locate');await shoot('local');
 const local=await p.evaluate(()=>{
  const map=document.getElementById('w-board').getBoundingClientRect(),car=document.getElementById('w-position').getBoundingClientRect();
  return {dx:car.x+car.width/2-map.x-map.width/2,dz:car.y+car.height/2-map.y-map.height/2}
 });
 assert(Math.hypot(local.dx,local.dz)<.06);
 await tour('locate');await tour('locate');await tour('rescue');
 const parked=await p.evaluate(()=>JSON.parse(localStorage.getItem('coastrush-roam-1')).location);
 assert(distance(expected,parked)<.001&&Math.abs(angleDiff(parked.yaw,expected.yaw))<.00001);
 await p.waitForFunction(()=>qa.g.tour.t.mode==='drive');
 console.log('local map centre',local,'recovery distance',expected.gap,'error',distance(expected,parked));
 await tour('rescue');await p.keyboard.press('r');
 const recovered=await p.evaluate(()=>{const {t}=qa.g.tour;return {goal:t.goal.id,d:Math.hypot(t.p.x-t.route[0].x,t.p.z-t.route[0].z),v:t.p.v}});
 assert(recovered.goal===12&&recovered.d<.001&&!recovered.v);await tour('map');await shoot('recovered');
 await tour('leave');await go('choose');await go('begin');await drive(true);
 await go('pause');await go('settings');await go('steering:1');await go('back');await go('resume');
 await drive(true,true);await shoot('race-manual');
 await press(await pad('gas',1),await pad('right',2));
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await check(released);await lift();
 await go('quit');await go('back');await go('settings');await go('auto:1');await go('back');
 await go('choose');await go('begin');
 await p.locator('.auto-drive [data-pad=gas]:visible').waitFor();await shoot('launch');
 await p.waitForFunction(()=>qa.g.race.count<=0);await p.locator('.auto-drive [data-pad=gas]').waitFor({state:'hidden'});
 const steer=await pad('left',1),brake=await pad('brake',2),drift=await pad('drift',3),nitro=await pad('nitro',4);
 await press(steer,brake,drift,nitro);await check({gas:true,turn:-1,brake:true,drift:true,nitro:true});
 await lift(brake);await check({gas:true,turn:-1,brake:false,drift:true,nitro:true});await lift();
 await shoot('auto-gas');await check(released);assert.deepEqual(errors,[]);
 console.log('PASS, offline, rotation, pause, recovery, previews, manual + automatic')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
