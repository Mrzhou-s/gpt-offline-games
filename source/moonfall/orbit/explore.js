// Each leg is one continuous great circle through two landmarks. There is
// no camera track: drag, zoom, pause and take over at any time.
const passages=[
 {name:'地出 · 东方海',from:9,to:4,lead:235,seconds:37,h:[30,43,21],sun:[25,-19],tone:0,tag:'晨光越过月缘'},
 {name:'极夜 · 南极',from:7,to:10,lead:148,seconds:41,h:[53,18,36],sun:[-4,80],tone:0,tag:'穿过南极高地'},
 {name:'绛霞 · 月背',from:11,to:12,lead:194,seconds:34,h:[45,27,68],sun:[-21,-105],tone:2,tag:'赤色光带下的暗谷'}
];
const fieldNotes=[
 '沿环形山的亮边寻找内圈阴影。低飞时，远处的坑壁会先遮住地平线。',
 '暗色平原延伸到远方，浅色高地勾出月海的边缘。',
 '从高空俯瞰暗色熔岩平原，沿明暗交界寻找小型撞击坑。',
 '斜照下的中央峰和环形山内壁，在阴影里最容易分辨。',
 '沿同心山脉飞向东侧。蓝紫色光带横在盆地上空，越过后回头看。',
 '背面高地中，一片深色坑底围着明亮的峰顶。',
 '向北抬升，观察环壁如何从周围密集的小坑中显现。',
 '航向越过极区，经度快速变化。沿北方的坑缘寻找青绿色微光。',
 '贴着坑缘移动，观察长阴影与反光的山顶交错。',
 '沿东方海方向飞，地球从月缘露出。高度越低，地出越晚。',
 '向南极方向回望，薄荷色与深蓝色的两层光带交叠在山脊之上。',
 '跨过 180° 经线继续向东，绛红色光带从远处起伏的暗谷上空升起。',
 '越过光带的弯折处，试着升高后俯视它在月面上的走向。'
];
for(const p of passages){
 const a=Luna.sights[p.from].u,b=Luna.sights[p.to].u;
 const forward=Luna.toward({u:a},b);
 p.length=p.lead+Luna.angle(a,b)*Luna.R;
 p.start=Luna.turn(a,forward,-p.lead/Luna.R);
 p.axis=Luna.toward({u:p.start},b);
 p.sample=q=>Luna.turn(p.start,p.axis,p.length*q/Luna.R);
}
const albumKey='moonfall:atlas:1',album=new Map();
let activeTrip=null,tripPreview=0,atlasTab='map',noticeUntil=0;
try{
 for(const [i,item] of JSON.parse(localStorage.getItem(albumKey)||'[]')){
   if(Number.isInteger(i)&&Luna.sights[i]&&/^data:image\/jpeg;base64,/.test(item?.image))album.set(i,item);
 }
}catch{}
function recordSight(i,t){
 const miniature=document.createElement('canvas');
 miniature.width=288;miniature.height=162;
 const canvas=$('space'),ctx=miniature.getContext('2d');
 const scale=Math.max(288/canvas.width,162/canvas.height);
 ctx.drawImage(canvas,(288-canvas.width*scale)/2,(162-canvas.height*scale)/2,canvas.width*scale,canvas.height*scale);
 album.set(i,{image:miniature.toDataURL('image/jpeg',.82),height:Math.round(t.height),dist:Math.round(t.dist)});
 try{localStorage.setItem(albumKey,JSON.stringify([...album]))}catch{}
 const spot=Luna.sights[i];
 put('discoveryTitle',spot.name);
 put('discoveryCount','发现  '+String(album.size).padStart(2,'0')+' / '+Luna.sights.length);
 noticeUntil=t.elapsed+3.2;toggle('discovery',!pure);
 audio.tone(523,.25);audio.tone(784,.43,.15);
}
function nearestNew(t){
 let best=null;
 Luna.sights.forEach((s,i)=>{
   if(album.has(i))return;
   const d=Luna.R*Luna.angle(t.u,s.u);
   if(!best||d<best.d)best={s,d,i};
 });
 return best;
}
function survey(t){
 const n=nearestNew(t);
 if(n&&n.d<55&&t.height<=180){recordSight(n.i,t);atlasHUD(t)}
 if(t.elapsed>=noticeUntil)toggle('discovery',false);
}
function atlasHUD(t){
 const n=nearestNew(t),visible=n&&n.d<700&&!t.goal&&!activeTrip;
 toggle('nextSight',!!visible);
 if(visible){
   const turn=Luna.bearing(t.u,Luna.toward(t,n.s.u))-Luna.bearing(t.u,t.f)-90;
   $('sightArrow').style.transform='rotate('+turn+'deg)';
   put('sightDistance',n.s.name+' · '+fmt(n.d,0)+' km');
 }
 toggle('discovery',t.elapsed<noticeUntil);
}
function atlasSummary(){
 put('albumCount',album.size+' / '+Luna.sights.length);
 for(const b of $('places').children)b.classList.toggle('visited',album.has(+b.dataset.spot));
}
function selectPassage(i){
 tripPreview=i;
 for(const b of $('paths').children)pressed(b,+b.dataset.path===i);
 const p=passages[i];
 put('pathHeading',p.tag);
 put('pathData',fmt(p.length,0)+' km  ·  '+p.seconds+' 秒');
 put('pathNames',Luna.sights[p.from].name+'  →  '+Luna.sights[p.to].name);
 navMap(true);
}
function atlasPage(name){
 atlasTab=name;
 for(const b of document.querySelectorAll('[data-page]'))pressed(b,b.dataset.page===name);
 toggle('atlasBox',name!=='album');toggle('navigationPanel',name==='map');
 toggle('pathPanel',name==='paths');toggle('albumPanel',name==='album');
 $('moonMap').scrollTop=0;atlasSummary();
 if(name==='paths')selectPassage(tripPreview);
 if(name==='map')pickPoint(selectedPlace||Luna.sights[9]);
 toggle('campGroup',false);
 if(name==='album'){
   campList();
   const el=$('albumPanel');el.replaceChildren();
   for(const i of [...album.keys()].reverse().concat(Luna.sights.map((_,i)=>i).filter(i=>!album.has(i)))){
     const entry=album.get(i),s=Luna.sights[i],b=document.createElement('button');
     const title=document.createElement('strong'),line=document.createElement('small');
     if(entry){const image=new Image();image.src=entry.image;image.alt=s.name;b.appendChild(image)}
     else{b.innerHTML=icon('map');b.className='unseen'}
     title.textContent=s.name;line.textContent=entry?'首次飞越 · '+entry.height+' km':'待发现';line.textContent+=' · '+Sectors.at(s).radius+' m';
     b.append(title,line);b.title='在地图定位'+s.name;
     b.onclick=()=>{selectedPlace=s;atlasPage('map')};el.appendChild(b);
   }
 }
}
function cancelPassage(){
 if(!activeTrip)return;
 tour.targetV=tour.speed;tour.targetH=tour.height;
 activeTrip=null;tourStatus=0;dirty=true;
}
function depart(){
 if(rover)releaseSurface();
 tour.landDest=null;tour.autoV=0;
 const p=passages[tripPreview],t=tour;
 $('moonMap').close();
 const g=Luna.geo(p.start);
 Luna.place(t,g.lat,g.lon,Luna.bearing(p.start,p.axis));
 t.height=t.targetH=p.h[0];t.sun=Luna.normal(...p.sun);t.light=p.tone;
 t.speed=t.targetV=0;activeTrip={p,time:0};noticeUntil=0;
 $('sunSwitch').querySelector('span').textContent=['晨光','日照','暮光'][t.light];
 if(!tideEnabled)toggleTide();
 tourView(0);playTour(true);refreshTour();
}
function passageStep(t,dt){
 const a=activeTrip,p=a.p;
 a.time=Math.min(a.time+dt,p.seconds);
 const u=a.time/p.seconds;
 // Cubic ease keeps cruise continuous, and travels exactly the prescribed length.
 const q=u*u*(3-2*u),angle=q*p.length/Luna.R;
 const s=Luna.R*Luna.angle(t.u,p.sample(q));
 t.u=p.sample(q);t.f=Luna.turn(p.axis,p.start,-angle);
 t.dist+=s;t.elapsed+=dt;t.speed=t.targetV=6*u*(1-u)*p.length/p.seconds;
 const j=q<.5?0:1;
 t.height=t.targetH=O.mix(p.h[j],p.h[j+1],O.smooth(0,1,q*2-j));
 if(dot(t.route.at(-1),t.u)<Math.cos(.012))t.route.push(t.u);
 if(u>=1){
   activeTrip=null;t.arrived=Luna.sights[p.to].name;t.arrivalTime=t.elapsed;tourStatus=0;
 }
}
function bindAtlas(){
 $('pathFinder').onclick=()=>tourDialog('moonMap','paths');
 $('nextSight').onclick=()=>{const n=nearestNew(tour);tourDialog('moonMap');if(n)pickPoint(n.s)};
 for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>atlasPage(b.dataset.page);
 passages.forEach((p,i)=>{
   const b=document.createElement('button');b.textContent=p.name;b.dataset.path=i;
   b.onclick=()=>selectPassage(i);$('paths').appendChild(b);
 });
 $('depart').onclick=depart;
 $('takeHelm').onclick=()=>{cancelPassage();$('moonMap').close()};
}
