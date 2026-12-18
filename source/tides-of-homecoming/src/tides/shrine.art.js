(() => {
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=atelier(800,720,2.15,1031);
  const ink='#070f2c',night='#111738',tile='#18325b',jade='#20b2b8',frost='#8cd5ee';
  const lamp='#ffb43b',sun='#ffe694',wood='#74223a',red='#cd3835';
  function pine(x,y,r,pink=false){
    c.save();c.translate(x,y);c.scale(r,r);
    L('M23 121 Q-26 82 6 -16',ink,15);L('M17 110 Q-26 64 6 -16',tile,3);
    for(let k=0;k<6;k++){
      c.save();c.translate(0,11*k);
      c.scale(k%2?-1:1,1);
      L('M0 17 Q10 30 58 -26',ink,6);
      L('M30 2 Q39 -18 36 -34',ink,3.7);
      const x=rng(13,58),y=k===0?-32:rng(-33,-6);
      for(let j=0;j<114;j++){
        const a=rng(-1,1),b=rng(-1,1)*(1-a*a);
        const top=b<-.44||j%13===4;
        const color=pink?(top?choice(['#ffabbb','#ff749d','#da5f9d']):choice(['#6f315f','#9b3b71','#c06091'])):
          (top?choice(['#176279','#28a1a1','#154775']):choice(['#0a1539','#102852','#13294a']));
        E(x+53*a,y+26*b,rng(2,14),rng(2,9),color,-.29);
      }
      c.restore();
    }
    c.restore();
  }
  function plum(x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    const paths=['M0 193 Q-14 167 -27 107 L-76 65 L-118 49 L-175 61',
      'M-26 109 Q-59 38 -47 24 L-57 -7 M-125 55 L-117 23 L-164 15',
      'M-15 141 Q32 104 44 46 L106 25 M36 74 Q82 55 132 61'];
    paths.forEach((p,i)=>L(p,ink,[13,6,8][i]));
    for(const [u,v] of [[-132,19],[-146,49],[-101,23],[-149,76],[-96,60],[-59,11],[-31,-5],[76,32],[105,54],[139,44]]){
      for(let j=0;j<46;j++){
        const q=rng(-1,1),w=rng(-1,1)*(1-q*q),r=rng(2,11);
        E(u+35*q,v+21*w,r,r*.93,w>0?choice(['#853259','#c53b6b','#9e467d']):choice(['#fc6581','#ff8998','#ffb9ac']));
      }
      for(let i=0;i<12;i++)E(u+rng(-29,31),v+rng(-23,18),2.4,2.4,'#ffdbc4');
    }
    c.restore();
  }
  function lantern(x,y,r){
    c.save();c.translate(x,y);c.scale(r,r);
    L([0,-35,0,31],'#78243a',2);
    E(0,0,9.5,13,R(-1,2,12,'fffc97 ff9226 f3361e'));
    B(-6,-14,12,3,wood);B(-5,11,10,4,wood);
    L([0,14,0,28],red,3);
    halo(0,0,42,'ff791d',.7);
    c.restore();
  }
  function ridge(x,y,s,spire=false) {
    c.save();c.translate(x,y);c.scale(s,s);
    if(spire){
      L([0,-91,0,-225],ink,5);L([-2,-91,-2,-224],'#edbd67',1.7);
      E(0,-126,15,22,G(-22,-130,14,-129,'fbeba1 b54c25 43222c'),0,ink,3);
      for(let i=0;i<9;i++){
        E(0,-151-i*7,15-i*.87,2.93,ink,0,'#f8a042',1.1);
      }
      E(0,-218,4.4,9,sun);star(0,-218,15,sun);
      halo(0,-221,45,'ffa62d',.78);
    }
    // Raised corners, ornamental ridge beasts and eaves casting deep shadows.
    P('M-216 -66 Q-184 -19 -123 1 L-77 17 H81 L167 -8 L215 -68 Q158 -29 0 -117 Q-155 -32 -216 -66',ink);
    P('M-221 -72 C-183 -47 -119 -59 -10 -118 L0 -141 L10 -117 C108 -64 154 -47 219 -69 Q161 -29 101 -25 L0 0 L-93 -24 Q-202 -45 -221 -72Z',
      G(-35,-125,4,-10,'2bc6d1 276083 183c68 142543 050d26'),ink,4);
    for(let i=-23;i<=23;i++) {
      const v=i/23,a=Math.abs(v);
      const u=v*210,j=-9-53*Math.pow(a,1.55),xx=v*62,yy=-101+27*a;
      const path=`M${xx} ${yy} Q${u*.37} ${-51-a*8} ${u} ${j}`;
      L(path,ink+'bf',3.2);
      c.save();c.translate(-2,0);
      L(path,'#45b4c6a0',1.3);c.restore();
      E(u,j,2.81,3.48,'#3b8496',0,ink,1);
    }
    L('M-223 -72 Q-177 -42 0 -7 Q176 -41 219 -71',ink,9);
    L('M-223 -72 Q-177 -42 0 -7 Q176 -41 219 -71','#b44339',5);
    L('M-218 -69 Q-174 -42 0 -10 Q176 -42 215 -70','#ffd484',2.8);
    L('M-222 -70 Q-163 -37 -8 -120 L0 -141 L10 -117 Q155 -40 215 -68','#71d7d0',3.5);
    for(let dir of [-1,1]) {
      c.save();c.scale(dir,1);
      P('M103 -40 Q174 -45 229 -94 Q226 -77 209 -61 L182 -49Z',tile,ink,3);
      L('M205 -63 Q236 -104 220 -94 T214 -119 M186 -57 Q198 -70 191 -80',ink,5);
      L('M100 -37 Q181 -48 224 -95',frost,2.1);
      E(209,-100,4,4,lamp);
      L([201,-47,201,-31],ink,2);
      P([194,-18,197,-33,203,-33,210,-19],lamp,ink,1.84);
      for(let i=0;i<8;i++) {
        const u=22+16*i,v=4-u*.21;
        B(u,v,13,6,red);B(u-3,v+6,17,5,wood);B(u+3,v+2,6,2,sun);
      }
      c.restore();
    }
    c.restore();
  }
  function chamber(x,y,s,lit=true) {
    c.save();c.translate(x,y);c.scale(s,s);
    const shade=G(-142,-56,143,12,'331631 9a2935 461635 8c1b36 3a1834');
    B(-141,-114,282,119,shade);
    B(-135,-83,270,76,G(-122,-80,119,-10,lit?'e65629 ffb037 ffea6c f16518':'311c3b 944136 7c3228 40213c'));
    for(let i=-12;i<=12;i++) {
      const u=i*10.5;
      B(u,-85,2.52,74,wood);
      if(i%3===0) {
        B(u-6,-112,14,108,ink);B(u-4,-112,8,108,red);
        B(u-6,-82,14,6,lamp);B(u-6,-39,14,7,wood);
      }
    }
    for(let j=0;j<3;j++)B(-135,-77+j*12,270,2.9,wood);
    B(-148,-24,296,26,ink);
    B(-145,-30,290,4,'#ef6638');
    for(let i=-9;i<=9;i++)B(i*16,-29,4,18,'#b93938');
    B(-157,-14,314,8,red);B(-157,-20,314,3,lamp);
    B(-162,-4,324,2,'#f79239');
    for(let i=-4;i<=4;i++) {
      const u=i*29;
      P([u-16,-111,u,-86,u+16,-111],ink);
      E(u,-97,4,4,sun);
    }
    c.restore();
    ridge(x,y-95,s);
    if(lit)halo(x,y-53*s,s*152,'ff6a18',.37,.67);
  }
  function tower(x,base,s,levels){
    c.save();c.translate(x,base);c.scale(s,s);
    B(-138,-16,276,43,ink);B(-112,22,224,18,tile);B(-114,21,227,4,frost);
    let h=0,w=1;
    for(let i=0;i<levels;i++){
      chamber(0,h,w,true);
      h-=w*115;w*=.847;
    }
    ridge(0,h+18,w*1.11,true);
    for(let i=-4;i<=4;i++)B(i*33,-6,6,36,'#892937');
    c.restore();
  }
  function rock(x,y,w,h) {
    c.save();c.translate(x,y);c.scale(w/160,h/126);
    P([-91,56,-68,-18,-42,-51,39,-57,55,-41,86,17,79,67,-98,70],G(-49,-37,-20,65,'2b6880 133657 101a3c 050e23'),ink,1.7);
    P([-60,-40,-12,-57,44,-51,12,-40,-14,-19,-29,-26,-71,-9],jade+'48');
    for(let j=0;j<24;j++){
      const a=rng(-65,63),b=rng(-35,42);
      L([a,b,a+rng(-22,5),b+rng(2,41)],choice(['#76efcd19','#09163499','#10254c66']),rng(.9,7));
    }
    c.restore();
  }
  for(let i=0;i<26;i++)pine(rng(410,806),rng(145,480),rng(.37,1));
  for(let i=0;i<17;i++)rock(rng(393,800),rng(385,576),rng(100,310),rng(70,244));
  tower(673,392,.524,3);tower(733,399,.347,2);
  pine(616,321,.76);
  plum(689,380,.78);
  tower(427,465,.846,4);
  for(let i=0;i<6;i++)pine(151+i*49,rng(402,505),rng(.31,.94));
  for(let i=0;i<12;i++)rock(rng(210,817),rng(516,601),rng(123,236),rng(88,220));
  for(let i=0;i<4;i++)chamber(297+i*132,514,.495);
  chamber(709,513,.76);
  pine(695,429,1.19);
  for(let i=0;i<21;i++)rock(rng(178,838),rng(559,644),rng(116,227),rng(91,179));
  for(let j=0;j<5;j++) pine(92+j*42,rng(511,592),rng(.6,1.04));
  plum(264,476,.879);plum(754,453,1.12);
  for(let j=0;j<6;j++)chamber(334+j*105,574,.397);
  for(let j=0;j<36;j++){
    const x=226+j*17;
    B(x,578,8,104,wood);B(x,580,1.5,86,red);
    if(j%2===0){
      L([x,582,x+32,644],wood,5);L([x,642,x+31,584],ink,5);
      lantern(x,606,.59);
    }
  }
  B(234,579,581,14,ink);B(234,574,581,4,lamp);
  for(let i=0;i<54;i++)rock(rng(49,811),rng(645,698),rng(42,140),rng(38,79));
  // Staircase turning twice on the way to the shore.
  for(let i=0;i<21;i++) {
    const x=419-10*i-41*Math.sin(i*.27),y=584+i*5;
    B(x,y,104,7,tile);B(x,y,104,2,'#6597a0');
    if(i%3===0){
      B(x+15,y-14,5,17,red);lantern(x+14,y-16,.59);
      B(x+95,y-14,5,17,red);lantern(x+95,y-16,.5);
    }
  }
  for(const x of [25,97,189,454,564,750])pine(x,625,rng(.34,.67));
  for(let j=0;j<15;j++){
    const x=13+j*58;
    L([x,712-rng(0,5),x+rng(22,79),711],frost+'a6',1.3);
  }
  c.globalCompositeOperation='source-atop';B(0,350,800,370,G(0,540,0,720,'0d0b2000 06103300 2151916d'));
  c.globalCompositeOperation='source-over';
  grain(5,.56);return {shrine:done(.946)};
})()
