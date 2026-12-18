// Channel layouts by Claude. Each grid is stored in its watertight orientation.
function gatePlans(){
  return [
    {
      name:'破浪堤', n:3, source:5, beacons:[4], lock:[0],
      cells:[6,10,12,7,8,5,3,10,9],
      rot:[0,1,3,1,2,0,0,1,0],
      hint:'带铜钉的格子固定。右键或切换方向可逆转。',
      story:'堤上亮起一盏灯，归航的小船不再迷路。'
    },
    {
      name:'梯田水车', n:4, source:12, beacons:[3,7], lock:[13], stone:[2], valve:{4:0,9:1},
      cells:[6,14,14,8,5,3,11,8,7,10,14,8,3,10,11,8],
      rot:[1,3,0,1,0,2,1,3,1,1,1,1,0,0,1,3],
      hint:'泉水要顺箭头流。石墩和铜钉固定，右键可逆转。',
      story:'水车重新转动，梯田里落满了星光。'
    },
    {
      name:'雾中沉殿', n:4, source:14, spring:13, beacons:[4,11], dye:{4:2,11:1}, lock:[], stone:[1],valve:{9:0,10:0},
      cells:[2,12,6,8,2,13,7,8,2,13,7,8,2,9,3,8],
      rot:[3,2,3,2,2,1,2,0,3,1,3,3,1,0,0,1],
      hint:'灯环与泉眼须同色。两色不能相连；水要顺箭头流。',
      story:'雾里的殿门缓缓打开，鱼群回来看灯。'
    },
    {
      name:'鲸歌灯塔', n:5, source:23, spring:21, beacons:[2,0,4], dye:{2:1,0:2,4:1}, lock:[19], stone:[14,5],valve:{6:0,7:0,15:3,8:0},
      cells:[2,12,4,6,8,2,13,5,7,8,6,9,3,11,12,3,12,6,14,9,2,9,1,3,8],
      rot:[2,3,1,3,3,1,2,1,1,0,1,0,2,3,0,3,2,3,2,0,2,1,1,0,2],
      hint:'分别点亮青灯和金灯。石墩固定，箭头背面进水。',
      story:'鲸唱了一整夜，灯塔替它记住每个回音。'
    }
  ];
}
const stagesOfWater=gatePlans();
function operateLock(id,leave,contract=null){
  const plan=contract||stagesOfWater[id],sea=p.sea;
  let board,reversed=false,focus=null,tip='',used=Number(runes(sea.helpLocks,id));
  const recompute=()=>board=makeRiver(900+id,plan,contract?[]:sea.marks[id]);
  recompute();board.moves=contract?0:sea.turnLocks[id];if(contract)used=0;
  const startOpen=runes(sea.open,id),startClean=runes(sea.perfect,id);
  const title=contract?contract.name:tideLocks[id].name;
  const store=()=>{if(contract)return;sea.marks[id]=board.snapshot();sea.turnLocks[id]=board.moves;
    if(used)sea.helpLocks|=1<<id;else sea.helpLocks&=~(1<<id);save();};
  const grade=()=>board.won?(board.moves<=board.par+1&&!used?3:board.moves<=board.par+plan.n+2?2:1):Number(lit());
  const controls=$('special');
  controls.innerHTML=`<div class="valveInfo">
      <span>引灯归川</span><h2>${title}</h2>
      <p id="gateRule"></p>
      <div class="flowData"><b id="lampsNow"></b><span id="leaksNow"></span></div>
      <div id="gateSteps"></div><p id="gateClue"></p>
    </div>
    <div class="lockButtons">
      ${command('leaveLock',0,'返回','glass small')}
      ${command('resetLock',0,'重置','glass small')}
      ${command('turnWay',0,'顺时针','glass small')}
      ${command('gateHint',0,'提示','glass small')}
      ${command('gatePass',0,'开闸','confirm')}
    </div>`;
  const button=name=>controls.querySelector('[data-act="'+name+'"]');
  const lit=()=>board.targets()===plan.beacons.length;
  function refresh(){
    $('lampsNow').textContent=`花灯 ${board.targets()} / ${plan.beacons.length}`;
    $('leaksNow').textContent=`水路 ${board.lit}/${plan.cells.length} · 漏口 ${board.leaks}`;
    $('gateSteps').textContent=board.moves+' 步　·　三星需 '+(board.par+1)+' 步内无提示'+(board.won?'　'+'★'.repeat(grade()):'');
    $('gateRule').textContent=board.won?'整条水脉已修好':lit()?(contract?'接好剩余水路，封住所有漏口。':'闸门可开，还能继续修复。'):board.problem()||(plan.spring!=null?'旋转水管，引两色泉水到同色灯环。':'旋转水管，把泉水引到金圈花灯。');
    $('gateClue').textContent=board.won?(contract?'':'灯路已亮，解锁借潮直达。')+plan.story:tip||
       (lit()&&!contract?'接通每一格，封好漏口，永久解锁传送。':plan.hint);
    $('gateClue').classList.toggle('deduced',!!tip);
    button('gatePass').disabled=contract?!board.won:!lit();
    button('gatePass').textContent=contract?'完成巡修':board.won?'乘潮通航':startOpen?'返回海面':'开闸通航';
    button('gateHint').disabled=board.won;
    button('resetLock').disabled=board.won&&(contract||!startClean);button('resetLock').textContent=!contract&&startClean?'再挑战':'重置';
    button('gateHint').textContent='提示';
    button('turnWay').textContent=reversed?'逆时针':'顺时针';
  }
  function step(i,dir,help=false){
    if(board.won)return;
    if(!help&&board.fixed(i)){tip='这格已固定，先接好周围的管口。';refresh();resize();return;}
    const k=board.lit,hot=lit();
    if(help){
      focus=board.hint();
      tip=focus?.text||plan.hint;
      p.hints++;used++;
    }else {tip='';board.turn(i%plan.n,floor(i/plan.n),reversed?-dir:dir);}
    if(board.won)audio.night('ritual');
    else if(!hot&&lit())audio.play('win');
    else audio.night(k<board.lit?'perfect':'hit',247+board.lit*21);
    store();refresh();resize();
  }
  function finish(open){
    let money=0;
    if(contract){
      if(board.won&&sea.pumpDay[id]!==localDay()+1){
        sea.pumpDay[id]=localDay()+1;sea.streamUntil=sea.clock+240;
        money=30+grade()*18+id*9;p.coins+=money;p.river++;
        if(!used)p.flawless++;
        save();
      }
      leave(id,money);return;
    }
    if(board.won||open&&lit()){
      sea.starLocks[id]=max(sea.starLocks[id],grade());
      if(!startOpen){
        sea.open|=1<<id;
        money=tideLocks[id].reward;
        p.river++;
        if(!used)p.flawless++;
      }
      if(board.won&&!startClean){
        sea.perfect|=1<<id;
        p.gold++;
        money+=75;
      }
    }
    p.coins+=money;
    store();leave(id,money);
  }
  let area;
  function resize(){
    const tall=W/H<1.09,h=H/pixels;
    const top=tall?controls.querySelector('.valveInfo').getBoundingClientRect().bottom+7:26;
    const bot=controls.querySelector('.lockButtons').getBoundingClientRect().top-12;
    const length=round(min((bot-top)*pixels,W*(tall?.92:.474),H*.788,684*pixels));
    area={side:max(1,length),x:round(W*(tall?.5:.687)-length*.5),y:round((top+bot)*pixels*.5-length*.5)};
  }
  function paint(c){
    if(!area)resize();
    const {x,y,side}=area;
    c.save();
    c.fillStyle=linear(c,0,0,W,H,'#031226f0','#022033aa','#060e1bdd');
    c.fillRect(0,0,W,H);
    glow(c,x+side/2,y+side/2,side*.89,'#57d7d5',.19);
    board.draw(c,game.time,x,y,side,focus);
    c.restore();
  }
  function press(pt,dir){
    if(!pt){
      focus||={col:0,row:0};step(focus.row*plan.n+focus.col,dir);return;
    }
    const u=(pt[0]*W-area.x)/area.side,v=(pt[1]*H-area.y)/area.side;
    if(u<0||u>=1||v<0||v>=1)return;
    focus=null;step(floor(v*plan.n)*plan.n+floor(u*plan.n),dir);
  }
  function actions(name){
    if(name==='leaveLock'){finish(false);return;}
    if(name==='gatePass'&&lit()){finish(true);return;}
    if(name==='turnWay')reversed=!reversed;
    if(name==='resetLock'&&!(contract&&board.won)){
      if(board.won){
        sea.starLocks[id]=max(sea.starLocks[id],grade());
        if(!runes(sea.perfect,id)){finish(true);return;}
      }
      if(!contract)sea.marks[id]=[];tip='';used=0;recompute();focus=null;store();
    }
    if(name==='gateHint'&&!board.won){
      step(0,1,true);
    }
    refresh();resize();
  }
  function key(e){
    if(e.repeat)return;
    if(e.code==='KeyH')return actions('gateHint');
    if(e.code==='KeyE'&&lit())return finish(true);
    if(!horizontal()&&!vertical())return;
    focus||={col:0,row:0};
    focus.col=mod(focus.col+horizontal(),plan.n);
    focus.row=mod(focus.row+vertical(),plan.n);
  }
  refresh();
  return {resize,paint,press,key,button:actions,back:()=>finish(false)};
}
// Each repaired lock has a waterwright's contract. Two connected basins
// are carved from the day's seed; arrows inherit parent-to-child flow.
function waterContract(id,day){
  const rand=seedRandom(91+Math.imul(day,130281)+id*670373);
  const n=[4,5,5,6][id],N=n*n;
  const source=N-1,spring=N-n,wall=[];
  for(let y=0;y<n;y++)wall.push(clamp(floor(n*.5)+(n>4?floor(rand()*3)-1:0),2,n-2));
  const blue=j=>j%n<wall[floor(j/n)];
  const cells=Array(N).fill(0),seen=[],parents=[],depth=[];
  const step=[-n,1,n,-1],edges=[],valve={},beacons=[],dye={};
  const grow=i=>{
    seen[i]=true;
    for(let k=0;k<4;k++){
      const j=i+step[k];
      if(j<0||j>=N||seen[j]||abs(j%n-i%n)>1||blue(i)!==blue(j))continue;
      edges.push([i,j,k]);
    }
  };
  for(const r of [source,spring]){depth[r]=0;grow(r);}
  while(edges.length){
    const [a,b,k]=edges.splice(floor(rand()*edges.length),1)[0];
    if(seen[b])continue;
    cells[a]|=1<<k;cells[b]|=1<<((k+2)&3);parents[b]=k;depth[b]=depth[a]+1;grow(b);
  }
  const sorted=arrayOf(N,i=>i).filter(i=>depth[i]>0).sort((a,b)=>depth[b]-depth[a]);
  const stone=[];
  for(const color of [1,2]){
    const branch=sorted.filter(i=>blue(i)===(color===2));
    for(const f of branch.filter(i=>bits(cells[i])===1).slice(0,id<2?1:2)){dye[f]=color;beacons.push(f);}
    const stems=branch.filter(i=>bits(cells[i])===2);
    for(const i of stems.slice(0,id>=2?2:1))valve[i]=parents[i];
    const fixed=branch.filter(i=>!beacons.includes(i)&&valve[i]==null&&cells[i]!==15);
    if(fixed.length)stone.push(fixed[floor(rand()*fixed.length)]);
  }
  const rot=cells.map((m,i)=>m===15||stone.includes(i)||!depth[i]?0:floor(rand()*4));
  return {n,cells,source,spring,beacons,dye,stone,valve,rot,lock:[],
    name:'双泉巡修',hint:'分开青、金两泉，水从箭尾进入。全通会引来四分钟顺流。',
    story:'水车又快了几拍。带上这股顺流出海吧。'};
}
function waterRequest(id){
  if(!runes(p.sea.open,id))return '';
  const done=p.sea.pumpDay[id]===localDay()+1;
  const desc=done?'巡修完工 · 明日更新':'每日新局 · 全通获四分钟航速加成';
  return row('puzzle','引灯归川 · 双泉巡修',desc,command('pump',id,done?'已完成':'接单','ghost small',done));
}
