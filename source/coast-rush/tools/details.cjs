// Controlled shots from the running game. No scene substitutions or UI compositing.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
const dir='output/v16/details';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'msedge',headless:true});
 let enc;
 try{
  const p=await br.newPage({offline:true,viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const act=async c=>{await p.evaluate(c=>qa.action(c),c);await p.waitForFunction(()=>!qa.g.busy)};
  await p.goto(pathToFileURL(path.resolve('output/v16/qa.html')).href);
  await p.waitForFunction(()=>window.qa);await p.evaluate(()=>qa.speed(0));
  await act('choose');await act('mode:2');await act('quality:2');
  enc=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-vf','format=yuv420p','-c:v','libx264','-threads','6','-preset','fast','-crf','18','-movflags','+faststart','Coast-Rush-1.6.1-Details.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(enc,'exit');
  for(const [name,book,id,station,x,t0,pace,frames] of [
   ['birds',0,0,6,0,.1,1.8,114],['leaves',0,1,190,0,.6,.5,178],
   ['mill',2,0,92,4.7,1.4,2.41,107],
   ['wheel',0,2,1663,1.6,2,6.16,127],['lake',2,2,195,2,4.3,4.16,115]]){
   await act('book:'+book);await act('track:'+id);await act('begin');await p.evaluate(()=>{qa.g.busy=true});
   for(let j=0;j<frames;j++){
    const frame=await p.evaluate(([t,d,x,pace,first])=>{
     const {g,view}=qa,r=g.race;
     r.count=0;r.time=t;Object.assign(r.p,{d,x,v:pace});view.draw(t,first?1:1/30,r,'race');
     return document.querySelector('#view').toDataURL('image/jpeg',.965).split(',')[1]
    },[t0+j/30,station+j*pace/30,x,pace,j===0]);
    const data=Buffer.from(frame,'base64');
    if(j===0||j===Math.floor(frames*.5)||j===frames-1)fs.writeFileSync(dir+'/'+name+(j===0?0:j===frames-1?2:1)+'.jpg',data);
    if(!enc.stdin.write(data))await once(enc.stdin,'drain')
   }
   console.log(name,frames);
   await p.evaluate(()=>{qa.g.busy=false});await act('pause');await act('quit')
  }
  enc.stdin.end();if((await done)[0]!==0||errors.length)throw Error(errors.join(' ')||'encoding failed')
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
