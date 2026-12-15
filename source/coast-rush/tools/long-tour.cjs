const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve('output/playwright/v16/long');const build=path.join(dir,'test-build.html');
require('node:fs').mkdirSync(dir,{recursive:true});
require('node:child_process').execFileSync(process.execPath,['tools/build.mjs','--qa','--output='+build],{windowsHide:true});
const url=pathToFileURL(build).href;
(async()=>{const br=await chromium.launch({channel:'msedge',headless:true});try{
 const ctx=await br.newContext({offline:true,viewport:{width:1536,height:864}}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>{console.log('Failed',e.message);errors.push(e.message)});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 async function open(){await page.goto(url);await page.waitForFunction(()=>window.qa&&qa.status?.page==='home')}
 const act=async cmd=>{await page.evaluate(c=>qa.action(c),cmd);await page.waitForFunction(()=>!qa.g.busy)},ready=name=>page.waitForFunction(n=>qa.status.page===n&&!qa.g.busy,name,{timeout:95000}),snap=async name=>{await page.waitForTimeout(440);await page.screenshot({path:path.join(dir,name+'.jpg'),quality:95})};
 await open();const legacy={settings:{stripe:[3,3,3],paint:[0,2,4],car:1},best:[{time:57.456},null,null],ghosts:[null,null,null],cup:{next:1,level:1,total:57.456,ranks:[2],points:[12,7,5,4,3,2,1,9]},titles:2};
 await page.evaluate(x=>localStorage.setItem('coastrush-v1',JSON.stringify(x)),legacy);await open();await act('choose');await snap('oldsave');assert.equal(await page.locator('.course.selected h2').textContent(),'绯叶山道');
 await act('book:0');await act('quality:2');await snap('newsave');assert.equal(await page.locator('.course.selected h2').textContent(),'晴岬海岸');
 await act('garage');await act('car:-1');await act('back');await act('level:0');assert.equal(await page.evaluate(()=>qa.g.p.paint.length),9);
 for(let i=0;i<3;i++){
  await page.evaluate(()=>qa.speed(7));await act('begin');await ready('race');assert.equal(await page.evaluate(()=>qa.g.race.vehicle),i+3);await page.waitForFunction(()=>qa.g.race.time>2.4);
  await page.evaluate(()=>qa.speed(0));console.log('Grid',await page.evaluate(()=>qa.status));await snap('grid'+i);await page.evaluate(()=>qa.speed(21));
  await page.waitForFunction(()=>qa.g.race.p.d>qa.g.race.route.length*.63);await page.evaluate(()=>qa.speed(0));await snap('late'+i);await page.evaluate(()=>qa.speed(19));
  await ready('results');let c=await page.evaluate(()=>[qa.g.last.next,qa.status.track,qa.g.last.total,qa.g.tape.length]);console.log('Stage',c);assert.equal(c[0],i+1);assert.equal(c[1],i);
  if(i===0){await open();await act('choose');await act('book:1');assert.equal(await page.evaluate(()=>qa.g.data.best[0].time),57.456);await act('book:0');assert((await page.evaluate(()=>qa.g.data.best[0].time))>100);await snap('autosave')}
 }
 await act('watch');await ready('film');await act('toggleFilm');await page.evaluate(()=>{qa.g.film.lens=2;qa.g.film.t=qa.g.tape.length-4});await snap('replay-final');await act('back');await act('podium');await snap('podium');await act('home');await ready('home');await act('choose');await act('mode:2');await act('track:2');await act('begin');await ready('race');await ready('results');
 await act('retry');await ready('race');console.log('New ghost',await page.evaluate(()=>[qa.g.race.best.trace.length,qa.g.race.echo()?.d]));await act('pause');await act('quit');await ready('selection');await act('mode:3');await act('track:1');await act('begin');await ready('race');await ready('results');await snap('split-end');
 const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('coastrush-v1')));assert.deepEqual(original,legacy);assert.deepEqual(errors,[]);console.log('Verified: 3 long championship stages, v1/v2 separation, ghost, long split-screen finish, no external requests or browser errors.');
}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1})
