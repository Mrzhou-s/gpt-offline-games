const Lantern = (() => {
  // ============《萤川夜泊》灯语垂钓核心 ============
  // 结构：fish 夜鱼图鉴 / night 月相历 / weights 灯语权重 / chart 节奏谱 / sound 合成音色

  const PHASE_NAME = ['朔月','蛾眉','上弦','盈凸','望月','亏凸','下弦','残月'];
  const SKY_NAME = { clear:'澄夜', rain:'雨夜', mist:'雾夜', tide:'银鱼汛' };
  // 8 日循环：第 0 夜固定为望月 + 银鱼汛（最美好的开场奇观）
  // 其余夜相序：望→亏凸→下弦→残月→朔→蛾眉→上弦→盈凸
  // 天气表：雨夜两场（2、5），雾夜两场（1、6），晴夜三场（3、4、7）
  const WEATHER_OF_DAY = ['tide','mist','rain','clear','clear','rain','mist','clear'];

  // ---------- 鱼种表 ----------
  // kind 全部各用一次；main/light/shade 为互异夜色系配色
  const fish = [
    { name:'墨纹鲫', min:9,   max:24,  tier:0, kind:'stripe',
      note:'墨线游过灯影，像一笔未干的行书。',
      hint:'常年灯下', main:'#5a6b8c', light:'#9db4d6', shade:'#2c3550' },
    { name:'银竹鲭', min:15,  max:38,  tier:0, kind:'mackerel',
      note:'鱼汛之夜成群跃出，碎成满湖的银针。',
      hint:'满月灯下', main:'#8fa3b8', light:'#d8e6ef', shade:'#3f4f63' },
    { name:'灯河豚', min:12,  max:30,  tier:0, kind:'puff',
      note:'误把河豚当灯笼提起，它在掌心缓缓鼓成一颗暖月。',
      hint:'雾夜提灯', main:'#7a6a4f', light:'#e8c98a', shade:'#41372a' },
    { name:'灯纹鲤', min:30,  max:72,  tier:1, kind:'koi',
      note:'鳞上生着一圈圈灯晕，尾鳍摆动时灯纹明灭如呼吸。',
      hint:'灯下常钓，雨夜尤肥', main:'#a8583f', light:'#f0a678', shade:'#54291e' },
    { name:'星纹鳐', min:35,  max:88,  tier:1, kind:'ray',
      note:'贴着湖底滑翔，背上的星点在黑暗里排成一座小小的星桥。',
      hint:'熄灯雾夜', main:'#4d5f7d', light:'#a7c4de', shade:'#232c3f' },
    { name:'萤翼飞鱼', min:18, max:42,  tier:1, kind:'wing',
      note:'跃出水面时翼膜沾满萤光，划出一道会熄灭的弧线。',
      hint:'晴夜灯下', main:'#5f7d6a', light:'#cde8b0', shade:'#2c3a30' },
    { name:'月鳍仙', min:26,  max:55,  tier:2, kind:'angel',
      note:'熄了灯，它才肯浮上来，鳍尖挑着一点借来的月色。',
      hint:'熄灯晴夜', main:'#6a7fae', light:'#e3e9f7', shade:'#31405f' },
    { name:'苔斑鲈', min:30,  max:66,  tier:2, kind:'spots',
      note:'雨点砸在湖面，它把每一圈涟漪都错认成自己的斑纹。',
      hint:'雨夜灯下', main:'#4f6b5a', light:'#a9c9a0', shade:'#27332a' },
    { name:'缎影鳗', min:60,  max:140, tier:2, kind:'eel',
      note:'一匹湿缎从浮标下抽走，摸黑的人才握得住它的凉。',
      hint:'熄灯，雨夜活跃', main:'#43405f', light:'#9a92c4', shade:'#221f33' },
    { name:'沉月蛟', min:150, max:320, tier:3, kind:'dragon',
      note:'桥洞里的倒影忽然眨了眼，那不是月亮，是它伏了百年。',
      hint:'满月熄灯', main:'#3b4a6b', light:'#b9c9e8', shade:'#161d2e' },
    { name:'灯水母', min:22,  max:58,  tier:3, kind:'jelly',
      note:'提着自己那盏内脏做的灯，在无光的水里缓缓巡逻。',
      hint:'熄灯雾夜', main:'#5a4d7d', light:'#d9c8f2', shade:'#2a2340' },
    { name:'雾脊鲸', min:260, max:600, tier:3, kind:'whale',
      note:'银鱼汛之夜，整面雾做的脊背从湖心缓缓隆起又落下。',
      hint:'满月银汛', main:'#42586e', light:'#cfe0ea', shade:'#1c2632' }
  ];

  // ---------- 月相历 ----------
  function night(day, weatherAtPier) {
    const d = ((day % 8) + 8) % 8;
    const phase = (d + 4) % 8;               // 第 0 夜为望月(phase 4)
    const weather = weatherAtPier ?? WEATHER_OF_DAY[d];
    return { phase, weather, name: PHASE_NAME[phase], sky: SKY_NAME[weather] };
  }

  // ---------- 灯语权重 ----------
  // 返回 12 项非负整数权重。灯亮聚常见鱼与光诱鱼；熄灯偏向稀有/传说。
  // 至少一条唯雨夜（苔斑鲈）、一条唯满月（雾脊鲸）。
  function weights(day, lit, weatherAtPier) {
    const n = night(day, weatherAtPier), p = n.phase, w = n.weather;
    const full = p === 4, rain = w === 'rain', mist = w === 'mist',
          clear = w === 'clear', tide = w === 'tide';
    return [
      /*0 墨纹鲫*/ lit ? 12 : 7,
      /*1 银竹鲭*/ full ? (lit ? 18 : 0) : (lit ? 5 : 1),
      /*2 灯河豚*/ mist ? (lit ? 14 : 7) : (lit ? 5 : 0),
      /*3 灯纹鲤*/ lit ? (rain ? 16 : 12) : 0,
      /*4 星纹鳐*/ mist ? (lit ? 6 : 15) : (lit ? 0 : 4),
      /*5 萤翼飞鱼*/ (clear && (lit ? 15 : 3)) || (tide && (lit ? 10 : 5)) || 0,
      /*6 月鳍仙*/ (clear && (lit ? 2 : 14)) || (mist && !lit && 5) || (tide && !lit && 8) || 0,
      /*7 苔斑鲈*/ rain ? (lit ? 15 : 8) : 0,
      /*8 缎影鳗*/ !lit ? (rain ? 16 : 12) : (rain ? 4 : 0),
      /*9 沉月蛟*/ (full && !lit) ? (tide ? 20 : 14) : 0,
      /*10 灯水母*/ (!lit && (mist ? 16 : (tide ? 9 : 0))) || (lit && mist && 3) || 0,
      /*11 雾脊鲸*/ full ? (lit ? 7 : 18) : 0
    ].map(x => x | 0);
  }

  // ---------- 节奏谱 ----------
  // 音级（半音，相对 root）；tier 越高音符越多、容差越紧
  const MELODY = [
    [0,7,12],                     // 鲫：平稳三音
    [12,15,19],                   // 鲭：上跳银亮
    [7,5,0],                      // 河豚：俏皮下滑
    [0,7,12,17],                  // 鲤：灯纹层层荡开
    [5,12,15,12],                 // 鳐：滑翔回环
    [12,19,17,15],                // 飞鱼：跃起后飘落
    [0,3,7,10,12],                // 仙：五声夜曲
    [0,5,5,7,12],                 // 鲈：雨点重复
    [17,14,10,7,3],               // 鳗：缠绵下行
    [12,10,7,5,7,12],             // 蛟：深水翻涌
    [19,17,15,12,10,7],           // 水母：悬浮飘降
    [-5,0,5,7,12,17,19]           // 鲸：自深渊升起的七音长歌
  ];
  function chart(i, day, lit) {
    const tier=(fish[i]||fish[0]).tier, motif=MELODY[i]||MELODY[0];
    const bars=[8,10,12,16][tier], n=night(day);
    const beat=60/[99,110,121,132][tier], base=196*Math.pow(2,(lit?2:-1)/12+n.phase/48);
    const patterns=[
      [1,1,1,1,1,1,1,1],[1,1,.75,1.25,1,1,1,1],[1,.75,1.25,1,1.5,.75,.75,1],
      [1,.75,.75,1.5,1,.75,1.25,1],[1,1.5,.75,.75,1,.75,1.25,1]
    ];
    const notes=[],times=[];
    let t=1.48;
    for(let j=0;j<bars;j++){
      const phrase=Math.floor(j/4);
      const pattern=patterns[Math.min(patterns.length-1,(i+phrase*3)%(tier+2))];
      const idx=(phrase%2?motif.length-1-(j%motif.length):j%motif.length);
      const d=j===bars-1?0:motif[idx]+(phrase===2?5:0);
      notes.push(+(base*2**(d/12)).toFixed(2));times.push(+t.toFixed(3));t+=beat*pattern[j%8];
    }
    return {times,notes,tolerance:.13,pure:.065};
  }

  // ---------- 合成音色 ----------
  // 全合成、无采样、无定时器、无长循环；节点 stop 后自动断开，无泄漏。
  function sound(ac, out, event, hz = 440, delay = 0) {
    if (!ac || !out) return;
    const t0 = ac.currentTime + Math.max(0, delay);
    // 每个 AudioContext 只造一份噪声源
    const noiseCache = sound._n || (sound._n = new WeakMap());
    let noiseBuf = noiseCache.get(ac);
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate | 0, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseCache.set(ac, noiseBuf);
    }
    const bus = ac.createGain(); bus.gain.value = 1; bus.connect(out);
    let voices = 0;
    function track(source) {
      voices++;
      source.onended = () => {
        source.disconnect();
        if (--voices === 0) bus.disconnect();
      };
    }

    // 基础构件 -------------------------------------------------
    function tone(type, f, ta, dur, vol, glideTo, glideT) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, ta);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), ta + (glideT || dur));
      g.gain.setValueAtTime(0.0001, ta);
      g.gain.exponentialRampToValueAtTime(vol, ta + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, ta + dur);
      o.connect(g); g.connect(bus); o.start(ta); o.stop(ta + dur + 0.05);
      track(o);
    }
    function noise(ta, dur, vol, type, f, q, sweepTo) {
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const flt = ac.createBiquadFilter(); flt.type = type || 'bandpass';
      flt.frequency.setValueAtTime(f || 800, ta); flt.Q.value = q || 1;
      if (sweepTo) flt.frequency.exponentialRampToValueAtTime(sweepTo, ta + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, ta);
      g.gain.exponentialRampToValueAtTime(vol, ta + dur * 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, ta + dur);
      src.connect(flt); flt.connect(g); g.connect(bus);
      src.start(ta); src.stop(ta + dur + 0.05);
      track(src);
    }
    function bell(f, ta, dur, vol, ratio) {          // FM 钟/滴水，东方质感
      const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(),
            g = ac.createGain();
      c.frequency.value = f; m.frequency.value = f * (ratio || 2.01);
      mg.gain.setValueAtTime(f * (ratio || 2.01) * 1.4, ta);
      mg.gain.exponentialRampToValueAtTime(1, ta + dur);
      m.connect(mg); mg.connect(c.frequency);
      g.gain.setValueAtTime(0.0001, ta);
      g.gain.exponentialRampToValueAtTime(vol, ta + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, ta + dur);
      c.connect(g); g.connect(bus);
      c.start(ta); m.start(ta); c.stop(ta + dur + 0.05); m.stop(ta + dur + 0.05);
      track(c);
      track(m);
    }
    const penta = h => {                              // 以 h 为根取五声音阶音级
      const st = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
      return k => h * Math.pow(2, st[((k % st.length) + st.length) % st.length] / 12);
    };

    // 事件分派 -------------------------------------------------
    switch (event) {
      case 'lampOn':                                  // 暖灯点亮：双弦拨 + 灯芯噼啪
        tone('sine', 523, t0, 0.7, 0.16);
        tone('sine', 784, t0 + 0.02, 0.55, 0.10);
        bell(1046, t0 + 0.05, 1.2, 0.08, 3.01);
        noise(t0, 0.25, 0.03, 'highpass', 3200, 0.5);
        break;
      case 'lampOff':                                 // 吹灯：气流叹息，音高处滑落
        noise(t0, 0.9, 0.06, 'bandpass', 1400, 0.8, 220);
        tone('sine', 660, t0, 0.8, 0.06, 320, 0.7);
        break;
      case 'cast':                                    // 抛竿：噪声明亮上扫 + 低水鼓
        noise(t0, 0.35, 0.10, 'bandpass', 500, 1.2, 2600);
        tone('sine', 130, t0 + 0.28, 0.3, 0.12, 70, 0.25);
        noise(t0 + 0.30, 0.3, 0.07, 'bandpass', 900, 1.0, 300);
        break;
      case 'bite':                                    // 咬钩：低频水鼓收束 + 溅水
        tone('sine', 96, t0, 0.45, 0.30, 48, 0.4);
        tone('triangle', 192, t0, 0.2, 0.10, 90, 0.2);
        noise(t0, 0.4, 0.09, 'bandpass', 1600, 0.7, 500);
        break;
      case 'hit':                                     // 命中：指定音高的拨弦
        tone('triangle', hz, t0, 0.5, 0.20);
        tone('sine', hz * 2, t0, 0.35, 0.08);
        noise(t0, 0.12, 0.03, 'bandpass', hz * 3, 2);
        break;
      case 'perfect':                                 // 完美：拨弦加纯五度泛音钟
        tone('triangle', hz, t0, 0.6, 0.20);
        tone('sine', hz * 2, t0, 0.45, 0.09);
        bell(hz * 1.5, t0 + 0.02, 1.1, 0.10, 3.53);
        bell(hz * 3, t0 + 0.06, 0.8, 0.05, 2.0);
        break;
      case 'miss':                                    // 失手：湿闷哑音下坠
        tone('sine', hz * 0.5, t0, 0.5, 0.16, hz * 0.25, 0.45);
        noise(t0, 0.2, 0.04, 'lowpass', 400, 0.7);
        break;
      case 'win': {                                   // 入册：五声琶音自 hz 升起
        const pt = penta(hz);
        [0, 2, 3, 5, 7].forEach((k, j) => {
          bell(pt(k), t0 + j * 0.16, 1.6, 0.12, 2.01);
          tone('sine', pt(k) * 2, t0 + j * 0.16, 0.5, 0.05);
        });
        tone('sine', hz * 0.5, t0, 1.6, 0.10);
        break;
      }
      case 'ritual': {                                // 点灯祠：低钟长鸣，烟雾般消散
        bell(98, t0, 3.8, 0.22, 1.5);
        bell(147, t0 + 0.5, 3.2, 0.10, 2.0);
        tone('sine', 49, t0, 3.5, 0.14);
        noise(t0, 3.0, 0.015, 'lowpass', 600, 0.5, 200);
        break;
      }
      case 'ambience': {                              // 8 秒环境动机：滴水、萤振、夜风
        const pt = penta(hz || 220), r = Math.random;
        for (let k = 0; k < 6; k++) {                 // 滴水：高频弯落的短正弦
          const ta = t0 + k * 0.85 + r() * 0.4;
          const f = pt(2 + ((k * 3) % 5));
          tone('sine', f * 2, ta, 0.5, 0.045, f, 0.09);
        }
        for (let k = 0; k < 3; k++) {                 // 萤翅：FM 高频微噪扑闪
          const ta = t0 + 1.2 + k * 2.1 + r() * 0.5;
          bell(2400 + r() * 500, ta, 0.14, 0.012, 6.3);
        }
        noise(t0, 6.0, 0.012, 'lowpass', 320, 0.4, 180); // 夜风衬底
        tone('sine', 65, t0 + 2.0, 3.0, 0.03);          // 远处水底的闷响
        break;
      }
    }
  }

  return { fish, night, weights, chart, sound };
})();
