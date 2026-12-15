// Repeatable offline photos of roads / bridges from above and from the verge.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out=process.argv[3]||'output/playwright/v175/bridges';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const {nodes,spots,sample}=await import('../src/roam/atlas.js');
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:810}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/INVALID_|feedback loop/i.test(m.text()))errors.push(m.text().slice(0,850))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'output/v175/qa.html')).href);
  await p.waitForFunction(()=>window.qa);await p.evaluate(()=>qa.action('quality:2'));
  await p.locator('[data-do=roam]').click();await p.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
  await p.evaluate(()=>{qa.g.busy=true;qa.g.tour.scene.car(2)});
  for(const [name,point,yaw,distance,height] of [
   ['shore',{x:nodes[14].x-13,z:nodes[14].z+16,yaw:.09},.05,7.3,2.52],
   ['ramp',{x:nodes[14].x-14,z:nodes[14].z+19,yaw:.09},.26,11.6,4.4],
   ['bridge-end',nodes[14],2.29,43,12],
   ['cape',nodes[8],.78,46,24],['corner',nodes[8],-.65,24,6],
   ['branch',nodes[25],1.7,79,81],['junction',nodes[24],-.96,39,19],
   ['inlet',nodes[26],-2.49,23,7],['jetty',nodes[48],-.5,28,13],
   ['field',sample(spots[0].edge,580),3.02,9,3],['asphalt',sample(spots[0].edge,77),-.3,9,2.1],
   ['verge',sample(spots[0].edge,205),-.9,13,4],['edge',sample(spots[8].edge,194),-1.3,15,3.3],
   ['grass',sample(spots[2].edge,581),1.4,13,3]
  ]){
   if(process.argv[4]&&!process.argv[4].split(',').includes(name))continue;
   const pose={x:point.x,z:point.z,yaw:point.yaw??yaw};
   if(name==='grass'||name==='field'){pose.x+=Math.cos(pose.yaw)*18;pose.z+=Math.sin(pose.yaw)*18}
   const r=await p.evaluate(async ({pose,yaw,distance,height})=>{
    const {t,scene}=qa.g.tour;t.place(pose);t.mode='photo';
    t.photo={distance,yaw,height,hide:false,fov:52,aim:.62,tilt:.045,pan:0,focus:false};
    await scene.landAt();
    scene.draw(14,0);scene.draw(14,.02);
    return {jpg:document.getElementById('view').toDataURL('image/jpeg',.969).split(',')[1],faces:qa.view.info.render.triangles}
   },{pose,yaw,distance,height});
   assert.deepEqual(errors,[]);
   fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(r.jpg,'base64'));console.log(name,r.faces);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
