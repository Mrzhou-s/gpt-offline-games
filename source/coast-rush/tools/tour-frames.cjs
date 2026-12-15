const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
let [file='qa',tag='new',width='1600',tracks='012',type='all']=process.argv.slice(2),dir='output/v16/'+tag;
fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});
try{
 const p=await b.newPage({offline:true,viewport:{width:+width,height:Math.round(width*.5625)}});
 let errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_')){if(!errors.length)console.log(m.text().slice(0,2400));errors.push(m.text())}});
 let workers=0;
 p.on('worker',w=>{workers++});
 const act=async cmd=>{await p.evaluate(c=>qa.action(c),cmd);await p.waitForFunction(()=>!qa.g.busy)};
 await p.goto(pathToFileURL(path.resolve('output/v16/'+file+'.html')).href);
 await p.waitForFunction(()=>window.qa);await act('quality:2');
 await p.evaluate(()=>{qa.speed(0);qa.view.resetBudget?.()});
 const shot=async (name,opt)=>{
  let uri=await p.evaluate(([d,l,t])=>{
   let {g,view}=qa,r=g.race;
   view.resetBudget?.();
   if(!r){view.draw(6,1.22,null,'home');view.draw(6,.04,null,'home')}
   else{
    r.count=0;r.time=t||19;Object.assign(r.p,{d,x:-.9,v:64});g.p.cam=l===7?2:0;view.draw(13,1.25,r,'race');
    if(l&&l!==7)view.film(t,0,r,l,true);
   }
   return document.getElementById('view').toDataURL('image/jpeg',.973).split(',')[1]
  },opt);
  fs.writeFileSync(dir+'/'+name+'.jpg',Buffer.from(uri,'base64'))
 };
 if(type.startsWith('wild'))await act('region');
 for(const key of tracks){
  let i=Number(key);
  await act('scene:'+i);await shot('home'+i,[]);
  if(type==='home')continue;
  await act('choose');if(type.includes("classic"))await act("book:1");await act('mode:2');await act('track:'+i);await act('begin');
  if(type.includes('classic')){
   console.log(await p.evaluate(()=>[qa.g.race.route.book,qa.g.race.route.length,qa.g.race.route.tubes,qa.g.race.route.spans]));
   const choose=type==='classic'?[0,4]:[0,4,7,3];
   for(const d of [900,990,1110,1195,1250,1285,1310,1370,1450,1494,1550,1630,1730,1820,1900,1970,2048,2140,2220,2320,2385,2490,2590,2720,2810,2870,3000]){
    for(const l of choose)await shot('s'+d+'c'+l,[d,l,7.1])
   }
   break
  }
  let routes=[[0,103,147,222,290,368,589,698,855,1170,1460,1910,2560,4210,4996,5690,6040,6470,7890],[160,224,420,625,919,1190,2660,3900,5610,7670],[112,209,330,611,969,1690,4040,6610,8840,10900]];
  if(type==='short')routes=[[102,147,222,368,589,1030,1910,4210],[160,430,5610],[112,330,6610]];
  if(type==='places')routes=[[0,65,100,147,222,302,368,589,787,1155,1250,1390,1720,1880,2385,2780,3320,4190,6020,8180],[70,152,370,420,625,915,1208,1665,2000,2520,4440,5610,5670,6510,7960,9020],[75,112,209,408,615,970,1200,1690,2280,3310,4260,6610,8840,10900]];
  if(type==='wildfilm')routes=[[95,198,1401],[139,239,450],[210,690,1370]];
  if(type==='wild')routes=[[0,95,198,314,573,1320,2260,3410,4480,5090],[0,143,239,292,490,1000,1620,2470,3350,4440,5910],[0,108,210,286,470,690,1150,1370,1930,2510,3270,4510,5830,6480]];
  if(type!=='film')for(let d of routes[i])await shot(i+'-'+d,[d]);
  if(type!=='short'&&type!=='places'&&type!=='wild')for(let j=0;j<6;j++){
   let d=[[204,131,295,620,4248,5996],[200,238,371,913,5590,5858],[81,150,270,572,6690,11034]][i][j];
   if(type==="wildfilm")d=[[95,120,215,990,1240,1330],[104,143,220,298,450,1000],[108,220,286,574,1300,2460]][i][j];
   for(let l of [2,3,6,4])await shot(i+'-'+d+'c'+l,[d,l,1.7+j*1.78])
  }
  await act('pause');await act('quit');await act('back')
 }
 console.log({workers,errors:errors.length});if(errors.length)throw Error("WebGL or script errors")
}finally{await b.close()}
})().catch(e=>{console.log(e);process.exitCode=1})
