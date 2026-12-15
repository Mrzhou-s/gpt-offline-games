// Run with an isolated browser context, never the player's browser profile.
// Drive the release build solely through its ordinary controls and saved data.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const key='coastrush-roam-1',dir=process.argv[3]||'output/v175/restore';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const {spots,sample,closest,nearestRoad,angleDiff,nodes,roads,TILE,WORLD,distance}=await import('../src/roam/atlas.js');
 const {makeTile}=await import('../src/roam/land.js');
 const {contacts}=await import('../src/roam/contact.js');
 const {groundHeight}=await import('../src/roam/trip.js');
 const world=contacts(groundHeight);
 const loaded=new Set();
 function tiles(s){
  const solid=[];
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const u=Math.floor(s.x/TILE)+i,v=Math.floor(s.z/TILE)+j,key=u+','+v;
   if(loaded.has(key))continue;
   const t=makeTile(u,v);
   loaded.add(key);world.add(key,t.solid);solid.push(...t.solid);
  }
  return solid
 }
 const lights=tiles(spots[14]).filter(([x,z,w])=>{
  const n=closest(x,z);
  return w===.37&&n?.edge===spots[14].edge&&Math.abs(n.d-334)<28&&groundHeight(x,z)>5
 });
 const [x,z]=lights.find(([x,z])=>!world.blocked(x,z+2.78,0,1)&&world.blocked(x,z+2.78,0,2));
 const lamp={x,z,yaw:0},parked={x,z:z+2.78,yaw:0};
 const p=sample(spots[7].edge,927),yaw=p.yaw+Math.PI/2;
 const field={x:p.x+13*Math.sin(yaw),z:p.z-13*Math.cos(yaw),yaw};
 tiles(field);
 assert(!world.blocked(field.x,field.z,yaw,5)&&closest(field.x,field.z).gap>12);
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}}),errors=[];
  page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const btn=cmd=>page.locator('[data-do="'+cmd+'"]:visible').first();
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await btn('roam').waitFor();
  assert.equal(await page.evaluate(()=>typeof window.qa),'undefined');
  const book=await page.evaluate(()=>localStorage.getItem('coastrush-v2'));
  async function run(tag,location,car,move=false,swap=false,rescue=''){
   const data={location,car,odometer:14562.7,visited:[8,6,15],stamps:[8,15]};
   await page.evaluate(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[key,data]);
   await btn('roam').click();await btn('tour:map').waitFor();
   if(swap){await btn('tour:map').click();await btn('tour:carNext').click();await btn('tour:back').click()}
   const near=nearestRoad(location);
   if(rescue){
    tiles(location);
    assert(!world.blocked(location.x,location.z,location.yaw,car),tag+' must start off the road in an open area');
    const origin=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).location,key);
    assert.deepEqual(origin,location);
    if(rescue==='map'||rescue==='map-key'){
     await btn('tour:map').click();
     await btn('tour:pick:12').click(); // Changing the preview must not change the recovery point.
     await btn('tour:locate').click();
     assert((await btn('tour:rescue').innerText()).includes(Math.round(near.gap)+' m'));
     await page.screenshot({path:path.join(dir,tag+'-map.jpg'),quality:95});
    }
    if(rescue==='key'||rescue==='map-key')await page.keyboard.press('r');
    else await btn('tour:rescue').click();
    await btn('tour:map').waitFor();
    const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert(distance(near,saved.location)<.002&&Math.abs(angleDiff(saved.location.yaw,near.yaw))<1e-6,tag);
    assert.equal(saved.odometer,data.odometer);
   }
   await page.waitForTimeout(250);
   await page.screenshot({path:path.join(dir,tag+'.jpg'),quality:95});
   await btn('tour:leave').click();await btn('roam').waitFor();
   const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   assert.equal(saved.car,car+Number(swap));assert.equal(saved.odometer,data.odometer);
   assert.deepEqual(saved.stamps,data.stamps);
   assert(data.visited.every(id=>saved.visited.includes(id)));
   const q=saved.location;
   if(move)assert(distance(q,near)<.002&&distance(q,location)>2,tag);
   else assert.deepEqual(q,location,tag);
   tiles(q);
   assert(!world.blocked(q.x,q.z,q.yaw,saved.car));
   console.log(tag,'shift',distance(q,location).toFixed(3),'m, road distance',closest(q.x,q.z,true).gap.toFixed(3),'m');
  }
  await run('field',field,5);
  await run('lamp',lamp,1,true);
  await run('small-car',parked,1);
  await run('long-car',parked,1,true,true);
  await run('world-edge',{x:WORLD-.1,z:-1500,yaw:-Math.PI/2},1,true);
  await run('lake',{x:1038,z:226,yaw:0},5,true);
  const fork={x:-2602.0800592742203,z:-3976.5926370073107,yaw:5.93436};
  assert.notEqual(closest(fork.x,fork.z,true).edge,nearestRoad(fork).edge);
  await run('fork',fork,2,true,false,'map');
  const lane=sample(roads[2],360),shoulder={x:lane.x+7.6*Math.cos(lane.yaw),z:lane.z+7.6*Math.sin(lane.yaw),yaw:lane.yaw};
  assert(closest(shoulder.x,shoulder.z).gap<10&&nearestRoad(shoulder).verge>2);
  await run('side-road',shoulder,2,true,false,'map-key');
  await run('far',{x:WORLD-10,z:-760,yaw:-2},2,true,false,'key');
  await run('bridge-bank',{x:nodes[14].x-13,z:nodes[14].z+16,yaw:.09},2,true,false,'button');
  assert.equal(await page.evaluate(()=>localStorage.getItem('coastrush-v2')),book);
  assert.deepEqual(errors,[]);
  console.log('Release saves, stamps, mileage and separate race book verified offline');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
