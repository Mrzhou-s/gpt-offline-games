// World-space ribbons: land and the ship's hull actually occlude these.
// Small animated meshes share the main scene's depth buffer, not HUD paint.
function makeWakeModels(model){
  const a=shipyard(),{face,skin,rod,column,ball,ellipse,box,at}=a;
  const upload=()=>model(a.pack());
  for(let j=0;j<3;j++){
    const z=3-j*2.36;
    for(const sign of [-1,1]){
      const node=(x,dz)=>[x*sign,.01,z+dz];
      const wing=[node(0,.27),node(3.36,-1.83),node(1.77,-1.27),node(0,-.54)];
      face(wing,['#bcfffb','#76ffee','#37caca'][j]);
      face([node(0,-.6),node(2.03,-1.49),node(0,-.95)],'#26799c');
    }
  }
  const arrows=upload();
  function eddy(wake){
    for(let j=0;j<6;j++){
      const pt=(i,delta)=>{
        const t=i/25,r=.08+.92*t,b=2.87*t+j*TAU/6+delta*sin(PI*t);
        return [r*cos(b),0,r*sin(b)];
      };
      for(let i=0;i<25;i++){
        const band=(l,h,col)=>face([pt(i,l),pt(i+1,l),pt(i+1,h),pt(i,h)],col);
        band(-.23,.03,wake?'#186d87':'#392d63');
        band(.03,.112,wake?'#61ffde':j%2?'#f35154':'#ffbd6f');
      }
    }
    face(ellipse(0,.003,0,.097,.097,12),wake?'#fff6bd':'#231935');
    return upload();
  }
  const whirl=eddy(false),gate=eddy(true);
  const fin='#06697d';
  const trail=[[-.05,0,-.52],[.01,.14,-.78],[0,-.18,-.69]];
  face(trail,fin);
  ball(0,0,0,.11,.166,.61,'#6cc8be',4,9);
  face([[0,.13,-.2],[0,.27,-.35],[0,.14,.17]],fin);
  for(const side of [-1,1]){
    rod([.118*side,.022,-.27],[.088*side,.032,.396],.025,'#fff0b7',1,.026,3);
    ball(side*.088,.026,.319,.03,.037,.037,'#172339',3,5);
  }
  const fry=upload();
  for(let i=0;i<3;i++)column(0,-.114+i*.085,0,.41-i*.051,.35-i*.046,.09,i===2?'#e9a54a':'#814038',8);
  column(0,.12,0,.211,.234,.377,'#ff9944',8,1);
  column(0,.51,0,.256,.089,.083,'#6b3431',8);
  rod([0,.58,0],[0,.67,0],.029,'#fff677',1);
  const lantern=upload();
  for(let i=0;i<3;i++){
    const x=(i-1)*.265;
    at(x,.04,i*.11,.012*i,()=>box(0,0,0,.233,.201,1.38,'#da904e'));
  }
  for(const z of [-.35,.51])box(0,.052,z,.821,.261,.105,'#713842');
  const wood=upload();
  at(0,.44,0,.44,()=>{
    column(0,-.31,0,.239,.201,.56,'#1d9e9e',9);
    column(0,.25,0,.201,.094,.126,'#59dec4',9);
    column(0,.37,0,.079,.08,.16,'#019d90',8);
    column(0,.513,0,.089,.09,.11,'#ffc25a',8,1);
    for(const side of [-1,1])box(0,-.007,side*.211,.22,.28,.042,'#fff6c1',1);
  });
  const bottle=upload();
  const r='#66393b';
  for(const j of [-1,1])at(j*.39,.05,.4*j,.61*j,()=>{
    box(0,0,0,.14,.17,1.86,r);box(0,.082,0,.116,.065,1.83,'#bb7843');
  });
  rod([-.12,-.21,0],[.54,1.84,.23],.098,r,0,.054);
  face([[.49,1.68,.24],[1.47,1.38,.36],[.38,1.39,.17]],'#ffc674');
  const wreck=upload();
  return {pageant:festivalPier(model),arrows,whirl,gate,fry,lantern,bottle,wood,wreck,junk:model(makePostJunk())};
}
function placeWake(place,v,pass,a){
  hangBanners(place,v,a.pageant);
  driftModels(place,v,pass,a);
  if(pass===2)return;
  const t=v.time,s=p.sea;
  const within=(q,r)=>abs(v.x-q.x)<r&&abs(v.z-q.z)<r;
  for(const line of channels){
    const i=line[0].id;if(!runes(s.open,i)||!within(tideLocks[i],156))continue;
    const both=runes(s.perfect,i);
    for(const l of line){
      const n=Math.ceil(l.d/9);
      for(let j=0;j<n;j++){
        const d=l.d*(j+.5)/n;
        for(const side of both?[-1,1]:[i%2?1:-1]){
          const offset=side*(6.28+sin(t*.75+j)*.17);
          const x=l.x+l.ux*d-l.uz*offset,z=l.z+l.uz*d+l.ux*offset;
          if(seaDist(v,{x,z})<1.69)continue;
          place(a.lantern,0,x,.167+.11*sin(t*1.82+j),z,side*t*.43,.23*sin(t+j),0,both?1.26:1.08);
        }
      }
    }
  }
  if(pass!==0||v.lens||v.festival)return;
  for(const q of crossWinds){
    if(!within(q,108))continue;
    const d=mod(t*2.95,2.33)-1.16;
    place(a.arrows,4,q.x+sin(q.yaw)*d,.166,q.z+cos(q.yaw)*d,q.yaw);
  }
  const reverse=chanting(4);
  for(const q of activeWhirls()){
    if(within(q,99))place(reverse?a.gate:a.whirl,4,q.x,.154,q.z,t*(reverse?.97:-.75),0,0,q.r);
  }
  for(const [j,q] of grounds.entries()){
    if(!within(q,78))continue;
    for(let i=0;i<10;i++){
      const speed=.52+.012*i,angle=i*2.41+speed*t+j,dist=3+1.61*sin(i*3.7);
      const arc=t*2.31+i*4.91+j,u=sin(arc);
      if(u<-.29)continue;
      const h=.16+u*(.69+.48*sin(i*9));
      place(a.fry,5,q.x+dist*cos(angle),h,q.z+dist*sin(angle),-angle,.25*sin(arc*4),-.72*cos(arc),.82);
    }
  }
}
// For the few atmospheric glints drawn on the HUD, reject rays which hit
// a rocky shoulder, even when the icon is in front of the horizon.
function lineOfSight(cam,x,y,z){
  const [ex,ey,ez]=cam.eye,dx=x-ex,dz=z-ez,d2=dx*dx+dz*dz;
  if(d2<4)return true;
  for(const q of waterEdge){
    const a=clamp(((q.x-ex)*dx+(q.z-ez)*dz)/d2);
    if(a<=0||a>=1)continue;
    const h=ey+(y-ey)*a;
    if(h>q.top+.9)continue;
    const r=q.r*(.99-.24*clamp(h/q.top));
    if((ex+dx*a-q.x)**2+(ez+dz*a-q.z)**2<r*r)return false;
  }
  for(const [i,g] of tideLocks.entries()){
    if(runes(p.sea.open,i))continue;
    const u=(g.z-ez)/dz;
    if(u>0&&u<1&&abs(ex+u*dx-g.x)<10&&ey+(y-ey)*u<9.6)return false;
  }
  return true;
}
function rainVeil(c,v){
  const strength=v.rain;if(strength<.035)return;
  const amount=(p.motion?45:195)*strength,unit=clamp(min(W,H)/720,.6,2);
  const t=v.time,shear=sin(v.weather.yaw-v.yaw)*.41;
  c.save();c.strokeStyle='#d5edff';c.lineCap='round';
  for(let depth=0;depth<3;depth++){
    c.beginPath();
    const speed=.88+depth*.42,dy=unit*(5+4.7*depth);
    for(let i=0;i<amount;i++){
      const y=mod(t*speed+.216177*i+depth*.134,1)*(H+40)-20;
      const x=mod(.03717*i+.5259*depth+shear*y/W+.013*sin(i*3.775),1)*W;
      c.moveTo(x,y);c.lineTo(x+shear*dy,y+dy);
    }
    c.lineWidth=(.66+depth*.23)*unit;
    c.globalAlpha=strength*(.27-depth*.042);c.stroke();
  }
  c.restore();
}
