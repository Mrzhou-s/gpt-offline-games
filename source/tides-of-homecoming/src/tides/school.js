// 归潮航记 · 水族馆活体渲染与 Steering：群聚三律 + 抢食 + 滑行 + 脊柱行波 + C 弯 + 水母弹簧触手
function reefSchool(residents, fishSize, seed) {
  const TAU = Math.PI * 2, rng = seedRandom(seed), fs = residents, n = fs.length;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const damp = (k, dt) => 1 - Math.exp(-k * dt); // 与帧长无关的指数平滑
  const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
  const slow = () => typeof p !== 'undefined' && !!p && !!p.motion;
  // 体型方案: n 关节数, f 摆频Hz, a 摆幅(体宽), wl 波长(体长), pw/e 幅度包络(幂/头部下限), t 转向rad/s, s 速度倍率, b 爆发/滑行锐度, c C弯深度
  const K = {
    fish:   { n: 9,  f: 1.6, a: .075, wl: 1.1, pw: 1.6, e: .06, t: 2.1, s: 1,   b: 1,   c: .10 },
    eel:    { n: 10, f: 1.1, a: .085, wl: .8,  pw: 1,   e: .25, t: 1.5, s: .9,  b: .5,  c: .16 },
    ray:    { n: 9,  f: .65, a: .10,  wl: 1.7, pw: 1.2, e: .12, t: 1.3, s: .8,  b: .6,  c: .08 },
    whale:  { n: 9,  f: .32, a: .05,  wl: 2,   pw: 1.5, e: .05, t: .6,  s: .6,  b: .4,  c: .07 },
    dragon: { n: 10, f: .95, a: .10,  wl: .85, pw: 1.2, e: .18, t: 1.2, s: .85, b: .6,  c: .15 },
    puff:   { n: 8,  f: 2.3, a: .035, wl: 1.3, pw: 1.4, e: .10, t: 1.7, s: .55, b: 2.2, c: .08 },
    jelly:  { n: 8,  f: .7,  a: 0,    wl: 1,   pw: 1,   e: 0,   t: .9,  s: .35, b: 1,   c: 0 }
  };
  // Catmull-Rom 采样: a 为等距节点, t∈[0,1]，用于脊柱与触手的平滑曲线
  function cr(a, t) {
    const m = a.length - 1, x = clamp(t, 0, 1) * m, i = Math.min(m - 1, x | 0), g = x - i;
    const q0 = a[Math.max(i - 1, 0)], q1 = a[i], q2 = a[i + 1], q3 = a[Math.min(i + 2, m)];
    return .5 * (2 * q1 + (q2 - q0) * g + (2 * q0 - 5 * q1 + 4 * q2 - q3) * g * g + (3 * q1 - q0 - 3 * q2 + q3) * g * g * g);
  }
  // 每条鱼的私有状态都放在 f.z，每条个体的节律参数各不相同
  for (const f of fs) {
    const sp = species[f.id], k = K[sp.kind] || K.fish, d = f.dir > 0 ? 1 : -1;
    f.z = {
      k, jel: sp.kind === 'jelly', kind: sp.kind, light: sp.light, pic: null,
      ang: (d > 0 ? 0 : Math.PI) + (rng() - .5) * .4, sp: f.v, w: 0, dir: d, face: d, fv: 0, pt: 0,
      ph: f.phase, am: k.a, th: rng(), gulp: 0, fx: 0, pl: 0, tilt: 0, lvx: 0,
      fr: .85 + rng() * .35, gf: .5 + rng() * .9, ap: .4 + rng() * .6, soc: .5 + rng() * .8,
      wd: [rng() * TAU, rng() * TAU], wf: [.5 + rng() * .7, .4 + rng() * .6],
      s: new Array(k.n).fill(0), bw: new Array(k.n).fill(0), tn: new Array(8).fill(0), tv: new Array(8).fill(0)
    };
  }
  const px = new Float32Array(n), py = new Float32Array(n);
  let T = 0;

  function step(dt, flakes, subject) {
    dt = clamp(+dt || 0, 0, .1);
    if (dt < 1e-4) return;
    flakes = flakes || [];
    T += dt;
    // 全部在“短边单位”空间里推演，画布缩放时速度/转弯半径自然保持比例
    const S = Math.max(1, Math.min(W, H)), AX = W / S, AY = H / S, rm = slow() ? .5 : 1;
    const X = [], Y = [], R = [];
    for (let i = 0; i < n; i++) { X[i] = fs[i].x * AX; Y[i] = fs[i].y * AY; R[i] = fishSize(fs[i]) / S; px[i] = py[i] = 0; }

    for (let i = 0; i < n; i++) {
      const f = fs[i], z = f.z, k = z.k, r = R[i], sub = f === subject, jel = z.jel;
      const hx = Math.cos(z.ang), hy = Math.sin(z.ang);
      let dx = hx * .9, dy = hy * .9; // 惯性：保持当前航向

      // 游荡：两个不同频率的缓慢正弦，让航线蜿蜒而不重复
      const wv = Math.sin(T * z.wf[0] + z.wd[0]) + .6 * Math.sin(T * z.wf[1] * 2.3 + z.wd[1]);
      dx -= hy * wv * .25; dy += hx * wv * .25;
      // 回到自己的水层 + 边界柔性转向（越近墙越强，边距随体型）
      if (!sub) dy += clamp(f.home * AY + .05 * Math.sin(T * .13 + z.wd[0]) - Y[i], -.4, .4) * (jel ? 1.4 : 1);
      if (jel) dy += .38 * Math.sin(z.ph*.59) - .45;
      const mx = Math.min(.4*AX, r * .72 + .13), my = Math.min(.4*AY, r * .42 + .15*AY);
      dx += (clamp((mx - X[i]) / mx, 0, 1) - clamp((X[i] - (AX - mx)) / mx, 0, 1)) * 3.1;
      dy += (clamp((my - Y[i]) / my, 0, 1) - clamp((Y[i] - (AY - my)) / my, 0, 1)) * 3.1;

      // 分离 / 对齐 / 聚集（同层全权，邻层只分离 .35，远层无视）
      let ax = 0, ay = 0, cx = 0, cy = 0, cn = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const g = fs[j], dl = Math.abs(f.layer - g.layer);
        if (dl > 1) continue;
        const rx = X[j] - X[i], ry = Y[j] - Y[i], d = Math.hypot(rx, ry * 1.7) + 1e-4, dr = Math.hypot(rx, ry) + 1e-4;
        const sr = (r + R[j]) * .45, lw = dl ? .35 : 1;
        if (d < sr * 1.7) {
          const s = 1 - d / (sr * 1.7), q = s * s * 3.5 * lw;
          dx -= rx / dr * q; dy -= ry / dr * q;
          if (d < sr * .9) { const m = (sr * .9 - d) * .5 * lw; px[i] -= rx / dr * m; py[i] -= ry / dr * m; } // 轻推防重叠
        }
        if (!dl && !sub && !jel && (g.z.kind === z.kind || g.id%4===f.id%4 || d<.42 && !g.z.jel) && d < .55) { ax += Math.cos(g.z.ang); ay += Math.sin(g.z.ang); cx += rx; cy += ry; cn++; }
      }
      if (cn) { dx += (ax * .55 + cx * .9) / cn * z.soc; dy += (ay * .55 + cy * .54) / cn * z.soc; }

      // 摄影对象：无视食物，在画面中央椭圆内悠游，出界才被温柔拉回
      if (sub) {
        const vx = AX * .5 - X[i], vy = AY * .5 - Y[i], e = Math.hypot(vx / (AX * .2), vy / (AY * .16));
        if (e > .8) { const s = Math.min(2.8, (e - .8) * 3), dd = Math.hypot(vx, vy) + 1e-4; dx += vx / dd * s; dy += vy / dd * s; }
      }
      if (!jel) dy *= .75; // 侧视鱼少做陡峭俯冲

      // 抢食：用嘴部位置找最近颗粒，触碰即吞
      let fh = 0;
      if (!sub && !jel) {
        const mxp = X[i] + hx * r * .42, myp = Y[i] + hy * r * .42;
        let b = null, bd = .52 + .72 * z.ap;
        for (const q of flakes) {
          if (q.eaten) continue;
          const d = Math.hypot(q.x * AX - mxp, q.y * AY - myp);
          if (d < bd) { bd = d; b = q; }
        }
        if (b) {
          const d = bd + 1e-4;
          dx += (b.x * AX - mxp) / d * 3; dy += (b.y * AY - myp) / d * 3; fh = 1;
          if (d < r * .14 + .012) { b.eaten = true; z.gulp = 1; }
        }
      }
      z.fx += (fh - z.fx) * damp(4, dt);
      z.gulp = Math.max(0, z.gulp - dt * 3);

      // 朝期望方向转向，受最大角速度与角惯性约束（大体型转弯半径更大）
      const err = wrap(Math.atan2(dy, dx) - z.ang);
      const wmax = k.t * (.9 - 1.6 * clamp(r - .14, 0, .2)) * (sub ? 1.3 : 1) * (.6 + .4 * rm) * (1 + .5 * z.fx);
      z.w += (clamp(err * 4, -wmax, wmax) - z.w) * damp(7, dt);
      z.ang = wrap(z.ang + z.w * dt);
      const nh = Math.cos(z.ang), nv = Math.sin(z.ang);

      // 速度：爆发-滑行节律(每鱼不同) × 抢食加速 × 急转减速；加速快、减速慢 = 滑行
      const th0 = Math.pow(.5 + .5 * Math.sin(T * z.gf + f.phase), k.b);
      z.th += (th0 - z.th) * damp(3, dt);
      const tg = f.v * k.s * (.55 + .75 * z.th) * (1 + 2.35 * z.fx) * (1 - .5 * Math.min(1, Math.abs(err) / 1.6)) * (sub ? 1.44 : 1) * rm;
      z.sp += (tg - z.sp) * damp(tg > z.sp ? 2.4 + 2 * z.fx : .9, dt);
      const rel = clamp(z.sp / (f.v * k.s * rm + 1e-4), 0, 3);
      z.ph += dt * TAU * k.f * z.fr * (.5 + .55 * rel + .4 * z.fx) * rm; // 相位连续累加，变速不跳变
      const ox = X[i];
      let ve = z.sp * (1 + .16 * Math.cos(2 * z.ph)), sink = 0; // 每次摆尾推进一次脉冲
      if (jel) { const sn = Math.sin(z.ph); z.pl = sn > 0 ? sn : sn * .4; ve = z.sp * (.15 + 1.7 * Math.max(0, sn)); sink = .012 * rm; }
      X[i] += nh * ve * dt; Y[i] += (nv * ve + sink) * dt;

      // 朝向：水平分量过阈值才换向(迟滞)，换向由弹簧缓动 face:1→0→-1 完成横向压缩，绝不瞬间镜像
      if (nh * z.dir < 0 && Math.abs(nh) > .22) z.dir = nh > 0 ? 1 : -1;
      f.dir = z.dir;
      if (!jel) for (let s = 0; s < 3; s++) {
        z.fv += ((z.dir - z.face) * 55 - z.fv * 10.5) * dt / 3;
        z.face = clamp(z.face + z.fv * dt / 3, -1, 1);
      }
      z.pt += (clamp(Math.atan2(nv, Math.abs(nh)), -1, 1) - z.pt) * damp(6, dt); // 俯仰 = atan2(竖直, |水平|)

      if (!jel) {
        // 脊柱：头稳尾动。行波相位沿体长滞后，转弯角速度逐节一阶延迟传到尾部 => C 弯
        const aT = k.a * (.35 + .65 * z.th) * (.6 + .4 * Math.min(rel, 1.5)) * (1 + .5 * Math.abs(z.w) / wmax) * (.6 + .4 * rm);
        z.am += (aT - z.am) * damp(3, dt);
        const N = z.s.length;
        z.bw[0] = z.w;
        for (let m = 0; m < N; m++) {
          const u = m / (N - 1);
          if (m) z.bw[m] += (z.bw[m - 1] - z.bw[m]) * damp(14, dt);
          z.s[m] = z.am * (k.e + (1 - k.e) * Math.pow(u, k.pw)) * Math.sin(z.ph - TAU * u / k.wl)
                 + z.bw[m] / wmax * k.c * Math.pow(u, 1.5) * z.face;
        }
      } else {
        // 水母：朝向微倾；触手 = 一串弹簧(相邻拉力+阻尼+伞盖加速度惯性力+水阻)，子步长保证稳定
        z.tilt += (clamp(nh * .35, -.35, .35) - z.tilt) * damp(2, dt);
        const vxA = (X[i] - ox) / dt, ac = clamp((vxA - z.lvx) / dt, -2.5, 2.5), ns = Math.ceil(dt / .01), h2 = dt / ns;
        z.lvx = vxA;
        for (let s = 0; s < ns; s++) for (let m = 0; m < 8; m++) {
          const l = m ? z.tn[m - 1] : 0, rr = m < 7 ? z.tn[m + 1] : z.tn[m];
          const a = 45 * (l - z.tn[m]) + 45 * (rr - z.tn[m]) - 3.2 * z.tv[m] - 25 * ac - 18 * vxA
                  + 1.6 * Math.sin(T * 1.3 + m * .6 + z.wd[0]);
          z.tv[m] += a * h2;
          const maxBend = r * (.046 + .006*m), free=z.tn[m]+z.tv[m]*h2;
          z.tn[m]=clamp(free,l-maxBend,l+maxBend);
          if(z.tn[m]!==free)z.tv[m]*=.53;
        }
      }
    }

    // 应用防重叠位移、软限位并写回归一化坐标
    const kk = damp(6, dt);
    for (let i = 0; i < n; i++) {
      const r = R[i];
      X[i] = clamp(X[i] + px[i] * kk, r * .455, AX - r * .455);
      Y[i] = clamp(Y[i] + py[i] * kk, r * .32 + .08*AY, AY*.93 - r * .32);
      fs[i].x = X[i] / AX; fs[i].y = Y[i] / AY;
    }
  }

  function draw(c, f) {
    const z = f.z, pic = z.pic || (z.pic = portrait(f.id).picture), PW = pic.width, PH = pic.height;
    const w = fishSize(f), h = w * PH / PW, S = Math.max(1, Math.min(W, H));
    c.save();
    c.translate(f.x * W, f.y * H);
    if (z.jel) {
      // 伞盖(上半)随脉冲收缩/舒张；须(下半)按行切片，沿弹簧链做连续剪切位移
      const P = z.pl, sp = PH * .5, nodes = [0].concat(z.tn), RW = 14, bh = h / 2 / RW, ty = 1 + .07 * P;
      const sH = (PH - sp) / RW, dOv = Math.max(.65*bh/sH,1.08) * ty;
      c.rotate(z.tilt);
      glow(c, 0, -h * .2, w * .6, z.light, .1 + .06 * P);
      c.save(); c.scale(1 - .13 * P, 1 + .06 * P);
      c.drawImage(pic, 0, 0, PW, sp, -w / 2, -h / 2, w, h / 2);
      c.restore();
      for (let j = 0; j < RW; j++) {
        const o0 = cr(nodes, j / RW) * S, o1 = cr(nodes, (j + 1) / RW) * S, y0 = j * bh * ty, sk = (o1 - o0) / (bh * ty), ov = j < RW - 1;
        c.save();
        const breath=1-.13*P*Math.exp(-j*.48); c.transform(breath, 0, sk, 1, o0 - sk * y0, -.55);
        c.drawImage(pic, 0, sp + j * sH, PW, sH + (ov ? Math.max(.65,1.08*sH/bh) : 0), -w / 2, y0, w, bh * ty + (ov ? dOv : 0));
        c.restore();
      }
    } else {
      // 整鱼 = 竖向切片，每片只做剪切(两侧边缘与相邻片严格对齐)，脊柱曲线连续 => 无切缝
      const M = w < 110 ? 16 : 26, sw = PW / M, dw = w / M, ys = [], g = z.gulp;
      const sx = Math.abs(z.face) < .06 ? (z.face < 0 ? -.06 : .06) : z.face;
      c.rotate(z.pt * z.face);
      const az=Math.abs(z.face),front=clamp((.44-az)/.29);
      if(front>0){
        c.save();
        c.globalAlpha*=front*front*(3-2*front);
        c.translate(w*.19*z.face,z.pt*w*.052);
        c.rotate(z.pt*.15);c.scale(w/100,w/100);
        const {shade,main,light}=species[f.id],ray=z.kind==='ray',dragon=z.kind==='dragon';
        const rx=ray?14:dragon?13:z.kind==='eel'?10:z.kind==='whale'?17:z.kind==='puff'?19:12;
        const ry=ray?7:dragon?11:rx*1.11;
        const coat=linear(c,0,-ry,0,ry,shade,main,main,light,'#fff6cf');
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          c.save();c.translate(rx*.58,ry*.12);
          c.rotate(.19*Math.sin(z.ph)*(.72+front*.28));
          stroke(c,ray?'M-6 -3 Q9 -8 35 -5 Q25 -1 18 4 Q9 7 -6 4Z':'M0 -2 Q7 -2 12 6 Q3 7 -2 1Z',shade,.85,coat);
          if(ray)curve(c,[1,-2,12,-4,24,-4],light,.7);
          c.restore();
          if(dragon){
            stroke(c,'M6 -6Q10 -10 12 -18 M8 -10L6 -16 M10 -12L16 -14','#ffda84',1.65);
            curve(c,[4,4,17,7,21,-3,27,Math.sin(z.ph)*4],light,.9);
          }
          c.restore();
        }
        oval(c,0,0,rx,ry,coat,shade,.95);
        for(const i of [-1,1]){
          const ex=rx*.73*i,ey=-ry*.17;
          oval(c,ex,ey,2.6,2.8,'#162239',light,.75);
          oval(c,ex-.58,ey-.8,1.06,1.06,'#fffef5');
          oval(c,ex,ey+4.2,2.1,.65,light);
        }
        if(g>.1)oval(c,0,ry*.32,rx*.18,ry*.19*g,shade);
        else curve(c,[-3,ry*.23,0,ry*.51,3,ry*.23],shade,1);
        c.restore();
        c.globalAlpha*=1-front*front;
      }
      c.scale(sx * (1 + .06 * g), 1 - .05 * g);
      for (let j = 0; j <= M; j++) ys[j] = cr(z.s, 1 - j / M) * w; // 图左为尾(u=1)，右为头(u=0)
      for (let j = 0; j < M; j++) {
        const sk = (ys[j + 1] - ys[j]) / dw, x0 = j * sw, sWid = Math.min(sw + Math.min(sw*.72,1.1*sw/dw), PW - x0);
        c.save();
        c.transform(1, sk, 0, 1, -w / 2 + j * dw, ys[j]);
        c.drawImage(pic, x0, 0, sWid, PH, 0, -h / 2, sWid * dw / sw, h);
        c.restore();
      }
    }
    c.restore();
  }

  return { step, draw };
}
