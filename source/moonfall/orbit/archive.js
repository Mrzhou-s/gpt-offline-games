// Only the inputs are archived. The simulation must reproduce both flights before display.
function setupArchive(){
 const pick=$('rescueCase');
 scan.library=new Map(FlightArchive.cases.filter(r=>r.site===w.site).map(r=>[r.trigger/30,r]));
 scan.marks=FlightArchive.marks[w.site];
 const options=[new Option('选择断推时刻','')];
 for(const [i,row] of scan.library)options.push(new Option(dec(i/4)+' s · '+(row.second?'两段':'单段'),String(i)));
 pick.replaceChildren(...options);put('archiveCount',scan.library.size+' 条已复核');
 pick.onchange=()=>{
   if(pick.value===''){answer=null;searchToken++;updateScan();return}
   const i=Number(pick.value),entry=scan.library.get(i);
   if(!entry)return;
   searchToken++;$$when.value=i;scan.chosen=i;
   if(scan.items[i]===undefined)scan.items[i]=B.probe(w,scan.base,i*30);
   const original=B.fly(w,entry.trigger),bad=original.frames.at(-1);
   try{
     const fixed=B.unpack(w,entry.record),land=fixed.frames.at(-1);
     const plan={...entry,len:entry.ticks,count:entry.candidates,original,fixed,archived:true};
     const start=bad.last+O.LOCK;
     if(bad.end!=='miss'||land.end!=='land'||start!==entry.begin||land.last!==bad.last||land.cuts!==bad.cuts)throw Error('flight mismatch');
     for(let n=0;n<=start;n++){
       const x=original.frames[n],y=fixed.frames[n];
       if(!y||Object.keys(x).some(k=>x[k]!==y[k]))throw Error('state mismatch');
     }
     if(fixed.commands.findIndex((code,n)=>code!==original.commands[n])!==start)throw Error('unexpected intervention');
     const check=Stages.replay(w,original,plan);
     if(JSON.stringify(B.pack(check))!==JSON.stringify(B.pack(fixed)))throw Error('input mismatch');
     answer=plan;
   }catch{answer={error:'此设备的复算与记录不一致，未采用该方案。'};pick.value=''}
   updateScan();
 };
}
function archiveStatus(i,sample){
 const ref=scan.library.get(i),mark=scan.marks[i];
 const desc=sample===undefined?'计算中':sample===null?'计划断推中':sample.end==='land'?'无需干预':ref?(ref.second?'两段可救':'单段可救'):mark==='T'?'重启前已触地':'未找到解';
 put('archiveStatus',desc);
 $('archiveStatus').className=ref?'cyan':sample?.end==='land'?'good':'muted';
}
