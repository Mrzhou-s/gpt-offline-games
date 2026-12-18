const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const src=name=>fs.readFileSync('src/tides/'+name+'.js','utf8');
const target='output/playwright/tides/';
const url=pathToFileURL(path.resolve('index.html')).href;
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const errors=[];const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>{console.error('ERROR',e.stack);errors.push(e)});
page.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,280))});
const snap=async(name)=>page.screenshot({path:target+name+'.png'});
const root=url;page.setDefaultTimeout(3800);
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
const phase=process.env.PHASE||'p3';
const print=async s=>console.log(await page.locator(s).innerText());
const pause=ms=>page.waitForTimeout(ms);
const state=async(sea={},base={})=>{
 const data={records:Array.from({length:24},(_,i)=>({n:sea.hold?.some(q=>q.id===i)?1:0,best:sea.hold?.find(q=>q.id===i)?.len||0})),coins:865,sound:true,sea:{exhibits:Array(24).fill(0),...sea},...base};
 await page.addInitScript(obj=>{if(!sessionStorage.getItem(obj.key)){sessionStorage.setItem(obj.key,'1');localStorage.setItem('sunset-pier.homecoming.v1',JSON.stringify(obj.data));}},{data,key:'qa'+Math.random()});
 await page.reload();
 await page.locator('#boot').waitFor({state:'hidden',timeout:15000});await pause(270);
};
const saveShot=async name=>{await shot(phase+'_'+name);const clipped=await page.evaluate(()=>[...document.querySelectorAll('#special button,#head button,#paper button,#paper,#sheetTitle,#activityHead b,#tip,#travel')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&(!document.querySelector('dialog[open]')||el.closest('dialog'))&&(r.left<-1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+6&&getComputedStyle(el).overflowX!=='visible')}).map(e=>[e.id||e.innerText.slice(0,16),e.clientWidth,e.scrollWidth])); if(clipped.length)console.log('overflow',name,clipped)};
const dock=async id=>{const pos=[[-15,-28],[-165,201],[172,215],[-16,431]][id];await state({x:pos[0],z:pos[1],open:7});await key('e');};
const desktop=async(w=1366,h=768)=>{await page.setViewportSize({width:w,height:h});await pause(260)};
const mobile=async()=>desktop(390,844);
const dialog=async()=>console.log(await page.locator('#sheetTitle').textContent());
const ans=async name=>{if(!await page.locator('[data-act='+name+']').first().isVisible())throw new Error('Cannot find '+name)};
const hidden=async s=>page.locator(s).waitFor({state:'hidden'});
const visible=async s=>page.locator(s).first().waitFor({state:'visible',timeout:17000});
const close=async()=>tap('#dismiss');
const assert=(ok,desc)=>{if(!ok)throw Error('Failed: '+desc);console.log('OK',desc)};
const toPort=async()=>{await key('e');await visible('[data-show="market"]')};
const seededHold=Array.from({length:6},(_,i)=>({id:[0,4,5,13,9,19][i],len:32,price:90,at:474,port:i%4}));
const berth={x:-15,z:-28,clock:480,hull:55,hold:seededHold};

const cases={
p1music:async()=>{
await state({x:172,z:215,open:7});
await key('Tab');await act('intro',7);await act('density',1);await saveShot('songs');
const charts=new Function("const {floor,max,round,abs,min}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v));"+src('score')+';'+src('orchestra').split('function scoreChords')[1].split('function concertNotes')[0].replace('(song,density,duo){','function chart(song,density,duo){')+';return chart(setlist[0],1,false)')();
await page.evaluate(notes=>{
  const orig=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>60&&args[0]&&args[0]-this.context.currentTime>1){
      const ac=this.context;window.qa={orig:args[0],len:this.buffer.duration,frames:0,lag:[],notes:notes.length,head:0};
      const v=window.qa,Q=notes.flatMap(q=>[[q.at,1,q.lane],[q.at+(q.len||.043),0,q.lane]]).sort((a,b)=>a[0]-b[0]);
      const next=()=>{
        const t=ac.currentTime-v.orig;
        if(t>0&&t<v.len-3){
          const offset=t-parseFloat(document.querySelector('#recitalLine').style.getPropertyValue('--part'))/100*71.8;
          if(v.frames++%5===0)v.lag.push(offset)
        }
        while(Q[0]&&Q[0][0]<=t+.012){
          const [at,down,idx]=Q.shift();document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:['KeyD','KeyF','KeyJ','KeyK'][idx],bubbles:true}));if(down)v.head++;
        }
        if(t<v.len-.5&&document.getElementById('recitalLine'))requestAnimationFrame(next)
      };requestAnimationFrame(next);
    }return orig.apply(this,args);
  }
},charts);
await act('start',7);
await page.waitForFunction(()=>window.qa?.head>=5,null,{timeout:17500});
await saveShot('concert');await mobile();await saveShot('concertPhone');await desktop(1536,864);
await page.waitForFunction(()=>window.qa?.head>=56,null,{timeout:68000});
await saveShot('concertPeak');
await page.waitForFunction(()=>document.querySelector('dialog[open]'),null,{timeout:87000});await saveShot('concertPay');await print('dialog[open]');
const stats=await page.evaluate(()=>{const q=window.qa;return {n:q.notes,strokes:q.head,duration:q.len,frames:q.frames,medianaudioerr:q.lag.sort((a,b)=>a-b)[Math.floor(q.lag.length/2)]}});
const d=await get();console.log(stats);assert(d.sea.tuned===1&&stats.duration>70&&stats.strokes===stats.n&&Math.abs(stats.medianaudioerr)<.088,'audio clock, song clear & geographic effect');
},
p1port:async()=>{
await saveShot('sea');await key('m');await saveShot('map');await esc();await key('b');
assert(!await page.locator('[data-act=refit]').count(),'open ocean has no refit');
await saveShot('supply');await close();
await state(berth);await toPort();await saveShot('port');
await open('seaStore');await act('repair');await act('refit',0);await saveShot('yard');
assert((await get()).sea.hull===100&&(await get()).sea.levels[0]===1,'repairs + fitted sail');
await esc();await open('hold');await saveShot('hold');await act('order',0);await act('sellFish',0);await act('cookSelect',0);await act('cook',0);await saveShot('galley');await esc();await act('releaseFish',1);await act('showFish',0);
const data=await get();
console.log(data.sea.hold,data.sea.stamps,data.coins,data.sea.buffs,data.sea.exhibits);
assert(data.sea.hold.length===1&&data.sea.stamps&&data.sea.exhibits[13]===1&&data.sea.buffs[0]>data.sea.clock,'sold order, market sale, cooked, released, displayed');
await act('intro',3);await act('start',3);await saveShot('tank');await page.mouse.click(870,270);await pause(730);await saveShot('feed');
await esc();if(await page.locator('dialog[open]').count())await act('abort');
await toPort();await act('quay');await saveShot('pier');await mobile();await saveShot('pierMobile');await tap('#travel');await open('inn');await act('rest',20);await saveShot('moonMobile');await desktop(1536,864);await saveShot('moon');
await tap('#resumeSea');await toPort();await open('market');await act('loadShip',0);console.log('cargo',(await get()).sea.cargo);
await mobile();await saveShot('cargo');await key('e');await saveShot('portMobile');
},
p1gates:async()=>{
await page.keyboard.down('w');await key('Space');
await visible('#docking');await page.keyboard.up('w');await key('e');await saveShot('lock');
for(const i of [1,2,3,4,4,7]){const dims=await page.evaluate(()=>{const a=document.querySelector('.lockButtons').getBoundingClientRect().top-12;const len=Math.min(a-26,innerWidth*.474,innerHeight*.788,684);return {x:innerWidth*.687-len/2,y:(a+26-len)/2,len}});
await page.mouse.click(dims.x+(i%3+.5)*dims.len/3,dims.y+(Math.floor(i/3)+.5)*dims.len/3,{button:i===1||i===3||i===7?'right':'left'})}
await print('#special');await saveShot('lock2');await act('gatePass');
await page.waitForFunction(()=>document.querySelector('#fork')?.hidden===false,null,{timeout:24500});await saveShot('fork');
const d=await get();assert(d.sea.open===1&&d.sea.perfect===1&&d.coins===180,'first full gate and payment');await act('course',2);await key('m');await saveShot('east');
},
p1hull:async()=>{
await state({x:71,z:-66,yaw:0,clock:480,hold:[]});await key('n');await pause(380);await page.keyboard.down('w');await key('Space');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sunset-pier.homecoming.v1')).sea.hull<100,null,{timeout:10000});await page.keyboard.up('w');
await saveShot('collision');const s=(await get()).sea;
assert(s.hull<100&&!s.cargo&&s.hold.length===0&&Math.abs(s.clock-480)<40,'empty ship damaged, no forced night');
await key('b');assert(!await page.locator('dialog [data-act=cookSelect],dialog [data-act=repair],dialog [data-act=refit],dialog [data-act=sellFish]').count(),'portable actions only');await act('patchHull');await close();assert((await get()).sea.hull>s.hull&&(await get()).sea.timber<s.timber,'emergency repairs used timber');await mobile();await saveShot('seaPhone');await key('m');await saveShot('mapPhone');
},
p1dive:async()=>{
await state({x:-103,z:-69,open:0}); await key('e');await saveShot('diveIntro');await act('start',1);
await page.keyboard.down('s');await page.keyboard.down('d');
await page.waitForFunction(()=>parseFloat(document.querySelector('#subMarker').style.left)>12.7);
await page.keyboard.up('d');await key('Space');await page.waitForFunction(()=>document.getElementById('boxes').textContent!=='0/3',null,{timeout:8600});
await page.keyboard.up('s');await saveShot('dive');await mobile();await saveShot('divePhone');
await page.keyboard.down('w');await visible('dialog[open]');await page.keyboard.up('w');await saveShot('divePay');
const d=await get();
assert(d.sea.fragments===1&&d.sea.finds===1&&d.sea.letters===1&&d.sea.decor===1&&d.sea.blueprints>0,'salvage granted on return only');
await act('home');await saveShot('diveHome');
},
p2fish:async()=>{
await key('f');await saveShot('angler');
await page.evaluate(()=>{let duck=false,left=false,right=false,held=false;
const send=(code,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}));
const watch=()=>{const a=document.querySelector('#rodAction');if(!a)return;
const text=document.querySelector('#rodPhase').textContent+a.textContent+' '+document.querySelector('#rodDetail').textContent;
const fight=!document.getElementById('pullUI').hidden;
let l=false,r=false,h=false;
if(text.includes('扬竿！'))h=true;
if(fight){const stress=parseFloat(document.querySelector('#lineNeedle').style.left)||40;
h=(held&&stress<70)||stress<34;l=text.includes('左扳')||text.includes('稳住')&&left;r=text.includes('右扳')||text.includes('稳住')&&right;
}
const down=fight&&text.includes('跃水');if(down!==duck)send('KeyS',duck=down);if(text.includes('深潜')&&text.includes('泄力'))h=false;
if(left!==l)send('KeyA',left=l);
if(right!==r)send('KeyD',right=r);
if(h!==held)send('Space',held=h);
requestAnimationFrame(watch)};requestAnimationFrame(watch)});
let passed=false,shots=false;
for(let i=0;i<5;i++){
 if(i){await pause(840);await key('Space');await pause(280)}
 await page.keyboard.down('Space');await pause(660);await page.keyboard.up('Space');await page.waitForFunction(()=>!document.querySelector('#pullUI').hidden||document.querySelector('#rodDetail').textContent.includes('再试'),null,{timeout:24000});
 if(await page.locator('#pullUI').isVisible()){
 await pause(1100);if(!shots){await saveShot('fight');await mobile();await saveShot('fightPhone');await desktop();shots=true}
 await page.waitForFunction(()=>!document.querySelector('#rodResult').hidden||document.querySelector('#rodDetail').textContent.includes('再试'),null,{timeout:55000});
 if(await page.locator('#rodResult').isVisible()){passed=true;break}}
 await print('#special');
}
assert(passed,'cast, bite and tension fight');await saveShot('caught');const d=await get();console.log(d.sea.hold,d.coins);
assert(d.sea.hold.length===1&&d.coins===0&&d.total===1,'livewell before sale');await act('landFish',0);
},
p1migration:async()=>{
for(const [idx,saveKey] of ['sunset-pier.progress.v1','sunset-pier.tides.v2','sunset-pier.homecoming.v1'].entries()){
const records=Array.from({length:idx?24:12},(_,i)=>({n:i%2,best:i%2*9}));
const old={records,coins:135+idx,day:2,gear:[2,1,1],town:[1,2,3],...(idx===2?{sea:{parts:31,finds:11,clock:null,hold:[{id:73},null],marks:[[-1,'a',2]]}}:{})};
await page.addInitScript(([key,data])=>{for(const k of ['sunset-pier.progress.v1','sunset-pier.tides.v2','sunset-pier.homecoming.v1'])localStorage.removeItem(k);localStorage.setItem(key,JSON.stringify(data));},[saveKey,old]);
await page.reload();await hidden('#boot');await pause(410);await key('Tab');await open('settings');
const waiter=page.waitForEvent('download');await act('export');const d=JSON.parse(fs.readFileSync(await(await waiter).path(),'utf8'));
const s=d.progress.sea;assert(d.progress.coins===135+idx&&d.progress.total===records.length/2&&s.hull===100&&s.exhibits.filter(Boolean).length===records.length/2&&s.hold.length===0,'legacy migration '+saveKey);
if(idx===2)assert(s.levels.join(',')==='1,1,0,1,1'&&s.lamp&&s.fragments===11,'ship conversion + map fragments');
const version=idx===0?2:3;d.version=version;d.progress.coins=211+idx;
await page.setInputFiles('#importSave',{name:'QA.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});await act('applySave');await pause(300);
assert((await get()).coins===211+idx,'re-import v'+version);}
},
p2aquarium:async()=>{
await state({x:-15,z:-28,clock:485,exhibits:Array(24).fill(1),decor:255,tickets:125},{coins:5500,records:Array.from({length:24},(_,i)=>({n:2,best:22}))});
await toPort();await open("aquarium");await act('collect');await act('curator',0);await act('curator',1);await page.locator('#paper').evaluate(p=>p.scrollTop=0);await saveShot("aquarium");
for(let i=0;i<4;i++)await act('scape',i);
await act('buyRoom',1);for(let i of [12,13,14,15,16,17,18,19,22])await act('assignRoom',i);
await act('buyRoom',2);for(let i of [3,7,10,11,20,21,23])await act('assignRoom',i);
const s=await get();
console.log('admission',s.coins,s.sea.exhibits,s.sea.tanks,s.sea.decor);
assert(s.sea.tanks===7&&s.sea.decor===4095&&s.sea.curator===3&&s.coins===5500+125+185-2750-1850,'three tanks + four decors + eight finds + ticket collection + two orders');
for(let room of [2,1,0]){
 if(room!==2)await act('selectRoom',room);
 await act('intro',3);await act('start',3);await pause(710);await saveShot('tank'+room);
 await page.mouse.click(824,256);await key('Space');await pause(660);await saveShot('swim'+room);
 await mobile();await saveShot('glass'+room);await desktop(1536,864);
 if(room===1){await key('f');await saveShot('lens');await page.keyboard.down('Space');await visible('dialog[open]');await page.keyboard.up('Space');await saveShot('print');await close();if(await page.locator('[data-act=exitLens]').count())await act('exitLens');}
 await act('galleryHome');
}
await mobile();await saveShot('galleryMobile');
},
p2gates:async()=>{
const coords=[[0,10],[-169,252],[169,252],[0,490]];
const solve=async(n,moves)=>{
 const dims=await page.evaluate(()=>{const b=document.querySelector('.lockButtons').getBoundingClientRect().top-12,t=26;const len=Math.min(b-t,innerWidth*.474,innerHeight*.788,684);return {x:innerWidth*.687-len/2,y:(b+t-len)/2,len}});
 for(const [i,d] of moves)await page.mouse.click(dims.x+(i%n+.5)*dims.len/n,dims.y+(Math.floor(i/n)+.5)*dims.len/n,{button:d<0?'right':'left'});
};
for(let i=0;i<4;i++){
 const [x,z]=coords[i];await state({x,z,target:i,open:[0,1,3,7][i]});await key('e');
 const original=await page.locator('#leaksNow').textContent();
 await act('gateHint');const h=await get();
 await saveShot('clue'+i);await mobile();await saveShot('keyMobile'+i);await desktop();
 assert(original===await page.locator('#leaksNow').textContent()&&h.sea.turnLocks[i]===0&&h.hints===1,'hint has no moves '+i);
 await act('resetLock');await solve([3,4,4,5][i],[[[1,-1],[2,1],[3,-1],[4,1],[4,1],[7,-1]],[[0,-1],[1,1],[3,-1],[5,1],[5,1],[6,-1],[8,-1],[9,-1],[14,-1],[15,1],[10,-1],[11,-1],[7,1]],[[0,1],[2,1],[3,1],[3,1],[4,1],[4,1],[9,-1],[10,1],[12,-1],[15,-1],[11,1],[6,1],[6,1],[5,-1],[8,1]],[[0,1],[0,1],[1,1],[2,-1],[3,1],[6,1],[6,1],[8,-1],[10,-1],[12,1],[12,1],[13,1],[15,1],[16,1],[16,1],[18,1],[18,1],[20,1],[20,1],[22,-1],[24,1],[24,1],[17,1],[7,-1],[4,1]]][i]);await saveShot('all'+i);
 await act('gatePass');
 await pause(150);const s=(await get()).sea;
 assert(s.starLocks[i]===3&&s.perfect===(1<<i)&&s.open===(1<<(i+1))-1,'3 stars, clear gate '+i);
}
await dock(0);await act('pump',0);await solve(4,[[3,-1],[4,1],[4,1],[5,-1],[7,-1],[9,1],[14,1],[14,1],[0,-1],[1,1],[2,1],[2,1]]);await saveShot('daily');await act('gatePass');
let d=await get();assert(d.sea.pumpDay[0]===1&&d.sea.streamUntil>d.sea.clock+230&&!d.sea.perfect,'daily challenge does not overwrite main locks');
},
p2shore:async()=>{
await state({x:-15,z:-28,clock:600,open:15},{stock:[0,0,1],bait:2,focus:24});await toPort();await act("quay");await saveShot('nightPort');
await mobile();
await key("Space");await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('等待'));await pause(204);await saveShot('bobber');await key('Space');await pause(280);assert((await get()).total===0&&await page.locator('#result').innerText().then(x=>x.includes('惊鱼')),'early hook loses, bait consumed');await saveShot('early');
await page.evaluate(()=>{const raw=CanvasRenderingContext2D.prototype.ellipse;
window.beats=0;let recent=0;
CanvasRenderingContext2D.prototype.ellipse=function(...args){
 if(this.canvas.id==='notes'&&args[2]===24&&args[0]<141&&args[0]>101&&performance.now()-recent>180){
  recent=performance.now();window.beats++;
  queueMicrotask(()=>{for(let type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code:'Space',bubbles:true}))});
 }
 return raw.apply(this,args);
}});
await key('Space');await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('提竿'),null,{timeout:9200});await key('Space');await visible('#notes');await saveShot('beatsMobile');await desktop();await pause(1600);await saveShot('beats');await page.locator('#notes').waitFor({state:'hidden',timeout:18000});await saveShot('moonCatch');const d=await get();const n=await page.evaluate(()=>window.beats);
console.log('night',n,d.sea.hold,d.beats);assert(d.total===1&&d.sea.hold[0].id>=12&&n>=8&&n<=16&&d.beats===n,'night wait, bite, 8-16 beats, stored');
},
p2equip:async()=>{
await state({x:-15,z:-28,clock:480,chum:3,levels:[0,0,1,3,2]},{coins:5900});
await toPort();await open('workshop');await act('section',3);await saveShot('gear');for(const id of [2,4,8,10])await act('fitRig',id);
await mobile();await saveShot('gearSmall');await desktop();await act('section',1);await act('buy',2);await close();let d=await get();
assert(d.sea.rig.join()==='2,1,2,1'&&d.bait===2&&d.stock[2]===1,'rig & bait');
await key('f');await act('primeChum');await saveShot('primed');await page.keyboard.down('Space');await pause(330);await saveShot('charging');await page.keyboard.up('Space');await pause(1100);
d=await get();assert(d.bait===0&&!d.stock[2]&&d.sea.chum===2&&!d.sea.baited,'one charge, one chum and bait');
await key('f');await page.reload();await hidden('#boot');await key('b');await saveShot('reloaded');await close();
await state({x:109,z:133,clock:617,open:3,levels:[2,1,0,4,1],chum:2});await key('f');await saveShot('nightSonar');await key('l');await mobile();await saveShot('nightSonarMobile');
},
p2letter:async()=>{
await state({...berth,open:7,finds:1,forwarded:1,replyDone:1},{coins:2400});
await key('Tab');await act('intro',7);await act('density',1);await act('trackSong',3);await act('stagePick',1);await act('buyHall',1);await act('buyFolio',3);await act('rollSpeed',1);await saveShot('postPreview');
const charts=new Function("const {floor,max,round,abs,min}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v));"+src('score')+src('encore')+';'+src('orchestra').split('function scoreChords')[1].split('function concertNotes')[0].replace('(song,density,duo){','function chart(song,density,duo){')+';return chart(setlist[3],1,false)')();
await page.evaluate(notes=>{
  const orig=AudioBufferSourceNode.prototype.start;
  const create=AudioContext.prototype.createBiquadFilter;window.bandEQ=[];
  const target=AudioParam.prototype.setTargetAtTime;
  AudioContext.prototype.createBiquadFilter=function(){const n=create.call(this);n.gain.eq=n;return n};
  AudioParam.prototype.setTargetAtTime=function(v,...args){if(this.eq)bandEQ.push([this.eq.type,v]);return target.call(this,v,...args)};
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>50&&args[0]&&args[0]-this.context.currentTime>1){
      const ac=this.context;window.qa={orig:args[0],len:this.buffer.duration,frames:0,lag:[],notes:notes.length,head:0};
      const v=window.qa,Q=notes.map((n,i)=>({...n,at:n.at+(i===1?.096:i===4?-.09:0)})).filter((n,i)=>i!==11).flatMap(q=>[[q.at,1,q.lane],[q.at+(q.len||.043),0,q.lane]]).sort((a,b)=>a[0]-b[0]);
      const next=()=>{
        const t=ac.currentTime-v.orig;
        if(t>0&&t<v.len-3){
          const offset=t-parseFloat(document.querySelector('#recitalLine').style.getPropertyValue('--part'))/100*window.qa.len;
          if(v.frames++%5===0)v.lag.push(offset)
        }
        while(Q[0]&&Q[0][0]<=t+.012){
          const [at,down,idx]=Q.shift();document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:['KeyD','KeyF','KeyJ','KeyK'][idx],bubbles:true}));if(down)v.head++;
        }
        if(t<v.len-.5&&document.getElementById('recitalLine'))requestAnimationFrame(next)
      };requestAnimationFrame(next);
    }return orig.apply(this,args);
  }
},charts);
await act('start',7);
await page.waitForFunction(()=>window.qa?.head>=5,null,{timeout:17500});
await saveShot('postLive');await mobile();await saveShot('postPhone');await desktop(1536,864);
await page.waitForFunction(()=>window.qa?.head>=56,null,{timeout:68000});
await saveShot('postFever');
await page.waitForFunction(()=>document.querySelector('dialog[open]'),null,{timeout:87000});await saveShot('postResult');await print('dialog[open]');
const stats=await page.evaluate(()=>{const q=window.qa;return {n:q.notes,strokes:q.head,duration:q.len,frames:q.frames,medianaudioerr:q.lag.sort((a,b)=>a-b)[Math.floor(q.lag.length/2)]}});
const d=await get();console.log(stats);assert(d.sea.tuned===8&&d.sea.chants[3]>d.sea.clock&&d.sea.stagePhotos===8&&stats.duration>58&&stats.strokes===stats.n-1&&Math.abs(stats.medianaudioerr)<.088,'audio clock, song clear & geographic effect');const eq=await page.evaluate(()=>bandEQ),result=await page.locator('dialog[open]').innerText();console.log(eq.slice(0,12));
assert(eq.find(q=>q[1]<-4)&&eq.find(q=>q[1]>1)&&/Early 提前 [1-9]/.test(result)&&/Late 落后 [1-9]/.test(result),'detuned notes Early+Late, miss dim and Fever brightening');
assert(d.sea.pairedSongs===8&&d.sea.chants[3]-d.sea.clock>=259,'one return letter plus real harbor performance unlocks coda & adds 20 seconds');
await act('photoDuet',3);await saveShot('letterPhoto');await act('playReply',3);await pause(2150);await saveShot('realCoda');await act('photoDuet',3);await act('intro',7);await ans('stagePick');
},
p2fire:async()=>{
await state({...berth},{coins:2360});
await key('Tab');await act('intro',7);await act('trackSong',4);await act('stagePick',2);
await saveShot('drumPreview');await act('buyFolio',4);await act('buyHall',2);
await act('players',1);await act('density',2);await act('rollSpeed',1);await act('rollSpeed',1);await act('timing',10);
const d=await get();assert(d.sea.rollSpeed===2&&d.sea.songOffset===10&&d.sea.folios===23&&d.sea.backdrop===2&&d.coins===460,'stage, adjustment, folio & coins');
await mobile();await saveShot('stagePhone');await act('start',7);
await pause(2780);await saveShot('drumPhone');await desktop(1536,864);await saveShot('drumLive');await esc();
const progress=()=>page.locator('#recitalLine').evaluate(el=>el.style.getPropertyValue('--part'));
const t0=await progress();await pause(610);assert(t0===await progress(),'pause freezes judgment line');
await act('close',0);await pause(740);assert((await progress())!==t0,'resume');await leave();
await state({open:7,letters:6,x:12,z:76});await key('Tab');await act('intro',7);await act('trackSong',3);await ans('start');await act('trackSong',4);
assert(await page.locator('[data-act=buyFolio]').isDisabled(),'no shop at sea; two salvaged letters unlock theme');
},
p2import:async()=>{
await state({x:20,z:-60,open:7});await key('Tab');await act('intro',7);await act('trackSong',5);
await page.locator('#importSong').setInputFiles('src/tides/assets/letter.mp3');
await visible('#wavePreview');await act('density',2);await saveShot('localReader');await mobile();await saveShot('localPhone');
const details=await page.evaluate(async source=>{
 const orig=AudioBufferSourceNode.prototype.start;
 const og=AudioParam.prototype.setTargetAtTime;
 const create=AudioContext.prototype.createBiquadFilter;
 const tone=OscillatorNode.prototype.start;window.gains=[];window.oscs=[];
 AudioContext.prototype.createBiquadFilter=function(){const filter=create.call(this);filter.gain.kind=filter;return filter};
 AudioParam.prototype.setTargetAtTime=function(v,...args){if(this.kind&&this.kind.type.endsWith('shelf'))gains.push([this.kind.type,v]);return og.call(this,v,...args)};
 OscillatorNode.prototype.start=function(t){oscs.push([t,this.context.currentTime]);return tone.call(this,t)};
 AudioBufferSourceNode.prototype.start=function(...args){
  if(this.buffer?.duration>45&&args[0]-this.context.currentTime>1){
   const ac=this.context,buffer=this.buffer;
   const analysis=new Function('buffer',"const {abs,min,max,floor,round}=Math;const clamp=(v,a=0,b=1)=>min(b,max(a,v));"+source+";return analyzePCM(buffer,new AbortController().signal).then(r=>mapToKeys({...r,buffer},false,2).notes)");
   analysis(buffer).then(notes=>{
    const Q=notes.slice(0,33).flatMap((q,i)=>[[q.at,1,q.lane],[q.at+(q.len||.048),0,q.lane]]).sort((a,b)=>a[0]-b[0]);
    window.vtest={notes:notes.length,duration:buffer.duration,hits:0,bad:false};
    const advance=()=>{const t=ac.currentTime-args[0];
      while(Q.length&&Q[0][0]<=t+.011){
        const [at,down,i]=Q.shift();
        document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:['KeyD','KeyF','KeyJ','KeyK'][i],bubbles:true}));
        if(down)vtest.hits++;
      }
      if(Q.length)requestAnimationFrame(advance);else {vtest.done=t;vtest.tones=oscs.filter(([t,now])=>now-args[0]>.15).length}
    };advance();
   });
  }
  return orig.apply(this,args);
 };
 return document.querySelector('.beatFacts b').textContent;
},src('music'));assert(parseInt(details)>80,'decoded PCM mapped to keys');await act('start',7);await page.waitForFunction(()=>window.vtest?.done,null,{timeout:27000});
await saveShot('localLive');await pause(1500);const x=await page.evaluate(()=>({...vtest,miss:gains.slice(0,4),score:document.querySelector('#concertCombo').textContent}));console.log(x);
assert(x.tones===0&&x.hits===33&&parseInt(details)===x.notes&&x.miss.some(q=>q[1]<0)&&/命中 3[0-3]/.test(x.score),'soft taps, no oscillators, real missed note shelf dip');await leave();
},
p2moor:async()=>{
await state({x:172,z:215,clock:320,open:7});
await toPort();assert(await page.locator('[data-act=quay]').innerText().then(t=>t.includes('夜钓')),'eastern mooring at 10:40');
await mobile();await saveShot('east');await act('quay');await saveShot('eastPier');const night=await get();
assert(night.night&&night.sea.clock>=320&&night.sea.clock<360,'moonport keeps true clock');
await tap('#resumeSea');await desktop();await state({x:-165,z:201,clock:1150,open:7,hold:seededHold},{coins:76});
await toPort();assert(await page.locator('[data-act=quay]').count()===0,'no daytime pier outside home and east');
await saveShot('cupPort');await act('joinCup');await saveShot('festival');const d=await get();
assert(d.coins===48&&d.sea.entered===2&&d.sea.hold.length===6,'full hold allowed at rotating festival, entry deducted once');
},
p3air:async()=>{
await saveShot('start');await key('m');await saveShot('atlas');await open('forecast');await saveShot('forecast');await close();await mobile();await saveShot('startSm');await desktop();
for(const [id,x,z,yaw,clock] of [['rain',0,-41,0,242],['fog',116,205,0,16],['gale',-18,71,-.45,345],['fish',21,-47,0,551],['flow',0,-34,.05,481],['fork',0,46,0,507],['vortex',-68,74,0,504]]){
 await state({x,z,yaw,open:15,perfect:15,clock});
 await pause(389);await saveShot(id);console.log(id,await page.locator('#sealCount').textContent(),await page.locator('#windPin span').textContent());
}
await mobile();await key('m');await saveShot('midChart');await close();await tap('#windPin');await saveShot('midInfo')
},
p3trade:async()=>{
await state({...berth,open:0,hold:[]},{coins:13800});await toPort();await open('market');await saveShot('firstMarket');
assert(!await page.locator('[data-act=loadShip][data-id="4"]').count(),'specialty requires lock');await close();
await state({...berth,hold:[],open:15,perfect:1,visits:7,levels:[2,4,0,0,0],blueprints:1},{coins:8400});await toPort();await open('seaStore');
const pre=(await get()).sea.soundings.join();await act('survey',0);await act('refit',0);
assert((await get()).sea.soundings.join()!==pre&&(await get()).sea.levels[0]===3&&!(await get()).sea.blueprints&&await page.locator('[data-act=refit][data-id="0"]').isDisabled(),'survey, level 3 consumes blueprint, level 4 gated');
await act('lightPort',0);await esc();await open('market');await act('section',1);const tape=await page.locator('.tapeGrid').innerText();await saveShot('rates');
await mobile();await saveShot('ratesMobile');await act('section',2);await act('hireShip');await saveShot('shipHire');await act('charterRun',0);
assert((await get()).sea.tender.runs===3,'hire, commission three runs');await act('section',0);await act('pickBuyer',17);await act('setCrates',2);await saveShot('marketMobile');await desktop(1536,864);await saveShot('market');
const before=(await get()).coins;await act('loadShip',4);await pause(500);
const d=await get(),s=d.sea;assert(s.cargo?.qty===2&&s.cargo.item===4&&s.cargo.to===1&&s.cargo.paid+d.coins===before&&s.target===5,'paid chosen goods and selected port, qty two');
await saveShot('bound');await mobile();await saveShot('boundMobile');
await state({...s,x:-165,z:201,cargo:{...s.cargo,time:35},clock:654,tender:{...s.tender,runs:1,rest:.24}},{coins:d.coins});await pause(780);await toPort();await open('market');await saveShot('arrival');await act('unload',1);const sale=await get();
assert(!sale.sea.cargo&&sale.sea.post===1&&sale.sea.manifest[4]===2&&sale.sea.demand[12]>sale.sea.clock&&sale.sea.lastSale.received===sale.coins-d.coins,'port payout, local supply and ledger');
await act('section',1);assert(await page.locator('.tapeGrid').innerText()!==tape,'quotes change over time');await act('section',2);await act('takeFreight');assert((await get()).coins>sale.coins&&(await get()).sea.tender.bank===0,'single collection of tender fees');
console.log('ledger',sale.sea.lastSale);await close();
await state({...berth,clock:833,open:7,cargo:{origin:1,time:29,hits:1}});await toPort();const old=(await get()).sea.cargo;
assert(old.item===1&&old.to===2&&old.paid===75&&old.hits===1,'legacy shipment preserved');await open('market');await act('unload',0);assert((await get()).sea.lastSale.to===0,'cargo can be sold at alternate port');
},
p3home:async()=>{
const map=[4,-1,2,5,1,7,0,8,6,-1,3,9,-1,-1,-1,-1];
await state({...berth,x:-9,yaw:-1.47,miles:481,open:7,levels:[2,0,3,2,1]}, {town:map,coins:4932});
await toPort();let s=(await get()).sea;
assert(s.timber===3&&s.lastLumber>=481,'returned after 350m, timber credited');
await close();await toPort();assert((await get()).sea.timber===3,'cannot collect twice');
await open('seaStore');await page.locator('.shipGauge').last().scrollIntoViewIfNeeded();await saveShot('gauges');await esc();
await act('intro',5);await act('start',5);await saveShot('town');await act('plans');await saveShot('plans');await mobile();await saveShot('plansS');
await act('pageant');await saveShot('themesS');await act('dress',1);
await saveShot('carpS');await desktop(1536,864);await saveShot('carp');
await act('home');await saveShot('carpDock');await toPort();await act('intro',5);await act('start',5);await act('dusk');
await act('pageant');await act('dress',2);await saveShot('rabbit');await mobile();await saveShot('rabbitS');await act('home');await saveShot('rabbitDockS');await desktop();await saveShot('rabbitDock');
await page.reload();await hidden('#boot');await pause(440);s=(await get()).sea;
assert(s.theme===2&&s.charter===7&&s.clock>=600&&(await get()).coins===1492,'kept both purchases, world rest, active dress and funds');
await toPort();await act('intro',5);await act('start',5);await act('pageant');await act('dress',1);assert((await get()).coins===1492,'stored pageant free to change');
},
p3drift:async()=>{
const caster=async(x,z,yaw=0)=>state({x,z,yaw,clock:480,hold:[],open:0});
await caster(18,-101,1.32);await saveShot('junk');await key('m');await saveShot('driftAtlas');await close();
await key('e');await saveShot('errand');await act('takeMail');const bill=await get();assert(bill.sea.errand.to===0&&bill.sea.target===4&&bill.sea.driftDone===1,'cat courier accepted at sea');await key('Tab');await saveShot('errandAtSea');await close();
await state({...bill.sea,x:-15,z:-28});await toPort();await act('landMail');let got=await get();
assert(!got.sea.errand&&got.sea.carried===1&&got.coins===865+bill.sea.errand.fee+36,'errand + timed delivery at berth');await close();
await caster(-22,-81,.39);await saveShot('bottle');await key('e');await saveShot('bottleInfo');await mobile();await saveShot('bottleInfoS');
got=await get();assert(got.sea.surveys&&got.sea.driftDone===2&&got.sea.bottles===1,'bottle to bathymetry');
await close();await page.reload();await hidden('#boot');await pause(510);assert(!await page.locator('#docking').isVisible(),'bottle not duplicated');
await caster(-68,-41);await saveShot('boards');await key('e');got=await get();assert(got.sea.driftDone===4&&got.sea.timber===4,'found wood to repair hull');
await caster(-120,-26);await saveShot('birdsS');await desktop();await saveShot('birds');await key('e');await saveShot('hunting');assert((await page.locator('.rodPlace').innerText()).includes('白翅猎场'),'white wing fishing from bird flock');

},
p3ink:async()=>{
await state({...berth,x:0,z:68,hold:[],open:1,finds:5,buoys:5,stagePhotos:1,tuned:1});
await visible('#catSignal');await saveShot('note');await mobile();await saveShot('noteS');await tap('#catSignal');await saveShot('inkS');await act('course',4);await key('m');await act('jump',4);await toPort();await saveShot('mailPortS');await act('brine',0);await act('passPaper',0);await saveShot('answerS');
let s=(await get()).sea;assert(s.forwarded===1&&s.readMail===1&&!s.replyDone,'first delivery to ginger writes a response');
const printing=page.waitForEvent('download');await act('printMail',0);const photo=await printing;await photo.saveAs(target+phase+'_card.png');
assert(fs.statSync(target+phase+'_card.png').size>70000,'picture postcard saved');
await desktop(1536,864);await saveShot('answer');await act('course',6);await toPort();await act('brine',2);await act('passPaper',2);await act('course',6);await key('m');await act('jump',6);await toPort();await saveShot('moonLetters');
await act('brine',0);await act('passPaper',0);await saveShot('accepted');await open('letters');await act('brine',2);await act('passPaper',2);await open('letters');await saveShot('letterBox');
s=(await get()).sea;assert(s.replyDone===5&&s.forwarded===5&&await page.locator('[data-act=reunite]').isVisible(),'physical second deliveries and a regional song unlock dinner');
await act('reunite');await act('meet');await pause(2800);await saveShot('seated');await act('home');await page.reload();await hidden('#boot');await toPort();await act('askCat',1);await saveShot('bond');assert((await get()).sea.replyDone===5,'relationship persists');
},
p3run:async()=>{
const fullSea={...berth,hold:[],open:15,perfect:15,finds:255,buoys:15,tuned:1,stamps:3,visits:15};
const arc=(seed,rest={})=>({runs:1,run:{seed,route:[],charms:[],hull:3,score:0,...rest}});
await state({...fullSea,finds:127});await toPort();assert(!await page.locator('[data-show=run]').isVisible(),'seven fragments insufficient');
await state(fullSea);await toPort();await open('run');await act('newRun');await saveShot('voyageOptions');assert(!!(await get()).run,'all eight first departure');
await state(fullSea,arc(1));await toPort();await open('run');await act('leg',2);
let d=await get();assert(d.run.mark===2&&d.sea.target===5&&d.sea.x===-15&&await page.locator('#landName').isVisible(),'choosing a leg plots real course, never teleports');
await page.reload();await hidden('#boot');await key('j');await open('run');await saveShot('pending');
assert(!(await page.locator('[data-act=enterLeg]').count())&&(await get()).run.mark===2,'locked outside the course, saved mark');await act('course',5);await key('m');await saveShot('runAtlas');await act('jump',5);await toPort();
await mobile();await open('run');await saveShot('atQuest');await act('enterLeg',2);await saveShot('galeQuest');await esc();await act('quitRace');await saveShot('questLoss');d=await get();
assert(d.run.hull===2&&d.run.failed===1&&d.sea.hull===55&&d.run.mark===2&&await page.locator('#landName').isVisible(),'failure costs one challenge heart not hull; remains in world');
await act('resume');await act('leg',0);await key('m');await act('jump',4);await toPort();await open('run');
await act('enterLeg',0);await visible('#action');await saveShot('runCast');await leave();await close();assert((await get()).run.hull===1&&await page.locator('#landName').isVisible(),'day fishing abort returns to same world');
await desktop();
await state({...fullSea,x:172,z:215,hold:[]},arc(3,{mark:1}));await toPort();await open('run');await act('enterLeg',1);
await page.evaluate(()=>{const raw=CanvasRenderingContext2D.prototype.ellipse;
window.beats=0;let recent=0;
CanvasRenderingContext2D.prototype.ellipse=function(...args){
 if(this.canvas.id==='notes'&&args[2]===24&&args[0]<141&&args[0]>101&&performance.now()-recent>180){
  recent=performance.now();window.beats++;
  queueMicrotask(()=>{for(let type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code:'Space',bubbles:true}))});
 }
 return raw.apply(this,args);
}});
await key('Space');await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('提竿'),null,{timeout:9200});await key('Space');await visible('#notes');await saveShot('runNotes');
await visible('[data-act=resume]');await act('resume');await saveShot('questCharm');
assert((await get()).run.route.join()==='1'&&(await get()).sea.hold.length===1,'night challenge fish kept in sea hold');await act('charm');await close();
assert((await get()).run.charms.length===1&&Math.abs((await get()).sea.z-215)<1,'charm earned at the actual pier');
await state({...fullSea,x:282,z:391},arc(5,{mark:3}));await key('e');await saveShot('wreckOptions');await act('landOrdinary');await ans('start');await close();
await key('e');await open('run');await act('enterLeg',3);await visible('#subMarker');await leave();await close();
assert((await get()).sea.blueprints===0&&await page.locator('#landName').isVisible(),'wreck remains usable; no bonus on abort');
await state({...fullSea,x:0,z:490},arc(5,{mark:4}));await key('e');await open('run');await act('enterLeg',4);await saveShot('gateQuest');await leave();await close();
assert((await get()).sea.perfect===15&&await page.locator('#landName').isVisible(),'run watercourse cannot corrupt open gates');
},
p3life:async()=>{
await pause(1040);await saveShot('first');
await state({x:9,z:-33,yaw:0,clock:480,open:1,miles:478,target:39});await key('c');await pause(740);await saveShot('fin');await pause(3333);await saveShot('breath');
let s=(await get()).sea;console.log('heard',s.calls,s.songTide,s.clock,s.target);
assert(s.calls===1&&s.songTide>s.clock&&s.target===14&&!s.finds,'slow drifting attracts rare fish and identifies but does not loot cache');
await key('j');await act('section',3);await saveShot('voices');await mobile();await saveShot('voicesS');await close();
await page.reload();await hidden('#boot');assert((await get()).sea.calls===1,'wild song survives reload');
await state({x:211,z:125,yaw:.21,open:15,clock:502,miles:282,target:42});await key('c');await pause(750);await saveShot('jadeSeaS');await desktop(1536,864);await saveShot('jadeSea');
await state({x:191,z:102,yaw:-.066,open:15,clock:588,miles:492});await pause(2850);await saveShot('jadeBreach');await pause(810);await saveShot('jadeDive');
},
p3pod:async()=>{
const bay={x:0,z:601,target:22,open:15,tuned:4,stamps:1,finds:3,release:1,clock:1180};
for(const change of [{tuned:0,stamps:1,finds:0},{open:11},{tuned:0},{stamps:0,finds:255},{stamps:15,finds:0},{finds:1}]){
 await state({...bay,...change});await key('e');await visible('[data-act=callWhales]');
 assert(await page.locator('[data-act=callWhales]').isDisabled()&&!(await page.locator('[data-act=runWhale]').count()),'no shortcut '+JSON.stringify(change));
 if(change.finds===1){await mobile();await saveShot('echoGateS');}
}
await state(bay);await key('e');await saveShot('bellS');await desktop(1536,864);await act('callWhales');
await pause(2690);await saveShot('whalesRise');await pause(1190);await saveShot('whales');await pause(1640);await saveShot('whalesAtSea');
await visible('[data-act=runWhale]');await saveShot('trueEnding');let d=await get();
assert(d.coins===1245&&d.sea.returns===1&&d.sea.open===15,'three echoes and a 380 first clear reward');
await close();await key('e');await act('callWhales');await mobile();await pause(3380);await saveShot('whalesAtSeaS');await act('skipShow');
d=await get();assert(d.coins===1245&&d.sea.returns===2,'encore is not a currency tap');
await act('runWhale');await saveShot('raceS');assert((await page.locator('#skipper').innerText()).includes('0 / 12'),'12 real start rings available');await esc();await act('quitRace');await close();
},
p3opening:async()=>{
const start=Date.now();
await page.keyboard.down('w');await key('Space');
await visible('#docking');await page.keyboard.up('w');await key('e');await saveShot('openLock');
for(const i of [1,2,3,4,4,7]){const dims=await page.evaluate(()=>{const a=document.querySelector('.lockButtons').getBoundingClientRect().top-12;const len=Math.min(a-26,innerWidth*.474,innerHeight*.788,684);return {x:innerWidth*.687-len/2,y:(a+26-len)/2,len}});
await page.mouse.click(dims.x+(i%3+.5)*dims.len/3,dims.y+(Math.floor(i/3)+.5)*dims.len/3,{button:i===1||i===3||i===7?'right':'left'})}
await print('#special');await saveShot('openLock2');await act('gatePass');
await page.waitForFunction(()=>document.querySelector('#fork')?.hidden===false,null,{timeout:24500});await saveShot('openFork');
const d=await get();assert(d.sea.open===1&&d.sea.perfect===1&&d.coins===180,'first full gate and payment');
await key('Tab');await act('recover');await act('recover');await toPort();await act('quay');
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
const pulses=await dayCast(true);
await saveShot('firstCatch');const fish=await get();console.log(fish.sea.hold, pulses,'tension cycles');
assert(fish.sea.hold.length===1&&fish.coins===180,'first normal catch goes into hold without immediate payment');
await tap('#resumeSea');await toPort();await open('hold');await act('sellFish',0);
const proceeds=(await get()).coins;console.log('gross',proceeds);
await esc();await open('seaStore');await act('refit',0);await saveShot('firstSail');
const paid=await get();console.log('net',paid.coins,'elapsed seconds',(Date.now()-start)/1000,'world seconds',paid.sea.clock-d.sea.clock);
assert(!paid.sea.hold.length&&paid.sea.levels[0]===1&&paid.coins>=75&&proceeds>200&&paid.coins===proceeds-125,'fresh start -> gate -> fishing -> market -> sail, cash on hand');
await page.reload();await hidden('#boot');await pause(300);const rec=await get();
assert(rec.sea.open===1&&rec.coins===paid.coins&&rec.sea.levels[0]===1&&rec.total===1,'reload kept first voyage');
},
p3helm:async()=>{
const driveCourse=async(gale,levels=[2,2,2,2,2],sharp=false)=>{
 const prefs={clock:466,open:15,tuned:4,stamps:5,finds:7,returns:1,levels};
 const name=sharp?(gale?'gold':'starlight'):gale?'gale':'podRace',action=gale?'gale':'runWhale';
 if(sharp){
 const initial=await get();
 await state({...initial.sea,x:gale?-165:0,z:gale?201:601},{coins:initial.coins});
 const track=(await get()).sea.wakes[gale?0:1];
 assert(track?.splits.length===(gale?10:12)&&track.samples.length>=150&&track.splits.at(-1)===(gale?initial.sea.galeBest:initial.sea.courseBest),'new ghost survived reload, with all gate times');
 await key('e');await act('chaseWake',gale?0:1);
 }else{
 await state({...prefs,...(gale?{x:-165,z:201,target:5}:{x:0,z:601,target:22})});await key('e');await act(action);}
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
 const d=await get();
 if(sharp){
 assert(d.sea.crests===(gale?1:2)&&d.sea.seaSilk===(gale?1:2)&&d.sea.centerBest[gale?0:1]>=(gale?5:6),'chased recorded pace; new hull trails');
 await close();await state({...d.sea,x:0,z:-57,clock:480,yaw:0},{coins:d.coins});await page.keyboard.down('w');await key('Space');await pause(960);await saveShot(name+'Wake');await page.keyboard.up('w');return;
 }
 assert((gale?d.sea.galeBest:d.sea.courseBest)>0&&d.coins===1085&&(!gale||d.routes===1&&d.gates===10),'completed '+name+' by reading the live compass and steering normally');
 await act(action);await visible('#knots');
 await tap("#racePause");await act('quitRace');await close();
 assert((await get()).coins===1085,'restarted + quit without extra money');
};
await driveCourse(true);await driveCourse(true,[2,2,2,2,2],true);await mobile();await driveCourse(false);await driveCourse(false,[2,2,2,2,2],true);
},
p3stars:async()=>{
const run={seed:14811,route:[1,2,4,0],charms:[0,6,3,7],hull:2,score:1214,stars:0,mark:5};
await state({x:0,z:601,open:15,finds:255,target:22},{run,runs:1,coins:233});
const rng=new Function(src("core").split('function seedRandom')[1].split('function surface')[0].replace('(seed)','return function(seed)'))();
const seq=i=>{const ran=rng(run.seed*49+i*33);let out=[];for(let n=0;n<4+i;n++){let j=Math.floor(ran()*6);out.push(j===out[n-1]?(j+1+n%4)%6:j)}return out;};
const enter=async()=>{await key('e');await open('run');await act('enterLeg',5);await visible('#echoRound')};
const wait=async()=>page.waitForFunction(()=>document.getElementById('echoPrompt')?.textContent.includes('照顺序'),null,{timeout:16700});
const play=async i=>{for(const n of seq(i)){await key(String(n+1));await pause(98)}};
await enter();await pause(1340);await saveShot('starsFirst');await wait();await play(0);await page.waitForFunction(()=>document.getElementById('echoRound')?.textContent.includes('2 / 3'));await page.reload();await hidden('#boot');
let d=await get();assert(d.run.stars===1&&d.run.mark===5&&d.coins===233,'constellation checkpoint without paying final purse');
await mobile();await enter();await wait();await act('replay');await pause(1980);await saveShot('starsListenS');await wait();await play(1);
await wait();await saveShot('starsS');for(const n of seq(2)){await page.mouse.click(390*(.181+(n%3)*.319),844*(n<3?.46:.632));await pause(86)}
await pause(1910);await saveShot('starCurtainS');await visible('dialog[open] [data-act=course]');await saveShot('starResultS');
d=await get();console.log(d.coins,d.bestRun,d.crossings);
assert(d.coins===233+185+310&&d.bestRun===1860&&d.aurora&&d.crossings===1&&!d.run,'last three melodies; 1860, 495 coins and northern lights');
await page.reload();await hidden('#boot');d=await get();assert(d.coins===728&&d.crossings===1&&!d.run&&d.sea.z>599,'ending persists, no replay dupe or teleport')
},
p3reprise:async()=>{
const nav=async()=>{await key('Tab');await open('letters')};
await state({...berth,open:15,stagePhotos:31,tuned:31,pairedSongs:31,finds:255});await nav();await act('photoDuet',3);
assert(!await page.locator('[data-act=playReply]').count(),'a picture by itself cannot unlock the coda');
await state({...berth,open:15,stagePhotos:31,tuned:31,pairedSongs:31,finds:255,forwarded:1,replyDone:1,readMail:1});
await page.evaluate(()=>{
 const raw=AudioBufferSourceNode.prototype.start;
 window.codas=[];
 AudioBufferSourceNode.prototype.start=function(...args){
 const len=this.buffer?.duration;
 if(len>12&&len<21){
 const y=this.buffer.getChannelData(0);let peak=0,sq=0;for(let i=0;i<y.length;i+=8){peak=Math.max(peak,Math.abs(y[i]));sq+=y[i]**2}
 const row={len,peak,rms:Math.sqrt(sq*8/y.length),out:false};window.codas.push(row);this.addEventListener('ended',()=>row.out=true);
 }
 return raw.apply(this,args)
 };
});
await nav();const atStart=await get();
for(let i=0;i<5;i++){
 if(i){await close();await nav()}
 if(i===1)await mobile();if(i===2)await desktop(1536,864);
 await act('photoDuet',i);await act('playReply',i);
 await page.waitForFunction(id=>window.codas.length>id,i,{timeout:11000});
 await pause(i===1?3830:i===3?9400:i===4?11580:1400);await saveShot('song'+i);
 if(i===3){
  const download=page.waitForEvent('download');await act('catchReply',i);const dest=target+phase+'_swallows.png';await (await download).saveAs(dest);
  assert(fs.statSync(dest).size>200000,'take a full-size frame home');
  await page.waitForFunction(()=>document.getElementById('duetLine').textContent.includes('收信的人'),null,{timeout:13400});await saveShot('replyPoster');
 }
}
await close();await pause(150);
const data=await page.evaluate(()=>window.codas);console.log(data);
assert(data.length===5&&data.every(a=>a.out&&a.peak<1&&a.rms>.075)&&new Set(data.map(x=>x.len)).size===5,'five distinct decodable chamber replies audible and stop on exit');
assert((await get()).coins===atStart.coins,'no money for watching the reply');
},
p3canvas:async()=>{
await saveShot('amber');
await tap('#helmSwitch');await saveShot('canvas');await act('setInk',1);await saveShot('reed');
const before=await get();
const printing=page.waitForEvent('download');await act('snapScene');const photo=await printing;await photo.saveAs(target+phase+'_jadeCard.png');
assert(fs.statSync(target+phase+'_jadeCard.png').size>290000,'captured original scene without UI');
await act('setInk',0);await act('setInk',1);await saveShot('reedReturn');
const after=await get();
assert(before.sea.inkStyle===1&&after.sea.clock===before.sea.clock&&after.sea.x===before.sea.x&&after.sea.z===before.sea.z&&after.coins===before.coins&&after.sea.levels.join()===before.sea.levels.join(),'both art directions share one location, clock, upgrades and economy');
await close();await saveShot('jade');await mobile();await saveShot('jadePhone');
await tap('#helmSwitch');await saveShot('jadeModal');await close();await page.reload();await hidden('#boot');
assert((await get()).sea.inkStyle===1,'paint preference persisted');await key('v');await act('setInk',0);await close();await desktop(1536,864);
for(const [id,clock,x,z,yaw,inkStyle,levels] of [
 ['noon',321,0,-41,0,0,[]],['windShip',498,0,44,1.118,1,[2,2,1,0,1]],['blueShip',547,173,114,0,1,[0,1,0,1,1]],['fullReed',585,191,102,-.066,1,[3,3,3,3,3]],['curtains',627,-5,555,0,1,[]]]){
 await state({x,z,yaw,clock,inkStyle,open:15,levels},{crossings:1,aurora:true});
 await saveShot(id);
}
await key('Tab');await open('studio');await open('credits');await saveShot('credit');await mobile();await saveShot('creditS');
},
p3wrecks:async()=>{

const sites=new Function("return "+src("waters").split("const caches=")[1].split(";")[0])();
let prev={open:15,clock:480,levels:[1,2,1,1,2]},total=0;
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
async function atSea(idx,order,name){
 const {x,z}=sites[idx],seal=[0,0,1,1,1,1,2,2][idx];
 await state({...prev,x,z,target:idx+14},{gear:[0,0,0,3]});await key('e');await visible('[data-act=start]');
 if(name==='wreck7'||name==='wreck2')await saveShot(name+'Intro');
 await act('start',1);await visible('#subMarker');
 assert(await page.locator('#mark'+seal+'.sealed').count()===1,'mail chest '+(seal+1)+' at '+sites[idx].name);
 for(const i of order){
  if(i)await seek('key',i);
  await seek('mark',i,i===seal?name:false,i!==seal&&i===0?84:null);
 }
 const pay=await get();
 assert((pay.sea.finds||0)===(prev.finds||0),'no instant rewards before surfacing');
 await keys('w');await visible('dialog[open]');await keys('');await print('#paper');
 if(name==='wreck7'||name==='missed'||name==='wreck2')await saveShot(name+'Pay');
 const s=(await get()).sea;
 if(order.includes(seal))total|=1<<idx;
 assert(s.hauls[idx]>=order.length&&s.blueprints===(prev.blueprints||0)+order.length,'hauled physical loot '+order.length);
 assert(s.finds===total&&(s.decor&255)===total&&s.letters===total&&s.fragments===total,'only whole sealed mail advances chart '+total);
 prev=s;
}
await atSea(6,[0],'missed');
for(let site=0;site<8;site++){
 if([1,4,7].includes(site))await mobile();else await desktop(...(site===6?[1536,864]:[]));
 await atSea(site,site===0?[0,1,2]:[[0],[0],[1],[1],[1],[1],[2],[2]][site],'wreck'+site)
}
assert(prev.fragments===255&&prev.hauls[0]===3&&prev.blueprints===11,'eight distinct recoveries, without collecting every box for late wrecks');
},
p3spirit:async()=>{

const start={x:0,z:-41,open:15,clock:480};
for(const [name,options,expect] of [['notYet',{},false],['siren',{spiritUntil:650},true],['monsoon',{x:-18,z:71,clock:345},true],['moonrise',{clock:590},true]]){
 if(name==='moonrise')await mobile();
 await state({...start,...options});await saveShot(name);
 console.log(await page.locator('#sealCount').innerText());
 assert(await page.locator('#spirit').isVisible()===expect,'trigger: '+name);
 if(expect){
  await tap('#spirit');await print('#paper');
  if(name!=='moonrise')await close()
 }
}
await act('start',6);await visible('#flyHint');await saveShot('chaseStart');
// Read the dotted path on the painted canvas. Only Playwright key events move the player.
await page.evaluate(()=>{
 const p=CanvasRenderingContext2D.prototype,m=p.moveTo,l=p.lineTo;
 let y=-1;
 p.moveTo=function(a,b){y=Math.abs(a/this.canvas.width-.199)<1e-4&&this.getLineDash().length?b/this.canvas.height:-1;return m.apply(this,arguments)};
 p.lineTo=function(a,b){if(y>=0){window.routePoint={y,ty:b/this.canvas.height,x:a/this.canvas.width};y=-1}return l.apply(this,arguments)}
});
await page.keyboard.down('w');let up=true,stage=0,history=[];
const t0=Date.now();
while(Date.now()-t0<110000){
 const pos=await page.evaluate(()=>({...window.routePoint,status:document.querySelector('#flyHint')?.textContent,distance:parseFloat(document.querySelector('#flightProgress')?.style.width||'0'),stars:parseFloat(document.querySelector('#fireflies')?.textContent||'0'),shown:!!document.querySelector('dialog[open]')}));
 if(pos.shown)break;
 if(pos.status?.includes('同游')){await saveShot('gliding');break}
 if(pos.y!==undefined){
 const rise=pos.y>pos.ty;
 if(rise!==up){up=rise;await page.keyboard[rise?'down':'up']('w')}
 }
 if(pos.stars>=6*(stage+1)){stage++;history.push([stage,pos.stars,pos.status]);await snap(phase+'_nightFlight'+stage)}
 await pause(45);
}
await page.keyboard.up('w');await visible('dialog[open]');await print('#paper');await saveShot('flightEnd');const record=await get();
console.log(history,record.flightWins,record.coins);
assert(record.flightWins[1]===1&&record.dragon&&record.coins>865,'full moon dragon flight completed');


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
  if(info.extra.includes('听潮 ')&&!info.extra.includes('鱼汛')&&shots<9){await snap(phase+'_'+name+'Listen');shots=9}
  const {angle,speed,dist}=info,now=Date.now();
  const aim=angle>6?'d':angle< -6?'a':'';
  if(aim!==steering){if(steering)await page.keyboard.up(steering);steering=aim;if(aim)await page.keyboard.down(aim)}
  const run=Math.abs(angle)<(dist>25?41:26)&&dist>9&&!/听潮 [0-9]|松帆，/.test(info.extra);
  if(throttle!==run){throttle=run;await page.keyboard[run?'down':'up']('w')}
  if(boost&&dist>65&&Math.abs(angle)<12&&info.charged&&now-boostAt>1730){await key('Space');boostAt=now}
  if(now-last>3100){last=now;record.push([info.clue,Math.round(angle),speed,info.hp,info.extra]);
   if(shots<3){shots++;await snap(phase+'_'+name+shots)}
  }
  await pause(38);
 }
 throw Error(name+' timeout: '+JSON.stringify(info))
 }finally{
 if(steering)await page.keyboard.up(steering);await page.keyboard.up('w');console.log(name,record,info?.clue);
 }
};
assert(record.sea.lodeStar===2&&record.sea.starUntil-record.sea.clock>135,'long guidance for 22+ stars to nearest jade song');
await act('course',40);await visible('#helmSwitch');await saveShot('flightHome');
await page.reload();await hidden('#boot');await visible('#courseHint');
assert((await get()).sea.target===40&&(await get()).sea.lodeStar===2,'pursuit survived reload');
await desktop(1536,864);await saveShot('flightChannel');
await seekCoast('lane',q=>q.clue.includes('渔夫的鱼笼'));
const reveal=(await get()).sea;
assert(reveal.calls===2&&reveal.target===15&&reveal.bell===2&&!reveal.lodeStar,'sailed following the sky trail -> got the correct animal and dive site');
await saveShot('singerFound');
await seekCoast('overReef',q=>q.land.includes('下潜'),false);
await key('e');await visible('[data-act=start]');await saveShot('diveWithEcho');
assert((await page.locator('#paper').innerText()).includes('声呐冷却减至 4 秒'),'hearing changed dive equipment, not just coins');
await act('start',1);await visible('#pingLabel');await key('Space');await pause(275);
assert((await page.locator('#pingLabel').textContent()).includes('4'),'short sonar cooldown in real dive');await saveShot('pingEcho');

},
p3festival:async()=>{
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
await state({...berth,clock:279,open:7},{coins:70});await toPort();await act('joinCup');const entered=await get();
assert(entered.coins===42&&entered.sea.entered===1,'paid for day one at red sail');await saveShot('firstCup');
let score=0;
for(let n=0;n<7;n++){
 if(parseFloat(await page.locator('#timer').textContent())<18||score>1000)break;
 await dayCast();await pause(180);score=parseFloat(await page.locator('#score').textContent());
 const s=await get();console.log(n+1,score,s.sea.hold.length,s.sea.release,s.sea.stamps);
 if(n===0)await saveShot('cupCast');
 if(n===1){await mobile();await saveShot('cupPhone')}
 if(n===2)await desktop(1536,864);
 await pause(1350);
}
assert(score>=550,'score earned by full-hold casts, no free trophies');
await page.locator('dialog[open]').waitFor({state:'visible',timeout:160000});
await saveShot('cupWin');await print('#paper');const pay=await get();
assert(pay.coins===42+Math.floor(score/8)&&pay.cups===1&&pay.raceBest===score&&pay.sea.festivals===1,'paid exactly once & host flag earned');
assert(pay.sea.stamps===1&&pay.sea.release>1&&pay.sea.hold.length===6&&pay.sea.hold.every((q,i)=>q.id===seededHold[i].id),'auto-released at capacity for the region stamp, no prior catch replaced');
await act('home');await toPort();assert(await page.locator('[data-act=joinCup]').isDisabled(),'no repeat entry same day');
await open('inn');await act('rest',7);await toPort();await saveShot('dayAfter');
assert(!(await page.locator('[data-act=joinCup]').count()),'leaves town next morning');
const next=await get();
assert(next.sea.clock>=930&&next.sea.clock<935,'rest until next day 07:00');
await state({...next.sea,x:-165,z:201},{coins:pay.coins});await toPort();await mobile();await saveShot('secondTown');
assert(await page.locator('[data-act=joinCup]').isEnabled(),'moved to second town');
await act('joinCup');const last=await get();assert(last.sea.entered===2&&last.coins===pay.coins-28&&last.sea.festivals===1,'second entry & previous pennant saved');
},
p3voyager:async()=>{
const start=Date.now();
await page.keyboard.down('w');await key('Space');
await visible('#docking');await page.keyboard.up('w');await key('e');await saveShot('openLock');
for(const i of [1,2,3,4,4,7]){const dims=await page.evaluate(()=>{const a=document.querySelector('.lockButtons').getBoundingClientRect().top-12;const len=Math.min(a-26,innerWidth*.474,innerHeight*.788,684);return {x:innerWidth*.687-len/2,y:(a+26-len)/2,len}});
await page.mouse.click(dims.x+(i%3+.5)*dims.len/3,dims.y+(Math.floor(i/3)+.5)*dims.len/3,{button:i===1||i===3||i===7?'right':'left'})}
await print('#special');await saveShot('openLock2');await act('gatePass');
await page.waitForFunction(()=>document.querySelector('#fork')?.hidden===false,null,{timeout:24500});await saveShot('openFork');
const d=await get();assert(d.sea.open===1&&d.sea.perfect===1&&d.coins===180,'first full gate and payment');
await key('Tab');await act('recover');await act('recover');await toPort();await act('quay');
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
const pulses=await dayCast(true);
await saveShot('firstCatch');const fish=await get();console.log(fish.sea.hold, pulses,'tension cycles');
assert(fish.sea.hold.length===1&&fish.coins===180,'first normal catch goes into hold without immediate payment');
await tap('#resumeSea');await toPort();await open('hold');
await act('releaseFish',0);await esc();await open('seaStore');await act('survey',0);await act('survey',1);
await esc();await open('market');await act('pickBuyer',1);await act('loadShip',0);
const dep=await get();console.log('first cargo',dep.sea.cargo,dep.coins);
assert(dep.sea.surveys===3&&dep.sea.stamps===1&&dep.sea.cargo?.to===1,'two survey warrants, release stamp, cargo for the west');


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
  if(false&&info.extra.includes('听潮 ')&&shots<9){await snap(phase+'_'+name+'Listen');shots=9}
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
const coords=[[0,10],[-169,252],[169,252],[0,490]];
const solve=async(n,moves)=>{
 const dims=await page.evaluate(()=>{const b=document.querySelector('.lockButtons').getBoundingClientRect().top-12,t=26;const len=Math.min(b-t,innerWidth*.474,innerHeight*.788,684);return {x:innerWidth*.687-len/2,y:(b+t-len)/2,len}});
 for(const [i,d] of moves)await page.mouse.click(dims.x+(i%n+.5)*dims.len/n,dims.y+(Math.floor(i/n)+.5)*dims.len/n,{button:d<0?'right':'left'});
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
const locks=async i=>{
 await navTo(i);await seekCoast('channel'+i,q=>q.land.includes('引灯开闸')&&q.land.includes(['破浪堤','梯田水车','雾中沉殿','鲸歌灯塔'][i]));
 await key('e');await visible('#leaksNow');
 await solve([3,4,4,5][i],[[[1,-1],[2,1],[3,-1],[4,1],[4,1],[7,-1]],[[0,-1],[1,1],[3,-1],[5,1],[5,1],[6,-1],[8,-1],[9,-1],[14,-1],[15,1],[10,-1],[11,-1],[7,1]],[[0,1],[2,1],[3,1],[3,1],[4,1],[4,1],[9,-1],[10,1],[12,-1],[15,-1],[11,1],[6,1],[6,1],[5,-1],[8,1]],[[0,1],[0,1],[1,1],[2,-1],[3,1],[6,1],[6,1],[8,-1],[10,-1],[12,1],[12,1],[13,1],[15,1],[16,1],[16,1],[18,1],[18,1],[20,1],[20,1],[22,-1],[24,1],[24,1],[17,1],[7,-1],[4,1]]][i]);
 await saveShot('solved'+i);
 await act('gatePass');await page.waitForFunction(()=>document.querySelector('#special')?.dataset.play==='voyage'&&!document.querySelector('#special')?.hasAttribute('data-busy'),null,{timeout:36000});
 const data=(await get()).sea;assert((data.perfect&1<<i)!==0&&(data.open&1<<i)!==0,'opened '+i+' from ship');
 await saveShot('pass'+i);
};
const down=async i=>{
 await navTo(14+i);await seekCoast('cache'+i,q=>q.land.includes(['沉船的桅杆','渔夫的鱼笼'][i]));
 await key('e');await act('start',1);await visible('#subMarker');await seek('mark',0,'collect'+i);await keys('w');await visible('dialog[open]');await keys('');
 const contents=(await get()).sea;assert(contents.finds===(1<<(i+1))-1&&contents.stamps===1&&contents.cargo?.to===1,'chart and letter #'+i+' without losing cargo');
 await act('home');await visible('#knots');
};
const trace=async n=>{
 const q=await get(),s=q.sea;console.log('log',n,q.coins,Math.round(s.clock),Math.round(s.x),Math.round(s.z),s.open,s.tuned,s.stamps,s.finds,s.post);
 fs.writeFileSync(target+phase+'_travel_'+n+'.json',JSON.stringify(q));await saveShot('travel'+n);
};


await trace('out');await down(0);await trace('first');await down(1);await trace('second');
await key('m');await saveShot('tradeMap');await close();
await tap('#freight');await act('course',5);await pause(350);
await seekCoast('western',q=>q.land.includes('千穗岛'));await toPort();await open('market');await act('unload',1);
const del=await get();assert(del.sea.post===1&&del.sea.lastSale.item===0&&del.sea.tradeProfit>0,'orange wine sold for a profit after two dives');await close();
await trace('land');await locks(1);await trace('barley');await locks(2);await trace('moon');

{
await key('Tab');await act('intro',7);await act('density',1);await saveShot('songs');
const charts=new Function("const {floor,max,round,abs,min}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v));"+src('score')+';'+src('orchestra').split('function scoreChords')[1].split('function concertNotes')[0].replace('(song,density,duo){','function chart(song,density,duo){')+';return chart(setlist[0],1,false)')();
await page.evaluate(notes=>{
  const orig=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>60&&args[0]&&args[0]-this.context.currentTime>1){
      const ac=this.context;window.qa={orig:args[0],len:this.buffer.duration,frames:0,lag:[],notes:notes.length,head:0};
      const v=window.qa,Q=notes.flatMap(q=>[[q.at,1,q.lane],[q.at+(q.len||.043),0,q.lane]]).sort((a,b)=>a[0]-b[0]);
      const next=()=>{
        const t=ac.currentTime-v.orig;
        if(t>0&&t<v.len-3){
          const offset=t-parseFloat(document.querySelector('#recitalLine').style.getPropertyValue('--part'))/100*71.8;
          if(v.frames++%5===0)v.lag.push(offset)
        }
        while(Q[0]&&Q[0][0]<=t+.012){
          const [at,down,idx]=Q.shift();document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:['KeyD','KeyF','KeyJ','KeyK'][idx],bubbles:true}));if(down)v.head++;
        }
        if(t<v.len-.5&&document.getElementById('recitalLine'))requestAnimationFrame(next)
      };requestAnimationFrame(next);
    }return orig.apply(this,args);
  }
},charts);
await act('start',7);
await page.waitForFunction(()=>window.qa?.head>=5,null,{timeout:17500});
await saveShot('tourConcert');await mobile();await saveShot('tourConcertPhone');await desktop(1536,864);
await page.waitForFunction(()=>window.qa?.head>=56,null,{timeout:68000});
await saveShot('tourConcertPeak');
await page.waitForFunction(()=>document.querySelector('dialog[open]'),null,{timeout:87000});await saveShot('tourConcertPay');await print('dialog[open]');
const stats=await page.evaluate(()=>{const q=window.qa;return {n:q.notes,strokes:q.head,duration:q.len,frames:q.frames,medianaudioerr:q.lag.sort((a,b)=>a-b)[Math.floor(q.lag.length/2)]}});
const d=await get();console.log(stats);assert(d.sea.tuned===1&&stats.duration>70&&stats.strokes===stats.n&&Math.abs(stats.medianaudioerr)<.088,'audio clock, song clear & geographic effect');
await act('home');await visible('#helmSwitch');await trace('song');
}

await locks(3);await trace('endgate');await navTo(22);
await seekCoast('bay',q=>q.land.includes('鲸歌湾'));
await key('e');await saveShot('finalBell');
assert(await page.locator('[data-act=callWhales]').isEnabled(),'all three echoes in the same save');
await act('callWhales');await pause(3690);await saveShot('finishPod');
await visible('[data-act=runWhale]');await saveShot('ending');const end=await get();
assert(end.sea.returns===1&&end.sea.finds===3&&end.sea.stamps===1&&end.sea.tuned===1&&end.sea.perfect===15&&end.sea.post===1,'fresh profile, no save injection: genuine ending');
await trace('ending');console.log('time',end.sea.clock-480,(Date.now()-start)/1000,'money',end.coins);
}
};const name=process.argv[2];if(!cases[name])throw Error('Choose: '+Object.keys(cases).join('/'));await cases[name]();if(errors.length)throw errors[0];
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
