// Metres in the sailing scene. The north channel forks at the first lock.
const tideLocks=[
  {name:'破浪堤',x:0,z:26,land:'晚霞湾',color:'#ffab62',reward:105},
  {name:'梯田水车',x:-169,z:268,land:'风谷梯田',color:'#75ecc4',reward:150},
  {name:'雾中沉殿',x:169,z:268,land:'萤川暗礁',color:'#67d4ff',reward:150},
  {name:'鲸歌灯塔',x:0,z:505,land:'北辰海峡',color:'#efb9ff',reward:225}
];
const tradingPorts=[
  {name:'红帆港',x:-39,z:-27,r:19,top:3.9,dock:[-15,-28],style:1},
  {name:'千穗岛',x:-196,z:204,r:26,top:5.2,dock:[-165,201],style:3},
  {name:'月下町',x:201,z:217,r:24,top:5,dock:[172,215],style:4},
  {name:'星湾驿站',x:-39,z:430,r:18,top:4.7,dock:[-16,431],style:2}
];
const grounds=[
  {name:'橘海浅滩',x:27,z:-21,ids:[0,1,2,3],night:false},
  {name:'风铃礁',x:-100,z:149,ids:[4,5,6,7],night:false},
  {name:'萤川洄游带',x:109,z:133,ids:[12,15,16,17],night:true},
  {name:'落玉瀑潭',x:-231,z:344,ids:[8,9,10,11],night:false},
  {name:'沉殿深潭',x:212,z:349,ids:[13,14,18,21],night:true},
  {name:'鲸鸣海沟',x:44,z:563,ids:[19,20,22,23],night:true}
];
const caches=[
  {x:-103,z:-69,name:'沉船的桅杆',story:'生锈的船铃里夹着一张旧收据。千穗岛的磨坊，至今仍在收橘子酒。'},
  {x:63,z:103,name:'渔夫的鱼笼',story:'鱼笼里的小鱼都放了。东边海水泛蓝的时候，顺着它们游的方向就能见到灯鱼。'},
  {x:-252,z:89,name:'红叶孤舟',story:'把一片红叶搁在水上，它竟向上游漂去。逆流里也有顺风的缝隙。'},
  {x:283,z:168,name:'铃铛滩',story:'岸上挂着两串风铃，音色像极了小鲸和它的母亲。'},
  {x:-285,z:371,name:'风谷的密信',story:'旧纸上只有一行字：最北边的塔，灯要从下往上点。'},
  {x:38,z:314,name:'瓶中的谱子',story:'乐谱上有一道蓝色水印。弹完最后一段，听见远处一声低鸣。'},
  {x:282,z:391,name:'织梦船坞',story:'碎裂的镜片照出了沉殿的圆顶。水路的尽头，还有一条看不见的路。'},
  {x:-121,z:589,name:'北辰鲸骨',story:'一截鲸骨上有一小串齿痕。这是幼鲸学会洄游后，第一次回到这里。'}
];
const animalHome={x:0,z:604,name:'鲸歌湾'};
const shoreFeatures=[
  ...tradingPorts,
  {x:36,z:-3,r:13,top:4.35,style:0},
  {x:-63,z:-119,r:22,top:3,style:5},
  {x:104,z:-85,r:25,top:4.6,style:4},
  {x:-57,z:135,r:16,top:10,style:6},
  {x:87,z:169,r:19,top:9.5,style:7},
  {x:-104,z:220,r:21,top:14,style:6},
  {x:245,z:96,r:20,top:8.5,style:5},
  {x:-258,z:145,r:22,top:12,style:5},
  {x:25,z:204,r:28,top:6.5,style:7},
  {x:-227,z:305,r:24,top:5.6,style:5},
  {x:-134,z:353,r:19,top:4.3,style:1},
  {x:85,z:384,r:22,top:6,style:4},
  {x:211,z:325,r:17,top:5,style:7},
  {x:245,z:399,r:25,top:11.7,style:5},
  {x:-177,z:579,r:20,top:12.3,style:6},
  {x:125,z:575,r:21,top:8,style:2},
  {x:-66,z:630,r:26,top:13,style:5}
];
const spires=[];
for(const [x,z,r,top] of [
  [-82,-16,10,21],[-73,-11,5,9],[71,-34,7,16],[78,-29,6,10],[-141,-62,18,22],[144,-31,13,31],
  [-29,82,9,17],[31,76,6,13],[35,79,5,8],[-103,91,8,17],[-116,84,10,26],[135,82,9,21],
  [-212,132,6,12],[-207,139,4,19],[148,190,6,7],[261,183,6,22],[272,191,8,29],
  [0,139,7,9],[3,145,4,14],[-43,202,11,23],[-45,215,8,24],[-294,225,11,23],
  [282,226,16,24],[85,230,12,29],[26,346,8,17],[22,355,5,8],[139,321,9,28],
  [-39,317,11,27],[-73,386,13,22],[-88,382,7,17],[-270,329,12,32],[-225,419,14,31],
  [174,411,5,11],[166,413,8,13],[44,451,9,27],[-64,473,12,19],[63,546,8,13],[-52,563,7,11],
  [-145,622,12,26],[113,638,16,27],[204,525,20,32],[-230,570,21,34]
])spires.push({x,z,r,top});
// The locks span continuous rock bars. A closed gate blocks the hull even
// from the reverse side. The two middle gates can be approached in either order.
const tideBars=[];
for(const [z,openings] of [[26,[0]],[268,[-169,169]],[505,[0]]]){
  let start=-362;
  for(const end of [...openings.map(x=>x-12),362]){
    const count=Math.ceil((end-start)/28),width=(end-start)/count;
    for(let j=0;j<count;j++){
      const x=start+(j+.5)*width;
      const near=abs(x)<45||openings.some(k=>abs(x-k)<43);
      const height=near?5.5:9+22*(.5+.5*sin(x/34+z*31))**2;
      tideBars.push({x,z:z+(!near?sin(x*.24)*3:0),r:width*.57,top:height,bar:true});
    }
    start=end+24;
  }
}
const waterEdge=[...shoreFeatures,...spires,...tideBars];
const gatesAt=()=>tideLocks.map((g,i)=>({...g,z:g.z+(p.sea.z>g.z?15:-15),type:'lock',id:i}));
const runes=(n,i)=>!!(n&(1<<i));
function restoreSea(raw={},legacyDay=0){
  raw=raw&&typeof raw==='object'?raw:{};
  const coord=(v,lo,hi,d)=>Number.isFinite(v)?clamp(v,lo,hi):d;
  const mask=int(raw.open,15);
  const out={
    ...restoreFleet(raw,legacyDay),...restoreAtlas(raw),...restoreDrift(raw),...restoreInk(raw),...racingSave(raw),
    x:coord(raw.x,-342,342,0),z:coord(raw.z,-138,658,-41),yaw:coord(raw.yaw,-TAU,TAU,0),
    inkStyle:int(raw.inkStyle,1),open:mask,perfect:int(raw.perfect,15)&mask,
    hauls:arrayOf(8,i=>max(+runes(int(raw.finds,255),i),int(raw.hauls?.[i],3))),
    finds:int(raw.finds,255),buoys:int(raw.buoys,15),
    music:int(raw.music,31),returns:int(raw.returns),catchCount:int(raw.catchCount),release:int(raw.release),
    post:int(raw.post),
    courseBest:int(raw.courseBest),
    target:int(raw.target,46),choice:int(raw.choice,1),
    marks:arrayOf(4,i=>Array.isArray(raw.marks?.[i])?raw.marks[i].slice(0,25).map(a=>int(a,3)):[]),
    stats:arrayOf(30,i=>int(raw.stats?.[i],10000)),
    honors:arrayOf(30,i=>int(raw.honors?.[i],2)),rollSpeed:int(raw.rollSpeed,4),
    folios:7|int(raw.folios,31)|int(raw.music,31),halls:1|int(raw.halls,7),
    backdrop:runes(int(raw.halls,7),int(raw.backdrop,2))?int(raw.backdrop,2):0,
    chants:arrayOf(5,i=>coord(raw.chants?.[i],0,Math.min(1e10,Number.isFinite(raw.clock)?Math.max(raw.clock,0):0)+260,0)),
    stagePhotos:int(raw.stagePhotos,31),
    catchBook:arrayOf(6,i=>int(raw.catchBook?.[i],15)),
    ...restoreTrade(raw),
    songOffset:coord(raw.songOffset,-180,180,0)
  };
  if(raw.fragments==null)out.fragments=out.finds;
  if(raw.letters==null)out.letters=out.finds;
  mendInk(out);
  if(raw.decor==null)out.decor=out.finds;
  if(!runes(mask,0))out.z=min(out.z,21);
  if(!(mask&6))out.z=min(out.z,263);
  if(!(mask&8))out.z=min(out.z,500);
  return out;
}
function shipPart(i){return i===4?p.sea.lamp:upgrade([0,3,4,1][i])>0;}
function lockCount(){return tideLocks.filter((_,i)=>runes(p.sea.open,i)).length;}
