// Ordered like Luna.sights. Surface profiles are playable interpretations.
const Sectors={
 profiles:[
  ['阶地',210,1.18,125,1.3],['月海平原',320,.42,51,.56],['玄武平原',305,.54,64,.64],
  ['中央峰',188,1.32,120,1.22],['环形山麓',256,1.04,95,1.13],['暗色盆底',270,.79,96,.76],
  ['撞击盆地',282,.86,78,.97],['南极山脊',174,1.28,152,1.47],['北极坑群',182,1.15,172,1.38],
  ['地出高原',246,.84,104,.93],['极光岭',202,1.1,129,1.25],['裂谷',232,1.17,82,1.32],['弧形海湾',264,.66,76,.8]
 ],
 at(point){
   const u=point.u||Luna.normal(point.lat,point.lon);
   const i=Luna.sights.findIndex(s=>Luna.angle(u,s.u)*Luna.R<.025);
   const [type,radius,rough,count,wall]=this.profiles[i]||['自由勘察',224,.93,102,1];
   return {i,name:i<0?type:Luna.sights[i].name,type,radius,rough,count,wall};
 }
};
const SiteFit=(()=>{
 const radii=[.94,.87,1.04],ship={x:8,z:-14,r:6.25};
 // The broad radius is used only for clearing a landing zone.
 const fixtures=[{x:0,z:0,r:1.79,label:'探测器机身'}];
 for(const [x,z] of Orbit.feet){
   fixtures.push({x,z,r:.39,label:'探测器支腿'});
   // Overlapping discs cover the projection of the two diagonal struts.
   for(const f of [.45,.57,.69,.81,.91])fixtures.push({x:x*f,z:z*f,r:.255,label:'探测器支腿'});
 }
 for(const x of [-.28,0,.28])for(const z of [1.88,2.13,2.41])fixtures.push({x,z,r:.174,label:'登船梯'});
 const dockCache=new WeakMap();
 function parts(dock){
   const yaw=dock.yaw||0,old=dockCache.get(dock);
   if(old&&old.yaw===yaw&&old.x===dock.x&&old.z===dock.z)return old.parts;
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const parts=fixtures.map(o=>({...o,x:dock.x+c*o.x-s*o.z,z:dock.z+s*o.x+c*o.z}));
   dockCache.set(dock,{yaw,x:dock.x,z:dock.z,parts});return parts;
 }
 function boarding(a,dock){
   const yaw=dock.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw),dx=a.x-dock.x,dz=a.z-dock.z;
   const x=c*dx+s*dz,z=c*dz-s*dx;
   return z>2.7&&z<6.65&&Math.abs(x)<1.62;
 }
 // Closest point on the rounded footprint, in the rover's moving frame.
 function gap(car,o){
   const c=Math.cos(car.yaw),s=Math.sin(car.yaw),dx=car.x-o.x,dz=car.z-o.z;
   const x=dx*c+dz*s,z=dz*c-dx*s;
   const rock=o.rock||o.label==='岩石';
   const bx=rock?1.08:1.27,bz=rock?1.276:1.22;
   let u=x-Orbit.clamp(x,-bx,bx),v=z-Orbit.clamp(z,-bz,bz),l=Math.hypot(u,v);
   if(l<1e-8){
     if(bx-Math.abs(x)<bz-Math.abs(z)){u=Math.sign(x)||1;l=Math.abs(x)-bx}
     else{v=Math.sign(z)||1;l=Math.abs(z)-bz}
   }else{u/=l;v/=l}
   return {nx:c*u-s*v,nz:s*u+c*v,d:l-(o.r??radii[o.type])-.16,o};
 }
 const overlaps=(car,o)=>gap(car,o).d<0;
 function nearby(car,items,dock=ship,rocks=[]){
   const list=[];
   if(Math.abs(car.x-dock.x)<12&&Math.abs(car.z-dock.z)<12)list.push(...parts(dock));
   for(const o of items)if(Math.abs(car.x-o.x)<8&&Math.abs(car.z-o.z)<8)list.push(o);
   for(const o of rocks)if(o.r>=.285)list.push(o);
   return list;
 }
 const label=o=>o.label||['标旗','信标','天线'][o.type]||'岩石';
 function obstacle(car,items,dock=ship,rocks=[]){
   for(const o of nearby(car,items,dock,rocks))if(overlaps(car,o))return label(o);
   return '';
 }
 function clearLane(car,site,dock){
   if(obstacle(car,site.car.items,dock,site.rocks))return false;
   for(const sign of [-1,1]){
     const test={x:car.x+sign*Math.sin(car.yaw)*1.65,z:car.z-sign*Math.cos(car.yaw)*1.65,yaw:car.yaw};
     if(Math.hypot(test.x,test.z)<site.zone.radius-2&&!obstacle(test,site.car.items,dock,site.rocks))return true;
   }
   return false;
 }
 function footing(o,floor){
   const {x,z,yaw}=o,h=floor(x,z),r=.57;
   const dx=(floor(x+r,z)-floor(x-r,z))/(2*r),dz=(floor(x,z+r)-floor(x,z-r))/(2*r);
   const y=norm([-dx,1,-dz]),right=norm([Math.cos(yaw),dx*Math.cos(yaw)+dz*Math.sin(yaw),Math.sin(yaw)]);
   return {m:[...right,...y,...cross(right,y)],t:[x,h,z]};
 }
 function valid(o,car,site,items){
   const {x,z,type}=o,r=radii[type];
   if(Math.hypot(x,z)+r>site.zone.radius||overlaps(car,o))return false;
   const dock=site.dock||ship;
   if(parts(dock).some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.21))return false;
   if(items.some(p=>Math.hypot(p.x-x,p.z-z)<r+radii[p.type]+.14))return false;
   if(site.rocks.some(p=>p.r>.115&&Math.hypot(p.x-x,p.z-z)<r+p.r))return false;
   const {m,t}=footing(o,site.floor);
   if(m[4]<.952)return false;
   for(let j=0;j<12;j++){
     const a=j*TAU/12,u=Math.cos(a)*.72,v=Math.sin(a)*.72;
     const h=site.floor(x+u,z+v)-t[1];
     if(Math.abs(h+(u*m[3]+v*m[5])/m[4])>.085)return false;
   }
   return true;
 }
 function place(site,type,original=null){
   const a=site.car,items=a.items;
   if(original&&valid(original,a,site,items))return original;
   for(const dist of (original?[2.83,4,6,9,15,22,32]:[3.25,3.86,4.54,5.1,5.86])){
     for(const j of [1,13,4,10,22,16,0,12,3,21,9,15,6,18,23,11,5,7,20,2,14,8,17,19]){
       const theta=j*TAU/24-.28;
       const [x,z]=original?[original.x+dist*Math.cos(theta),original.z+dist*Math.sin(theta)]:
         Ground.at(a,dist*Math.cos(theta),dist*Math.sin(theta));
       const o={x,z,yaw:original?.yaw??a.yaw,type};
       if(!valid(o,a,site,items))continue;
       // Reserve the forward lane for the steering axle during deployment.
       if(!original){
         const [fx,fz]=Ground.at(a,0,-2);
         if(overlaps({...a,x:fx,z:fz},o))continue;
       }
       return o;
     }
   }
   return null;
 }
 // Select a local patch with clearance for the four pads and an unloading lane.
 function touchdown(t){
   const {ship:p,zone,car:a,floor}=t;
   for(let ring=0;ring<=18;ring++){
     const count=Math.max(1,ring*6);
     for(let i=0;i<count;i++){
       const az=i*TAU/count;
       const x=p.x+Math.cos(az)*ring*1.4,z=p.z+Math.sin(az)*ring*1.4;
       const dock={x,z,r:ship.r,yaw:p.yaw||0};
       if(Math.hypot(x,z)+7>=zone.radius||obstacle(a,[],dock))continue;
       if(a.items.some(o=>Math.hypot(x-o.x,z-o.z)<dock.r+radii[o.type]+.28))continue;
       if(t.rocks.some(o=>o.r>.34&&Math.hypot(x-o.x,z-o.z)<4.5))continue;
       const c=Math.cos(dock.yaw),s=Math.sin(dock.yaw);
       const h=Orbit.feet.map(([u,v])=>floor(x+c*u-s*v,z+s*u+c*v)),high=Math.max(...h);
       if(high-Math.min(...h)>.22||Math.abs(floor(x,z)-high)>.26)continue;
       if(Math.hypot(a.x-x,a.z-z)<16&&clearLane(a,t,dock))return {dock};
       for(let j=0;j<16;j++){
         const yaw=p.yaw+j*TAU/16;
         const car={x:x+10*Math.sin(yaw),z:z-10*Math.cos(yaw),yaw:yaw+1.26};
         if(Math.hypot(car.x,car.z)>zone.radius-3||obstacle(car,a.items,dock))continue;
         if(!clearLane(car,t,dock))continue;
         return {dock,car};
       }
     }
   }
   return null;
 }
 return {ship,obstacle,footing,valid,place,touchdown,nearby,gap,label,boarding,parts,overlaps,clearLane};
})();
