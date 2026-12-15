// Test the shipped file with touch and with desktop mouse input, completely offline.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=process.argv[2]||'output/v16/phone';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'msedge',headless:true});
 try{
  for(const phone of [true,false]){
   const p=await br.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},hasTouch:phone,isMobile:phone,offline:true,deviceScaleFactor:phone?2:1});
   p.setDefaultTimeout(9000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   const control=key=>p.locator('[data-do="'+key+'"]:visible').first();
   const tap=key=>phone?control(key).tap():control(key).click();
   const shot=async name=>{
    await p.waitForTimeout(550);
    await p.screenshot({path:path.join(dir,name+'.jpg'),quality:92,scale:'css'});
    const frame=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
     const v=document.querySelector('#view'),c=document.createElement('canvas');c.width=96;c.height=54;
     const a=c.getContext('2d');a.drawImage(v,0,0,96,54);
     const bytes=a.getImageData(0,0,96,54).data;
     let sum=0,hash=0;for(let i=0;i<bytes.length;i+=4){sum+=bytes[i]+bytes[i+1]+bytes[i+2];hash=Math.imul(hash,31)+bytes[i]}
     resolve({aspect:v.width/v.height,layout:[document.body.offsetWidth,document.body.offsetHeight],brightness:sum/15552,hash})
    })));
    assert(frame.aspect>1.07);
    // Paused or throttled screens can have a discarded WebGL back buffer.
    // Their UI is inspected in the captured screenshot instead.
    if(!['courses','paused','smallMenu'].includes(name))assert(frame.brightness>15);assert(Math.abs(frame.aspect-frame.layout[0]/frame.layout[1])<.015);
    console.log(name,frame.layout,frame.brightness.toFixed(1));
    return frame.hash
   };
   await control('choose').waitFor();await p.waitForTimeout(1200);
   await tap('region');await p.waitForTimeout(900);
   await control('scene:2').waitFor();await shot(phone?'stars':'nightDesk');
   await tap('scene:0');await p.waitForFunction(()=>document.body.dataset.mood==='0');
   if(!phone){
    const a=await shot('desktop');assert.notEqual(a,await shot('desk2'));await p.close();assert.deepEqual(errors,[]);continue
   }
   await shot('locked');await tap('garage');await shot('garage');await tap('back');await tap('choose');await shot('courses');await tap('begin');
   await p.locator('#ride').waitFor();await p.waitForTimeout(3850);const a=await shot('start');
   const turn=p.locator('[data-pad=right]'),box=await turn.boundingBox();
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.5,y:box.y+box.height*.5}]});
   await p.locator('[data-pad=right].pressed').waitFor();
   await p.setViewportSize({width:844,height:390});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.notEqual(a,await shot('race'));
   assert.equal(await p.locator('.pad.pressed').count(),0);
   await tap('pause');await shot('paused');await tap('resume');
   await p.setViewportSize({width:320,height:568});await shot('small');
   await tap('pause');await tap('quit');await control('begin').waitFor();await shot('smallMenu');
   await p.close();assert.deepEqual(errors,[])
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
