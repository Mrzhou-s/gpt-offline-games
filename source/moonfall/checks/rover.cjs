'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]||path.join(__dirname,'../../output/playwright/moonfall/rover/play'));
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:1440,height:900},offline:true,hasTouch:true});
 const parked=async()=>{await p.locator('[data-phase="landed"]').waitFor({timeout:18000});await p.waitForTimeout(170);await p.keyboard.press('b');await p.locator('[data-phase="drive"]').waitFor();await p.waitForTimeout(1050)};
 const rise=async()=>{await p.waitForFunction(()=>document.querySelector('#altTour').textContent==='26.0 m',null,{timeout:12500})};
 const cruise=async()=>{await p.waitForFunction(()=>!document.querySelector('#orbit').dataset.phase&&document.querySelector('#deployLabel').textContent==='辅助下降',null,{timeout:20000})};
 const errors=[],click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k);
 const sample=async()=>p.evaluate(async()=>{
   const img=await new Promise((resolve,reject)=>{
      const canvas=document.querySelector('#space');
      const proto=WebGL2RenderingContext.prototype,save=proto.drawArrays,draw=proto.drawElements;
      const done=()=>{proto.drawArrays=save;proto.drawElements=draw};
      const pick=()=>{done();const c=document.createElement('canvas');c.width=96;c.height=54;
        const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0,96,54);resolve([...ctx.getImageData(0,0,96,54).data].filter((_,i)=>i%4===1))};
      proto.drawArrays=function(...args){
        const r=save.apply(this,args);
        if(this.canvas===canvas&&!this.getParameter(this.FRAMEBUFFER_BINDING)&&args[0]===this.TRIANGLES)pick();
        return r;
      };
      setTimeout(()=>{done();reject(Error('no rendered frame'))},2200);
      window.dispatchEvent(new Event('resize'));
      canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:0,cancelable:true}));
   });
   return img;
 });
 const pixels=(a,b)=>{
   const n=a.filter((v,i)=>Math.abs(v-b[i])>6).length;
   assert(Math.max(...a)-Math.min(...a)>65&&n>80,'unchanged/blank canvas: '+n);
   console.log('pixel change',n,'of',a.length);
 };
 const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:path.join(out,name+'.jpg'),quality:96})};
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('moonfall:camp:1.1:'+localStorage.getItem('moonfall:camp:1.1:last'))).car);
 const snap=async name=>{const ev=p.waitForEvent('download');await key('j');await (await ev).saveAs(path.join(out,name+'.png'))};
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,160))});
 p.setDefaultTimeout(5200);
 try{
 await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);await shot('menu');
 for(const [width,height] of [[320,568],[390,844],[568,320],[1440,900]]){
   await p.setViewportSize({width,height});await shot('menu'+width);
   const fits=await p.evaluate(()=>[...document.querySelectorAll('.launchButtons button,#playFilm')].every(b=>{
     const r=b.getBoundingClientRect();
     return r.top>=0&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }));
   assert(fits,'title controls '+width);
 }
 await click('#qualityTitle');await click('[data-display="high"]');await click('#launchRover');await p.locator('#groundDeck').waitFor();
 await shot('first');await snap('start');const initial=await sample();
 await p.keyboard.down('w');await p.waitForTimeout(1800);await p.keyboard.down('d');await p.waitForTimeout(590);await p.keyboard.up('d');
 await p.waitForTimeout(710);await p.keyboard.up('w');await p.keyboard.down('Space');await p.waitForTimeout(630);await p.keyboard.up('Space');
 await shot('drive');await snap('road');const driven=await sample();pixels(initial,driven);
 for(let i=1;i<=3;i++){await key(''+i);await key('f')}
 const a=await state();console.log(a.distance,a.items,a.tracks.length);assert(a.distance>4&&a.tracks.length>20&&a.items.length===3);
 await shot('placed');await snap('base');pixels(driven,await sample());
 await p.mouse.move(720,405);await p.mouse.down();await p.mouse.move(532,411);await p.mouse.up();await snap('side');await key('r');await key('c');await shot('top');await snap('print');
 await key('b');await shot('lift');await rise();
 await shot('hover');await snap('aerial');await key('3');await snap('overhead');await key('1');
 await p.keyboard.down('e');await p.waitForTimeout(680);await p.keyboard.up('e');
 assert(parseFloat(await p.innerText('#altTour'))>30);
 await key('b');await parked();
 const dock=await p.evaluate(()=>JSON.parse(localStorage.getItem('moonfall:camp:1.1:'+localStorage.getItem('moonfall:camp:1.1:last'))).dock);
 assert(Math.hypot(dock.x-8,dock.z+14)>4);await shot('landed');
 await key('c');await key('x');await snap('recovered');assert.equal((await state()).items.length,2);
 await click('#returnOrbit');await cruise();await shot('orbit');await key('b');await parked();await shot('back');
 assert.equal((await state()).items.length,2);
 assert.equal((await state()).tracks.length,a.tracks.length);
 await p.reload();await click('#launchRover');await p.locator('#groundHUD').waitFor();await shot('restore');
 const saved=await state();assert.equal(saved.tracks.length,a.tracks.length);assert.equal(saved.items.length,2);
 for(const [width,height] of [[390,844],[320,568],[844,390],[568,320],[1024,620],[1440,900]]){
   await p.setViewportSize({width,height});await shot('car'+width);
   const diff=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(el=>el.offsetWidth).map(el=>{
     const r=el.getBoundingClientRect();return r.x<-.5||r.y<-.5||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2?el.id||el.innerText:null;
   }).filter(Boolean));
   assert.deepEqual(diff,[],'layout '+width+' '+diff.join(','))
 }
 await p.setViewportSize({width:390,height:844});
 const mobileStart=await sample();
 const cdp=await p.context().newCDPSession(p);
 const buttons=[];
 for(const [i,name] of ['forward','left'].entries()){
   const r=await p.locator('[data-drive="'+name+'"]').boundingBox();buttons.push({x:r.x+r.width/2,y:r.y+r.height/2,id:i});
 }
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:buttons});
 await p.waitForFunction(start=>parseFloat(document.querySelector('#groundMileage').textContent)>start+1.5,saved.distance,{timeout:4800});
 await shot('touch');pixels(mobileStart,await sample());await snap('phone');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.locator('#addDevice').tap();const end=await state();assert(end.distance>saved.distance+1&&end.yaw!==saved.yaw);
 await p.locator('#returnOrbit').tap();await cruise();await p.locator('#deploy').tap();await parked();await shot('tap');await p.locator('#board').tap();await rise();await shot('airmobile');await snap('airmobile');
 await click('#resumeOrbit');await cruise();await click('#openMap');await click('[data-spot="0"]');await click('#warp');await click('#deploy');await parked();
 assert.equal((await state()).items.length,0);await key('t');await key('g');await click('[data-page="album"]');await shot('camps');
 assert.equal(await p.locator('#campList button').count(),2);
 await p.locator('#campList button').filter({hasText:'3 件设备'}).click();assert.equal((await state()).items.length,3);
 assert.deepEqual(errors,[]);console.log('PASS ground controls, storage, tracks, gear, touch and return')
 }catch(e){await shot('failed');throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
