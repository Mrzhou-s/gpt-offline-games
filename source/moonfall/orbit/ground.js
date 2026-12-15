// Local survey tile. Geometry, suspension, tread marks and placed equipment
// share one sampled heightfield and the same diagonal in each grid cell.
const Ground=(()=>{
 const side=352,half=side/2;
 function build(seed,zone,macro=()=>0){
   const {radius,rough,count}=zone,cell=radius/145,rocks=[];
   const rng=Orbit.rng(seed),axis=new Float32Array(side+1),heights=new Float32Array((side+1)**2);
   const pits=[[11,-16,6.4],[-27,-5,11],[18,29,8],[-7,-49,13]];
   for(let j=0;j<count;j++){
     const x=(rng()-.5)*radius*2,z=(rng()-.5)*radius*2,r=2+rng()**3*radius*.091;
     if(Math.hypot(x,z)>r+9)pits.push([x,z,r]);
   }
   for(let i=0;i<=side;i++){
     const u=i-half;
     axis[i]=u*cell+Math.sign(u)*Math.max(0,Math.abs(u)-157)**2*2.36;
   }
   const phase=TAU*rng(),idx=(i,j)=>i+j*(side+1);
   for(let j=0;j<=side;j++)for(let i=0;i<=side;i++){
     const x=axis[i],z=axis[j];
     const rolling=.76*Math.sin(x*.093+phase)*Math.cos(z*.071)+.39*Math.sin(z*.157+x*.082)+.12*Math.cos(x*.44+z*.16)+.047*Math.sin(x*.69-z*.51);
     heights[idx(i,j)]=rough*rolling;
   }
   for(const [x,z,r] of pits){
     const span=1.6*r;
     for(let j=0;j<=side;j++){
       if(Math.abs(axis[j]-z)>span)continue;
       for(let i=0;i<=side;i++){
         const d=Math.hypot(axis[i]-x,axis[j]-z)/r;
         if(d<1.6)heights[idx(i,j)]+=r*(.089*Math.exp(-((d-1)**2)/.047)-.19*Math.max(0,1-(d/.95)**2));
       }
     }
   }
   const dock=SiteFit.ship,base=macro(dock.x,dock.z);
   const near=macro(0,0);
   for(let j=0;j<=side;j++)for(let i=0;i<=side;i++){
     const distance=Math.hypot(axis[i]-dock.x,axis[j]-dock.z);
     const x=axis[i],z=axis[j],r=Math.hypot(x,z);
     const small=heights[idx(i,j)]*(1-Orbit.smooth(radius,radius+130,r));
     const y=Orbit.mix(base,macro(x,z)+small,Orbit.smooth(5.4,14,distance));
     heights[idx(i,j)]=Orbit.mix(near,y,Orbit.smooth(4.8,12,r));
   }
   function floor(x,z){
     x=Orbit.clamp(x/cell,-156,156);z=Orbit.clamp(z/cell,-156,156);
     const i=Math.floor(x)+half,j=Math.floor(z)+half,u=x-Math.floor(x),v=z-Math.floor(z);
     const a=idx(i,j),b=a+side+1;
     return u+v<1?heights[a]*(1-u-v)+heights[a+1]*u+heights[b]*v:heights[b+1]*(u+v-1)+heights[b]*(1-u)+heights[a+1]*(1-v);
   }
   // Fill the GPU layout directly to avoid large JS arrays during the approach.
   const vertices=new Float32Array(heights.length*10),indices=new Uint32Array(6*side*side);
   let offset=0;
   for(let j=0;j<=side;j++)for(let i=0;i<=side;i++){
     const a=idx(i,j),b=a+side+1,k=a*10;
     const l=Math.max(i-1,0),r=Math.min(i+1,side),top=Math.max(j-1,0),bottom=Math.min(j+1,side);
     const dx=(heights[idx(r,j)]-heights[idx(l,j)])/(axis[r]-axis[l]);
     const dz=(heights[idx(i,bottom)]-heights[idx(i,top)])/(axis[bottom]-axis[top]);
     const inv=1/Math.sqrt(1+dx*dx+dz*dz);
     vertices[k]=axis[i];vertices[k+1]=heights[a];vertices[k+2]=axis[j];
     vertices[k+3]=-dx*inv;vertices[k+4]=inv;vertices[k+5]=-dz*inv;
     vertices[k+6]=vertices[k+7]=vertices[k+8]=1;vertices[k+9]=5;
     if(i<side&&j<side){
       indices[offset++]=a;indices[offset++]=b;indices[offset++]=a+1;
       indices[offset++]=a+1;indices[offset++]=b;indices[offset++]=b+1;
     }
   }
   // Low silhouettes, with contrasting, chipped faces.
   const stones=kit();
   for(let i=0;i<1570;i++){
     const x=(rng()-.5)*2*radius,z=(rng()-.5)*2*radius,r=.056+rng()**5*.58;
     if(Math.hypot(x,z)<5||Math.hypot(x-dock.x,z-dock.z)<7)continue;
     rocks.push({x,z,r:r*1.2,rock:true,label:'岩石'});
     const y=floor(x,z),peak=[x+r*.25,y+r*(.55+rng()*.45),z+r*.16],ring=[];
     for(let j=0;j<6;j++){
       const a=j*TAU/6,h=r*(.74+.37*rng());
       ring.push([x+h*Math.cos(a),y+h*(.11+.27*rng()),z+h*.77*Math.sin(a)]);
     }
     const color=[0x777679,0x55555c,0x929397,0x63626b][i%4];
     basalt(stones,ring,peak,x,z,r,peak[1]-y,color,floor);
   }
   return {floor,rocks,terrain:{vertices,indices},stones:stones.finish()};
 }
 const at=(s,x,z)=>[s.x+x*Math.cos(s.yaw)-z*Math.sin(s.yaw),s.z+x*Math.sin(s.yaw)+z*Math.cos(s.yaw)];
 const create=()=>({x:0,z:0,yaw:0,speed:0,steer:0,distance:0,roll:0,tracks:[],items:[]});
 function wheels(s,floor){
   const points=[],m=motion(s);
   for(const side of [-1,1])for(const z of [-1.03,0,1.03]){
     const [x,b]=at(s,side*.962,z);points.push([x,floor(x,b)+.384+m.lift[points.length],b]);
   }
   const x=norm(sub(add(add(points[3],points[5]),points[4]),add(add(points[0],points[2]),points[1])));
   const back=norm(sub(add(points[2],points[5]),add(points[0],points[3])));
   const y=norm(cross(back,x)),z=cross(x,y);
   const origin=[s.x,points.reduce((v,p)=>v+p[1],0)/6-.384+m.bounce,s.z];
   return {points,m:[...x,...y,...z],origin};
 }
 const imprints=new WeakMap();
 function trace(s,grade){
   const last=s.tracks.at(-1);
   if(last&&Math.hypot(s.x-last[0],s.z-last[1])<.145)return;
   const point=[s.x,s.z,s.yaw];
   imprints.set(point,Orbit.clamp(.81+.13*Math.abs(s.steer)+.12*Math.abs(s.speed)/7.6+.32*grade,.8,1.17));
   s.tracks.push(point);
   if(s.tracks.length>1800)s.tracks.splice(0,120);
 }
 // A weak table keeps impulses, tire lifts and sound timers out of saved cars.
 const transient=new WeakMap();
 function motion(s){
   if(!transient.has(s))transient.set(s,{lift:[0,0,0,0,0,0],kick:0,bounce:0,slip:0,seconds:0,impact:null,near:null,grit:0});
   return transient.get(s);
 }
 function rockIndex(rocks){
   const bins=new Map();
   for(const o of rocks){
     const key=Math.floor(o.x/8)*256+Math.floor(o.z/8);
     if(!bins.has(key))bins.set(key,[]);
     bins.get(key).push(o);
   }
   return (x,z)=>{
     const list=[],key=Math.floor(x/8)*256+Math.floor(z/8);
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
       const bin=bins.get(key+i*256+j);
       if(bin)for(const o of bin)if(Math.abs(x-o.x)<7&&Math.abs(z-o.z)<7)list.push(o);
     }
     return list;
   };
 }
 function suspension(s,m,stones,h){
   let axle=0;
   for(const side of [-1,1])for(const dz of [-1.03,0,1.03]){
     const [x,z]=at(s,side*.962,dz);let lift=0;
     for(const o of stones){
       if(o.r>=.285)continue;
       const dist=Math.hypot(x-o.x,z-o.z);
       if(dist<o.r+.27)lift=Math.max(lift,Math.min(.126,o.r*.55)*(1-Orbit.smooth(0,o.r+.27,dist)));
     }
     const change=lift-m.lift[axle];
     if(change>.006&&Math.abs(s.speed)>.24)m.grit=Math.max(m.grit,.22);
     m.lift[axle++]+=change*(1-Math.exp(-h*42));
   }
   m.kick+=(-155*m.bounce-15*m.kick)*h;m.bounce+=m.kick*h;
 }
 function step(s,dt,k,floor,radius,dock,field=[]){
   const drive=(k.forward?1:0)-(k.reverse?1:0),turn=(k.right?1:0)-(k.left?1:0);
   const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps,m=motion(s);
   const stones=typeof field==='function'?field(s.x,s.z):field;
   const bodies=SiteFit.nearby(s,s.items,dock,stones);
   m.impact=null;m.near=null;m.grit=Math.max(0,m.grit-dt);m.seconds+=dt;
   let boundary='';
   for(let n=0;n<steps;n++){
     const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
     let cap=drive>0?7.6:4,closest=3;
     for(const o of bodies){
       const q=SiteFit.gap(s,o);
       if(q.d<closest){closest=q.d;m.near=q}
       const closing=drive*(cos*q.nz-sin*q.nx);
       if(q.d<3&&closing>.05){
         const safe=1.14+6.46*Orbit.smooth(0,3,q.d);
         cap=Math.min(cap,safe/closing);
       }
     }
     const goal=k.brake?0:drive*cap;
     const accel=k.brake?15:drive?(Math.abs(s.speed)>cap?10:4.1):3.2;
     s.speed+=Orbit.clamp(goal-s.speed,-accel*h,accel*h);
     s.steer+=(turn-s.steer)*(1-Math.exp(-9*h));
     suspension(s,m,stones,h);
     if(!s.speed&&Math.abs(m.slip)<.003){m.slip=0;continue}
     const delta=s.steer*s.speed*h*.245,heading=s.yaw+delta*.5;
     const u=Math.sin(heading),v=Math.cos(heading);
     m.slip*=Math.exp(-h*5);
     let vx=s.speed*u+m.slip*v,vz=-s.speed*v+m.slip*u;
     const next={x:s.x+vx*h,z:s.z+vz*h,yaw:s.yaw+delta};
     const reach=Math.hypot(next.x,next.z);
     if(reach>radius){
       next.x*=radius/reach;next.z*=radius/reach;boundary='勘察区边缘';
       const inward=Math.max(0,(next.x*vx+next.z*vz)/radius);
       vx-=inward*next.x/radius;vz-=inward*next.z/radius;
     }
     // Sequential projection resolves corners without throwing away tangential momentum.
     for(let pass=0;pass<3;pass++){
       let adjusted=false;
       for(const o of bodies){
         const q=SiteFit.gap(next,o);
         if(q.d>=0)continue;
         const hit=Math.max(0,-(vx*q.nx+vz*q.nz));
         const push=Math.min(.12,.002-q.d);
         next.x+=q.nx*push;next.z+=q.nz*push;adjusted=true;
         const impulse=hit*(hit>.28?1.075:1);
         vx+=q.nx*impulse;vz+=q.nz*impulse;
         boundary=SiteFit.label(o);
         if(hit>.16&&(!m.impact||hit>m.impact.strength)){
           m.impact={...q,label:boundary,strength:hit,frontal:Math.abs(q.nx*u-q.nz*v)>.79};
           if(m.seconds>=(m.springReady||0)){m.kick=Math.min(.72,.23+hit*.18);m.springReady=m.seconds+.35}
         }
       }
       if(!adjusted)break;
     }
     if(bodies.some(o=>SiteFit.overlaps(next,o))||Math.hypot(next.x,next.z)>radius+.00001){
       // Jammed between two contacts. Retain the last valid pose and allow reversal.
       s.speed*=.12;m.slip=0;continue;
     }
     const dx=next.x-s.x,dz=next.z-s.z,dy=floor(next.x,next.z)-floor(s.x,s.z);
     const length=Math.hypot(dx,dz,dy);
     s.distance+=length;s.roll-=Math.sign(dx*u-dz*v)*length/.384;
     s.x=next.x;s.z=next.z;s.yaw=next.yaw;
     s.speed=vx*u-vz*v;m.slip=vx*v+vz*u;
     trace(s,Math.abs(dy)/Math.max(length,.001));
   }
   return boundary;
 }
 return {build,create,at,wheels,step,motion,rockIndex,imprints};
})();
