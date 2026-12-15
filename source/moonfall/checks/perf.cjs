'use strict';
// Compare offline builds with the same viewport and flight inputs. Count the final
// point-sprite pass of each follow-camera frame, not idle animation callbacks.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),hash=require('node:crypto');
const file=path.resolve(process.argv[2]||'index.html'),dest=path.resolve(process.argv[3]||'perf.json');
const software=process.argv.includes('--cpu'),channel=process.env.MOONFALL_BROWSER||'msedge';
(async()=>{
 const browser=await chromium.launch({channel,headless:true,args:software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
 try{
   const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,offline:true});
   const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.addInitScript(()=>{
     const proto=WebGL2RenderingContext.prototype;
     const s=window.samples={tri:0,calls:0,frames:0,deltas:[],last:null};
     for(const name of ['drawElements','drawArrays','drawArraysInstanced']){
       const old=proto[name];
       proto[name]=function(...args){
         s.calls++;
         if(name==='drawElements')s.tri+=args[1]/3;
         else if(name==='drawArraysInstanced')s.tri+=(args[2]-2)*args[3];
         else if(args[0]===this.POINTS){
           const now=performance.now();if(s.last)s.deltas.push(now-s.last);
           s.last=now;s.frames++;
         }
         return old.apply(this,args);
       };
     }
   });
   await p.goto(pathToFileURL(file).href+'#deck');await p.locator('#loading').waitFor({state:'hidden'});
   await p.waitForFunction(()=>document.querySelector('#gap').textContent.includes('151.0'),null,{timeout:18000});
   const meta=await p.evaluate(()=>{
     const gl=document.querySelector('#space').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');
     return {gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),ready:Math.round(performance.now()),msaa:gl.getContextAttributes().antialias};
   });
   async function measure(){return p.evaluate(async()=>{
     const frame=()=>new Promise(r=>requestAnimationFrame(r));
     let t=await frame(),t0=t;
     while(t-t0<850)t=await frame();
     t0=t;const s=window.samples,{tri,calls,frames}=s;s.deltas.length=0;
     while(t-t0<3800)t=await frame();
     const c=document.querySelector('#space'),nf=s.frames-frames;
     if(!nf)throw Error('No follow-camera frames drawn');
     const arr=s.deltas.sort((a,b)=>a-b);
     return {
       pixels:[c.width,c.height],elapsedMs:Math.round(t-t0),frames:nf,fps:+(nf*1000/(t-t0)).toFixed(1),
       p95_ms:+arr[Math.floor(.95*arr.length)].toFixed(1),meanTriangles:Math.round((s.tri-tri)/nf),
       meanDrawCalls:+((s.calls-calls)/nf).toFixed(1),tick:document.querySelector('#scrub').value
     };
   })}
   await p.locator('#play').click();
   const result={sha256:hash.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
     test:`Offline ${channel} ${browser.version()} 1440x900 DPR 1 · 1x · 850 ms warmup then 3800 ms sampling · default rendering`,
     meta,landing:await measure()};
   await p.keyboard.press('Space');
   if(!process.argv.includes('--landing-only')&&await p.locator('#tourEnter').count()){
     await p.locator('#tourEnter').click();await p.locator('#tourRoot').waitFor();result.tour=await measure();
     if(process.argv.includes('--tide')){
       await p.keyboard.press('v');await p.waitForSelector('#tide[aria-pressed="true"]');
       result.tide=await measure();
     }
   }
   result.errors=errors;console.log(path.basename(dest),result.landing,result.tour||'');
   fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n');
   if(errors.length)throw Error(errors.join('\n'));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
