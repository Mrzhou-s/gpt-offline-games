export const motors=[
 {name:'Kestrel',code:'GT-RS',cn:'游隼',desc:'灵活的后驱跑车，入弯和出弯同样利落。',speed:254,acc:1,grip:1,drift:1,stats:[83,86,86],paint:0},
 {name:'Vela',code:'S-4',cn:'风帆',desc:'短轴距四驱，起步快，适合连续发卡弯。',speed:241,acc:1.14,grip:1.14,drift:.89,stats:[73,98,96],paint:2},
 {name:'Ronin',code:'X-8',cn:'浪人',desc:'重心低，极速高。提早起漂能让长弯更轻松。',speed:271,acc:.92,grip:.92,drift:1.16,stats:[98,77,76],paint:4}
];
// Original cars remain available. Each regional entrant is an additional selectable model.
motors.push(
 {name:'Marlin',code:'G-6',cn:'白浪',desc:'海岸双座敞篷，弯心稳定，适合贴着桥面长距离加速。',speed:260,acc:1.035,grip:1.035,drift:.97,stats:[88,91,88],paint:4},
 {name:'Kaede',code:'RS-5',cn:'红枫',desc:'短轴距爬山赛车，低速扭矩充足，在连续急弯中回正更快。',speed:247,acc:1.15,grip:1.16,drift:1.13,stats:[78,98,97],paint:4},
 {name:'Prism',code:'E-X',cn:'棱镜',desc:'低风阻夜赛原型车，极速出色。刹车入弯，出弯释放氮气。',speed:275,acc:.953,grip:.974,drift:1.07,stats:[99,82,81],paint:7}
);
motors.push(
 {name:'Linden',code:'GT-9',cn:'青柠',desc:'长车头的复古双门轿跑。出弯柔和，适合起伏路面。',speed:264,acc:1.04,grip:1.057,drift:1.036,stats:[90,93,92],paint:3},
 {name:'Bison',code:'XR',cn:'野牛',desc:'高顶越野拉力车。宽体短轴，擅长切入狭窄发卡弯。',speed:249,acc:1.16,grip:1.157,drift:1.15,stats:[81,99,98],paint:1},
 {name:'Lyra',code:'LM-1',cn:'天琴',desc:'中置座舱的长尾原型车。低风阻，适合桥面全速冲刺。',speed:281,acc:.934,grip:.951,drift:1.036,stats:[100,81,84],paint:5}
);
export const signatureCar=(track,book=0)=>(book===2?6:3)+track;
export const entryCar=(settings,track)=>settings.matchCar?signatureCar(track,settings.book):settings.car;
export const paints=[['熔岩红',0xff3525],['日光黄',0xffbc0d],['湾流蓝',0x158bff],['薄荷青',0x19efc2],['珠光白',0xf5f4f0],['鸢尾紫',0xa772ff],['暮樱粉',0xff679c],['石墨黑',0x374157]];
export const classicTracks=[
 {name:'晴岬海岸',en:'SUNBREAK COAST',time:'午后',desc:'海风、长弯和跨海大桥。跟紧前车，借尾流冲上直道。',level:1,color:'#50e8fc',length:3950,medals:[55,59,66],width:8.35},
 {name:'绯叶山道',en:'EMBER PASS',time:'黄昏',desc:'穿过枫林与朱红拱桥。提前减速，用漂移衔接连续急弯。',level:2,color:'#ff9763',length:4620,medals:[65,71,81],width:7.5},
 {name:'星港飞驰',en:'MIDNIGHT PORT',time:'夜晚',desc:'穿梭霓虹街区与海底隧道。留好氮气，冲刺最后一公里。',level:3,color:'#c99bff',length:5490,medals:[75,81,92],width:8.05}
];
// Keep the old timing table intact for short races and pre-expansion saves.
export const tracks = classicTracks.map((original, index) => ({ ...original, ...[
  {length:8400,medals:[114,125,142],desc:'越过海上风场，穿过灯塔湾。最后的沿海长直道适合全力冲刺。'},
  {length:9800,medals:[136,151,174],desc:'从枫林爬上千灯岭，穿过山门，在连续下坡弯里衔接漂移。'},
  {length:11600,medals:[156,171,195],desc:'驶出海底隧道，绕过摩天轮，穿越霓虹拱廊冲向夜港终点。'}
][index]}));
export const wildTracks=[
 {name:'风铃花丘',en:'BELLFLOWER HILLS',time:'晴昼',desc:'沿紫色花田翻越丘陵，绕过风车和小镇。',level:1,color:'#a4e480',length:5260,medals:[71,79,93],width:8.6},
 {name:'赤岩峡谷',en:'RED MESA',time:'落日',desc:'岩门之后是连续急弯，谷底长直道可全速加速。',level:3,color:'#ffa35a',length:6380,medals:[91,102,120],width:7.84},
 {name:'极光星湖',en:'AURORA LAKE',time:'星夜',desc:'穿过雪松林，沿湖岸灯标驶向极光下的观星台。',level:2,color:'#61f2c3',length:7120,medals:[94,106,126],width:8.45}
];
export const routeBooks=[tracks,classicTracks,wildTracks];
export const bookNames=['长程','经典','秘境'];
export const drivers=['KAI','MISO','ORBIT','NOVA','JIRO','REI','KIT'];
export const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${(Math.floor(t*1000)%60000/1000).toFixed(3).padStart(6,'0')}`;

