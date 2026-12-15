// Run from the project root against a --qa build. Example:
// node tools/light-meter.cjs output/qa.html output/light/after --grades=012 --scenes=roam:4,race:1:0
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {parseArgs}=require('node:util');

const {values:options,positionals}=parseArgs({allowPositionals:true,options:{
 grades:{type:'string',default:'012'},
 scenes:{type:'string',default:'roam:0,roam:4,race:1:0,race:0:2'},
 width:{type:'string',default:'1440'},
 frames:{type:'string',default:'120'},
 warmup:{type:'string',default:'48'},
 'readback':{type:'boolean',default:false}
}});
const [build='output/qa.html',out='output/light/meter']=positionals;
const [width,frames,warmup]=[options.width,options.frames,options.warmup].map(Number);
const viewport={width,height:Math.round(width*9/16)};
assert(positionals.length<=2&&/^(?!.*(.).*\1)[012]{1,3}$/.test(options.grades),'Use unique quality levels 0, 1, or 2');
assert([width,frames,warmup].every(Number.isSafeInteger)&&width>=320&&frames>=12&&warmup>=8,
 'Use a viewport width of at least 320, at least 12 frames, and at least 8 warmup frames');
const scenes=options.scenes.split(',').map(name=>{
 assert(/^(roam:[0-8]|race:[0-2]:[0-2])$/.test(name),'Invalid scenario '+name);
 const [kind,area,track]=name.split(':');
 return kind==='roam'?{name,kind,area:+area}:{name,kind,book:+area,track:+track};
});

function distribution(rows,key){
 const values=rows.map(r=>r[key]).filter(Number.isFinite).sort((a,b)=>a-b);
 if(!values.length)return null;
 const quantile=p=>values[Math.ceil(p*values.length)-1];
 const round=n=>+n.toFixed(3);
 return {
  count:values.length,mean:round(values.reduce((s,x)=>s+x,0)/values.length),
  p50:round(quantile(.5)),p95:round(quantile(.95)),p99:round(quantile(.99)),max:round(values.at(-1))
 };
}

async function measure(page,{scenario,poses=null,frames,warmup,readback=false}){
 return page.evaluate(async({scenario,poses,frames,warmup,readback})=>{
  const {g,view}=qa,canvas=document.getElementById('view'),gl=canvas.getContext('webgl2');
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const gpuTimer=!!ext&&gl.getQuery(ext.TIME_ELAPSED_EXT,ext.QUERY_COUNTER_BITS_EXT)>0;
  let disjoints=0,expired=0,previous;
  const samples=[],pending=[],pixel=readback?new Uint8Array(4):null;
  function resolveQueries(){
   if(!gpuTimer)return;
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
    disjoints++;
    for(const {query} of pending.splice(0))gl.deleteQuery(query);
    return;
   }
   while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
    const {query,sample}=pending.shift();
    const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
    if(Number.isFinite(ns)&&ns>0)sample.gpuMs=ns/1e6;
    gl.deleteQuery(query);
   }
  }
  const frame=()=>new Promise(requestAnimationFrame);
  const race=scenario.kind==='race'?g.race:null;
  const tour=race?null:g.tour;
  g.busy=true;
  try{
   view.resetBudget?.();
   if(race){
    race.count=0;
   }else{
    tour.t.place(poses[0]);tour.t.mode='drive';tour.t.cam=0;
    await tour.scene.landAt();
   }
   // rAF includes the prior frame's browser and GPU scheduling. For an
   // optional synchronized run, readPixels measures draw-to-readback time.
   for(let i=-warmup;i<frames;i++){
    const stamp=await frame();
    if(race){
     const d=Math.max(1,scenario.start+i*1.25);
     race.time=18+i/60;
     Object.assign(race.p,{d,v:75,x:.67*Math.cos(d*.016)});
     for(const a of race.ai)Object.assign(a,{d:d+10+14*a.tag,x:(a.tag%3-1)*3.4,v:75});
    }else Object.assign(tour.t.p,poses[i+warmup]);
    resolveQueries();
    const sample={frame:i,rafMs:stamp-previous,submitMs:0,triangles:0,calls:0};
    const query=i>=0&&gpuTimer?gl.createQuery():null;
    if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    const start=performance.now();
    if(race)view.draw(18+i/60,1/60,race,'race');
    else tour.scene.draw(18+i/60,1/60);
    sample.submitMs=performance.now()-start;
    if(query){
     gl.endQuery(ext.TIME_ELAPSED_EXT);
     pending.push({query,sample});
    }
    if(readback){
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     sample.readbackMs=performance.now()-start;
    }
    sample.triangles=view.info.render.triangles;
    sample.calls=view.info.render.calls;
    if(i>=0)samples.push(sample);
    previous=stamp;
   }
   for(let i=0;pending.length&&i<60;i++){
    await frame();
    resolveQueries();
   }
   const webglErrors=[];
   for(let i=0,error;i<16&&(error=gl.getError())!==gl.NO_ERROR;i++)webglErrors.push(error);
   if(webglErrors.length||gl.isContextLost())throw Error('WebGL failure during '+scenario.name+' '+webglErrors.join(', '));
   expired=pending.length;
   return {
    quality:g.p.quality,canvas:[canvas.width,canvas.height],
    gpuTimer,disjoints,expired,samples,
    tileRange:tour?poses[0].d.toFixed(1)+','+poses.at(-1).d.toFixed(1):undefined
   };
  }finally{
   for(const {query} of pending)gl.deleteQuery(query);
   g.busy=false;
  }
 },{scenario,poses,frames,warmup,readback});
}

(async()=>{
 const fullPath=path.resolve(build);
 const sha256=createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
 const {spots,sample}=await import('../src/roam/atlas.js');
 const engine=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await engine.newPage({offline:true,viewport,deviceScaleFactor:1});
  const errors=[];
  page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url());});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
   if(m.type()==='error'||/INVALID_|GL Error|feedback loop/i.test(m.text()))errors.push(m.text());
  });
  const results=[];
  let device;
  async function act(cmd){
   await page.evaluate(cmd=>qa.action(cmd),cmd);
   await page.waitForFunction(()=>window.qa&&!qa.g.busy);
  }
  for(const quality of options.grades)for(const scene of scenes){
   // Fresh documents avoid reusing terrain, shader and probe caches across
   // scenarios. The same path and warmup are used for every supplied build.
   await page.goto(pathToFileURL(fullPath).href);
   await page.waitForFunction(()=>window.qa&&!qa.g.busy);
   const renderer=await page.evaluate(()=>{
    qa.speed(0);
    const gl=document.getElementById('view').getContext('webgl2');
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    return {
     renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
     vendor:gl.getParameter(debug?.UNMASKED_VENDOR_WEBGL??gl.VENDOR),
     floatColor:!!gl.getExtension('EXT_color_buffer_float'),
     userAgent:navigator.userAgent
    };
   });
   device??=renderer;
   await act('quality:'+quality);
   await act('motion:1');
   await act('cam:0');
   let poses=null,start=null;
   if(scene.kind==='roam'){
    const spot=spots[scene.area*2];
    await page.locator('[data-do=roam]').click();
    await page.waitForFunction(()=>qa.g.tour&&!qa.g.busy,null,{timeout:30000});
    start=300;
    const step=Math.min(.82,(spot.edge.length-start-10)/frames);
    poses=Array.from({length:warmup+frames},(_,i)=>({
     ...sample(spot.edge,Math.max(1,start+(i-warmup)*step)),v:step*60
    }));
   }else{
    await act('choose');
    await act('book:'+scene.book);
    await act('mode:1');
    await act('track:'+scene.track);
    await act('begin');
    const actual=await page.evaluate(()=>[qa.g.race.route.book,qa.g.race.route.index]);
    assert.deepEqual(actual,[scene.book,scene.track]);
    start=scene.track===0&&scene.book!==2?1415:210;
   }
   const {samples,...info}=await measure(page,{scenario:{...scene,start},poses,frames,warmup,readback:options.readback});
   assert.equal(info.quality,+quality);
   assert(samples.every(r=>r.triangles>0&&r.calls>0),'The game did not draw every sampled frame');
   assert.deepEqual(errors,[]);
   const summary={
    scene:scene.name,location:start,...info,
    rafMs:distribution(samples,'rafMs'),submitMs:distribution(samples,'submitMs'),
    gpuMs:distribution(samples,'gpuMs'),readbackMs:distribution(samples,'readbackMs'),
    triangles:distribution(samples,'triangles'),calls:distribution(samples,'calls'),
    over20ms:samples.filter(row=>row.rafMs>20).length
   };
   results.push({...summary,samples});
   console.log(JSON.stringify(summary));
  }
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'timing.json'),JSON.stringify({
   build,sha256,viewport,device,frames,warmup,readback:options.readback,results
  },null,2)+'\n');
 }finally{await engine.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
