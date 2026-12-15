// Optional GPU-only measurements, independent of the readPixels benchmark.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const {spots,sample}=await import('../src/roam/atlas.js');
 const seq=Array.from({length:275},(_,j)=>sample(spots[8].edge,300+j*.82));
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const results={};
 try{
  const builds=process.argv.slice(3);
  for(const name of builds.length?builds:['old','first-qa','qa']){
   const p=await browser.newPage({offline:true,viewport:{width:1620,height:802}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text().slice(0,300))});
   await p.goto(pathToFileURL(path.resolve('output/v18/'+name+'.html')).href);
   await p.waitForFunction(()=>window.qa&&!qa.g.busy);
   await p.evaluate(()=>qa.action('quality:2'));await p.locator('[data-do=roam]').click();
   await p.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
   const row=await p.evaluate(async seq=>{
    qa.g.busy=true;
    const {t,scene}=qa.g.tour,gl=document.getElementById('view').getContext('webgl2');
    const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if(!ext)return {unsupported:true};
    t.place(seq[0]);await scene.landAt();t.mode='drive';t.p.v=49;
    const data=[],pending=[],raf=()=>new Promise(requestAnimationFrame);
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    function collect(){
     if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Disjoint timer');
     while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
      const q=pending.shift();data.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
     }
    }
    for(let j=0;j<seq.length;j++){
     await raf();collect();Object.assign(t.p,seq[j]);
     const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
     scene.draw(18+j/60,1/60);gl.endQuery(ext.TIME_ELAPSED_EXT);
     pending.push(q)
    }
    for(let i=0;i<120&&pending.length;i++){await raf();collect()}
    const slow=[];
    for(let j=35;j<data.length;j++)if(data[j]>20)slow.push({frame:j,ms:data[j]});
    const a=data.slice(35).sort((x,y)=>x-y);
    if(a.length!==240||!a[120])throw Error('No valid GPU timer results');
    return {gpu,count:a.length,mean:a.reduce((n,x)=>n+x,0)/a.length,p50:a[120],p95:a[228],max:a.at(-1),slow}
   },seq);
   console.log(name,row);results[name]=row;assert.deepEqual(errors,[]);await p.close()
  }
  fs.writeFileSync(process.argv[2]||'output/v18/gpu.json',JSON.stringify(results,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
