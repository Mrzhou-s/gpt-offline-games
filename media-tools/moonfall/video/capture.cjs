'use strict';
// node media-tools/moonfall/video/capture.cjs <output-folder> [--proof] [--from=frame] [--end=frame]
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]),proof=process.argv.includes('--proof');
const num=(name,fallback)=>Number(process.argv.find(v=>v.startsWith('--'+name+'='))?.split('=')[1]??fallback);
fs.mkdirSync(out,{recursive:true});
const src=fs.readFileSync(path.resolve(__dirname,'../../../source/moonfall/index.html'),'utf8');
const anchor="requestAnimationFrame(animate);\n}\nboot().catch(e=>";
assert(src.includes(anchor));
const [width,height]=proof?[960,480]:[2304,1152];
const rig=fs.readFileSync(path.join(__dirname,'camera.js'),'utf8');
const copy=path.join(out,'camera.html');
fs.writeFileSync(copy,src.replace(anchor,()=>'}\n'+rig+'\nboot().then(()=>startCamera('+width+','+height+')).catch(e=>'));
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 const errors=[],trace=[];
 try{
   const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
   p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
   await p.goto(pathToFileURL(copy).href);await p.waitForFunction(()=>window.renderShots!==undefined,null,{timeout:11000});
   const first=num('from',0),end=num('end',1800);
   const stamps=Array.from({length:end-first},(_,k)=>k+first).filter(i=>!proof||i%30===0||i%75===74||i%75===0||i>840&&i<1500&&i%15===0).filter(i=>i!==end-1).concat([end-1]);
   const t0=Date.now();let phase='';
   for(let i=0;i<stamps.length;i+=5){
    const cuts=await p.evaluate(a=>window.renderShots(a),stamps.slice(i,i+5));
    for(const {img,...s} of cuts){
     assert.equal(s.gl,0);trace.push(s);
     fs.writeFileSync(path.join(out,String(s.frame).padStart(4,'0')+'.jpg'),Buffer.from(img.split(',')[1],'base64'));
     if(i%150===0&&s.frame===stamps[i]||s.mode!==phase||proof&&s.frame>=600&&s.frame%30===0&&s.frame<=1500){
       console.log(s.frame,s.mode,s.alt.toFixed(2),s.distance.toFixed(2),s.gear,s.hitFrame,((Date.now()-t0)/1000).toFixed(2));phase=s.mode;
     }
    }
   }
   if(!proof&&first===0&&end===1800){
     assert.equal(trace.length,1800);assert(trace[904].mode==='landed'&&trace[965].mode==='drive');
     assert(trace[1274].distance>40&&trace[1274].gear===2);assert(trace[1499].alt>41900);
     assert.equal(trace[600].lat.toFixed(4),trace[904].lat.toFixed(4));
   }
   fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(trace));
   assert.deepEqual(errors,[]);console.log('Recorded',trace.length,'cuts');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
