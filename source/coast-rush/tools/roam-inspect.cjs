// Offline poses for the roadside defects. Test real tile collisions while driving.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=process.argv[3]||'output/v174/field';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const {spots,TILE,sample,closest}=await import('../src/roam/atlas.js');
 const {makeTile}=await import('../src/roam/land.js');
 function target(id,predicate,d){
  const s=spots[id],found=[];
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const tile=makeTile(Math.floor(s.x/TILE)+i,Math.floor(s.z/TILE)+j);
   for(const shape of tile.solid){
    const [x,z]=shape;
    if(!predicate(shape))continue;
    const n=closest(x,z);
    if(n?.edge===s.edge)found.push({x,z,n})
   }
  }
  return found.sort((a,b)=>Math.abs(a.n.d-d)-Math.abs(b.n.d-d))[0]
 }
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1500,height:800}}),errors=[];
  page.on('console',m=>{if(m.type()==='error'||/INVALID_|feedback loop/i.test(m.text()))errors.push(m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'output/v174/qa.html')).href);
  await page.waitForFunction(()=>window.qa&&!qa.g.busy);
  await page.evaluate(()=>qa.action('quality:2'));
  await page.locator('[data-do="roam"]').click();await page.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
  await page.evaluate(()=>{qa.g.busy=true;qa.g.tour.scene.car(5)});
  const place=pose=>page.evaluate(async pose=>{
   const {scene,t}=qa.g.tour;t.place(pose);t.mode='drive';await scene.landAt();
   return !scene.tiles.blocked(t.p.x,t.p.z,t.p.yaw,t.car)
  },pose);
  const advance=async(n,reverse=false)=>page.evaluate(({n,reverse})=>{
   const {scene,t}=qa.g.tour;t.mode='drive';t.obstacle=false;
   for(let i=0;i<n&&!t.obstacle;i++)t.step(1/90,reverse?{brake:true}:{manual:true},scene.tiles.blocked);
   scene.draw(7,1/60);
   return {...t.p,stop:!!t.obstacle,overlap:scene.tiles.blocked(t.p.x,t.p.z,t.p.yaw,t.car)}
  },{n,reverse});
  async function image(name,photo){
   const jpg=await page.evaluate(photo=>{
    const {t,scene}=qa.g.tour;
    t.mode=photo?'photo':'drive';
    if(photo)t.photo={distance:8.1,yaw:t.p.yaw+(photo.turn||0),height:2.45,aim:.64,tilt:.04,pan:0,fov:53,hide:false,focus:false,...photo};
    scene.draw(11,.1);scene.draw(11,0);
    return document.getElementById('view').toDataURL('image/jpeg',.966).split(',')[1];
   },photo);
   assert(jpg.length>30000);
   fs.writeFileSync(path.join(dir,name+'.jpg'),Buffer.from(jpg,'base64'))
  }
  const tea=sample(spots[7].edge,927);
  assert(await place({...tea,yaw:tea.yaw+Math.PI/2}));
  const meadow=await advance(122);
  assert(!meadow.stop);
  await image('01-verge',{turn:-1.16,height:1.65});
  const field=await advance(28);
  assert(!field.stop&&!field.overlap);
  await image('02-tea',{turn:1.15,height:3.23});
  await image('03-terrace',{turn:.15,tilt:.25});
  const uphill=await advance(230);
  assert(uphill.stop&&!uphill.overlap);
  await image('04-plinth',{turn:-1.08,height:4.2});
  console.log('Terrace',Math.hypot(uphill.x-tea.x,uphill.z-tea.z));
  for(const [tag,id,predicate,d] of [['lamp',14,s=>s[2]===.37,334],['tree',14,s=>s[2]>.8&&s[2]<1.2&&s[3]===0,350],['villa',6,s=>s[2]===6.07,83]]){
   const {x,z,n}=target(id,predicate,d);
   const yaw=Math.atan2(x-n.x,n.z-z);
   for(const direction of [1,-1]){
    assert(await place({x:n.x,z:n.z,yaw:yaw+(direction<0?Math.PI:0)}));
    const p=await advance(420,direction<0);
    const gap=Math.hypot(x-p.x,z-p.z);
    assert(p.stop&&!p.overlap&&gap>=2.48&&gap<=(tag==='villa'?12:4.2),JSON.stringify({tag,direction,gap,p}));
    if(direction>0){
     await image('05-'+tag,{turn:-1.12,height:2.29});
     if(tag==='lamp')await image('06-maple',{turn:1.6,distance:10,height:3.8,tilt:.075})
    }
    const back=await advance(55,direction>0);
    assert(!back.overlap&&!back.stop&&Math.hypot(x-back.x,z-back.z)>gap+1,tag+' release');
    console.log(tag,direction,gap)
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

