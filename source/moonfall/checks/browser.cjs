'use strict';
// The interactive CLI refuses local file URLs. This regression runs the shipped file
// in a clean, offline browser context with no application server or remote assets.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../output/playwright/moonfall/orbit/qa'));
fs.mkdirSync(dir,{recursive:true});
const file=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const scene='main canvas#space';
const report={protocol:'file:',network:'offline',pixels:{},layouts:[],flows:[],errors:[]};
let current;
async function run(){
 const browser=await chromium.launch({channel:process.env.MOONFALL_BROWSER||'msedge',headless:true});
 try{
 const c=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:1440,height:900}});
 const p=current=await c.newPage();p.setDefaultTimeout(6500);
 p.on('pageerror',e=>report.errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')report.errors.push(m.text().slice(0,180))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('external request: '+r.url())});
 const q=sel=>p.locator(sel),click=sel=>q(sel).click(),shot=name=>p.screenshot({path:path.join(dir,name+'.png')}),key=k=>p.keyboard.press(k);
 const visible=sel=>q(sel).waitFor({state:'visible'}),value=sel=>q(sel).textContent();
 const expectText=async(sel,pattern,timeout=6500)=>{await p.waitForFunction(([id,expr])=>new RegExp(expr).test(document.querySelector(id)?.textContent),[sel,pattern],{timeout})};
 const ready=async()=>{await q('#loading').waitFor({state:'hidden'});await expectText('#gap','[0-9]');assert(!await q('#fallback').isVisible())};
 const done=s=>{report.flows.push(s);console.log('PASS',s)};
 async function renderShot(name){
   const png=await q(scene).screenshot({path:path.join(dir,name+'-scene.png')});
   const pixels=await p.evaluate(async data=>{
     const src=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
     const img=await createImageBitmap(new Blob([src],{type:'image/png'}));
     const canvas=document.createElement('canvas');canvas.width=192;canvas.height=120;
     const g=canvas.getContext('2d');g.drawImage(img,0,0,192,120);img.close();
     const rgb=g.getImageData(0,0,192,120).data;const y=[];
     for(let i=0;i<rgb.length;i+=4)y.push((rgb[i]+rgb[i+1]+rgb[i+2])/3|0);
     return y;
   },png.toString('base64'));
   const count=pixels.filter(x=>x>=54).length;
   assert(count>pixels.length*.035,'blank scene: '+name);assert(new Set(pixels).size>90);
   report.pixels[name]={levels:new Set(pixels).size,bright:count};return pixels;
 }
 async function layout(width,height,name){
   await p.setViewportSize({width,height});await p.waitForTimeout(180);
   const failures=await p.evaluate(()=>{
     const nodes=Array.from(document.querySelectorAll('header button,footer button,#cameraRow button,#sticks button,#readouts>div,aside .meter,.brand')).filter(b=>b.getBoundingClientRect().width>0);
     const problems=[];const name=b=>b.id||b.textContent.trim()||b.getAttribute('title');
     for(let i=0;i<nodes.length;i++){
       const a=nodes[i],r=a.getBoundingClientRect();
       if(r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||a.scrollWidth>a.clientWidth+2)problems.push([name(a),'overflow']);
       for(const b of nodes.slice(i+1)){
         const s=b.getBoundingClientRect();if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>3&&Math.min(r.bottom,s.bottom)-Math.max(s.top,r.top)>3)problems.push([name(a),name(b)]);
       }
     }return problems;
   });
   report.layouts.push({name,width,height,failures});if(failures.length)console.log('layout:',name,failures);
   await shot(name);
 }
 await p.goto(file+'#deck');await ready();await p.mouse.move(6,6);done('standalone offline boot');
 for(const [width,height,name] of [[1440,900,'desktop'],[390,844,'mobile']]){
   await layout(width,height,name);const a=await renderShot(name);
   await click('#play');await expectText('#time','00:01');await key('Space');await expectText('#phase','已暂停');
   const b=await renderShot(name+'-moving');let diff=a.filter((x,i)=>Math.abs(x-b[i])>10).length;
   assert(diff>120);report.pixels[name].motionPixels=diff;
   await click('[data-cam="1"]');await shot(name+'-window');await click('[data-cam="2"]');await shot(name+'-map');await click('[data-cam="0"]');
   await key('w');await expectText('#phase','辅助驾驶');await key('Space');await layout(width,height,name+'-aid');
   await click('#reset');await click('#experiments');await visible('#search');await click('#search');await visible('#watchPlan');
   await expectText('#solutionText','0.35');await expectText('#solutionText','112');await shot(name+'-solution');
   await click('#earlier');await expectText('#faultAt','17.00');assert(!await q('#solution').isVisible());await click('#later');
   await click('#search');await visible('#watchPlan');await click('#watchPlan');await expectText('#phase','记录回放');
   await click('#rate');await click('#rate');await expectText('#outcome','软着陆成功',18000);await visible('#report');await shot(name+'-land');
   assert.match(await value('#numbers'),/1\.06/);await click('#review');await visible('#chart');await shot(name+'-record');
   await click('#recorder .close');await click('#reset');await click('#rate');await click('#rate');
   done(name+' motion, cameras, handover, solver and landing');
 }
 for(const [ww,hh] of [[320,568],[375,667],[430,932],[768,1024],[844,390],[1024,640],[1280,720],[1920,1080]])await layout(ww,hh,'frame'+ww);
 await p.setViewportSize({width:1366,height:768});await click('#records');
 const upload=async f=>{const chooser=p.waitForEvent('filechooser');await click('#import');await (await chooser).setFiles(f)};
 await upload({name:'test.json',mimeType:'application/json',buffer:Buffer.from('{invalid')});await expectText('#logNote','无法读取');
 await upload(path.join(__dirname,'recovery.json'));await expectText('#logNote','软着陆成功');
 for(const [id,f] of [['#export','roundtrip.json'],['#csv','telemetry.csv']]){
   const pending=p.waitForEvent('download');await click(id);await (await pending).saveAs(path.join(dir,f));
 }
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'roundtrip.json'),'utf8')),require('./recovery.json'));
 assert.equal(fs.readFileSync(path.join(dir,'telemetry.csv'),'utf8').trim().split('\n').length,require('./recovery.json').ticks+2);
 await upload(path.join(dir,'roundtrip.json'));await expectText('#logNote','软着陆成功');
 await click('[data-tick="2430"]');assert.equal(await q('#cursor').inputValue(),'2430');await expectText('#sample','20.250');
 await click('#watchFrom');await expectText('#hints','记录航迹');await key('Space');await click('#records');
 await click('[data-tick="2430"]');await click('#branch');await expectText('#hints','预测航迹');await expectText('#time','00:20.2');assert.equal(await q('[data-mode="1"]').getAttribute('aria-pressed'),'true');
 await click('#play');await expectText('#phase','辅助驾驶');await key('Space');await click('#back');assert(await q('#ghost').isVisible());
 done('JSON and CSV downloads, invalid JSON, re-import, branch and rewind');
 await click('#reset');await click('#experiments');await click('#oldLab');
 const frame=p.frameLocator('#original');await frame.locator('#lab[open]').waitFor();await frame.locator('#labScrub').fill(await frame.locator('#labScrub').getAttribute('max'));
 await frame.getByText(/A 成功，B 失败/).waitFor();await shot('classic');await frame.locator('#lab .close').click();await frame.getByRole('button',{name:/返回 3D/}).click();
 await q('#legacy').waitFor({state:'hidden'});await ready();done('classic experiment and return');
 await click('#rate');await click('#rate');
 for(const i of [1,2]){
   await click('#destination');await click(`[data-site="${i}"]`);await shot('site'+i);
   await click('#play');await expectText('#time','00:1[0-4]',15000);await shot('site'+i+'-approach');
   await visibleLanding();assert.match(await value('#outcome'),/软着陆成功/);done('normal flight '+i);
 }
 async function visibleLanding(){await q('#report').waitFor({state:'visible',timeout:26000})}
 assert.equal(report.errors.length,0);assert.equal(report.layouts.filter(x=>x.failures.length).length,0);
 }catch(e){console.error(e.message,report.errors);await current?.screenshot({path:path.join(dir,'error.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(dir,'browser-check.json'),JSON.stringify(report,null,2));await browser.close()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1});
