// Compare lighting from fixed offline viewpoints. Usage:
// node tools/exposure-check.cjs output/qa.html output/light/after/exposure
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

const [, ,build='output/qa.html',out='output/light/after/exposure']=process.argv;
const width=1600,height=900,time=27.3;
fs.mkdirSync(out,{recursive:true});

// Run in the same evaluate call as the draw because Chromium clears the
// WebGL drawing buffer between frames.
function capture(canvas,heroPosition,uniforms,camera,canvasMode){
 const small=document.createElement('canvas');
 small.width=160;small.height=90;
 const ctx=small.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(canvas,0,0,small.width,small.height);
 const rgba=ctx.getImageData(0,0,small.width,small.height).data;
 const stats=(x0,x1,y0,y1)=>{
  const bins=new Uint32Array(256);
  let sum=0,hash=0,colouredHighlights=0,count=0;
  for(let y=Math.floor(y0*small.height);y<Math.ceil(y1*small.height);y++){
   for(let x=Math.floor(x0*small.width);x<Math.ceil(x1*small.width);x++){
    const i=4*(y*small.width+x);
    const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
    const luma=Math.round(.2126*r+.7152*g+.0722*b);
    bins[luma]++;sum+=luma;count++;
    colouredHighlights+=Number(Math.max(r,g,b)>=249);
    hash=(Math.imul(hash,31)+r+(g<<8)+(b<<16))>>>0;
   }
  }
  const percentile=fraction=>{
   let n=0,i=0;
   for(;i<255;i++){n+=bins[i];if(n>=fraction*count)break}
   return i
  };
  return {
   mean:+(sum/count).toFixed(2),p10:percentile(.1),p50:percentile(.5),p95:percentile(.95),
   nearBlack:+(bins.slice(0,8).reduce((a,b)=>a+b,0)/count).toFixed(4),
   nearWhite:+(bins.slice(249).reduce((a,b)=>a+b,0)/count).toFixed(4),
   anyChannelNearWhite:+(colouredHighlights/count).toFixed(4),hash,
  }
 };
 const gl=canvas.getContext('webgl2');
 if(!gl)throw Error('This test requires WebGL2');
 const probePosition=uniforms?.probeAt?.value;
 return {
  whole:stats(0,1,0,1),upper:stats(.05,.95,.08,.38),
  roadway:stats(.24,.76,.65,.94),vehicleArea:stats(.36,.64,.51,.79),
  camera:camera?.position?.toArray(),sun:uniforms?.sun?.value?.toArray(),mode:canvasMode,
  probe:probePosition?{
   position:probePosition.toArray(),distanceToCar:heroPosition?.distanceTo(probePosition),
   cube:!!uniforms?.studio?.value?.isCubeTexture,
  }:null,
  error:gl.getError(),contextLost:gl.isContextLost(),
  jpeg:canvas.toDataURL('image/jpeg',.975).split(',')[1],
 }
}

async function run(){
 const {spots,sample,climate}=await import('../src/roam/atlas.js');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width,height}});
  const errors=[],rows=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
   if(m.type()==='error'||/INVALID_|feedback loop|context lost/i.test(m.text())){
    errors.push(m.text().slice(0,800));
   }
  });
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url())});
  await page.goto(pathToFileURL(path.resolve(build)).href);
  await page.waitForFunction(()=>window.qa&&!qa.g.busy);
  // Install the capture helper into the test page alongside its QA controls.
  await page.evaluate('window.captureExposure='+capture.toString());
  await page.evaluate(()=>qa.speed(0));
  const action=async value=>{
   await page.evaluate(value=>qa.action(value),value);
   await page.waitForFunction(()=>!qa.g.busy)
  };
  function save(key,{jpeg,error,contextLost,...row},details){
   assert.equal(error,0,key+' GL error');
   assert(!contextLost,key+' lost WebGL context');
   assert(row.whole.p95-row.whole.p10>12&&row.whole.mean>8&&row.whole.mean<244&&jpeg.length>22000,key+' blank or clipped frame');
   assert(!rows.some(r=>r.whole.hash===row.whole.hash),key+' repeated frame');
   if(row.probe){
    assert(row.probe.cube,key+' missing environment cube');
    assert(row.probe.position.every(Number.isFinite),key+' invalid probe anchor');
    assert(row.probe.distanceToCar<40,key+' stale probe position');
   }
   assert.deepEqual(errors,[]);
   fs.writeFileSync(path.join(out,key+'.jpg'),Buffer.from(jpeg,'base64'));
   rows.push({key,...details,...row});
   console.log(key,'luma P10/P50/P95',[row.whole.p10,row.whole.p50,row.whole.p95].join('/'));
  }
  await action('quality:2');
  await action('choose');
  await action('mode:2');
  await action('book:1');
  for(const [track,poses] of [
   [0,[['coast-chrome',295,2],['tunnel-approach',1271],['tunnel-interior',1350],
    ['tunnel-backlit-opening',1468],['tunnel-exit-first-frame',1488],['tunnel-exit-settled',1535,0,36]]],
   [1,[['maple-backlit',210],['maple-roadside',3280,3]]],
   [2,[['starport-wet-road',210],['starport-neon-chrome',572,2]]],
  ]){
   await action('track:'+track);
   await action('begin');
   await page.evaluate(()=>{qa.g.busy=true;qa.g.p.cam=0});
   for(const [key,d,shot=0,frames=1] of poses){
    const frame=await page.evaluate(({d,shot,time,frames})=>{
     const {view,g}=qa;
     const race=g.race;
     race.time=time;race.count=0;
     Object.assign(race.p,{d,v:54,x:-.61});
     const step=1/60;
     if(shot){
      view.draw(time,.35,race,'race');
      view.film(time,0,race,shot,true)
     }else{
      for(let i=0;i<frames;i++)view.draw(time+i*step,step,race,'race')
     }
     return window.captureExposure(document.getElementById('view'),view.car.root.position,
      view.car.uni,view.cam,shot?'replay':'drive')
    },{d,shot,time,frames});
    save(key,frame,{track,book:1,d,frames});
   }
   await page.evaluate(()=>qa.g.busy=false);
   await action('pause');
   await action('quit')
  }
  await page.reload();
  await page.waitForFunction(()=>window.qa&&!qa.g.busy);
  await page.evaluate('window.captureExposure='+capture.toString());
  await action('quality:2');
  await action('roam');
  await page.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
  await page.evaluate(()=>qa.g.busy=true);
  for(const [key,id,d,look,level] of [
   ['cape-toward-sun',0,258,1,7],
   ['cape-away-from-sun',0,258,-1,7],
   ['cape-high-horizon',0,258,1,22],
   ['sakura-petal-shadow',8,432,0,0],
   ['sakura-chrome',8,432,0,1.32],
   ['harbor-chrome',10,215,0,1.32],
   ['snow-chrome',4,221,0,1.32],
  ]){
   const pose=sample(spots[id].edge,d);
   const frame=await page.evaluate(async({pose,look,level,time})=>{
    const {t,scene}=qa.g.tour;
    t.place(pose);
    await scene.landAt();
    let hero,uniforms;
    t.mode='drive';
    scene.draw(time,.25);
    scene.scene.traverse(o=>{
     if(!uniforms&&o.material?.uniforms?.studio){
      uniforms=o.material.uniforms;hero=o.getWorldPosition(o.position.clone())
     }
    });
    if(look){
     if(!uniforms)throw Error('Car was not found when setting a sun-facing camera');
     const s=uniforms.sun.value;
     const yaw=Math.atan2(s.x,-s.z)+(look<0?Math.PI:0);
     t.mode='photo';
     t.photo={distance:0,yaw,height:level,hide:true,tilt:level>15?-.13:.085,fov:59,pan:0,focus:false}
    }else if(level){
     t.mode='photo';
     t.photo={distance:7.2,yaw:pose.yaw-.93,height:level,aim:.6,hide:false,tilt:0,fov:45,pan:0,focus:false}
    }
    scene.draw(time,0);
    return window.captureExposure(document.getElementById('view'),hero,uniforms,scene.cam,t.mode)
   },{pose,look,level,time});
   save(key,frame,{roam:climate(pose.x,pose.z).id,d});
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'exposure.json'),JSON.stringify({build,width,height,rows},null,2));
  console.log(rows.length,'offline frames');
 }finally{
  await browser.close()
 }
}

run().catch(e=>{console.error(e);process.exitCode=1});
