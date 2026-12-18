function makePostStage(w,h){
  // ══ 云灯邮局 · 设计说明 ══
  // 风格：原创东方幻想「精工剪纸 × 鲜润绘本」——奶油色纸雕描边 + 通透渐变着色，无黑色剪影、无文字。
  // 构图：左翼＝五重檐灯楼邮局＋重檐前厅＋侧亭；右翼＝多重檐钟楼＋三孔拱桥＋桥亭；中央只留晨光与薄雾，给音符梯形让位。
  // 景深：残星雨幕→三层远山→远城小屋(琉璃瓦+暖窗)→漂移云带→灯楼(加晨雾)→前景桥亭→近雾→纸燕。
  // 技术：①静景(天空/远山/远城/建筑/堤岸/水面底图)全部预绘到离屏canvas，每帧只做drawImage；
  //       ②云带/雾带按整数周期绘制(含左右各一份回绕)，滚动无缝不闪烁；
  //       ③倒影=天空+建筑垂直翻转并压缩(K)后预绘一次，逐行错位绘制成水波，左右半幅分别受左右击键能量扰动；
  //       ④窗/檐灯/灯笼由energy驱动：自下而上的光波随击键跳动，水中暖窗流影同步拉长摇曳，fever整体提亮；
  //       ⑤纸燕为折纸多边形，翼拍幅度随能量增大；航迹是t的纯函数(无状态)，稳定可复验。
  const PI=Math.PI,TAU=PI*2,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const R=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}; // 确定性伪随机
  const mk=(W,H)=>{const k=document.createElement('canvas');k.width=Math.ceil(W);k.height=Math.ceil(H);return k};
  const G=(c,x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const s of st)g.addColorStop(s[0],s[1]);return g};
  const sc=Math.sqrt(w*h)/1000,yW=h*.47,K=.42,P=Math.ceil(28*sc)+2; // sc:线宽随分辨率缩放；yW水线；K倒影压缩；P水波左右余量
  const WN=[],EV=[],BC=[],LT=[]; // 窗、檐灯、灯塔顶、灯笼：静态登记，动态阶段按位置点亮
  const AP=(c,x,y,ww,wh)=>{c.beginPath();c.moveTo(x-ww/2,y+wh);c.lineTo(x-ww/2,y+ww/2);c.arc(x,y+ww/2,ww/2,PI,0);c.lineTo(x+ww/2,y+wh);c.closePath()}; // 拱形窗
  const poly=(c,p,f,s)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=sc*.8;c.stroke()}};
  const qp=(a,m,z,u)=>{const v=1-u;return[v*v*a[0]+2*u*v*m[0]+u*u*z[0],v*v*a[1]+2*u*v*m[1]+u*u*z[1]]};
  const HS=mk(64,64);{const q=HS.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,238,205,1)');g.addColorStop(.35,'rgba(255,190,120,.45)');g.addColorStop(1,'rgba(255,160,90,0)');q.fillStyle=g;q.fillRect(0,0,64,64)} // 暖光精灵
  // 飞檐屋顶轮廓：平脊+翘角
  const roof=(c,cx,y,wd,ht)=>{c.beginPath();c.moveTo(cx-wd*.14,y);c.lineTo(cx+wd*.14,y);c.quadraticCurveTo(cx+wd*.3,y+ht*.85,cx+wd*.5,y+ht*.78);c.quadraticCurveTo(cx+wd*.42,y+ht*1.08,cx+wd*.3,y+ht);c.lineTo(cx-wd*.3,y+ht);c.quadraticCurveTo(cx-wd*.42,y+ht*1.08,cx-wd*.5,y+ht*.78);c.quadraticCurveTo(cx-wd*.3,y+ht*.85,cx-wd*.14,y);c.closePath()};
  // 琉璃瓦：渐变底+鱼鳞瓦弧线(裁剪)+奶油剪纸描边
  const tile=(c,cx,y,wd,ht,col)=>{
    roof(c,cx,y,wd,ht);c.fillStyle=G(c,0,y,0,y+ht,[[0,col[0]],[1,col[1]]]);c.fill();
    c.save();c.clip();const tw=Math.max(3,wd/16),th=tw*.7;c.strokeStyle=col[2];c.lineWidth=Math.max(.6,sc*.8);c.beginPath();
    for(let r=0,yy=y+th*.6;yy<y+ht+th;r++,yy+=th)for(let xx=cx-wd/2-(r&1)*tw/2;xx<cx+wd/2+tw;xx+=tw){c.moveTo(xx+tw/2,yy);c.arc(xx,yy,tw/2,0,PI)}
    c.stroke();c.restore();roof(c,cx,y,wd,ht);c.lineWidth=sc*1.4;c.strokeStyle='rgba(255,230,185,.75)';c.stroke()};
  // 多重檐楼阁：朱红墙身+拱窗+琉璃檐；sp=顶部灯塔
  const tower=(c,cx,base,n,tw,th,pal,sp)=>{
    let y=base;
    for(let i=0;i<n;i++){
      const f=1-.5*i/n,ww=tw*f*.7,wd=tw*f*1.25,wh=th*.5,rh=th*.55;
      c.fillStyle=G(c,0,y-wh,0,y,[[0,'#ecc08e'],[1,'#a65f5c']]);c.fillRect(cx-ww/2,y-wh,ww,wh);
      c.fillStyle='rgba(120,52,60,.55)';c.fillRect(cx-ww/2,y-wh,ww*.07,wh);c.fillRect(cx+ww*.43,y-wh,ww*.07,wh); // 朱柱
      for(const d of(ww>th*1.2?[-.24,.24]:[0])){const aw=ww*.17,ay=y-wh*.8,ah=wh*.58,ax=cx+d*ww-aw/2;AP(c,ax+aw/2,ay,aw,ah);c.fillStyle='rgba(255,200,120,.7)';c.fill();c.strokeStyle='rgba(255,230,185,.6)';c.lineWidth=sc;c.stroke();WN.push({x:ax,y:ay,w:aw,h:ah,ph:R(WN.length+cx)})}
      tile(c,cx,y-wh-rh*.75,wd,rh,pal);const ey=y-wh-rh*.75+rh*.78;EV.push({x:cx-wd/2,y:ey},{x:cx+wd/2,y:ey});
      y-=wh+rh*.55;
    }
    if(sp){c.strokeStyle='#f3dcae';c.lineWidth=sc*2;c.beginPath();c.moveTo(cx,y);c.lineTo(cx,y-th*.8);c.stroke();BC.push({x:cx,y:y-th*.95,r:th*.2})}
    return y;
  };
  // 灯笼串：悬链线+登记灯笼
  const str=(c,a,b,sag,m)=>{const M=[(a[0]+b[0])/2,(a[1]+b[1])/2+sag*2];c.beginPath();c.moveTo(a[0],a[1]);for(let u=.05;u<=1.001;u+=.05){const p=qp(a,M,b,u);c.lineTo(p[0],p[1])}c.strokeStyle='rgba(255,226,176,.6)';c.lineWidth=sc;c.stroke();for(let i=1;i<=m;i++){const p=qp(a,M,b,i/(m+1));LT.push({x:p[0],y:p[1]+sc*4,r:sc*(3+R(i+a[0])*1.2)})}};
  // 石堤：云纹波浪顶+砖缝
  const bank=(c,x0,x1)=>{const y0=yW-h*.018,y1=yW+h*.005,s=sc*11;c.beginPath();c.moveTo(x0,y1);c.lineTo(x0,y0);for(let x=x0;x<x1;x+=s)c.arc(x+s/2,y0,s/2,PI,0);c.lineTo(x1,y1);c.closePath();c.fillStyle=G(c,0,y0,0,y1,[[0,'#cdb8a6'],[1,'#5d6c93']]);c.fill();c.strokeStyle='rgba(255,232,190,.45)';c.lineWidth=sc;c.stroke();c.strokeStyle='rgba(60,70,110,.25)';c.beginPath();for(let x=x0,r=0;x<x1;x+=s*1.6,r++){const o=(r&1)*s*.8;c.moveTo(x+o,y0+sc*3);c.lineTo(x+o,y1)}c.stroke()};
  // 三孔拱桥：实体桥身→destination-out 挖拱洞→剪纸描边/栏杆/灯笼
  const bridge=(c,x0,x1,yb,bh)=>{
    const db=bh*.3,A=[x0,yb],M=[(x0+x1)/2,yb-bh*2],Z=[x1,yb],N=24,cv=(i)=>qp(A,M,Z,i/N);
    c.beginPath();c.moveTo(x0,yb+2);for(let i=0;i<=N;i++){const p=cv(i);c.lineTo(p[0],p[1])}c.lineTo(x1,yb+2);c.closePath();
    c.fillStyle=G(c,0,yb-bh,0,yb,[[0,'#dcc7a6'],[1,'#7a7092']]);c.fill();
    c.globalCompositeOperation='destination-out';c.fillStyle='#000';
    for(let k=0;k<3;k++){const p=qp(A,M,Z,(k+.5)/3),aw=(x1-x0)/3*.64,ry=yb-p[1]-db;if(ry<2)continue;c.beginPath();c.ellipse(p[0],yb+1,aw/2,ry,0,PI,TAU);c.fill()}
    c.globalCompositeOperation='source-over';
    c.beginPath();for(let i=0;i<=N;i++){const p=cv(i);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.strokeStyle='rgba(255,232,190,.85)';c.lineWidth=sc*2.2;c.stroke();
    c.beginPath();for(let i=0;i<=N;i++){const p=cv(i);i?c.lineTo(p[0],p[1]-bh*.2):c.moveTo(p[0],p[1]-bh*.2)}c.strokeStyle='#e8b98a';c.lineWidth=sc*1.6;c.stroke();
    for(let k=1;k<=5;k++){const p=qp(A,M,Z,k/6);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0],p[1]-bh*.2);c.lineWidth=sc*1.4;c.stroke();if(k!==3)LT.push({x:p[0],y:p[1]-bh*.2+sc*5,r:sc*3.4})}
  };
  const cloud=(c,x,y,wd,ht,a1,a2)=>{for(const o of[-w,0,w]){c.beginPath();const n=Math.ceil(wd/(ht*.7));for(let i=0;i<=n;i++){const cx=x+o+wd*i/n,r=ht*(.42+.3*R(i+x*.01));c.moveTo(cx+r,y-r*.3);c.arc(cx,y-r*.3,r,0,TAU)}c.rect(x+o,y-ht*.45,wd,ht*.45);c.fillStyle=G(c,0,y-ht,0,y,[[0,a1],[1,a2]]);c.fill()}}; // 绘本软云(含回绕副本)
  const ridge=(c,b,amp,sd,c0,c1)=>{c.beginPath();c.moveTo(0,yW+2);for(let x=0;x<=w+8;x+=8)c.lineTo(x,b-amp*(.5+.28*Math.sin(x/w*7+sd)+.17*Math.sin(x/w*17+sd*2.3)+.05*Math.sin(x/w*41+sd)));c.lineTo(w,yW+2);c.closePath();c.fillStyle=G(c,0,b-amp,0,yW,[[0,c0],[1,c1]]);c.fill()};
  const hz=(c,x0,x1)=>{c.save();c.globalCompositeOperation='source-atop';c.fillStyle=G(c,0,0,0,yW,[[0,'rgba(255,200,170,0)'],[1,'rgba(255,200,170,.2)']]);c.fillRect(x0,0,x1-x0,h);c.restore()}; // 仅罩已有像素的晨雾

  // ── 静景预绘 ──
  const SK=mk(w,h),BLD=mk(w,h),CB1=mk(w,h*.5),CB2=mk(w,h*.5),k=SK.getContext('2d');
  k.fillStyle=G(k,0,0,0,yW,[[0,'#0a1d47'],[.5,'#1e4784'],[.8,'#5f7db0'],[1,'#f0b98f']]);k.fillRect(0,0,w,yW+2); // 雨夜将尽→晨光
  for(let i=0;i<80;i++){k.fillStyle='rgba(255,240,210,'+(.25+.5*R(i+300)).toFixed(2)+')';const s=sc*(.6+R(i+100));k.fillRect(R(i)*w,R(i+200)*yW*.5,s,s)} // 残星
  k.strokeStyle='rgba(190,210,240,.09)';k.lineWidth=sc*.8;k.beginPath();for(let i=0;i<50;i++){const x=R(i+400)*w,y=R(i+500)*yW*.8;k.moveTo(x,y);k.lineTo(x-6*sc,y+22*sc)}k.stroke(); // 将尽的细雨
  ridge(k,yW-h*.012,h*.16,1.3,'#5b72a6','#d3a99a');ridge(k,yW-h*.006,h*.11,4.1,'#46689c','#b58f94');ridge(k,yW,h*.06,7.7,'#38598a','#8f7790');
  for(let i=0;i<44;i++){ // 远城：小屋+琉璃瓦+暖窗
    const x=R(i+5)*w,s=sc*(8+R(i+9)*11),by=yW-sc;k.globalAlpha=.85;
    k.fillStyle=G(k,0,by-s,0,by,[[0,'#5d7fa8'],[1,'#8a8fb0']]);k.fillRect(x-s*.5,by-s*.7,s,s*.7);
    tile(k,x,by-s*1.25,s*1.6,s*.62,['#3f8396','#2f5f88','rgba(210,235,235,.25)']);
    const ww=s*.2;AP(k,x,by-s*.55,ww,s*.35);k.fillStyle='rgba(255,196,120,.75)';k.fill();WN.push({x:x-ww/2,y:by-s*.55,w:ww,h:s*.35,ph:R(i)});k.globalAlpha=1;
  }
  k.fillStyle=G(k,0,yW-h*.08,0,yW,[[0,'rgba(255,205,170,0)'],[1,'rgba(255,205,170,.45)']]);k.fillRect(0,yW-h*.08,w,h*.08);
  k.fillStyle='#0e2a52';k.fillRect(0,yW+1,w,h-yW); // 保证整幅不透明
  {const c=CB1.getContext('2d');for(let i=0;i<9;i++)cloud(c,R(i)*w,h*(.14+.26*R(i+3)),w*(.16+.14*R(i+6)),h*(.035+.03*R(i+9)),'rgba(255,226,200,.5)','rgba(110,140,190,.42)')}
  {const c=CB2.getContext('2d');for(let i=0;i<7;i++)cloud(c,R(i+50)*w,yW-h*.004*R(i+60)-h*.004,w*(.22+.12*R(i+55)),h*(.026+.012*R(i+58)),'rgba(255,214,190,.26)','rgba(150,170,205,.34)')}
  const tw0=Math.min(w*.17,h*.2),th=tw0*.46,nL=cl(Math.round(h*.4/th),4,8),nR=Math.max(3,nL-1),yb=yW-h*.012;
  const T1=['#35a0a4','#1d5f8c','rgba(200,245,235,.4)'],T2=['#5b7fcf','#2e4d97','rgba(210,225,255,.4)'],b=BLD.getContext('2d');
  bank(b,-10,w*.37);bank(b,w*.54,w+10);
  // 左翼：灯楼邮局(主)+侧亭+重檐前厅
  const lx=w*.185,yTop=yb-nL*.8*th-th*.2;
  tower(b,lx,yb,nL,tw0,th,T1,1);hz(b,0,w*.4);
  for(const d of[-1,1])str(b,[lx,yTop],[lx+d*tw0*.625,yb-th*.48],th*.35,3); // 灯塔花环
  tower(b,w*.31,yb,2,tw0*.55,th*.62,T2,0);str(b,[lx+tw0*.625,yb-th*.48],[w*.31-tw0*.34,yb-th*.3],th*.25,2);
  tower(b,lx-tw0*.7,yb+h*.004,2,tw0*1.15,th*.8,T1,0);
  // 右翼：钟楼+拱桥+桥亭
  const rx=w*.86,x0=w*.56,x1=w*.79,bh=h*.075,xm=(x0+x1)/2,yTopR=yb-nR*.8*th*.95-th*.2;
  tower(b,rx,yb,nR,tw0*.95,th*.95,T2,1);hz(b,w*.5,w);
  for(const d of[-1,1])str(b,[rx,yTopR],[rx+d*tw0*.6,yb-th*.46],th*.35,3);
  bridge(b,x0,x1,yb,bh);tower(b,xm,yb-bh,2,(x1-x0)*.3,th*.5,T1,0);
  str(b,[rx-tw0*.6,yb-th*.46],[xm+(x1-x0)*.19,yb-bh-th*.24],th*.3,2);
  // 倒影底图：天空+建筑翻转压缩 → 蓝深水色 → 静态涟漪纹
  const RH=Math.ceil(h*.2)+4,RHv=Math.ceil(h*.19),RF=mk(w+2*P,RH),rf=RF.getContext('2d');
  rf.fillStyle=G(rf,0,0,0,RH,[[0,'#2a5f8a'],[1,'#0e2a52']]);rf.fillRect(0,0,w+2*P,RH);
  rf.save();rf.translate(P,K*yW);rf.scale(1,-K);rf.globalAlpha=.8;rf.drawImage(SK,0,0);rf.globalAlpha=.85;rf.drawImage(BLD,0,0);rf.restore();
  rf.fillStyle=G(rf,0,0,0,RH,[[0,'rgba(10,40,84,.18)'],[1,'rgba(6,20,52,.7)']]);rf.fillRect(0,0,w+2*P,RH);
  for(let i=0;i<60;i++){rf.fillStyle='rgba(255,214,170,'+(.05+.08*R(i)).toFixed(3)+')';rf.fillRect(P+R(i+30)*w,R(i+60)*RH,sc*(14+40*R(i+90)),sc*1.2)}
  rf.drawImage(RF,P,0,1,RH,0,0,P,RH);rf.drawImage(RF,P+w-1,0,1,RH,P+w,0,P,RH); // 左右余量用边缘列填充，错位不露边

  // ── 折纸燕 ──
  const sw=(c,x,y,a,sz,f,al)=>{c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=al;const wy=sz*(.3+.8*f),sk='rgba(120,70,60,.35)';
    poly(c,[-sz*.7,0,-sz*1.4,sz*.28,-sz*1.15,0,-sz*1.4,-sz*.28],'#f0d09a',sk);
    poly(c,[sz*.35,-sz*.05,-sz*.55,-wy,-sz*.25,-sz*.05],'#f6dcae',sk);poly(c,[sz*.35,sz*.05,-sz*.55,wy,-sz*.25,sz*.05],'#e7c28a',sk);
    poly(c,[sz*1.1,0,-sz*.7,sz*.16,-sz*1.2,0,-sz*.7,-sz*.16],'#fff1d6',sk);c.restore()};
  const sl=(c,t,cv,sp)=>{const o=-((t*sp*w)%w);c.drawImage(cv,o,0);c.drawImage(cv,o+w,0)}; // 无缝滚动
  const bodyL=(c,x,y,r)=>{c.fillStyle='#ff9a58';c.beginPath();c.ellipse(x,y,r*.75,r,0,0,TAU);c.fill();c.fillStyle='rgba(255,232,170,.9)';c.beginPath();c.ellipse(x,y,r*.4,r*.6,0,0,TAU);c.fill()};

  return (c,t,e,fv)=>{
    const eL=cl(+(e&&e[0])||0,0,1),eR=cl(+(e&&e[1])||0,0,1),E=(eL+eR)/2,F=cl(+fv||0,0,1),fb=1+F*.5,wy0=Math.round(yW),sh=Math.max(2,Math.round(3*sc));
    c.save();
    c.drawImage(SK,0,0);sl(c,t,CB1,.007);
    // 水面：逐行错位波纹，左右半幅各受自身击键能量驱动
    c.fillStyle='#0e2a52';c.fillRect(0,wy0,w,h-wy0);
    for(let y=0;y<RHv;y+=sh){const amp=(1.2+y/RHv*3.5)*sc;
      for(let s=0;s<2;s++){const en=s?eR:eL,dx=Math.sin(y*.11+t*1.7+s*1.3)*amp*(1+en*2.5)+Math.sin(y*.037-t*.9)*amp*.5,sx=s?w/2:0;
        c.drawImage(RF,P+sx-dx,y,w/2,sh,sx,wy0+y,w/2,sh)}}
    c.drawImage(BLD,0,0);
    c.globalCompositeOperation='lighter';
    for(const q of WN){const en=q.x<w/2?eL:eR,wave=.5+.5*Math.sin(t*2.2+q.ph*TAU),kick=en*(.5+.5*Math.sin(t*10+q.y*.06+q.ph*3)); // 自下而上的光波
      c.fillStyle='rgba(255,208,130,'+cl((.16+.22*wave+.8*kick)*fb,0,1).toFixed(3)+')';AP(c,q.x+q.w/2,q.y,q.w,q.h);c.fill()}
    EV.forEach((q,i)=>{const en=q.x<w/2?eL:eR,a=cl((.3+.2*Math.sin(t*2+i)+en*.7)*fb,0,1);c.fillStyle='rgba(255,224,160,'+a.toFixed(3)+')';c.beginPath();c.arc(q.x,q.y,sc*1.6,0,TAU);c.fill()});
    for(const q of LT.concat(BC)){const i=LT.indexOf(q),en=q.x<w/2?eL:eR,a=cl((.4+.25*Math.sin(t*2.6+i*1.9)+en*.7)*fb,0,1),s=q.r*(i<0?7+en*5:5+en*5);c.globalAlpha=a*.55;c.drawImage(HS,q.x-s/2,q.y-s/2,s,s)}
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    LT.forEach((q,i)=>bodyL(c,q.x+Math.sin(t*1.3+i)*sc*.8,q.y,q.r));BC.forEach(q=>bodyL(c,q.x,q.y,q.r*1.1));
    sl(c,t,CB2,.013); // 近处晨雾
    // 水中暖窗流影：窗光倒映并随能量拉长、摇曳
    c.globalCompositeOperation='lighter';
    for(const q of WN){if(q.h<sc*4)continue;const en=q.x<w/2?eL:eR,y0=yW+K*(yW-q.y-q.h),ext=K*q.h*(1.2+en*1.8)+sc*4,a=cl((.14+.3*en)*fb,0,.8);
      for(let j=0;j<4;j++){const yy=y0+j*ext/4;if(yy>h*.64)break;const xo=Math.sin(t*2.3+yy*.14+q.ph*6)*(1.2+en*4)*sc;c.fillStyle='rgba(255,196,120,'+(a*(1-j*.22)).toFixed(3)+')';c.fillRect(q.x+xo,yy,q.w,ext/4+1)}}
    for(let i=0;i<22;i++){const g=Math.max(0,Math.sin(t*1.8+i*2.7)),a=g*g*g*.4*fb;if(a<.02)continue;c.fillStyle='rgba(255,226,180,'+a.toFixed(3)+')';c.fillRect(R(i+70)*w,yW+(.1+.85*R(i+90))*h*.17,sc*(8+18*R(i+50)),sc*1.2)} // 水面碎光
    if(F>.01){c.fillStyle=G(c,0,yW-h*.2,0,yW,[[0,'rgba(255,150,90,0)'],[1,'rgba(255,170,100,'+(.2*F).toFixed(3)+')']]);c.fillRect(0,yW-h*.2,w,h*.2)} // fever：晨光涌起
    c.globalCompositeOperation='source-over';
    // 纸燕：穿过天桥与灯楼，水中有淡倒影
    for(let i=0;i<9;i++){
      const p=(t*.03+i/9)%1,q=p+.003,X=u=>w*(1.08-1.16*u),Y=u=>h*(.27+.09*Math.sin(u*TAU*1.5+i*1.7)+.04*Math.sin(u*TAU*3.1+i))+((i%3)-1)*h*.025;
      const x=X(p),y=Y(p),a=Math.atan2(Y(q)-y,X(q)-x),sz=sc*(8+6*R(i+40)),fl=.5+.5*Math.sin(t*(5+4*E)+i*2)*(.4+.6*cl(E*1.6,0,1));
      sw(c,x,y,a,sz,fl,1);
      c.save();c.translate(0,yW);c.scale(1,-K);c.translate(0,-yW);sw(c,x,y,a,sz,fl,.28);c.restore();
    }
    c.restore();
  };
}
