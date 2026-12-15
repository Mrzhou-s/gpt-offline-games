// Same camera sequence on both builds, with stable sky, wind and suspension time.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const [build='qa',label='test',quality='2',width='1620',bench='0']=process.argv.slice(2);
const dir='output/v18/'+label;
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:+width,height:Math.round(width*.495)}});
  const errors=[];
  p.on('pageerror',e=>{if(!errors.length)console.log(e);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'||/INVALID_/.test(m.text())){if(!errors.length)console.log(m.text().slice(0,2100));errors.push(m.text())}});
  await p.goto(pathToFileURL(path.resolve('output/v18/'+build+'.html')).href);
  await p.waitForFunction(()=>window.qa);await p.evaluate(q=>qa.action('quality:'+q),quality);
  await p.locator('[data-do=roam]').click();
  await p.waitForFunction(()=>qa.g.tour&&!qa.g.busy,null,{timeout:25000});await p.evaluate(()=>qa.g.busy=true);
  const {sample,spots}=await import('../src/roam/atlas.js');
  async function teleport(id,d){
    const s=spots[id],pose=sample(s.edge,d);
    await p.evaluate(async p=>{let {t,scene}=qa.g.tour;t.place(p);await scene.landAt()},pose)
  }
  async function shot(name,yaw=null,height=2.1,tilt=.142){
    const frame=await p.evaluate(([yaw,height,tilt])=>{
     const {scene,t}=qa.g.tour;
     t.mode=yaw==null?'drive':'photo';t.photo={distance:7.6,yaw:t.p.yaw+yaw,height,hide:true,fov:56,tilt,pan:0,focus:false};
     scene.draw(18,.07);scene.draw(18,0);
     return {img:document.getElementById('view').toDataURL('image/jpeg',.974).split(',')[1],faces:qa.view.info.render.triangles}
    },[yaw,height,tilt]);
    fs.writeFileSync(dir+'/'+name+'.jpg',Buffer.from(frame.img,'base64'));console.log(name,frame.faces)
  }
  for(const d of [240,326,432,566,704]){
   await teleport(8,d);await shot('road'+d);
   if(d===432){await shot('side',1.24,2.05,.33);await shot('high',.51,10,-.16);await shot('low',-.68,1,.48)}
  }
  if(bench!=='quick'){
   for(let id of [0,2,4,6,14]){await teleport(id,330);await shot('district'+id)}
  }
  if(bench==='1'){
   await teleport(8,300);
   const seq=Array.from({length:275},(_,i)=>sample(spots[8].edge,300+i*.82));
   const rows=await p.evaluate(async seq=>{
    const {t,scene}=qa.g.tour,gl=document.getElementById('view').getContext('webgl2'),buf=new Uint8Array(4),times=[],faces=[];
    t.mode='drive';t.p.v=49;
    for(let j=0;j<seq.length;j++){
     await new Promise(requestAnimationFrame);
     Object.assign(t.p,seq[j]);
     const a=performance.now();
     scene.draw(18+j/60,1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
     if(j>=35){times.push(performance.now()-a);faces.push(qa.view.info.render.triangles)}
    }
    times.sort((a,b)=>a-b);
    return {mean:times.reduce((a,b)=>a+b)/times.length,p50:times[120],p95:times[228],slow:times.filter(t=>t>20).length,max:times.at(-1),maxFaces:Math.max(...faces)}
   },seq);console.log(rows);fs.writeFileSync(dir+'/timing.json',JSON.stringify(rows));
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
