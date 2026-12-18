(() => {
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=atelier(1080,737,1.5,8176);
  const ink='#161c36',edge='#321f34',sun='#ffcf77';
  function rope(points,r) {
    L(points,ink,r+4);L(points,'#90504a',r);
    c.save();c.translate(-r*.13,-r*.22);
    c.setLineDash([r*.43,r*.59]);
    c.lineCap='butt';L(points,'#d79562',r*.79);
    c.translate(-.46,-r*.17);
    L(points,'#ffc66a',r*.23);c.restore();
  }
  function post(x,y,r,h,wraps,bright) {
    const left=x-r,right=x+r;
    const colors=bright?'44213d 6b3743 794243 aa5b45 e79851 ffc266':'151831 221c34 432642 513047 74424a b25d42';
    B(left,y,2*r,h,G(left,y,right,y,colors));
    for(let j=0;j<48;j++){
      const u=rng(left,right),v=rng(y,y+h*.94);
      const dy=rng(8,h*.35);
      L([u,v,u+rng(-r*.06,r*.056),v+.4*dy,u-1,Math.min(y+h,v+dy)],choice([ink+'51',ink+'8d',sun+'4a']),rng(.7,2.6));
    }
    L([left,y,left,y+h],ink,3);
    L([right,y,right,y+h],bright?sun:ink,2.5);
    E(x,y,r,r*.31,G(x,y-5,x,y+9,bright?'fff2a2 ffcb69 b97449':'ffb655 b95e37 602f42'),0,edge,2.6);
    for(let j=1;j<5;j++)E(x+3,y,r*.18*j,r*.053*j,null,0,'#6023408f',1.3);
    L([left+8,y-2,x-r*.2,y+3,x-r*.1,y+6],edge,2.1);
    if(bright)L(`M${x-r*.45} ${y-r*.28} Q${x+r*1.2} ${y-r*.28} ${x+r} ${y+2}`,'#fff4ae',4);
    for(let i=0;i<wraps;i++){
      const yy=y+r*.68+12*i;
      rope(`M${left-1} ${yy} Q${x-6} ${yy+r*.45} ${right+1} ${yy-4+5*Math.cos(i)}`,11);
    }
  }
  // Heavy joints sit in deep shade below the decking.
  P([0,326,842,307,840,380,0,575],G(0,337,0,531,'27182d 4b2239 221f38 0c1934'),ink,4);
  P([351,737,433,737,697,375,626,395],G(469,602,508,632,'10162c 362139 7c3d40 2e1d33'),ink,6);
  P([821,352,605,623,604,561,783,353],G(671,482,724,518,'191932 27223b 753c47'),ink,5);
  post(583,418,43,351,1,false);
  post(842,324,45,410,0,false);
  post(213,481,59,266,0,false);
  P([0,372,940,319,940,371,0,514],G(0,346,0,510,'171529 45243d 3b223b 211b31'),ink,4);
  for(let i=0;i<7;i++){
    const x=70+129*i, r=60-x*.015;
    const y=426-.087*x;
    E(x,y,r*.23,r*.19,ink);
    E(x+1,y-1,r*.14,r*.13,'#62404a');
    E(x+3,y-4,3.6,1.5,'#cd7447');
    L([x-35,y+14,x+32,y+8],ink+'8f',1.6);
  }
  post(522,188,33,99,3,true);
  post(71,107,46,190,4,true);
  rope('M72 162 Q244 305 523 232',12);

  // Sixteen tapered planks.
  for(let i=0;i<16;i++){
    const a=i/16,b=(i+1)/16;
    const left=-98+966*a,right=-98+966*b-1;
    const x=-700+1663*a,xx=-700+1663*b-1;
    const y=257+8*a,yy=453-133*a;
    const top=[left,y,right,y+.8,xx,yy-8,x,yy];
    const d=31-12*b;
    P([x,yy,xx,yy-8,xx,yy-8+d,x,yy+d],G(x,yy-6,x,yy+d,'9f5144 42243d 1f1b33'),ink,3);
    c.save();
    const board=P(top,G(left,y-18,x,yy,choice(['ffda73 d98144 9c4543 61303f','ffe28e d9803c b75736 683143','fbbc68 d76a38 a4463c 642840'])),edge,2.6);
    c.clip(board);
    for(let j=0;j<38;j++){
      const s=rng(),v=rng(.01,.82),vv=Math.min(1,v+rng(.15,.65));
      const sx=left+(right-left)*s,ex=x+(xx-x)*s,dy=yy-y-s*7;
      L([sx+(ex-sx)*v,y+dy*v,sx+(ex-sx)*(v+vv)/2+rng(-3,4),y+dy*(v+vv)/2,sx+(ex-sx)*vv,y+dy*vv],choice(['#ffb7527e','#ffeb993c','#44152a63','#5821367a']),rng(.5,2.6));
    }
    c.restore();
    L([left+2,y+2,right,y+2,xx-3,yy-10],'#ffe18d',2.4);
    L([x,yy,xx-1,yy-8],'#ffc064',1.7);
    for (const k of [.21,.86]) {
      const u=x+(xx-x)*k;
      E(u,yy-11-7*k,4,1.6,edge);
      E(u+1,yy-10-7*k,2.8,.61,sun);
    }
  }
  // A painted fish crate and tackle pail.
  P([0,332,511,276,739,283,612,338,0,408],'#501d369f');
  function crate(x,y,w,h) {
    c.save();c.translate(x,y);
    const d=w*.26;
    P([0,0,w,-14,w,-h-15,0,-h],G(0,-h,0,0,'b95339 57283c 411f35'),edge,4);
    P([w,-14,w+d,-37,w+d,-h-33,w,-h-15],G(w,0,w+d,4,'ef8446 b15943'),edge,4);
    for(let i=0;i<4;i++){
      const b=-h*i/4;
      L([0,b,w,b-14,w+d,b-37],edge,2.5);
      L([0,b-1.8,w,b-15.8,w+d,b-38],'#ffc34b8d',2);
    }
    L([w-5,-18,w-5,-h-17,4,-h+1,4,-3],'#9d4d3d',13);
    L([2,-h-5,w-6,-h-20,w+d,-h-37],sun,4);
    L([w-12,-h-14,11,-5],edge,18);
    L([w-12,-h-14,11,-5],'#99413d',14);
    for(const [u,v] of [[6,-7],[w-5,-23],[8,-h+9],[w-7,-h-7]])E(u,v,3,3,ink);
    c.restore();
  }
  crate(162,333,157,104);
  crate(33,355,139,96);
  crate(156,233,119,82);
  function bucket(x,y,r) {
    c.save();c.translate(x,y);
    P([-r,-r*1.7,r,-r*1.7,r*.77,0,-r*.77,0],G(-r,0,r,0,'1f2c49 385061 284460 517c79 f58840'),ink,3);
    E(0,0,r*.77,r*.2,ink);
    E(0,-r*1.65,r,r*.34,'#162238',0,'#f1bc79',4);
    E(0,-r*1.54,r*.81,r*.16,'#557fb0');
    L(`M${-r*.76} ${-r} Q0 ${-r*3.97} ${r*.9} ${-r*1.1}`,ink,4);
    L(`M${-r*.72} ${-r} Q0 ${-r*3.88} ${r*.92} ${-r*1.1}`,'#f0ad5c',2);
    P('M-13 -58 L-26 -86 Q-19 -84 -12 -77 L-4 -93 Q7 -78 -6 -58','#ff7542',ink,1.7);
    L('M15 -62 Q27 -84 20 -103','#8d4a44',3);
    E(20,-106,4,9,'#f74535');
    E(20,-101,4,4,'#f5bf71');
    c.restore();
  }
  bucket(502,327,41);

  // Cabin lantern. Flame drawn in game.
  function lantern(x,y) {
    c.save();c.translate(x,y);
    const gold=G(-47,0,44,0,'391f34 994645 f49c4c 6d3645 472438 ff974a');
    L('M-27 -137 C-48 -225 48 -225 27 -137',ink,7);
    L('M-29 -136 C-47 -225 48 -225 29 -137','#d4804a',2.4);
    E(0,-7,54,11,ink);
    P('M-51 -7 L-53 -15 L-41 -29 L-32 -31 L-32 -52 H32 L32 -33 L45 -29 L54 -15 L49 -7Z',gold,ink,3);
    P('M-36 -125 Q-49 -38 -28 -37 L28 -37 Q48 -45 36 -125Z',G(0,-121,0,-34,'fe7b19 fffe82 ffa623 f36613'),ink,4);
    B(-33,-169,66,23,gold);
    E(0,-169,34,7,'#774145',0,ink,2);
    P('M-49 -122 L-46 -133 L-27 -148 L27 -148 L48 -132 L48 -125 Z',gold,ink,4);
    L('M-50 -125 Q0 -116 49 -125','#ffcf73',3);
    L('M-34 -39 L-39 -119 M-23 -39 L-16 -119 M34 -39 L39 -119 M23 -39 L16 -119','#522039',4.5);
    L('M-44 -30 L44 -30 M-51 -16 L51 -16','#ffba5e',2);
    halo(0,-78,169,'ff8917',.51);
    halo(1,-80,57,'ffd850',.67);
    c.restore();
  }
  lantern(375,320);
  for(let i=0;i<4;i++) {
    const x=234+i*1.9,y=355-i*10;
    rope(`M${x} ${y-21} C${x+120} ${y-36} ${x+114} ${y+9} ${x} ${y+7} C${x-110} ${y+14} ${x-101} ${y-23} ${x} ${y-21}`,12);
  }
  post(682,331,40,409,4,true);
  post(80,342,77,428,5,false);
  rope('M82 426 Q295 631 680 390',21);
  rope('M91 422 C227 527 473 664 684 371',17);
  L('M0 632 Q260 595 470 762',ink,20);
  // Sea grass and wildflowers along the near rail.
  function spray(x,y,h,flower) {
    const dx=rng(-.4,.5)*h;
    const a=x+dx,b=y-h;
    L(`M${x} ${y} Q${x-19} ${y-h*.7} ${a} ${b}`,ink,h*.026);
    for(let i=0;i<6;i++){
      const k=rng(.12,.74),q=i%2?-1:1;
      const u=x+dx*k*k-38*k*(1-k),v=y-h*(1.4*k-.4*k*k);
      const d=h*rng(.1,.6)*q;
      const p=`M${u} ${v} q${d*.22} ${-h*.21} ${d} ${-h*.24} q${-d*.2} ${h*.13} ${-d} ${h*.25}`;
      P(p,G(u,v,u+d,v-h*.25,choice(['111831 17223d 314659','141d3b 264651 805346','131932 1b2b43 214850'])));
      L([u+d*.39,v-h*.18,u+d*.85,v-h*.24],choice(['#ffb3529e','#c97a44a6']),1.3);
    }
    if(flower) {
      const r=rng(4,14),color=choice(['#ffc55c','#f65926','#fb7838','#ff9d42']);
      for(let j=0;j<5;j++){
        const t=j*Math.PI*.4;
        E(a+Math.cos(t)*r,b+Math.sin(t)*r,r*.88,r*.44,color,t);
      }
      E(a,b,r*.61,r*.61,'#743139');
      E(a+2,b-3,r*.33,r*.31,'#ffe485');
    }
  }
  for(let i=0;i<85;i++) {
    const x=rng(-31,741),y=rng(730,801);
    spray(x,y,rng(32,505-x*.61),i%7===2);
  }
  grain(5,.62);
  return {pier:done(.937)};
})()
