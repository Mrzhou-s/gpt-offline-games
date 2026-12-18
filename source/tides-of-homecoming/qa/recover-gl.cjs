// Context recovery in an isolated browser. Observe actual WebGL -> 2D composites.
// The packaged file is never instrumented on disk or edited by this test.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const {chromium}=require('playwright');
const game='index.html',dir='output/playwright/tides/recover/';
const digest=()=>require('node:crypto').createHash('sha256').update(fs.readFileSync(game)).digest('hex');
const log={hash:digest(),errors:[],runs:[]};
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,channel:'msedge'});
 log.engine=b.version();
 try{
  for(const [width,height] of [[1366,768],[1536,864],[390,844]]){
   const c=await b.newContext({offline:true,viewport:{width,height},deviceScaleFactor:1,hasTouch:width===390,isMobile:width===390});
   const p=await c.newPage();
   p.on('pageerror',e=>log.errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))log.errors.push('Remote request')});
   p.setDefaultTimeout(14500);
   await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext,draw=CanvasRenderingContext2D.prototype.drawImage;
    const meters=window.meters={frames:0,times:[],lost:0,returned:0};
    HTMLCanvasElement.prototype.getContext=function(...a){
      const result=get.apply(this,a);
      if(a[0]==='webgl2'&&result&&!window.seaGL){
        window.seaGL=result;
        this.addEventListener('webglcontextlost',()=>meters.lost++);
        this.addEventListener('webglcontextrestored',()=>meters.returned++);
      }
      return result;
    };
    CanvasRenderingContext2D.prototype.drawImage=function(...a){
      if(this.canvas.id==='world'&&a[0]===window.seaGL?.canvas){
        meters.frames++;meters.times.push(performance.now());
      }
      return draw.apply(this,a);
    };
   });
   const capture=name=>p.screenshot({path:dir+width+'-'+name+'.png'});
   await p.goto(pathToFileURL(resolve(game)).href);
   await p.locator('#boot').waitFor({state:'hidden'});
   await p.waitForFunction(()=>meters.frames>26);
   const sample=async()=>{
    await p.evaluate(()=>{meters.times.length=0});
    await p.waitForTimeout(3700);
    const d=await p.evaluate(()=>{
     const times=meters.times,frame=seaGL.canvas;
     const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
     return {frames:times.length,buffer:[frame.width,frame.height],medianMs:dt[Math.floor(dt.length/2)],fps:Math.round((times.length-1)*10000/(times.at(-1)-times[0]))/10};
    });
    assert(d.frames>=10&&d.buffer[0]>300&&d.buffer[1]>200);
    return d;
   };
   const amber=await sample();await capture('amber');
   assert(await p.evaluate(()=>{
    window.drop=seaGL.getExtension('WEBGL_lose_context');
    drop?.loseContext();return !!drop;
   }));
   await p.waitForFunction(()=>meters.lost===1&&seaGL.isContextLost());await p.waitForTimeout(580);
   const hold=await p.evaluate(()=>meters.frames);
   await capture('chart');
   await p.locator('[data-show=seaMenu]').first().click();await p.locator('#dismiss').click();
   await p.waitForTimeout(330);
   assert.equal(await p.evaluate(()=>meters.frames),hold);
   await p.evaluate(()=>drop.restoreContext());
   await p.waitForFunction(n=>meters.returned===1&&meters.frames>n+9&&!seaGL.isContextLost(),hold);
   await capture('restored');
   await p.locator('#helmSwitch').click();await p.locator('dialog [data-act=setInk][data-id="1"]').click();
   await p.locator('#dismiss').click();
   await p.waitForTimeout(640);
   const jade=await sample();await capture('jade');
   const events=await p.evaluate(()=>[meters.lost,meters.returned,JSON.parse(localStorage.getItem('sunset-pier.homecoming.v1')).sea.inkStyle]);
   assert.deepEqual(events,[1,1,1]);
   log.runs.push({width,height,amber,jade,events});
   console.log('OK',width,amber.fps,jade.fps,events);
   await c.close();
  }
  assert.equal(digest(),log.hash);assert.deepEqual(log.errors,[]);log.passed=true;
 }finally{
  fs.writeFileSync(dir+'audit.json',JSON.stringify(log,null,2));await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
