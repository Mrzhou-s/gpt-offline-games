/* Field guide illustrations double as the moving fish in the reef. */
function drawSpecies(f) {
  const img=surface(400,264);
  const c=img.getContext('2d');
  c.scale(2,2);c.translate(0,1);
  c.lineJoin='round';c.lineCap='round';
  const {id,kind,tier,main,light,shade}=f;
  const ink='#10233f',shine='#fff9d5',eye='#0e1632';
  const gold=id>=12?'#9efdea':'#fff1a8';
  const rng=seedRandom(id*101+5);
  const paint=(path,fill,line=shade,w=1.95)=>stroke(c,path,line,w,fill);
  const line=(path,col,w=1.4)=>stroke(c,path,col,w);
  const G=(x,y,xx,yy,...colors)=>linear(c,x,y,xx,yy,...colors);
  const scales=G(0,28,9,101,light,main,main,shade);
  const fin=G(23,18,73,93,light,main,shade,light);
  const bodyGlow=G(80,20,86,102,light,main,main,light,shine);
  const belly=G(97,62,94,103,light+'70',light,shine);
  function iris(x,y,s=1) {
    c.save();c.translate(x,y);c.scale(s,s);
    oval(c,0,0,8.4,9.25,light,ink,1.6);
    oval(c,1,-.3,6.89,8.1,eye);
    oval(c,2.2,4.1,4.36,2.49,'#4b7695');
    oval(c,3.45,-3.63,2.8,2.83,'#fff');
    oval(c,-1.55,2.6,1.21,1.26,shine);
    c.restore();
  }
  function stars(x,y,w,h,n=13) {
    for(let j=0;j<n;j++) {
      const u=x+rng()*w,v=y+rng()*h;
      if(j%3===0)sparkle(c,u,v,1+rng()*6,gold,.19);
      else oval(c,u,v,rng()*1.6+.62,1.5,shine);
    }
  }
  function whiskers(x,y) {
    c.save();c.translate(x,y);
    line('M-2 -5 Q24 -17 18 9 Q12 21 28 17 M0 -4 Q23 22 -11 32',light,2.2);
    c.restore();
  }
  function tail(wide=false) {
    if(wide){
      paint('M64 66 Q21 60 12 10 Q42 11 53 21 Q64 29 62 43 Q80 24 88 22 Q74 39 79 58 Z',fin);
      line('M13 13 Q48 29 58 49 M25 18 Q38 42 57 51',light,1.4);
    }else{
      paint('M67 57 Q42 34 12 27 Q16 52 28 62 Q15 76 14 99 Q43 92 70 69Z',fin);
      line('M18 35 Q35 45 52 58 M20 91 Q46 73 55 73 M26 84 L40 69 M28 46 L40 56',light);
    }
  }
  function regular() {
    const fat=['angel','stripe','puff'].includes(kind);
    const long=['mackerel','wing'].includes(kind);
    const puff=kind==='puff';
    const koi=kind==='koi';
    if(fat) { c.translate(13,-11);c.scale(.881,1.18); }
    if(long) { c.translate(0,14);c.scale(1,.79); }
    if(kind==='angel') {
      paint('M69 59 Q60 27 49 10 Q120 16 126 54 M69 70 Q60 91 53 110 Q108 105 128 70Z',fin);
      line('M59 19 Q83 27 103 44 M63 102 Q83 90 103 81',light,1.3);
    }else if(!puff) {
      paint('M69 53 Q63 30 81 25 Q105 25 126 38 L142 40 L133 62 M70 76 Q57 83 61 96 Q87 99 113 90 L111 79',fin);
      line('M78 48 L76 33 M87 44 L85 31 M94 44 L93 32 M102 43 L102 34',light+'a5');
    }
    if(koi){
      paint('M68 69 C43 97 30 54 7 112 Q38 96 54 108 Q56 90 74 72 M70 62 C37 55 39 5 7 17 Q30 24 14 43 Q32 72 70 69',fin);
      line('M15 18 Q31 26 29 40 T55 65 M16 105 Q29 85 41 85 T63 79',gold,2);
    }else tail();
    if(puff){
      for(let j=0;j<19;j++){
        c.save();c.translate(114,65);c.rotate(j*TAU/19);
        c.scale(1,1+.31*abs(sin(j*TAU/19)));
        paint('M-5 -30 L1 -44 L6 -30',light,shade,1.35);
        c.restore();
      }
    }
    const path=puff?'M50 66 C58 31 94 17 131 26 C196 44 183 95 122 103 Q70 108 50 66Z':
      'M47 58 C68 49 79 27 124 31 C148 33 169 46 177 57 Q182 62 175 66 Q179 74 170 79 C137 105 97 102 65 79 Q54 73 47 73 Q58 65 47 58Z';
    const body=paint(path,bodyGlow,shade,2.4);
    c.save();c.clip(body);
    paint('M48 68 C92 81 142 56 182 68 L193 118 L50 109Z',belly,null);
    paint('M53 59 Q112 9 180 55 Q136 10 69 22Z',light+'c2',null);
    for(let x=62;x<138;x+=9)for(let y=35;y<84;y+=9) {
      const o=y+(x%2)*4.5;
      curve(c,[x,o,x+7,o+5,x,o+9],shine+'42',1);
    }
    if(kind==='stripe'||kind==='angel') {
      [76,105,126].forEach((x,i)=>{
        c.save();c.translate(x,0);
        paint('M0 26 Q21 52 2 93 Q1 59 -16 25Z',i===1?shade+'ea':shade+'c7',light,2);
        c.restore();
      });
    }
    if(kind==='mackerel') {
      for(let k=0;k<8;k++) {
        c.save();c.translate(73+k*8,0);
        line('M0 28 C-7 38 10 44 0 55',shade,3.4);c.restore();
      }
      line('M53 60 Q92 55 145 60',light,3.1);
    }
    if(koi){
      paint('M56 60 Q66 52 86 62 Q105 71 117 64 T158 46 L124 13 L79 30Z',light,null);
      paint('M73 39 Q83 16 97 39 Q109 64 89 59 Q73 57 73 39 M118 29 C92 34 113 58 124 57 Q144 53 156 38Z',shade+'c9',null);
      stars(60,26,84,54);
    }
    if(puff || kind==='spots') {
      for(let j=0;j<22;j++) {
        const x=rng()*71+63,y=29+rng()*35,r=rng()*3+.9;
        oval(c,x,y,r,r,j%3?shade:light);
      }
      if(tier>=2)stars(74,33,62,42,11);
    }
    c.restore();
    line('M136 49 Q115 67 134 78',shade+'b0',1.9);
    line('M178 64 Q168 71 161 65',ink,1.8);
    if(!puff)line('M139 77 L134 81 M144 78 L140 83',shade+'99',1.2);
    iris(152,55,.94);
    if(kind==='wing') {
      paint('M123 61 Q95 3 33 1 Q44 22 63 31 L49 32 Q87 57 123 61Z',G(71,1,80,54,shine,light,main,shade));
      line('M46 10 Q92 23 113 53 M60 33 Q78 33 100 51',shine,1.74);
    }else{
      paint('M116 65 Q94 57 86 83 Q106 83 116 65Z',scales);
      line('M109 68 L92 78',light,1.4);
    }
    if(koi)whiskers(169,70);
    if(kind==='angel')line('M145 88 Q140 119 75 110 M131 95 Q114 114 83 109',light,1.61);
  }

  function jelly() {
    for(let i=0;i<7;i++) {
      c.save();c.translate(60+i*13,62);
      const d=i%2?7:-10;
      const path=`M0 0 Q${d*1.4} 14 ${d} 25 T${d*.42} ${37+rng()*23}`;
      line(path,main,5);
      line(path,light,2.1);c.restore();
    }
    const shell='M42 62 Q42 13 100 7 Q150 10 157 62 Q149 75 137 65 Q124 77 112 66 Q99 78 86 66 Q72 76 60 64 Q53 70 42 62Z';
    paint(shell,radial(c,110,52,62,shine,light,main,shade),light,3);
    line('M61 56 Q66 5 100 9 Q72 15 85 64 M111 65 Q124 22 102 11 Q139 21 136 58',shine+'b4',2);
    stars(65,22,67,32);
    glow(c,102,58,48,'#ff94da',.7);
  }
  function dragon() {
    paint('M24 83 Q14 85 12 44 Q26 57 39 49 T73 46 Q90 27 92 17 L107 22 L122 9 Q141 34 158 24 L154 50Z',fin);
    const d='M6 108 Q34 116 43 80 Q46 64 72 78 Q129 117 148 75 Q100 80 82 44 Q153 19 185 58 Q197 74 176 79 Q166 119 126 117 Q88 117 63 92 Q53 85 39 103 Q25 119 6 108Z';
    paint(d,bodyGlow,shade,1.7);
    paint('M23 38 Q48 23 68 39 L50 46 Q78 32 94 58 Q80 80 31 81 L45 66 L19 71 Q38 60 23 38',scales);
    line('M26 44 Q52 60 77 53 M34 76 Q50 66 66 66',light,2);
    line('M152 36 Q126 14 131 4 M158 39 Q162 16 152 7 M126 27 L113 13 M148 29 L143 22',gold,3.6);
    line('M175 69 Q168 75 156 67 M150 69 Q125 61 144 44',shade,2);
    paint('M123 63 Q102 86 78 74 Q85 56 101 56',fin);
    line('M13 108 Q42 111 45 86 T86 95 Q125 115 148 93',light,2.8);
    stars(51,37,74,20);
    stars(83,91,56,14,7);
    iris(159,52,.83);
    whiskers(161,69);
  }
  function ray() {
    line('M94 77 Q29 103 9 120',shade,5.8);
    line('M94 77 Q29 103 9 120',light,1.9);
    const wing='M130 53 Q75 14 39 10 Q37 42 78 70 Q79 105 144 121 Q125 93 150 79 Q169 74 171 49 Q168 39 157 50 Q146 26 130 53';
    paint(wing,G(39,11,117,123,light,main,shade,main,light),light);
    line('M55 23 Q62 49 85 61 M96 81 Q107 103 130 112',light,2.4);
    stars(74,43,53,30);
    iris(141,56,.73);
    line('M150 71 Q156 72 162 67',ink,1.4);
  }
  function whale() {
    tail(true);
    paint('M42 49 Q48 65 81 51 C104 39 101 25 148 29 C188 32 194 69 168 86 C113 120 60 95 42 49Z',G(120,24,137,107,light,main,shade,shade),shade,2);
    paint('M78 81 Q126 101 179 70 Q171 97 122 99 Q98 99 78 81Z',belly,light);
    for(let j=0;j<6;j++) {
      const a=110+j*10;
      curve(c,[a,89,a+4,92,a+8,97],light+'6f',1.4);
    }
    paint('M119 80 Q85 73 69 110 Q100 107 119 80Z',fin,shade,2);
    iris(153,62,1);
    line('M160 72 Q168 79 178 70',ink,1.74);
    stars(90,42,46,26);
    line('M126 28 Q114 8 104 13 M128 26 Q132 2 143 10',light,2.3);
  }
  function eel() {
    const d='M15 84 C18 27 84 39 73 75 C54 126 156 112 131 73 Q116 47 157 46';
    line(d,shade,31);line(d,main,27);line(d,light,9);
    paint('M2 83 L15 104 L29 82Z',fin);
    oval(c,156,42,33,25,bodyGlow,shade,2);
    iris(166,34,.88);
    line('M187 45 Q167 57 155 46',ink,2);
    stars(86,89,40,15,5);
  }
  const special={jelly,dragon,ray,whale,eel};
  (special[kind]||regular)();
  if(id>=12){
    c.globalCompositeOperation='source-atop';
    c.fillStyle=G(64,10,129,114,'#74ddffc4','#518bff1e','#ff84ee55');
    c.fillRect(0,0,200,132);
    c.globalCompositeOperation='source-over';
    if(tier>=1)stars(44,26,90,50,6);
  }
  return img;
}

// A smoothly sheared strip mesh keeps fine fin lines joined while the
// swimming wave travels from gills to tail, including turns in the tank.
function rippleFish(c,id,x,y,w,t,dir){
  const source=portrait(id).picture;
  const kind=species[id].kind;
  const phase=t*(kind==='whale'?2.5:4.7)+id;
  c.save();
  c.translate(x,y);c.scale(dir,1);
  c.rotate(.037*sin(phase));
  if(kind==='jelly'||kind==='puff'||p.motion){
    const size=kind==='puff'?1+.066*sin(phase*.77):1+.04*cos(phase);
    c.drawImage(source,-w*size*.5,-w*.33,w*size,w*.66/size);
  }else{
    const amplitude=kind==='eel'?.108:kind==='ray'?.073:.057;
    const bands=20;
    const h=.66*w;
    const lift=u=>(1-u)**1.52*amplitude*w*sin(phase+u*(kind==='eel'?8.47:4.83));
    let from=lift(0);
    for(let i=0;i<bands;i++){
      const u=i/bands;
      const to=lift((i+1)/bands);
      const width=w/bands;
      c.save();
      c.transform(1,(to-from)/width,0,1,w*(u-.5),from);
      c.drawImage(source,u*source.width,0,source.width/bands,source.height,0,-h*.5,width+.59,h);
      c.restore();
      from=to;
    }
  }
  c.restore();
}
const portraits=new Map();
function portrait(id) {
  if(!portraits.has(id)){
    const picture=drawSpecies(species[id]);
    const shade=surface(picture.width,picture.height);
    const ink=shade.getContext('2d');
    ink.drawImage(picture,0,0);
    ink.globalCompositeOperation='source-in';
    ink.fillStyle='#031534';ink.fillRect(0,0,shade.width,shade.height);
    portraits.set(id,{picture,shade});
  }
  return portraits.get(id);
}
function portraitURL(id) {
  const art=portrait(id);
  art.url ||= art.picture.toDataURL();
  return art.url;
}
function swim(c,id,x,y,w,clock,dir=1,silhouette=false) {
  const art=portrait(id);
  const p=silhouette?art.shade:art.picture;
  const wave=sin(clock*5.1+id);
  c.save();c.translate(x,y);c.scale(dir,1);c.rotate(wave*.068);
  c.drawImage(p,-w*.5,-w*.33,w*(1+wave*.028),w*.66);
  c.restore();
}
