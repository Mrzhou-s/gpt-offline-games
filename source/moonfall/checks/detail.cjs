'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../output/playwright/moonfall/rover'));
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:process.env.MOONFALL_BROWSER||'msedge'});
 try{
 for(const name of ['before','after']){
   const file=name==='before'?path.join(dir,'before.html'):path.join(__dirname,'../index.html');
   if(!fs.existsSync(file))continue;
   const p=await b.newPage({viewport:{width:1280,height:780},offline:true});
   p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
   await p.goto(pathToFileURL(file).href);
   await p.click('#qualityTitle');await p.click('[data-display="high"]');await p.click('#launchTrip');
   await p.click('#openMap');await p.click('[data-spot="9"]');await p.click('#warp');
   await p.click('[data-h="5"]');await p.keyboard.press('3');
   await p.waitForFunction(()=>document.getElementById('altTour').textContent==='5.0 km');
   await p.waitForTimeout(1700);await p.keyboard.press('Space');
   const photo=async label=>{const download=p.waitForEvent('download');await p.keyboard.press('j');await (await download).saveAs(path.join(dir,name+label+'.png'))};
   await photo('top');await p.keyboard.press('2');await photo('view');await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
