/* A sheet of isometric, orthographically projected buildings.
   Ground units are 122 px across each diagonal and 60 px deep. */
(() => {
  const width=298,height=375;
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=atelier(width*4,height*3,2,171);
  const ink='#222942',dark='#34304a',wood='#803a31',tan='#efac62',sun='#fffabe';
  const gold='#ffc353',eaves='#532e3d',jade='#38b99d',red='#d94833',pale='#fff0b2';
  const tiles=[
    ['#dd4930','#ad3031','#ff9361','#fff1bb','#c28559'],
    ['#158a9f','#205068','#62f9de','#e8ffec','#59b3bc'],
    ['#416dce','#293782','#8ce2ff','#fcdfab','#bc6b71'],
    ['#943776','#592858','#fd9a9d','#fff9c8','#ce5767']
  ];
  const project=(a,b,z)=>[a-b,(a+b)*.49-z];
  const point=p=>project(...p);
  const poly=(points,color,edge=ink,w=1.8)=>P(points.flatMap(point),color,edge,w);
  const line=(a,b,color,w=1)=>L([...point(a),...point(b)],color,w);
  function block(x,y,z,w,d,h,top,left,right,edge=ink,stroke=1.75) {
    const u=x+w,v=y+d,t=z+h;
    poly([[x,v,z],[u,v,z],[u,v,t],[x,v,t]],left,edge,stroke);
    poly([[u,v,z],[u,y,z],[u,y,t],[u,v,t]],right,edge,stroke);
    poly([[x,y,t],[u,y,t],[u,v,t],[x,v,t]],top,edge,stroke);
  }
  function foundation(w=40,d=36){
    E(0,4,w+d+20,(w+d)*.43,'#0a243c26');
    E(0,2,w+d+6,(w+d)*.46,'#251a4226');
    block(-w-4,-d-4,0,w*2+8,d*2+8,7,'#fff0b5','#bd7654','#815269');
    block(-w-2,-d-2,7,w*2+4,d*2+4,5,'#d38352','#904646','#512f42');
  }
  function tower(z,r,h,col,base=0) {
    const k=r*.492;
    E(base,-z,r,k,ink);
    P([base-r,-z,base-r,-(z+h),base+r,-(z+h),base+r,-z],col,ink,1.8);
    E(base,-z,r,k,col);L(`M${base-r} ${-z} a${r} ${k} 0 0 0 ${2*r} 0`,ink,1.7);
    E(base,-z-h,r,k,'#ffc685',0,ink,1.6);
  }
  function cone(z,r,h,palette) {
    const [tile,shade,light]=palette;
    const wave=Math.PI/10;
    for(let i=-1;i<11;i++){
      const a=i*wave,b=a+wave;
      P([0,-z-h,r*Math.cos(a),-z+.47*r*Math.sin(a),r*Math.cos(b),-z+.47*r*Math.sin(b)],
        i===7?light:i>=5?tile:shade,ink,1.23);
    }
    E(0,-z-h,3.1,3.1,gold,0,wood,1);
  }
  function flag(x,y,h,col=red) {
    L([x,y,x,y-h],ink,3);L([x,y,x,y-h],tan,1.3);
    P(`M${x+1} ${y-h+1} q10 -6 24 1 l-9 4 6 9 -21 -3Z`,col,ink,1.4);
    E(x,y-h,2.8,2.9,gold);
  }
  function pane(x,y,w,h,side=1,door=false){
    c.save();c.translate(x,y);c.transform(side,.49,0,1,0,0);
    if(door){
      P(`M${-w/2} 0 v${-h+w/2} a${w/2} ${w/2} 0 0 1 ${w} 0 L${w/2} 0Z`,wood,ink,2.4);
      for(let r=0;r<4;r++)L([-w*.35+r*w*.23,-h*.72,-w*.35+r*w*.23,-1],tan,1);
      E(4,-h*.39,1.6,1.6,sun);
    }else{
      B(-w*.5-2,-h-2,w+4,h+4,ink);
      B(-w*.5,-h,w,h,G(0,-h,0,0,'fc792b ffd240 fff8b1'));
      L([0,0,0,-h],wood,1.8);L([-w*.5,-h*.54,w*.5,-h*.54],wood,1.75);
      B(-w*.5-2,0,w+4,2.7,eaves);B(-w*.5-2,-1,w+4,1.5,pale);
      halo(0,-h*.5,w*1.36,'ffa434',.44);
    }
    c.restore();
  }
  function wall(w,d,z,h,palette,door=false) {
    block(-w,-d,z,2*w,2*d,h,sun,palette[3],palette[4]);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      const cross=dir===1?d:w;
      const half=dir===1?w:d;
      for(let i=0;i<3;i++){
        const x=(i-1)*half*.673,entrance=i===1&&door&&dir===1;
        const base=z+(entrance?1:h*.27);
        pane(...project(x,cross,base),half*(entrance?.58:.36),h*(entrance?.73:.37),1,entrance);
      }
      for(const x of [-half,half,-half/3,half/3]) {
        line([x,cross,z+1],[x,cross,z+h],wood,2.7);
        line([x-.9,cross,z+1],[x-.9,cross,z+h],tan,.86);
      }
      line([-half,cross,z+h-1],[half,cross,z+h-1],wood,5);
      line([-half,cross,z+3],[half,cross,z+3],eaves,3);
      line([-half,cross,z+h-4],[half,cross,z+h-4],pale,1.4);
      c.restore();
    }
  }
  function roof(w,d,z,h,palette,bent=false) {
    const [tile,shade,light]=palette;
    block(-w,-d,z,2*w,2*d,5,tile,wood,eaves);
    const a=z+5;
    const center=[0,0,a+h];
    for(let side of [-1,1]){
      c.save();c.scale(side,1);
      const half=side===1?w:d,cross=side===1?d:w;
      const top=side===1?tile:shade;
      const edge=side===1?light:tile;
      const edgeHeight=x=>a+(bent?(x/half)**4*12:0);
      const corrugation=[];
      for(let i=0;i<=20;i++) {
        const x=half*(i/10-1);
        corrugation.push([x,cross,edgeHeight(x)]);
      }
      poly([center,...corrugation],top);
      for(let i=0;i<=20;i++){
        line(center,corrugation[i],i%2?edge:ink+'70',1);
      }
      for(let step=1;step<6;step++){
        const factor=step/6;
        const pts=corrugation.flatMap(([x,y,v])=>project(x*factor,y*factor,(a+h)*(1-factor)+v*factor));
        L(pts,ink+'88',.92);
      }
      L(corrugation.flatMap(point),ink,4.1);
      L(corrugation.flatMap(point),edge,2);
      line(center,corrugation[0],ink,4.25);
      line(center,corrugation[20],ink,4.25);
      line(center,corrugation[0],light,2);
      line(center,corrugation[20],light,2);
      if(bent)for(const i of [0,20])E(...point(corrugation[i]),2.7,3.5,gold);
      c.restore();
    }
  }
  function blossom(x,y,r,summer=false) {
    const colors=summer?['#366151','#658e37','#9eb841','#d5db51','#fff983']:['#702047','#bb3776','#ea6593','#ff9aa0','#ffe2d1'];
    E(x,y,r*.93,r*.64,colors[0]);
    for(let i=0;i<84;i++){
      const a=rng(-1,1),b=rng(-1,1)*(1-a*a);
      const rad=r*rng(.12,.34);
      const u=x+a*r*.9,v=y+b*r*.71;
      const choice=Math.min(3,Math.max(0,Math.floor(1.68-.81*a-2*b+rng(-.5,.4))));
      E(u,v,rad,rad*.81,colors[choice]);
      for(let k=0;k<6;k++)E(u+rng(-1,.74)*rad,v+rng(-1,.45)*rad,rad*rng(.14,.39),rad*.22,colors[choice+1],rng(0,3));
    }
  }
  function smallLamp(x,y,s=1) {
    c.save();c.translate(x,y);c.scale(s,s);
    L([0,-15,0,22],eaves,2);
    E(0,0,9,12,R(-1,1,14,'fffebe ffc448 ff5023 9b2431'),0,ink,1.6);
    for(let i=-1;i<2;i++)L(`M${i*2} -10 Q${i*7} 0 ${i*2} 10`,'#c04423',1);
    B(-5,-13,10,3,wood);B(-5,10,10,3,wood);B(-1.8,17,3.6,9,red);
    halo(0,0,26,'ffb039',.59);
    c.restore();
  }
  function dome(z,r,sea) {
    tower(z-7,r*1.07,9,G(-r,0,r,0,'ffffcb d1904e 54284a'));
    const shade=sea?'f5ffe7 83ffe2 2ebbbd 166597 11346a':'f1fffe 92bdff 5381d9 423f9d 211c44';
    const path=P(`M${-r} ${-z} a${r} ${r} 0 0 1 ${r*2} 0 a${r} ${r*.47} 0 1 1 ${-2*r} 0 Z`,R(-r*.42,-z-r*.62,r*1.73,shade),ink,2.3);
    c.save();c.clip(path);
    for(let i=0;i<63;i++){
      const x=rng(-r,r),y=rng(-z-r,-z+.47*r);
      if(sea)E(x,y,rng(.53,2.7),rng(.88,2.7),'#c1ffff88');
      else star(x,y,rng(1,4),'#fffddb');
    }
    if(sea)for(let i=0;i<5;i++){
      c.save();c.translate(rng(-41,41),-z+rng(-34,10));c.scale(i%2?-1:1,1);
      P('M-13 -4 L-8 -1 Q-3 -7 7 -1 Q2 6 -8 2 L-14 5Z',i%2?sun:'#093776');
      c.restore();
    }
    for(let i=-2;i<3;i++) {
      const x=i*r*.409;
      const y=-z+.47*r*Math.sqrt(1-(x/r)**2);
      const arc=`M0 ${-z-r} Q${x*1.38} ${-z-r*.74} ${x} ${y}`;
      L(arc,ink+'ad',3.4);L(arc,sea?'#9cffda':tan,1.57);
    }
    L(`M${-r} ${-z-r*.38} q${r} ${r*.67} ${2*r} 0`,sun+'7a',2.8);
    E(-r*.41,-z-r*.53,r*.28,r*.092,'#fffceb91',-.81);
    c.restore();
    L(`M${-r} ${-z} a${r} ${r*.47} 0 0 0 ${r*2} 0`,gold,2.6);
    star(-r*.54,-z-r*.66,10,sun);
    E(0,-z-r,6,5,gold,0,wood,1.7);
  }
  // One building per cell. All decorations face the same camera.
  function cell(i,draw) {
    const x=i%4*width,y=Math.floor(i/4)*height;
    c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
    c.translate(x+149,y+300);draw();c.restore();
  }
  cell(0,()=>{
    foundation(44,40);
    wall(44,40,12,59,tiles[0],true);
    roof(51,47,71,58,tiles[0]);
    block(21,-22,99,11,13,39,'#ffc069','#b94e3e','#702435');
    block(19,-24,137,15,17,6,pale,red,wood);
    E(0,-134,5,5,gold);flag(0,-133,31);
    blossom(-80,2,19,true);blossom(66,9,12);
    smallLamp(-69,-33,.8);
  });
  cell(1,()=>{
    foundation(37,37);
    const light=G(-40,0,40,0,'fffbc6 ffeeb2 c89883 6c5263');
    const berry=G(-40,0,40,0,'ff8d36 ec442b b32e30 5a2742');
    tower(10,48,12,G(-43,0,47,0,'d99260 974344 4c2849'));
    for(let i=0;i<5;i++)tower(22+i*30,40-i*2.1,30,i%2?berry:light);
    for(const [dx,z] of [[-18,103],[17,43],[-6,155]])pane(dx,-z,9,15,.12);
    pane(-12,-6,24,40,1,true);
    tower(171,45,8,G(-43,0,42,0,'99473d 61343b 292642'));
    tower(180,27,38,G(-25,0,29,0,'d94d29 ffd057 fffeb8 ffad34 e36432'));
    for(let i=0;i<=5;i++){
      const angle=Math.PI*i/5;
      const x=27*Math.cos(angle),y=13*Math.sin(angle)-180;
      L([x,y,x,y-38],ink,3);
    }
    cone(220,36,36,tiles[0]);flag(0,-255,31);
    for(let i=0;i<=14;i++){
      const a=i/14*Math.PI,x=Math.cos(a)*44,y=Math.sin(a)*21-178;
      L([x,y,x,y-13],ink,2);
    }
    L('M-44 -191 a44 21 0 0 0 88 0',gold,2.25);
    halo(-3,-189,67,'ffb324',.74);star(0,-186,16,sun);
    blossom(43,11,13,true);
  });
  cell(2,()=>{
    foundation(41,41);
    tower(12,56,20,G(-55,0,52,0,'e58a58 a74840 4e3657'));
    tower(32,48,94,G(-48,0,48,0,'ffe9a6 fffad6 afbdc8 407899'));
    for(let i=0;i<=8;i++){
      const a=i*Math.PI/8;
      L([48*Math.cos(a),23*Math.sin(a)-32,48*Math.cos(a),23*Math.sin(a)-123],'#7c4341',2);
    }
    pane(-16,-4,23,38,1,true);
    pane(27,-43,13,21,-1);
    tower(127,54,9,G(-43,0,42,0,'80cadb 326794 2c2854'));
    cone(137,58,62,tiles[1]);flag(0,-199,32);
    blossom(47,7,22,true);blossom(-40,7,13,true);
  });
  cell(3,()=>{
    foundation(47,45);
    for(let story=0;story<3;story++){
      const size=47-story*9,z=10+story*66;
      wall(size,size-2,z,47,tiles[3],!story);
      roof(size+12,size+11,z+47,31,tiles[1],true);
      for(const dir of [-1,1])smallLamp(dir*(size*2-4),-z-22,.76-story*.1);
    }
    L([0,-220,0,-267],gold,4);
    for(let i=0;i<4;i++)E(0,-227-8*i,11-i*2,3.5,gold,0,wood,1);
    star(0,-269,12,sun);
  });
  cell(4,()=>{
    foundation(45,45);
    wall(45,45,12,50,tiles[2],true);
    roof(53,53,62,21,tiles[2]);
    tower(72,49,36,G(-49,0,43,0,'edd095 b35d5b 432e67'));
    dome(114,60,false);
    c.save();c.translate(7,-153);c.rotate(-.55);
    for(let i=0;i<4;i++){
      const r=9+3*i,x=-10+i*32;
      B(x,-r,34,2*r,G(0,-r,0,r,'fffadf f7b537 803f34 492847'));
      E(x+32,0,6,r,gold,0,wood,2);
    }
    E(121,0,7,19,'#222361',0,gold,3);E(120,-5,3,6,'#71cddd');
    c.restore();halo(110,-217,26,'ffab50',.62);star(111,-219,12,sun);
    for(let i=0;i<15;i++)star(rng(-67,66),rng(-213,-82),rng(2,6),sun);
  });
  cell(5,()=>{
    foundation(40,40);
    E(0,-14,64,27,'#54c5be',0,'#145583',2.3);
    E(9,-16,44,19,null,'#e4f7aa',1.5);
    P('M-23 -12 Q-3 -30 -21 -69 Q-46 -105 -32 -153 L-23 -151 Q-25 -105 -8 -98 L28 -153 L41 -149 Q1 -83 -4 -69 Q8 -21 31 -14 Q13 -4 -23 -12Z','#653443',ink,3.7);
    L('M-17 -18 Q4 -30 -18 -82 L-28 -133',tan,4.6);
    L('M-20 -73 L-61 -105 L-80 -161 M-14 -79 Q40 -79 76 -133',ink,8);
    L('M-18 -75 L-59 -105 L-72 -141 M-11 -81 Q40 -81 71 -130',wood,4);
    for(const [x,y,r] of [[-19,-162,46],[30,-154,52],[-66,-135,42],[74,-118,41],[1,-129,41]])blossom(x,y,r);
    for(let i=0;i<37;i++)E(rng(-80,80),rng(-111,-8),rng(1,4),1.9,choice(['#ffafbb','#f65399','#ffe0b1']),rng(.2,3));
    for(const dir of [-1,1])smallLamp(dir*68,-80,.89);
  });
  cell(6,()=>{
    foundation(48,48);
    wall(46,46,12,46,tiles[1],true);
    tower(56,71,17,G(-52,0,61,0,'88e8dc 197e90 243f5f'));
    dome(72,68,true);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      L('M82 5 Q53 -21 73 -73 M65 -31 L43 -60 M67 -50 L92 -72','#c55070',7);
      L('M82 5 Q53 -21 73 -73 M65 -31 L43 -60 M67 -50 L92 -72','#ffac7f',2.2);
      E(77,-60,7,7,sun);halo(77,-60,25,'42f7ee',.8);
      c.restore();
    }
    star(0,-150,11,sun);
  });
  cell(7,()=>{
    foundation(37,33);
    wall(33,34,12,38,tiles[1],true);
    roof(41,43,50,29,tiles[1]);
    for(let i=0;i<2;i++) {
      const y=-101-i*61;
      P([-19,y+30,19,y+30,14,y-30,-14,y-30],G(-15,y,19,y,'fff5bd ff8248 932842'),ink,2);
      L([-19,y,16,y-30,-15,y-30,16,y,-15,y+30],tan,2);
      tower(-y,30,7,G(-29,0,31,0,'7d5342 462143 1c194a'));
    }
    L([-56,-179,68,-199],ink,5);L([16,-110,79,-132],ink,5);
    L([0,-186,0,-254],ink,6);L([0,-186,0,-254],gold,2);
    for(let i=0;i<9;i++) {
      const x=-54+14*i,y=-185-i*2;
      P([x,y,x+13,y-2,x+7,y+21],i%2?gold:red,ink,1);
    }
    P('M1 -249 Q40 -271 90 -244 L67 -243 L82 -218 Q43 -234 2 -217Z',G(10,-257,64,-214,'ffce53 ff4829 b33531'),ink,2.3);
    star(35,-240,12,sun);E(0,-256,5,5,gold);
    P('M18 -162 Q38 -148 68 -182 Q51 -151 73 -134 L21 -118Z',pale,ink,1.8);
    smallLamp(-45,-151,.8);smallLamp(74,-101,.88);
  });
  cell(8,()=>{
    foundation(48,40);
    wall(44,40,12,60,tiles[0],true);roof(51,50,72,44,tiles[2]);
    for(let i=0;i<7;i++){
      const u=-47+i*13.5;
      poly([[u,39,63],[u+13.5,39,63],[u+13.5,65,49],[u,65,49]],i%2?pale:red);
      poly([[u,65,49],[u+13.5,65,49],[u+13.5,65,39],[u,65,39]],i%2?'#ffce83':'#b83936');
    }
    block(-32,41,10,65,21,17,tan,wood,ink);
    for(let i=0;i<7;i++)E(...project(-27+8.4*i,51,28),7,3.7,i%2?gold:'#91e0ea',-.35,ink,1);
    c.save();c.translate(0,-135);c.rotate(-.19);
    P('M-46 -21 L-25 -8 Q2 -39 48 -3 Q28 34 -24 11 L-46 22 Q-36 0 -46 -21',G(10,-22,10,19,'f5552d ffa132 fff5ab'),ink,2.7);
    E(29,-4,4.5,5,ink);L('M19 -17 Q8 -2 19 13 M-9 -15 L-15 10',wood,2.1);c.restore();
    smallLamp(65,-30,.79);
  });
  cell(9,()=>{
    foundation(47,47);
    wall(42,42,12,65,tiles[2],true);roof(48,48,77,36,tiles[2]);
    wall(31,31,99,70,tiles[3]);
    for(const dir of [-1,1]) {
      c.save();c.scale(dir,1);c.translate(-31,-119);c.transform(1,.49,0,1,0,0);
      E(0,0,25,25,'#fff0aa',0,ink,4);E(0,0,20,20,null,wood,1.6);
      for(let i=0;i<12;i++){c.rotate(Math.PI/6);B(-1,-20,2,3,ink);}
      L([0,-14,0,0,11,0],ink,3);E(0,0,3,3,red);c.restore();
    }
    roof(41,41,168,52,tiles[3],true);
    E(0,-236,16,16,gold,0,ink,3);L([0,-202,0,-256],gold,3);
    E(0,-237,23,6,null,wood,2);halo(0,-235,58,'ff992f',.7);star(0,-236,20,sun);
  });
  cell(10,()=>{
    for(let i=0;i<4;i++)blossom(rng(-29,24),rng(-11,12),rng(14,22),true);
    for(let i=0;i<18;i++){
      const a=rng(-31,32),b=rng(-23,5);
      E(a,b,3,3,i%2?'#ff9c72':sun);
    }
  });
  cell(11,()=>{
    E(0,0,41,15,'#18404e5b');
    L('M0 -2 L-5 -38 L1 -81',wood,9);
    L('M-3 -3 L-7 -38 L-2 -80',tan,2);
    for(let i=0;i<5;i++)blossom(-4+4*Math.sin(i*2),-59-14*i,30-i*3,true);
    smallLamp(-21,-29,.63);
  });
  grain(3.7,.14);
  return {houses:done(.952)};
})()
