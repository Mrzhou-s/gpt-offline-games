(() => {
  const outputs={};
  for(let zone=0;zone<3;zone++){
    const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done} = atelier(700,530,2,231+56*zone);
    const swatches=[
      {glow:'ffb867',sun:'#fff1ac', wall:'ffdb97 e5a272 b36065 73415d', roof:'ffbe65 e74b36 a02b39 56284a',dark:'#292646',shadow:'#4e335a',
       rock:'fc9e62 9d5162 5c3858 372949 18223d',leaf:'ffb44e c86030 8d3941 543244 2d283e',green:'fff25f ba9a33 6f7438 345045 1d2c3e'},
      {glow:'ffef9e',sun:'#fffee6', wall:'fffddc f5e0bd 83b7c8 458bb7', roof:'d2fff3 379bc1 1f61a4 212f73',dark:'#1f4165',shadow:'#2f6990',
       rock:'ffebb0 bcac99 5d909e 337481 24506a',leaf:'ffcfb4 fe7787 c3486d 853a6c 264c6b',green:'fff590 9ed751 4caf62 138573 134d62'},
      {glow:'ffa4e6',sun:'#f0faff', wall:'dcddff 9c86d4 574e9d 39377a', roof:'e4ecff 59ade7 3742a9 251f63',dark:'#141c55',shadow:'#2b2877',
       rock:'f5a2df 8e64c3 574592 323579 151f58',leaf:'ff99e5 c963ed 6c44af 423581 1f2360',green:'adfff7 60bbd6 2c81b1 2b4b91 1c2061'}
    ];
    const {glow,sun,wall,roof,dark,shadow,rock,leaf,green}=swatches[zone];
    const tone=(series,i)=>'#'+series.split(' ')[i];
    function cliff(x,y,w,h) {
      c.save();c.translate(x,y);
      const outline=[-w*.73,h,-w*.66,h*.73,-w*.46,h*.69,-w*.43,h*.41,-w*.54,h*.36,-w*.4,h*.13,-w*.29,h*.09,-w*.26,0,w*.17,-h*.024,w*.35,h*.09,w*.52,h*.37,w*.6,h*.96];
      const p=P(outline,G(0,0,0,h,rock));
      c.clip(p);
      const facets=17;
      for(let i=0;i<facets;i++){
        const a=(i/facets-.55)*w,b=a+w*rng(.03,.17);
        const r=rng(.26,.66)*h;
        const dx=rng(.02,.1)*w;
        P([a,-12,b,-9,b-dx,r*.87,a+.09*w,r,a-dx,h*1.2,a-dx-w*.11,h*1.3,a-.06*w,r*1.06,a-dx,r],choice([dark+'93',dark+'41',shadow+'86','#f4c7ad21']));
        L([a,0,a-dx,r-1,a+.04*w,r,a-dx,h],choice([dark+'aa',sun+'38',dark+'32']),rng(.7,2));
      }
      for(let i=0;i<88;i++){
        const a=rng(-.6,.5)*w,b=rng(0,h);
        P([a,b,a+rng(1,6),b-1,a+rng(-6,5),b+rng(1,10)],choice([dark+'61',sun+'26']));
      }
      c.restore();
      for(let i=0;i<12;i++){
        const off=rng(-.55,.51);
        const u=x+off*w,v=y+h*rng(.81,1);
        const r=rng(.04,.18)*w;
        P([u-r,v,u-r*.7,v-r*.56,u-r*.12,v-r*.65,u+r,v],G(u-r,v-r,u,v,rock));
      }
    }
    function bush(x,y,r,palette=green) {
      const base=tone(palette,4);
      E(x,y,r*.9,r*.68,base);
      for(let i=0;i<33;i++){
        const a=rng(0,Math.PI*2);
        const size=rng(.10,.43)*r;
        const u=Math.cos(a)*r*rng(.45,.87),v=Math.sin(a)*r*rng(.42,.67);
        let m=Math.min(4,Math.max(1,Math.round((u+v)/r*1.7+3.4)));
        E(x+u,y+v,size,.85*size,tone(palette,m));
        for(let n=0;n<9;n++){
          const dx=rng(-1,.86)*size,dy=rng(-.85,.68)*size;
          E(x+u+dx,y+v+dy,size*rng(.07,.21),size*rng(.11,.29),tone(palette,Math.max(0,m-(dx+dy<-.88*size?1:0))),rng(0,3));
        }
      }
    }
    function tree(x,y,size) {
      const w=size*.112;
      P([x-w*.3,y,x-w*.04,y-size,x+w*.35,y],dark);
      for(let i=0;i<14;i++){
        const v=i/14;
        bush(x+Math.cos(i*8)*w*v*.22,y-size+v*size*.82,w*(.20+v*.95),green);
      }
    }
    function windowLit(x,y,w,h,lit=true) {
      B(x-1,y-1,w+2,h+3,dark);
      B(x,y,w,h,lit?G(x,y,x,y+h,'ffffbf ffbb3b f4692d'):shadow);
      if(w>5) {
        B(x+w*.5-.49,y,.9,h,dark);
        B(x,y+.51*h,w,.9,dark);
      }
      L([x-1,y+h+2,x+w+2,y+h+2],sun+'a1',1.4);
      if(lit)halo(x+w*.5,y+h*.5,w*2.57,'ff9c31',.64);
    }
    function house(x,y,w,h) {
      c.save();c.translate(x,y);
      const h2=h*.62;
      const d=w*.4;
      B(d*.2,-h,w*.19,h*.35,shadow);
      B(d*.2,-h-1,w*.2,3,dark);
      P([0,0,0,-h2,d*.5,-h,d,-h2,d,0],G(0,-h,d,0,wall.split(' ').slice(0,2)));
      B(d,-h2,w-d,h2,G(d,-h2,d,0,wall.split(' ').slice(2).reverse()));
      B(d,-h2,w-d,h2*.14,dark+'8d');
      B(d,-h2,2,h2,tone(wall,2));
      P([d*.45,-h,w-d*.46,-h,w+3,-h2,d-1,-h2],G(0,-h,1,-h2,roof),dark,1);
      for(let j=.1;j<1;j+=.18) {
        L([d*(1-j*.57),-h2-j*(h-h2),w-d*.48*j,-h2-j*(h-h2)],dark+'7d',1.2);
      }
      L([-2,-h2,d*.46,-h,d+1,-h2+1,w+3,-h2+1],dark,2.8);
      L([-3,-h2,d*.43,-h-.8,w-d*.45,-h-.8],tone(roof,0),1.9);
      const rows=Math.max(1,Math.floor(h2/19));
      const ww=Math.max(3,w*.081);
      for(let j=0;j<rows;j++) {
        const b=-h2+(j+.22)*h2/rows;
        for(const a of [.12,.51,.74])windowLit(a*w,b,ww,.49*h2/rows,rng()>(zone===1?.91:.32));
      }
      E(d*.5,-h2*1.21,ww*.51,ww*.51,dark);
      c.restore();
    }
    function balcony(x,y,w) {
      B(x-w/2,y,w,4,dark);
      B(x-w/2,y,w,1.2,sun);
      L([x-w*.5,y-11,x+w*.5,y-11],dark,1.6);
      for(let i=0;i<=10;i++){
        const u=x-w*.5+w*i/10;
        L([u,y-11,u,y],dark,1.6);
      }
    }
    function tower(x,base,w,h) {
      const y=base-h;
      const profile=[x-w*.48,base,x-w*.32,y,x+w*.32,y,x+w*.48,base];
      const shape=P(profile,G(x-w*.39,y,x+w*.4,y,wall),dark,1.5);
      c.save();c.clip(shape);
      if(zone===0) for(const q of [.12,.58]) {
        B(x-w/2,y+h*q,w,.211*h,G(x-w*.45,y,x+w*.32,y,'ffc361 f55431 bd2833 593056'));
      }
      for(let i=0;i<110;i++) {
        const u=rng(x-w*.44,x+w*.44),v=rng(y,base);
        B(u,v,rng(2,9),rng(1.5,4),choice([sun+'27',dark+'20']));
      }
      for(let row=0;row<4;row++){
        const b=y+(.13+row*.22)*h;
        windowLit(x-w*.11,b,w*.104,w*.18,row!==1);
        windowLit(x+w*.2,b,w*.08,w*.16,false);
      }
      P([x-w,y,x+w,y,x+w,y+9,x-w*.4,y+22],dark+'89');
      c.restore();
      B(x-w*.41,y-1,w*.82,5,dark);
      balcony(x,y-4,w*1.08);
      if(zone===0) {
        B(x-20,y-44,40,39,G(x,y-41,x,y-8,'ff7a22 fffec8 ffb225'));
        for(let u=-20;u<=20;u+=10)B(x+u-1.1,y-45,2.2,40,dark);
        B(x-24,y-46,48,5,dark);
        P([x-26,y-46,x-9,y-59,x,y-76,x+9,y-59,x+26,y-46],G(x-26,y-46,x+20,y-46,roof),dark,1.45);
        L([x,y-91,x,y-64],dark,2);
        P([x,y-90,x+28,y-85,x+42,y-89,x+25,y-75,x,y-79],'#cf3943');
        halo(x,y-25,60,'ff9423',.94);halo(x,y-25,25,'ffd854',1);
      }else{
        c.save();
        c.beginPath();c.rect(x-w,y-w,w*2,w);c.clip();
        E(x,y-6,w*.4,w*.364,G(x-w*.3,y-41,x+w*.4,y,roof),0,dark,2);
        c.restore();
        B(x-w*.4,y-4,w*.8,5,dark);
      }
    }

    // The starlight observatory in Moonview has a moving armillary sphere.
    function observatory(x,y,r) {
      c.save();c.translate(x,y);
      P([-r*.86,0,-r*.86,-r*.66,r*.86,-r*.66,r*.86,0],G(-r*.87,0,r*.84,0,wall),dark,2);
      for(let i=-3;i<=3;i++) {
        const u=i*.24*r;
        windowLit(u-r*.06,-.53*r,.13*r,.31*r,true);
      }
      balcony(0,-.66*r,1.95*r);
      const dome=P(`M${-r} ${-.71*r} Q${-r} ${-r*1.58} 0 ${-r*1.77} Q${r} ${-1.58*r} ${r} ${-.71*r}`,R(-r*.55,-r*1.48,r*1.51,'b5eaf2 498ada 393f9a 27235f'),dark,2);
      c.save();c.clip(dome);
      for(let i=-4;i<=4;i++){
        L(`M0 ${-1.8*r} Q${i*r*.28} ${-1.4*r} ${i*r*.252} ${-.5*r}`,sun+'7c',1.6);
      }
      for(let u=0;u<40;u++)star(rng(-r,r),rng(-r*1.67,-r),rng(.8,4),'#f7e7ff');
      c.restore();
      B(-r*1.03,-.81*r,2.06*r,.10*r,dark);
      B(-r*1.03,-.81*r,2.06*r,1.5,sun);
      L([0,-1.72*r,0,-2.08*r],'#d1cafa',3);
      E(0,-1.72*r,r*.18,r*.055,'#e1dbff');
      halo(0,-2*r,r*.49,'69cdff',.89);
      c.restore();
    }

    const rear=zone===1?leaf:green;
    for(let i=0;i<21;i++){
      tree(454+i*15,342+rng(-19,32),rng(61,217));
    }
    for(let i=0;i<19;i++) {
      bush(424+i*17,rng(201,274),rng(32,68),i%4===0?leaf:green);
    }
    cliff(466,302,494,217);
    cliff(639,245,363,250);
    if(zone===2) {
      tower(504,249,52,118);
      tower(630,245,41,139);
      observatory(383,303,86);
      observatory(571,241,49);
    }else {
      house(411,301,84,77);house(532,249,75,95);
      house(587,249,75,79);house(666,247,74,50);
      for(let i=0;i<4;i++) tree(429+i*19,299,rng(76,157));
      tower(373,302,zone===0?79:105,zone===0?169:137);
    }
    for(let i=0;i<15;i++)bush(291+30*i,rng(283,326),rng(21,38),i%3?rear:leaf);
    cliff(359,303,242,212);
    cliff(538,352,190,170);
    cliff(280,369,228,152);
    cliff(665,314,156,205);
    for(let i=0;i<6;i++)tree(208+i*15,377,rng(46,122));
    house(228,372,59,68);
    house(289,363,61,47);
    house(507,351,83,94);house(584,351,52,55);
    for(let i=0;i<9;i++)bush(161+i*21,rng(369,378),rng(13,34),i%2?green:leaf);
    for(let i=0;i<8;i++)bush(481+i*34,rng(335,376),rng(18,39),i%3?green:leaf);
    for(let i=0;i<38;i++) {
      const u=rng(261,496),v=rng(335,410);
      if(rng()<.37) bush(u,v,rng(3,13),i%3?green:leaf);
      else L([u,v,u-4,v+12],sun+'3a',2);
    }
    // Viaduct and stone foundations.
    B(282,410,421,13,dark);
    for(let i=0;i<6;i++){
      const x=272+i*79,y=428;
      P(`M${x} ${y} v76 h11 v-38 a27 32 0 0 1 54 0 v38 h15 v-85 h-80 Z`,G(x+33,y-8,x+33,500,rock),dark,2);
      L(`M${x+9} 491 v-25 a29 35 0 0 1 58 0 v25`,tone(rock,1),2.4);
      E(x+39,y+2,2,2,sun);
      halo(x+39,y+2,16,glow,.52);
    }
    B(270,415,440,2,sun);
    for(let i=0;i<7;i++){
      const u=316+i*64;
      if(i%2===1) tree(u+29,412,rng(66,93));
      house(u-20,412,rng(38,66),rng(40,67));
      bush(u+18,410,rng(10,22),i%3?green:leaf);
    }
    for(let i=0;i<15;i++) {
      const x=rng(78,303),h=(x-59)*rng(.17,.47);
      cliff(x,519-h,rng(53,130),h);
    }
    for(let i=0;i<14;i++)bush(124+i*15,490-i*5+rng(-12,8),rng(11,24),i%2?green:leaf);
    for(let i=0;i<13;i++){
      const h=rng(14,33);
      cliff(337+i*32,521-h,rng(42,102),h);
    }
    for(let i=0;i<33;i++) {
      const x=rng(0,694),v=rng(514,528);
      L([x,v,x+rng(5,54),v],choice([sun+'96',shadow+'88',sun+'a3']),rng(.5,1.8));
    }
    // Rim light at the headland, sea haze along the waterline.
    c.globalCompositeOperation='source-atop';
    B(0,0,700,530,R(140,394,310,glow+'8c '+glow+'27 '+glow+'00'));
    B(0,392,700,138,G(0,394,0,535,zone===0?'ff936700 ff986309 a76da35e':zone===1?'5eebff00 20beeb40':'4d3eff00 7191ff42'));
    c.globalCompositeOperation='source-over';
    grain(5,.43);
    outputs['isle'+zone]=done(.92);
  }
  return outputs;
})()
