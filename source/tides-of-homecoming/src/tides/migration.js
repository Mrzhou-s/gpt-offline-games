// Hand-placed swimming grounds. Each track (including nose and tail) has
// measured clearance from the rock bars. Time and position, never camera
// direction, determine the animals' trajectories. The player can follow one.
const soundBanks=[
  [9,-41,16,15,0,'晚霞湾的小鲸','它把船铃当作母亲的声音，守着西南的旧桅杆。'],
  [45,121,23,19,1,'双流青蛟','它常绕着破鱼笼游，里面的鱼都从那道缺口逃走了。'],
  [-126,125,27,18,0,'风铃长须鲸','顺着须尖指去的西南方，红叶底下还拴着一条小船。'],
  [202,143,24,16,1,'萤川玉角蛟','铃铛滩的两串铃，风吹过时只响一串，它替另一串和声。'],
  [-194,368,26,19,0,'风谷白鳍鲸','那封信沉在西边的深谷里，纸上还留着风车的桐油味。'],
  [14,313,20,15,0,'星屿花背鲸','瓶里的歌谱还缺最后两个音。靠近它，你就听全了。'],
  [177,365,25,18,1,'织梦银须蛟','船坞的镜片碎了，水下每个碎片里都有一轮月亮。'],
  [-8,573,22,18,0,'北辰母鲸','它把最轻的一句留给小鲸，隔着一整片海，等它回声。']
].map(([x,z,rx,rz,jade,name,story],id)=>({x,z,rx,rz,jade,name,story,id,type:'song'}));
// A sky flight points back to a living, moving animal, not to a menu.
// Chart it for good, but only light its trail for one watch.
function starBank(){
  const s=p.sea;
  return s.starUntil>s.clock?soundBanks[s.lodeStar-1]:null;
}
function guidingStar(){
  const q=starBank();
  return q&&p.sea.target===39+q.id?q:null;
}
function scatterStars(night,n){
  const s=p.sea;
  function cost(q){
    const d=seaDist(q,s);
    return Math.min(d,420)+Number(q.jade!==Number(night))*116+
      Number(d<40)*265+Number(runes(s.calls,q.id))*294+Number(runes(s.finds,q.id))*490;
  }
  const site=soundBanks.filter(q=>routeBlock(q)<0).sort((a,b)=>cost(a)-cost(b))[0];
  if(!site)return '';
  const span=n>=22?150:90;
  s.lodeStar=site.id+1;
  s.starUntil=s.clock+span;
  uncover(site,56);
  return '星路亮起 '+span+' 秒 · '+site.name+'<br>跟着星光松帆听潮，可借它的回声下潜';
}
function laneCountdown(){
  const q=starBank();
  if(!q)return '';
  return '星路 · '+q.name+'　'+Math.ceil(p.sea.starUntil-p.sea.clock)+' 秒';
}
function songAid(id){
  return p.sea.bell===1+id&&p.sea.clock<p.sea.songTide;
}
function lanternPath(c,cam,v){
  const q=guidingStar();
  if(!q||v.race||v.path.length<2||v.range<19)return;
  const color=q.jade?'#54eafc':'#ffb948',shine=q.jade?'#b7fffc':'#ffffbd';
  const unit=min(W,H),t=v.time;
  const cadence=p.motion?0:mod(t*5.1,5.8);
  let next=6+cadence,from=v,index=0;
  c.save();
  for(let i=1;i<v.path.length&&index<14;i++){
    const to=v.path[i],d=seaDist(from,to);
    if(d<.1)continue;
    const dx=(to.x-from.x)/d,dz=(to.z-from.z)/d;
    while(next<d&&index<14){
      const a=next,r=(index%2?-1:1)*(1.65+.37*sin(.57*a+1.43*t));
      const x=from.x+dx*a+dz*r,z=from.z+dz*a-dx*r;
      const h=1.04+.39*sin(2.13*t+.64*a);
      next+=5.8;index++;
      const [u,y,k]=cam.screen(x,h,z);
      if(k<5||u<0||u>W||y<0||y>H||!lineOfSight(cam,x,h,z))continue;
      const p1=cam.screen(x,.15,z);
      const size=clamp(unit*.46/k,3.5*pixels,15*pixels);
      const pulse=.55+.45*sin(t*3.24+index);
      const alpha=clamp((93-k)/39)*clamp((seaDist(v,{x,z})-5)/4);
      if(!alpha)continue;
      c.globalAlpha=alpha*.59;
      oval(c,p1[0],p1[1],size*2.3,size*.5,null,color,1.34*pixels);
      glow(c,u,y,size*3.4,color,.69);
      oval(c,u,y,size*.36,size*.43,q.jade?'#165796':'#aa631d',shine,1.2*pixels);
      c.globalAlpha=alpha;
      sparkle(c,u,y,size*(.91+pulse*.45),shine,.15*sin(t));
      if(!p.motion){
        for(let n=1;n<6;n++){
          const u0=n/6;
          const [a,b]=cam.screen(x-dx*u0*2,h+.3*sin(n*.9+t),z-dz*u0*2);
          c.globalAlpha=alpha*(1-u0);
          oval(c,a,b,size*.2,size*.2,shine);
        }
      }
    }
    next-=d;
    from=to;
  }
  c.restore();
}
function singerAt(q,clock){
  const tick=clock-480,phase=tick*(q.jade?.151:.123)+q.id*1.799-.694;
  const x=q.x+sin(phase)*q.rx,z=q.z+cos(phase)*q.rz;
  const yaw=Math.atan2(q.rx*cos(phase),-q.rz*sin(phase));
  const breath=mod(tick*.078+q.id*.431+.28,1);
  const air=sin(PI*breath)**2;
  return {x,z,yaw,id:q.id,jade:q.jade,scale:q.jade?.97:q.id?.752:.592,air,breath};
}
function migrationStep(v,dt){
  const s=p.sea;
  let best=85,w=null;
  if(!v.festival&&!v.lens&&!v.race&&!voyageWhale(v))for(const site of soundBanks){
    if(abs(site.x-v.x)>115||abs(site.z-v.z)>115)continue;
    const animal=singerAt(site,s.clock);
    const d=seaDist(v,animal);
    if(d<best){best=d;w=animal;}
  }
  v.visitor=w;
  if(!w){v.listen=0;return;}
  w.distance=best;w.light=1-smooth(clamp((best-46)/38));
  w.surface=w.light*smooth(clamp((best-4)/5))*smooth(clamp((w.air-.17)/.44));
  w.plume=w.jade?0:w.surface*smooth(clamp((w.breath-.31)*13))*smooth(clamp((.54-w.breath)*11));
  if(w.id!==v.listening){v.listen=0;v.listening=w.id;}
  const called=starBank()?.id===w.id;
  if(best>24||(!called&&(s.miles<20||s.songTide>s.clock))||portHere()>=0){v.listen=0;return;}
  // A nudge of the helm shouldn't erase an entire phrase. Full throttle
  // drowns it out; the outer six metres are a falloff zone, not a hard edge.
  if(abs(v.speed)>2.6||best>18){
    const noise=clamp((abs(v.speed)-2.6)/9)+clamp((best-18)/6);
    v.listen=max(.001,(v.listen||0)-dt*(.24+.86*noise));return;
  }
  v.listen=(v.listen||0)+dt;
  if(v.listen<2.45)return;
  const first=!runes(s.calls,w.id);
  v.listen=0;s.calls|=1<<w.id;s.songTide=s.clock+90;
  if(called){s.lodeStar=0;s.starUntil=0;}
  s.bell=1+w.id;
  uncover(caches[w.id],70);
  audio.play(w.jade?'sonar':'distant');audio.play('pearl',w.jade?784:392);
  if(s.target===39+w.id)s.target=runes(s.finds,w.id)?needSeal():14+w.id;
  notice(soundBanks[w.id].name+' · '+(first?'听见了「'+caches[w.id].name+'」 · ':'')+'鱼汛与声呐增强 90 秒',3.5);
  save();
}
function songHint(v){
  const w=v.visitor;
  if(!w||!v.listen)return '';
  const name=soundBanks[w.id].name;
  const done=min(100,round(v.listen/2.45*100));
  return name+'　'+(w.distance>18?'再靠近一点':abs(v.speed)>2.6?'松帆，听水下的歌':'听潮 '+done+'%');
}
function soundsBook(){
  const s=p.sea;
  const road=starBank();
  return (road?row('stars',laneCountdown(),'跟随星路，接近时松帆。',command('course',39+road.id,'随行','confirm small')):'')+
    (s.bell&&s.songTide>s.clock?row('bubble',caches[s.bell-1].name+' · 回声 '+Math.ceil(s.songTide-s.clock)+' 秒','现在下潜，声呐冷却减至 4 秒。',command('course',13+s.bell,'去下潜','confirm small')):'')+
    desc('听潮 '+bits(s.calls)+' / 8　·　驶近游过的鲸或蛟，松帆慢行片刻，它会指出一处沉宝，招来九十秒稀有鱼汛。按 C 俯瞰海面。')+
    soundBanks.map(q=>{
      const heard=runes(s.calls,q.id),known=heard||surveyed(q);
      const title=(known?q.name:seaRegion(q)+' · 未知歌声');
      return row(q.jade?'moon':'whale',title,heard?q.story:known?'在这一带巡游，靠近后松帆。':'先到附近测绘海图。',
        !known?'':heard&&!runes(s.finds,q.id)?command('course',14+q.id,'找沉宝','confirm small'):command('course',39+q.id,'听潮','ghost small'));
    }).join('');
}

// RGB mask atlas. R: body, G: bioluminescence, B: gold speckles.
// The sea shader projects it BELOW waves, bends the silhouette and
// scatters highlights. Islands, ships and the dorsal ridge retain depth.
let tidePatterns=null;
function spiritMasks(){
  if(tidePatterns)return tidePatterns;
  const panel=surface(768,576),c=panel.getContext('2d'),rng=seedRandom(41);
  c.fillStyle='black';c.fillRect(0,0,panel.width,panel.height);
  c.lineJoin='round';c.lineCap='round';
  for(const jade of [0,1]){
    c.save();c.translate(192+384*jade,288);c.scale(15,-15);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.shadowColor='#00ff00';c.shadowBlur=17;
      const outline=jade?
        'M0 12 Q1.4 12 1.34 10 L1.92 8.5 L3.8 9.5 L2.32 7.3 L4.4 8.1 Q3.68 5.4 1.14 5.1 Q1.28 4.9 4.87 2.49 L3.55 2.6 Q3.46 1.7 1.05 2.1 Q.69 -4 .39 -9 Q1.65 -11.9 1.8 -14.3 L.57 -13 L0 -15.5Z':
        'M0 13 Q5.1 12.4 4.3 4.2 C7.8 3.7 9.3 .5 10.68 -2.5 Q8.7 -2.9 4 -1 C3.42 -3.4 1.68 -6.1 .88 -11.9 Q4 -12.4 7.62 -16.9 Q3.7 -16.96 0 -15.3 Z';
      stroke(c,outline,'#00c700',.17,'#ff0000');
      c.shadowBlur=0;
      const edge=jade?'M1.04 9 Q1.76 11.43 3.8 11.5 T4.22 6.17 M1 3.6 L3.47 2.66 M1.6 8.6 L3.5 11.9 L2.8 9.2':
        'M.14 12.3 Q4.4 11.5 3.95 5.6 M4.29 3.6 Q7.18 3.63 10 -2.1 M.45 -12.72 Q4 -13.7 6.8 -16.2';
      stroke(c,edge,'#00f6cf',.12);
      for(let j=0;j<21;j++){
        const y=10.8-j*1.06,x=(jade?.94:3.32)*(y>5?1:clamp((y+13)/18));
        if(j%2===0)curve(c,[0,y,x*.88,y-.8],'#ff6920',.075);
        for(let k=0;k<3;k++){
          const r=rng()**2*.127+.024;
          oval(c,x*rng(),y-rng(),r,r,j%5===2?'#ffffff':'#ff9f21');
        }
      }
      oval(c,jade?1.48:4,8.18,.26,.49,'#ffffff');
      c.restore();
    }
    c.restore();
  }
  return tidePatterns=panel;
}
function dorsalModel(){
  const {skin,ellipse,face,rod,pack}=shipyard();
  let last;
  for(const [level,width,length,back] of [[-1.52,3.05,8,1],[-.2,2.25,6.5,1],[.36,1.71,4.8,.31],[.72,.84,2.65,-.8],[.97,.1,.74,-2]]){
    const ring=ellipse(0,level,back,width,length,16);
    if(last)skin(last,ring,['#193b61','#285b88','#264f76','#1a3555']);
    last=ring;
  }
  for(const s of [-1,1]){
    const a=[0,2.02,-3.48],b=[s*.36,.46,-3.2],d=[s*.09,1.72,-2.55],e=[0,.53,.25];
    face([e,d,b],'#234876');face([d,b,a],'#0b4269');
    rod(a,d,.061,'#aafffd',1);
    rod(d,e,.085,'#48d3e0',1,.024);
    for(let i=0;i<7;i++)rod([s*(.84+.05*sin(i)),.645,1.09-i*.57],[s*(1.41+.04*sin(i)),.351,.49-i*.57],.044,'#73e4ea',1,.016,4);
  }
  return pack();
}
function breathingSpray(c,cam,v){
  const w=v.visitor;
  if(!w||w.plume<.02)return;
  const x=w.x+2.35*sin(w.yaw),z=w.z+2.35*cos(w.yaw);
  if(!lineOfSight(cam,x,.8,z))return;
  const [cx,cy,d]=cam.screen(x,.68,z);
  if(d<5||cx<-W*.15||cx>W*1.15)return;
  const a=cam.screen(v.x,2.7,v.z);
  if(d>a[2]&&abs(cx-a[0])<W*.073)return;
  const wind=sin(v.weather.yaw-cam.bearing)*v.weather.strength;
  const unit=H*cam.lens[1]*.5/d;
  c.save();c.translate(cx,cy);
  c.scale(unit*w.scale,unit*w.scale);
  c.globalAlpha=w.plume*.27;
  glow(c,0,-3,4.4,'#b7ffff',.54);
  const rng=seedRandom(767);
  for(let j=0;j<96;j++){
    const q=mod(rng()+v.time*(.61+rng()*.49),1),k=(rng()-.5)*5.3;
    const y=-(3.9+rng()*3.5)*4*q*(1-q)*(.4+.6*w.plume);
    const dx=(wind+k)*q*(.18+q*.93);
    const r=.021+rng()*.141;
    c.globalAlpha=w.plume*(1-q)*.81;
    oval(c,dx,y,r,r*1.72,'#daffff');
  }
  c.restore();
}
