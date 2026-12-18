const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const src=name=>fs.readFileSync('src/tides/'+name+'.js','utf8');
const target='output/playwright/tides/';
const url=pathToFileURL(path.resolve(process.argv.includes('--preview')?'output/playwright/tides/voyage.html':'index.html')).href;
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const errors=[];const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>{console.error('ERROR',e.stack);errors.push(e)});
page.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,280))});
const snap=async(name)=>page.screenshot({path:target+name+'.png'});
const root=url;page.setDefaultTimeout(6900);
await page.setViewportSize({width:1366,height:768});
await page.context().setOffline(true);
page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(Error("unexpected network dependency: "+r.resourceType()));});
console.log('Offline file · '+browser.version());
await page.goto(root);
await page.locator('#boot').waitFor({state:'hidden',timeout:10000});
const tap=async s=>{const d=await page.locator('dialog[open]').count();const sel=d&&await page.locator('dialog '+s).count()?'dialog '+s:s;await page.locator(sel+':visible').first().click()};
const act=async (s,id)=>tap('[data-act="'+s+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const open=async s=>tap('[data-show="'+s+'"]');
const key=async k=>page.keyboard.press(k);
const esc=async()=>key('Escape');
const shot=async name=>{await page.waitForTimeout(270);await snap(name)};
const get=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sunset-pier.homecoming.v1')));
const go=async i=>{await tap('#travel');await act('intro',i);await act('start',i)};
const leave=async()=>{await esc();await act('abort')};
const load=async obj=>{await page.evaluate(obj=>localStorage.setItem('sunset-pier.homecoming.v1',JSON.stringify(obj)),obj);await page.reload();await page.locator('#boot').waitFor({state:'hidden',timeout:10000})};
const phase=process.env.PHASE||'tail';
const print=async s=>console.log(await page.locator(s).innerText());
const pause=ms=>page.waitForTimeout(ms);
const saveShot=async name=>{await shot(phase+'_'+name);const clipped=await page.evaluate(()=>[...document.querySelectorAll('#special button,#head button,#paper button,#paper,#sheetTitle,#activityHead b,#tip,#travel')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&(!document.querySelector('dialog[open]')||el.closest('dialog'))&&(r.left<-1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+6&&getComputedStyle(el).overflowX!=='visible')}).map(e=>[e.id||e.innerText.slice(0,16),e.clientWidth,e.scrollWidth])); if(clipped.length)console.log('overflow',name,clipped)};
const desktop=async(w=1366,h=768)=>{await page.setViewportSize({width:w,height:h});await pause(260)};
const mobile=async()=>desktop(390,844);
const dialog=async()=>console.log(await page.locator('#sheetTitle').textContent());
const ans=async name=>{if(!await page.locator('[data-act='+name+']').first().isVisible())throw new Error('Cannot find '+name)};
const hidden=async s=>page.locator(s).waitFor({state:'hidden'});
const visible=async s=>page.locator(s).first().waitFor({state:'visible',timeout:17000});
const close=async()=>tap('#dismiss');
const assert=(ok,desc)=>{if(!ok)throw Error('Failed: '+desc);console.log('OK',desc)};
const toPort=async()=>{await key('e');await visible('[data-show="market"]')};
const seekCoast=async(name,arrived,boost=true,seconds=80)=>{
 let steering='',throttle=false,last=0,boostAt=0,start=Date.now(),info,shots=0;
 const record=[];
 try{
 while(Date.now()-start<seconds*1000){
  info=await page.evaluate(()=>{
   const node=id=>document.getElementById(id);
   const clue=node('courseHint').innerText;
   const c=node('headingTape').getContext('2d'),line=c.getImageData(0,54,592,1).data;
   let mid=0,n=0;for(let i=0;i<line.length;i+=4){if(line[i]>213&&line[i+1]>170&&line[i+1]<238&&line[i+2]<156&&line[i+3]>150){mid+=i/4;n++}}
   return {clue,angle:(n?mid/n+.5-296:0)/3.9,dist:+clue.match(/\d+(?= m)/)?.[0],speed:parseFloat(node('knots').innerText),extra:node('skipper').innerText,land:node('docking').hidden?'':node('docking').innerText,
    charged:node('tailWind').classList.contains('charged'),hp:node('hullRead').innerText};
  });
  if(arrived(info))return info;
  const {angle,speed,dist}=info,now=Date.now();
  const aim=angle>6?'d':angle< -6?'a':'';
  if(aim!==steering){if(steering)await page.keyboard.up(steering);steering=aim;if(aim)await page.keyboard.down(aim)}
  const run=Math.abs(angle)<(dist>25?41:26)&&dist>2;
  if(throttle!==run){throttle=run;await page.keyboard[run?'down':'up']('w')}
  if(boost&&dist>52&&Math.abs(angle)<12&&info.charged&&now-boostAt>1730){await key('Space');boostAt=now}
  if(now-last>6000){last=now;record.push([info.clue,Math.round(angle),speed,info.hp,info.extra]);
   if(shots<3){shots++;await snap(phase+'_'+name+shots)}
  }
  await pause(38);
 }
 await saveShot('roadProblem');throw Error(name+' timeout: '+JSON.stringify(info))
 }finally{
 if(steering)await page.keyboard.up(steering);await page.keyboard.up('w');console.log(name,record,info?.clue);
 }
};
const held=new Set();
async function keys(value){
 for(const c of held)if(!value.includes(c)){await page.keyboard.up(c);held.delete(c)}
 for(const c of value)if(!held.has(c)){await page.keyboard.down(c);held.add(c)}
}
async function seek(id,i,takeShot=false,forceDepth=null){
 const target='#'+id+i;
 const start=Date.now();
 let lastPing=0,wasTold=false,ready=0,row;
 while(Date.now()-start<45000){
 row=await page.evaluate(s=>{
  const el=document.querySelector(s);
  if(!el||document.querySelector('dialog[open]'))return null;
  const read=id=>document.getElementById(id);
  return {x:parseFloat(read('subMarker').style.left)*35.2,tx:parseFloat(el.style.left)*35.2,
   depth:parseFloat(read('diveDepth').textContent),hint:read('diveHint').textContent,flow:read('undertow').textContent,
   air:parseFloat(read('o2').textContent),ping:!read('pingLabel').parentElement.disabled,
   found:el.hidden||el.classList.contains('off')}
 },target);
 if(!row)break;
 if(row.found){await keys('');return}
 if(!Number.isFinite(row.depth+row.x)||!row.hint.includes(' m')){await pause(25);continue}
 const dx=row.tx-row.x,dy=(forceDepth??parseFloat(row.hint.match(/(\d+) m/)[1]))-row.depth;
 if(row.air<=8&&!wasTold){wasTold=true;console.log('low',row)}
 if(row.ping&&(id==='key'?Math.abs(dx)>400&&row.x>866:Math.abs(dx)<520&&row.depth>21)&&Date.now()-lastPing>1700){
   await key('Space');lastPing=Date.now()
 }
 if(takeShot&&Math.abs(dx)<230&&row.depth>51&&!ready){await snap(phase+'_'+takeShot);ready=1}
 await keys((Math.abs(dx)>35?(dx<0?'a':'d'):'')+(Math.abs(dy)>4?(dy<0?'w':'s'):''));
 await pause(37);
 }
 await keys('');await saveShot('wreckProblem');await print('body');throw Error('sub targeting '+target+' '+JSON.stringify(row))
}

const navTo=async i=>{await key('j');if(i>=14&&i<22)await act('section',2);await act('course',i);await pause(320);};
const trace=async n=>{
 const q=await get(),s=q.sea;console.log('log',n,q.coins,Math.round(s.clock),Math.round(s.x),Math.round(s.z),s.open,s.tuned,s.stamps,s.finds,s.post);
 fs.writeFileSync(target+phase+'_travel_'+n+'.json',JSON.stringify(q));await saveShot('travel'+n);
};



const sites=new Function("return "+src("waters").split("const caches=")[1].split(";")[0])();
const sourceFile=path.resolve(target+(process.env.SEA_LOG||'tail_travel_allMaps')+'.json');
const home=async()=>{await key('Tab');await act('recover');await act('recover');await visible('#knots');};
const shortcut=async i=>{
 await navTo(i);await key('m');await act('jump',i);await visible('#knots')
};
const prior=JSON.parse(fs.readFileSync(sourceFile,'utf8'));
console.log('starting at '+path.basename(sourceFile)+' · '+require('node:crypto').createHash('sha256').update(fs.readFileSync(sourceFile)).digest('hex'));
await key('Tab');await open('settings');
await page.setInputFiles('#importSave',sourceFile);await act('applySave');await visible('#helmSwitch');
const first=await get();
assert(first.sea.returns===1&&first.sea.perfect===15&&first.coins===prior.coins&&first.sea.fragments===prior.sea.fragments,'same captain and charts after normal save import');
const started=Date.now();

const dayCast=async(shots=false)=>{
 await key('Space');
 await page.waitForFunction(()=>document.querySelector('#action')?.textContent.includes('提竿'),null,{timeout:13500});
 let pull=true, n=0;await page.keyboard.down('Space');
 try{
 for(let step=0;step<510;step++){
 const t=await page.evaluate(()=>document.querySelector('#action')?.textContent.includes('收线')?parseFloat(document.getElementById('needle').style.left):-1);
 if(t<0)break;
 if(t>=65&&pull){await page.keyboard.up('Space');pull=false;n++}
 if(t<=36&&!pull){await page.keyboard.down('Space');pull=true}
 if(shots&&n===1){shots=false;await snap(phase+'_firstReel')}
 await pause(35);
 }
 }finally{await page.keyboard.up('Space')}
 return n;
};

async function nightLeg(){
 await page.evaluate(()=>{if(window.tideDetector)return;window.tideDetector=true;const raw=CanvasRenderingContext2D.prototype.ellipse;
window.beats=0;let recent=0;
CanvasRenderingContext2D.prototype.ellipse=function(...args){
 if(this.canvas.id==='notes'&&args[2]===24&&args[0]<141&&args[0]>101&&performance.now()-recent>180){
  recent=performance.now();window.beats++;
  queueMicrotask(()=>{for(let type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code:'Space',bubbles:true}))});
 }
 return raw.apply(this,args);
}});
await key('Space');await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('提竿'),null,{timeout:17000});await key('Space');await visible('#notes');await saveShot('runNotes');

}
async function raceLeg(name){
 await saveShot(name+'Start');
 let steer='',ahead=false,oldGate=0,last=Date.now(),t0=last,lastBoost=t0-2500;
 const events=[];
 const sample=()=>page.evaluate(()=>{
 if(document.querySelector('dialog[open]'))return null;
 const c=document.querySelector('#headingTape').getContext('2d'),line=c.getImageData(0,54,592,1).data;
 let mid=0,n=0;for(let i=0;i<line.length;i+=4){if(line[i]>213&&line[i+1]>170&&line[i+1]<238&&line[i+2]<156&&line[i+3]>150){mid+=i/4;n++}}
 const marks=document.getElementById('courseHint').textContent.match(/[0-9]+/g);
 const text=document.getElementById('skipper').textContent;
 return {angle:((n?mid/n+.5:296)-296)/3.9,gate:+marks[0],dist:+marks[1],speed:+document.getElementById('knots').innerText,
 charged:document.getElementById('tailWind').classList.contains('charged'),time:text.split('　').at(-1)};
 });
 for(let i=0;i<2900&&Date.now()-t0<125000;i++){
 const info=await sample();if(!info)break;
 const {gate,dist,speed,angle,charged,time}=info,now=Date.now();
 if(gate!==oldGate||now-last>2300){
 events.push([time,gate,dist,Math.round(angle),speed]);last=now;
 if([4,8].includes(gate)&&gate!==oldGate)await snap(phase+'_'+name+gate);
 oldGate=gate;
 }
 const aim=angle>6?'d':angle< -6?'a':'';
 if(aim!==steer){if(steer)await page.keyboard.up(steer);steer=aim;if(steer)await page.keyboard.down(steer)}
 const go=Math.abs(angle)<50;
 if(ahead!==go){ahead=go;await page.keyboard[go?'down':'up']('w')}
 if(charged&&Math.abs(angle)<16&&dist>29&&now-lastBoost>1620){await key('Space');lastBoost=now}
 await pause(32);
 }
 if(steer)await page.keyboard.up(steer);await page.keyboard.up('w');
 console.log(JSON.stringify(events));await saveShot(name+'End');await print('#paper');

}
async function memorySong(){
 // Read the changing colour of the golden discs. Do not predict from run.seed.
 for(let i=0;i<3;i++){
  await page.waitForFunction(round=>document.getElementById('echoRound')?.textContent.includes((round+1)+' / 3'),i,{timeout:12500});
  const seq=[];const now=Date.now();
  while(Date.now()-now<14000){
   const lit=await page.evaluate(()=>{
    if(document.getElementById('echoPrompt').innerText.includes('照顺序'))return 6;
    const path=[[.106,.62],[.262,.453],[.404,.634],[.592,.432],[.746,.623],[.9,.46]];
    const c=document.getElementById('world'),cx=c.getContext('2d');
    const w=c.width,h=c.height,r=Math.min(w*.059,h*.073);
    return path.findIndex(([x,y])=>{
      // A rotating gold sparkle can pass through a single pixel even on an
      // idle star. Measure the disc's illuminated area instead of its centre.
      const rad=Math.ceil(r),side=rad*2;
      const pixels=cx.getImageData(Math.round(w*x)-rad,Math.round(h*y)-rad,side,side).data;
      let hot=0;
      for(let k=0;k<16;k++){
        const a=k*Math.PI/8;
        const xx=rad+Math.round(r*.74*Math.cos(a)),yy=rad+Math.round(r*.74*Math.sin(a));
        const pos=(yy*side+xx)*4;
        if(pixels[pos]>240&&pixels[pos+1]>190&&pixels[pos+2]>96)hot++;
      }
      return hot>=11;
    });
   });
   if(lit===6)break;
   if(lit!==-1&&seq.at(-1)!==lit)seq.push(lit);
   await pause(36);
  }
  console.log('observed sky by pixels',i,seq);
  await saveShot('echo'+i);
  const n=4+i-Number((await get()).run.charms.includes(5));
  if(seq.length!==n)throw Error('star count: '+seq.length+' / '+n);
  for(const j of seq){await key(String(j+1));await pause(93)}
 }
}

const offered=async type=>await page.locator('dialog[open] [data-act="'+type+'"]').evaluateAll(el=>el.map(n=>+n.dataset.id));
const approach=async(i,firstPick)=>{
 await key('j');await open('run');
 if(firstPick)await act('leg',i);
 const d=await get(),target=d.sea.target;
 assert(d.run.mark===i,'accepted mission '+i+' destination '+target);
 if(await page.locator('dialog[open]').count()&&!(await page.locator('[data-act=enterLeg]').count())&&!(await page.locator('[data-show=inn]').count()))await act('course',target);
 if(!await page.locator('dialog[open]').count()){
   await pause(275);
   if(i===5){await shortcut(3);await key('j');await open('run');await act('course',22)}
   await seekCoast('leg'+d.run.route.length,q=>q.land.includes('追鲸'),true,119);
   await key('e');await open('run');
 }
 if(i===0&&await page.locator('[data-show=inn]').count()){
  await open('inn');await act('rest',7);await toPort();await open('run');
 }
 await saveShot('onSite'+d.run.route.length);
 await act('enterLeg',i);
 if(i===0){await visible('#action');await dayCast(true)}
 else if(i===1){await visible('#action');await nightLeg()}
 else if(i===2){await raceLeg('canyon')}
 else if(i===3){
   await visible('#subMarker');await seek('mark',0,'runDive');
   if(!d.run.charms.includes(7)){await seek('key',1);await seek('mark',1,'relic')}
   await keys('w');await visible('dialog[open]');await keys('');
 }else if(i===5){await memorySong()}
};
let data=first;
for(let cycle=0;cycle<7&&data.run&&data.run.route.length<4;cycle++){
 const leg=data.run.route.length;
 await key('j');await open('run');const options=await offered('leg');
 const choice=data.run.mark>=0?data.run.mark:[0,1,3,2].filter(i=>options.includes(i)).sort((a,b)=>+data.run.route.includes(a)-Number(data.run.route.includes(b)))[0];
 console.log('choose',options,choice,'past route',data.run.route,'charms',data.run.charms);
 await close();await approach(choice,data.run.mark<0);
 await page.locator('dialog[open] [data-act=resume]').waitFor({timeout:31000});await saveShot('arrive'+leg);
 const result=await get();assert(!!result.run,'route not exhausted');
 if(result.run.route.length===leg){
  await print('dialog[open]');await close();data=result;continue;
 }
 assert(result.run.route[leg]===choice&&result.run.charms.length===leg&&result.sea.fragments===255,'mission '+leg+' completed at the chosen location');
 await act('resume');const picks=await offered('charm');const selected=[6,7,3,2,1,5,4,0].find(i=>picks.includes(i));await act('charm',selected);
 data=await get();assert(data.run.charms[leg]===selected&&data.run.mark===-1,'keepsake '+selected+' earned');
 await close();await trace('chapter'+(leg+1));
 if(leg===1){
  await page.reload();await hidden('#boot');
  const restored=await get();assert(restored.run.seed===first.run.seed&&restored.run.charms.join()===data.run.charms.join(),'two legs and keepsakes persisted');
 }
}
assert(data.run.route.length===4&&data.run.charms.length===4,'four-port expedition completed');
await approach(5,true);await visible('dialog[open] [data-act=course]');await saveShot('lights');const end=await get();
assert(end.aurora&&end.crossings===1&&!end.run&&end.coins===data.coins+185+Math.floor(end.bestRun/6),'aurora and payout granted at Whale Sound');
await close();await trace('expedition');
console.log('ending score',end.bestRun,'money',end.coins,'time',(Date.now()-started)/1000,'miles',end.sea.miles);
await page.reload();await hidden('#boot');const resumed=await get();
assert(resumed.coins===end.coins&&resumed.sea.returns===1&&resumed.crossings===1&&!resumed.run,'both endings survive reload without duplicate payout');
if(errors.length)throw errors[0];
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
