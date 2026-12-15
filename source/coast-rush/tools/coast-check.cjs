// Stable, offline landscape frames across the nine districts and six lakes.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
const build=process.argv[2]||'output/v172/qa.html',out=process.argv[3]||'output/v172/coast';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const {spots,sample,climate}=await import('../src/roam/atlas.js');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1600,height:900}});
  const errors=[],rows=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/INVALID_|feedback loop/i.test(m.text()))errors.push(m.text().slice(0,650))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(build)).href);
  await p.waitForFunction(()=>window.qa&&!qa.g.busy);
  await p.evaluate(()=>qa.action('quality:2'));
  await p.locator('[data-do=roam]').click();
  await p.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
  await p.evaluate(()=>qa.g.busy=true);
  async function camera(key,pose,look){
   const frame=await p.evaluate(async({pose,look})=>{
    const {scene,t}=qa.g.tour;
    t.place(pose);
    await scene.landAt();
    t.mode=look?'photo':'drive';
    if(look){
     const [yaw,height,tilt,fov]=look;
     t.photo={distance:0,yaw,height,hide:true,tilt,fov,pan:0,focus:false};
    }
    scene.draw(27.3,.2);scene.draw(27.3,0);
    const screen=document.getElementById('view'),test=document.createElement('canvas');
    test.width=120;test.height=68;
    const ctx=test.getContext('2d');
    ctx.drawImage(screen,0,0,120,68);
    const rgba=ctx.getImageData(0,0,120,68).data;
    let l=0,h=0;
    for(let i=0;i<rgba.length;i+=4){
     l+=rgba[i]+rgba[i+1]+rgba[i+2];h=(Math.imul(h,31)+rgba[i+1])>>>0;
    }
    const uniforms=scene.scene.children.find(o=>o.isGroup&&o.children.some(m=>m.material?.uniforms?.rangeEnd))
     ?.children.find(m=>m.material?.uniforms?.rangeEnd)?.material.uniforms;
    return {hash:h,light:l/(120*68*3),lake:uniforms?.lakeLight?.value,img:screen.toDataURL('image/jpeg',.973).split(',')[1]};
   },{pose,look});
   const {img,...stats}=frame;
   assert(stats.light>8&&stats.light<244&&img.length>22000,key);
   assert(!rows.some(r=>r.hash===stats.hash),key);
   fs.writeFileSync(path.join(out,key+'.jpg'),Buffer.from(img,'base64'));
   rows.push({key,region:climate(pose.x,pose.z).id,...stats});
   assert.deepEqual(errors,[]);
  }
  for(let area=0;area<9;area++){
   const spot=spots[2*area],p0=sample(spot.edge,214);
   await camera('drive'+area,p0);
   await camera('vista'+area,p0,[p0.yaw+.67,10,-.108,56]);
  }
  for(const [id,d,x,z,lift,tilt] of [
   [0,264,-2360,-2400,5,-.092],[4,337,3050,-2220,6,-.067],
   [8,455,333,309,5,-.138],[10,362,2900,442,7,-.126],
   [14,600,532,3190,9,-.152],[16,244,2768,2677,7,-.156]]){
   const p0=sample(spots[id].edge,d);
   await camera('shore'+id,p0,[Math.atan2(x-p0.x,p0.z-z),lift,tilt,51]);
  }
  assert.equal(new Set(rows.map(r=>r.region)).size,9);
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(rows,null,2));
  console.log(rows.length,'distinct offline images across nine climates, lake pass active in',rows.filter(r=>r.lake===1).length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
