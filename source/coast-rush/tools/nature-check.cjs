// Inspect stable camera views at known simulation times. Browser is offline.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=process.argv[3]||'output/v18/motion';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:810}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'output/v18/qa.html')).href);await p.waitForFunction(()=>window.qa);
  const action=async c=>{await p.evaluate(c=>qa.action(c),c);await p.waitForFunction(()=>!qa.g.busy)};
  await p.evaluate(()=>qa.speed(0));await action('choose');await action('mode:2');await action('quality:2');
  for(const [tag,book,track,d,x,t0] of [['birds',0,0,10,0,1.35],['leaves',0,1,192,0,1.2],['wheel',0,2,1718,0,1.7],['flowers',2,0,83,5.7,3.8],['aurora',2,2,210,0,3.1]]){
   await action('book:'+book);await action('track:'+track);await action('begin');
   const records=[];
   await p.evaluate(()=>{qa.g.busy=true});
   for(let i=0;i<3;i++){
    const frame=await p.evaluate(([d,x,t])=>{
     const {view,g}=qa,r=g.race;r.count=0;r.time=t;Object.assign(r.p,{d,v:0,x});view.draw(t,1.25,r,'race');
     const group=view.life.group,leaf=group.children[0],bird=group.children[1];
     return {image:document.querySelector('#view').toDataURL('image/jpeg',.96).split(',')[1],
      leaf:leaf.geometry.drawRange.count,bird:bird?.position.toArray(),count:group.children.length}
    },[d,x,t0+i*.69]);
    const data=Buffer.from(frame.image,'base64');assert(data.length>35000);
    fs.writeFileSync(dir+'/'+tag+i+'.jpg',data);records.push(frame)
   }
   assert.notEqual(records[0].image,records[2].image);
   if(tag==='birds')assert.notDeepEqual(records[0].bird,records[1].bird);
   assert(records.every(v=>v.count===(track===2?1:8)),'Expected only foliage and flying birds');
   if(tag==='leaves')assert(records.every(v=>v.leaf>0));
   console.log(tag,'3-frame check passed');
   await p.evaluate(()=>{qa.g.busy=false});await action('pause');await action('quit')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
