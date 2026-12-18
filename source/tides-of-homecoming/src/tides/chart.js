// One coastline defines steering contacts, shortest safe courses and the chart.
const seaDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bearingOf=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const wrapSea=a=>mod(a+PI,TAU)-PI;
const reefLimit={left:-342,right:342,bottom:-138,top:658};
const crossWinds=[
  [-38,93,-.87],[-76,125,-.59],[-128,180,-.75],[46,96,.76],[93,120,.84],[157,159,.49],
  [-143,302,.96],[-78,352,1.27],[159,304,-.35],[106,350,-.84],[31,411,-.45],
  [-8,455,.24],[0,546,0],[79,297,1.57],[-69,294,-1.57],
  [7,155,1.64],[-215,60,-1.67],[249,60,1.47]
].map(([x,z,yaw])=>({x,z,yaw}));
const maelstroms=[
  [-64,105,14],[74,122,16],[-152,162,14],[147,236,11],[8,186,12],[60,236,18],
  [-121,332,19],[151,354,23],[-10,398,19],[33,481,12],[-23,536,11],[26,570,13]
].map(([x,z,r])=>({x,z,r}));
const hiddenWhirls=[[-12,-5,8],[-105,221,14],[164,157,14],[73,421,17],[19,592,12]].map(([x,z,r])=>({x,z,r}));
const singingCurrents=maelstroms.concat(hiddenWhirls);
const activeWhirls=()=>chanting(4)?singingCurrents:maelstroms;
function seaSites(){
  return [
    ...gatesAt(),
    ...tradingPorts.map((p,id)=>({x:p.dock[0],z:p.dock[1],type:'port',id,name:p.name})),
    ...grounds.map((g,id)=>({...g,id,type:'shoal'})),
    ...caches.map((c,id)=>({...c,id,type:'treasure'})),
    {...animalHome,id:0,type:'bay'},...encounters(),...soundBanks
  ];
}
function seaRegion(pos) {
  if(pos.z>505)return '鲸歌湾';
  if(pos.z<26)return '晚霞湾';
  if(pos.z>382)return '北辰海峡';
  if(pos.x<-74)return '风谷梯田';
  if(pos.x>74)return '萤川夜泊';
  return pos.z<268?'双流群岛':'星屿内海';
}
function needSeal(){
  if(!runes(p.sea.open,0))return 0;
  if(!runes(p.sea.open,1)&&!runes(p.sea.open,2))return 1+p.sea.choice;
  if(!runes(p.sea.open,1))return 1;
  if(!runes(p.sea.open,2))return 2;
  if(!runes(p.sea.open,3))return 3;
  return 22;
}
function portHere(){
  return tradingPorts.findIndex(q=>Math.hypot(q.dock[0]-p.sea.x,q.dock[1]-p.sea.z)<15);
}
function knownCache(i){
  return surveyed(caches[i])||runes(p.sea.finds|p.sea.surveys,i)||shipPart(4)||seaDist(p.sea,caches[i])<59||
    (p.sea.release>0&&i===5)||runes(p.sea.buoys,[0,0,1,2,1,3,2,3][i]);
}
function routeBlock(target) {
  const {open,x,z}=p.sea;
  if(!(open&1)&&target.z>26)return 0;
  if(!(open&6)&&target.z>268)return x+target.x<0?1:2;
  if(!(open&8)&&target.z>505&&z<505)return 3;
  return -1;
}
function routeGuide(){
  const pitch=4,width=171,rows=199,total=rows*width;
  const at=i=>({x:(i%width)*pitch-340,z:floor(i/width)*pitch-136});
  const index=({x,z})=>clamp(round((z+136)/pitch),0,rows-1)*width+clamp(round((x+340)/pitch),0,width-1);
  let lastMask=-1,lastGoal=-1,obstacles;
  const solid=new Uint8Array(total),links=new Int32Array(total),queue=new Int32Array(total);
  function makeReefs(){
    lastMask=p.sea.open;lastGoal=-1;
    obstacles=waterEdge.concat(tideLocks.filter((g,i)=>!runes(lastMask,i)).map(g=>({...g,r:10})));
    solid.fill(0);
    for(const land of obstacles){
      const r=land.r+3.1;
      const a=index({x:land.x-r,z:land.z-r}),b=index({x:land.x+r,z:land.z+r});
      for(let v=floor(a/width);v<=floor(b/width);v++){
        for(let i=v*width+a%width;i<=v*width+b%width;i++){
          if(seaDist(at(i),land)<r)solid[i]=1;
        }
      }
    }
  }
  function nearest(pos,mustLink) {
    const k=index(pos);
    if(!solid[k]&&(!mustLink||links[k]>=0))return k;
    let best=Infinity,result=-1;
    for(let i=max(0,k-width*5);i<=min(total-1,k+width*5);i++){
      if(solid[i]||mustLink&&links[i]<0)continue;
      const d=seaDist(at(i),pos);
      if(d<best){best=d;result=i;}
    }
    return best<=23?result:-1;
  }
  // A reverse wavefront is cached until the destination or a gate changes.
  function trace(end){
    links.fill(-1);links[end]=end;lastGoal=end;queue[0]=end;
    let n=1;
    for(let cur=0;cur<n;cur++){
      const i=queue[cur],x=i%width;
      for(const delta of [-1,1,-width,width,-width+1,-width-1,width-1,width+1]){
        const j=i+delta;
        if(j<0||j>=total||abs(j%width-x)>1||solid[j]||links[j]!==-1)continue;
        if(abs(delta)>1&&abs(delta)!==width&&(solid[i+(j%width-x)]||solid[j-(j%width-x)]))continue;
        queue[n++]=j;links[j]=i;
      }
    }
  }
  function lineClear(a,b) {
    const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz||1;
    for(const q of obstacles){
      const x=q.x-a.x,z=q.z-a.z;
      const t=clamp((x*dx+z*dz)/n);
      if((x-dx*t)**2+(z-dz*t)**2<(q.r+2.76)**2&&(x*dx+z*dz)>0)return false;
    }
    return true;
  }
  return (from,to)=>{
    if(lastMask!==p.sea.open)makeReefs();
    if(lineClear(from,to))return [from,to];
    const end=nearest(to,false);
    if(end<0)return [from,to];
    if(lastGoal!==end)trace(end);
    let i=nearest(from,true);
    if(i<0)return [from,to];
    const rough=[];
    while(i!==end&&rough.length<width*4) {
      rough.push(at(i));i=links[i];
    }
    rough.push(to);
    const path=[from];
    for(let j=0;j<rough.length;){
      let k=rough.length-1;
      while(k>j&&!lineClear(path[path.length-1],rough[k]))k--;
      if(seaDist(path[path.length-1],rough[k])>1||k===rough.length-1)path.push(rough[k]);
      j=k+1;
    }
    return path;
  };
}
function mapColor(q) {
  const s=p.sea;
  if(q.type==='lock')return runes(s.perfect,q.id)?'#70ffe5':runes(s.open,q.id)?'#69c0df':'#ffbd5b';
  if(q.kind!=null)return ['#ff9480','#63ebff','#ffd893','#f4fff2'][q.kind];
  if(q.type==='song')return runes(s.calls,q.id)?'#85fff9':'#bdb1ff';
  if(q.type==='port')return '#ffdfb4';
  if(q.type==='shoal')return '#71ffdd';
  if(q.type==='treasure')return runes(s.finds,q.id)?'#62809e':'#ffc570';
  return '#ffb1cf';
}
function chartSymbol(c,q,x,y,k,active){
  c.save();c.translate(x,y);
  if(active){
    glow(c,0,0,k*3,'#ffbd49',.88);
    oval(c,0,0,k*1.37,k*1.37,null,'#fff9c8',1.35);
  }
  const col=mapColor(q);
  oval(c,0,0,k,k,'#10243e',col,1.15);
  c.scale(k/10,k/10);
  const symbols={
    birds:'M-7 -3 Q-3 -4 0 0 Q4 -4 7 -3 Q3 -1 0 4 Q-3 -1 -7 -3 Z',
    junk:'M-7 -5 L0 0 L7 -5 L7 5 L-7 5 Z M-5 -5 L5 -5 L0 -1 Z',
    bottle:'M-2 -7 H2 V-3 L4 0 V6 H-4 V0 L-2 -3 Z',
    wood:'M-6 -4 H6 V-1 H-6 Z M-6 1 H6 V4 H-6 Z',
    port:'M-6 1 L6 1 L3.7 5 L-4 5 Z M-1 -6 L-1 0 L-6 0 Z M1 -4 L5 0 L1 0 Z',
    lock:'M-6 -4 L6 -4 L6 -2 L4 -2 L4 5 L2 5 L2 -2 L-2 -2 L-2 5 L-4 5 L-4 -2 L-6 -2 Z M-3 -7 H3 V-5 H-3 Z',
    shoal:'M-7 0 Q-4 -5 3 -1 L6 -4 L6 4 L3 1 Q-4 5 -7 0 Z',
    treasure:'M0 -6 L5 0 L0 6 L-5 0 Z',
    song:'M-6 -1 H-4 V2 H-6Z M-3 -4 H-1 V5 H-3Z M0 -7 H2 V6 H0Z M3 -2 H5 V3 H3Z',
    bay:'M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z'
  };
  stroke(c,symbols[q.type],null,0,col);
  c.restore();
}
function drawNautical(c,w,h,nav,mode='full'){
  const compass=mode==='mini',chart=mode==='full',sea=p.sea;
  const k=chart?min((w-44)/690,(h-34)/807):min(w,h)/(compass?230:154);
  const cx=chart?0:sea.x,cz=chart?260:sea.z;
  const heading=compass?0:chart?0:sea.yaw;
  const sx=sin(heading),sz=cos(heading);
  const pos=q=>[w*.5+k*((q.x-cx)*sz-(q.z-cz)*sx),h*(mode==='deck'?.62:.5)-k*((q.x-cx)*sx+(q.z-cz)*sz)];
  const stamps=[];
  c.save();c.lineJoin='round';c.lineCap='round';
  c.fillStyle=linear(c,0,0,w,h,'#153756','#0b4251','#0a2940');
  c.fillRect(0,0,w,h);
  if(chart){
    glow(c,w*.17,h*.58,h*.58,'#72cbac',.22);
    glow(c,w*.87,h*.54,h*.54,'#7875da',.3);
    glow(c,w/2,h*.1,h*.38,'#fb9169',.12);
  }
  c.lineWidth=1;c.strokeStyle='#97d0d422';c.beginPath();
  const spacing=compass?40:chart?64:16;
  for(let i=-960;i<=960;i+=spacing){
    c.moveTo(...pos({x:i,z:-1024}));c.lineTo(...pos({x:i,z:1024}));
    c.moveTo(...pos({x:-1024,z:i}));c.lineTo(...pos({x:1024,z:i}));
  }
  c.stroke();
  for(const q of waterEdge){
    const [x,y]=pos(q),r=q.r*k;
    if(x<-r-7||x>w+r+7||y<-r-7||y>h+r+7)continue;
    const points=14;
    c.beginPath();
    for(let i=0;i<points;i++){
      const t=TAU*i/points,dist=r*(1+.095*sin(31*q.x+6*t)+.06*sin(9*t+q.z));
      c.lineTo(x+dist*cos(t),y+dist*sin(t));
    }
    c.closePath();
    c.lineWidth=chart?5:4;c.strokeStyle='#46ebd622';c.stroke();
    c.lineWidth=1.4;c.strokeStyle=q.bar?'#6f95a6':'#dbbc74';c.stroke();
    c.fillStyle=q.bar?'#425c6b':'#518574';c.fill();
    oval(c,x+.03*r,y-.12*r,.62*r,.63*r,q.bar?'#658391':'#89ae7c');
  }
  for(const m of activeWhirls()){
    const [x,y]=pos(m);
    if(x<-44||y<-44||x>w+44||y>h+44)continue;
    c.beginPath();
    for(let i=0;i<42;i++){
      const t=i*.36-nav.time*.61;
      c.lineTo(x+i/42*m.r*k*cos(t),y+i/42*m.r*k*sin(t));
    }
    c.lineWidth=compass?1:1.65;c.strokeStyle=chanting(4)?'#96ffea':'#ff8c88a6';c.stroke();
  }
  for(const breeze of crossWinds){
    const [x,y]=pos(breeze);
    if(x<0||y<0||x>w||y>h)continue;
    c.save();c.translate(x,y);c.rotate(breeze.yaw-heading);
    c.scale(compass?.6:1,compass?.6:1);
    stroke(c,'M-3 3 L0 0 L3 3 M-3 -1 L0 -4 L3 -1','#70e5fa',1.55);
    c.restore();
  }
  if(mode!=='deck'){
    chartCurrents(c,pos,k,compass);
    chartFog(c,pos,k);
  }
  if(nav.path.length>1){
    c.setLineDash([5,5]);c.beginPath();c.lineDashOffset=-nav.time*6;
    for(const q of nav.path)c.lineTo(...pos(q));
    c.lineWidth=1.9;c.strokeStyle='#ffe09b';c.stroke();c.setLineDash([]);
  }
  const locations=seaSites();
  locations.forEach((q,i)=>{
    if(q.type==='song'&&i!==sea.target&&i!==nav.target&&(!surveyed(q)||!upgrade(3)||compass))return;
    if(q.kind!=null&&(driftSpent(q)||!surveyed(q)&&i!==sea.target))return;
    if(q.type==='treasure'&&!knownCache(q.id)&&i!==sea.target)return;
    if(q.type==='shoal'&&!surveyed(q)&&i!==sea.target)return;
    const [x,y]=pos(q.type==='lock'?tideLocks[q.id]:q);
    if(x<-14||x>w+14||y<-14||y>h+14)return;
    const chosen=i===(nav.target??sea.target);
    if(compass&&!surveyed(q)&&!chosen)return;
    if(compass&&seaDist(sea,q)<10)return;
    const r=compass?6.4:chart?(q.type==='lock'||chosen?11:8.7):14;
    if(i===runStop()){
      c.beginPath();c.arc(x,y,r+3,0,TAU);c.lineWidth=2.1;
      c.strokeStyle='#80ffe7';c.stroke();
    }
    chartSymbol(c,q,x,y,r,chosen);
    stamps.push({x,y,i});
  });
  if(chart){
    const occupied=stamps.map(({x,y})=>[x-11,y-11,x+11,y+11]);
    const [u,v]=pos(sea);occupied.push([u-10,v-12,u+10,v+12]);
    c.lineWidth=3.5;c.font='600 12px Harbor';c.textAlign='center';c.textBaseline='middle';
    for(const {x,y,i} of stamps){
      const q=locations[i];if(!['lock','port','bay'].includes(q.type))continue;
      const r=c.measureText(q.name).width/2+4,dy=q.type==='port'?22:-22;
      let tx=x,ty=y;
      for(const [dx,oy] of [[0,dy],[0,-dy],[r+15,0],[-r-15,0],[r+11,-17],[-r-11,17],[r+12,17],[-r-12,-17],[0,dy*1.7]]){
        tx=clamp(x+dx,r+5,w-r-5);ty=clamp(y+oy,13,h-13);
        if(!occupied.some(([a,b,e,f])=>tx+r>a&&tx-r<e&&ty+8>b&&ty-8<f))break;
      }
      occupied.push([tx-r,ty-8,tx+r,ty+8]);
      c.strokeStyle='#082039';c.fillStyle=i===(nav.target??sea.target)?'#ffdb82':'#fff7d7';
      c.strokeText(q.name,tx,ty);c.fillText(q.name,tx,ty);
    }
  }
  const [bx,by]=pos(sea);
  c.translate(bx,by);c.rotate(sea.yaw-heading);
  const r=compass?7.5:chart?8.7:20;
  c.scale(r/10,r/10);
  stroke(c,'M0 -13 L8 10 L0 6 L-8 10 Z','#072637',2,'#fff3b1');
  c.restore();
  return stamps;
}
