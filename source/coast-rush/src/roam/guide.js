import {drivingPads} from '../touch.js';
import {icon} from '../icons.js';
import {motors,paints} from '../data.js';
import {sin,cos,TAU} from '../core.js';
import {nodes,roads,spots,districts,km,itinerary,nearestRoad,WORLD,distance} from './atlas.js';
import {lakes,basin,groundHeight,groundStep,terrainCell,roadSection,junction} from './trip.js';
import {endNode} from './crossing.js';

const previews=__POSTCARDS__;
const $=id=>document.getElementById(id);
const label=i=>String(i+1).padStart(2,'0');
const lengthLabel=m=>m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';
const tool=(cmd,key,title,txt='',cls='')=>`<button data-do="tour:${cmd}" title="${title}" aria-label="${title}" class="${cls}">${icon(key)}${txt}</button>`;
const trace=(ctx,points,every=1)=>{
 ctx.beginPath();for(let j=0;j<points.length;j+=every)ctx.lineTo(points[j].x,points[j].z);
 const p=points.at(-1);if(p)ctx.lineTo(p.x,p.z)
};
// The coastline is cut by the same basin and terrain triangles as the
// scene. Only evaluate the expensive heights in the narrow intertidal band.
function coast(){
 const m=document.createElement('canvas'),n=1024,s=2*WORLD/n;
 m.width=m.height=n;
 const ctx=m.getContext('2d'),img=ctx.createImageData(n,n);
 for(const [x,z,rx,rz] of lakes){
  const a=Math.max(0,Math.floor((x-rx-61+WORLD)/s)),b=Math.min(n,Math.ceil((x+rx+61+WORLD)/s));
  const c=Math.max(0,Math.floor((z-rz-61+WORLD)/s)),d=Math.min(n,Math.ceil((z+rz+61+WORLD)/s));
  for(let j=c;j<d;j++)for(let i=a;i<b;i++){
   const X=(i+.5)*s-WORLD,Z=(j+.5)*s-WORLD,h=basin(X,Z);
   if(h<.26||h<.98&&groundHeight(X,Z)>0)continue;
   const k=4*(i+j*n);img.data[k]=13;img.data[k+1]=49;img.data[k+2]=63;img.data[k+3]=255
  }
 }
 ctx.putImageData(img,0,0);return m
}
function chart(water){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1650;
 const ctx=canvas.getContext('2d'),k=canvas.width/(2*WORLD);
 ctx.translate(825,825);ctx.scale(k,k);
 ctx.fillStyle='#152a32';ctx.fillRect(-WORLD,-WORLD,WORLD*2,WORLD*2);
 for(const a of districts){
  const g=ctx.createRadialGradient(a.x,a.z,0,a.x,a.z,2780);
  g.addColorStop(0,a.color+'69');g.addColorStop(1,a.color+'00');
  ctx.fillStyle=g;ctx.fillRect(a.x-2900,a.z-2900,5800,5800)
 }
 ctx.lineWidth=8;ctx.strokeStyle='#d8f3de18';
 for(let row=-WORLD;row<WORLD;row+=92){
  ctx.beginPath();
  for(let x=-WORLD;x<=WORLD;x+=22){
   const y=row+113*sin(x*.003+row*.0012)+76*cos(row*.005-x*.0025)+22*sin(row*.015+x*.012);
   ctx.lineTo(x,y)
  }
  ctx.stroke()
 }
 ctx.drawImage(water,-WORLD,-WORLD,WORLD*2,WORLD*2);
 ctx.lineJoin='round';ctx.lineCap='round';
 for(const back of [true,false])for(const e of roads){
  trace(ctx,e.points);
  ctx.lineWidth=(back?44:24)*(e.w>6?1:.66);ctx.strokeStyle=back?'#10202c':e.w>6?'#d3decf':'#b0bab3';
  ctx.stroke()
 }
 return canvas
}
function inRange({bounds:[x,z,u,v]},p,r){
 return Math.max(x-p.x,p.x-u,z-p.z,p.z-v)<=r
}
// Draw the close-up at road scale. Project the mesh cross sections and
// curved junctions directly, so no symbolic map stroke widens a lane.
function neighbourhood(ctx,p,r,water,area,scale,footprints){
 ctx.fillStyle='#0c1924';ctx.fillRect(p.x-r,p.z-r,2*r,2*r);
 ctx.save();ctx.beginPath();ctx.rect(-WORLD,-WORLD,2*WORLD,2*WORLD);ctx.clip();
 ctx.fillStyle='#1d363b';ctx.fillRect(p.x-r,p.z-r,2*r,2*r);
 const tint=ctx.createLinearGradient(p.x-r,p.z-r,p.x+r,p.z+r);
 tint.addColorStop(0,districts[area].color+'36');tint.addColorStop(1,'#20747255');
 ctx.fillStyle=tint;ctx.fillRect(p.x-r,p.z-r,2*r,2*r);
 if(r>300)ctx.drawImage(water,-WORLD,-WORLD,2*WORLD,2*WORLD);
 else{
  // Clip the same triangles as the renderer at sea level. This also
  // resolves small inlets that occupy less than a pixel in the overview.
  const step=groundStep,coastline=new Path2D(),contours=new Path2D();
  ctx.beginPath();
  for(let x=Math.floor((p.x-r)/step)*step;x<p.x+r;x+=step){
   for(let z=Math.floor((p.z-r)/step)*step;z<p.z+r;z+=step){
    for(const tri of terrainCell(x,z)){
     const y0=tri[0].v[1],y1=tri[1].v[1],y2=tri[2].v[1];
     const low=Math.min(y0,y1,y2),high=Math.max(y0,y1,y2);
     for(let h=Math.max(0,Math.ceil(low/3)*3);h<high;h+=3){
      const path=h?contours:coastline;
      let first=true;
      for(let i=0;i<3;i++){
       const a=tri[i].v,b=tri[(i+1)%3].v;
       if((a[1]<=h)===(b[1]<=h))continue;
       const f=(h-a[1])/(b[1]-a[1]),u=a[0]+f*(b[0]-a[0]),v=a[2]+f*(b[2]-a[2]);
       if(first)path.moveTo(u,v);else path.lineTo(u,v);
       first=false
      }
     }
     if(low>=0)continue;
     let start=true;
     function point(x,z){if(start)ctx.moveTo(x,z);else ctx.lineTo(x,z);start=false}
     for(let i=0;i<3;i++){
      const a=tri[i].v,b=tri[(i+1)%3].v;
      if(a[1]<0)point(a[0],a[2]);
      if((a[1]<0)===(b[1]<0))continue;
      const t=a[1]/(a[1]-b[1]);
      point(a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2]))
     }
     if(!start)ctx.closePath()
    }
   }
  }
  ctx.fillStyle='#0b3146';ctx.fill();
  ctx.lineWidth=.47;ctx.strokeStyle='#d2e7da2e';ctx.stroke(contours);
  ctx.lineWidth=.96;ctx.strokeStyle='#61d9d595';ctx.stroke(coastline)
 }
 ctx.beginPath();
 for(let x=Math.ceil((p.x-r)/scale)*scale;x<=p.x+r;x+=scale){ctx.moveTo(x,p.z-r);ctx.lineTo(x,p.z+r)}
 for(let z=Math.ceil((p.z-r)/scale)*scale;z<=p.z+r;z+=scale){ctx.moveTo(p.x-r,z);ctx.lineTo(p.x+r,z)}
 ctx.lineWidth=r*.002;ctx.strokeStyle='#b5f6e01e';ctx.stroke();
 // Use the same footprint, rotation and width as the driving collision
 // grid. Small posts and narrow barriers need only a dot or a thin line.
 if(r<=300)for(const {x,z,c,s,width:w,length:l} of footprints(p,r)){
  if(l>0){
   ctx.save();ctx.translate(x,z);ctx.rotate(Math.atan2(s,c));
   ctx.fillStyle=w<.3?'#d5e9f2aa':w<1?'#f1cd7c':'#8ea5af';
   ctx.fillRect(-w,-l,w*2,l*2);
   if(w>=1){ctx.strokeStyle='#162d3c';ctx.lineWidth=.8;ctx.strokeRect(-w,-l,w*2,l*2)}
   ctx.restore()
  }else{
   ctx.beginPath();ctx.arc(x,z,Math.max(1,w),0,TAU);
   ctx.fillStyle=w>3?'#879ca4':'#7ec9a2bd';ctx.fill()
  }
 }
 const local=roads.filter(e=>inRange(e,p,r));
 function polygon(a,b,c,d){
  ctx.moveTo(a[0],a[2]);ctx.lineTo(b[0],b[2]);ctx.lineTo(c[0],c[2]);
  if(d)ctx.lineTo(d[0],d[2]);ctx.closePath()
 }
 ctx.beginPath();
 for(const e of local)for(let i=1;i<e.points.length;i++){
  const a=e.points[i-1],b=e.points[i];
  if(Math.max(Math.abs(a.x-p.x),Math.abs(a.z-p.z))>r+16||endNode(e,i))continue;
  const u=roadSection(a,e),v=roadSection(b,e);
  polygon(u.left.lip,u.right.lip,v.right.lip,v.left.lip)
 }
 for(const node of nodes)if(Math.max(Math.abs(node.x-p.x),Math.abs(node.z-p.z))<r+55){
  for(const {a,b,c,d,tag} of junction(node).surfaces)if(tag===31)polygon(a,b,c,d)
 }
 ctx.fillStyle='#b0c5c8';ctx.fill();
 ctx.setLineDash([4,3]);ctx.lineWidth=.67;ctx.strokeStyle='#415565';
 for(const e of local){trace(ctx,e.points);ctx.stroke()}
 ctx.restore()
}
function indicator(ctx,x,y,r,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.72,r*.87);ctx.lineTo(0,r*.54);ctx.lineTo(-r*.72,r*.87);
 ctx.closePath();ctx.fillStyle='#52ffdd';ctx.lineWidth=3;ctx.strokeStyle='#06262b';ctx.stroke();ctx.fill();ctx.restore()
}
export function guide(t,prefs,preview,footprints){
 const water=coast();
 let map=null,last=-1;
 function render(){
  const pic=t.mode==='photo',menu=t.mode==='map';
  if(menu){atlas();return}
  const a=districts[t.area];
  const back=tool('back','back','返回');
  if(pic){
   const ph=t.photo;
   $('ui').innerHTML=`<div class="wander cameraMode ${ph.clean?'clean':''}"><div id="tour-drag"></div>
    <div class="w-top">${back}<div class="w-heading"><small>COAST RUSH　 /　 PHOTO</small><strong>${t.at?.name??a.name}</strong></div></div>
    <div class="w-top w-right">${tool('clean','eye','隐藏界面')}${tool('capture','photo','保存照片','保存照片','w-primary')}</div>
    <div class="w-controls">${tool('carVis',ph.hide?'car':'hide',ph.hide?'显示车辆':'隐藏车辆',ph.hide?'显示车辆':'隐藏车辆')}
     ${tool('lens','aperture','景深',ph.focus?'浅景深':'全景深',ph.focus?'active':'')}
     ${tool('lower','down','降低机位')}${tool('higher','up','升高机位')}
     ${tool('wide','minus','缩小')}${tool('zoom','plus','放大')}${tool('reset','reset','重置构图')}</div>
    <i class="w-edges"></i></div>`;
   return
  }
  $('ui').innerHTML=`<div class="wander driveMode">
   <div id="tour-drag"></div>
   <div class="w-top">${tool('leave','home','返回主菜单')}<div class="w-heading"><small id="w-en"></small><strong id="w-title"></strong></div></div>
   <div class="w-top w-right">${tool('map','map','九境地图','地图')}${tool('camera','photo','自由拍照','拍照')}${tool('view','switch','切换视角')}${tool('rescue','locate','回到公路')}</div>
   <button id="w-mini" data-do="tour:map" aria-label="展开地图" title="九境地图"><canvas width="360" height="360" id="w-compass"></canvas></button>
   <div id="w-goal"></div><div id="w-spot"></div>
   <div id="w-speed"><b></b> <em>KM/H</em><small></small></div>
   ${drivingPads(prefs,true)}</div>`;
  last=-1;update(0)
 }
 function atlas(){
  const s=spots[t.select],a=districts[s.area],near=nearestRoad(t.p),via=itinerary(t.p,s,near);
  const count=t.visited.size,car=motors[t.car],paint=paints[prefs.paint[t.car]];
  // Use the centreline landing point even if a short first leg was
  // skipped by the router. A side road can end only 5.3 m from its axis.
  const local=t.locating,origin=local?t.p:{x:0,z:0},offRoad=near.verge>0;
  const r=local?Math.max(80,Math.ceil(near.gap/18)*25):WORLD,scale=local?(r<=100?25:r<=200?50:r<=400?100:200):1000;
  const at=p=>'left:'+(50+(p.x-origin.x)*50/r)+'%;top:'+(50+(p.z-origin.z)*50/r)+'%';
  const visible=local?spots.filter(q=>Math.max(Math.abs(q.x-t.p.x),Math.abs(q.z-t.p.z))<.92*r):spots;
  const body=preview(t.car,!!t.rear);
  const garage=`<div class="w-studio">
   <div class="w-studio-head">${tool('showCar','back','返回地图','地图')}<small>GARAGE　/　${label(t.car)}　·　09</small>${tool('reverseView','orbit','切换车头与车尾',t.rear?'看车头':'看车尾')}</div>
   <div class="w-ident"><h2>${car.name}</h2><span>${car.code}</span></div>
   <div class="w-stand"><canvas width="800" height="400" aria-label="${car.cn}实车${t.rear?'后视图':'前视图'}"></canvas></div>
   <div class="w-detail"><strong>${car.cn}</strong><i style="background:#${paint[1].toString(16).padStart(6,'0')}"></i>${paint[0]}<span>赛道极速　${car.speed} KM/H</span></div>
   <div class="w-models">${motors.map((m,k)=>`<button data-do="tour:carPick:${k}" aria-label="选择${m.cn}" aria-pressed="${k===t.car}">${label(k)}</button>`).join('')}</div>
   </div>`;
  $('ui').innerHTML=`<section class="wander w-map">
   <div class="w-chart">${t.showCar?garage:`<div class="w-sheet" id="w-board"><canvas width="1650" height="1650" id="w-base"></canvas>
   ${local?'':districts.map(q=>`<div class="w-place" style="${at({x:q.x,z:q.z-654})}">${q.name}</div>`).join('')}
   ${visible.map(q=>`<button class="w-pin ${t.select===q.id?'focus':''} ${t.visited.has(q.id)?'seen':''} ${distance(q,t.p)<r*.094?'nearby':''}" style="${at(q)};--shift:${q.z<t.p.z?-1:1};--tone:${districts[q.area].color}" data-do="tour:pick:${q.id}" title="${q.name}" aria-label="${q.name}"><span>${t.stamps.has(q.id)?icon('photo'):label(q.id)}</span></button>`).join('')}
   <div id="w-position" aria-label="当前位置" style="${at(t.p)};transform:translate(-50%,-50%) rotate(${t.p.yaw}rad)"><svg viewBox="-16 -16 32 32"><path d="M0 -15 L10 10 L0 6 L-10 10Z"/><circle r="3"/></svg></div>
   <span class="w-north">N ↑</span><span class="w-scale" style="width:${50*scale/r}%">${local?scale+' m':'1 km'}</span>
   <div class="w-locate">${local?tool('locate','map','返回全图','全图'):tool('locate','locate','放大当前位置','定位')}
   ${local&&offRoad?tool('rescue','locate','回到最近的公路','回到公路 · '+lengthLabel(near.gap)):''}</div></div>`}</div>
   <aside class="w-panel" style="--tone:${a.color}">
    <div class="w-maphead">${tool('back','back','继续驾驶')}<h2>九境漫游</h2><small>FREE DRIVE</small></div>
    <div class="w-record"><span title="已到访">${icon('pin')} ${count} / 18</span><span title="已打卡">${icon('photo')} ${t.stamps.size} / 18</span><span>${km.toFixed(1)} km</span></div>
    <div class="w-postcard"><img alt="${s.name}" src="${previews[s.id]}"></div>
    <div class="w-choice">${tool('prev','left','上一景点')}<div><small>${label(s.id)}　${a.name}</small><h3>${s.name}</h3></div>${tool('next','right','下一景点')}</div>
    <div class="w-line">${icon('route')} ${lengthLabel(via[0].remaining+distance(t.p,via[0]))}<span>${t.stamps.has(s.id)?'已拍摄':t.visited.has(s.id)?'已到访':'未到访'}</span></div>
    <div class="w-actions">${tool('jump','locate','直接前往','直接前往','w-primary')}${tool('nav','navigate','导航','导航')}${tool('auto','compass','自动巡游','自动巡游')}</div>
    <div class="w-car">${tool('carPrev','left','上一辆车')}<button class="w-switch" data-do="tour:${t.showCar?'drive':'showCar'}" aria-label="${t.showCar?'驾驶':'查看'}${car.cn}"><canvas width="320" height="160"></canvas><span>${car.cn}　${car.code}<small>${t.showCar?'继续驾驶':'查看车辆'} ${icon(t.showCar?'arrow':'full')}</small></span></button>${tool('carNext','right','下一辆车')}</div>
    <div class="w-foot">${tool('leave','home','返回主菜单','主菜单')}${t.goal?tool('cancel','close','结束导航','结束导航'):tool('camera','photo','自由拍照','拍照')}</div>
   </aside></section>`;
  for(const canvas of document.querySelectorAll('.w-stand canvas,.w-switch canvas')){
   canvas.getContext('2d').drawImage(body,0,0,canvas.width,canvas.height)
  }
  if(t.showCar)return;
  const c=$('w-base'),ctx=c.getContext('2d'),k=c.width/(2*r);
  if(!local)ctx.drawImage(map??=chart(water),0,0);
  ctx.translate(c.width/2,c.height/2);ctx.scale(k,k);ctx.translate(-origin.x,-origin.z);
  if(local)neighbourhood(ctx,origin,r,water,t.area,scale,footprints);
  const line=local?Math.max(1.72,8/k):41;
  trace(ctx,via);ctx.lineWidth=line*1.46;ctx.strokeStyle='#17232b';ctx.stroke();ctx.lineWidth=line;ctx.strokeStyle='#ffd249';ctx.stroke();
  if(offRoad){
   trace(ctx,[t.p,near]);ctx.setLineDash([line,line*.7]);ctx.lineWidth=line*.69;ctx.stroke();
   if(local){
    ctx.beginPath();ctx.arc(near.x,near.z,line*1.36,0,TAU);
    ctx.fillStyle='#ffd249';ctx.fill();ctx.setLineDash([]);ctx.strokeStyle='#17232b';ctx.stroke()
   }
  }
 }
 function update(time){
  if(t.mode!=='drive')return;
  const a=districts[t.area],p=t.p;
  const title=t.area+':'+t.at?.id+':'+t.goal?.id+':'+t.auto+':'+t.stamps.size;
  if(last!==title){
   last=title;
   $('w-en').textContent='0'+(a.id+1)+'　/　'+a.en;$('w-title').textContent=a.name;
   $('w-spot').innerHTML=t.at?tool('camera',t.stamps.has(t.at.id)?'checkin':'photo','景点拍照',t.at.name):'';
   $('w-goal').innerHTML=t.goal?`<span>${t.auto?'巡游':'导航'}　${t.goal.name}</span><b></b>${tool('cancel','close','取消导航')}`:''
  }
  if(t.goal)$('w-goal').querySelector('b').textContent=lengthLabel(t.remaining);
  $('w-speed').querySelector('b').textContent=(p.v<-.1?'R ':'')+Math.round(Math.abs(p.v)*3.6);
  $('w-speed').querySelector('small').textContent=motors[t.car].name.toUpperCase()+'　·　'+(t.odometer/1000).toFixed(2)+' KM';
  const ctx=$('w-compass').getContext('2d');
  ctx.save();ctx.fillStyle='#1c3a3d';ctx.fillRect(0,0,360,360);
  ctx.translate(180,180);ctx.rotate(-p.yaw);ctx.scale(.45,.45);ctx.translate(-p.x,-p.z);
  ctx.drawImage(water,-WORLD,-WORLD,WORLD*2,WORLD*2);
  ctx.strokeStyle='#bed4d8';ctx.lineJoin='round';
  for(const e of roads){
   if(!inRange(e,p,412))continue;
   ctx.lineWidth=2*e.w;trace(ctx,e.points);ctx.stroke()
  }
  if(t.route){trace(ctx,t.route.slice(t.cursor,t.cursor+182));ctx.lineWidth=19;ctx.strokeStyle='#ffce38';ctx.stroke()}
  for(const spot of spots)if(distance(p,spot)<432){
   ctx.beginPath();ctx.arc(spot.x,spot.z,21,0,TAU);ctx.fillStyle='#ffce19';ctx.fill()
  }
  ctx.restore();indicator(ctx,180,180,22,0)
 }
 return {render,update}
}
