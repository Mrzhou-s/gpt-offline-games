// A harbour keeps its festival at both scales: the model on the chart
// and the paper theatre above the twelve-metre jetty.
const seasons=[
  ['归帆晴日',0,'木栈桥与橘灯，造船厂最初的模样。'],
  ['鲤风长空',1480,'红帆港悬起金鳞鲤幡，岛上有追风的纸鸢。'],
  ['月兔灯市',1960,'泊位竖起月轮门，玉兔摇着小船来赶灯市。']
];
function dressTown(){
  const s=p.sea;
  const lines=seasons.map(([title,cost,info],i)=>{
    const on=s.theme===i,owned=runes(s.charter,i);
    return row(['island','fish','moon'][i],title,info,command('dress',i,on?'布置中':owned?'换上':cash(cost),on?'ghost small':'confirm small',on||!owned&&p.coins<cost));
  });
  panel('母港节装',moneyBar('归潮岛与红帆港共用')+desc('永久收藏，免费换装。岛上看花会，回到船上看看栈桥的变化。')+
    lines.join('')+actions(command('plans',0,'建筑图纸'),command('close',0,'回到岛上','confirm')));
}
function dressQuay(c,dark){
  const moon=p.sea.theme===2;
  if(!p.sea.theme)return;
  c.save();
  for(const sign of [-1,1]){
    for(let k=0;k<8;k++){
      const x=sign*(23+k*59),y=225-abs(x)*.49;
      const color=moon?(k%2?'#48cdc6':'#ffe4a7'):(k%2?'#fe6053':'#ffe689');
      if(k)curve(c,[x,y-35,x-sign*29.5,y-1,x-sign*59,y-6],'#693741',2.5);
      curve(c,[x,y,x,y-43],'#6c3549',5);curve(c,[x,y,x,y-43],'#ffd595',1.5);
      oval(c,x,y-38,9,11,color,'#864537',1.5);
      oval(c,x,y-38,4,10,'#fff8c49c');
      if(dark)glow(c,x,y-38,36,color,.76);
    }
  }
  c.restore();
}
function windCarp(c,t,x,y,k,fire){
  const tint=fire?'#de3d32':'#147f8c',light=fire?'#ffb343':'#65eeeb',ink='#3b2540';
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(-.18+.067*sin(t*1.69));c.lineJoin='round';
  // Three streamers trail the flattened, split tail.
  for(let j=-1;j<=1;j++){
    const hue=j===0?'#fff1a0':tint;
    for(let n=0;n<2;n++)curve(c,[158,j*18,227,34*cos(t*2.33+j*.7)+j*23,227,j*28-32*sin(3*t),299,16*sin(t*2.6+j)+j*19],n?hue:ink,n?5:8);
  }
  const bend=i=>i*i*.001*sin(4*t-i*.033);
  const rx=i=>39*pow(abs(1-i/206),.56)+max(0,i-124)*.7;
  const path=new Path2D();
  for(const s of [-1,1]){
    for(let i=0;i<=170;i+=5){
      const u=s<0?i:170-i;
      path.lineTo(u,bend(u)+s*rx(u));
    }
    if(s<0)path.lineTo(145,bend(145));
  }
  path.closePath();c.fillStyle=linear(c,0,-35,0,33,light,tint,tint,'#fff2b5');c.fill(path);
  c.strokeStyle=ink;c.lineWidth=3;c.stroke(path);
  c.save();c.clip(path);
  for(let i=0;i<6;i++)for(let j=-2;j<=2;j++){
    const xx=46+i*17,yy=bend(xx)+(j+.5*(i%2))*16;
    curve(c,[xx,yy-8,xx+21,yy,xx,yy+8],'#ffefa3',2.8);
  }
  c.restore();
  oval(c,0,0,10,39,ink,'#ffe691',5);
  oval(c,26,-7,15,16,'#fff3b0',ink,2.4);
  oval(c,23,-6,9,11,ink);
  oval(c,20,-10,3,3,'#fff');
  c.restore();
}
function pageantSky(c,t,dark,cx,cy,unit){
  const i=p.sea.theme;
  if(!i)return;
  const u=min(W/1024,H/794);
  c.save();
  if(i===1){
    const x=cx-292*u,y=H*.19+sin(.66*t)*12*u;
    const pole=[cx-308*unit,cy-66*unit];
    for(let n=0;n<2;n++){
      const k=u*(.94-n*.37),a=x+(n?60*u:0),b=y+n*83*u;
      curve(c,[...pole,a-80*u,lerp(pole[1],b,.77),a-32*k,b+4*k],'#fff4c7',max(.94,2*u));
      for(const s of [-1,1])curve(c,[a-32*k,b+4*k,a+s*6*k,b+s*36*k],'#ffedd2',1.65*k);
      windCarp(c,t+n*.32,a,b,k,!n);
    }
  }else{
    const x=cx-(334+28*cos(.32*t))*u,y=H*.384+sin(t*1.55)*4*u;
    c.save();c.translate(x,y);c.scale(u*.84,u*.84);
    rabbitParade(c,t,dark);
    c.restore();
    const rnd=seedRandom(723);
    for(let j=0;j<31;j++){
      const a=rnd(),b=rnd(),r=(4+rnd()*11)*u;
      const xx=W*a+sin(t*.41+j)*u*29,yy=(1-mod(b+.017*t,1))*H*.63;
      c.globalAlpha=clamp(min(yy/H,.61-yy/H)*6)*.86;
      glow(c,xx,yy,3*r,'#ffab46',.58);
      oval(c,xx,yy,.71*r,r,'#ff9f37','#c75742',u);
      oval(c,xx,yy,.48*r,r*.95,'#fff2ad');
      curve(c,[xx-r*.28,yy+r,xx+r*.28,yy+r],'#723a36',2*u);
    }
  }
  c.restore();
}
// The gateway has footings on either side of the existing dock, not
// in the navigable water. Hinged windsocks follow the local wind.
function festivalPier(model){
  const a=shipyard(),{box,column,hoop,rod,ball,face,ellipse,skin}=a,upload=()=>model(a.pack());
  const ink='#30314b',gold='#ffbb49',wood='#a43731',ivory='#fff5bc';
  for(const moon of [false,true]){
    const w=moon?2.61:2.05,lacquer=moon?'#185c69':wood;
    for(const s of [-1,1]){
      const x=s*w,h=moon?2.7:6.3;
      column(x,-1,0,.296,.157,h+1,lacquer,8);
      for(const y of [.7,.97,h-.26])column(x,y,0,.297,.28,.169,gold,8,1);
      ball(x,h,0,.264,.33,.264,ivory,4,8,1);
      if(!moon){
        rod([x,h-.7,0],[0,h-1.41,0],.058,ink);
        for(const j of [.28,.59,.86]){
          const y=h-1.41+.71*j;
          rod([x*j,y,0],[x*j,y-.4,0],.021,wood);
          ball(x*j,y-.54,0,.216,.342,.216,j===.59?ivory:gold,4,6,1);
        }
        rod([x,4.9,0],[x,9.28,0],.061,ink);
        column(x,9.27,0,.159,.09,.271,gold,8,1);
      }
    }
    if(moon){
      hoop(0,3.8,0,2.9,.172,0,ink,0,36);
      hoop(0,3.8,.117,2.83,.101,0,ivory,1,36);
      hoop(0,3.8,.019,3.14,.056,0,gold,1,36);
      for(let j=0;j<9;j++){
        const x=(j-4)*.68;
        const y=3.8+Math.sqrt(8.41-x*x);
        column(x,y-.53,.1,.052,.052,.53,ink,5);
        ball(x,y-.65,.1,.235,.36,.235,j%2?'#3ed9ce':gold,4,7,1);
      }
      for(const s of [-1,1]){
        ball(.21*s,7.53,.02,.153,.612,.159,ivory,5,8,1);
        ball(.21*s,7.57,.07,.102,.523,.15,'#ff9979',4,8,1);
        box(2.22*s,1.99,0,.89,.25,.65,ink);
        for(let j=0;j<4;j++)ball((1.99+j*.18)*s,2.24,.26,.19,.26+.137*sin(j),.17,'#58e9db',3,6,1);
      }
      ball(0,6.95,.13,.646,.58,.534,ivory,6,10,1);
      for(const s of [-1,1])ball(.22*s,6.94,.61,.06,.094,.061,ink,3,6);
      ball(0,6.84,.656,.065,.038,.035,'#fb6859',3,5);
    }
    if(!moon)a.fair=upload();else a.moon=upload();
  }
  const fish=[];
  for(const red of [true,false]){
    const deep=red?wood:'#0f888d',light=red?'#ff8643':'#4ac9d4';
    const body=(z,w)=>arrayOf(12,j=>[sin(TAU*j/12)*w*.82,cos(TAU*j/12)*w,z]);
    const rings=[[0,.36],[.088,.39],[.118,.361],[.68,.47],[.779,.48],[1.54,.35],[1.686,.319],[2.42,.188]];
    for(let i=1;i<rings.length;i++)skin(body(...rings[i-1]),body(...rings[i]),[ink,gold,deep,ivory,light,gold,deep][i-1]);
    for(const s of [-1,1]){
      ball(s*.366,.087,.428,.045,.15,.142,ivory,4,8,1);
      ball(s*.408,.109,.42,.043,.092,.081,ink,4,7);
      face([[0,.14*s,2.31],[0,.54*s,3.1],[0,0,2.83],[0,-s*.17,2.3]],light);
      rod([0,0,0],[0,s*.342,.09],.017,ivory);
      rod([0,.54*s,3.1],[0,.55*s,3.77],.021,gold,1);
      for(let k=0;k<4;k++)ball(s*(.314-k*.02),0,.94+k*.157,.04,.046,.04,ivory,3,5,1);
    }
    fish.push(upload());
  }
  return {fair:a.fair,moon:a.moon,fish};
}
function hangBanners(place,v,gate){
  if(!p.sea.theme||v.z>114||abs(v.x+19)>142)return;
  const x=-19.64,z=-27.81,t=v.time;
  place(p.sea.theme===2?gate.moon:gate.fair,0,x,0,z,1.612);
  if(p.sea.theme===1){
    const a=weatherSample(v).yaw;
    for(const s of [-1,1]){
      const h=sin(t*1.66+s)*.104;
      place(gate.fish[0],7,x-s*.09,8.79,z+s*2.05,a,h,h-.18);
      place(gate.fish[1],7,x-s*.09,7.316,z+s*2.05,a+.27,h,-h-.078,.74);
    }
  }
}
