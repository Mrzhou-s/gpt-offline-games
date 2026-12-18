// Tide instruments: the stage and timing preferences never change the soundtrack clock.
const hallNames=['双境栈桥','云灯邮局','赤霞鼓阵'];
const hallPrices=[0,740,1020],folioPrices=[0,0,0,620,880];
let hallChoice=p.sea.backdrop;
function ownsFolio(i){
  return runes(p.sea.folios,i)||i===3&&bits(p.sea.letters)>=2||i===4&&bits(p.sea.festivals)>=2;
}
function buyHere(){
  return portHere()>=0&&!leg&&!game.cup;
}
function purchaseMusic(hall,id){
  const cost=(hall?hallPrices:folioPrices)[id];
  if(!buyHere()||!cost||p.coins<cost||(hall?runes(p.sea.halls,id):ownsFolio(id)))return;
  p.coins-=cost;
  if(hall){p.sea.halls|=1<<id;p.sea.backdrop=hallChoice=id;}
  else p.sea.folios|=1<<id;
  save();audio.play('buy');duetIntro();
}
const rollScale=()=>(4+p.sea.rollSpeed)/4;
const bestScore=i=>max(...p.sea.stats.slice(i*6,i*6+6),i<3?100*max(p.duets[i],p.duets[i+3]):0);
function gradeAt(points){return points>=9600?'S':points>=8800?'A':points>=7000?'B':'C';}
function scoreName(score,honor=0){
  return gradeAt(score)+(honor===2?' · AP':honor?' · FC':'');
}
function stageOptions(hasNotes){
  const s=p.sea,locked=!runes(s.halls,hallChoice),price=hallPrices[hallChoice];
  const opts=`<div class="stageGrid">${tabs(hallNames.map((name,i)=>name+(runes(s.halls,i)?'':' · '+hallPrices[i])),hallChoice,'stagePick')}</div>`;
  const buy=locked?actions(command('buyHall',hallChoice,(buyHere()?'布置':'靠港布置')+' · '+cash(price),'ghost small',!buyHere()||p.coins<price)):'';
  const speed=`<div class="compensate">${command('rollSpeed',-1,'−','ghost small',!s.rollSpeed)}<span>流速 ${rollScale().toFixed(2)}×</span>${command('rollSpeed',1,'+','ghost small',s.rollSpeed===4)}</div>`;
  const offset=`<div class="compensate">${command('timing',-10,'−','ghost small',s.songOffset<=-180)}<span>偏移 ${s.songOffset>0?'+':''}${s.songOffset} ms</span>${command('timing',10,'+','ghost small',s.songOffset>=180)}</div>`;
  return opts+buy+(hasNotes?'<div class="duetOpts">'+speed+offset+'</div>':'');
}
function paintStageSample(){
  const canvas=$('stagePeek');
  if(!canvas)return;
  makeFestival(canvas.width,canvas.height,'poster',hallChoice)(canvas.getContext('2d'),3.2,[.32,.34],.55);
}
function duetPlate(i){
  const canvas=surface(1392,852),c=canvas.getContext('2d');
  const skin=i===3?1:i===4?2:0;
  const draw=makeFestival(canvas.width,canvas.height,false,skin);
  const t=[1.7,2.7,4.9,3.8,4.4][i];
  const cast=draw(c,t,[.86,.77],1,null,null,.73);
  if(i===3)dinner(c,t,696,cast.feet+cast.scale*14,cast.scale*.86);
  c.fillStyle=linear(c,0,652,0,852,'#0e142200','#060d25f4');c.fillRect(0,652,1392,200);
  c.strokeStyle='#ffdf9180';c.lineWidth=2;c.strokeRect(17,17,1358,818);
  c.font='750 52px Harbor';c.textAlign='center';c.fillStyle='#fff2c9';
  c.shadowColor='#160c29';c.shadowBlur=10;c.fillText(setlist[i].title,696,757);
  c.font='500 25px Harbor';c.fillStyle='#fff3da';
  c.fillText(['今天的雾退得真远。看看，能看见你家厨房的灯了。','鱼群撞了两下船底。它们也在打拍子吗？','这一小节不该吹笛子。留给鲸鱼唱。','我把你的信晒干了。没想到连盐花都认得你的字。','鼓声住了，渡船上的人还在跺脚。'][i],696,803);
  return canvas;
}
function showDuetPlate(i){
  if(!runes(p.sea.stagePhotos,i))return;
  const plate=duetPlate(i);
  panel('双猫留影 · '+setlist[i].title,`<img class="stagePrint" alt="演出纪念照" src="${plate.toDataURL('image/webp',.95)}">`+
    actions(command('intro',7,'回到选曲'),replyLabel(i),command('saveDuet',i,icon('camera')+' 保存合影','confirm')),'symphony');
}
function saveDuetPlate(i){
  if(runes(p.sea.stagePhotos,i))saveImage(duetPlate(i),'双猫 · '+setlist[i].title);
}

// The Codex stage: ceremonial drums, eight rising layers of ridgelines and
// a chrysanthemum of sparks. Render thousands of tile/rope details only once.
function makeFireStage(w,h){
  const page=surface(w,h*.665),b=page.getContext('2d'),u=min(w,h);
  const rnd=seedRandom(2126),depth=h*.47;
  b.fillStyle=linear(b,0,0,0,h*.54,'#180f39','#64335a','#f66c44','#ffe380');
  b.fillRect(0,0,w,h*.55);
  const x0=w*.768,y0=h*.208,r0=u*.134;
  glow(b,x0,y0,r0*2.9,'#fc5418',.76);
  oval(b,x0,y0,r0,r0,linear(b,0,y0-r0,0,y0+r0,'#ffffdf','#ffcc72','#ec5e43'));
  for(let i=0;i<112;i++){
    const x=w*rnd(),y=h*(.06+.37*rnd()),r=w*(.01+.17*rnd()**2);
    oval(b,x,y,r,h*(.001+rnd()*.009),i%3?'#f481552b':'#ffd48840',null,0,.028*sin(i));
  }
  for(let i=0;i<8;i++){
    const tint=['#f99558','#ea7053','#ca5250','#a53c50','#802f4c','#5b2347','#3d2046','#291939'][i];
    b.fillStyle=tint;b.beginPath();b.moveTo(-1,depth);
    let dy=0;
    for(let x=0;x<=w+3;x+=2){
      dy=.86*dy+1.9*(rnd()-.5);
      const rise=abs(sin(i*1.14+x/w*5.1))**3*.108+abs(sin(i+x/w*13))*.026;
      b.lineTo(x,h*(.308+i*.023-rise*(1-i*.053))+dy);
    }
    b.lineTo(w+1,depth+2);b.fill();
  }
  b.fillStyle=linear(b,0,depth,0,h*.66,'#f08349','#8b2f49','#291934');
  b.fillRect(0,depth,w,h*.20);
  for(let i=0;i<1250;i++){
    const x=w*rnd(),y=depth+h*.20*rnd(),a=abs(x-x0)/w;
    oval(b,x,y,u*(.001+rnd()**3*.04),u*.001,rnd()*.25>a?'#ffe287c2':'#ffac6857');
  }
  function drum(x,y,r,facing){
    b.save();b.translate(x,y);b.rotate(-facing*.19);b.scale(r*facing,r);
    for(const side of [-1,1]){
      curve(b,[.52*side,.53,-side*.87,2.76],'#250e29',.19);
      curve(b,[.55*side,.54,-side*.84,2.72],'#b54532',.044);
    }
    b.scale(.85,1);
    for(let j=12;j>=0;j--){
      oval(b,-j*.046,0,1+.14*sin(j*.26),1+.10*sin(j*.26),j%4===0?'#3d1031':j>8?'#812331':'#be3723');
    }
    for(let j=0;j<15;j++){
      const a=j*PI/14+PI/2;
      curve(b,[cos(a),sin(a),1.15*cos(a)-.24,1.13*sin(a),cos(a)-.55,sin(a)],'#ec884f',.018);
    }
    oval(b,0,0,1,1,radial(b,-.12,-.13,1.2,'#fff2bb','#ffc561','#f68434','#bf3b2c'),'#260f24',.082);
    oval(b,0,0,.94,.94,null,'#ffd378',.023);
    oval(b,0,0,.784,.784,null,'#b64523',.045);
    for(let k=0;k<36;k++)oval(b,.87*cos(k*TAU/36),.87*sin(k*TAU/36),.037,.037,'#491c28','#fff2a9',.007);
    for(let k=0;k<3;k++){
      b.rotate(TAU/3);
      stroke(b,'M0 -.684 C.62 -.684 .9 -.06 .394 .255 C.542 .098 .332 -.012 .18 -.09 C-.42 -.124 -.34 -.608 0 -.684Z','#ee932b',.021,'#b12726');
      oval(b,.006,-.394,.097,.097,'#ffcb5d');
    }
    b.restore();
  }
  for(const mirror of [0,1]){
    b.save();b.translate(mirror?w:0,0);b.scale(mirror?-1:1,1);
    for(let i=0;i<=6;i++){
      const x=u*(.005+.081*i),y=h*.037+u*.096*sin(PI*i/6),size=u*(.019+.005*rnd());
      if(i<6)curve(b,[x,y,x+u*.081,h*.037+u*.096*sin(PI*(i+1)/6)],'#361432',u*.003);
      curve(b,[x,y,x,y+size*3.4],'#722439',size*.13);
      glow(b,x,y+size*1.5,size*2.9,'#ff7824',.54);
      oval(b,x,y+size*1.47,size,size*1.31,radial(b,x,y+size*1.31,size*1.37,'#ffe793','#ff7935','#b42219'),'#ffaf4c',size*.06);
      for(let n=0;n<2;n++)curve(b,[x-size*.68,y+size*(.39+2.16*n),x+size*.68,y+size*(.39+2.16*n)],'#642038',size*.25);
    }
    drum(w*.023,h*.451,u*.118,1);
    drum(w*.208,h*.449,u*.078,1);
    drum(w*.135,h*.382,u*.117,1);
    b.restore();
  }
  return (c,t,energy,fever)=>{
    c.save();c.drawImage(page,0,0);
    c.globalCompositeOperation='lighter';
    for(let j=0;j<2;j++){
      const x=w*(j?.865:.135),y=h*.382;
      glow(c,x,y,u*.242,'#ffb341',.35*energy[j]);
      const s=mod(t*.23+.46*j,1);
      const center=w*(j?.903:.196);
      for(let k=0;k<55;k++){
        const a=TAU*k/55;
        const l=u*(1-(1-s)**4)*(.062+.075*cos(k*12)**2);
        const hx=center+l*cos(a),hy=h*.23+l*sin(a)+s*s*u*.09;
        c.globalAlpha=(.42+.55*fever)*(1-s);
        curve(c,[hx,hy,hx-l*(.099-.078*s)*cos(a),hy-l*(.099-.078*s)*sin(a)-u*.014*s],k%2?'#ffdb62':'#ff7747',u*.0022);
      }
    }c.restore();
  };
}

function lanternRush(c,w,h,t,fever){
  if(fever<=0)return;
  c.save();
  const k=min(w,h);
  for(let i=0;i<36;i++){
    const a=mod(t*.22+i*.1167,1);
    const x=w*(.5+(i%2?1:-1)*(.21+.28*mod(i*.3063,1)+.021*sin(i+t)));
    const y=h*(.67-.736*a);
    const r=k*(.0067+.011*mod(i*.33,1));
    c.globalAlpha=fever*clamp(3.3*sin(a*PI));
    glow(c,x,y,r*3.15,'#ff932d',.67);
    oval(c,x,y,r*.84,r*1.19,linear(c,x-r,y,x+r,y,'#ed5827','#fff08d','#ff9b33'));
    for(const s of [-1,1])curve(c,[x-r*.5,y+r*s,x+r*.5,y+r*s],'#a84528',r*.31);
    curve(c,[x,y+r,x+r*.33*sin(i+t),y+r*2.04],'#ffd167',r*.148);
  }
  c.restore();
}
