// Check the final exposure uniform during continuous offline tunnel traversal.
// node tools/tunnel-exposure-check.cjs output/qa.html output/light/A/tunnel.json
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

const [,,build='output/qa.html',out='output/light/A/tunnel.json']=process.argv;

async function run(){
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url())});
  await page.goto(pathToFileURL(path.resolve(build)).href);
  await page.waitForFunction(()=>window.qa&&!qa.g.busy);
  await page.evaluate(()=>qa.speed(0));
  for(const action of ['quality:2','choose','mode:2','book:1','track:0','begin']){
   await page.evaluate(action=>qa.action(action),action);
   await page.waitForFunction(()=>!qa.g.busy);
  }
  const {rows,cut,still,missing}=await page.evaluate(()=>{
   const {g,view}=qa;
   const race=g.race,step=.10,v=52;
   const gl=document.getElementById('view').getContext('webgl2');
   function sample(time,d){
    const shelter=race.route.tunnel(d);
    race.time=time;
    Object.assign(race.p,{d,v,x:-.61});
    view.draw(time,step,race,'race');
    const program=gl.getParameter(gl.CURRENT_PROGRAM);
    const location=program&&gl.getUniformLocation(program,'adaptation');
    if(!location)throw Error('Final display pass has no exposure adaptation uniform');
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL failed during tunnel traversal');
    return {time,d,shelter,exposure:gl.getUniform(program,location)};
   }
   g.busy=true;
   race.count=0;
   g.p.cam=0;
   g.p.motion=true;
   const rows=[];
   for(let i=0;i<=56;i++)rows.push(sample(10+i*step,1240+i*v*step));
   const lastInside=rows.findLastIndex(r=>r.shelter>.99);
   if(lastInside<0)throw Error('No frame inside tunnel');
   const firstOutside=rows.find((r,i)=>i>lastInside&&r.shelter===0);
   if(!firstOutside)throw Error('No frame leaving tunnel');
   // Re-enter at an unrelated time, then cut directly back outside.
   sample(19,rows[lastInside].d);
   const cut=sample(20,firstOutside.d);
   g.p.motion=false;
   const still=[sample(21,rows[lastInside].d),sample(21+step,firstOutside.d)];
   return {rows,cut,still};
  });
  assert.deepEqual(errors,[]);
  const lastInside=rows.findLastIndex(r=>r.shelter>.99);
  const exit=rows.find((r,i)=>i>lastInside&&r.shelter===0);
  const dark=rows[lastInside],open=rows[0],settled=rows.at(-1);
  const result={build,open,dark,exit,settled,cut,still,rows};
  assert(dark.exposure>open.exposure+.03,'Exposure should increase in the tunnel');
  assert(exit.exposure>settled.exposure+.005,'Exposure should briefly carry out of the tunnel');
  assert(Math.abs(settled.exposure-open.exposure)<.008,'Exposure should settle after leaving the tunnel');
  for(const frame of [cut,still[1]])assert(Math.abs(frame.exposure-open.exposure)<.001,'Exposure history leaked across a cut or disabled motion');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify(result,null,2));
  console.log({open:open.exposure,dark:dark.exposure,exit:exit.exposure,settled:settled.exposure,cut:cut.exposure,disabledMotion:still[1].exposure});
 }finally{
  await browser.close();
 }
}

run().catch(error=>{console.error(error);process.exitCode=1});
