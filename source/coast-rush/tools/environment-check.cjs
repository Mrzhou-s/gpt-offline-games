// Offline race rendering and replay camera sweeps for all three route books.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const out='output/v18/'+(process.argv[3]||'races');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:810}});
  const errors=[],rows=[];
  const {makeRoute}=await import('../src/route.js');
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text().slice(0,1000))});
  const act=async c=>{await p.evaluate(c=>qa.action(c),c);await p.waitForFunction(()=>!qa.g.busy)};
  await p.goto(pathToFileURL(path.resolve('output/v18/'+(process.argv[2]||'qa')+'.html')).href);
  await p.waitForFunction(()=>window.qa&&!qa.g.busy);
  await p.evaluate(()=>qa.speed(0));await act('quality:2');await act('choose');await act('mode:2');
  for(const [book,label] of [[1,'classic'],[0,'long'],[2,'wild']]){
   await act('book:'+book);
   for(let id=0;id<3;id++){
    await act('track:'+id);await act('begin');
    const {index,bk,len}=await p.evaluate(()=>{const r=qa.g.race.route;qa.g.busy=true;return {index:r.index,bk:r.book,len:r.length}});
    assert.deepEqual([index,bk],[id,book]);
    const hashes=new Set();
    assert.equal(len,makeRoute(id,book).length);
    const frames=[[id===0?147:210,0],[len*.38,4],[len*.71,3],[len-129,7]];
    if(id===0&&book!==2)frames.push([295,2],[589,0],[1195,4],[1450,0]);
    for(const [d,lens] of frames){
     const frame=await p.evaluate(([d,lens])=>{
      const {g,view}=qa,r=g.race;r.time=19;r.count=0;Object.assign(r.p,{d,v:58,x:-.63});
      g.p.cam=lens===7?2:0;view.draw(13,1.25,r,'race');
      if(lens&&lens!==7)view.film(9.1,0,r,lens,true);
      const v=document.getElementById('view'),c=document.createElement('canvas');
      c.width=96;c.height=54;const ctx=c.getContext('2d');ctx.drawImage(v,0,0,96,54);
      const px=ctx.getImageData(0,0,96,54).data;let light=0,hash=0;
      for(let i=0;i<px.length;i+=4){light+=px[i]+px[i+1]+px[i+2];hash=(Math.imul(hash,31)+px[i])>>>0}
      return {img:v.toDataURL('image/jpeg',.956).split(',')[1],light:light/15552,hash,faces:view.info.render.triangles}
     },[d,lens]);
     const key=label+id+'-'+Math.round(d)+'c'+lens;
     fs.writeFileSync(out+'/'+key+'.jpg',Buffer.from(frame.img,'base64'));
     assert(frame.light>8&&frame.faces>5000,key);assert(!hashes.has(frame.hash),key);hashes.add(frame.hash);
     rows.push({key,light:frame.light,hash:frame.hash,faces:frame.faces})
    }
    console.log('PASS',label,id,len,frames.length);
    await p.evaluate(()=>qa.g.busy=false);await act('pause');await act('quit');
   }
  }
  fs.writeFileSync(out+'/checks.json',JSON.stringify(rows,null,2));assert.deepEqual(errors,[]);
  console.log(rows.length,'nonblank views with distinct frames per route, no browser errors or network requests')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
