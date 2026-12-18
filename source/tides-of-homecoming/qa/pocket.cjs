// Fresh start without a keyboard, imported progress, boosted clock, teleport or helper boat.
// Reads on-screen instruments to steer; the save is read only at checkpoints.
const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const visitors=process.argv.includes('--visitors');
const file='index.html',dir='output/playwright/tides/'+(visitors?'visitors':'pocket')+'/';
const hash=()=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const log={hash:hash(),events:[],errors:[]};
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const ctx=await b.newContext({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true,deviceScaleFactor:2});
 const p=await ctx.newPage();
 const input=await ctx.newCDPSession(p);
 p.on('pageerror',e=>log.errors.push(e.message));
 p.on('request',r=>{if(/^https?:/i.test(r.url()))log.errors.push('Remote request');});
 p.setDefaultTimeout(8000);
 const wait=ms=>p.waitForTimeout(ms);
 const latest=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sunset-pier.homecoming.v1')));
 const finger=(type,x=0,y=0)=>input.send('Input.dispatchTouchEvent',
  {type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1,radiusX:3,radiusY:3,force:.53}]});
 const tap=async s=>{
   const scope=await p.locator('dialog[open]').count()?'dialog[open] ':'';
   await p.locator(scope+s+':visible').first().tap();
 };
 const act=(name,id)=>tap('[data-act="'+name+'"]'+(id==null?'':'[data-id="'+id+'"]'));
 const open=name=>tap('[data-show="'+name+'"]');
 const boot=async()=>{await p.locator('#boot').waitFor({state:'hidden',timeout:18000});await wait(510)};
 let start=Date.now();
 const snap=async name=>{
  await wait(255);
  const data=await latest();
  const row={name,time:Math.round((Date.now()-start)/100)/10,coins:data?.coins||0,
    stock:data?.sea.hold.length||0,distance:Math.round(data?.sea.miles||0),hull:data?.sea.hull??100};
  await p.screenshot({path:dir+name+'.png'});
  log.events.push(row);console.log(name,row.time.toFixed(1),row.coins,row.stock,row.distance,row.hull);
  return data;
 };
 const go=async target=>{
  const end=Date.now()+36000;
  const read=()=>p.evaluate(()=>{
    const dock=document.querySelector('#docking');
    const line=document.querySelector('#headingTape').getContext('2d').getImageData(0,54,592,1).data;
    let n=0,w=0;for(let i=0;i<line.length;i+=4)if(line[i]>213&&line[i+1]>170&&line[i+1]<238&&line[i+2]<156&&line[i+3]>150){n+=i/4;w++}
    return {a:(w?n/w+.5-296:0)/3.9,dock:dock.hidden?'':dock.innerText,clue:document.querySelector('#courseHint').innerText};
  });
  let pressed=false,last=null;
  try{
   while(Date.now()<end){
    last=await read();
    if(last.dock.includes(target))return;
    const angle=last.a,x=195+Math.max(-141,Math.min(141,angle*3.6));
    await finger(pressed?'Move':'Start',x,433);pressed=true;
    await wait(95);
   }
   throw Error('Could not reach '+target+' '+JSON.stringify(last));
  }finally{
   if(pressed)await finger('End');
   console.log('Berth',last);
  }
 };
 const label=()=>p.locator('#action').getAttribute('aria-label');
 const waitLabel=async name=>p.waitForFunction(n=>document.querySelector('#action').getAttribute('aria-label')===n,name,{timeout:13600});
 async function catchOne(){
  await tap('#action');await waitLabel('提竿');await wait(155);
  const r=await p.locator('#action').boundingBox();
  const x=r.x+r.width/2,y=r.y+r.height/2;
  await finger('Start',x,y);
  let pull=true,n=0;
  try{
   for(let i=0;i<190;i++){
    await wait(118);
    const title=await label();
    if(title!=='收线'&&title!=='松开')break;
    const line=await p.locator('#needle').evaluate(el=>parseFloat(el.style.left));
    if(pull&&line>=66){await finger('End');pull=false;n++}
    if(!pull&&line<=39){await finger('Start',x,y);pull=true}
   }
  }finally{if(pull)await finger('End')}
  console.log('Tension releases',n);
  await wait(450);
 }
 try{
  log.engine=b.version();
  await p.goto(pathToFileURL(resolve(file)).href);await boot();
  start=Date.now();assert.equal((await snap('start'))?.total||0,0);
  await open('seaMenu');await open('seaHelp');await snap('manual');
  await tap('#dismiss');await open('seaMenu');await act('nearPort');await wait(340);
  await go('红帆港');await tap('#docking');await snap('port');
  await act('quay');await wait(600);
  // The first attempt deliberately lifts the float on an early nibble.
  await tap('#action');await waitLabel('等待');await wait(180);await tap('#action');
  const loss=await snap('early');assert.equal(loss.sea.hold.length,0);
  await wait(1610);
  let fish;
  for(let i=0;i<4;i++){
   await catchOne();fish=await snap('catch'+i);
   if(fish.sea.hold.length)break;
   await wait(1500);
  }
  assert.equal(fish.sea.hold.length,1);assert.equal(fish.coins,0);assert(!fish.relax);
  await tap('#resumeSea');await wait(520);await tap('#docking');await open('hold');await snap('live');
  if(visitors){
   // A second run, with a different use for the same first catch, in real time.
   const button=p.locator('dialog[open] [data-act=collect]');
   const id=fish.sea.hold[0].id;
   await act('showFish',0);const exhibited=await snap('exhibited');
   assert.equal(exhibited.coins,0);assert.equal(exhibited.sea.hold.length,0);
   assert.equal(exhibited.sea.exhibits[id],1);assert(await button.isDisabled());
   assert.match(await p.locator('dialog[open]').innerText(),/每 90 秒 6 金币/);
   assert(exhibited.sea.visitorTime<40);
   const enter=async()=>{
    await act('intro',3);await act('start',3);await wait(1000);
    await p.touchscreen.tap(191,263);await wait(1150);
   };
   await enter();await snap('feeding');await wait(38000);
   await act('galleryHome');await snap('notYet');assert(await button.isDisabled());
   await enter();await wait(49000);await snap('school');
   await act('galleryHome');
   for(let n=0;n<4&&await button.isDisabled();n++){
    await enter();await wait(10000);await act('galleryHome');
   }
   assert(await button.isEnabled());await snap('firstTicket');
   await act('collect');const paid=await snap('paid');
   assert(await button.isDisabled());assert.equal(paid.coins,6);assert.equal(paid.sea.tickets,0);
   const active=paid.sea.clock-480;
   assert(active>=90&&active<180);
   assert(Math.abs(paid.sea.visitorTime-(active-90))<.01);
   await tap('#dismiss');await wait(530);await tap('#docking');await open('inn');await act('rest',7);
   const dawn=await snap('dawn');
   assert(dawn.sea.clock-paid.sea.clock>270);assert.equal(dawn.sea.tickets,0);
   assert(Math.abs(dawn.sea.visitorTime-paid.sea.visitorTime)<6);
   await p.reload();await boot();await tap('#docking');await open('aquarium');
   const again=await snap('reopen');
   assert.equal(again.coins,6);assert.equal(again.sea.exhibits[id],1);assert.equal(again.sea.tickets,0);
   assert(await button.isDisabled());assert.equal(hash(),log.hash);assert.deepEqual(log.errors,[]);
   Object.assign(log,{active,first:exhibited.sea.visitorTime,after:paid.sea.visitorTime,
    rested:dawn.sea.clock-paid.sea.clock,afterRest:dawn.sea.visitorTime,passed:true});
   console.log('OK touch only · first exhibition 0 → 6, no double claim or free overnight tickets',active,log.rested);
   return;
  }
  await act('sellFish',0);const trade=await snap('trade');
  assert.equal(trade.sea.hold.length,0);assert(trade.coins>0);
  await tap('#dismiss');await open('seaMenu');await open('seaBook');
  await act('course',0);await wait(410);await go('破浪堤');await tap('#docking');
  const turn=async(i)=>{
   const [x,y]=await p.evaluate(i=>{
    const top=document.querySelector('.valveInfo').getBoundingClientRect().bottom+7;
    const bot=document.querySelector('.lockButtons').getBoundingClientRect().top-12;
    const w=Math.min(bot-top,innerWidth*.92,innerHeight*.788,684);
    return [innerWidth*.5+(i%3-1)*w/3,(top+bot)*.5+(Math.floor(i/3)-1)*w/3];
   },i);
   await p.touchscreen.tap(x,y);await wait(415);
  };
  await act('gateHint');await snap('clue');
  await act('turnWay');await turn(1);
  await act('turnWay');await turn(2);
  await act('turnWay');await turn(3);
  await act('turnWay');await turn(4);await turn(4);
  await snap('partial');
  await act('turnWay');await turn(7);await snap('full');await act('gatePass');
  await p.locator('#fork').waitFor({state:'visible',timeout:13000});
  const earned=await snap('lights');
  assert.equal(earned.sea.open,1);assert.equal(earned.sea.perfect,1);
  assert.equal(earned.coins-trade.coins,180);assert(earned.sea.starLocks[0]<3);
  await open('seaMenu');await act('nearPort');await wait(440);
  await go('红帆港');await tap('#docking');await open('seaStore');await act('refit',0);
  const paid=await snap('upgrade');
  assert.equal(paid.sea.levels[0],1);assert.equal(paid.coins,earned.coins-125);assert(paid.coins>0);
  assert(paid.sea.miles>=85);
  log.seconds=(Date.now()-start)/1000;
  await p.reload();await boot();
  const again=await snap('restored');
  assert.equal(again.coins,paid.coins);assert.equal(again.sea.levels[0],1);
  assert.equal(again.sea.open,1);assert.equal(hash(),log.hash);assert.deepEqual(log.errors,[]);
  console.log('OK touch only · first profit, fitted sail and retained progress');
  log.passed=true;
 }catch(e){
   console.error((await p.locator('body').innerText()).slice(0,300));
   await snap('unexpected');
   throw e;
 }finally{
  fs.writeFileSync(dir+'run.json',JSON.stringify(log,null,2));await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
