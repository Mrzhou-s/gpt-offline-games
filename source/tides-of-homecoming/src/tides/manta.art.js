(() => {
  // A sky ray seen from just below the leading wing. The gold rays in the
  // membrane echo the rising sun and the markings of the island lighthouse.
  const {c,rng,G,R,P,L,E,halo,star,grain,done}=atelier(1200,634,1.6,3008);
  const gold=G(190,125,774,392,'fff8d6 f7b84e ffffd7 ffbb63 ffffce');
  const crest=G(480,146,641,408,'fff8a1 ffbb51 f45449 c22356 3b1743');
  const fin=G(490,335,819,559,'4c123d 923053 d54b55 f47442 ffc053 ffffab');
  const ivory=G(860,210,875,414,'cb6264 ffe398 ffffc6 ffa66b 76335b');
  const ink='#401647';
  // Twin threads trailing in the wake.
  for(let i=2;i>=0;i--){
    c.save();c.translate(13*i,-11*i);
    const plume='M538 333 C382 318 331 355 240 348 C149 341 76 273 16 365 C106 286 141 362 222 364 Q291 373 378 352 Q448 335 529 369Z';
    c.globalAlpha=i?.53:1;
    P(plume,G(81,303,98,368,'fffedb ffbe54 eb544c 822150 ffc14e'),gold,2);
    L('M18 365 C113 280 135 366 247 357 C340 349 404 308 502 343','#fffed1c4',2);
    c.restore();
  }
  P('M452 320 Q345 344 286 257 Q379 260 491 285Z',crest,gold,2);
  for(let i=0;i<6;i++)L('M289 259 Q361 '+(269+i*8)+' 455 '+(305+i*3),'#ffe8a18e',1.7);
  P('M444 330 Q349 379 331 420 Q391 382 518 372Z',fin,gold,2);

  function ornament(path,near){
    c.save();c.clip(path);
    const [ax,ay]=near?[902,371]:[729,225];
    const [bx,by]=near?[510,561]:[513,47];
    c.globalCompositeOperation='screen';
    for(let k=0;k<70;k++) {
      const f=k/70;
      const x0=ax-f*254,y0=ay+f*(near?-56:27);
      const x1=bx+f*(near?197:-141),y1=by+f*32;
      const bend=near?158:-113;
      const shape='M'+x0+' '+y0+' Q'+(x1+70)+' '+(y0+bend*(.73+f))+' '+x1+' '+y1;
      L(shape,k%5===0?'#ffe1919f':'#ffad8f52',k%5===0?2.2:1);
    }
    c.globalCompositeOperation='source-over';
    for(let i=0;i<540;i++) {
      const x=rng(314,944),y=rng(30,618),size=rng(.39,2.4);
      E(x,y,size,size,rng()<.18?'#ffe8a7':'#ffeed470');
    }
    c.restore();
  }
  const far=P('M398 306 C478 253 491 173 419 84 C402 62 372 41 380 29 C614 64 751 166 902 252 L665 297Z',
    G(476,20,527,292,'fffbc0 ffc651 f75431 b92359 271543 3a2542'),gold,4);
  ornament(far,false);
  L('M384 32 C575 100 597 201 650 238 Q520 196 466 88','#ffcd72',5);
  L('M385 33 Q567 80 693 200 M392 41 Q593 144 606 199 Q556 178 512 142','#fff4ab',2.4);
  P('M415 246 C463 233 463 146 400 96 Q511 150 511 258Z',G(436,123,491,261,'ffb353 d0384c 651447'),gold,2);
  for(let i=0;i<6;i++) {
    const x=497+27*i,y=105+13*i;
    E(x,y,8+i,3.8,'#712341',.6,'#ffd879',1.6);
    E(x+1,y,3.3,2.2,'#fff8a6',.6);
  }
  // Cephalic lobes curl away from the face.
  P('M792 231 C890 229 953 92 1090 116 C966 136 1043 261 919 293Z',crest,gold,3);
  P('M883 216 C947 176 987 112 1082 118 C961 141 1034 249 911 264Z',ivory,gold,2);
  L('M937 225 C1006 190 979 147 1050 123','#f68252',4);
  const body=P('M357 326 C451 298 506 239 621 201 Q716 164 840 209 C900 230 946 205 987 241 Q1023 277 964 322 C897 362 808 401 671 382 Q520 352 357 343Z',
    G(618,189,644,392,'ffdb6e f5753e f53e47 ac1745 601543 351f48 6e2d53'),gold,3);
  c.save();c.clip(body);
  for(let j=0;j<5;j++) {
    const path='M385 '+(324+j*5)+' C552 '+(315+j*7)+' 594 '+(192+j*32)+' 895 '+(233+j*11);
    L(path,j===0?gold:'#f8853c99',j===0?5:3);
  }
  for(let i=0;i<590;i++){
    const x=rng(360,937),y=rng(188,368),r=rng(.33,2.13);
    E(x,y,r,r,'#fffbc790');
  }
  for(let i=0;i<11;i++){
    const x=527+i*30,y=279-49*Math.sin(.2+i*.265);
    E(x,y,9,4,'#881a46',-.4+i*.052,gold,1.8);
    E(x+1,y,5.5,2.9,'#fff3a4',-.4+i*.052);
  }
  c.restore();
  // White underside and curved gill slits.
  P('M463 348 Q721 324 884 289 Q950 280 999 270 C975 359 801 431 654 385 Q534 352 463 348Z',
    ivory,gold,2);
  P('M637 349 Q736 335 901 298 Q760 371 637 349','#fff1b0');
  for(let i=0;i<5;i++){
    c.save();c.translate(849-i*23,320+i*7);c.rotate(.23+i*.04);
    P('M0 0 Q-19 9 1 34 Q-8 14 10 -1Z','#ae4c56');
    L('M7 0 Q-8 16 2 33','#fffdbd',2.4);c.restore();
  }
  L('M909 295 Q944 306 984 274','#6d2544',6);
  L('M909 299 Q940 311 979 282','#fffeca',3.6);
  P('M893 289 C1004 283 1043 230 1103 234 C1159 237 1188 211 1185 179 C1163 235 1118 199 1073 201 C1023 200 1028 228 972 239 Q906 258 893 289Z',crest,gold,3);
  P('M951 278 C1036 247 1056 258 1115 261 Q1177 264 1185 180 C1155 263 1078 197 1040 231Z',ivory,gold,3);
  L('M985 269 C1069 210 1142 292 1179 199','#ff8e47',4);
  L('M967 278 C1047 255 1109 216 1153 226','#fff99c',3);

  // Long swept lower wing with a pierced sun design.
  const wing=P('M922 287 C837 364 808 495 645 558 C532 601 390 625 272 611 Q410 574 445 475 Q503 351 386 339 C539 334 603 284 705 276 C809 270 860 306 922 287Z',
    G(650,279,738,542,'8c1d4d 3b2046 601746 af2345 f6533b ffaa3b ffffb1'),gold,3.3);
  ornament(wing,true);
  P('M836 341 C740 491 663 558 307 607 Q510 559 549 395 Q638 485 836 341Z',
    G(651,358,695,549,'391841 85204f db2748 ff8a38 fff6a5'),gold,2);
  for(let j=0;j<3;j++){
    L('M315 606 Q'+(615+j*46)+' '+(536+j*9)+' 813 '+(367+j*4),'#ffec95',2.8);
  }
  for(let j=0;j<6;j++){
    const x=531+j*23,y=478-13*Math.sin(j*.4)-j*7;
    E(x,y,15-j,5,ink,-.67,gold,1.7);
    E(x+3,y-2,6,2.7,'#fff389',-.67);
  }
  L('M284 611 C604 595 736 545 893 316 M420 340 Q632 364 734 312',gold,4);
  c.save();c.translate(660,366);c.transform(1,-.25,-.37,.65,0,0);
  for(let j=0;j<18;j++) {
    c.rotate(Math.PI/9);
    P([0,-23,5,-28,0,-(j%3===0?78:45),-5,-28],gold);
  }
  E(0,0,26,26,'#ffb750',0,'#fff5a3',3);
  E(0,0,18,18,'#fffcd0');
  c.restore();
  halo(660,363,89,'ffbd5c',.72,.63);
  // The dark profile of the mask keeps the eye distinct at small scale.
  P('M749 246 C809 245 864 271 938 239 Q926 282 842 282 Q798 271 749 246Z',ink,gold,3);
  E(880,265,21,16,ink,-.28,gold,2);
  E(882,264,11,11,'#ffbc47');E(885,264,6,9,'#3b1b36');
  E(886,260,3.7,3.7,'#fffdc8');E(877,265,1.5,1.5,'#ffee94');
  L('M753 236 C806 232 862 268 931 230',gold,4);
  for(const [x,y,r] of [[417,42,16],[581,106,8],[914,222,8],[659,365,30],[477,515,10],[1049,217,19],[311,607,12],[151,339,8],[755,305,10],[592,213,7],[738,493,18]]) {
    halo(x,y,r*3,'ffbd55',.79);star(x,y,r,'#fffde5',.27);
  }
  grain(4,.13);
  return {sunray:done(.968)};
})()
