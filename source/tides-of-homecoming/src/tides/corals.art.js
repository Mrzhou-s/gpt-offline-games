(() => {
  const output={};
  const ink='#090f2e';
  const reef=atelier(1700,650,1.32,9809);
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=reef;
  // Recursive coral fans with polyp lights.
  function fan(x,y,length,colors,n=5) {
    function branch(x,y,a,h,depth) {
      const xx=x+Math.cos(a)*h,yy=y+Math.sin(a)*h;
      const r=1.9+depth*depth*.37;
      const colour=colors[Math.min(colors.length-1,depth)];
      const arc=`M${x} ${y} Q${x+.52*(xx-x)+8} ${y+.42*(yy-y)} ${xx} ${yy}`;
      L(arc,colors.at(-1),r*1.35);
      L(arc,colour,r);
      L([x,y,xx-1,yy],colors[0]+'60',r*.38);
      if(depth===0) {
        E(xx,yy,r*.97,r*1.32,colors[0]);
        if(rng()<.36)halo(xx,yy,7,colors[0].slice(1),.62);return;
      }
      branch(xx,yy,Math.min(a+rng(.16,.57),.33),h*rng(.66,.91),depth-1);
      branch(xx,yy,Math.max(a-rng(.21,.69),-3.44),h*rng(.47,.88),depth-1);
      if(depth>=2&&rng()>.55)branch(xx,yy,a+rng(-.13,.12),h*rng(.53,.84),depth-1);
    }
    branch(x,y,rng(-1.33,-1.98),length,n);
  }
  const coral=['#ffdcc9','#ff8b84','#ef4560','#a22e54','#461737'];
  const rose=['#fff495','#fe9d56','#ff6541','#d53135','#4c1947'];
  const lavender=['#ffbafa','#e173eb','#ab46be','#691f88','#411354'];
  const energy=['#acfffc','#28f8df','#37ace3','#204f9d','#112c60'];
  function kelp(x,y,h,colors) {
    const q=x+rng(-.34,.34)*h;
    for(let j=0;j<9;j++){
      const u=rng(0,.89),k=Math.sin(j*2)*.3+.9;
      const px=x*(1-u)+q*u,py=y-h*u;
      const dx=h*(1-.58*u)*rng(.09,.31)*(j%2?1:-1);
      const dy=h*(1-.52*u)*rng(.11,.34);
      const col=colors[rng()<.36?1:2];
      P(`M${px} ${py} q${dx} ${dy*-.1} ${dx} ${-dy} q${-dx} 0 ${-dx} ${dy}`,G(px,py,px,py-k*dy,colors[3]+' '+col+' '+colors[0]));
      L([px,py,px+.81*dx,py-.88*dy],'#9ef8db46',1.4);
    }
    L([x,y,q,y-h],'#116075',4);
  }
  function rock(x,y,r) {
    c.save();c.translate(x,y);c.scale(r/100,r/100);
    const path=P('M-112 8 L-76 -53 L-61 -54 L-47 -67 L12 -71 L18 -64 L43 -61 L64 -31 L95 -23 L109 16Z',
      G(-27,-68,-19,0,'3e74a5 263f73 1d2456 110f35'));
    c.clip(path);
    P('M-81 -40 L-56 -68 L17 -73 L60 -48 L15 -52 L0 -31 L-18 -46Z','#5285a7');
    P('M-58 -57 L-80 -27 L-30 17 L-61 -7Z M-12 -68 L-22 -39 L1 -18Z M52 -67 L78 -24 L18 18 L28 -29Z','#0c174750');
    for(let i=0;i<54;i++) {
      const u=rng(-89,90),v=rng(-61,0);
      E(u,v,rng(.32,3.86),rng(.42,2.7),choice(['#7cd6be47','#0f0d3553','#10144298']));
    }
    c.restore();
  }
  const garden=['89ffdc','22b39e','1c5a80','072048'];
  const navy=['26a29b','157282','103863','0c1542'];
  const purple=['6e63e9','4c38a6','2f246c','121137'];
  function tube(x,y,h) {
    const w=h*rng(.16,.33);
    const stem=P([x-w,y-h,x+w,y-h,x+w*.69,y,x-w*.76,y],G(x-w,y,x+w,y,'441465 9f4ea6 ee85eb 684ba5 28185c'));
    E(x,y-h,w,w*.47,'#2d134c',0,'#ffadc8',4);
    E(x,y-h+1,w*.65,w*.29,'#160f2e');
    for(let j=0;j<14;j++)E(x+rng(-.75,.75)*w,y-rng(.06,.92)*h,rng(1,2.5),rng(1,3),'#ffb8e28a');
  }
  const bank=x=>503+36*Math.sin(6.283*x/1700*3)-157*Math.exp(-Math.min(x,1700-x)/152);
  for(let i=0;i<50;i++) {
    const x=rng(-40,1740);
    kelp(x,bank(x),rng(47,214),navy);
  }
  for(let i=0;i<26;i++){
    const x=rng(-29,1690),h=rng(20,63);
    fan(x,bank(x)+18,h,choice([lavender,coral,energy]),4);
  }
  fan(80,bank(80)+44,108,rose,6);
  fan(1510,bank(1510)-80,74,energy,5);
  P([0,521,1700,461,1700,650,0,650],G(0,440,0,650,'091944 0f0f38 06051a'));
  for(let i=0;i<37;i++) {
    const x=i*49;
    rock(x,bank(x)+44,rng(54,143));
  }
  for(let i=0;i<38;i++) {
    const x=rng(28,1700);kelp(x,bank(x)+77,rng(47,183),choice([garden,purple]));
  }
  for(const x of [8,343,665,997,1320,1680]){
    fan(x,bank(x)+56,rng(47,73),choice([lavender,rose,coral,energy]),5);
    for(let j=0;j<6;j++)tube(x+36+j*22,bank(x)+89,rng(45,122));
  }
  for(let i=0;i<51;i++) {
    const x=i*35;
    rock(x,bank(x)+136,rng(67,156));
  }
  for(let i=0;i<46;i++){
    const x=rng(-36,1728);
    kelp(x,bank(x)+167,rng(64,149),choice([purple,navy]));
  }
  for(let j=0;j<250;j++){
    const x=rng(0,1700),y=bank(x)-rng(-114,135),r=rng(.7,3.8);
    if(r>3.2)halo(x,y,35,'62ffee',.48);
    E(x,y,r,r,'#65f7dfbd');
  }
  c.globalCompositeOperation='source-atop';
  B(0,0,1700,650,G(0,320,0,645,'04234a00 0d174426 05132ac4'));
  c.globalCompositeOperation='source-over';
  grain(5,.4);
  output.reef=done(.935);

  c.clearRect(0,0,1700,650);
  function column(x,y,h,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    B(-51,-h,102,h,G(-55,0,55,0,'23697d 25406c 172353 0a1947'));
    for(let j=-2;j<=2;j++){
      B(19*j-6,-h,5,h,'#050c334d');B(19*j-3,-h,2,h,'#7beeff21');
    }
    P([-69,-h+24,66,-h+24,74,-h,-11,-h+6,-60,-h],G(0,-h,0,-h+24,'71a5b4 426893 1c3463'));
    P([-53,-h*.77,-38,-h*.81,-12,-h*.77,-24,-h*.79,15,-h*.82,-33,-h*.83,-51,-h*.78],'#090f35');
    for(let j=0;j<28;j++)E(rng(-66,62),-h+rng(-8,16),rng(5,18),rng(3,11),choice(['#1e6f79','#17406b','#0d355c']));
    c.restore();
  }
  // Ancient moon gate, deep behind the swimmers.
  c.save();c.translate(847,467);
  for(let j=0;j<21;j++){
    const a=(j-10)*.149;
    c.save();c.rotate(a);
    P([-24,-242,-17,-333,18,-336,22,-244],G(-18,-230,-22,-342,'153257 1b4c74 225282 36a9b3'),ink,2.1);
    L([-14,-326,-12,-268,16,-271],'#68feeb48',2.7);
    star(0,-299,13,'#74ffe580',-.26);
    c.restore();
  }
  c.restore();
  column(502,645,291,-.153);
  column(1084,650,222,.103);
  column(1119,650,498,.013);
  column(554,650,498,-.032);
  column(1410,636,302,.23);
  column(317,654,521,-.22);
  for(const x of [186,441,608,1013,1193,1431]){
    rock(x,641,rng(107,216));kelp(x,622,rng(156,261),navy);
  }
  c.globalCompositeOperation='source-atop';
  B(0,0,1700,650,G(0,0,0,650,'05528f42 0c447566 164dab99'));
  c.globalCompositeOperation='source-over';
  grain(4);
  output.arch=done(.927);
  return output;
})()
