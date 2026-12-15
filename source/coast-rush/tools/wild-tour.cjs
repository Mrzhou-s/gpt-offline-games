const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const dir='output/v16/wildtrip';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:864}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,410))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const open=async()=>{await p.goto(pathToFileURL(path.resolve('output/v16/qa.html')).href);await p.waitForFunction(()=>window.qa&&!qa.g.busy)};
  const act=async c=>{await p.evaluate(c=>qa.action(c),c);await p.waitForFunction(()=>!qa.g.busy)};
  const wait=page=>p.waitForFunction(page=>qa.g.screen===page&&!qa.g.busy,page,{timeout:90000});
  const shot=async name=>{await p.waitForTimeout(340);await p.screenshot({path:dir+'/'+name+'.jpg',quality:94})};
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('coastrush-v2')));
  await open();
  const old={settings:{book:0,quality:2,paint:[1,2,3,4,5,6],matchCar:true},books:[0,1].map(i=>({best:[{time:118+i},null,null],ghosts:[null,null,null],cup:null,titles:i}))};
  await p.evaluate(o=>localStorage.setItem('coastrush-v2',JSON.stringify(o)),old);await open();
  await p.keyboard.press('4');await p.waitForFunction(()=>qa.g.p.book===2&&!qa.g.busy);await shot('night');
  await act('garage');
  for(let j=0;j<9;j++){
   const id=await p.evaluate(()=>qa.g.preview);
   if(id>5){await shot('car'+id);await act('photo');await shot('photo'+id);await act('back')}
   await act('car:1')
  }
  await act('paint:6');await act('stripe:2');await act('deploy');
  await act('choose');await act('match');await act('mode:0');await act('level:0');await shot('cup');
  for(let i=0;i<3;i++){
   await p.evaluate(()=>qa.speed(13));await act('begin');await wait('race');
   assert.deepEqual(await p.evaluate(()=>[qa.g.race.route.book,qa.g.race.vehicle,qa.status.track]),[2,i+6,i]);
   await p.waitForFunction(()=>qa.status.d>150);await p.evaluate(()=>qa.speed(0));await shot('stage'+i);
   await p.evaluate(()=>qa.speed(17));await wait('results');console.log('Wild stage',i,await p.evaluate(()=>qa.g.race.p.finish));
   assert.equal(await p.evaluate(()=>qa.g.last.next),i+1);
   if(i===0){
    await open();await act('choose');await act('book:0');await act('book:1');await act('book:2');await shot('resume');
    assert.equal(await p.evaluate(()=>qa.g.data.cup.next),1);
   }
  }
  await act('watch');await act('toggleFilm');await p.evaluate(()=>{qa.g.film.lens=2;qa.g.film.t=10.2});await shot('replay');
  const dl=p.waitForEvent('download');await act('shot');await (await dl).saveAs(dir+'/shot.png');
  await act('back');await act('podium');await shot('awards');await act('home');await act('choose');
  await act('mode:2');await act('track:2');await act('begin');await wait('results');await act('retry');
  assert(await p.evaluate(()=>qa.g.race.best.trace.length>750));await act('pause');await act('quit');
  await act('mode:3');await act('track:1');await act('begin');await wait('race');await shot('duel');await wait('results');
  await act('quit');await act('mode:1');await act('track:0');await act('begin');await wait('race');await wait('results');
  const current=await state();assert.deepEqual(current.books.slice(0,2),old.books);
  assert.deepEqual(current.settings.paint.slice(0,6),old.settings.paint);
  assert.equal(current.settings.paint[8],6);assert.equal(current.settings.stripe[8],2);
  assert.equal(current.books[2].cup,null);
  assert.deepEqual(errors,[]);console.log('PASS: 9 vehicles, classic + long saves intact, wild cup/resume/awards, capture, ghost, split, single.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
