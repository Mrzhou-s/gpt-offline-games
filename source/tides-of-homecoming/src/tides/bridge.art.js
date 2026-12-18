(() => {
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=atelier(1260,480,1.6,781);
  const roof='#080d2b',teal='#397b8c',rim='#72cacf';
  const height=x=>380-163*Math.exp(-(((x-630)/353)**2));
  const curvePoints=[];
  for(let x=-12;x<1281;x+=4)curvePoints.push(x,height(x));
  const arch=P([...curvePoints,1270,485,-10,485],G(0,221,0,477,'32647e 193254 0c1d3f 091532'));
  c.save();c.clip(arch);
  for(let row=0;row<21;row++){
    const y=225+13*row;
    for(let x=-rng(6,51);x<1260;){
      const w=rng(23,59);
      B(x,y,w-1,12,choice(['#05051930','#7ba7ad24','#8c8c9a1c','#170d3144']));
      L([x,y,x+w-1,y],'#7ca3be1e',.9);
      x+=w;
    }
  }
  L(curvePoints,'#020919a3',44);
  L(curvePoints,teal,6);
  c.restore();
  for(const [x,r] of [[630,201],[300,116],[960,116],[94,66],[1166,66]]) {
    c.save();
    c.translate(x,474);
    c.globalCompositeOperation='destination-out';
    E(0,0,r,r,'#000');
    c.globalCompositeOperation='source-over';
    const pieces=roundInt(r/4.9);
    function roundInt(v){return Math.floor(v+.5)}
    for(let i=0;i<pieces;i++){
      const a=i*3.14159/pieces+Math.PI;
      c.save();c.rotate(a);
      const delta=Math.PI/pieces;
      const q=r+25;
      P([r,0,q,0,q*Math.cos(delta),q*Math.sin(delta),r*Math.cos(delta),r*Math.sin(delta)],
        G(r,0,q,3,choice(['568198 234260 132449','395479 122341 283a5c','2a5b6c 203355 0e1a42'])),roof,1.3);
      L([r,0,r+22,0],rim+'3b',.82);
      c.restore();
    }
    c.beginPath();c.arc(0,0,r,Math.PI,2*Math.PI);c.strokeStyle=teal;c.lineWidth=4;c.stroke();
    c.beginPath();c.arc(0,0,r-3,Math.PI,2*Math.PI);c.strokeStyle=roof;c.lineWidth=5;c.stroke();
    c.restore();
  }
  function pathAt(dy) {return curvePoints.map((n,i)=>i%2?n+dy:n);}
  L(pathAt(-9),roof,21);L(pathAt(-17),rim,3.5);
  L(pathAt(-7),'#9d2d30',7);L(pathAt(-11),'#ffbb76',1.5);
  L(pathAt(8),teal,3);
  for(let i=0;i<=40;i++){
    const x=30+i*30,y=height(x)-16;
    const w=i%2?4.3:8.6,h=i%2?36:49;
    B(x-w*.5,y-h,w,h,'#692637');
    L([x-w*.5,y-h,x-w*.5,y],roof,2.5);
    B(x-w*.5,y-h+6,w,4,'#d05732');
    if(i%2===0){
      B(x-w*.65,y-h,w*1.3,3,'#da8050');
      E(x,y-h-2,5.6,6,'#f3a95a',0,roof,1.4);
      E(x-1,y-h-4,2,2,'#ffeb99');
    }
  }
  L(pathAt(-49),roof,9);L(pathAt(-50),'#d75532',5);L(pathAt(-52),'#ffb978',2);
  L(pathAt(-32),'#591a30',4);
  function lamp(x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    E(0,0,10,14,R(-3,-2,14,'fffa8c ff8023 ca1a27'),0,'#7e202d',1.8);
    B(-6,-15,12,3,'#431333');B(-6,13,12,4,'#55182c');
    L([0,16,0,29],'#f6501c',3.4);
    halo(0,0,44,'ff7020',.73);c.restore();
  }
  function pavilion(x) {
    const y=height(x)-45;
    c.save();c.translate(x,y);
    B(-58,-130,116,77,G(-65,-116,64,-70,'76233b cd6631 f6b657 722034'));
    for(let i=0;i<13;i++)B(-56+i*9,-121,3,62,roof);
    for(let j=0;j<5;j++)B(-55,-112+j*11,110,2,roof);
    for(const a of [-68,-35,32,62]){
      B(a-6,-124,15,169,roof);B(a-2,-124,6,168,'#a53532');
      B(a-6,-98,15,6,'#df802f');B(a-7,-19,18,22,'#223157');
    }
    B(-77,-136,154,25,roof);
    P('M-114 -156 Q-63 -137 -5 -198 L4 -198 Q62 -140 114 -156 Q86 -125 0 -128 Q-86 -125 -114 -156Z',
      G(0,-200,0,-125,'28657f 152e50 070e28'),roof,4);
    L('M-113 -156 Q-63 -137 -5 -198 L4 -198 Q62 -140 114 -156',rim,3.4);
    L('M-114 -156 Q-86 -125 0 -128 Q86 -125 114 -156','#fead4c',3.3);
    for(let i=-8;i<=8;i++)L([i*1.3,-183,11*i,-129-Math.abs(i)**1.5*.7],teal+'84',1.7);
    L([0,-226,0,-196],roof,3.9);E(0,-214,5,8,'#f8ab5f');
    for(const a of [-87,87]) {
      L([a,-146,a,-121],roof,2);lamp(a,-110,.98);
    }
    halo(0,-84,100,'ff6622',.42);
    c.restore();
  }
  pavilion(157);pavilion(1103);
  for(const x of [390,870,620,640])lamp(x,height(x)+28,.72);
  // Far pine silhouettes break up the span at both banks.
  for(const side of [1,-1]){
    c.save();if(side<0){c.translate(1260,0);c.scale(-1,1);}
    P([0,204,84,306,162,402,219,468,243,480,0,480],G(0,241,0,480,'183e54 080f24'));
    for(let i=0;i<22;i++){
      const x=rng(-36,188),y=286+x*.9,r=rng(.46,1.56);
      c.save();c.translate(x,y);c.scale(r,r);
      L([0,51,10,-137],roof,6);
      for(let j=0;j<9;j++){
        const v=-128+j*16,w=rng(15,60)*(.5+j*.07),mid=rng(-11,18);
        E(mid,v,w,12,roof);
        for(let k=0;k<17;k++){
          const u=rng(-w,w),h=rng(-10,7);
          E(mid+u,v+h,rng(2,14),rng(3,9),h<-4?choice(['#17404f','#154957','#277267','#101c3c']):roof);
        }
      }
      c.restore();
    }
    for(let i=0;i<21;i++){
      const x=rng(44,225),y=440+x*.09+rng(-7,14);
      E(x,y,rng(14,33),rng(8,19),'#0e1b35');
    }
    c.restore();
  }
  grain(4.7,.3);
  return {bridge:done(.96)};
})()
