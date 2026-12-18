(() => {
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=atelier(1100,510,1.75,777);
  const ink='#060d25',stone='#1c3653',gold='#f3b459',lamp='#ff6d19',cyan='#8bdddd';
  const varnish=G(124,298,929,377,'1a0e28 411b27 88412d 46202f 6c2730 40192e 8d3a2a 3b1231');
  function lineWithCap(path) {
    L(path,ink,13.2);L(path,'#6c212e',10);L(path,'#ab4430',5);
    c.save();c.translate(0,-4);L(path,'#ebad65',2.6);c.restore();
  }
  function reed(path,r) {
    L(path,ink,r+3);L(path,'#84633e',r);
    c.save();c.setLineDash([.44*r,.69*r]);c.translate(0,-.23*r);c.lineCap='butt';
    L(path,'#deb068',r*.64);c.restore();
  }
  function paperLamp(x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    L('M0 -63 V65','#631338',4);
    B(-12,-48,24,10,ink);
    E(0,0,31,42,G(0,-41,0,43,'8b112a fa2d12 ff981b ff8423 d11623'),0,'#961a2b',3);
    B(-16,-42,32,7,gold);
    for(let j=-4;j<=4;j++) {
      const w=28*Math.sqrt(1-(j/5)**2);
      L(`M${-w} ${j*7} q${w} 6 ${2*w} 0`,'#971a1db0',1.3);
    }
    B(-13,37,26,6,gold);B(-8,41,16,6,ink);
    B(-6,58,12,19,'#cc2623');
    halo(1,4,117,'ff6918',.57);halo(1,4,32,'ff8911',.61);
    star(0,1,18,'#fff39c');
    c.restore();
  }
  // Oarlock, cargo poles and a scarlet pennant.
  P('M55 438 L15 471 L67 456 L167 303 L152 280Z',stone,ink,5);
  L([114,332,75,99],ink,12);
  L([111,322,70,96],gold,2);
  E(76,90,7,12,lamp,0,ink,3);
  P('M80 102 C22 81 31 139 3 124 L21 146 L9 183 Q44 149 91 165Z',G(3,141,85,109,'91273c f5412b ff9f4d'),ink,3);
  L('M16 128 Q52 149 87 112','#ffc064',3);
  reed('M93 161 Q178 229 252 116',5);
  paperLamp(101,229,.72);
  // Side facing the water.
  P('M17 303 Q588 398 1076 302 Q1065 377 1011 417 L939 474 L153 479 Q86 452 17 303Z',varnish,ink,8);
  P('M37 309 L395 292 L946 307 L1072 301 Q1024 382 639 401 Q156 397 37 309Z',
    G(452,284,442,398,'3e1c29 652939 96452d dc773d 833635 372135'),ink,5);
  for(let j=0;j<12;j++){
    const u=156+j*69;
    L([u,308,u+31,373],ink+'a5',3);L([u+5,308,u+36,373],'#e6a153b2',1.5);
  }
  lineWithCap('M26 307 Q510 260 1076 302');
  P('M168 301 L559 278 L640 367 L178 355Z','#0a1029');
  // Curved canopy in layers of ribbed bamboo and lacquer.
  const top='M143 338 C97 217 152 76 270 65 L460 61 C562 48 621 128 634 309 L573 351 L445 365 L197 351 Z';
  const canopy=P(top,G(343,42,311,382,'4789a3 233d5a 101d32 142844 0a142d 11102a 220e29'),ink,6);
  c.save();c.clip(canopy);
  for(let j=0;j<77;j++){
    const h=54+j*4.1;
    L(`M95 ${h} Q329 ${h-19} 542 ${h+2}`,choice(['#7db8c13b','#060e20a3','#5c659344','#40678475']),rng(.86,3.2));
  }
  for(let i=0;i<9;i++){
    const u=121+i*30.8;
    const p=`M${u+18} 366 C${u-38} 229 ${u+39} 37 ${u+158} 57`;
    L(p,ink,11);
    L(p,'#485166',5.3);
    c.save();c.translate(-2,-2);L(p,i%2===0?'#80ccd7':'#e4894f',1.8);c.restore();
  }
  B(123,46,532,284,R(296,21,239,'67e6fa53 2faec428 578bce00'));
  c.restore();
  L('M148 327 C94 208 152 78 272 65 L460 61 Q585 47 612 220',cyan,4.6);
  L('M147 326 Q288 344 367 335','#ac5b2f',6.4);
  // Warm interior with rear window and curtain.
  const door=P('M376 346 C307 163 373 67 462 65 C572 59 618 184 623 316 L561 352Z',G(495,73,537,331,'233456 0c1330 291027 7b2c1e d87036'),ink,6);
  c.save();c.clip(door);
  B(358,111,152,190,G(336,134,488,307,'4f1425 b64024 ffaf2e fff984 d1621c'));
  for(let j=0;j<8;j++)B(379+j*16,101,5.4,198,'#511532');
  for(let j=0;j<8;j++)B(346,141+j*19,183,4,ink);
  halo(436,234,138,'ff7c12',.69);
  for(let j=0;j<7;j++) {
    const x=472+j*23;
    P([x,301,x+20,311,x+64,352,x+38,351],ink);
  }
  P('M402 60 C411 139 399 175 375 230 Q423 283 430 339 L362 346 L314 104Z',
    G(358,192,416,177,'161433 902136 d33330 561326'),ink,4);
  P('M411 64 Q467 174 577 217 L536 341 L668 323 L634 98Z',G(452,85,567,282,'080f2b 741c30 b82722 75152c 240f2c'),ink,4);
  L('M424 65 Q493 171 577 212 L546 336 M382 93 Q426 141 373 219 L417 339',gold,3);
  L('M443 67 Q475 138 547 168 M575 228 L568 326','#f55728',2.3);
  E(575,220,26,13,lamp,0,gold,4);
  c.restore();
  L('M376 346 C307 163 373 67 462 65 C572 59 618 184 623 316',ink,20.6);
  L('M376 346 C307 163 373 67 462 65 C572 59 618 184 623 316','#9a4233',12.6);
  L('M376 346 C307 163 373 67 462 65 C572 59 618 184 623 316',gold,3.4);
  L('M367 344 C299 154 362 58 462 55 C572 52 626 184 633 316',cyan,2.4);
  L('M145 157 Q237 216 365 127',ink,2.3);
  [170,227,280,333].forEach((x,i)=>paperLamp(x,[192,207,200,174][i],.52));
  paperLamp(380,146,.85);
  // Creel and straw rope on deck.
  P('M443 310 L492 297 L504 243 L563 243 L577 316 L601 361 L443 357Z',G(457,337,588,273,'4c3437 c6733a 522a27'),ink,4);
  for(let j=0;j<7;j++){
    const y=j*13+255,dx=j*4;
    L(`M${501-dx} ${y} Q531 ${y+12} ${568+dx} ${y}`,'#e8b5588f',4);
  }
  E(532,246,33,9,ink,0,gold,4);
  P('M535 245 L526 207 L542 222 L560 209 L546 245',redOrOrange(),ink,2.3);
  function redOrOrange(){return G(544,205,556,245,'fddb75 f45e33 902330');}
  for(let i=0;i<3;i++) {
    const y=358-8*i;
    reed(`M381 ${y} c-66 -22 113 -32 101 -6 Q469 ${y+18} 381 ${y}Z`,8);
  }
  for(let j=0;j<6;j++){
    const y=j*6+336;
    L([834,y,939,y-13],woodTone(j),5);
  }
  function woodTone(j){return j%2?'#a74e2d':'#6c2d2a';}
  // Outward-curving lacquered hull and luminous filigree.
  const shell=P('M15 278 Q202 377 524 365 Q871 388 1080 269 Q1057 386 939 470 Q550 518 146 468 Q54 416 15 278',
    G(554,290,547,492,'891f2e 94272e 451b30 2a172f 691e2f 120f2d 115961'),ink,6.6);
  c.save();c.clip(shell);
  for(let i=0;i<130;i++){
    const a=rng(0,1074),y=rng(294,513),w=rng(7,115);
    L([a,y,a+w,y+(.51-a/1074)*w*.62],choice(['#e9974723','#0f0c2266','#d5754b22']),rng(1.2,3.8));
  }
  for(let y=305;y<431;y+=29) {
    const path=`M-3 ${y} Q212 ${y+111} 533 ${y+102} Q850 ${y+120} 1116 ${y-25}`;
    L(path,ink,8);L(path,'#cf7036',2.9);
  }
  c.restore();
  lineWithCap('M15 278 Q202 377 524 365 Q871 388 1080 269');
  L('M21 270 Q237 372 524 361 Q865 386 1082 260','#ffeb9c',2.7);
  for(let j=0;j<12;j++) {
    const x=137+72*j,y=423-68*((x-519)/505)**2;
    c.save();c.translate(x,y);c.rotate((x-519)*-.00063);
    P([-29,0,0,-9,29,0,0,9],null,gold,2.2);E(0,0,7,7,stone,0,gold,2);
    star(0,0,6,lamp);c.restore();
  }
  L('M142 465 Q541 525 935 463',cyan,3.9);
  for(let i=0;i<31;i++){
    const x=rng(86,1019),y=499-28*((x-519)/450)**2;
    L([x,y,x+rng(15,85),y+rng(-2,2)],choice(['#94fffaa1','#97ffe451','#f6f2eb85']),rng(1.3,4));
  }
  grain(5,.29);return {sampan:done(.956)};
})()
