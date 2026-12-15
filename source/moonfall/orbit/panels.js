let scan=null,logs=[],selected=0,labToken=0,searchToken=0,answer=null;
const opened=()=>document.querySelector('dialog[open]');
function modal(id){if(isLive)stop();else release();sync();if(pure)hideUI(false);opened()?.close();$(id).showModal();$(id).scrollTop=0;}
function missionMenu(challenges=false){
 modal('sites');showSet(challenges===true);$('siteList').innerHTML=O.missions.map((m,i)=>`<button data-site="${i}" aria-current="${w.site===i}"><canvas id="base${i}"></canvas><div><div class="cardName"><i>${m.code}</i>${m.name}<small>${m.tag}</small></div><p>${m.brief}</p></div></button>`).join('');
 for(let i=0;i<3;i++){
   if(!posters.has(i))posters.set(i,reliefMap(getWorld(i),517,164));
   const canvas=$('base'+i);canvas.width=canvas.height=164;const c=canvas.getContext('2d');c.drawImage(posters.get(i),0,0);
   circ(c,82,82,62,'#e4eaf25c');circ(c,82,82,33,'#e4eaf25c');circ(c,82,82,9,tangerine,true);
   const m=O.missions[i],x=82+m.x*.138,y=82+m.z*.138;c.setLineDash([4,5]);stroke(c,[[82,82],[x,y]],'#f5faff',3.2);circ(c,x,y,6,'#e8fbff',true);
 }
}
function classics(experiment){
 if(ready)modal('legacy');else{opened()?.close();$('legacy').showModal()}
 const original=$('original');
 original.srcdoc=$('oldhtml').content.textContent.replace('/* open-test */',experiment?"openDialog('lab');":'');
 original.focus();
}
function renderSpectrum(){
 const g=panelCanvas($('spectrum'),1.22);if(!g||!scan)return;
 const {width:W,height:H,c}=g,rows=scan.items,d=(W-10)/(rows.length-1);
 const pos=+$$when.value;
 for(let i=0;i<rows.length;i++){
   const x=5+i*d,m=rows[i];
   c.fillStyle=m===undefined?'#253042':m===null?'#68717e':m.end==='land'?mint:coral;
   const h=!m?10:m.end==='land'?22:32;c.fillRect(x-d*.43,(H-h)/2,Math.max(1,d*.86),h);
   if(scan.library.has(i)){c.fillStyle='#91dcff';c.fillRect(x-d*.43,1,Math.max(1,d*.86),5)}
 }
 const x=5+d*pos;stroke(c,[[x,7],[x,H-5]],'#02070d',5);stroke(c,[[x,3],[x,H-3]],'#f2f7fb',2);circ(c,x,4,3.5,'#fff',true);
}
const $$when=$('when');
function updateScan(){
 if(!scan||!$('lab').open)return;
 const {base,items}=scan,i=+$$when.value,samp=items[i],a=base.frames.at(-1),at=base.frames[i*30];
 if(i!==scan.chosen){scan.chosen=i;searchToken++;answer=null;$('rescueCase').value=''}
 archiveStatus(i,samp);
 toggle('solution',!!answer);toggle('search',!!samp&&samp.end==='miss'&&!answer&&scan.finished);
 renderSpectrum();put('faultAt','T+ '+dec(i*.25)+' s');put('atAltitude',`支脚净空 ${fmt(at.gap)} m`);
 $$when.setAttribute('aria-valuetext',dec(i*.25)+' 秒');$('earlier').disabled=i===0;$('later').disabled=i===items.length-1;
 $('testFly').disabled=!samp;$('boundary').disabled=!scan.finished;
 const done=items.filter(Boolean),yes=done.filter(z=>z.end==='land').length;
 put('tally',scan.finished?`${done.length} 次有效 · ${yes} 次成功`:`计算中 ${scan.next} / ${items.length}`);
 const row=(title,v,h,tilt,end)=>`<div class="reportRow"><span>${title}</span><b class="${Math.abs(v)>2?'bad':''}">${fmt(v,2)}</b><b class="${h>1.25?'bad':''}">${fmt(h,2)}</b><b class="${tilt>7?'bad':''}">${fmt(tilt)}°</b><span class="${end==='land'?'good':'bad'}">${end==='land'?'成功':'失败'}</span></div>`;
 $('match').innerHTML='<div class="reportRow"><span>触地指标</span><span>垂直 m/s</span><span>水平 m/s</span><span>倾角</span><span>结果</span></div>'+row('原航线',a.vy,O.planar(a),O.tilt(a),a.end)+(samp?row('额外断推',samp.v,samp.h,samp.tilt,samp.end):'');
 const note=samp===undefined?'正在计算这个时刻…':samp===null?'主引擎已经处于断推状态，请更换时刻。':samp.end==='out'?'超出任务范围。':samp.end==='miss'?samp.fail.map(k=>labels[k]).join('、')+'。':samp.ticks-samp.n<O.LOCK?'引擎还未恢复就已触地，但四项指标全部达标。':`四项均达标。比原航线${samp.ticks>=a.n?'晚':'早'} ${fmt((samp.ticks-a.n)/HZ,2)} 秒触地。`;
 put('matchText',note);
 if(answer){
   const z=answer.fixed?.frames.at(-1);toggle('solutionActions',!!z);
   if(z)$('match').insertAdjacentHTML('beforeend',row('保留故障·自救',z.vy,O.planar(z),O.tilt(z),z.end));
   if(answer.pending&&answer.count>960)put('solutionText','两段搜索中 · 已验算 '+(answer.count-960)+' 个分支');
   else if(answer.pending)put('solutionText',`正在试飞 · 已验算 ${answer.count} 个候选方案…`);
   else if(answer.error)put('solutionText',answer.error);
   else if(answer.archived)put('solutionText','已复算 · '+dec(answer.begin/HZ)+' s 重启，'+Stages.description(answer)+'，随后自动驾驶。');
   else if(answer.second)put('solutionText','两段自救 · '+dec(answer.begin/HZ)+' s 重启，'+Stages.description(answer)+'，随后交回自动驾驶。');
   else put('solutionText',`引擎恢复时（${dec(answer.begin/HZ)} s）${B.describe(answer.cmd)} ${dec(answer.len/HZ)} 秒，然后交回自动驾驶。共验算 ${answer.count} 个方案。`);
 }

}
function experiment(){
 modal('lab');const token=++labToken;
 if(!labs.has(w.site)){
   const base=B.fly(w),items=new Array(Math.ceil(base.commands.length/30));
   labs.set(w.site,{base,items,finished:false,next:0});
 }
 scan=labs.get(w.site);
 // Cached sweeps are site-specific. The chosen sample and its solver are per opening.
 scan.chosen=null;answer=null;searchToken++;setupArchive();
 const {base,items}=scan;put('labSite',`LZ-${w.m.code}  /  ${w.m.name}`);
 put('protocol','自动进近 · 额外断推 3 秒 · 采样间隔 0.25 秒'+(w.m.fault?' · 第 11 秒计划断推保留':''));
 toggle('skipped',!!w.m.fault);put('duration',dec((items.length-1)*.25)+' s');
 $$when.max=items.length-1;$$when.value=[69,9,37][w.site];
 if(!scan.finished)items[+$$when.value]=B.probe(w,base,+$$when.value*30);updateScan();
 const advance=()=>{
   if(token!==labToken||!$('lab').open||scan.finished)return;
   const t=performance.now();
   do{const i=scan.next++;if(items[i]===undefined)items[i]=B.probe(w,base,i*30)}while(scan.next<items.length&&performance.now()-t<12);
   scan.finished=scan.next===items.length;updateScan();if(!scan.finished)requestAnimationFrame(advance);
 };
 requestAnimationFrame(advance);
}
function transition(){
 const rows=scan.items,from=+$$when.value;
 for(let step=1;step<=rows.length;step++){
   const i=(from+step)%rows.length;if(i&&rows[i]&&rows[i].end!==rows[i-1]?.end){$$when.value=i;break}
 }updateScan();
}
function solve(){
 const token=++searchToken,n=+$$when.value*30,base=scan.base,bad=B.fly(w,n,base);
 const gen=Stages.solve(w,bad);
 const iteration=()=>{
   if(token!==searchToken||!$('lab').open)return;
   const t=performance.now();let item;
   do{item=gen.next()}while(!item.done&&performance.now()-t<12);
   if(item.done){
     answer=item.value;if(!answer.error){answer.original=bad;answer.fixed=Stages.replay(w,bad,answer)}
   }else{answer={pending:true,count:item.value};requestAnimationFrame(iteration)}
   updateScan();
 };
 iteration();
}
function watchPlan(){
 if(!answer?.fixed)return;
 $('lab').close();rate=1;put('rate','1×');restore(answer.fixed,Math.max(0,Number($('when').value)*30-HZ),true,answer.original);
}
function playTest(){
 const n=+$$when.value*30,base=scan.base;if(!scan.items[+$$when.value])return;
 const t=B.fly(w,n,base);$('lab').close();rate=1;put('rate','1×');restore(t,Math.max(0,n-2*HZ),true,base);
}
function drawChart(){
 const a=logs[selected]?.track;if(!a||!a.commands.length)return;
 const g=panelCanvas($('chart'),1.22);if(!g)return;
 const {c,width:W,height:H}=g,x0=32,y0=19,dx=W-61,dy=H-39,k=+$('cursor').value;
 const at=a.frames[k],x=n=>x0+n*dx/a.commands.length;
 const hm=Math.max(10,...a.frames.map(s=>s.gap)),vm=Math.max(2,...a.frames.map(s=>Math.abs(s.vy)));
 for(let i=0;i<4;i++){
   const y=y0+dy*i/3;stroke(c,[[x0,y],[W-27,y]],'#cfe4ff22');text(c,x0-6,y,fmt(hm*(1-i/3),0),mint,10,'right');text(c,W-22,y,fmt(vm*(1-i/3),1),tangerine,10,'left');
 }
 c.fillStyle='#fd784826';for(const e of a.events)if(e.fault)c.fillRect(x(e.n),y0,x(Math.min(e.n+O.LOCK,a.commands.length))-x(e.n),dy);
 for(const [color,fn] of [[mint,s=>s.gap/hm],[tangerine,s=>Math.abs(s.vy)/vm]]){
   const pts=[];for(let i=0;i<=a.commands.length;i+=Math.max(1,Math.floor(a.commands.length/W)))pts.push([x(i),y0+dy*(1-fn(a.frames[i]))]);
   pts.push([x(a.commands.length),y0+dy*(1-fn(a.frames.at(-1)))]);stroke(c,pts,color,1.65);
   circ(c,x(k),y0+dy*(1-fn(at)),3.3,color,true);
 }
 stroke(c,[[x(k),y0-5],[x(k),H-15]],'#e2edff9c',1.4);
 text(c,x0,H-9,'0 s','#97a6b8',10,'left');text(c,W-26,H-9,dec(a.commands.length/HZ,2)+' s','#97a6b8',10,'right');
 const next=a.commands[k],inFault=at.cut>0||!!(next&64)||O.missions[a.site].fault===k&&k>0;
 const status=at.end?resultTitle(at):inFault?'断推中':modeNames[next===undefined?at.mode:next>>7];
 $('sample').innerHTML='<b>T+ '+dec(k/HZ,3)+' s</b><span>净空 <b>'+fmt(at.gap)+' m</b></span><span>垂直 <b>'+fmt(at.vy,2)+' m/s</b></span><span>水平 <b>'+fmt(O.planar(at),2)+' m/s</b></span><span>'+status+'</span>';
 $('cursor').setAttribute('aria-valuetext',dec(k/HZ,3)+' 秒');
 $('watchFrom').disabled=k>=a.commands.length;
 for(const button of $('milestones').children)pressed(button,+button.dataset.tick===k);
 $('branch').disabled=!!at.end;
}
function selectLog(index,n){
 selected=index;const a=logs[index]?.track;
 $('logList').innerHTML=logs.map(({title},i)=>`<button aria-pressed="${i===index}" data-log="${i}">${title}</button>`).join('');
 toggle('logView',!!a);$('export').disabled=$('csv').disabled=!a;
 if(!a){put('logNote','还没有飞行记录。可以先开始下降，或从本机载入记录。');return}
 const last=a.frames.at(-1),out=last.end?resultTitle(last):'未结束';
 const strip=$('milestones');strip.replaceChildren();
 for(const {n:tick,labels} of B.markers(a)){
   const button=document.createElement('button');button.dataset.tick=tick;
   button.title='第 '+tick+' 帧';button.textContent=dec(tick/HZ)+' s · '+labels.join(' / ');strip.appendChild(button);
 }
 strip.hidden=!strip.childElementCount;
 range($('cursor'),n??last.n,a.commands.length);drawChart();
 put('logNote',`${O.missions[a.site].name} · ${out} · ${last.cuts} 次断推。保留最近一次结束的飞行。载入或回放后接管会创建分支。`);
}
function records(){
 modal('recorder');logs=[];
 if(log.commands.length)logs.push({title:'本次飞行',track:log});
 if(drill&&!drill.demo)logs.push({title:'本关示范',track:drill.demoTrack});
 if(readBest(w.site))logs.push({title:'本关最佳',track:readBest(w.site).trace});
 if(ghost?.commands.length)logs.push({title:'对照分支',track:ghost});
 const data=lastLog();if(data&&!logs.some(entry=>JSON.stringify(B.pack(entry.track))===JSON.stringify(data))){
   try{logs.push({title:'最近完成',track:B.unpack(getWorld(data.site),data)})}catch{}
 }
 if(!logs.length)logs.push({title:'示范航线',track:B.fly(w)});
 selectLog(0,logs[0].track===log?s.n:undefined);
}
async function loadFile(file){
 if(!file)return;
 try{
   if(file.size>B.MAX_FILE)throw Error('文件过大。请使用此版本导出的 JSON 记录。');
   const data=JSON.parse(await file.text());B.validate(data);
   const track=B.unpack(getWorld(data.site),data);if(!track.commands.length)throw Error('空记录无法播放。');
   logs=logs.filter(x=>x.title!=='已载入');logs.push({title:'已载入',track});selectLog(logs.length-1);
 }catch(err){put('logNote',err instanceof SyntaxError?'无法读取此文件，请选择有效的 JSON 记录。':err.message)}
 finally{$('file').value=''}
}
function download(csv){
 const a=logs[selected]?.track;if(!a)return;
 const url=URL.createObjectURL(new Blob([csv?B.table(a):JSON.stringify(B.pack(a))],{type:csv?'text/csv;charset=utf-8':'application/json'}));
 const x=document.createElement('a');x.href=url;x.download=`MOONFALL-LZ${a.site+1}-${a.commands.length}.${csv?'csv':'json'}`;document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function train(){
 $('guide').close();const base=B.fly(getWorld(0)),n=base.commands.length-7*HZ;
 restore(B.split(base,n),n,false,base);viewpoint(2);helpRun=true;mode=1;rate=1;put('rate','1×');sync();invalidate();
}
function goNext(){
 if(drill){courseNext();return}
 if(s.end==='land'){reset((w.site+1)%3);return}
 const i=B.rescue(w,log,s.n);
 if(i===null){msg('未发现可恢复的采样点');return}
 seek(i);branch();setMode(0);msg(`回到 ${dec(i/HZ)} s · 继续将用自动驾驶改写后续`,3500);
}
function bindPanels(){
 bindTwin();bindCourse();
 $('destination').onclick=missionMenu;$('siteList').onclick=e=>{const option=e.target.closest('[data-site]');if(option){$('sites').close();reset(+option.dataset.site)}};
 $('instructions').onclick=()=>modal('guide');$('training').onclick=train;
 $('classic').onclick=()=>classics(false);$('oldLab').onclick=()=>classics(true);
 $('experiments').onclick=experiment;$('boundary').onclick=transition;$$when.oninput=updateScan;
 for(const [name,step] of [['earlier',-1],['later',1]])$(name).onclick=()=>{$$when.value=+$$when.value+step;updateScan()};
 $('watchPlan').onclick=watchPlan;$('search').onclick=solve;$('testFly').onclick=playTest;$('records').onclick=$('review').onclick=records;
 $('logList').onclick=e=>{const b=e.target.closest('[data-log]');if(b)selectLog(+b.dataset.log)};
 $('cursor').oninput=()=>{range($('cursor'),+$('cursor').value,+$('cursor').max);drawChart()};
 const point=e=>{const a=$('chart').getBoundingClientRect(),n=Math.round(clamp((e.clientX-a.x-32)/(a.width-61))*+$('cursor').max);$('cursor').value=n;$('cursor').oninput()};
 $('chart').onpointerdown=e=>{$('chart').setPointerCapture(e.pointerId);point(e)};
 $('chart').onpointermove=e=>{if($('chart').hasPointerCapture(e.pointerId))point(e)};
 $('import').onclick=()=>$('file').click();$('file').onchange=()=>loadFile($('file').files[0]);
 $('export').onclick=()=>download(false);$('csv').onclick=()=>download(true);
 $('milestones').onclick=e=>{const hit=e.target.closest('[data-tick]');if(hit){$('cursor').value=hit.dataset.tick;$('cursor').oninput()}};
 const watchFrom=n=>{const a=logs[selected].track;$('recorder').close();restore(a,n,true,a===log?ghost:null)};
 $('watch').onclick=()=>watchFrom(0);$('watchFrom').onclick=()=>watchFrom(+$('cursor').value);
 $('branch').onclick=()=>{const a=logs[selected].track,n=+$('cursor').value;$('recorder').close();restore(a,n,false);branch();setMode(1);msg('已建立分支 · 按方向键或继续飞行')};
 $('continue').onclick=goNext;$('dismiss').onclick=()=>{playingReport=false;sync()};
 for(const dlg of document.querySelectorAll('dialog')){
   dlg.addEventListener('click',e=>{const b=dlg.getBoundingClientRect();if(dlg.id!=='fallback'&&(e.target.closest('.close')||e.target===dlg&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)))dlg.close()});
   dlg.addEventListener('close',()=>{dirty=true});
 }
}
