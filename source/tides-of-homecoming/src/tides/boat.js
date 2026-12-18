/* Lanterns, silver fish and fireflies from Claude's night boat. Keep the
   horizon separate from the waterline at the foot of the boat. */
function drawReedCat(c,x,y,catScale,t,s) {
  const blink=clamp(abs(t%3.73-2.65)*11);
  c.save();
  c.translate(x,y);
  c.scale(catScale,catScale);
  c.rotate(sin(t*.93)*.016-s.power*.101);
  c.scale(1,1+sin(t*2.1)*.011);
  c.translate(-235,-435);
  c.drawImage(pictures.reedcat,0,0,470,480);
  for(const [x,y,r] of [[264,202,19],[350,203,13]]) {
    c.save();c.translate(x,y);
    if(blink<.22||s.stage==='win') {
      curve(c,[-r,0,0,-14,r,0],'#070d20',6);
    }else{
      c.scale(1,blink);
      oval(c,0,0,r,19,linear(c,0,-17,0,19,'#ca7028','#ffcc56','#ffe59e'),'#0d1028',4);
      oval(c,r*.235,0,r*.64,18,'#0f1429');
      oval(c,r*.37,-7,r*.235,4.43,'#fff7e0');
      oval(c,r*.05,6,r*.12,2.4,'#d1eff5');
      curve(c,[-r-3,-7,0,-21,r,-11],'#141029',5);
    }
    c.restore();
  }
  c.restore();
}

function makeNightBoat(W,H) {
  const WL=.495*H;
  const sw=min(H*.896,W*(W/H<1?.745:.493));
  const SCALE=sw/950;
  const factor=sw/1100;
  const CAT_X=W*(W/H<1?.266:.288);
  const CAT_Y=H*.734;
  const boatX=CAT_X-771*factor;
  const boatY=CAT_Y-351*factor;
  const catScale=factor*.72;
  const rodX=CAT_X+119*catScale;
  const rodY=CAT_Y-105*catScale;
  const nightLight={x:boatX+953*factor,y:boatY+140*factor};
  const reflection=surface(sw,510*factor);
  const mirror=reflection.getContext('2d');
  mirror.drawImage(pictures.sampan,0,0,reflection.width,reflection.height);
  mirror.globalCompositeOperation='destination-in';
  mirror.fillStyle=linear(mirror,0,reflection.height,0,0,'#ffffff96','#ffffff20','#ffffff00');
  mirror.fillRect(0,0,reflection.width,reflection.height);
  // 灯笼（亮/灭两版）
  const lanternLit  = surface(Math.ceil(80 * SCALE), Math.ceil(100 * SCALE));
  const lanternDim  = surface(Math.ceil(80 * SCALE), Math.ceil(100 * SCALE));
  // 萤火虫 boid 粒子
  const FIREFLY_N = 65;
  const rngFF = seedRandom(42);
  const ff = Array.from({ length: FIREFLY_N }, (_, i) => ({
    x: W * (0.05 + rngFF() * 0.93),
    y: WL + H * (.28-rngFF()*.63),
    vx: (rngFF() - 0.5) * 18,
    vy: (rngFF() - 0.5) * 10,
    phase: rngFF() * TAU,
    r: 1.2 + rngFF() * 1.8,
    hue: 80 + rngFF() * 40,
  }));

  // 雨滴
  const RAIN_N = 264;
  const rngRain = seedRandom(7);
  const rain = Array.from({ length: RAIN_N }, () => ({
    x: rngRain() * W,
    y: rngRain() * H,
    spd: 420 + rngRain() * 180,
    len: 10 + rngRain() * 14,
    alpha: 0.25 + rngRain() * 0.3,
  }));

  // 涟漪池（雨天）
  const ripples = [];
  let rippleTimer = 0;

  // 银鱼汛粒子（满月 tide）
  const FISH_N = 21;
  const rngFish = seedRandom(99);
  const silverFish = Array.from({ length: FISH_N }, () => ({
    x: W * (0.1 + rngFish() * 0.85),
    y: WL + H*(.078+rngFish()*.083),
    phase: rngFish() * TAU,
    spd: 1.4 + rngFish() * 1.2,
    amp: H * (0.06 + rngFish() * 0.07),
    size: min(W,H)*(.0036+rngFish()*.006),
  }));

  // ─── 离屏灯笼绘制 ───────────────────────────────────────────
  function renderLanterns() {
    [
      { buf: lanternLit,  lit: true  },
      { buf: lanternDim,  lit: false },
    ].forEach(({ buf, lit }) => {
      const c  = buf.getContext('2d');
      const lW = buf.width;
      const lH = buf.height;
      c.clearRect(0, 0, lW, lH);
      const cx = lW * 0.5;
      const cy = lH * 0.42;
      const rX = lW * 0.32;
      const rY = lH * 0.34;

      // 灯笼绳
      c.beginPath();
      c.moveTo(cx, 0);
      c.lineTo(cx, cy - rY * 0.9);
      c.strokeStyle = lit ? '#c8a040' : '#604820';
      c.lineWidth = 1.5;
      c.stroke();

      // 灯笼顶帽
      c.beginPath();
      c.ellipse(cx, cy - rY * 0.9, rX * 0.5, lH * 0.05, 0, 0, TAU);
      c.fillStyle = lit ? '#a06020' : '#3a2010';
      c.fill();

      // 灯笼主体渐变
      if (lit) {
        const g = c.createRadialGradient(cx, cy, rY * 0.1, cx, cy, rX * 1.2);
        g.addColorStop(0.0, 'rgba(255,255,174,1.0)');
        g.addColorStop(0.4, 'rgba(255,145,28,0.99)');
        g.addColorStop(1.0, 'rgba(238,38,12,0.96)');
        c.beginPath();
        c.ellipse(cx, cy, rX, rY, 0, 0, TAU);
        c.fillStyle = g;
        c.fill();
      } else {
        c.beginPath();
        c.ellipse(cx, cy, rX, rY, 0, 0, TAU);
        c.fillStyle = '#472939';
        c.fill();
      }

      // 灯笼竖条骨架
      c.save();
      c.beginPath();
      c.ellipse(cx, cy, rX, rY, 0, 0, TAU);
      c.clip();
      const lineCol = lit ? 'rgba(160,80,10,0.55)' : 'rgba(0,0,0,0.5)';
      c.strokeStyle = lineCol;
      c.lineWidth = 1.0;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU;
        const ex = cx + Math.cos(angle) * rX;
        c.beginPath();
        c.moveTo(cx, cy - rY);
        c.quadraticCurveTo(ex, cy, cx, cy + rY);
        c.stroke();
      }
      c.restore();

      // 灯笼底穗
      const tassleY = cy + rY * 0.9;
      c.beginPath();
      c.moveTo(cx, tassleY);
      c.lineTo(cx, tassleY + lH * 0.12);
      c.strokeStyle = lit ? 'rgba(220,100,20,0.9)' : 'rgba(80,40,10,0.6)';
      c.lineWidth = 2.0;
      c.stroke();
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(cx + i * lW * 0.04, tassleY + lH * 0.09);
        c.lineTo(cx + i * lW * 0.04, tassleY + lH * 0.19);
        c.strokeStyle = lit ? 'rgba(200,80,10,0.7)' : 'rgba(60,30,5,0.5)';
        c.lineWidth = 1.0;
        c.stroke();
      }

      // 底帽
      c.beginPath();
      c.ellipse(cx, cy + rY * 0.9, rX * 0.4, lH * 0.04, 0, 0, TAU);
      c.fillStyle = lit ? '#804010' : '#2a1408';
      c.fill();

      // 外发光（仅亮）
      if (lit) {
        const glow = c.createRadialGradient(cx, cy, rY * 0.5, cx, cy, rX * 2.2);
        glow.addColorStop(0.0, 'rgba(255,200,80,0.18)');
        glow.addColorStop(1.0, 'rgba(255,160,20,0.00)');
        c.beginPath();
        c.ellipse(cx, cy, rX * 2.2, rY * 2.0, 0, 0, TAU);
        c.fillStyle = glow;
        c.fill();
      }
    });
  }

  renderLanterns();
  function draw(c,t,s) {
    const rise=sin(t*1.45)*SCALE*6;
    const y=boatY+rise,waterline=y+494*factor;
    refract(c,reflection,boatX,round(waterline-1),sw,round(510*factor*.75),t,2.6,true,45);
    c.save();
    curve(c,[boatX+sw*.12,waterline,boatX+sw*.51,waterline+8,boatX+sw*.87,waterline],'#bffffecc',1.6);
    c.translate(0,rise);
    c.drawImage(pictures.sampan,boatX,boatY,sw,510*factor);
    drawReedCat(c,CAT_X,CAT_Y,catScale,t,s);
    const {x:lx,y:ly}=nightLight;
    curve(c,[lx+31*factor,boatY+319*factor,lx+30*factor,ly-74*factor,lx-33*factor,ly-22*factor],'#1c1232',6*factor);
    curve(c,[lx+30*factor,boatY+321*factor,lx+30*factor,ly-74*factor,lx-33*factor,ly-22*factor],'#ffb865',2.4*factor);
    const lamp=s.lit?lanternLit:lanternDim;
    c.save();c.translate(lx-26*factor,ly-25*factor);c.rotate(sin(t*1.42)*.135);
    curve(c,[0,-2,0,62*factor],'#a54528',2.5*factor);
    c.drawImage(lamp,-lamp.width*.669,43*factor,lamp.width*1.338,lamp.height*1.42);
    if(s.lit)glow(c,0,103*factor,168*factor,'#ff8c21',.67+sin(t*1.5)*.07);
    c.restore();
    if(s.lit) {
      glow(c,lx,waterline+4,214*factor,'#ff8d23',.33,.23);
      glow(c,s.fx,s.fy,115*factor,'#ffb52f',.28,.44);
    }
    const reach=min(W*.213,H*.399);
    const height=min(W*.20,H*.197)+sin(t*1.19)*4+s.lift*min(W,H)*.077;
    const tip=drawRod(c,rodX,rodY,reach,height,s.power*H*.109,SCALE,true);
    c.restore();
    return [tip[0],tip[1]+rise];
  }

  function swarm(c,t,s) {
    // ── 萤火虫群（boid 简化：趋向聚集中心，随节拍明灭） ──
    if (!s.slow) {
      const centerX = s.lit ? CAT_X+120*SCALE : W*.17;
      const centerY = s.lit ? CAT_Y-90*SCALE : WL*.86;
      ff.forEach((f,i) => {
        // 趋向
        const dx=centerX-f.x+cos(t*.51+i)*W*.22, dy=centerY-f.y+sin(t*.38+i*5)*H*.23;
        const dist = Math.sqrt(dx * dx + dy * dy) + 1;
        f.vx += dx / dist * 8 * s.dt;
        f.vy += dy / dist * 8 * s.dt;
        // 阻尼
        f.vx *= Math.exp(-.53*s.dt);
        f.vy *= Math.exp(-.53*s.dt);
        f.x += f.vx * s.dt;
        f.y += f.vy * s.dt;
        f.x+=cos(t+i)*s.dt*8;f.y+=sin(t*.8+i*.63)*s.dt*6;
        f.phase += s.dt * (1.8 + s.beat * 2.0);

        const alpha = (Math.sin(f.phase) * 0.5 + 0.5) * (s.lit ? 0.55 : 0.85);
        if (alpha < 0.05) return;
        const gr = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 3.5);
        gr.addColorStop(0.0, `hsla(${f.hue},90%,80%,${alpha})`);
        gr.addColorStop(0.5, `hsla(${f.hue},80%,60%,${alpha * 0.4})`);
        gr.addColorStop(1.0, `hsla(${f.hue},70%,50%,0)`);
        c.beginPath();
        c.arc(f.x, f.y, f.r * 3.5, 0, TAU);
        c.fillStyle = gr;
        c.fill();
        c.beginPath();
        c.arc(f.x, f.y, f.r * 0.7, 0, TAU);
        c.fillStyle = `hsla(${f.hue},100%,95%,${alpha})`;
        c.fill();
      });
    }

    // ── 雨天效果 ──
    if (s.weather === 'rain') {
      // 雨丝
      c.save();
      c.strokeStyle = 'rgba(160,200,255,0.28)';
      c.lineWidth = 0.9;
      rain.forEach(r => {
        r.y += r.spd * s.dt;
        r.x += r.spd * 0.12 * s.dt;
        if (r.y > H + 20) { r.y = -r.len; r.x = Math.random() * W; }
        c.globalAlpha = r.alpha;
        c.beginPath();
        c.moveTo(r.x, r.y);
        c.lineTo(r.x + r.len * 0.12, r.y + r.len);
        c.stroke();
      });
      c.restore();

      // 涟漪（水线附近）
      rippleTimer -= s.dt;
      if (rippleTimer < 0) {
        rippleTimer = 0.016 + Math.random() * 0.07;
        ripples.push({
          x: Math.random() * W * 0.9 + W * 0.05,
          y: WL + Math.random() * H * 0.48,
          r: 0,
          maxR: 18 + Math.random() * 22,
          alpha: 0.5,
        });
      }
      ripples.forEach((r, i) => {
        r.r += s.dt * 55;
        r.alpha -= s.dt * 1.4;
        if (r.alpha <= 0) { ripples.splice(i, 1); return; }
        c.beginPath();
        c.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, TAU);
        c.strokeStyle = `rgba(160,200,255,${r.alpha * 0.55})`;
        c.lineWidth = 0.9;
        c.stroke();
      });


      if(s.lit)glow(c,nightLight.x,nightLight.y+60*factor,160*SCALE,'#ff9830',.32);
    }
  }

  function silver(c,t,s){
    if(s.weather!=='tide'||s.slow)return;
    silverFish.forEach((f,i)=>{
      const age=mod(t*f.spd*.163+f.phase,1);
      if(age>.45)return;
      const jumpT=age/.45;
      const fy=f.y-f.amp*sin(jumpT*PI)*.76;
      const fx=f.x+(jumpT-.5)*min(W,H)*.169;
      const angle=Math.atan2(-f.amp*.76*PI*cos(jumpT*PI),min(W,H)*.169);
      c.save();c.translate(fx,fy);c.rotate(angle+PI*.5);
      c.globalAlpha=clamp(sin(PI*jumpT)*2)*.81;
        // 鱼身荧光渐变
        const fg = c.createLinearGradient(0, -f.size * 2, 0, f.size * 2);
        fg.addColorStop(0.0, 'rgba(180,255,220,0.95)');
        fg.addColorStop(0.5, 'rgba(80,220,180,0.75)');
        fg.addColorStop(1.0, 'rgba(20,120,120,0.40)');
        c.beginPath();
        c.ellipse(0, 0, f.size * 0.4, f.size * 1.8, 0, 0, TAU);
        c.fillStyle = fg;
        c.fill();

        // 尾鳍
        c.beginPath();
        c.moveTo(-f.size * 0.4, f.size * 1.6);
        c.lineTo(-f.size * 0.9, f.size * 2.5);
        c.lineTo(f.size * 0.9, f.size * 2.5);
        c.closePath();
        c.fillStyle = 'rgba(100,240,200,0.5)';
        c.fill();

        // 外发光
        const sg = c.createRadialGradient(0, 0, 0, 0, 0, f.size * 2.5);
        sg.addColorStop(0.0, 'rgba(150,255,210,0.3)');
        sg.addColorStop(1.0, 'rgba(0,0,0,0)');
        c.beginPath();
        c.arc(0, 0, f.size * 2.5, 0, TAU);
        c.fillStyle = sg;
        c.fill();

        c.restore();


      if(jumpT>.78)oval(c,fx,f.y,24*jumpT,6*jumpT,null,'#aaf8ef73',1);
    });
  }
  function front(c,t,s) {
    c.save();
    swarm(c,t,s);
    c.restore();
  }
  return {draw,front,silver};
}
