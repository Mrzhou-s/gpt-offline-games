// Local landmarks share one static batch. Moving lock panels, wheels, sails
// and the whale pod are independent meshes so the map changes in place.
function tidalMonument(yard,port,rng,tree,house){
  const {column,ball,rod,at,box,hoop}=yard;
  const {r,top}=port;
  if(port.style===6){
    for(let i=0;i<4;i++){
      const span=r*(.64-.104*i),y=top+i*1.58;
      column(i,y,1,span,span-.32,1.5,'#83536b',22);
      column(i,y+1.48,1,span-.3,span-.44,.22,i%2?'#ffb33a':'#abb83b',22);
    }
    house(3,top+6.33,1,5,4,5,'#fff3d9','#cb4931',.3);
    for(let i=0;i<18;i++){
      const a=i*TAU/18;
      tree(.7*r*sin(a),top,.7*r*cos(a),1.03+rng()*.53,i%4===0);
    }
    return;
  }
  for(let i=0;i<3;i++)column(0,top+i*.7,0,r*.7-i*.93,r*.7-i*.93,.7,'#89a4a7',18);
  for(let j=0;j<12;j++)at(0,top+2.1,0,j*TAU/12,()=>{
    const d=r*.46,h=5+10.1*(j%3?.57:1);
    column(0,0,d,1.19,.9,h,'#f2d5a9',8);
    for(const y of [.3,h-.64])column(0,y,d,1.29,1.26,.4,brass,8);
    if(j%3===0){
      column(0,h,d,1.55,.07,5.12,'#1a857c',8);
      ball(0,h+5.2,d,.33,.43,.33,'#beffff',4,6,1);
    }
    if(j%3!==1)rod([0,h-.4,d],[d*.5,h-.4,d*.866],.59,'#b8cabc',0,.59,6);
  });
  ball(0,top+11,0,3.96,4.8,3.96,'#2b929b',9,16);
  hoop(0,top+11,0,5.5,.18,0,brass);
  hoop(0,top+11,0,6.7,.19,PI/2,'#b6fcff',1);
  column(0,top+15,0,.5,.06,6,brass,7);
}
function buildGates(yard,waters,emit=null){
  const {at,column,box,skin,rod,ball,face,hoop}=yard;
  const slate='#164159',cream='#ffedc6',wine='#9d2536';
  function roof(y,w,pitch,tint){
    const ring=(r,h,f)=>arrayOf(24,i=>{
      const s=i/6,k=2*mod(s,1)-1,a=PI/2*floor(s);
      return [r*(cos(a)*k+sin(a)),h+f*abs(k)**3,r*(cos(a)-sin(a)*k)];
    });
    const eave=ring(w,y,w*.156);
    skin(ring(w,y-.34,w*.156),eave,brass);
    skin(eave,ring(w*.48,y+pitch,w*.04),tint);
    skin(ring(w*.512,y+pitch-.1,w*.04),ring(w*.5,y+pitch+.26,w*.04),brass);
    for(let k=0;k<24;k+=6){
      const [x,yy,z]=eave[k];
      rod([x,yy,z],[x*.48,y+pitch+.16,z*.48],.094,brass);
      rod([x,yy,z],[x,yy-1.1,z],.029,seaWood);
      ball(x,yy-1.35,z,.25,.47,.25,'#ff842a',4,6,1);
    }
  }
  tideLocks.forEach((g,i)=>at(g.x,0,g.z,0,()=>{
    const tint=['#d04724','#19736e','#1e526a','#4e3463'][i];
    for(const s of [-1,1]){
      at(s*14.7,0,0,0,()=>{
        column(0,-2,0,5.43,4.6,8.4,'#3f5063',8);
        column(0,5.81,0,5.14,5.06,.96,cream,8);
        column(0,6.7,0,5.15,5.15,.39,brass,8);
        for(let k=0;k<3+(i===3);k++){
          const w=3.3-k*.53,h=7+5.6*k;
          box(0,h+2.4,0,w*2,4.86,w*2,tint);
          for(let side=0;side<4;side++)at(0,0,0,side*PI/2,()=>{
            box(0,h+2.45,w,w*1.7,2.75,.19,'#ffd076',1);
            for(let a=-3;a<=3;a++)box(a*w*.276,h+2.45,w+.11,.135,3,.15,slate);
            for(const a of [-1,1]){
              box(a*w,h+2.22,w,.41,4.6,.4,wine);
              box(0,h+2.45+1.37*a,w+.17,2.05*w,.19,.165,brass);
            }
          });
          roof(h+4.1,w*1.59,1.96,slate);
        }
        const peak=24.23+5.6*(i===3);
        column(0,peak,0,2.4,.45,3.8,tint,8);
        column(0,peak+3.65,0,.24,.085,2.8,brass,8);
        ball(0,peak+6.45,0,.38,.64,.38,lampColor,5,8,1);
        for(const side of [-1,1]){
          const x=s*3.05;
          rod([x,6,side*2.9],[x,16.2,side*2.9],.128,brass);
          face([[x,15.9,side*2.9],[x+4.88*s,15.25,side*2.86],[x+3.92*s,14.42,side*2.92],[x+4.8*s,13.64,side*2.9],[x,13.38,side*2.9]],tint,2);
        }
      });
      for(let k=0;k<=4;k++){
        const x=s*(21+6.8*k);
        const y=21-(1-(1-k/4)**2)*6;
        rod([x,y,-.8],[x+6.8*s,21-(1-(1-(k+1)/4)**2)*6,-.8],.097,deepWood);
        rod([x,y,-.8],[x,y-1.3,-.8],.065,brass);
        ball(x,y-1.43,-.8,.51,.82,.51,'#fe712d',5,6,1);
      }
      const ref=post=>{
        column(s*8.89,-.32,post,.48,.29,3.3,seaWood,8);
        column(s*8.89,2.47,post,.39,.39,.49,brass,8);
        ball(s*8.89,3.33,post,.53,.64,.53,g.color,5,7,1);
      };
      ref(-8);ref(8);
    }
    box(0,14,0,25.6,1.36,2.9,tint);
    for(const z of [-1.61,1.61]){
      for(const h of [13.54,14.5,16.08])box(0,h,z,24.2,.17,.19,brass);
      for(let k=-10;k<=10;k++)box(k*1.08,15.37,z,.147,1.39,.16,wine);
      hoop(0,16.03,z*1.09,2.58,.193,0,brass,0,24);
      for(let j=0;j<7;j++){
        const x=(j-3)*2.89;
        rod([x,13.22,z],[x,12.65,z],.071,brass);
        ball(x,12.19,z,.49,.81,.49,'#ff8334',5,8,1);
        rod([x,11.41,z],[x,10.64,z],.029,'#ffc14d',1);
      }
      for(const s of [-1,1]){
        rod([s*10,8.8,z],[s*5,13.6,z],.48,tint);
        rod([s*10,10,z],[s*6,13.6,z],.24,brass);
      }
    }
    for(let k=-2;k<=2;k++)box(0,13.19+abs(k)*.19,k*.57,24,.33,.39,slate);
    if(emit)emit(yard.pack());
  }));
  // A broken brush ridge beyond each edge of the playable rectangle.
  // Clustered summits and wind-carved shoulders, with a second paler range.
  const roll=seedRandom(718);
  for(let belt=0;belt<2;belt++)for(let j=0;j<84;j++){
    const a=TAU*(j+roll()*.32)/84;
    const d=(belt?594:499)+roll()*42;
    const r=d/Math.pow(Math.pow(sin(a),6)+Math.pow(cos(a),6),1/6);
    const x=sin(a)*r,z=260+cos(a)*r*1.102;
    const size=29+roll()*36;
    const h=(.7+.2*cos(a*8)+.1*sin(a*23))*(belt?72+roll()*57:23+roll()*51);
    const shear=(roll()-.5)*size,flute=arrayOf(11,()=>roll()*.4+.72);
    let before=null;
    for(const [y,f] of [[-.21,1.18],[.42,.81],[.7,.51],[.87,.34],[1,.13]]){
      const ledge=yard.ellipse(x+y*shear,y*h,z+y*shear*.46,size*f,size*f*.89,11,a)
        .map(([u,v,w],k)=>[x+(u-x)*flute[k],v+h*.14*(roll()-.56),z+(w-z)*flute[k]]);
      if(before)skin(before,ledge,'#645779',4);
      before=ledge;
    }
    yard.face(before,'#ebc2a4',4);
  }
}
function oceanModels(model){
  const yard=shipyard(),{at,box,ball,hoop,rod,column,face}=yard;
  const teal='#117676';
  for(let j=-11;j<=11;j++){
    box(j*.89,4.39,0,.861,10.2,.49,j%2?'#92402c':'#773342');
    if(j%3===0)box(j*.89,4.4,0,.15,10.18,.87,'#342d46');
  }
  for(let j=0;j<4;j++)box(0,j*2.88+.34,0,20.71,.36,.94,brass);
  for(const s of [-1,1]){
    hoop(0,5,s*.64,2.85,.24,0,brass,0,22);
    hoop(0,5,s*.64,2.33,.062,0,'#ffb12f',1,22);
    face([[0,7.05,s*.69],[1.32,5,s*.69],[0,2.95,s*.69],[-1.32,5,s*.69]],'#ffe09a',1);
  }
  const panel=model(yard.pack());
  for(const i of [-1,1])hoop(0,0,i*.85,5.47,.35,0,seaWood,0,22);
  for(let j=0;j<16;j++)at(0,0,0,0,()=>{
    const a=j*PI/8,x=5.45*cos(a),y=5.45*sin(a);
    rod([0,0,0],[x,y,0],.154,deepWood);
    rod([x,y,-1.46],[x,y,1.46],.44,brass,0,.44,4);
  });
  ball(0,0,0,.81,.81,1.5,'#8c3746',5,8);
  const wheel=model(yard.pack());
  box(0,.1,0,2.72,1.14,1.86,'#ab501d');
  box(0,.81,0,2.88,.34,2,'#e79532');
  for(const s of [-1,1])box(s*.86,.36,0,.19,1.43,2.1,'#ffe070',1);
  box(0,.44,0,.4,.35,2.08,brass);
  const treasure=model(yard.pack());
  ball(0,0,0,.83,.83,.83,'#a2fff3',5,8,1);
  hoop(0,0,0,1.47,.12,.41,brass,1,18);
  const orb=model(yard.pack());
  column(0,-.3,0,.68,.5,.82,'#864135',8);
  column(0,.42,0,.22,.19,1.02,teal,7);
  ball(0,1.61,0,.37,.5,.37,'#ffce69',5,8,1);
  const buoy=model(yard.pack());
  box(0,1.01,0,1.37,.89,1.22,'#ff9a4a');
  box(0,1.48,0,1.46,.09,1.26,'#e3b650');
  for(const s of [-1,1])box(.5*s,1.07,0,.12,.98,1.26,'#723330');
  const cargo=model(yard.pack());
  const fabric=makeSkiff();
  for(let i=0;i<fabric.length;i+=10) {
    if(fabric[i+9]!==2||fabric[i+7]>.48)continue;
    fabric[i+6]=.03;fabric[i+7]=.72;fabric[i+8]=.69;
  }
  const emerald=model(fabric);
  const reed=[false,true].map(refit=>model(makeReedSkiff(refit)));
  return {reed,jade:model(makeJadeCrest()),dorsal:model(dorsalModel()),panel,wheel,treasure,orb,buoy,cargo,emerald,...makeWakeModels(model)};
}
// Validate the swimming corridor, not just its midpoint. A breach is tied to
// moving time but never to the camera. No creature follows a player turn.
function freeArc(x,z,a,k){
  const u=cos(a),v=-sin(a),span=25*k,r=8.4*k;
  if(abs(x)+abs(u)*span+r>340||z-abs(v)*span-r< -133||z+abs(v)*span+r>656)return false;
  for(const o of waterEdge){
    const dx=o.x-x,dz=o.z-z;
    if(abs(dx)>o.r+r+span||abs(dz)>o.r+r+span)continue;
    const p=clamp(u*dx+v*dz,-span,span);
    if((dx-p*u)**2+(dz-p*v)**2<(o.r+r)**2)return false;
  }
  return !tideLocks.some(q=>abs(q.z-z)<15&&abs(q.x-x)<35);
}
function gateDance(id,t,side){
  const gate=tideLocks[id];
  for(const k of [.94,.8,.64,.54]){
    for(const d of [54,46,62,73,39,82,92]){
      const z=gate.z+side*d,a=side===1?0:PI;
      if(freeArc(gate.x,z,a,k))return {x:gate.x,z,t,a,k,jade:id===2,side:id===0?-1:1};
    }
  }
  return null;
}
function meetWhale(v){
  if(guidingStar()&&seaDist(v,guidingStar())<87)return;
  const east=v.x>74&&v.z>57&&v.z<427;
  const song=chanting(2),call=song||(east&&(chanting(0)||chanting(4)));
  if((!call&&!spiritMoon())||v.nextCall>v.time||v.flow>.82||v.pathLock!=null&&v.time<v.releaseAt+9)return;
  v.nextCall=v.time+4;
  for(const k of [1.06,.81])for(const d of [41,32,54,69,87])for(const turn of [0,-.25,.25]){
    const a=v.yaw+turn,x=v.x+sin(a)*d,z=v.z+cos(a)*d;
    if(!freeArc(x,z,a,k))continue;
    // No fanfare for a jump hidden by a headland.
    const cam={eye:[v.x,4,v.z]};
    if(!lineOfSight(cam,x,5,z))continue;
    v.calling={x,z,t:v.time,a,k,jade:east&&!song,side:sin(p.sea.clock)>.4?-1:1};
    v.nextCall=v.time+(call?32:82);audio.play('distant');return;
  }
}
function voyageWhale(view){
  const t=view.time;
  if(view.festival>0){
    const q=clamp(view.festival/10.6);
    return {x:lerp(-35,34,q),y:sin(q*PI)*30.4-21.15,z:631,
      yaw:PI/2,pitch:-.81*cos(PI*q),scale:1.43,final:true};
  }
  const m=view.calling;
  if(!m||t<m.t||t-m.t>7.33||view.race)return null;
  const u=(t-m.t)/7.33,d=m.side*m.k*40*(u-.5);
  const x=m.x+d*cos(m.a),z=m.z-d*sin(m.a);
  const clear=smooth(clamp((Math.hypot(x-view.x,z-view.z)-10)/14));
  return {x,z,y:(-15.9-4.75*smooth(clamp((u-.78)/.22))+clear*(m.jade?24.5:22.6)*sin(PI*u))*m.k,yaw:m.a+PI*.5*m.side,
    pitch:-.94*cos(PI*u),scale:m.k,jade:m.jade};
}
function familyWake(place,whale,time){
  // Delayed, offset jumps. The calf reaches the crest just after the mother.
  for(const [start,duration,size,from,to,z,peak] of podJumps){
    const u=(time-start)/duration;
    if(u<0||u>1)continue;
    const y=(peak+size*16)*sin(u*PI)-size*16;
    place(whale,2,lerp(from,to,u),y,z,1.57,.125*sin(time+start),-.81*cos(PI*u),size);
  }
}
function placeVoyage(place,view,pass,art,ship,whale,mill,bearing){
  const {time:t,x,z,yaw,lean}=view;
  placeWake(place,view,pass,art);
  tideLocks.forEach((g,i)=>{
    if(Math.hypot(g.x-x,g.z-z)>350)return;
    const lift=view.gates[i];
    if(lift<1)place(art.panel,0,g.x,-10.4*lift,g.z);
    if(lift>0)place(art.orb,0,g.x,16.09,g.z,t,0,0,lift);
    if(i===1)for(const s of [-1,1])place(art.wheel,0,g.x+s*14.78,5.37,g.z-6,.08,t*lift,0,.95);
  });
  place(mill,0,-193.24,15.1,200.88,-.73,view.gates[1]>.1?t*.7:.19);
  for(const [id,c] of caches.entries()){
    if(seaDist(c,view)>170)continue;
    const found=runes(p.sea.finds,id);
    place(found?art.buoy:art.wreck,0,c.x,.13+sin(t*2+id)*.14,c.z,id+t*.09,.09*sin(t),0,found?.68:1.28);
  }
  for(const [i,harbor] of tradingPorts.entries()){
    const [a,b]=harbor.dock;
    place(art.buoy,0,a,.19*sin(t*2),b);
    if(runes(p.sea.buoys,i))place(art.orb,0,a,3.15+.18*sin(t*3),b,t,.2,0,.57);
  }
  if(!view.lens) {
    const bob=(.097+.204*view.gust)*sin(t*2.35)+.11*abs(view.speed/18)*sin(t*4);
    const hull=reedInk(view)?art.reed[shipPart(0)?1:0]:shipPart(0)?art.emerald:ship;
    place(hull,1,x,bob,z,yaw,sin(t*1.54)*(.026+.094*view.gust)+lean,(.039+.049*view.gust)*cos(t*2));
    if(p.sea.cargo)place(art.cargo,1,x+sin(yaw)*1.19,bob,z+cos(yaw)*1.19,yaw,lean,0,.61);
    if(shipPart(4))place(art.orb,0,x+.36*sin(yaw),5.6+bob,z+.36*cos(yaw),t,0,0,.33);
  }
  const ghost=view.race?.phantom;
  if(ghost&&pass===0&&seaDist(ghost,view)>2.74){
    place(ship,3,ghost.x,.12*sin(t*2.4),ghost.z,ghost.yaw);
  }
  const w=view.visitor;
  if(w&&w.surface>.03&&!w.jade)place(art.dorsal,0,w.x,(-2.13+2.16*w.surface)*w.scale,w.z,w.yaw,.052*sin(t),.062*sin(t*1.4),w.scale);
  const creature=voyageWhale(view);
  if(creature){
    const a=creature;
    if(a.jade)place(art.jade,8,a.x,a.y,a.z,a.yaw,.3*sin(t*1.73)-.15,a.pitch,a.scale*1.16);
    else place(whale,2,a.x,a.y,a.z,a.yaw,.058*sin(t),a.pitch,a.scale);
    if(a.final)familyWake(place,whale,view.festival);
    else if(!a.jade&&p.sea.returns>0)place(whale,2,a.x-sin(a.yaw)*6,a.y*.68-1,a.z-cos(a.yaw)*6,
      a.yaw,.14,a.pitch-.16,.47*a.scale);
  }
}
function voyageEffects(c,camera,view){
  const {x,z,time:t}=view,unit=min(H,W);
  const point=(x,y,z)=>camera.screen(x,y,z);
  const visible=([x,y,d],margin=0)=>d>1.2&&x>-margin&&x<W+margin&&y>-margin&&y<H+margin;
  const flutter=seedRandom(1984);
  c.save();
  for(let j=0;j<22;j++){
    const a=flutter()*TAU+t*.068;
    const spot=point(57*sin(a)+x,8+flutter()*9+sin(t*1.27+j),83*cos(a)+z);
    if(visible(spot)&&spot[1]<H*.43)gull(c,spot[0],spot[1],clamp(unit*.72/spot[2],unit*.002,unit*.016),t*4+j,view.dusk>.4);
  }
  riverLights(c,camera,view);rainVeil(c,view);
  breathingSpray(c,camera,view);
  drawSpindrift(c,camera,view);
  const whale=voyageWhale(view);
  if(whale&&whale.y>-4&&lineOfSight(camera,whale.x,2,whale.z)){
    for(let j=0;j<64;j++){
      const q=mod(flutter()+t*.53,1);
      const swirl=(.98+q*4.2)*whale.scale,trail=3.6+q*7.6;
      const pos=point(whale.x+sin(j)*swirl-trail*sin(whale.yaw),4.92*sin(q*PI),whale.z+cos(j)*swirl-trail*cos(whale.yaw));
      if(!visible(pos)||pos[2]>140)continue;
      const r=clamp(8*unit/(155*pos[2]),.72,3.4);
      oval(c,pos[0],pos[1],r,r*1.46,'#dbfffee0');
    }
  }
  if(view.postcard||view.lens||view.festival>0){c.restore();return;}
  showDrifts(c,view,camera);
  if(silverShoal())silverMurmur(c,view,camera);
  drawSeaLanes(c,camera,view);
  lanternPath(c,camera,view);
  const source=view.path[1]&&view.path.length>2?view.path[1]:view.sight;
  for(const [id,g] of tideLocks.entries()){
    const d=Math.hypot(g.x-x,g.z-z);
    if(d>144)continue;
    const light=point(g.x,16.08,g.z);
    if(visible(light)&&d>13&&lineOfSight(camera,g.x,16.08,g.z)){
      const size=unit*1.98/light[2],color=runes(p.sea.open,id)?'#66ffe0':'#ffb838';
      glow(c,light[0],light[1],size*2.6,color,.43);
      sparkle(c,light[0],light[1],size*.62,color,t*.38);
    }
    if(runes(p.sea.open,id)){
      const rng=seedRandom(150);
      for(let j=0;j<65;j++){
        const idx=mod(t*.264+rng(),1);
        const p0=point(g.x+6*sin(j*3.31),.39+sin(idx*PI)*.25,g.z-9+idx*60);
        if(visible(p0)&&p0[2]<67&&lineOfSight(camera,g.x+6*sin(j*3.31),.4,g.z-9+idx*60)){
          const r=clamp(.12*unit/p0[2],.52,3.12);
          oval(c,p0[0],p0[1],r,r*.61,'#affffd');
        }
      }
    }
  }
  for(const [i,q] of [...grounds,...caches].entries()){
    const shoal=i<grounds.length;
    const d=Math.hypot(q.x-x,q.z-z);
    if(d>(shoal?115:88))continue;
    const pos=point(q.x,.7,q.z);
    if(!visible(pos,33)||!lineOfSight(camera,q.x,.7,q.z))continue;
    const [u,v,r]=pos,w=clamp(3.4*unit/r,3,unit*.22);
    if(shoal){
      for(let j=0;j<7;j++){
        const a=t*(.52+j*.012)+j*2.41+i,dist=3+1.61*sin(j*3.7);
        const r0=sin(t*2.31+j*4.91+i);
        const pt=point(q.x+dist*cos(a),.12,q.z+dist*sin(a));
        if(!visible(pt)||abs(r0)>.66)continue;
        const s=clamp(.66*unit/pt[2],1,unit*.04);
        c.globalAlpha=.81-abs(r0);
        oval(c,pt[0],pt[1],s*1.64,s*.36,null,q.night?'#acffff':'#ffe5a3',1.12*pixels);
      }
      c.globalAlpha=1;
    }else{
      const color=runes(p.sea.finds,i-grounds.length)?'#81e6ff':'#ffd779';
      glow(c,u,v-w*.26,w,color,.44);
      sparkle(c,u,v-w*.41,w*.31,color,t*.56);
      for(let j=0;j<19;j++){
        const a=j*2.39,q=mod(t*.37+j*.31,1);
        const bx=u+1.12*w*cos(a)*(.4+q),by=v+w*.11*sin(a)-w*q*q*.37;
        c.globalAlpha=1-q;
        oval(c,bx,by,w*.037,w*.044,'#c5fff93b','#eafffb',.97*pixels);
      }
      c.globalAlpha=1;
      oval(c,u,v+w*.22,w*(.86+.25*sin(t)),w*.15,null,color,1.2*pixels);
    }
  }
  const aim=source&&point(source.x,source.type==='lock'?3.5:2.7,source.z);
  if(aim&&visible(aim)&&aim[2]>14&&aim[2]<200&&(!view.inReach||view.inReach.type==='port')){
    const [u,v,d]=aim,r=clamp(1*unit/d,8*pixels,24*pixels);
    c.save();c.translate(u,v+sin(t*2.5)*r*.26);
    glow(c,0,-r,r*3,'#ffbd43',.6);
    c.rotate(PI*.25);
    c.fillStyle='#ffdf79';c.lineWidth=r*.14;c.strokeStyle='#fff6bb';
    c.strokeRect(-r*.55,-r*.55,r*1.1,r*1.1);
    c.fillRect(-r*.27,-r*.27,r*.54,r*.54);
    c.restore();
  }
  const speed=abs(view.speed);
  if(speed>7&&!p.motion){
    for(let j=0;j<55;j++){
      const q=mod(t*.81+flutter(),1),s=j%2===0?-1:1;
      const back=1+q*(speed*.61),side=s*(.68+q*4.61);
      const pt=point(x-sin(view.yaw)*back+cos(view.yaw)*side,.41+sin(q*PI)*(.88+flutter()*.58),
        z-cos(view.yaw)*back-sin(view.yaw)*side);
      if(!visible(pt))continue;
      const r=unit*clamp(.0005+speed*.00014,.0005,.004)*flutter();
      c.globalAlpha=clamp((speed-7)*.11)*(1-q);
      oval(c,pt[0],pt[1],r,r*1.4,'#e1ffff');
    }
  }
  c.restore();
}
// Direction gates, pulse wakes and whirlpools lie in the same plane as the boat.
function drawSeaLanes(c,camera,view){
  const t=view.time;
  c.save();
  const size=min(W,H);
  const p=(x,y,z)=>camera.screen(x,y,z);
  const nearHull=(x,y,d)=>d<1.22||d>115||x<-.3*W||x>1.3*W||y<-.25*H||y>1.25*H||
    (abs(x-W*.5)<.081*size&&y>H*.61&&y<H*.816&&d>view.distance);
  function curve3(pts,tint,width){
    c.beginPath();
    let first=true;
    for(const [x,y,d] of pts){
      if(nearHull(x,y,d)){first=true;continue;}
      if(first)c.moveTo(x,y);
      else c.lineTo(x,y);
      first=false;
    }
    c.strokeStyle=tint;c.lineWidth=width;c.stroke();
  }
  const mark=view.race?.points[view.race.index];
  if(mark){
    const d=seaDist(view,mark),r=view.race;
    const arc=[],radius=r.radius||9.3;
    const bx=cos(view.yaw),bz=sin(view.yaw);
    for(let i=0;i<=48;i++){
      const a=PI*i/48;
      arc.push(p(mark.x+radius*bx*cos(a),radius*sin(a)+.1,mark.z-radius*bz*cos(a)));
    }
    const w=clamp(size*.29/(d+4),1.5,8);
    curve3(arc,r.sharp?'#ff5177ad':'#fd861785',w*3.8);
    curve3(arc,r.sharp?'#ffe7fd':'#fff8b3',w);
    for(const side of [-1,1]){
      const path=[0,1.2,2.4].map(v=>p(mark.x+2.7*side*bx,v,mark.z-2.7*side*bz));
      curve3(path,view.speed>=12?'#7cfff9':'#fff8cbba',w*.74);
    }
    const next=r.points[r.index+1];
    if(next&&d<46){
      const yaw=bearingOf(mark,next),dx=sin(yaw),dz=cos(yaw);
      for(let j=0;j<3;j++){
        const dist=6+3.4*j+mod(t*4,3.4);
        const x=mark.x+dx*dist,z=mark.z+dz*dist;
        const pts=[-1,0,1].map(k=>p(x+k*dz*2-abs(k)*dx,.51,z-k*dx*2-abs(k)*dz));
        curve3(pts,'#52ffeabf',w*.67);
      }
    }
  }
  c.restore();
}
function whaleBloom(c,view){
  if(p.motion)return;
  const rng=seedRandom(94);
  const t=view.festival;
  c.save();c.globalCompositeOperation='lighter';
  const u=min(W,H);
  for(let i=0;i<305;i++){
    const q=mod(t*.137+rng(),1),x=W*(rng()+.022*sin(q*14+i)),y=H*(.68-.69*q+rng()*.19);
    const size=u*(.001+rng()**3*.005);
    c.globalAlpha=sin(PI*q)*clamp(t*.51)*.81;
    sparkle(c,x,y,size,i%2?'#ffc68d':'#6fddee',q*2);
  }
  c.restore();
  if(t>2.6)skyBloom(c,t-2.6);
}
function silverMurmur(c,v,cam){
  const u=min(W,H),t=v.time;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<38;i++){
    const side=i%2?1:-1,a=t*.21+i*1.31,d=12+22*mod(i*.22+t*.047,1);
    const x=v.x+d*sin(v.yaw)+side*(6+3*sin(a))*cos(v.yaw),z=v.z+d*cos(v.yaw)-side*(6+3*sin(a))*sin(v.yaw);
    const f=mod(i*.38+t*.56,1),h=.16+max(0,sin(f*TAU))**2*(.6+mod(i*.22,1));
    const [px,py,k]=cam.screen(x,h,z);
    if(k<1||px<0||px>W||!lineOfSight(cam,x,h,z))continue;
    const r=clamp(.22*u/k,1,12);
    c.globalAlpha=h>.18?.85:.32;
    oval(c,px,py,r,r*.34,'#8ffff8',null,0,-.85*cos(f*TAU));
    if(h>.98)sparkle(c,px+r,py,r*1.8,'#d1ffff',f*4);
    if(h<.23)oval(c,px,py,r*1.94,r*.33,null,'#88fff0',pixels);
  }
  c.restore();
}
