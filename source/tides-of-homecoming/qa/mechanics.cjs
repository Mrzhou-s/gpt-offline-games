const fs=require('node:fs');
const load=k=>fs.readFileSync('src/tides/'+k.slice(4)+'.js','utf8'),text=console.log;
const assert=require('node:assert/strict');
(()=>{
const biome=new Function("const W=1366,H=768,p={motion:false};const species=Array.from({length:24},(_,i)=>({kind:['puff','ray','jelly','whale','fish','eel','dragon'][i%7]}));"+load("snapcore").slice(0,load('snapcore').indexOf('function surface'))+load("snapschool")+";return reefSchool");
let residents=Array.from({length:24},(_,i)=>({id:i,x:.11+.79*((i*.715)%1),home:.18+.47*(i%8/8),y:.21+.48*(i%8/8),dir:i%2?1:-1,phase:6*i/24,v:.055+.027*i/24,layer:i%3}));
let fish=biome()(residents,f=>[95,123,164][f.layer],3111);
let fail=0,metrics={speed:0,turns:0,flatten:0,tail:0,head:0,jelly:0,dis:0,eaten:0};let flakes=Array.from({length:11},(_,i)=>({x:.55+.013*i,y:.42+.016*(i%3)}));let n=0;
for(let i=0;i<2400;i++){
 const old=residents.map(f=>[f.x,f.y,f.z.face,f.z.s.at(-1)]);fish.step(1/40,flakes,null);
 for(const [j,f] of residents.entries()){
  n++;const z=f.z,o=old[j];if(!Number.isFinite(z.face+z.pt+f.x+f.y+z.s.at(-1)+z.pl+z.tn.at(-1))||f.x>1||f.x<0||f.y>1||f.y<0)fail++;
  metrics.dis+=Math.hypot((o[0]-f.x)*1366,(o[1]-f.y)*768);
  metrics.turns+=Number(o[2]*z.face<=0&&o[2]!==0);metrics.flatten=Math.max(metrics.flatten,Math.abs(z.face-o[2]));
  metrics.tail+=Math.abs(z.s.at(-1));metrics.head+=Math.abs(z.s[0]);if(z.jel)metrics.jelly=Math.max(Math.abs(z.tn.at(-1)),metrics.jelly);
 }}
 metrics.eaten=flakes.filter(q=>q.eaten).length;metrics.tail/=n;metrics.head/=n;text({fail,...metrics});assert(fail===0&&metrics.turns>50&&metrics.flatten<.28&&metrics.tail>metrics.head*3&&metrics.eaten>=10&&metrics.jelly>0);
})();
(()=>{
const {plans,makeRiver}=new Function(load('snapcore').split('function surface')[0]+load('snaplocks')+load('snapriver')+';return {plans:stagesOfWater,makeRiver}')();
const seq=plans.map((a,k)=>{
 let b=makeRiver(901,a);const out=[];let partial=-1;
 let max=80;
 while(!b.won&&max--){
 const prev=b.snapshot(),t=b.hint();if(!t||JSON.stringify(prev)!==JSON.stringify(b.snapshot()))throw Error("mutating or missing");
 const i=t.row*b.size+t.col;const d=prev[i]===1?-1:1;
 out.push([i,d]);b.turn(t.col,t.row,d);
 if(!b.won&&b.targets()===a.beacons.length)partial=b.moves;
 }
 const g=makeRiver(915,a,a.cells.map(()=>0));
 text({name:a.name,par:b.par,moves:b.moves,won:b.won,perfect:g.won,lit:g.lit,leaks:g.leaks,clue:g.problem(),partial});
 if(!b.won||!g.won)throw Error(k);
 return out
});assert.equal(seq.length,4);
})();
((days=60)=>{
const {waterContract,makeRiver}=new Function('const arrayOf=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));'+load('snapcore').split('function surface')[0]+load('snaplocks')+load('snapriver')+load('snapfleet')+';return {waterContract,makeRiver}')();
let N=0,max=0,avg=0;
for(let day=0;day<days;day++)for(let loc=0;loc<4;loc++){
 const p=waterContract(loc,day),n=p.n,r=makeRiver(981,p);const ans=[];
 if(!(r.par>0&&p.beacons.length>=2))throw Error('not enough '+loc+' '+day);
 let l=98;
 while(!r.won&&l--){
   const t=r.hint(),i=t.row*n+t.col,dir=r.snapshot()[i]===1?-1:1;
   ans.push([i,dir]);r.turn(t.col,t.row,dir);
 }
 if(!r.won||r.moves>r.par||r.leaks)throw Error('invalid '+loc+' '+day+' '+r.moves+' vs '+r.par);

 N++;max=Math.max(max,r.moves);avg+=r.moves;
}
text({N,max,avg:avg/N});
})(1024);
