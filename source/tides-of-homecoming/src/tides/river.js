function makeRiver(level,plan=null,progress=[]) {
  level = level | 0;
  const rng = seedRandom(level * 7349 + 911 + ((level >>> 28) * 13));
  const size = plan?.n ?? (level < 3 ? 3 : (level < 7 ? 4 : 5));
  const N = size * size, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const idx = (c, r) => r * size + c;
  const inB = (c, r) => c >= 0 && c < size && r >= 0 && r < size;
  const rotM = (m, k) => { for (let i = 0; i < (k & 3); i++) m = ((m << 1) | (m >>> 3)) & 15; return m; };
  const sol = plan?.cells || new Array(N).fill(0), deg = new Array(N).fill(0);
  const root = plan?.source ?? idx(size >> 1, size >> 1);
  const sources = plan?.spring!=null?[root,plan.spring]:[root];
  const fixed = new Set(plan?[...sources,...plan.lock,...(plan.stone||[])]:[]);
  const valve=plan?.valve||{};
  const exitAt=(i,k)=>valve[i]==null?-1:(valve[i]+k)&3;
  const entrance=(i,k)=>valve[i]==null?-1:([0,1,2,3].find(d=>d!==valve[i]&&(sol[i]&(1<<d)))+k)&3;
  const dye=plan?.dye||{};
  const gold='#ffbf56',cyan='#57f6eb';
  const targetOn=(i,state)=>!!state.vis[i]&&(!dye[i]||state.vis[i]===dye[i]);
  const link = (a, d) => {
    const c = a % size, r = (a / size) | 0, b = idx(c + DX[d], r + DY[d]);
    sol[a] |= 1 << d; sol[b] |= 1 << ((d + 2) & 3); deg[a]++; deg[b]++;
  };
  if(plan){
    for(let i=0;i<N;i++)deg[i]=[1,2,4,8].filter(bit=>bit&sol[i]).length;
  }else{
    const seen = new Array(N).fill(false); seen[root] = true;
    const edges = [];
    const pushE = (i) => { const c = i % size, r = (i / size) | 0; for (let d = 0; d < 4; d++) if (inB(c + DX[d], r + DY[d])) edges.push([i, d]); };
    pushE(root);
    while (edges.length) {
      const p = (rng() * edges.length) | 0, e = edges[p];
      edges[p] = edges[edges.length - 1]; edges.pop();
      const a = e[0], d = e[1], c = a % size, r = (a / size) | 0, b = idx(c + DX[d], r + DY[d]);
      if (!seen[b]) { seen[b] = true; link(a, d); pushE(b); }
    }
    let tries = size * 3;
    while (tries-- > 0) {
      const a = (rng() * N) | 0, d = (rng() * 4) | 0, c = a % size, r = (a / size) | 0;
      if (!inB(c + DX[d], r + DY[d]) || (sol[a] & (1 << d))) continue;
      const b = idx(c + DX[d], r + DY[d]);
      if (deg[a] < 3 && deg[b] < 3 && rng() < 0.5) link(a, d);
    }
  }
  const type = new Array(N);
  for (let i = 0; i < N; i++) {
    const m = sol[i], k = deg[i];
    type[i] = k === 1 ? 1 : k === 4 ? 5 : (m === 5 || m === 10) ? 2 : k === 2 ? 3 : 4;
  }
  const dep = new Array(N).fill(-1); for(const i of sources)dep[i]=0; const order=sources.slice();
  for (let o = 0; o < order.length; o++) {
    const a = order[o], c = a % size, r = (a / size) | 0;
    for (let d = 0; d < 4; d++) if (sol[a] & (1 << d)) {
      const b = idx(c + DX[d], r + DY[d]);
      if (dep[b] < 0) { dep[b] = dep[a] + 1; order.push(b); }
    }
  }
  const rot = new Array(N).fill(0);
  const cn = (ty, r0) => ty === 5 ? 0 : (ty === 2 ? (r0 & 1) : (r0 & 3));
  const stepNeed = (i) => {
    const r0 = rot[i] & 3, t = type[i];
    if (t === 5) return 0; if (t === 2 && valve[i]==null) return r0 & 1;
    return Math.min(r0, 4 - r0);
  };
  function computeState() {
    const ms = sol.map((v,i)=>rotM(v,rot[i])),vis=new Uint8Array(N),blocked=new Set(),mixed=new Set(),q=[];
    sources.forEach((i,j)=>{vis[i]=j+1;q.push(i);});
    let leaks=0;
    for(let o=0;o<q.length;o++){
      const a=q[o],cx=a%size,cy=floor(a/size);
      for(let d=0;d<4;d++){
        if(!(ms[a]&(1<<d)))continue;
        const nx=cx+DX[d],ny=cy+DY[d],b=idx(nx,ny);
        if(!inB(nx,ny)||!(ms[b]&(1<<((d+2)&3)))){leaks++;continue;}
        if(vis[b]){
          if(vis[a]!==vis[b]){mixed.add(a);mixed.add(b);}
          continue;
        }
        if(valve[b]!=null&&exitAt(b,rot[b])!==d){blocked.add(b);continue;}
        vis[b]=vis[a];q.push(b);
      }
    }
    for(const i of blocked)if(vis[i])blocked.delete(i);
    const st={ms,vis,L:q.length,blocked,mixed,leaks:leaks+blocked.size+mixed.size};
    st.done=q.length===N&&st.leaks===0&&(!plan||plan.beacons.every(i=>targetOn(i,st)));
    return st;
  }
  let st;
  if(plan){
    const saved=progress.length===N;
    for(let i=0;i<N;i++)rot[i]=fixed.has(i)?0:saved?progress[i]:plan.rot[i];
  }else{
    for (let guard = 0; guard < 400; guard++) {
      for (let i = 0; i < N; i++) rot[i] = (rng() * 4) | 0;
      let wrong = 0;
      for (let i = 0; i < N; i++) if (cn(type[i], rot[i]) !== 0) wrong++;
      const need = Math.min(N - 1, 3 + ((N / 3) | 0));
      let g2 = 0;
      while (wrong < need && g2++ < 200) {
        const i = (rng() * N) | 0;
        if (type[i] === 5) continue;
        rot[i] = type[i] === 2 ? 1 : (1 + ((rng() * 3) | 0)); wrong++;
      }
      st = computeState();
      if (!st.done) break;
    }
  }
  let par = 0; for (let i = 0; i < N; i++) par += stepNeed(i);
  if(plan){
    par=plan.rot.reduce((v,k,i)=>v+(fixed.has(i)||type[i]===5?0:type[i]===2&&valve[i]==null?k&1:Math.min(k,4-k)),0);
  }
  const r = { size, moves: 0, par, won: false, lit: 0, leaks: 0, level };
  const refresh = () => { st = computeState(); r.lit = st.L; r.leaks = st.leaks; r.won = st.done; };
  refresh();
  if(plan){
    r.snapshot=()=>rot.slice();
    r.targets=()=>st.mixed.size?0:plan.beacons.filter(i=>targetOn(i,st)).length;
    r.problem=()=>st.mixed.size?'混流：分开两种泉水':st.blocked.size?'逆流：水要顺着箭头流动':'';
    r.fixed=i=>fixed.has(i);
  }
  r.turn = (col, row, dir) => {
    if (!inB(col, row) || r.won) return;
    const i = idx(col, row);
    if(fixed.has(i)||type[i]===5)return;
    rot[i] = (rot[i] + (dir < 0 ? 3 : 1)) & 3; r.moves++; refresh();
  };
  // Constraint propagation on connector domains. A clue describes the evidence,
  // not a command; even a repeated request never changes the puzzle state.
  r.hint=()=>{
    if(r.won)return null;
    const tile=(i,text)=>({col:i%size,row:floor(i/size),text});
    const names=['上','右','下','左'];
    const domains=sol.map((m,i)=>[...new Set((fixed.has(i)?[0]:[0,1,2,3]).map(k=>rotM(m,k)))]);
    const wrong=i=>!fixed.has(i)&&(st.ms[i]!==sol[i]||valve[i]!=null&&rot[i]!==0);
    for(let pass=0;pass<N;pass++){
      let any=false;
      for(let i=0;i<N;i++){
        const cx=i%size,cy=floor(i/size);
        for(let d=0;d<4;d++){
          const a=cx+DX[d],b=cy+DY[d],j=idx(a,b),wall=!inB(a,b);
          const prev=domains[i];
          const next=prev.filter(m=>{
            const port=!!(m&(1<<d));
            return wall?!port:domains[j].some(v=>!!(v&(1<<((d+2)&3)))===port);
          });
          if(next.length===prev.length)continue;
          any=true;domains[i]=next;
          if(wrong(i)&&!next.includes(st.ms[i])){
            if(wall)return tile(i,names[d]+'面是外壁，不能朝那里开口。');
            const need=!!(next[0]&(1<<d));
            return tile(i,names[d]+'方的'+(fixed.has(j)?'固定管':'邻格')+(need?'需要接口，给它留一条水路。':'没有接口，别把水引过去。'));
          }
        }
      }
      if(!any)break;
    }
    for(const i of order)if(wrong(i)){
      if(valve[i]!=null)return tile(i,'沿泉眼追踪：这枚阀要从'+names[entrance(i,0)]+'侧进水。');
      if(st.mixed.size)return tile(i,'沿两股水的交界找岔口，青泉与金泉不能相连。');
      const d=[0,1,2,3].find(d=>(sol[i]&(1<<d))&&!(st.ms[i]&(1<<d)));
      return tile(i,(type[i]===1?'这盏花灯':'这一格')+'要与'+names[d]+'方的水路相通，留意对侧漏口。');
    }
    return null;
  };
  const rr = (c, px, py, w, h, rad) => {
    rad = Math.min(rad, w / 2, h / 2);
    c.beginPath();
    c.moveTo(px + rad, py);
    c.arcTo(px + w, py, px + w, py + h, rad);
    c.arcTo(px + w, py + h, px, py + h, rad);
    c.arcTo(px, py + h, px, py, rad);
    c.arcTo(px, py, px + w, py, rad);
    c.closePath();
  };
  r.draw = (c, t, x, y, side, focus) => {
    c.save();
    const s = side / size;
    const pk = Math.round(side / 8) * 8;
    if (r._pk !== pk) {
      r._pk = pk;
      const cv = surface(512, 512), g = cv.getContext('2d');
      const ps = 512 / size, pr = seedRandom(level * 31 + 7);
      for (let cr = 0; cr < size; cr++) for (let cc = 0; cc < size; cc++) {
        const px = cc * ps, py = cr * ps, inset = ps * 0.035;
        g.save();
        const gr = g.createLinearGradient(px, py, px, py + ps);
        const dv = pr() * 0.05;
        gr.addColorStop(0, 'rgba(' + (18 + dv * 90 | 0) + ',' + (31 + dv * 70 | 0) + ',' + (54 + dv * 40 | 0) + ',1)');
        gr.addColorStop(1, '#0a1424');
        rr(g, px + inset, py + inset, ps - inset * 2, ps - inset * 2, ps * 0.1);
        g.fillStyle = gr; g.fill();
        g.strokeStyle = 'rgba(130,170,205,0.1)'; g.lineWidth = ps * 0.018; g.stroke();
        g.globalAlpha = 0.05; g.fillStyle = '#7fd8cc';
        g.beginPath(); g.arc(px + ps * (0.2 + pr() * 0.6), py + ps * (0.2 + pr() * 0.6), ps * (0.1 + pr() * 0.16), 0, TAU); g.fill();
        g.globalAlpha = 0.06; g.strokeStyle = '#9fd8d0'; g.lineWidth = ps * 0.012;
        g.beginPath(); g.arc(px + ps / 2, py + ps / 2, ps * (0.14 + pr() * 0.1), 0.4 + pr(), 2.2 + pr()); g.stroke();
        g.restore();
      }
      g.strokeStyle = 'rgba(140,180,210,0.08)'; g.lineWidth = 1;
      for (let k = 1; k < size; k++) {
        g.beginPath(); g.moveTo(k * ps, 0); g.lineTo(k * ps, 512); g.stroke();
        g.beginPath(); g.moveTo(0, k * ps); g.lineTo(512, k * ps); g.stroke();
      }
      g.strokeStyle = 'rgba(232,179,75,0.3)'; g.lineWidth = ps * 0.03;
      g.strokeRect(ps * 0.04, ps * 0.04, 512 - ps * 0.08, 512 - ps * 0.08);
      g.strokeStyle = 'rgba(8,14,26,0.9)'; g.lineWidth = ps * 0.05;
      g.strokeRect(ps * 0.12, ps * 0.12, 512 - ps * 0.24, 512 - ps * 0.24);
      r._pc = cv;
    }
    c.drawImage(r._pc, x, y, side, side);
    const ms = st.ms, vis = st.vis;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < N; i++) {
      const cc = i % size, cr = (i / size) | 0;
      const cx = x + (cc + 0.5) * s, cy = y + (cr + 0.5) * s, half = s / 2;
      const m = ms[i], lit = vis[i], hue=lit===2?cyan:gold;
      if(plan?.stone?.includes(i)){
        const g=linear(c,cx-half,cy-half,cx+half,cy+half,'#647e92','#455268','#2c4054');
        rr(c,cx-.434*s,cy-.434*s,s*.868,s*.868,s*.104);
        c.fillStyle=g;c.fill();c.strokeStyle='#92a5ab';c.lineWidth=.016*s;c.stroke();
        curve(c,[cx-.39*s,cy-.22*s,cx-.28*s,cy-.27*s,cx-.31*s,cy-.395*s],'#263348',s*.018);
        curve(c,[cx+.135*s,cy+.43*s,cx+.21*s,cy+.28*s,cx+.42*s,cy+.24*s],'#263348',s*.012);
      }
      for (let d = 0; d < 4; d++) if (m & (1 << d)) {
        const ex = cx + DX[d] * half, ey = cy + DY[d] * half;
        c.strokeStyle = '#0a1526'; c.lineWidth = s * 0.17;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
        if (lit) {
          c.strokeStyle = hue+'35'; c.lineWidth = s * 0.24;
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = lit===2?'#18b5a8':'#d8943c'; c.lineWidth = s * 0.1;
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = lit===2?'#adfff4':'#fff1ac'; c.lineWidth = s * 0.055;
          c.setLineDash([s * 0.28, s * 0.55]);
          c.lineDashOffset = (entrance(i,rot[i])===d?1:-1)*(t * s * 0.9) + i * s * 0.3;
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
          c.setLineDash([]);
        } else {
          c.strokeStyle = '#33566e'; c.lineWidth = s * 0.11;
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = 'rgba(127,169,180,0.5)'; c.lineWidth = s * 0.028;
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
        }
      }
      if (type[i] === 1) {
        c.fillStyle = '#081020';
        c.beginPath(); c.ellipse(cx, cy + s * 0.1, s * 0.2, s * 0.07, 0, 0, TAU); c.fill();
        const sway = lit ? Math.sin(t * 1.6 + i) * 0.06 : 0;
        for (let k = 0; k < 5; k++) {
          c.save(); c.translate(cx, cy); c.rotate(rot[i] * Math.PI / 2 + k * TAU / 5 + sway);
          const pg = c.createLinearGradient(0, -s * 0.05, 0, -s * 0.24);
          pg.addColorStop(0, '#8e1f22'); pg.addColorStop(1, '#d24a3a');
          c.fillStyle = pg;
          c.beginPath(); c.moveTo(0, -s * 0.05);
          c.quadraticCurveTo(s * 0.05, -s * 0.15, 0, -s * 0.24);
          c.quadraticCurveTo(-s * 0.05, -s * 0.15, 0, -s * 0.05);
          c.fill();
          c.strokeStyle = 'rgba(232,179,75,0.9)'; c.lineWidth = s * 0.009; c.stroke();
          c.restore();
        }
        if (lit) {
          const gl = c.createRadialGradient(cx, cy, 0, cx, cy, s * 0.2);
          gl.addColorStop(0, 'rgba(255,223,150,0.5)'); gl.addColorStop(1, 'rgba(255,223,150,0)');
          c.fillStyle = gl; c.beginPath(); c.arc(cx, cy, s * 0.2, 0, TAU); c.fill();
          c.fillStyle = '#ffe6a3';
          c.beginPath(); c.ellipse(cx, cy, s * 0.032, s * 0.055, 0, 0, TAU); c.fill();
        } else {
          c.fillStyle = '#5a3f33';
          c.beginPath(); c.arc(cx, cy, s * 0.035, 0, TAU); c.fill();
        }
      } else if (!sources.includes(i)) {
        c.fillStyle = '#08101e';
        c.beginPath(); c.arc(cx, cy, s * 0.115, 0, TAU); c.fill();
        c.strokeStyle = lit ? '#e8c06a' : '#3c5a74';
        c.lineWidth = s * 0.02; c.stroke();
        if (lit) {
          const gg = c.createRadialGradient(cx, cy, 0, cx, cy, s * 0.12);
          gg.addColorStop(0, 'rgba(255,215,130,0.95)'); gg.addColorStop(1, 'rgba(255,215,130,0)');
          c.fillStyle = gg; c.beginPath(); c.arc(cx, cy, s * 0.12, 0, TAU); c.fill();
        }
      }
      if (sources.includes(i)) {
        c.fillStyle = '#0c1a2a';
        c.beginPath(); c.arc(cx, cy, s * 0.3, 0, TAU); c.fill();
        const sg = c.createRadialGradient(cx, cy, s * 0.02, cx, cy, s * 0.3);
        sg.addColorStop(0, 'rgba(46,140,140,0.55)'); sg.addColorStop(1, 'rgba(10,21,34,0)');
        c.fillStyle = sg; c.beginPath(); c.arc(cx, cy, s * 0.3, 0, TAU); c.fill();
        c.strokeStyle=hue;c.lineWidth=s*.033;
        c.beginPath(); c.arc(cx, cy, s * 0.29, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(64,226,208,0.5)'; c.lineWidth = s * 0.012;
        c.beginPath(); c.arc(cx, cy, s * 0.2, 0, TAU); c.stroke();
        for (let k = 0; k < 3; k++) {
          const ph = (t * 0.35 + k / 3) % 1;
          c.strokeStyle = 'rgba(120,230,215,' + ((1 - ph) * 0.5).toFixed(3) + ')';
          c.lineWidth = s * 0.012;
          c.beginPath(); c.arc(cx, cy, s * (0.06 + 0.22 * ph), 0, TAU); c.stroke();
        }
        const pr2 = s * 0.15 * (1 + 0.08 * Math.sin(t * 2.2));
        const rg = c.createRadialGradient(cx, cy, 0, cx, cy, pr2);
        rg.addColorStop(0, hue); rg.addColorStop(1, 'rgba(255,200,90,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, pr2, 0, TAU); c.fill();
        for (let k = 0; k < 3; k++) {
          const a = t * 0.7 + k * TAU / 3;
          c.fillStyle = 'rgba(255,233,168,0.85)';
          c.beginPath(); c.arc(cx + Math.cos(a) * s * 0.21, cy + Math.sin(a) * s * 0.21, s * 0.013, 0, TAU); c.fill();
        }
      }
    }
    if(plan){
      for(const i of plan.beacons){
        const u=x+(i%size+.5)*s,v=y+(floor(i/size)+.5)*s;
        const on=targetOn(i,st),color=dye[i]===2?cyan:gold;
        if(on)glow(c,u,v,s*.53,color,.52);
        oval(c,u,v,s*.318,s*.318,null,color,s*.036);
        if(on)oval(c,u,v,s*.36,s*.36,null,'#fff9d6',s*.013);
        if(vis[i]&&!on)oval(c,u,v,s*.381,s*.381,null,'#ff6464',s*.024);
        if(dye[i]===2)oval(c,u-s*.224,v-s*.222,s*.047,s*.047,cyan);
        sparkle(c,u+s*.23,v-s*.22,s*.112,'#fff4bb');
      }
      for(const [key,d] of Object.entries(valve)){
        const i=Number(key),u=x+(i%size+.5)*s,v=y+(floor(i/size)+.5)*s;
        const warn=st.blocked.has(i),color=warn?'#ff7861':vis[i]===2?cyan:gold;
        c.save();c.translate(u,v);c.rotate(((d+rot[i])&3)*PI*.5);
        oval(c,0,0,s*.196,s*.196,'#0a2332',color,s*.026);
        c.scale(s,s);c.translate(0,.015*sin(t*4));
        stroke(c,'M0 -.14 L.126 .068 L0 .011 L-.126 .068Z',null,0,color);
        curve(c,[-.07,.098,.07,.098],color,.023);c.restore();
      }
      for(const i of st.mixed){
        const u=x+(i%size+.5)*s,v=y+(floor(i/size)+.5)*s;
        curve(c,[u-s*.12,v+s*.12,u+s*.12,v-s*.12],'#ff6953',s*.039);
        curve(c,[u-s*.12,v-s*.12,u+s*.12,v+s*.12],'#ff6953',s*.039);
      }
      for(const i of fixed){
        const u=x+(i%size+.5)*s,v=y+(floor(i/size)+.5)*s;
        for(const k of [-1,1])for(const j of [-1,1])
          oval(c,u+.355*s*k,v+.355*s*j,.026*s,.026*s,'#ecbd76');
      }
    }
    const fc = 5 + size * 2;
    for (let i = 0; i < fc; i++) {
      let h = (i * 2654435761 + level * 97 + 12345) >>> 0;
      const f = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
      const bx = f(), by = f(), ph = f() * TAU, sp = 0.3 + f() * 0.5;
      const px = x + (bx + 0.06 * Math.sin(t * sp + ph)) * side;
      const py = y + (by + 0.05 * Math.cos(t * sp * 0.8 + ph * 1.7)) * side;
      const fl = 0.5 + 0.5 * Math.sin(t * 2 + ph);
      c.fillStyle = 'rgba(255,230,160,' + (0.1 * fl).toFixed(3) + ')';
      c.beginPath(); c.arc(px, py, s * 0.1, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,240,190,' + (0.5 + 0.4 * fl).toFixed(3) + ')';
      c.beginPath(); c.arc(px, py, s * 0.016, 0, TAU); c.fill();
    }
    if (focus && inB(focus.col, focus.row)) {
      const fx = x + focus.col * s, fy = y + focus.row * s;
      const ins = s * 0.1 + s * 0.02 * Math.sin(t * 3);
      rr(c, fx + ins, fy + ins, s - ins * 2, s - ins * 2, s * 0.12);
      c.strokeStyle = 'rgba(200,60,45,0.22)'; c.lineWidth = s * 0.1; c.stroke();
      rr(c, fx + ins, fy + ins, s - ins * 2, s - ins * 2, s * 0.12);
      c.strokeStyle = '#e8b34b'; c.lineWidth = s * 0.028; c.stroke();
    }
    c.restore();
  };
  return r;
}
