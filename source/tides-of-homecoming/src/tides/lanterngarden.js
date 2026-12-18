function lanternGarden(width,height,seed){
  const W=Math.max(2,Math.round(width)),H=Math.max(2,Math.round(height)),R=seedRandom(seed),TAU=Math.PI*2,PI=Math.PI;
  const rr=(a,b)=>a+(b-a)*R();
  const mk=(w=W,h=H)=>{const s=surface(w,h);return s.getContext?{cv:s,c:s.getContext('2d')}:{cv:s.canvas,c:s};};
  const hx=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
  const halo=(c,x,y,rx,ry,h,a)=>{c.save();c.translate(x,y);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,hx(h,a));g.addColorStop(.45,hx(h,a*.3));g.addColorStop(1,hx(h,0));c.fillStyle=g;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore();};
  const gr=Math.min(W*(W<H?.37:.3),H*.25),hz=H*.73,gcy=hz-gr*.78,cx=W/2,wallTop=gcy-gr*1.3,capH=gr*.15,sc=gr/260;

  /* ---------- drawing helpers (static only) ---------- */
  function maple(c,x,y,len,ang,d){
    const x2=x+Math.cos(ang)*len,y2=y+Math.sin(ang)*len;
    c.strokeStyle=hx('#0b2744',.9);c.lineWidth=Math.max(1,(d+.6)*len*.05);c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x2)/2+rr(-.2,.2)*len,(y+y2)/2+rr(-.2,.2)*len,x2,y2);c.stroke();
    if(d<=0){for(let i=0;i<6;i++)oval(c,x2+rr(-1,1)*len*1.6,y2+rr(-1,1)*len*1.2,rr(3,7)*sc,rr(2,5)*sc,hx(R()<.6?'#a8415f':'#d07a58',rr(.25,.5)),null,1,rr(0,3));return;}
    const n=2+(R()<.3?1:0);for(let i=0;i<n;i++)maple(c,x2,y2,len*rr(.62,.78),ang+rr(-.8,.8),d-1);
  }
  function eave(c,x,y,w,col){
    const h=w*.2;c.save();c.beginPath();c.rect(x-w,y-h*3,w*2,h*4);
    c.moveTo(x+w*.08,y-h*1.2);c.lineTo(x+w*.22,y-h*.5);c.lineTo(x+w*.12,y-h*.3);c.lineTo(x+w*.3,y+h*.1);c.lineTo(x+w*.4,y-h*1.2);c.closePath();c.clip('evenodd');
    c.fillStyle=col;c.beginPath();c.moveTo(x-w*.62,y-h*.5);c.quadraticCurveTo(x-w*.42,y+h*.2,x-w*.3,y+h*.1);c.lineTo(x+w*.3,y+h*.1);
    c.quadraticCurveTo(x+w*.42,y+h*.2,x+w*.62,y-h*.5);c.quadraticCurveTo(x+w*.32,y-h*.15,x+w*.14,y-h);c.lineTo(x-w*.14,y-h);
    c.quadraticCurveTo(x-w*.32,y-h*.15,x-w*.62,y-h*.5);c.fill();c.fillRect(x-w*.04,y-h*1.15,w*.08,h*.2);c.restore();
    c.fillStyle=col;for(let i=-2;i<=2;i++)c.fillRect(x+i*w*.2-w*.02,y+h*.1,w*.04,i===1?h*.9:h*3.5);
  }
  function lantern(c,x,y,s){
    const st=(x0,x1)=>linear(c,x0,0,x1,0,'#1a3a54','#6f9db0','#264c66','#102a40');
    halo(c,x,y,s*1.5,s*.35,'#000814',.6);
    c.fillStyle=st(x-.75*s,x+.75*s);c.beginPath();c.moveTo(x-.75*s,y);c.lineTo(x+.75*s,y);c.lineTo(x+.58*s,y-.2*s);c.lineTo(x-.58*s,y-.2*s);c.fill();
    const y1=y-.2*s,y2=y1-1.1*s;c.fillStyle=st(x-.2*s,x+.2*s);c.fillRect(x-.2*s,y2,.4*s,1.1*s);
    oval(c,x,y1,.42*s,.08*s,'#4d7d93');oval(c,x,y2,.42*s,.08*s,'#7fb0c2');
    const yb=y2-.04*s;c.fillStyle=st(x-.5*s,x+.5*s);c.fillRect(x-.5*s,yb-.8*s,s,.8*s);
    c.fillStyle=linear(c,0,yb-.7*s,0,yb-.1*s,'#fff2c2','#ffbb55','#e8782e');c.fillRect(x-.36*s,yb-.7*s,.72*s,.6*s);
    c.fillStyle='#10263a';c.fillRect(x-.025*s,yb-.7*s,.05*s,.6*s);c.fillRect(x-.36*s,yb-.42*s,.72*s,.05*s);
    const yr=yb-.8*s;c.fillStyle=linear(c,0,yr-.5*s,0,yr+.1*s,'#7fb2c6','#2a5670','#0c2236');
    c.beginPath();c.moveTo(x-1.08*s,yr+.06*s);c.quadraticCurveTo(x-.5*s,yr,x-.26*s,yr-.5*s);c.lineTo(x+.26*s,yr-.5*s);c.quadraticCurveTo(x+.5*s,yr,x+1.08*s,yr+.06*s);c.quadraticCurveTo(x,yr+.16*s,x-1.08*s,yr+.06*s);c.fill();
    c.strokeStyle=hx('#d6f6ff',.5);c.lineWidth=1.2;c.beginPath();c.moveTo(x-.26*s,yr-.5*s);c.quadraticCurveTo(x-.5*s,yr,x-1.08*s,yr+.06*s);c.moveTo(x+.26*s,yr-.5*s);c.quadraticCurveTo(x+.5*s,yr,x+1.08*s,yr+.06*s);c.stroke();
    oval(c,x,yr-.6*s,.1*s,.14*s,'#a9d6e2');return yb-.4*s;
  }

  /* ---------- static layer A: the whole sunken garden ---------- */
  const A=mk(),a=A.c;
  a.fillStyle=linear(a,0,0,0,H,'#1a5a86','#0b2c52','#071a36','#040c1c');a.fillRect(0,0,W,H);
  halo(a,cx,gcy,gr*3,gr*2.2,'#5fb4dc',.42);halo(a,cx,H*.02,W*.55,H*.22,'#9fd0f0',.38);
  // distant ruined eaves + maple silhouettes
  eave(a,W*.2,wallTop-gr*.02,gr*1.25,hx('#0d2d4a',.85));eave(a,W*.82,wallTop-gr*.02,gr*1.05,hx('#0d2d4a',.8));
  eave(a,cx,gcy-gr*.12,gr*1.45,hx('#0e3050',.9));
  maple(a,-W*.02,wallTop+gr*.1,gr*.85,-.55,5);maple(a,W*1.02,wallTop*.9,gr*.8,PI+.5,5);
  a.fillStyle=linear(a,0,wallTop-gr*.9,0,hz,hx('#2a6c9a',0),hx('#2a6c9a',.3));a.fillRect(0,wallTop-gr*.9,W,hz-wallTop+gr*.9);
  // inner garden seen through the moon gate: array of stone steps, far lanterns
  a.save();a.beginPath();a.arc(cx,gcy,gr,0,TAU);a.clip();
  const gy=gcy+gr*.12;a.fillStyle=linear(a,0,gy,0,hz+gr,'#3d7da0','#16405e','#081d33');a.fillRect(cx-gr,gy,gr*2,hz-gy+gr);
  for(let k=5;k>=0;k--){const y=hz-gr*(.02+.085*k),h=gr*.085;a.fillStyle=hx('#071c32',.5);a.fillRect(cx-gr,y,gr*2,h);a.fillStyle=hx('#b4e4f4',.26-k*.03);a.fillRect(cx-gr,y,gr*2,2);
    for(let x=cx-gr+rr(0,gr*.3);x<cx+gr;x+=gr*rr(.3,.5)){a.fillStyle=hx('#03121f',.3);a.fillRect(x,y+2,1.5,h-2);}}
  [-.55,.55].forEach(s=>{halo(a,cx+s*gr,gy+gr*.02,gr*.5,gr*.5,'#ffa850',.5);oval(a,cx+s*gr,gy+gr*.04,gr*.035,gr*.05,'#ffe2a0');});
  halo(a,cx,gy,gr*1.1,gr*.35,'#9fe0f4',.35);a.restore();
  // white-jade wall with circular window
  a.save();a.beginPath();a.rect(0,wallTop,W,hz-wallTop+gr*.3);a.moveTo(cx+gr,gcy);a.arc(cx,gcy,gr,0,TAU);
  a.fillStyle=linear(a,0,wallTop,0,hz,'#9fc7d2','#6c98ac','#2b536d','#17384f');a.fill('evenodd');a.clip('evenodd');
  const rh=gr*.21;let row=0;a.beginPath();
  for(let y=wallTop+capH*.2;y<hz+gr*.3;y+=rh,row++){a.moveTo(0,y);a.lineTo(W,y);for(let x=(row%2)*rh*1.1;x<W;x+=rh*2.2){a.moveTo(x,y);a.lineTo(x,y+rh);}}
  a.strokeStyle=hx('#04152a',.28);a.lineWidth=1.2;a.stroke();a.save();a.translate(0,1.3);a.strokeStyle=hx('#e0f8ff',.09);a.stroke();a.restore();
  for(let i=0,n=Math.min(800,W*H/2500|0);i<n;i++)oval(a,rr(0,W),rr(wallTop,hz),rr(.6,2.2),rr(.5,1.4),R()<.5?hx('#ffffff',rr(.02,.07)):hx('#03101e',rr(.04,.12)));
  const u=gr*.34,by=wallTop+capH+gr*.2;
  a.fillStyle=hx('#04152a',.3);a.fillRect(0,by-.3*u,W,2);a.fillStyle=hx('#e0f8ff',.12);a.fillRect(0,by+.3*u,W,2);
  for(let x=-u;x<W+u;x+=u){const P=dy=>{a.beginPath();[[-.15,.03,.1],[.15,.03,.1],[0,-.03,.14]].forEach(([dx,ey,r])=>{a.moveTo(x+dx*u+r*u,by+ey*u+dy);a.arc(x+dx*u,by+ey*u+dy,r*u,0,TAU);});};
    P(1.6);a.strokeStyle=hx('#dff8ff',.3);a.lineWidth=1.3;a.stroke();P(0);a.fillStyle=hx('#051a30',.82);a.fill();}
  a.globalCompositeOperation='lighter';halo(a,cx,gcy,gr*1.9,gr*1.7,'#78c8e6',.22);a.restore();
  a.fillStyle=linear(a,0,wallTop-capH,0,wallTop,'#35637c','#0e2b42');a.fillRect(0,wallTop-capH,W,capH);a.fillStyle=hx('#cfeff5',.45);a.fillRect(0,wallTop-capH,W,2);
  for(let x=0;x<W+capH;x+=capH*.8){a.fillStyle=hx('#03101e',.4);a.fillRect(x,wallTop-capH,1.5,capH);oval(a,x+capH*.4,wallTop-1,capH*.4,capH*.26,'#12344c',hx('#9fdcec',.35),1);}
  // jade ring
  const rw=gr*.13;a.lineWidth=rw;a.strokeStyle=linear(a,cx-gr,gcy-gr,cx+gr,gcy+gr,'#f4fffb','#a7d3d6','#4f7f95','#24465e');a.beginPath();a.arc(cx,gcy,gr+rw/2,0,TAU);a.stroke();
  a.lineWidth=gr*.05;a.strokeStyle=hx('#03101f',.55);a.beginPath();a.arc(cx,gcy,gr-gr*.01,PI*.95,PI*2.05);a.stroke();
  a.lineWidth=1.5;a.strokeStyle=hx('#021019',.6);a.beginPath();a.arc(cx,gcy,gr+rw,0,TAU);a.stroke();a.beginPath();a.arc(cx,gcy,gr,0,TAU);a.stroke();
  a.strokeStyle=hx('#ffffff',.5);a.beginPath();a.arc(cx,gcy,gr+rw*.7,PI*1.1,PI*1.75);a.stroke();
  for(let i=0;i<36;i++){const g=i/36*TAU;oval(a,cx+Math.cos(g)*(gr+rw/2),gcy+Math.sin(g)*(gr+rw/2),rw*.13,rw*.13,hx('#e9fffb',.4));}
  // floor, gravel, mist
  a.fillStyle=linear(a,0,hz,0,H,'#2a5a76','#143a52','#0a2034','#040d18');a.fillRect(0,hz,W,H-hz);
  a.fillStyle=linear(a,0,hz-gr*.1,0,hz,hx('#021018',0),hx('#021018',.55));a.fillRect(0,hz-gr*.1,W,gr*.1);
  const pc=['#5d8aa0','#3e6a85','#8fb4bf','#2a4d66','#6f8fa0'];
  for(let i=0,n=Math.min(1600,W*H/1200|0);i<n;i++){const d=Math.pow(R(),1.5),y=hz+gr*.04+d*(H-hz-gr*.04),s=1.2+d*gr*.05;
    oval(a,rr(0,W),y,s*rr(1,1.7),s*.6,hx(pc[i%5],.35+.5*d),hx('#cdeaf0',.04+.12*d),1,rr(-.3,.3));}
  let yT=hz-gr*.02;
  for(let k=0;k<4;k++){const hw=gr*(.95+.22*k),h=gr*(.085+.03*k),tf=h*.5;
    a.fillStyle=linear(a,0,yT,0,yT+h,'#3e7490','#0e2a40');a.fillRect(cx-hw,yT,hw*2,h);a.fillStyle=hx('#e6fbff',.5);a.fillRect(cx-hw,yT,hw*2,2);
    a.fillStyle=linear(a,0,yT+h,0,yT+h+tf,'#8cc3d2','#4d7f95');a.fillRect(cx-hw,yT+h,hw*2,tf);
    a.strokeStyle=hx('#04152a',.35);a.lineWidth=1.2;a.beginPath();for(let i=0;i<5;i++){const x=cx-hw+rr(.05,.95)*hw*2;a.moveTo(x,yT+h);a.lineTo(x+rr(-6,6)*sc*2,yT+h+tf);}a.stroke();
    yT+=h+tf;}
  halo(a,cx,hz,W*.7,gr*.28,'#8fd2ea',.22);
  const lx=Math.min(gr*1.62,W*.4),ly=hz+gr*.66,ls=gr*.34,lants=[];
  [-1,1].forEach(s=>{const yc=lantern(a,cx+s*lx,ly,ls);lants.push({x:cx+s*lx,y:yc,s:ls,fy:ly,ph:rr(0,TAU)});});
  a.globalCompositeOperation='lighter';
  lants.forEach(L=>{halo(a,L.x,L.y,ls*3.4,ls*3.4,'#ff9a45',.26);halo(a,L.x,L.fy,ls*3.2,ls*.7,'#ff9038',.2);halo(a,L.x,L.y,ls*1,ls*1,'#ffe0a0',.35);});
  a.globalCompositeOperation='source-over';
  for(let i=0;i<40;i++)oval(a,rr(0,W),hz+Math.pow(R(),1.4)*(H-hz),rr(2,4.5)*Math.max(.7,sc*1.4),rr(1,2)*Math.max(.7,sc*1.4),hx('#f2c4cc',rr(.25,.55)),null,1,rr(0,3));

  /* ---------- static layer B: vignette (dark edges, bright centre) ---------- */
  const B=mk(),b=B.c;b.save();b.translate(cx,H*.5);b.scale(1,H/W);
  const vg=b.createRadialGradient(0,0,0,0,0,W*.62);vg.addColorStop(0,hx('#020812',0));vg.addColorStop(.45,hx('#020812',.04));vg.addColorStop(.8,hx('#020812',.6));vg.addColorStop(1,hx('#010510',.92));
  b.fillStyle=vg;b.fillRect(-W,-W*.8,W*2,W*1.6);b.restore();
  b.fillStyle=linear(b,0,0,0,H*.14,hx('#010510',.55),hx('#010510',0));b.fillRect(0,0,W,H*.14);
  b.fillStyle=linear(b,0,H*.82,0,H,hx('#010510',0),hx('#010510',.7));b.fillRect(0,H*.82,W,H*.18);

  /* ---------- sprites and dynamic actor data ---------- */
  const ffS=mk(64,64);halo(ffS.c,32,32,30,30,'#a8ffc0',1);halo(ffS.c,32,32,9,9,'#f0fff0',1);
  const mistS=mk(512,160);halo(mistS.c,256,80,250,76,'#a6d8ee',.5);
  const S=192,cs=mk(S,S);{const c=cs.c;c.lineWidth=1.4;for(let i=0;i<26;i++){const x=rr(0,S),y=rr(0,S),r=rr(12,38),q=rr(.6,1),ro=rr(0,3);c.strokeStyle=hx('#d0f0ff',rr(.15,.6));
    for(const dx of[-S,0,S])for(const dy of[-S,0,S]){c.beginPath();c.ellipse(x+dx,y+dy,r,r*q,ro,0,TAU);c.stroke();}}}
  let pat=null;
  const weeds=[],nW=Math.min(120,Math.round(W/11));
  for(let i=0;i<nW;i++){const side=R()<.5?-1:1,near=R()<.25,dp=Math.pow(R(),1.2),pal=R()<.5?['#0b3f48','#2fbf93']:['#0d3a40','#6fe3a0'];
    weeds.push({x:near?cx+side*gr*rr(.2,1.1):cx+side*rr(.35,1)*W*.5,y:hz+gr*.12+dp*(H-hz-gr*.12)*.92,h:gr*rr(.35,.95)*(.5+dp*.9),w:gr*rr(.012,.03)*(.6+dp),ph:rr(0,TAU),a:hx(pal[0],.95),b:hx(pal[1],.9),tip:R()<.3,tx:0,ty:0});}
  weeds.sort((p,q)=>p.y-q.y);
  const beams=[];for(let i=0;i<6;i++)beams.push({x:W*(.08+.84*i/5)+rr(-.04,.04)*W,w:W*rr(.018,.045),sl:W*rr(.05,.14),ph:rr(0,TAU)});
  const flies=[],nF=Math.max(18,Math.min(70,W*H/22000|0));
  for(let i=0;i<nF;i++)flies.push({bx:cx+rr(-1,1)*W*.5,by:H*(.3+.65*Math.pow(R(),.7)),ax:rr(10,60)*Math.max(.7,sc*1.6),ay:rr(8,40)*Math.max(.7,sc*1.6),fx:rr(.15,.5),fy:rr(.12,.4),ph:rr(0,TAU),sz:rr(10,22)*Math.max(.8,sc*1.8),bf:rr(.6,1.6)});
  const petals=[],nP=Math.max(12,Math.min(30,W*H/60000|0)+10);
  for(let i=0;i<nP;i++)petals.push({x:rr(0,W),y:rr(0,H),v:rr(8,22)*Math.max(.7,sc*1.5),am:rr(10,40),ph:rr(0,TAU),sz:rr(2,4.5)*Math.max(.8,sc*1.5),rt:rr(.3,1.2),al:rr(.3,.65)});
  const puffs=[];for(let i=0;i<8;i++){const sw=gr*rr(2.5,4.5);puffs.push({x:rr(0,W),y:hz+gr*rr(-.05,.9),sp:rr(4,14)*Math.max(.7,sc*1.4)*(i%2?1:-1),sw,sh:sw*.3,a:rr(.18,.34)});}
  const strips=14;
  function caust(ctx,k,tx,ty,al){
    ctx.save();ctx.translate(tx,ty);ctx.scale(k,k);ctx.fillStyle=pat;
    for(let i=0;i<strips;i++){const y0=Math.round(H*i/strips),y1=Math.round(H*(i+1)/strips),yc=(y0+y1)/2;
      const f=Math.pow(Math.max(0,1-yc/(H*.45)),1.6)+Math.max(0,Math.min(1,(yc-hz)/(gr*.3)))*Math.max(0,1-(yc-hz)/(H-hz))*.8;
      if(al*f<.008)continue;ctx.globalAlpha=al*f;ctx.fillRect(-tx/k,(y0-ty)/k,W/k,(y1-y0)/k);}
    ctx.restore();
  }

  /* ---------- per-frame painter: only light, motion and sway ---------- */
  return function paint(ctx,t){
    t=+t||0;ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(A.cv,0,0);
    if(!pat)pat=ctx.createPattern(cs.cv,'repeat');
    ctx.globalCompositeOperation='lighter';
    caust(ctx,1.7,t*9,t*3,.16);caust(ctx,1,-t*6,t*4+30,.12);
    ctx.lineWidth=1.5;
    for(let j=0;j<5;j++){ctx.strokeStyle=hx('#d8f0ff',.11-j*.018);ctx.beginPath();const y0=H*(.012+.014*j),st=Math.max(8,W/80);
      for(let x=0;x<=W+st;x+=st){const y=y0+Math.sin(x*.01*(1+j*.3)+t*(.8+j*.2)+j)*H*.004;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
    const yb=hz*1.05;
    for(const bm of beams){const sx=bm.x+Math.sin(t*.13+bm.ph)*W*.02,ex=sx+bm.sl,pu=.7+.3*Math.sin(t*.35+bm.ph*2);
      for(let p=0;p<2;p++){const w0=bm.w*(p?.45:1.1),a0=p?.2:.1;ctx.fillStyle=linear(ctx,sx,0,ex,yb,hx('#bfe2ff',a0*pu),hx('#7fb8ea',a0*.4*pu),hx('#5a9ad0',0));
        ctx.beginPath();ctx.moveTo(sx-w0,-5);ctx.lineTo(sx+w0,-5);ctx.lineTo(ex+w0*2.6,yb);ctx.lineTo(ex-w0*2.6,yb);ctx.closePath();ctx.fill();}}
    ctx.globalCompositeOperation='source-over';
    for(const w of weeds){const s1=Math.sin(t*.7+w.ph)*w.h*.1,s2=Math.sin(t*.7+w.ph+.9)*w.h*.22;w.tx=w.x+s2;w.ty=w.y-w.h;
      const g=ctx.createLinearGradient(0,w.y,0,w.ty);g.addColorStop(0,w.a);g.addColorStop(1,w.b);ctx.fillStyle=g;
      ctx.beginPath();ctx.moveTo(w.x-w.w,w.y);ctx.quadraticCurveTo(w.x+s1-w.w*.7,w.y-w.h*.55,w.tx,w.ty);ctx.quadraticCurveTo(w.x+s1+w.w*.9,w.y-w.h*.5,w.x+w.w,w.y);ctx.fill();}
    ctx.globalCompositeOperation='lighter';
    for(const m of puffs){const span=W+m.sw*2,x=(((m.x+t*m.sp)%span)+span)%span-m.sw;ctx.globalAlpha=m.a*(.85+.15*Math.sin(t*.3+m.y));ctx.drawImage(mistS.cv,x-m.sw/2,m.y-m.sh/2,m.sw,m.sh);}
    ctx.globalAlpha=1;
    for(const L of lants){const fl=.85+.15*Math.sin(t*7+L.ph)*Math.sin(t*3.1+L.ph*2)+.05*Math.sin(t*13+L.ph);
      glow(ctx,L.x,L.y,L.s*2.4,'#ffb45e',.2*fl);glow(ctx,L.x,L.y,L.s*.9,'#ffe3a0',.3*fl);halo(ctx,L.x,L.fy,L.s*2.6,L.s*.6,'#ff9a40',.14*fl);}
    for(const w of weeds)if(w.tip){const s=w.w*7;ctx.globalAlpha=.45+.35*Math.sin(t*1.3+w.ph);ctx.drawImage(ffS.cv,w.tx-s/2,w.ty-s/2,s,s);}
    for(const f of flies){const x=f.bx+Math.sin(t*f.fx+f.ph)*f.ax+Math.sin(t*f.fx*.37+f.ph*2)*f.ax*.6,y=f.by+Math.cos(t*f.fy+f.ph)*f.ay-Math.sin(t*.05+f.ph)*f.ay;
      const bl=Math.max(0,Math.sin(t*f.bf+f.ph));ctx.globalAlpha=.25+.75*bl*bl;ctx.drawImage(ffS.cv,x-f.sz/2,y-f.sz/2,f.sz,f.sz);}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    for(const p of petals){const y=((p.y+t*p.v)%(H*1.1))-H*.05,x=p.x+Math.sin(t*.5+p.ph)*p.am;oval(ctx,x,y,p.sz,p.sz*.55,hx('#f6d2d6',p.al),null,1,t*p.rt+p.ph);}
    ctx.drawImage(B.cv,0,0);ctx.restore();
  };
}
