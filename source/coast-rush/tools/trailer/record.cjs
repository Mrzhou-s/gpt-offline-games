const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const esbuild=require('esbuild');
const out='output/trailer',preview=process.argv[2]!=='render',take=process.argv.slice(3),dir=out+(preview?'/proof':'/raw');
const still=process.argv[2]==='art';
const shots=still?require('./keyart.cjs'):require('./edit.cjs');
const pad=n=>String(n).padStart(4,'0');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const code=await esbuild.build({
  entryPoints:['tools/trailer/camera.js'],format:'iife',bundle:true,write:false,minify:true,target:'es2020',
  define:{__STREAM__:'undefined',__ROAM__:'undefined',__TREES__:'undefined',__ICONS__:'{}'},
  plugins:[{name:'camera',setup(build){
   build.onLoad({filter:/[\\/]src[\\/]view\.js$/},args=>{
    const original=fs.readFileSync(args.path,'utf8');
    const key='expose(t,{print,film:shot!==1,actor:p})';
    if(!original.includes(key))throw Error('View changed');
    return {contents:original.replace(key,'window.operator(cam,hero,r,route,cars);'+key)}
   })
  }}]
 });
 let js=code.outputFiles[0].text;
 for(const a of ['sky0','sky1','sky2','wild0','wild1','wild2','grove0','grove1','crowns','botany']){
  js=js.replaceAll('__'+a.toUpperCase()+'__',JSON.stringify('data:image/webp;base64,'+fs.readFileSync('art/'+a+'.webp').toString('base64')))
 }
 const temp=path.resolve(out+'/camera.html');
 fs.writeFileSync(temp,'<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style><canvas id="view"></canvas><script>'+js.replaceAll('</script','<\\/script')+'</script>');
 const br=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await br.newPage({offline:true,viewport:still?{width:2784,height:1566}:preview?{width:960,height:408}:{width:1920,height:816}});
  let errors=[];
  p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.on('console',e=>{if(e.type()==='error'||/INVALID_/.test(e.text())){console.log(e.text().slice(0,1100));errors.push(e.text())}});
  await p.goto(pathToFileURL(temp).href);await p.waitForFunction(()=>window.ready,null,{timeout:9000});
  const list=await p.evaluate(shots=>window.plan(shots),shots);
  if(!still)fs.writeFileSync(out+'/shots.json',JSON.stringify(list,null,1));
  for(const [idx,s] of list.entries()){
   if(take.length&&!take.includes(s.id))continue;
   const len=Math.round((s.end-s.start)*60),start=Math.round(s.start*60),begin=Date.now();
   const log=[];
   await p.evaluate(s=>window.load(s),s);
   for(let j=0;j<(preview?3:len);j++){
    const u=preview?[0,.5,.985][j]:j/len;
    const [data,img]=await p.evaluate(a=>window.capture(...a),[u,!j,preview]);
    const file=still?'art-'+s.id+'-'+j:preview?String(idx).padStart(2,'0')+'-'+s.id+'-'+j:pad(start+j);
    fs.writeFileSync(dir+'/'+file+'.jpg',Buffer.from(img,'base64'));log.push(data);
    if(img.length<16000||errors.length)throw Error(s.id+' '+img.length+' '+errors[0]?.slice(0,350))
   }
   if(!preview)fs.writeFileSync(dir+'/'+s.id+'.json',JSON.stringify(log));
   console.log(idx,s.id,preview?'proof':start+'-'+(start+len-1),Math.round(s.v0)+' > '+Math.round(s.v1),((Date.now()-begin)/1000).toFixed(1)+'s')
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
