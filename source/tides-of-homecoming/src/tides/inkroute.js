// A paper letter makes two physical trips. The writing is a collectible;
// read status, forwarding and acceptance are independent and survive reload.
function restoreInk(raw){
  return {readMail:int(raw.readMail,255),forwarded:int(raw.forwarded,255),replyDone:int(raw.replyDone,255),
    signals:int(raw.signals,0xffffff),wetHints:int(raw.wetHints,255),pairedSongs:int(raw.pairedSongs,31)};
}
function mendInk(s){
  s.forwarded&=s.letters;
  s.replyDone&=s.forwarded;
  s.readMail=(s.readMail&s.letters)|s.forwarded;
  s.wetHints&=s.letters;
  s.pairedSongs&=s.replyDone?(s.stagePhotos&s.tuned):0;
}
const catNames=['橘猫','灰猫'];
const portCat=id=>id===0?0:id===2?1:-1;
const catPier=i=>tradingPorts[i*2].name;
const wetUnread=()=>bits(p.sea.letters&~p.sea.readMail);
const wetNeeded=i=>runes(p.sea.replyDone,i)?-1:(i%2)^Number(runes(p.sea.forwarded,i));
function deliveryAt(cat){
  const s=p.sea;
  return cat<0?-1:brineMail.findIndex((_,i)=>runes(s.letters,i)&&wetNeeded(i)===cat);
}
function crewLinks(){
  const s=p.sea;
  return bits(s.forwarded)+bits(s.replyDone)*2+bits(s.stagePhotos)+bits(s.tuned)+bits(s.pairedSongs)+min(3,pairedMail())+(townHas(5)?1:0);
}
function letterCaption(){
  const s=p.sea,n=wetUnread();
  return '双猫信袋'+(n?' · '+n+' 封未读':s.letters?' · '+bits(s.replyDone)+'/8':'');
}
const inkHeads=[];
function catHead(i){
  if(!inkHeads[i]){
    const face=surface(134,134),b=face.getContext('2d');
    b.fillStyle=linear(b,0,0,120,134,...(i?['#193a6e','#71f6e9']:['#c24025','#ffea8f']));b.fillRect(0,0,134,134);
    const pose={power:0,stage:'idle'};
    if(i){b.translate(72,139);b.scale(-1,1);drawReedCat(b,0,0,.295,1.6,pose);}
    else drawGinger(b,61,162,.53,1,pose);
    inkHeads[i]=face.toDataURL('image/webp',.96);
  }
  return '<img class="catHead" alt="'+catNames[i]+'" src="'+inkHeads[i]+'">';
}
function catRemark(cat,line){
  return '<div class="catWord">'+catHead(cat)+'<span><b>'+catNames[cat]+'</b>　'+line+'</span></div>';
}
function portInbox(id){
  const cat=portCat(id),i=deliveryAt(cat);
  if(i>=0){
    const reply=runes(p.sea.forwarded,i);
    return actions(command('brine',i,'递给'+catNames[cat]+(reply?'的回信':'的湿信')+' · '+brineMail[i][0],'confirm'),show('letters','信袋'));
  }
  return cat<0?'':actions(show('letters',letterCaption()),command('askCat',cat,'和'+catNames[cat]+'说话'));
}
function dailyWord(id){
  const cat=portCat(id),s=p.sea,i=deliveryAt(cat);
  if(i>=0)return catNames[cat]+'闻了闻你的邮袋。'+(runes(s.forwarded,i)?'认出来了！这爪印我认得。':'这张纸上有海盐，还有个没写完的字……');
  if(id===1)return runes(s.open,1)?'风车又转起来了。今天新磨的小麦，河那头能闻到香味吗？':'岸上的风车停了。北边闸一开，刚磨好的面粉就能装船。';
  if(id===3)return s.returns?'塔顶又多了一颗星。有人说是鲸喷水时，溅上去的一颗。':runes(s.open,3)?'最北边的灯亮了。听，塔下有一声鲸鸣，还差一声回答。':'北边有一座失明的灯塔。鲸群一直在它脚下徘徊。';
  if(s.returns)return cat?'我跟橘猫数了两遍。没数错，一条都没少。':'锅里炖了好久的鱼。你不回家，我绝不偷吃。真的。';
  if(s.hull<51)return cat?'橘猫说修好了船才能走。让我盯着你。':'趁热喝口汤吧。你那边船板，我看着都有点疼。';
  if(s.stagePhotos)return cat?'你走以后，桥下那群鱼还在跟着尾音转圈。':'刚才跟着你唱歌的是我，跑调的是海鸥。';
  if(s.hold.length&&id===0)return '网兜给我。你快去瞧瞧鲜鱼铺的急单，也别忘了水族馆。';
  if(runes(s.open,id))return cat?'看见水里的灯没？往北数到尽头，就能摸到它回家的路。':'听，风把灯吹得直响，像一大碗橘子在碰杯。';
  return cat?'我把风灯挂上你船头了。今夜，桥下的水面会唱歌。':'你开船，我守灯。先去堤上接通花灯，北边的小鲸等好久了。';
}
function speakToCat(cat){
  if(cat!==portCat(portHere())||cat<0)return;
  const s=p.sea,n=bits(s.replyDone);
  const pending=deliveryAt(cat),ready=albumReady();
  const title=catNames[cat]+' · '+catPier(cat);
  const wait=cat?'从前我在桥下放只空罐，听雨落进来。现在里头是它学会唱歌之前的每一声。':'小时候我把酒缸当鼓，敲三下，海面上就冒出一个小喷泉。再敲三下，我就成了落汤猫。';
  const words=n>0?(cat?'没想到它还留着我写的那些字。纸干了会皱，压在星图底下，明早就平了。':'灰猫的信我都留着。不是舍不得扔，是拿它垫着睡，常常能梦见桥边那头。'):wait;
  const recital=bits(s.tuned)?'你把曲子带到了对的地方。来，留一张合影。':'找到乐章所写的那片海，把曲子还给它。鲸群才会认路。';
  if(menu.name!=='catTalk')menu.history.push({name:menu.name,page:menu.page,view:menu.view,scroll:paper.scrollTop});menu.name='catTalk';menu.view=cat;
  panel(title,catRemark(cat,words)+desc(recital)+
    row('heart','默契 '+crewLinks()+'　·　回信 '+n+' / 8',ready?'两份碗筷，一张约定。':'回信两次，在对应海域奏成一曲，就能赴约。也可收齐鱼谱、建成十座建筑。',ready?command('reunite',0,'赴约','confirm small'):'')+
    actions(pending<0?'':command('brine',pending,'交信','confirm'),show('letters','船上信袋'),command('intro',7,'合奏'),show('port','港区')),'narrow');
}
function letterChest(){
  const s=p.sea,cat=portCat(portHere()),sing=bits(s.stagePhotos);
  const list=brineMail.map(([name],i)=>{
    const have=runes(s.letters,i),to=wetNeeded(i);
    const text=to<0?'两岸已收信 · 可保存明信片':catPier(to)+' · 交给'+catNames[to]+(runes(s.forwarded,i)?'回信':'湿信笺');
    const label=cat===to&&to>=0?'递信':!runes(s.readMail,i)?'未读':'翻阅';
    return row(have?'letter':'shell',have?name:'尚未打捞',have?text:knownCache(i)?caches[i].name:seaRegion(caches[i])+'的沉点',
      have?command('brine',i,label,'small '+(label==='翻阅'?'ghost':'confirm')):knownCache(i)?command('course',i+14,'领航','ghost small'):'');
  });
  const photo=sing?'<h3 class="partsHead">两岸的舞台 · '+sing+' / 5</h3>'+actions(...setlist.map((m,i)=>runes(s.stagePhotos,i)?command('photoDuet',i,m.title+(hasReplySong(i)?' · 返场':''),'ghost small'):'')):'';
  const reprieve=albumReady()?command('reunite',0,'赴约','confirm'):'';
  panel('双猫信袋',moneyBar('湿信 '+bits(s.letters)+'/8　回信 '+bits(s.replyDone)+'/8　默契 '+crewLinks())+
    desc('把捞起的信送到对岸，再为它们带一张回信。合奏、收齐成对的鱼信和建造春樱池都会增进默契。')+
    list.join('')+photo+actions(reprieve,show('seaMap','海图'),command('close',0,'收好信袋')));
}
function wetPage(i,spoken=''){
  const s=p.sea;
  if(!brineMail[i]||!runes(s.letters,i))return;
  if(menu.name!=='wetPage'){
    if(sheet.open)menu.history.push({name:menu.name,view:menu.view,page:menu.page,scroll:paper.scrollTop});
    menu.name='wetPage';menu.view=i;
  }
  if(!runes(s.readMail,i)){s.readMail|=1<<i;save();}
  const [name,body,ack,answer,thanks]=brineMail[i],to=wetNeeded(i);
  const author=(i%2)^1,here=portCat(portHere()),second=runes(s.forwarded,i);
  const src=second?i%2:author,own=to>=0&&here===to;
  const caption=to<0?'两岸已收信':'送至'+catPier(to)+' · '+catNames[to];
  const face=catHead(src);
  const quote=spoken?catRemark(spoken==='reply'?i%2:author,spoken==='reply'?ack:thanks):'';
  const link=to<0?'':own?command('passPaper',i,second?'交回信':'递信，等回音','confirm'):command('course',4+2*to,'航向'+catPier(to),'confirm');
  panel('潮水邮局',quote+`<article class="postcard wetPage">
      <div class="postBody"><div class="postMeta"><span>${second?'回信':'湿信笺'} · ${catPier(src)}</span><span>${caption}</span></div>
      <div class="wetTitle">${face}<h3>${name}</h3></div>
      <p>${second?answer:body}</p><footer>${catNames[src]}</footer>
      ${second?'<details><summary>原信 · '+catNames[author]+'</summary><p>'+body+'</p></details>':''}
    </div></article>`+actions(link,second?command('printMail',i,'保存明信片','ghost small'):'',show('letters','信袋'),command('close',0,'收好')),'narrow');
  paper.scrollTop=0;
}
function passPaper(i){
  const s=p.sea,here=portCat(portHere());
  if(here<0||here!==wetNeeded(i)||!brineMail[i]||!runes(s.letters,i)||menu.name!=='wetPage')return;
  const sent=runes(s.forwarded,i);
  if(sent)s.replyDone|=1<<i;
  else s.forwarded|=1<<i;
  s.readMail|=1<<i;save();audio.play('bell');wetPage(i,sent?'thanks':'reply');
}
function printMail(i){
  if(!brineMail[i]||!runes(p.sea.forwarded,i))return;
  const [name,,,letter]=brineMail[i];
  const w=1480,h=892,plate=surface(w,h),b=plate.getContext('2d');
  b.fillStyle=linear(b,0,0,w,h,'#fff2ca','#fff8dd','#ecc595');b.fillRect(0,0,w,h);
  b.save();b.translate(35,35);b.beginPath();b.rect(0,0,676,822);b.clip();
  const scene=makeFestival(1170,822,false,i%2?1:0);
  b.translate(-247,0);scene(b,1.5+i*.72,[.75,.86],1,null,null,.62);
  b.restore();
  b.textAlign='left';b.fillStyle='#8c4339';b.font='800 64px Harbor';b.fillText(name,776,213);
  b.font='600 26px Harbor';b.fillText('归潮航记　·　两岸信笺　'+(i+1)+' / 8',776,118);
  b.strokeStyle='#ce805c';b.lineWidth=2;b.strokeRect(22,22,w-44,h-44);
  b.fillStyle='#452b30';b.font='520 36px Harbor';
  let row='',y=324;
  for(const rune of letter){
    if(b.measureText(row+rune).width>575&&!/[。，、？！：]/.test(rune)){
      b.fillText(row,776,y);row='';y+=64;
    }
    row+=rune;
  }
  b.fillText(row,776,y);b.font='650 36px Harbor';b.textAlign='right';
  b.fillText(catPier(i%2)+' · '+catNames[i%2],1378,770);
  saveImage(plate,'两岸回信 · '+name);
}
// Once-only remarks, chosen from the ship's actual position and achievements.
// Never interrupt a race, a reef warning or the help for the first cast.
function firstVoice(v){
  const s=p.sea;
  const wet=brineMail.findIndex((_,i)=>runes(s.letters,i)&&!runes(s.wetHints,i)&&!runes(s.readMail,i));
  if(wet>=0){
    s.wetHints|=1<<wet;
    return [1-wet%2,'那张沾了水的纸，能带给'+catPier(wet%2)+'的'+catNames[wet%2]+'吗？',wet];
  }
  const now=[
    [s.returns,1,'我数过浪，又数了两遍灯。多出来的那一盏，是你。'],
    [echoCount()===3,0,'三声都听见了！往北走，鲸歌湾里有一口铜钟。'],
    [s.replyDone,1,'窗台上多了一封回信。比我家那盏灯早到一步。'],
    [s.tuned,1,'海上的音符还没落下来呢。听见小鲸回你了吗？'],
    [s.stamps,0,'鱼尾在水面写了一个字。回家的回。'],
    [s.perfect,0,'两边的灯都亮了！下回在海图上就能借潮直达。'],
    [v.z>420,1,'北边的塔要两股水。西边和东边的灯都得亮。'],
    [v.z>70&&v.x>78,1,'晚霞送来的信，常常夹着一片橘子皮。今晚你带来了吗？'],
    [v.z>80&&v.x< -78,0,'听见磨坊没？把那些停下来的水车也叫醒吧。'],
    [s.open&1,0,'你让它重新流起来了！这条河再往前，能分到两片天。'],
    [s.hold.length,0,'鱼在活水舱里，趁鲜回港。给水族馆留一尾吧。'],
    [v.weather.sky===2,1,'我把你的信收在斗笠里。雨再大也淋不到。'],
    [!s.open&&v.z<20,0,'我的灯只够照到大堤。再往北，要借你的手了。']
  ];
  for(let i=0;i<now.length;i++)if(!runes(s.signals,i)&&now[i][0]){
    s.signals|=1<<i;return now[i].slice(1);
  }
}
function seaVoice(v,silence){
  const el=$('catSignal');if(!el)return;
  if(silence||v.time>v.voiceUntil){el.hidden=true;v.speaking=false;}
  if(silence||v.speaking||v.time<(v.nextVoice??2.4)||noticeTime>0)return;
  v.nextVoice=v.time+1.5;
  const story=firstVoice(v);
  if(!story)return;
  const [cat,words,id]=story;
  v.voiceUntil=v.time+6.2;v.nextVoice=v.time+26;v.speaking=true;
  el.hidden=false;
  el.innerHTML=catHead(cat)+'<span><b>'+catNames[cat]+(id===undefined?' · 捎话':' · 读信')+'</b>'+words+'</span>';
  el.dataset.id=id??-1;
}
