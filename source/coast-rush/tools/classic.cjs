// Play the short race through the reported stretch using the regular animation loop.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const dir='output/v16/drive';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await br.newPage({offline:true,viewport:{width:1440,height:810}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text())});
  const act=async x=>{await p.evaluate(x=>qa.action(x),x);await p.waitForFunction(()=>!qa.g.busy)};
  await p.goto(pathToFileURL(path.resolve('output/v16/qa.html')).href);
  await p.waitForFunction(()=>window.qa);
  await act('scene:0');await act('quality:2');await act('choose');await act('book:1');await act('mode:2');await act('begin');
  assert.deepEqual(await p.evaluate(()=>[qa.status.track,qa.g.race.route.length]),[0,3950]);
  await p.evaluate(()=>qa.speed(4));
  for(const d of [950,1185,1250,1340,1460,1510,1930,2335,2710,2800,2870,3450]){
   await p.waitForFunction(x=>qa.status.d>=x,d);
   const sample=await p.evaluate(()=>{qa.speed(0);return [qa.status.d,qa.status.geos,qa.status.textures]});
   await p.waitForTimeout(95);
   await p.screenshot({path:dir+'/'+d+'.jpg',quality:95});
   console.log(d,sample);
   await p.evaluate(()=>qa.speed(4));
  }
  await p.waitForFunction(()=>qa.status.page==='results');
  assert.equal(await p.evaluate(()=>qa.status.finish),true);
  await act('watch');await act('toggleFilm');
  for(const lens of [1,3,4,6]){
   await p.evaluate(lens=>{let g=qa.g,lo=0,hi=g.tape.length;for(let j=0;j<16;j++){let t=.5*(lo+hi);if(g.tape.sample(t).p.d<1220)lo=t;else hi=t}g.film.t=lo;g.film.lens=lens},lens);
   await p.waitForTimeout(185);
   await p.screenshot({path:dir+'/film'+lens+'.jpg',quality:95})
  }
  assert.deepEqual(errors,[]);console.log('Completed classic race and replay.')
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
