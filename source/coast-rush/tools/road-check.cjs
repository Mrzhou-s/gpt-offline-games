const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out=process.argv[3]||'output/v173/roads';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const {spots,sample,closest,districts}=await import('../src/roam/atlas.js');
 const {floor,groundHeight}=await import('../src/roam/trip.js');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1620,height:870}}),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/INVALID_/.test(m.text()))errors.push(m.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'output/v173/qa.html')).href);
  await p.waitForFunction(()=>window.qa);await p.evaluate(()=>qa.action('quality:2'));
  await p.locator('[data-do=roam]').click();await p.waitForFunction(()=>qa.g.tour&&!qa.g.busy,null,{timeout:30000});
  await p.evaluate(()=>qa.g.busy=true);
  const goto=pose=>p.evaluate(async pose=>{const {t,scene}=qa.g.tour;t.place(pose);await scene.landAt();return scene.tiles.ready},pose);
  const shot=async(name,photo)=>{
   const screenshot=await p.evaluate(photo=>{
    const {scene,t}=qa.g.tour;t.mode=photo?'photo':'drive';
    if(photo)t.photo={distance:7.6,yaw:t.p.yaw,height:2.6,hide:false,fov:53,aim:.66,tilt:.045,pan:0,focus:false,...photo};
    scene.draw(18,.033);scene.draw(18,0);
    const hero=scene.scene.children.find(m=>m.isGroup&&m.position.x===t.p.x&&m.position.z===t.p.z);
    return {jpg:document.getElementById('view').toDataURL('image/jpeg',.967).split(',')[1],
     h:hero?.position.y,pitch:hero?.rotation.x,faces:qa.view.info.render.triangles}
   },photo);
   fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(screenshot.jpg,'base64'));
   assert(screenshot.faces>10000&&screenshot.jpg.length>20000,JSON.stringify({name,faces:screenshot.faces,bytes:screenshot.jpg.length}));
   console.log(name,screenshot.faces);return screenshot
  };
  const e=spots[8].edge;
  await goto(sample(e,119));await shot('01-bridge');
  const br=sample(e,122);await goto(br);await shot('02-bridge-oblique',{height:10,yaw:br.yaw-.91,distance:15});
  const midspan=sample(e,68);await goto(midspan);
  await shot('02a-bridge-lamp-bracket',{height:1.6,yaw:midspan.yaw+2.03,distance:14});
  const deckDrive=async (yaw,frames)=>p.evaluate(({yaw,frames})=>{
   const {scene,t}=qa.g.tour;t.mode='drive';t.p.yaw=yaw;
   const start={...t.p};
   for(let i=0;i<frames&&!t.obstacle;i++)t.step(1/60,{manual:true},scene.tiles.blocked);
   return {...t.p,distance:Math.hypot(t.p.x-start.x,t.p.z-start.z),hit:Boolean(t.obstacle)};
  },{yaw,frames});
  const bridgeStop=await deckDrive(midspan.yaw+Math.PI/2,160);
  assert(bridgeStop.hit&&bridgeStop.distance>3&&bridgeStop.distance<e.w+.2&&bridgeStop.v===0);
  const road=sample(e,432);await goto(road);await shot('03-petal-road');
  await shot('04-forest-and-horizon',{height:12,distance:14,yaw:road.yaw+.76});
  // This dry shoulder leads directly into a steep cell. Drive there from
  // the route centre so the check also covers the pavement-to-terrain seam.
  const approach=sample(e,612),hillYaw=approach.yaw+Math.PI/2;
  await goto({...approach,yaw:hillYaw});
  const slope=await deckDrive(hillYaw,180);
  assert(!slope.hit&&slope.distance>31&&closest(slope.x,slope.z).gap>30&&slope.v>0,JSON.stringify(slope));
  const gain=groundHeight(slope.x,slope.z)-groundHeight(slope.x-4*Math.sin(hillYaw),slope.z+4*Math.cos(hillYaw));
  assert(gain>1.15,JSON.stringify({slope,gain}));
  const a=await shot('05-offroad',{yaw:slope.yaw+1.04,height:1.75});
  assert(a.h>=floor(slope.x,slope.z)-.07,'car clipped into terrain');
  assert(a.pitch>.25,JSON.stringify({pitch:a.pitch,gain}));
  for(const district of districts){
   const id=district.id*2;
   if(id===8)continue;
   await goto(sample(spots[id].edge,spots[id].d+50));await shot('district-'+district.id)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log({bridgeStopMetres:bridgeStop.distance,dryExcursionMetres:slope.distance,dryGroundGainOverFourMetres:gain,offlineRequests:requests.length});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
