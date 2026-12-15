// Local-space part builder. All parts of an assembly share one interleaved mesh.
const V={add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),scale:(a,b)=>a.map(x=>x*b),
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm:a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}};
const {add,sub,scale,dot,cross,norm}=V,TAU=2*Math.PI,Y=[0,1,0],Z=[0,0,1],X=[1,0,0];
const WHITE=0xe8e7df, ALLOY=0x89929b, SHADOW=0x26303a, INK=0x101723, AMBER=0xf47723, GOLD=0xd69a39, GLASS=0x1a3e5b;
const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
function kit(){
 const v=[],idx=[],lamps=[];
 const point=(p,n,c,t=0)=>{const i=v.length/10;v.push(...p,...n,...rgb(c),t);return i};
 function tri(a,b,c,color,t=0,normal=null){const n=normal||norm(cross(sub(b,a),sub(c,a)));idx.push(point(a,n,color,t),point(b,n,color,t),point(c,n,color,t))}
 function quad(a,b,c,d,color,t=0,n=null){n=n||norm(cross(sub(b,a),sub(c,a)));const i=point(a,n,color,t);point(b,n,color,t);point(c,n,color,t);point(d,n,color,t);idx.push(i,i+1,i+2,i,i+2,i+3)}
 function box(p,d,color,t=0,yaw=0){
   const u=[Math.cos(yaw),0,-Math.sin(yaw)],w=[Math.sin(yaw),0,Math.cos(yaw)],ax=[u,Y,w];
   for(let i=0;i<3;i++)for(const sign of [-1,1]){
     const j=(i+1)%3,k=(i+2)%3,n=scale(ax[i],sign),r=add(p,scale(n,d[i]*.5)),a=scale(ax[j],d[j]*.5),b=scale(ax[k],d[k]*.5);
     quad(sub(sub(r,a),b),add(sub(r,b),a),add(add(r,a),b),add(sub(r,a),b),color,t,n);
   }
 }
 function rod(a,b,r,c,t=0,N=10,r2=r,cap=true,offset=0){
   const f=norm(sub(b,a)),u=norm(cross(f,Math.abs(f[2])>.91?Y:Z)),v=cross(f,u),length=Math.hypot(...sub(b,a));
   let prev,prev2;
   for(let i=0;i<=N;i++){
     const theta=TAU*i/N+offset,dir=add(scale(u,Math.cos(theta)),scale(v,Math.sin(theta)));
     const p=add(a,scale(dir,r)),q=add(b,scale(dir,r2));
     if(i){const n=norm(add(sub(scale(add(prev,p),.5),a),scale(f,(r-r2)*r/length)));
       quad(prev,p,q,prev2,c,t,n);
       if(cap){tri(a,p,prev,c,t,scale(f,-1));tri(b,prev2,q,c,t,f)}
     }prev=p;prev2=q;
   }
 }
 function cy(x,z,y,b,r,c,t=0,N=16,r2=r,offset=0){rod([x,y,z],[x,b,z],r,c,t,N,r2,true,offset)}
 function light(p,c,r,blink=0){lamps.push({p,c,r,blink})}
 const finish=()=>({vertices:new Float32Array(v),indices:new Uint32Array(idx),lamps});
 return {v,idx,lamps,point,tri,quad,box,rod,cy,light,finish};
}
function makeShip(){
 const k=kit(),{box,cy,rod,quad,light}=k;
 const ring=(y,b,r,col,t=0,r2=r,n=12)=>cy(0,0,y,b,r,col,t,n,r2,Math.PI/n);
 // Nested engine bell, baffled radiator and gold outer blanket.
 ring(.89,1.44,.63,SHADOW,1,.37,24);ring(.842,.9,.66,ALLOY,1,.65,24);ring(.83,.845,.59,0xffa962,4,.59,24);
 ring(1.43,1.71,.65,ALLOY,1,.73);ring(1.69,1.86,1.19,INK,1,1.61,8);
 ring(1.86,2.83,1.79,GOLD,2,1.79,8);ring(1.84,1.94,1.83,SHADOW,1,1.83,8);
 ring(2.74,2.88,1.86,INK,1,1.86,8);ring(2.87,2.96,1.81,ALLOY,1,1.7,8);
 ring(2.96,3.16,1.46,SHADOW,1);ring(3.14,3.24,1.49,WHITE);
 for(let j=0;j<8;j++){
   const theta=TAU*j/8,d=[Math.sin(theta),0,Math.cos(theta)],a=[d[2],0,-d[0]];
   const vec=(x,y,r)=>add(add(scale(d,r),scale(a,x)),[0,y,0]);
   const part=(x,y,r,w,h,l,c,t=0)=>box(vec(x,y,r),[w,h,l],c,t,theta);
   part(-.621,2.34,1.668,.065,.87,.08,INK,1);part(-.601,2.32,1.71,.026,.84,.025,ALLOY,1);
   if(j%2===0){
     part(0,2.34,1.69,.85,.71,.124,SHADOW,1);part(0,2.35,1.77,.76,.61,.06,ALLOY,1);
     for(let f=0;f<8;f++)part(0,2.12+f*.066,1.806,.679,.033,.043,INK,1);
     part(.33,2.61,1.833,.095,.046,.035,0x7fe4ff,4);
   }
   part(0,1.74,1.31,.28,.32,.39,SHADOW,1);
   rod(vec(0,1.55,1.4),vec(0,1.32,1.5),.11,INK,1,10,.158);
 }
 // Four trussed struts with independent pivots. Feet coincide with the contact solver.
 for(const [dx,dz] of Orbit.feet){
   const tip=[dx,.15,dz],u=norm([dx,0,dz]),t=[u[2],0,-u[0]];
   const vec=(r,y,side=0)=>add(add(scale(u,r),scale(t,side)),[0,y,0]);
   cy(dx,dz,0,.083,.385,SHADOW,1,12,.36);cy(dx,dz,.083,.163,.36,GOLD,2,12,.14);cy(dx,dz,.16,.33,.13,ALLOY,1,10,.105);
   rod(tip,vec(1.86,2.67),.098,ALLOY,1,10,.135);
   rod(vec(2.48,1.68),vec(1.87,2.63),.165,GOLD,2,12,.17);
   for(let i=0;i<3;i++){
     const r=2.84-.43*i,y=1.153+.658*i;rod(vec(r,y),vec(r-.056,y+.089),.156,i===0?INK:WHITE,1);
   }
   for(const side of [-1,1]){
     rod(vec(3.29,.49),vec(1.33,2.12,side*.85),.046,ALLOY,1,8);
     rod(vec(2.43,1.78),vec(1.33,1.89,side*.89),.059,WHITE,1,8);
     rod(vec(1.72,2.49,side*.2),vec(2.1,2.53,side*.2),.112,SHADOW,1,8);
   }
   box(vec(1.83,2.66),[.48,.44,.52],WHITE,0,Math.atan2(dx,dz));
   const l=vec(2.00,2.92);cy(l[0],l[2],2.91,2.99,.093,dx>0?0xff6f28:0x7be5ff,4,8);light(l,dx>0?'#ff7f35':'#6fdfff',.52,1);
 }
 // Cab with chamfered pressure hull. The two tinted observation windows face the aft camera.
 ring(3.21,3.53,1.41,ALLOY,1,1.68,8);ring(3.53,4.58,1.69,WHITE,0,1.59,8);
 ring(4.57,5.29,1.6,0xd9e1e6,0,1.181,8);ring(5.29,5.39,1.19,SHADOW,1,1.16,8);
 ring(5.39,5.46,1.098,WHITE,0,1,8);ring(5.46,5.58,.64,ALLOY,1,.62);ring(5.58,5.626,.53,0x606d73,1);
 ring(3.54,3.61,1.701,INK,1,1.694,8);ring(3.62,3.76,1.7,AMBER,0,1.689,8);
 for(let j=0;j<8;j++){
   const theta=TAU*j/8,d=[Math.sin(theta),0,Math.cos(theta)],a=[d[2],0,-d[0]];
   const vec=(x,y,r)=>add(add(scale(d,r),scale(a,x)),[0,y,0]);
   const panel=(x,y,z,w,h,l,c,t=0)=>box(vec(x,y,z),[w,h,l],c,t,theta);
   const p=vec(-.608,3.63,1.563),q=vec(-.607,4.6,1.482);
   rod(p,q,.029,ALLOY,1,7);rod(q,vec(-.45,5.28,1.113),.033,ALLOY,1,7);
   if(j===0||j===4||j===1||j===7){
     const frame=(w,h,off,c,t)=>quad(vec(-w,4.34+h,1.527+off),vec(w,4.34+h,1.527+off),vec(w*.83,5.164-h,1.178+off),vec(-w*.89,5.164-h,1.178+off),c,t);
     frame(.57,0,.095,INK,1);frame(.512,.058,.107,ALLOY,1);frame(.47,.087,.121,GLASS,3);
     rod(vec(-.32,5.071,1.33),vec(.32,5.071,1.33),.012,0x94def5,4,6);
     panel(-.38,4.02,1.537,.27,.18,.07,0x8e949a,1);panel(-.38,4.025,1.58,.21,.069,.014,INK);
     for(let h=0;h<3;h++)panel(.34,3.93+h*.086,1.555,.36,.04,.045,h===2?AMBER:SHADOW);
   }else{
     panel(0,4.1,1.54,1.03,.923,.24,ALLOY,1);panel(0,4.15,1.69,.84,.73,.087,WHITE);
     for(let i=0;i<6;i++)panel(0,3.93+i*.075,1.746,.63,.028,.047,SHADOW,1);
     rod(vec(0,4.69,1.33),vec(0,4.69,1.72),.194,SHADOW,1,12,.14);
     rod(vec(0,4.69,1.72),vec(0,4.69,1.75),.119,GLASS,3,12);
   }
   if(j%2){
     panel(0,3.38,1.646,.567,.38,.54,WHITE);panel(0,3.38,1.937,.45,.27,.044,SHADOW,1);
     for(const side of [-1,1]){
       rod(vec(.21*side,3.38,1.78),vec(.51*side,3.38,1.78),.087,INK,1,10,.14);
       rod(vec(.47*side,3.38,1.78),vec(.51*side,3.38,1.78),.153,ALLOY,1,10);
     }
     panel(0,3.38,1.968,.21,.066,.021,0xffe49a,4);
   }
 }
 // Two articulated instrument wings. Purely visual; collision points stay fixed.
 for(const sign of [-1,1]){
   const a=[sign*1.6,3.75,-.42],b=[sign*2.76,3.98,-.42];
   rod(a,b,.104,SHADOW,1,8);rod([sign*1.53,3.11,-.42],b,.054,ALLOY,1,7);
   cy(sign*2.64,-.42,3.76,4.3,.192,GOLD,2,10);
   const at=(u,v)=>[sign*(2.74+u),3.94+.12*u+v*.71,-.42-v*.71];
   for(let j=0;j<2;j++){
     const l=1.23*j,h=l+1.18;
     quad(at(l,-.83),at(h,-.83),at(h,.83),at(l,.83),0x153866,6,[0,.71,.71]);
     for(const k of [l,h])rod(at(k,-.83),at(k,.83),.039,ALLOY,1,5);
     for(const k of [-.83,.83])rod(at(l,k),at(h,k),.045,WHITE,1,5);
     rod(at(l,0),at(h,0),.017,GOLD,1,4);
   }
   for(const v of [-.8,.8]){
     const p=at(2.42,v);box(p,[.13,.09,.09],0xffca8d,4);
     light(p,sign<0?'#ff6324':'#70ecff',.51,1);
   }
 }
 // Ladder, umbilicals, aerial array and off-axis dish.
 for(const sign of [-1,1])rod([sign*.277,2.93,1.766],[sign*.277,1,2.43],.034,ALLOY,1,7);
 for(let i=0;i<9;i++)rod([-.28,1.18+i*.216,2.379-i*.075],[.28,1.18+i*.216,2.379-i*.075],.027,WHITE,1,7);
 for(let j=0;j<3;j++){
   const x=.48+j*.19,z=-.62+j*.3,top=6.87-j*.32;
   cy(x,z,5.34,top,.019,WHITE,1,7);cy(x,z,5.35,5.72,.061,SHADOW,1,8);cy(x,z,top-.04,top,.046,0xff5828,4,8);
   if(!j)light([x,top,z],'#ff5522',.55,2);
 }
 const base=[-1.24,5.78,.28],dir=norm([-.78,.51,.65]);
 rod([-.68,5.18,.16],base,.071,SHADOW,1);rod(base,add(base,scale(dir,.245)),.156,ALLOY,1,24,.584);
 const dish=add(base,scale(dir,.25));rod(dish,add(dish,scale(dir,.025)),.584,WHITE,0,24,.565);
 rod(base,add(base,scale(dir,.656)),.022,ALLOY,1,6);rod(add(base,scale(dir,.59)),add(base,scale(dir,.72)),.068,GOLD,2,8);
 return k.finish();
}
function infrastructure(w,far=false){
 const k=kit(),{cy,box,rod,quad,light}=k,rad=w.m.rad;
 const polar=(r,a,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
 const sides=far?24:96;
 const band=(lo,hi,y,c,t=0,start=0,end=TAU,n=sides)=>{
   for(let i=0;i<n;i++){
     const a=Orbit.mix(start,end,i/n),b=Orbit.mix(start,end,(i+1)/n);
     quad(polar(lo,a,y),polar(hi,a,y),polar(hi,b,y),polar(lo,b,y),c,t,Y);
   }
 };
 cy(0,0,-1.14,-.2,rad+.4,INK,1,sides,rad);cy(0,0,-.2,0,rad,0x485664,1,sides);
 band(rad-.72,rad-.13,.025,AMBER,0);band(rad-.94,rad-.82,.023,WHITE);
 band(rad*.45,rad*.48,.02,WHITE);band(1.21,1.34,.023,0xffc17d);
 if(!far)for(let j=0;j<32;j++){
   const a=j*TAU/32;
   for(let h=1;h<=3;h++)band(h*rad*.226,h*rad*.226+.038,.012,SHADOW,1,a,a+TAU/32,3);
   box(polar(rad*.53,a,.006),[.033,.009,rad*.87],SHADOW,1,a);
   box(polar(rad-1.54,a,.019),[j%4===0?.35:.16,.025,.64],WHITE,0,a);
   band(rad-.68,rad-.17,.04,SHADOW,0,a,a+.084,2);
   if(!(j%4)){
     const p=polar(rad+.38,a,.13);
     box(p,[1.09,.55,.75],SHADOW,1,a);box(add(p,[0,.336,0]),[.717,.147,.32],0xffc27e,4,a);
     light(add(p,[0,.435,0]),'#ff8b23',2.35);
   }
   if(j%8===4){
     const [x,_,z]=polar(rad+1,a,0);
     cy(x,z,-.87,2.36,.123,SHADOW,1,8,.099);cy(x,z,1.03,2.1,.133,AMBER,0,8);
     cy(x,z,2.34,2.53,.21,0xffc288,4,8);light([x,2.48,z],'#ff8623',3.69,1);
     for(const s of [-1,1])rod(polar(rad+2.2,a+s*.1,-.65),[x,1.2,z],.074,ALLOY,1);
   }
 }
 for(let j=0;j<4;j++)box(polar(rad*.332,j*TAU/4,.02),[.37,.035,rad*.19],WHITE,0,j*TAU/4);
 box([0,.032,0],[1.56,.04,.216],AMBER);box([0,.031,0],[.216,.04,1.56],AMBER);
 // Outpost: pressurised modules, solar arrays, lattice masts and a receiving dish.
 for(const [x,z] of [[-46,-48],[-55,-52],[-36,-51],[39,-68],[62,-77]]){
   const h=w.floor(x,z)+2;
   if(far){rod([x,h,z-6],[x,h,z+6],2.46,WHITE,0,6);continue}
   for(const dx of [-1.68,1.68])for(const dz of [-4.5,4.5])box([x+dx,h-2,z+dz],[.48,6,.5],ALLOY,1);
   rod([x,h,z-6],[x,h,z+6],2.46,WHITE,0,12);rod([x,h,z+6],[x,h,z+6.17],2,SHADOW,1,12,1.87);
   for(let j=-5;j<6;j+=2)rod([x,h,z+j],[x,h,z+j+.169],2.5,j===5?AMBER:ALLOY,1,12);
   box([x,h+.32,z+6.24],[2.28,.36,.11],0x97dbff,4);light([x,h+.35,z+6.35],'#82ceff',2.86);
   box([x,h+2.36,z],[2.14,.52,4.84],SHADOW,1);
 }
 for(const [x,z,h] of [[-28,-13,17],[33,-32,24],[52,-96,31],[-84,-137,41]]){
   const y=w.floor(x,z);const position=(a,t)=>[x+Math.sin(a)*(.74-t*.42),y+t*h,z+Math.cos(a)*(.74-t*.42)];
   if(far){cy(x,z,y,y+h,.65,ALLOY,1,4,.24);continue}
   for(let j=0;j<3;j++){
     const a=j*TAU/3;rod(position(a,-.05),position(a,1),.113,ALLOY,1,6,.076);
     for(let i=0;i<12;i++)rod(position(a,i/12),position(a+TAU/3,(i+1)/12),.056,WHITE,0,5);
   }
   cy(x,z,y+h-.38,y+h+.08,.47,AMBER,0,8);cy(x,z,y+h,y+h+.46,.24,0xff5821,4,8);light([x,y+h+.37,z],'#ff4e27',3.85,2);
   for(let i=0;i<3;i++){box([x,y+h-1-i*3,z],[1.44,.26,1.44],SHADOW);box([x,y+h-.88-i*3,z+.79],[.86,.103,.12],0x9bdfff,4)}
 }
 for(const side of [-1,1])for(let j=0;j<6;j++){
   const x=side*(34+j*7),z=side===1?-7:-28,y=w.floor(x,z);
   cy(x,z,y-1.4,y+2.23,.148,ALLOY,1,7);
   const pos=(a,b)=>[x+a,y+2.36-b*.365,z+b];
   quad(pos(-3,-1.9),pos(-3,1.9),pos(3,1.9),pos(3,-1.9),0x22335e,3,[0,.94,.34]);
   if(far)continue;
   for(let k=-3;k<=3;k++)rod(pos(k,-1.9),pos(k,1.9),.027,ALLOY,1,4);
   for(let k=-1;k<=1;k++)rod(pos(-3,k*1.9),pos(3,k*1.9),.041,ALLOY,1,4);
 }
 if(!far)for(let i=0;i<8;i++)for(const sign of [-1,1]){
   const z=rad+6+i*12,x=z*w.m.x/w.m.z+sign*9.8,y=w.floor(x,z)+.5;
   box([x,y-.55,z],[.94,1.1,.56],SHADOW);box([x,y,z],[.91,.13,.34],0xffd49a,4);light([x,y+.08,z],'#ffb163',2.2,.2);
 }
 return k.finish();
}
// Static contact factors are baked into the existing terrain colour channel.
function baseContact(x,z,rad){
 if(Math.abs(x)>98||Math.abs(z)>150)return 1;
 const fall=(dx,dz)=>1-Orbit.smooth(.12,1,dx*dx+dz*dz);
 let a=.35*(1-Orbit.smooth(.1,2.8,Math.abs(Math.hypot(x,z)-rad)));
 for(const [u,v] of [[-46,-48],[-55,-52],[-36,-51],[39,-68],[62,-77]])a=Math.max(a,.58*fall((x-u)/5.8,(z-v)/9));
 for(const [u,v] of [[-28,-13],[33,-32],[52,-96],[-84,-137]])a=Math.max(a,.62*fall((x-u)/4.4,(z-v)/4.4));
 for(const side of [-1,1]){
   const dx=side*x-34,dz=z+(side>0?7:28);
   if(dx>=-4&&dx<=39)a=Math.max(a,.36*fall((dx-7*Math.round(dx/7))/4.4,dz/4));
 }
 return 1-a;
}
function landscape(w,withIndices=true){
 const {N,height:H,axis}=w,v=new Float32Array(N*N*10),idx=withIndices?new Uint32Array((N-1)**2*6):null,sun=norm(w.m.sun);
 let k=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const t=j*N+i,l=i?t-1:t,r=i===N-1?t:t+1,u=j?t-N:t,d=j===N-1?t:t+N;
   const dx=(H[l]-H[r])/(axis[r%N]-axis[l%N]),dz=(H[u]-H[d])/(axis[(d/N)|0]-axis[(u/N)|0]);
   const norm=1/Math.sqrt(dx*dx+1+dz*dz),c=Orbit.clamp(.98+(H[t]*4-H[l]-H[r]-H[u]-H[d])*.055,.54,1.03);
   let shadow=1;
   const x=axis[i],z=axis[j];
   if(Math.abs(x)<760&&Math.abs(z)<760){
     for(let m=7;m<622;m*=1.38){
       const a=x+sun[0]*m,b=z+sun[2]*m;if(Math.abs(a)>790||Math.abs(b)>790)break;
       shadow=Math.min(shadow,Orbit.clamp(.86+(H[t]+sun[1]*m-w.floor(a,b))/Math.min(5,1.3+.023*m),0,1));
       if(shadow===0)break;
     }
   }
   const o=10*t;v[o]=x;v[o+1]=H[t];v[o+2]=z;v[o+3]=dx*norm;v[o+4]=norm;v[o+5]=dz*norm;v[o+6]=c*baseContact(x,z,w.m.rad);v[o+7]=shadow;v[o+8]=0;v[o+9]=5;
   if(idx&&j<N-1&&i<N-1){idx[k++]=t;idx[k++]=t+N;idx[k++]=t+1;idx[k++]=t+1;idx[k++]=t+N;idx[k++]=t+N+1}
 }
 return {vertices:v,indices:idx,lamps:[]};
}
// Split the shoulders of larger stones into irregular chipped planes. Preserve
// the world seed sequence by deriving these variations from world position.
function basalt(k,ring,peak,x,z,r,h,col,floor){
 const first=k.v.length,seed=Math.sin(x*73.7+z*191.1)*.47+.5;
 const n=ring.length;
 for(let j=0;j<n;j++){
   const a=ring[j],b=ring[(j+1)%n];
   const low=p=>[p[0],floor(p[0],p[2])-r*.16,p[2]];
   const u=low(a),v=low(b);
   k.quad(a,b,v,u,col,8);
   if(r>.38){
     const bevel=add(scale(add(a,b),.29),scale(peak,.42));
     bevel[1]+=h*(.12+.095*Math.sin(j*7.3+seed*17));
     k.tri(a,peak,bevel,col,8);k.tri(bevel,peak,b,col,8);k.tri(a,bevel,b,col,8);
   }else k.tri(a,peak,b,col,8);
 }
 // All top triangles face up, sides face away from the centre.
 for(let j=first;j<k.v.length;j+=10){
   const px=k.v[j],py=k.v[j+1],pz=k.v[j+2];
   const sign=(px-x)*k.v[j+3]+(pz-z)*k.v[j+5]+r*k.v[j+4]<0?-1:1;
   if(sign<0){k.v[j+3]*=-1;k.v[j+4]*=-1;k.v[j+5]*=-1}
   k.v[j+6]*=1.12;k.v[j+7]=seed;
   k.v[j+8]=Orbit.clamp((py-floor(px,pz))/Math.max(.03,h));
 }
}
function scatter(w){
 const rnd=Orbit.rng(w.m.seed+227),k=kit();
 for(let i=0;i<1800;i++){
   const a=rnd()*TAU,r=w.m.rad+2.7+Math.pow(rnd(),1.9)*734, x=r*Math.cos(a),z=r*Math.sin(a);
   const y=w.floor(x,z),radius=(.095+rnd()**5*1.08)*Math.min(2.8,.42+r*.004),h=radius*(.3+rnd()*.86);
   const col=[0x494b50,0x575c64,0x9295a1,0x777a82,0x606571][i%5],peak=[x+(rnd()-.5)*radius,y+h,z+(rnd()-.5)*radius];
   const ring=[];
   for(let j=0;j<=5;j++){
     const theta=a+j*TAU/5,relief=(.13+.5*rnd())*h;
     if(j<5)ring.push([x+radius*Math.cos(theta),y+relief,z+radius*Math.sin(theta)]);
   }
   basalt(k,ring,peak,x,z,radius,h,col,w.floor);
 }
 return k.finish();
}
