const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const mode=process.argv[2]||'reel',dir='output/v17/'+mode;fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'msedge',headless:true});let encoder;
 try{
  const page=await br.newPage({offline:true,viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,700))});
  await page.goto(pathToFileURL(path.resolve('output/v17/qa.html')).href);await page.waitForFunction(()=>window.qa);
  await page.evaluate(()=>qa.action('quality:2'));await page.locator('[data-do="roam"]').click();
  await page.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
  await page.evaluate(()=>{qa.g.busy=true});
  const go=async(id,car,travel=false)=>page.evaluate(async ([id,car,travel])=>{
    const {t,action,scene}=qa.g.tour;
    await action('map');await action('pick',id);await action(travel?'auto':'jump');
    if(car!=null)scene.car(car);
    return [t.area,t.at?.name,t.remaining]
  },[id,car,travel]);
  if(mode==='route'){
   // Drive the actual steering controller in fixed physics steps at accelerated time.
   await go(0,3);let frames=0;
   const areas=new Set();
   for(const id of [2,4,10,16,14,12,6,8]){
    const start=await go(id,null,true);
    const samples=await page.evaluate(async()=>{
     const {t,scene}=qa.g.tour,log=[];let prev,steps=0;
     while(t.auto&&steps<61000){
      for(let j=0;j<90&&t.auto;j++){t.step(1/90,{});steps++}
      scene.draw(steps/90,.27);
      if(!scene.tiles.ready)await scene.landAt();
      const canvas=document.getElementById('view');
      scene.draw(steps/90,.12);
      if(prev!==t.area||steps%1350===0||!t.auto){
       const image=canvas.toDataURL('image/jpeg',.91).split(',')[1];
       log.push([steps,t.area,t.p.x,t.p.z,image]);prev=t.area
      }
      await new Promise(requestAnimationFrame)
     }
     return {log,arrived:t.at?.id,remaining:t.remaining,auto:t.auto,obstacle:t.obstacle}
    });
    assert.equal(samples.arrived,id);assert(!samples.auto&&!samples.obstacle);
    for(let [steps,area,x,z,image] of samples.log){
     areas.add(area);const data=Buffer.from(image,'base64');assert(data.length>24000);
     fs.writeFileSync(dir+'/f'+frames+++'.jpg',data)
    }
    console.log('Leg',id,'metres',start[2].toFixed(0),'frames',frames,'areas',[...areas])
   }
   assert.equal(areas.size,9);console.log('Continuous route, metres',await page.evaluate(()=>qa.g.tour.t.odometer))
  }else{
   encoder=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-vf','format=yuv420p,fade=in:0:8,fade=out:796:14','-c:v','libx264','-preset','fast','-threads','6','-crf','18','-movflags','+faststart','Coast-Rush-1.7.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
   const done=once(encoder,'exit');
   for(const [i,id] of [8,0,2,6,12,14,10,4,16].entries()){
    const info=await go(id,[6,3,0,4,7,1,5,8,2][i]);
    const origin=await page.evaluate(()=>({...qa.g.tour.t.p}));
    for(let j=0;j<90;j++){
     const encoded=await page.evaluate(([u,o,id])=>{
      const {scene,t}=qa.g.tour;
      const photo=[0,6,10].includes(id);
      const travel=photo?0:u*21;
      t.p.x=o.x+Math.sin(o.yaw)*travel;t.p.z=o.z-Math.cos(o.yaw)*travel;t.p.v=photo?0:7;
      if(photo){
       t.mode='photo';t.photo={yaw:o.yaw+(id===6?.102:.175)+u*.32,distance:8.8,height:1.45+u*.73,aim:1.01,fov:53,tilt:.048,pan:0,hide:false,focus:false}
      }
      scene.draw(4+3*u,1/30);
      return document.querySelector('#view').toDataURL('image/jpeg',.965).split(',')[1]
     },[j/90,origin,id]);
     const data=Buffer.from(encoded,'base64');
     if(j===45)fs.writeFileSync(dir+'/clip'+i+'.jpg',data);
     if(!encoder.stdin.write(data))await once(encoder.stdin,'drain')
    }
    console.log('filmed',...info)
   }
   encoder.stdin.end();assert.equal((await done)[0],0)
  }
  assert.deepEqual(errors,[]);
 }finally{if(encoder&&!encoder.stdin.writableEnded)encoder.stdin.end();await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
