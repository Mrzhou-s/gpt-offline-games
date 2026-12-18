/* 沉月蛟. The spine is an arc-length sampled chain of cubic splines.
   Scales and fins are drawn in local tangent coordinates, tail to head. */
(() => {
  const {c,rng,choice,G,R,P,L,E,B,halo,star,grain,done}=atelier(1510,690,1.68,5678);
  const ink='#0c2147',abyss='#15224b',blue='#0f6697',jade='#3de3d3',ice='#c3fff0',light='#ffe2a3';
  const crown=G(1251,56,1182,250,'fffbc1 ffc352 c06538 732f48');
  const splash=G(149,378,254,538,'63fff2 1bbec3 2754ae 8a46ac ffc69d');
  const spine=[
    [[129,360],[227,388],[241,552],[413,522]],
    [[413,522],[572,495],[635,236],[782,276]],
    [[782,276],[890,307],[896,442],[1014,423]],
    [[1014,423],[1150,401],[1066,195],[1272,231]]
  ];
  const path=[];
  let length=0;
  for(const segment of spine){
    for(let j=0;j<260;j++){
      const q=j/260,p=1-q;
      const w=[p**3,3*p*p*q,3*p*q*q,q**3];
      const pos=[0,1].map(k=>segment.reduce((s,v,i)=>s+w[i]*v[k],0));
      const last=path.at(-1);
      if(last)length+=Math.hypot(pos[0]-last.x,pos[1]-last.y);
      path.push({x:pos[0],y:pos[1],d:length});
    }
  }
  for(let i=0;i<path.length;i++){
    const l=path[Math.max(0,i-2)],r=path[Math.min(i+2,path.length-1)];
    const part=path[i];
    part.angle=Math.atan2(r.y-l.y,r.x-l.x);
    const v=part.d/length;
    part.k=.275+.748*v**.71+.168*Math.sin(v*Math.PI);
    part.r=part.k*63;
  }
  function facing(p,fn) {
    c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.k,p.k);
    fn();c.restore();
  }
  function sweep(d,palette,weight=2.7) {
    const path=P(d,palette,ice,weight);
    c.save();c.clip(path);
    for(let j=0;j<74;j++){
      const x=rng(0,315),y=rng(163,548);
      E(x,y,rng(.8,3.2),rng(.62,2),choice(['#ffffff87','#ffe590aa']));
    }
    c.restore();
  }
  // Fin streamers. A sharp golden edge wraps the transparent blue membrane.
  sweep('M189 400 Q86 374 46 306 C4 243 64 179 12 145 Q101 181 117 244 Q136 274 124 324 Q162 335 189 400Z',splash);
  sweep('M193 421 Q161 466 111 464 Q62 461 22 541 Q30 454 67 428 Q93 383 165 393Z',G(35,486,179,376,'ffeca7 28d7dc 3e69c0 193877'));
  P('M174 398 C52 314 145 241 154 202 Q169 285 228 293 L198 320 Q230 320 251 396 Q190 319 174 398',G(181,240,173,376,'ffe0ae 55c7f2 236694 293d6a'),ice,2.8);
  for(const d of [
    'M183 405 C32 339 77 262 35 189','M165 378 Q94 302 61 197','M150 371 C55 303 88 247 53 231',
    'M181 410 C81 405 59 447 34 506','M193 412 Q79 429 42 481','M171 311 Q142 278 155 230'
  ])L(d,light,1.95);
  L('M205 425 C37 340 100 151 23 145 M179 413 Q92 400 77 499 Q67 554 31 565',jade,3.2);
  for(let i=0;i<15;i++)star(rng(22,222),rng(187,494),rng(1,9),light,rng(-.6,.7));
  function flipper(x,y,angle,k) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
    const fin=P('M10 0 Q-143 28 -162 149 Q-153 140 -103 126 Q-180 186 -245 191 Q-148 221 -50 157 C-43 149 2 105 16 73 Q43 22 10 0Z',G(-181,189,12,0,'ffcf8a 66ffec 0e9ebc 206492 182b64'),ice,2);
    c.save();c.clip(fin);
    for(let i=0;i<21;i++){
      const q=i/20;
      L(`M17 8 Q${-181*q} ${157-86*q} ${-271+q*173} ${212-q*74}`,choice(['#eefbce8a','#9affeca5','#131b5965']),rng(1,2.5));
    }
    c.restore();
    L('M31 23 Q-72 188 -206 191 Q-274 193 -297 242',light,3);
    for(let j=0;j<36;j++)E(rng(-172,1),rng(11,164),1,1,light);
    c.restore();
  }
  flipper(1073,421,-.21,.65);flipper(512,469,-.38,.53);
  // Curled dorsal plumes.
  let next=0;
  for(const v of path)if(v.d>=next) {
    facing(v,()=>{
      const h=rng(85,147);
      P(`M28 -33 Q-10 -62 -47 ${-h} Q-29 -104 -72 -86 Q-39 -83 -36 -26Z`,G(-12,-h,-3,-38,'ffcb88 85fff2 20bccd 2a428e'),ice,1.74);
      L(`M-12 -45 Q-23 -84 -44 ${-h+9}`,light,1.6);
    });
    next=v.d+31*v.k;
  }
  const outline=[
    ...path.map(v=>[v.x+Math.sin(v.angle)*v.r,v.y-Math.cos(v.angle)*v.r]),
    ...path.slice().reverse().map(v=>[v.x-Math.sin(v.angle)*v.r,v.y+Math.cos(v.angle)*v.r])
  ].flat();
  const edge=P(outline,abyss,light,5);
  c.save();c.clip(edge);
  const indices=[];
  next=0;
  for(const v of path) {
    facing(v,()=>{
      B(-6,-68,13,140,G(0,-62,0,62,'a0fff2 13adbf 165399 1d3976 1c3860 995b66 ffc66e fffff5'));
    });
    if(v.d>next) {
      indices.push(v);
      next=v.d+19*v.k;
    }
  }
  for(const v of indices) {
    facing(v,()=>{
      P('M-24 25 Q5 37 14 25 L19 70 H-26Z',G(0,23,0,62,'84537a f19666 ffe897 fff9cf'),'#502b56',1.15);
      L('M8 30 Q-2 50 14 65',light,2);
      for(let j=0;j<6;j++) {
        const x=j%2?12:3,y=-58+j*15;
        c.save();c.translate(x,y);c.rotate(.23*Math.sin(j*.65));
        const color=[jade,'#2bb4cc','#2c89c2','#245c9b','#293c77','#512f69'][j];
        P('M-17 -6 Q-7 -13 11 -7 L15 2 Q-2 14 -17 6 L-24 0Z',G(3,-9,4,8,color.slice(1)+' '+color.slice(1)+'cc 173a68'),'#0a346d',1.06);
        L('M-18 -1 Q-9 9 4 6',choice([ice+'ba',light+'97','#45dfdf96']),1.6);
        if(rng()>.7)E(-8,1,4.5,1.85,ice+'a5',-.12);
        c.restore();
      }
    });
  }
  for(let i=0;i<11500;i++){
    E(rng(120,1300),rng(123,580),rng(.42,4.1),rng(.52,1.6),choice(['#ffe8a126','#1a206c26','#8ddcfc33']),rng(0,3));
  }
  c.restore();
  next=25;
  for(const v of path)if(v.d>=next){
    facing(v,()=>{
      E(0,-13,6,6,'#fecc79',0,ink,1.4);
      halo(0,-14,52,'52fbf3',.66);star(0,-14,rng(8,19),'#fff4c4',.085);
      for(let j=0;j<7;j++)E(rng(-30,13),rng(-38,17),rng(.7,2),1.33,ice);
    });
    next=v.d+rng(68,103)*v.k;
  }
  flipper(688,339,.08,.89);flipper(1150,311,-.23,1.02);
  // Antlers, a silver mane, and an illuminated brow.
  function antler(d) {
    L(d,'#142550',17);
    L(d,crown,13);
    c.save();c.translate(-2,-2);L(d,light,3.4);c.restore();
  }
  antler('M1241 169 Q1204 110 1116 74 L1054 27 M1160 99 L1157 44 L1170 17 M1116 74 L1044 85 L997 64');
  antler('M1178 176 Q1145 131 1045 120 L1025 76 L993 41 M1045 120 Q1009 139 918 111');
  P('M1244 169 C1176 122 1130 205 1027 171 Q1063 204 1133 218 Q1074 221 1026 271 Q1081 251 1181 274 Q1097 300 1107 351 Q1130 320 1213 310 Q1288 318 1347 272Z',G(1060,191,1231,284,'fff8be c3f6eb 62d1e8 236d9f 394773'),ice,3);
  for(let i=0;i<14;i++){
    const x=1086-i*5,y=161+i*10;
    const point=i<7?y-49:258+i*6;
    const col=i%4===0?light:ice;
    L(`M1287 ${171+i*7} Q1185 ${y} ${x} ${point} Q${x-78} ${point-23} ${x-98} ${point+11}`,col,i%3?.85:3.2);
  }
  P('M1208 208 Q1140 175 1102 117 Q1149 111 1208 137 Q1249 162 1269 180Z',G(1119,104,1232,187,'ffd393 e46f76 6b4572 212957'),light,2.8);
  L('M1128 129 Q1227 141 1206 187','#ffc787',3);
  const face='M1177 206 C1226 112 1307 126 1340 181 Q1389 192 1411 160 Q1439 155 1455 175 Q1470 194 1453 213 Q1468 227 1448 248 Q1362 292 1282 269 Q1241 314 1198 291 Q1182 241 1140 234Z';
  P(face,G(1231,145,1326,279,'fff0b0 87faec 3baebf 225694 392e61'),ink,5.1);
  c.save();c.clip(new Path2D(face));
  P('M1232 239 Q1369 257 1454 197 L1492 271 L1243 307Z',G(1338,220,1351,285,'fffcd0 fbd999 bf6771 433664'));
  P('M1192 214 L1218 139 L1324 120 L1380 185 L1309 175Z','#c8fff78f');
  P('M1367 209 Q1422 196 1419 150 L1452 182 Q1415 197 1409 219Z',jade);
  for(let i=0;i<240;i++)E(rng(1200,1456),rng(145,284),rng(.56,2.7),rng(.51,1.6),choice(['#50226635','#feffd844']));
  c.restore();
  L('M1197 226 Q1270 171 1349 181 Q1408 195 1422 162 Q1440 148 1458 178',light,3.5);
  P('M1226 186 Q1271 184 1318 203 Q1288 250 1226 186Z',ink,ink,5.3);
  E(1288,207,13,13,'#ece450',.21,'#762e39',3);E(1292,207,5,11,ink);
  E(1296,202,3.9,3,ice);halo(1290,206,28,'ffd923',.38);
  P('M1217 150 Q1267 181 1314 179 L1352 202 Q1301 188 1275 191 Q1245 185 1217 150Z',G(1256,159,1278,193,'fffac6 ffa725 c1523a'),ink,2.3);
  L('M1218 148 Q1259 178 1318 179',ice,3.2);
  L('M1318 228 Q1392 239 1455 207',ink,5.7);L('M1321 232 Q1392 242 1453 212',light,2);
  E(1435,184,9.5,4.8,ink,-.5,light,1.8);
  L('M1351 245 Q1371 248 1406 236','#a26742',3);
  P('M1385 272 Q1361 320 1303 330 Q1321 311 1323 297 Q1276 333 1234 308 Q1283 296 1270 267Z',G(1286,268,1299,322,'fffab0 feeac3 96e5f2 5686d4'),ice,3);
  for(const [d,w] of [
    ['M1425 206 C1501 177 1468 69 1335 93 C1189 119 1213 25 1300 37 Q1364 45 1340 70',3.5],
    ['M1401 214 C1550 171 1500 406 1314 390 Q1130 368 1238 457 Q1276 479 1293 438',4.6],
    ['M1388 231 Q1479 247 1431 336 Q1383 398 1282 363 Q1226 359 1208 391',1.88]
  ]){L(d,ink,w+2);L(d,light,w);}
  for(let i=0;i<17;i++){
    const a=rng(-.8,1.9);
    E(1433+Math.cos(a)*54,208+Math.sin(a)*52,rng(.9,2.9),1.35,light);
  }
  halo(1141,92,94,'53ffef',.53);
  halo(993,41,46,'ffc34d',.65);star(993,41,16,ice);
  halo(1423,203,66,'ffff63',.3);
  grain(4.3,.2);
  return {dragon:done(.95)};
})()
