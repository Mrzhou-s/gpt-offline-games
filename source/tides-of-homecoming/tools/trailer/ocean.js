// Frame-indexed camera moves for the ocean unit. All coordinates are in the
// unmodified voyage map. Aim and the plane of focus can move independently.
function dolly(eye,target,fov,roll=0) {
  const ahead=vecUnit(...target.map((v,i)=>v-eye[i]));
  const bearing=Math.atan2(ahead[0],ahead[2]);
  const lateral=[cos(bearing),0,-sin(bearing)];
  const vertical=vecCross(ahead,lateral);
  const right=lateral.map((v,i)=>v*cos(roll)+vertical[i]*sin(roll));
  const up=vecCross(ahead,right);
  const f=1/Math.tan(fov*PI/360),lens=[f*H/W,f];
  function screen(x,y,z) {
    const d=[x-eye[0],y-eye[1],z-eye[2]];
    const dot=a=>a[0]*d[0]+a[1]*d[1]+a[2]*d[2];
    const depth=dot(ahead);
    return [(1+dot(right)*lens[0]/depth)*W*.5,(1-dot(up)*lens[1]/depth)*H*.5,depth];
  }
  return {eye,ahead,right,up,lens,bearing,screen};
}

function takeSea(name,t,u) {
  const {view:v,renderer}=window.seaUnit;
  const a=smooth(u);
  const slide=(l,r)=>lerp(l,r,u);
  const ease=(l,r)=>lerp(l,r,a);
  const shot={iris:5,glow:.23,exposure:.05,flash:0};
  v.shot=shot;
  const s=p.sea;
  Object.assign(s,{open:15,perfect:15,clock:480,inkStyle:0,levels:[0,0,0,0,0],seaSilk:0,lamp:false,buoys:15});
  p.aurora=false;
  Object.assign(v,{time:t+3,x:0,z:0,speed:0,yaw:0,lean:0,rain:0,gust:0,flow:0,mist:0,dusk:0,
    festival:0,weather:{yaw:1.14,strength:.7},calling:null,visitor:null,gates:[1,1,1,1],
    postcard:true,lens:null,previewInk:0});
  function frame(eye,target,fov,roll=0,iris=5,focus=0) {
    v.filmCamera=dolly(eye,target,fov,roll);
    shot.focus=focus||Math.hypot(...eye.map((d,i)=>target[i]-d));
    shot.iris=iris;
  }
  function ship(x,z,speed=0,yaw=0) {
    Object.assign(v,{x,z,yaw,speed});
    Object.assign(s,{x,z,yaw});
  }
  function evening(dusk=1,ink=1) {
    s.clock=1212;
    v.dusk=dusk;
    v.previewInk=s.inkStyle=ink;
  }
  function relative(x,y,z) {
    return [v.x+cos(v.yaw)*x+sin(v.yaw)*z,y,v.z+cos(v.yaw)*z-sin(v.yaw)*x];
  }
  function orbit(azimuth,rise,radius,height,fov,roll=0,iris=7){
    frame(relative(sin(azimuth)*radius,rise,-cos(azimuth)*radius),relative(0,height,0),fov,roll,iris);
  }
  switch(name){
    case 'lamp': {
      evening();
      ship(0,8);
      v.mist=.17;
      v.time=.85+t*.31;
      const x=6.28+.17*sin(v.time*.75+2);
      const y=.167+.11*sin(v.time*1.82+2);
      frame([x+slide(-1.63,.5),slide(.38,.98),slide(4.65,2.7)],
        [x+slide(-.44,1.04),y+.34+u*.15,8.625],slide(22,22),.018*sin(3*u),48);
      shot.paper=true;
      shot.glow=.31;
      shot.exposure=-.31;
      break;
    }
    case 'calf': {
      evening(1,0);
      ship(0,-47+u*4,1.7);
      v.time=1.6+t*.72;
      v.visitor={x:7-11*u,z:-41+u*2,yaw:-1.31,light:.99,air:.92,jade:0,scale:.76,surface:0,plume:0};
      frame([4-4*u,slide(18,30),-49],[3-3*u,0,-42],slide(38,32),slide(.16,-.12),2);
      break;
    }
    case 'scarf': {
      ship(0,-43+u*8,6);
      v.time=2+t*.66;
      const bob=.097*sin(v.time*2.35)+.11*abs(v.speed/18)*sin(v.time*4);
      frame(relative(slide(1.96,3.12),1.35+bob,slide(-.68,-.56)),
        relative(.01,1.34+bob,-1.15),39,ease(.04,-.04),54);
      break;
    }
    case 'canvas': {
      ship(0,slide(-44,-30),6);
      frame(relative(slide(1.85,-1.67),slide(.25,1.62),slide(-3.4,-5.1)),
        relative(.12,slide(2.2,3.45),.12),43,slide(.14,-.135),19);
      break;
    }
    case 'harbor': {
      const d=1-(1-u)**1.47;
      ship(0,-55+u*32,9);
      s.open=0;v.gates=[0,0,0,0];
      frame(relative(lerp(2,-6,d),lerp(1.15,12.2,d),lerp(-7.2,-21.5,d)),
        relative(lerp(1,4,d),lerp(2,2.3,d),lerp(.3,12,d)),lerp(47,53,d),-.025*sin(PI*u),6);
      break;
    }
    case 'skim': {
      ship(0,slide(-29,-6),13);
      v.lean=-.064;
      frame(relative(slide(-1.61,-4.77),.38+.28*u,slide(1.25,-5.5)),
        relative(.5,1.32+u*.46,1.11),46,slide(-.06,.062),11);
      break;
    }
    case 'shoal': {
      ship(19,-22,0,.6);
      s.clock=642;
      frame([slide(24.5,27.1),slide(.39,.84),-29],[27,.62,-21],22,-.05,19);
      break;
    }
    case 'wheel': {
      ship(-169,249,2);
      s.clock=622;
      v.time=5+t;
      frame([slide(-160,-153),slide(2.6,6),251],[-154.22,5.6,261],45,-.083,11);
      break;
    }
    case 'unseal': {
      ship(0,slide(-8,3),5);
      s.open=0;
      const lift=smooth(clamp(u*1.35));
      v.gates[0]=lift;
      v.flow=lift;
      frame([slide(-4.9,2),slide(.71,2.8),slide(7.8,13.84)],
        [0,slide(7.2,4),26],slide(53,43),slide(-.1,0),2);
      break;
    }
    case 'pass': {
      const z=slide(14,62);
      ship(0,z,16);
      v.flow=.67;
      v.lean=.04*sin(t*3.1);
      s.seaSilk=1;
      frame(relative(slide(3.17,-3.12),ease(.83,5.27),ease(-6.8,-14.1)),
        relative(0,2.34,1.38),slide(47,39),-.064*sin(u*PI*2),5);
      break;
    }
    case 'terraces': {
      ship(-164,slide(185,231),13);
      s.clock=655;
      s.levels[0]=2;
      frame([slide(-171,-157),ease(10,37),slide(173,199)],
        [slide(-189,-179),ease(9,4),slide(202,233)],slide(38,48),slide(.012,.105),4);
      break;
    }
    case 'twinDay':
    case 'twinNight': {
      if(name==='twinNight')evening(.96);
      ship(0,slide(447,490),11);
      v.time=t+4.82;
      s.seaSilk=s.inkStyle?2:1;
      orbit(slide(-.88,.63),ease(3.5,1.13),slide(10.8,9.2),2.44,41,.065*sin(u*TAU),10);
      break;
    }
    case 'palace': {
      evening(.95);
      ship(168,slide(187,214),9);
      s.seaSilk=2;
      frame([slide(142,159),slide(29,12),slide(160,193)],[slide(188,186),10,217],41,slide(.05,0),3);
      break;
    }
    case 'relic': {
      evening(.81);
      v.mist=.69;
      ship(179,slide(329,354),10);
      s.seaSilk=2;
      frame(relative(slide(17,4),slide(20,3),slide(-4,-10)),relative(0,1,4),44,-.09,6);
      break;
    }
    case 'lanterns': {
      evening(.98);
      ship(169,slide(246,260),5);
      v.time=8.1+t*.52;
      v.flow=.3;
      frame([slide(165,168),slide(.47,1.65),slide(237,247)],[169,3.2,266],42,0,13);
      break;
    }
    case 'dragon': {
      evening(.84);
      ship(196,102+u*9,3.4);
      v.time=1.01+4.87*u;
      v.calling={x:200,z:143,t:0,a:.08,k:1.03,jade:true,side:1};
      const beast=voyageWhale(v);
      frame([slide(190,208),ease(1.12,5.52),slide(117,109)],
        [beast.x+1.4,2.18+max(0,beast.y)*.62,beast.z],ease(35,36),-.029,10);
      shot.glow=.32;
      break;
    }
    case 'monsoon': {
      evening(.58);
      s.levels[0]=2;
      ship(-34+u*7,slide(341,383),21,.16);
      v.rain=.86;v.gust=.97;v.lean=slide(.22,-.13);
      v.time=5+t*1.37;
      s.seaSilk=2;
      shot.flash=.68*Math.exp(-abs(t-.39)*16)+.34*Math.exp(-abs(t-.586)*20);
      frame(relative(slide(-7,-2),slide(2.5,.49),slide(-5,-9)),relative(.84,2.24,1.5),47,slide(-.181,.061),7);
      break;
    }
    case 'sprint': {
      evening(.5);
      ship(0,slide(474,515),21);
      v.rain=.56;v.gust=.85;v.lean=-.079;
      s.seaSilk=2;
      frame(relative(3,slide(5.5,1.62),-9),relative(0,1.54,3),56,slide(.126,-.08),9);
      break;
    }
    case 'beacon': {
      evening(.74);
      ship(0,496);
      v.rain=.31;
      shot.flash=.67*Math.exp(-abs(t-.24)*12);
      frame([slide(-10,3),slide(8,15),slide(484,496)],[0,16,505],slide(36,29),-.087,7);
      break;
    }
    case 'hush': {
      evening(1,0);
      ship(0,slide(563,583),3.7);
      v.mist=ease(.82,.08);
      v.time=21+t*.45;
      frame([slide(-9,-6),slide(.44,1.28),v.z-13],[2,2.86,v.z+6],27,-.006,7);
      shot.exposure=-.21;
      break;
    }
    case 'rise': {
      evening(.94,0);
      p.aurora=true;
      ship(1,580+u*5);
      v.time=6.7+u*2.16;v.festival=.97+2.16*u;
      const b=voyageWhale(v);
      frame([slide(-28,-22),slide(.51,2.3),slide(607,609)],
        [b.x+7.8,3.85+.90*max(0,b.y),631],slide(38,41),-.025,6);
      break;
    }
    case 'escort': {
      evening(.99,0);
      p.aurora=true;
      ship(0,590+u*5,2);
      v.time=8.86+u*1.67;v.festival=3.13+u*1.67;
      const b=voyageWhale(v);
      frame([slide(14,16),slide(.87,7),slide(612,608)],
        [b.x+7.1,b.y+2.87,631],ease(37,36),slide(.035,-.012),11);
      break;
    }
    case 'chorus': {
      evening(.95,0);
      p.aurora=true;
      ship(0,slide(593,601),2);
      v.time=10.53+u*4.24;v.festival=4.8+u*4.24;
      frame([slide(-9,4),slide(3.7,10),slide(574.8,563.7)],
        [2+u*3,slide(6.32,4.4),622],slide(33,34),-.016*sin(u*PI),4);
      break;
    }
    case 'pod': {
      evening(.96,0);
      p.aurora=true;
      ship(-3,slide(592,597),3);
      v.festival=2.47+u*3.06;
      v.time=6.8+v.festival;
      frame([slide(-21,5),slide(19,9),slide(554,576)],[0,3,612],slide(38,39),-.035,2);
      break;
    }
    case 'distant': {
      evening(.96);
      p.aurora=true;
      ship(2,slide(570,600),8);
      s.seaSilk=2;
      v.festival=1.7+u*5.76;
      v.time=6.8+v.festival;
      frame([slide(16,-12),slide(3.4,7.2),slide(541,568)],[0,5,614],slide(29,32),0,3);
      break;
    }
    case 'north': {
      evening(1);
      p.aurora=true;
      ship(0,slide(552,591),6);
      s.seaSilk=2;
      frame([slide(-16,-8),slide(8,1.9),v.z-13],[3,6,610],50,0,6);
      break;
    }
    default:throw Error('Unknown take '+name);
  }
  anim=v.time;
  ctx.save();
  if(!renderer.paint(ctx,v))throw Error('WebGL 2 unavailable');
  ctx.restore();
  if(shot.paper){
    const x=6.28+.17*sin(v.time*.75+2);
    const y=.167+.11*sin(v.time*1.82+2);
    const [cx,cy,depth]=v.filmCamera.screen(x,y+.39,8.625);
    const radius=H*v.filmCamera.lens[1]*.35/depth;
    const rng=seedRandom(143);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    glow(ctx,cx,cy,radius,'#ff922a',.245);
    for(let j=0;j<54;j++){
      const age=mod(rng()+t*(.08+.086*rng()),1);
      const px=cx+radius*((rng()-.5)*3.5+sin(age*4+j)*.18);
      const py=cy+radius*(.58-age*1.64);
      const size=radius*(.003+rng()**4*.016);
      const opacity=sin(age*PI)**2*(.45+.37*cos(j+t*3.48));
      glow(ctx,px,py,size*4,'#ff9234',opacity*.34);
      glow(ctx,px,py,size,'#fffcd6',opacity);
    }
    ctx.restore();
  }
  return canvas;
}
