// Run from a fresh extraction, after "node build.cjs". Never touches a user's browser profile.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
process.chdir(path.resolve(__dirname,'..'));
const cases=[
 'p3voyager','p3spirit','p3wrecks','p3helm','p3festival','p3opening','p3run',
 'p1music','p1port','p1gates','p1hull','p1dive','p2fish','p1migration','p2aquarium','p2gates',
 'p2shore','p2equip','p2letter','p2fire','p2import','p2moor','p3air','p3trade','p3home','p3drift',
 'p3ink','p3life','p3pod','p3stars','p3reprise','p3canvas'
];
const groups={
 core:[...cases.slice(0,1),'tail','cross',...cases.slice(1)],
 screens:['layout','finish','pocket','visitors'],
 logic:['simulation','assets']
};
const available=Object.values(groups).flat();
const args=process.argv.slice(2);
if(args.includes('--help')){
 console.log('node qa/regress.cjs [logic|core|screens|case ...]   (default: all)');
 for(const [k,list] of Object.entries(groups))console.log(k+': '+list.join(' '));
 process.exit(0);
}
const plan=args.length?args.flatMap(k=>Object.hasOwn(groups,k)?groups[k]:[k]):[...groups.logic,...groups.core,...groups.screens];
if(plan.some(k=>!available.includes(k)))throw Error('Use --help for test names');
const game='index.html', output='output/playwright/tides/';
const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex').toUpperCase();
const hash=digest(game);
const failures=[];
const node=process.execPath;
const logs={tail:'tail',cross:'cross',simulation:'p3-sim',assets:'assets',layout:'layout',finish:'finish',pocket:'pocket',visitors:'visitors'};
fs.mkdirSync(output,{recursive:true});
function run(name){
 if(digest(game)!==hash)throw Error('Changed package: '+name);
 const env={...process.env,PHASE:'p3',SEA_LOG:''};
 const command={
  simulation:[[node,'qa/sea-sim.cjs'],[node,'qa/mechanics.cjs'],[node,'qa/sight.cjs']],
  assets:[[process.env.PYTHON||'python','-B','-X','utf8','qa/offline-assets.py']],
  layout:[[node,'qa/screen-audit.cjs']],finish:[[node,'qa/finish.cjs']],pocket:[[node,'qa/pocket.cjs']],
  visitors:[[node,'qa/pocket.cjs','--visitors']],
  tail:[[node,'qa/aftertide.cjs']],cross:[[node,'qa/expedition.cjs']]
 }[name]||[[node,'qa/p3.cjs',name]];
 const dep=name==='tail'?'p3voyager':name==='cross'?'tail':null;
 if(dep){
  if(failures.includes(dep))throw Error('Cannot continue incomplete '+dep);
  env.PHASE=name;
  env.SEA_LOG=name==='tail'?'p3_travel_ending':'tail_travel_allMaps';
  const log='output/'+(logs[dep]||'p3_'+dep)+'.log';
  const prior=fs.readFileSync(log,'utf8').replace(/^\uFEFF/,'');
  if(!prior.startsWith('SHA256: '+hash)||!prior.includes(dep+' : 0')||!fs.existsSync(output+env.SEA_LOG+'.json'))
    throw Error('Run '+dep+' successfully for this build before '+name);
 }
 const logFile='output/'+(logs[name]||'p3_'+name)+'.log';
 const start=Date.now();
 let text='',code=0;
 console.log('RUN',name);
 for(const [exe,...argv] of command){
  const r=spawnSync(exe,argv,{encoding:'utf8',env,windowsHide:true,maxBuffer:32*1024*1024});
  text+=(r.stdout||'')+(r.stderr||'');
  if(r.error)text+='\n'+String(r.error);
  if(r.status!==0){code=r.status||1;break}
 }
 if(digest(game)!==hash){code=1;text+='\nChanged package during test'}
 if(/^overflow |^ERROR /m.test(text))code=1;
 const seconds=Number(((Date.now()-start)/1000).toFixed(2));
 fs.writeFileSync(logFile,'SHA256: '+hash+'\n'+name+' : '+code+'\n'+text+'\nseconds: '+seconds+'\nEXIT: '+code+'\n');
 if(code){console.error(text.slice(-900));throw Error('See '+logFile)}
 console.log('PASS',name,seconds+'s',logFile);
}
console.log(game,hash);
for(const name of plan){
 try{run(name)}
 catch(e){console.error(name,e.message);failures.push(name)}
}
if(failures.length){console.error('Failed:',failures);process.exitCode=1}
else console.log('All passed:',plan.length);
