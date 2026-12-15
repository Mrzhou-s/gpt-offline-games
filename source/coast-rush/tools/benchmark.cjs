// Offline, deterministic render benchmark. Build a --qa file before use.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const [file='output/v16/qa.html',width='2560',frames='480',grades='12',tracks='012',tag='bench',book='0']=process.argv.slice(2);
(async()=>{
 const br=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await br.newPage({offline:true,viewport:{width:+width,height:Math.round(width*9/16)}});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
 p.on('console',e=>{if(e.type()==='error'||e.text().includes('INVALID_')){if(!errors.length)console.log(e.text().slice(0,1900));errors.push(e.text())}});
 await p.goto(pathToFileURL(path.resolve(file)).href);await p.waitForFunction(()=>window.qa);
 const act=async x=>{await p.evaluate(x=>qa.action(x),x);await p.waitForFunction(()=>!qa.g.busy)};
 const device=await p.evaluate(()=>{
  qa.speed(0);let gl=document.getElementById('view').getContext('webgl2'),dbg=gl.getExtension('WEBGL_debug_renderer_info');
  return [gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),gl.getContextAttributes().antialias]
 });
 console.log(device);const results=[];
 await act('choose');await act('book:'+book);await act('mode:1');
 for(let q of grades){
 await act('quality:'+q);
 for(let track of tracks){
  await act('track:'+track);await act('begin');
  const result=await p.evaluate(async N=>{
    const {view,g}=qa,canvas=document.getElementById('view'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    g.busy=true;view.resetBudget?.();
    const r=g.race; r.count=0;
    const data=[],queries=[],buf=new Uint8Array(4);
    let end=0;
    for(let i=-52;i<N;i++){
      await new Promise(requestAnimationFrame);
      let start=performance.now(),d=86+i*1.5;
      r.time=4+i/60;r.p.d=d;r.p.x=1.1*Math.cos(d*.021);r.p.v=90;
      for(let a of r.ai){a.d=d+8+16*a.tag;a.x=(a.tag%3-1)*4;a.v=90}
      const q=ext?gl.createQuery():null;
      if(ext)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
      let tick=performance.now();
      view.draw(4+i/60,1/60,r,'race');
      let submit=performance.now()-tick;
      if(ext)gl.endQuery(ext.TIME_ELAPSED_EXT);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      let ready=performance.now(),row={i,ms:start-end,submit,sync:ready-tick,faces:qa.status.faces};
      if(i>=0)data.push(row);
      if(ext){
       queries.push([q,row]);
       while(queries.length&&gl.getQueryParameter(queries[0][0],gl.QUERY_RESULT_AVAILABLE)){
        let [a,x]=queries.shift();x.gpu=gl.getQueryParameter(a,gl.QUERY_RESULT)/1e6;gl.deleteQuery(a)
       }
      }
      end=start;
    }
    if(ext)for(let [q] of queries)gl.deleteQuery(q);
    const stats=k=>{let a=data.map(d=>d[k]).filter(Number.isFinite).sort((a,b)=>a-b);if(!a.length)return;return [a.reduce((s,x)=>s+x)/a.length,...[.5,.95,.99,1].map(t=>a[Math.ceil(t*a.length)-1])].map(n=>+n.toFixed(2))};
    g.busy=false;
    return {q:g.p.quality,track:r.route.index,size:[canvas.width,canvas.height],frame:stats('ms'),cpu:stats('submit'),gpu:stats('gpu'),sync:stats('sync'),slow:data.filter(x=>x.ms>20).length,data}
  },+frames);
  const {data,...row}=result;console.log(JSON.stringify(row));results.push(result);
  await act('pause');await act('quit')
 }}
 fs.mkdirSync('output/v16',{recursive:true});fs.writeFileSync('output/v16/'+tag+'.json',JSON.stringify({device,results}));
 if(errors.length)throw Error('Browser errors: '+errors.length)
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
