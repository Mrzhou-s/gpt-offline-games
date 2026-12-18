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
const sourceFile=path.resolve(target+(process.env.SEA_LOG||'p3_travel_ending')+'.json');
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

if(!first.sea.lamp){
 await home();await toPort();await open('seaStore');await act('installLight');await act('refit',0);
 await esc();await open('workshop');await act('section',2);for(let i=0;i<3;i++)await act('upgrade',3);
 await close();await trace('earnings');
 const d=await get();
 assert(d.gear[3]===3&&d.sea.lamp&&d.sea.levels[0]===1&&d.coins===first.coins-780-125-630,'paid 1535 from genuine earnings, full oxygen, lantern and sail');
}
for(const [idx,lock] of [[2,0],[4,1],[7,3],[5,3],[6,-1],[3,2]]){
 const prev=(await get()).sea;
 if(prev.finds&(1<<idx))continue;
 if(lock>=0)await shortcut(lock);
 await navTo(14+idx);await seekCoast('after'+idx,q=>q.land.includes(sites[idx].name));
 await key('e');await saveShot('depthNote'+idx);await act('start',1);await visible('#subMarker');
 const seal=idx>=6?2:1;
 assert(await page.locator('#mark'+seal+'.sealed').count()===1,'diving at '+sites[idx].name);
 await seek('key',seal);await seek('mark',seal,'wetParcel'+idx);
 await keys('w');await visible('dialog[open]');await keys('');
 const now=(await get()).sea;
 assert((now.finds===(prev.finds|1<<idx))&&now.fragments===now.finds&&now.decor===now.finds&&now.letters===now.finds,'landed with sealed letters and salvage '+idx);
 await act('home');await visible('#knots');await trace('saved'+idx)
}
await home();await toPort();await open('run');await saveShot('lastChart');
await act('newRun');await saveShot('realRun');const expedition=await get();
assert(expedition.sea.fragments===255&&expedition.sea.letters===255&&expedition.sea.decor===255&&expedition.run?.hull===3,'expedition with eight chart pieces recovered at sea');
await close();await trace('allMaps');
console.log('late voyage seconds',(Date.now()-started)/1000,expedition.sea.clock-first.sea.clock, 'earned',expedition.coins,'miles',expedition.sea.miles,'choices',expedition.run.seed);
if(errors.length)throw errors[0];
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
