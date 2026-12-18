// Live, offline rendering. Nothing from this harness is in the game.
// Measure text, HUD tap targets and screen bounds after switching viewports.
// A panel may scroll vertically within #paper, never horizontally.
// Run from the game root: node qa/screen-audit.cjs [breakpoint width]
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const preview=process.argv.includes('--preview');
const root=path.resolve(preview?'output/playwright/tides/voyage.html':'index.html');
const uri=pathToFileURL(root).href;
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(root)).digest('hex');
const folder='output/playwright/tides/'+(preview?'preview-layout':'layout')+'/';
fs.mkdirSync(folder,{recursive:true});
const dimensions=[[1366,768],[1536,864],[390,844]];
const arg=process.argv.slice(2).find(q=>q!=='--preview');const subset=dimensions.filter(([w])=>!arg||w===+arg);
const evidence={hash,scenes:[],errors:[],violations:[],families:[]};
const stamp=arg||'all';
function record(){
 fs.writeFileSync(folder+'screens-'+stamp+'.json',JSON.stringify(evidence,null,2));
}
async function auditPage(browser,width,height){
 const phone=width===390;
 const context=await browser.newContext({offline:true,isMobile:phone,hasTouch:phone,deviceScaleFactor:1,viewport:{width,height}});
 const page=await context.newPage();
 page.setDefaultTimeout(9800);
 page.on('pageerror',e=>evidence.errors.push(e.message));
 page.on('request',r=>{if(/^https?:/i.test(r.url())) evidence.errors.push('network dependency')});
 await page.addInitScript(()=>{
   // Observe actual canvas fonts without overriding metrics or time.
   const families=new Set();window.capturedFonts=families;
   for(const key of ['fillText','strokeText']){
     const original=CanvasRenderingContext2D.prototype[key];
     CanvasRenderingContext2D.prototype[key]=function(s,...v){
       if(/[a-z\u3400-\u9fff]/i.test(String(s)))families.add(this.font.split('px ').pop());
       return original.call(this,s,...v);
     }
   }
 });
 const snap=async name=>{
   await page.evaluate(async()=>{await document.fonts.ready});
   // Allow the 342 ms scene wash to settle before judging the final UI.
   await page.waitForTimeout(485);
   const result=await page.evaluate(()=>{
     const host=document.querySelector('dialog[open]')||document.body;
     const panels=host!==document.body;
     const paper=document.getElementById('paper');
     const issues=[],btns=[],texts=[],fonts=new Set();
     const seen=el=>el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
     const touch=r=>r.x>-2&&r.y>-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2;
     const word=n=>n.replace(/\s+/g,' ').trim().slice(0,18);
     const identity=b=>b.id||b.getAttribute('aria-label')||word(b.innerText)||b.getAttribute('data-act')||b.className;
     const intersect=(a,b)=>[Math.min(a.right,b.right)-Math.max(a.left,b.left),Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)];
     const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
     let item;
     while((item=walker.nextNode())){
       const el=item.parentElement;
       if(!item.textContent.trim()||!el||el.closest('script,style,svg,option')||!seen(el))continue;
       const label=word(item.textContent),style=getComputedStyle(el);
       fonts.add(style.fontFamily);
       const range=document.createRange();range.selectNodeContents(item);
       for(const rect of range.getClientRects()){
         if(rect.width<1||rect.height<1)continue;
         if(!touch(rect)&&(!panels||!paper.contains(el)||rect.x<-2||rect.right>innerWidth+2))issues.push(['outside-text',label,rect.x,rect.y,rect.right,rect.bottom]);
         texts.push({el,label,rect});
       }
     }
     for(let i=0;i<texts.length;i++){
       const {el,label,rect}=texts[i];
       for(const next of texts.slice(i+1)){
         if(el===next.el)continue;
         const [x,y]=intersect(rect,next.rect);
         if(x>4&&y>.36*Math.min(rect.height,next.rect.height))issues.push(['text',label,next.label,Math.round(x),Math.round(y)]);
       }
     }
     for(const el of host.querySelectorAll('button,input[type=range],select')){
       if(!seen(el))continue;
       const r=el.getBoundingClientRect(),b=identity(el);
       if(r.width<1||r.height<1)continue;
       if(!touch(r)&&(!panels||!paper.contains(el)||r.x<-2||r.right>innerWidth+2))issues.push(['outside-btn',b,r.x,r.y,r.right,r.bottom]);
       if(el.clientWidth>1&&el.scrollWidth>el.clientWidth+5)issues.push(['clip-x',b,el.scrollWidth,el.clientWidth]);
       if(el.clientHeight>1&&el.scrollHeight>el.clientHeight+5)issues.push(['clip-y',b,el.scrollHeight,el.clientHeight]);
       if(!el.disabled){
         const px=r.left+r.width/2,py=r.top+r.height/2;
         const scroll=panels&&paper.contains(el)?paper.getBoundingClientRect():null;
         if(!scroll||py>scroll.top+1&&py<scroll.bottom-1){
           const top=document.elementFromPoint(px,py);
           if(!top||!el.contains(top))issues.push(['covered',b,top?.id||top?.tagName]);
         }
       }
       for(const q of btns){
         const [x,y]=intersect(r,q.r);
         if(x>4&&y>4)issues.push(['buttons',b,q.b,Math.round(x),Math.round(y)]);
       }
       btns.push({r,b});
     }
     if(panels&&paper.scrollWidth>paper.clientWidth+2)issues.push(['page-overflow',paper.scrollWidth,paper.clientWidth]);
     if(innerWidth<document.documentElement.scrollWidth-1)issues.push(['document-overflow']);
     if(!document.fonts.check("16px Harbor","归潮航记"))issues.push(['font-not-ready']);
     return {width:innerWidth,height:innerHeight,textRuns:texts.length,controls:btns.length,issues,fonts:[...fonts,...window.capturedFonts]};
   });
   if(result.width!==width||result.height!==height)throw Error('Unexpected viewport '+JSON.stringify(result));
   for(const f of result.fonts)if(!evidence.families.includes(f))evidence.families.push(f);
   const key=width+'-'+name;
   await page.screenshot({path:folder+key+'.png'});
   evidence.scenes.push([key,result.textRuns,result.controls]);
   if(result.issues.length){evidence.violations.push([key,result.issues]);console.log(key,JSON.stringify(result.issues).slice(0,425))}
   record();
 };
 let n=0;
 const start=async(sea,profile={})=>{
   if(sea){
    const obj={coins:15888,sound:true,records:Array.from({length:24},()=>({n:2,best:35})),sea,...profile};
    await page.addInitScript(({n,obj})=>{
     if(!sessionStorage.getItem('layout#'+n)){
       sessionStorage.setItem('layout#'+n,'1');localStorage.setItem('sunset-pier.homecoming.v1',JSON.stringify(obj));
     }
    },{n:++n,obj});
   }
   await page.goto(uri);await page.locator('#boot').waitFor({state:'hidden',timeout:17500});
   await page.waitForTimeout(320);
 };
 const tap=async sel=>{
   const dial=await page.locator('dialog[open]').count();
   const btn=page.locator((dial?'dialog[open] ':'')+sel+':visible').first();
   if(phone)await btn.tap();else await btn.click();
 };
 const act=(k,id)=>tap('[data-act="'+k+'"]'+(id===undefined?'':'[data-id="'+id+'"]'));
 const open=k=>tap('[data-show="'+k+'"]');
 const close=()=>tap('#dismiss');
 const go=()=>tap('#docking');
 const menu=()=>tap('[data-show=seaMenu]');
 const stock={x:-15,z:-28,open:15,perfect:15,clock:472,levels:[3,4,2,1,2],buoys:15,finds:255,tanks:7,decor:4095,visits:15,letters:255,stamps:7,
    exhibits:Array.from({length:24},(_,i)=>1+i%3),
    hold:[0,4,5,13,9,19].map((id,i)=>({id,len:34,price:180,port:i%4,at:450}))};
 try{
   await start();await snap('atSea');
   await tap('#helmSwitch');await snap('studio');await act('setInk',1);await close();await snap('nightShip');
   await tap('#smallMap');await snap('atlas');await open('forecast');await snap('forecast');await close();
   await menu();await snap('ship');await open('seaHelp');await snap('instructions');await close();
   await menu();await open('settings');await snap('options');await close();
   await tap('#gearbox');await snap('stores');await close();
   await act('fishHere');await snap('angler');
   await start(stock);await snap('buoy');await go();await snap('port');
   for(const k of ['hold','kitchen','market','seaStore','inn','run','workshop','aquarium']){
     await open(k);await snap(k);
     if(k==='market'){await act('section',1);await snap('prices');await act('section',2);await snap('deputy')}
     if(k==='workshop'){await act('section',3);await snap('equipment')}
     if(k!=='aquarium'){await close();await go()}
   }
   await act('intro',3);await act('start',3);await snap('reef');
   await start(stock);await go();await act('intro',5);await act('start',5);await snap('capital');
   await act('plans');await snap('buildings');await act('pageant');await snap('themes');
   for(const [i,x,z] of [[0,-15,-28],[1,172,215]]){
     await start({...stock,x,z,hold:[]});await go();await act('quay');await snap('quay'+i);
     if(i){await tap('#calendar');await snap('moon-calendar');await close()}
     await tap('#action');await snap('line'+i);
   }
   await start({...stock,hold:[]});await go();await act('joinCup');await snap('cup');
   await start({x:0,z:490,target:3,open:7});await go();await act('gateHint');await snap('lighthouse');
   await start({x:-103,z:-69,open:0});await go();await snap('diveBrief');await act('start',1);await act('ping');await snap('submarine');
   await start({...stock,clock:330});await menu();await act('intro',7);await snap('scores');await act('start',7);await page.waitForTimeout(2910);await snap('stage');
   await start({...stock,x:0,z:68,clock:620,hold:[]});await tap('#spirit');await snap('chase');await act('start',6);await snap('kite');
   await start({...stock,x:-165,z:201});await go();await act('gale');await snap('race');
   if(!(await page.locator('#smallMap').isDisabled())||!await page.locator('#racePause').isEnabled()||!await page.locator('#tailWind').isEnabled())throw Error('race input gating');
   await tap('#racePause');await act('quitRace');await close();
   if(!await page.locator('#smallMap').isEnabled())throw Error('map not usable after race');await snap('raceExit');
   console.log('checked',width,evidence.scenes.length);
 }finally{await context.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 evidence.engine=browser.version();
 try{
   if(!subset.length)throw Error('Use 1366, 1536, 390 or omit for all.');
   for(const [w,h] of subset)await auditPage(browser,w,h);
   console.log('families',evidence.families,'violations',evidence.violations.length,'errors',evidence.errors);
   if(evidence.violations.length||evidence.errors.length)process.exitCode=1;
 }finally{record();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
