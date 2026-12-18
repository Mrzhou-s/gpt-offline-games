/* The same small objects appear in two letters, written from opposite shores. */
const tidePost = [
  ['橘子邮差','今天我削下长长的一圈橘子皮，想做一盏会游泳的灯。小鲷顶着它走了。你如果见到一整个月亮都是橘色的，请帮忙把灯送回来。'],
  ['竹竿上的水','从前你用竹竿量过水深，在第三节刻了一个小小的家。今天涨潮，水漫过了屋顶。退潮一看，屋檐下添了两笔，像一对耳朵。'],
  ['一朵迟到的花','箱底那包桃花种子，春天没有发芽。我拿旧斗笠装了半盆土，埋下最后一粒。今天出门讨风，帽子突然在我头顶开花。'],
  ['沿着灯游','守塔人说，每条回家的鱼都记得沿途的灯。我数了三遍，海图上有十一座灯塔。第十二盏很矮，暖乎乎的，像在谁手里晃。'],
  ['薄荷味的风','我用绿糖纸包了一只蝴蝶，挂在风车叶子上。它转起来时风竟然有了味道。哪天你闻见薄荷，请把窗子开大些。'],
  ['装一口风','盐铺老板送我一只空瓶。我对准港口最热闹的地方，装了一口风，塞紧软木塞。打开的时候要当心，里面有几十只海鸥。'],
  ['离海三尺','第一次学飞，我带了雨衣、水壶、一袋饼，走到码头才发现忘了带翅膀。一条飞鱼跃起来，在空中帮我看了一眼河的那头。'],
  ['绿瓦屋顶','港边的小屋终于盖好了。瓦是绿的，门漆成了朱红，窗台也晾着两条围巾。只剩一件事拿不定主意，门该朝哪片水开呢？'],
  ['星图的空白','观星台的图上有一小块空白。老先生说星星也会请假。我等到半夜，才发现它躲在一条小鱼背上，正偷偷练习转弯。'],
  ['缺了一角','月见岛寄来的饼，咬一口会从圆变弯。昨晚我吃了半块，海上果然只剩半个月亮。剩下的塞进了信封，怕你那里太黑。'],
  ['你那边的颜色','我的围巾给风吹走了，追到天边，看见它铺开，足有整个海湾那么宽。原来你信里说的青、紫、粉，真能同时长在一块布上。'],
  ['没有画完的路','鲸翻身时我看清了它背上的路。一端是码头，一端是桥，中间有座空岛。我画了条虚线寄给你。等岛上有了灯，我们在那里吃晚饭。'],

  ['橘灯上的字','捞到一盏橘皮灯，灯上洇开了一行墨。我把灯搁在桥栏晾干。天亮只剩一个字，家。旁边粘着一根眼熟的橘色胡须。'],
  ['一对小耳朵','桥下漂来半截竹竿，画着一间小屋。我给它添了一双耳朵。你小时候总说，房子如果听得见脚步，就能提前烧好一壶茶。'],
  ['斗笠借我','你放在斗笠里的桃花，今晚落进我的船。河豚把落瓣顶在头上，游得比谁都端正。我忍了三座桥，还是笑出了声。'],
  ['桥外的灯','每天入夜，我都把纸灯举到头顶，数桥外的十一点光。手酸了就换另一只爪。万一你今晚出海，我便是最靠近你的一盏。'],
  ['窗纸上的蝶','雨后窗纸上现出一只绿蝴蝶。推窗，薄荷的味道涌进来，身后十二盏灯一齐往河心偏。我们大概离得比海图上近。'],
  ['瓶子里的港口','我在萤瀑下打开瓶塞。先是吆喝声，然后当啷一声，像是谁踢翻了水桶。海鸥们安静下来以后，我听见你喊我的小名。'],
  ['半空中见','一条飞鱼隔着桥洞问我，家在什么地方。我指给它看水里的月亮。它从这边钻进去，回来时，鳍尖竟沾了晚霞。'],
  ['给屋子的回信','给屋子开两扇门吧。一扇看得见太阳沉进海里，另一扇能接住山里的夜雨。要是两边同时有客人，就把饭桌摆在中间。'],
  ['一颗星的假期','瀑布旁多了一颗走失的星，只会往左转。我在水面练了一个时辰的右转给它看。今晚回去的时候，它摇着尾巴向我道别。'],
  ['留一半给你','我没有吃掉你留的那半块饼。把它往桥洞里轻轻一放，水里的月亮就圆了。有人在月下敲碗，声音很远，却有两双筷子。'],
  ['围巾的另一头','水母提着一截发光的线靠岸。我捻了几下，认出你教我的活结。轻轻一拉，整条河的颜色都跟着变了。你那边看得见吗？'],
  ['我已经到啦','雾散后，鲸停在那条虚线上。我把船拴在归潮岛第一根木桩，菜还热着，灯也亮着。你要是找不到路，就顺着那圈橘子皮来。']
];
let lastDiscovery=-1;
function readPost(id) {
  if(!p.records[id]?.n)return;
  if(menu.name!=='post'){
    menu.history.push({name:menu.name,page:menu.page,view:menu.view,scroll:paper.scrollTop});
    menu.name='post';
  }
  menu.view=id;
  const [title,body]=tidePost[id];
  const other=mod(id+12,24);
  const f=species[id];
  const found=species.filter(s=>p.records[s.id].n).map(s=>s.id);
  const page=found.indexOf(id);
  const place=ports[zoneOf(id)].name;
  const from=id<12?'码头的橘猫':'桥下的灰猫';
  const side=id<12?'sun':'moon';
  const need=ports[zoneOf(other)].unlock-p.total;
  const twin=p.records[other].n?command('post',other,'读另一封信','ghost small'):
    command('track',other,need>0?'再钓 '+need+' 条可追踪':'追踪'+species[other].name,'ghost small',need>0);
  const nav=found.length<2?'':command('post',found[mod(page+1,found.length)],'下一封'+icon('next'),'ghost small');
  panel('潮汐来信',`<article class="postcard">
     <div class="scenic"><img class="horizon" alt="" src="${cardImage('map'+zoneOf(id))}">
     <div class="postage">${icon(side)}${place}</div></div>
     <div class="postBody">
      <div class="postMeta"><span>${f.name} 捎来</span><span>${page+1} / ${found.length}</span></div>
      <h3>${title}</h3><p>${body}</p><footer>${from}</footer>
      <img class="postFish" src="${portraitURL(id)}" alt="">
     </div></article>`+actions(twin,nav,command('back',0,'回到图鉴','confirm small')),'narrow');
  paper.scrollTop=0;
  if(id>=12)audio.night('hit',Lantern.chart(id-12,p.day,p.lit).notes[0]);
  else audio.play('pick',330+id*28);
}
