/* 画中画模拟 · 风格积木 —— 挂在 wk.pip 下。依赖 wk.c2d。
 * 主画面讲宏观、小窗讲细节：主画面是一个运行中的确定性模拟（这里自带一个路网车流模拟），
 * 一到两个圆角小窗悬浮在角落，带细边框、标题与连到主画面某点的引线，小窗里是同一时刻某处的放大或另一种表示（曲线、时空图、计数）；
 * 小窗可以滑入、放大成主画面，主画面再缩成小窗（换位）。浅色界面。
 * 坐标：模拟用「米」；cam 把米映射到屏幕矩形。界面长度都已乘 s.u。模拟结果按全片时间 t 预先算好，任意跳帧只查表。
 */
(function () {
  'use strict';
  const K = wk.c2d;
  const P = (wk.pip = {});
  const TAU = Math.PI * 2, SANS = 'Noto Sans SC', NUM = 'Inter';

  /** 色板（STYLE.md「2. 色彩」） */
  P.palette = {
    paper: '#EEF0EC', block: '#E0E3DC', building: '#C9CFC6', buildingHi: '#D6DBD3', park: '#CFE2C3', tree: '#A8C69A', road: '#FFFFFF', curb: '#C8CDC5', laneMark: '#D9DCD6',
    ink: '#1E2733', sub: '#5D6773', faint: '#9AA2AB', line: '#D3D7DB', win: '#FFFFFF',
    accent: '#2563EB', accentSoft: '#DCE6FD',
    go: '#1F9D63', stop: '#E2483D', amber: '#F2B33A',
    car: '#3B4A5C', slow: '#F08A24', idle: '#E2483D',
  };
  const C = P.palette;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mod = (a, n) => ((a % n) + n) % n;

  function txt(ctx, str, x, y, o = {}) {
    ctx.font = wk.font(o.family || SANS, Math.round(o.size || 20), o.weight || '');
    ctx.fillStyle = o.color || C.ink; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle';
    ctx.globalAlpha = o.alpha ?? 1; ctx.fillText(str, x, y); ctx.globalAlpha = 1;
    return ctx.measureText(str).width;
  }
  P.text = txt;

  // ---------- 路网车流模拟（确定性、预计算） ----------
  const memo = new Map();
  /**
   * 路网车流模拟：横路 ys、竖路 xs（米）组成的方格路网，每条路双向各一条车道，首尾相接循环；每个路口一个两相位信号。
   * 车辆用跟驰模型（期望速度 v0、安全车头时距 T、最小间距 s0、加速度 a、舒适减速度 b），红灯与「来不及通过的黄灯」当作停车线上的静止障碍。
   * 从 t0 - warmup 开始积分（步长 1/fps），记录 [t0, t1] 每帧的位置与速度。结果按参数缓存，是参数的纯函数。
   * @param {{xs:number[], ys:number[], ext:number[], cycle?:number, amber?:number, offsets:number[][], cars:{x:number[][], y:number[][]}, t0?:number, t1:number, warmup?:number, fps?:number, seed?:number, v0?:number, accel?:number}} o
   *   offsets[i][j]：路口 (横路 i, 竖路 j) 东西向绿灯开始的时刻（秒，按周期取模）；cars.x[i] = [东行辆数, 西行辆数]，cars.y[j] = [南行, 北行]
   */
  P.traffic = function (o) {
    const key = JSON.stringify(o);
    if (memo.has(key)) return memo.get(key);
    const { xs, ys, ext: [X0, Y0, X1, Y1], cycle = 24, amber = 1.5, offsets, cars, t0 = 0, t1, warmup = 60, fps = 30, seed = 1 } = o;
    const v0 = o.v0 ?? 13, T = 1.2, s0 = 2, A = o.accel ?? 2.0, B = 2.2, LEN = 4.6, STOP = 8;
    const r = wk.rng(seed);
    const lanes = [];
    ys.forEach((y, i) => [1, -1].forEach((dir, k) => lanes.push({ axis: 'x', dir, c: y + 2 * dir, road: i, from: X0, L: X1 - X0, cross: xs, n: cars.x[i][k] })));
    xs.forEach((x, j) => [1, -1].forEach((dir, k) => lanes.push({ axis: 'y', dir, c: x - 2 * dir, road: j, from: Y0, L: Y1 - Y0, cross: ys, n: cars.y[j][k] })));
    for (const ln of lanes) {
      ln.stops = ln.cross.map((c) => mod((ln.dir > 0 ? c - ln.from : ln.from + ln.L - c) - STOP, ln.L));
      ln.inter = ln.cross.map((_, k) => (ln.axis === 'x' ? [ln.road, k] : [k, ln.road]));
      ln.s = Float64Array.from({ length: ln.n }, (_, k) => mod(((k + 0.5) / ln.n) * ln.L + (r() - 0.5) * (ln.L / ln.n) * 0.5, ln.L)).sort();
      ln.v = Float64Array.from({ length: ln.n }, () => 8 + r() * 4);
    }
    /** 信号：'g' | 'a' | 'r'。 */
    const signal = (i, j, axis, t) => {
      const tau = mod(t - offsets[i][j], cycle), G = cycle / 2;
      if (axis === 'x') return tau < G - amber ? 'g' : tau < G ? 'a' : 'r';
      return tau < G ? 'r' : tau < cycle - amber ? 'g' : 'a';
    };
    const idm = (v, gap, dv) => { const ss = s0 + Math.max(0, v * T + (v * dv) / (2 * Math.sqrt(A * B))); return A * (1 - (v / v0) ** 4 - (ss / Math.max(gap, 0.1)) ** 2); };
    const dt = 1 / fps, nRec = Math.round((t1 - t0) * fps) + 1;
    for (const ln of lanes) { ln.S = new Float32Array(nRec * ln.n); ln.V = new Float32Array(nRec * ln.n); ln.Q = new Uint8Array(nRec * ln.cross.length); }
    const step = (t) => {
      for (const ln of lanes) {
        const n = ln.n, s = ln.s, v = ln.v, ns = new Float64Array(n), nv = new Float64Array(n);
        for (let k = 0; k < n; k++) {
          const lead = (k + 1) % n, gap = n > 1 ? mod(s[lead] - s[k], ln.L) - LEN : ln.L - LEN;
          let acc = idm(v[k], gap, v[k] - v[lead]);
          for (let c = 0; c < ln.stops.length; c++) {
            const d = mod(ln.stops[c] - s[k], ln.L);
            if (d > 120) continue;
            const st = signal(ln.inter[c][0], ln.inter[c][1], ln.axis, t);
            if (st === 'r' || (st === 'a' && d > (v[k] * v[k]) / (2 * B * 1.4) + 1)) acc = Math.min(acc, idm(v[k], d, v[k]));
          }
          nv[k] = Math.max(0, v[k] + acc * dt);
          let mv = nv[k] * dt;
          if (n > 1) mv = Math.min(mv, Math.max(0, mod(s[lead] - s[k], ln.L) - LEN - 0.5));
          ns[k] = mod(s[k] + mv, ln.L);
        }
        ln.s = ns; ln.v = nv;
      }
    };
    const record = (f) => {
      for (const ln of lanes) {
        for (let k = 0; k < ln.n; k++) { ln.S[f * ln.n + k] = ln.s[k]; ln.V[f * ln.n + k] = ln.v[k]; }
        for (let c = 0; c < ln.stops.length; c++) { let q = 0; for (let k = 0; k < ln.n; k++) { const d = mod(ln.stops[c] - ln.s[k], ln.L); if (d < 110 && ln.v[k] < 1.5) q++; } ln.Q[f * ln.cross.length + c] = q; }
      }
    };
    let t = t0 - warmup;
    for (let i = 0, N = Math.round(warmup * fps); i < N; i++, t += dt) step(t);
    t = t0;
    for (let f = 0; f < nRec; f++) { record(f); if (f < nRec - 1) step(t0 + f * dt); }
    const fi = (tt) => clamp((tt - t0) * fps, 0, nRec - 1);
    const sim = {
      lanes, xs, ys, ext: [X0, Y0, X1, Y1], cycle, amber, t0, t1, fps, LEN, STOP, signal,
      /** 车道上 s 处的世界坐标与车头朝向。 */
      world(ln, s) { const p = ln.dir > 0 ? ln.from + s : ln.from + ln.L - s; return ln.axis === 'x' ? [p, ln.c, ln.dir > 0 ? 0 : Math.PI] : [ln.c, p, ln.dir > 0 ? Math.PI / 2 : -Math.PI / 2]; },
      /** t 时刻某车的 s 与 v（帧间插值，跨过首尾时不插值）。 */
      car(ln, k, tt) {
        const f = fi(tt), a = Math.floor(f), b = Math.min(nRec - 1, a + 1), e = f - a;
        const sa = ln.S[a * ln.n + k], sb = ln.S[b * ln.n + k], va = ln.V[a * ln.n + k], vb = ln.V[b * ln.n + k];
        return { s: Math.abs(sb - sa) > ln.L / 2 ? (e < 0.5 ? sa : sb) : lerp(sa, sb, e), v: lerp(va, vb, e) };
      },
      /** t 时刻某车道某停车线后的排队辆数（速度 < 1.5 m/s、离停车线 110 米内）。 */
      queueLane(ln, c, tt) { return ln.Q[Math.round(fi(tt)) * ln.cross.length + c]; },
      /** 路口 (i, j) 四个进口的排队总数。 */
      queue(i, j, tt) { let q = 0; for (const ln of lanes) for (let c = 0; c < ln.cross.length; c++) if (ln.inter[c][0] === i && ln.inter[c][1] === j) q += sim.queueLane(ln, c, tt); return q; },
      /** 找车道：axis 'x'|'y'、路序号、方向 1|-1。 */
      lane(axis, road, dir) { return lanes.find((l) => l.axis === axis && l.road === road && l.dir === dir); },
      /** 车离第 c 条停车线还有多少米（正数在线前）。 */
      dist(ln, c, s) { const d = mod(ln.stops[c] - s, ln.L); return d > ln.L / 2 ? d - ln.L : d; },
      /** 起步波：tg 时刻变绿时排在第 c 条停车线后的车，各自起步（速度过 1 m/s）的时刻与位置 [[t, 离线距离], …]，按排队顺序。 */
      wave(ln, c, tg) {
        const out = [];
        for (let k = 0; k < ln.n; k++) {
          const { s, v } = sim.car(ln, k, tg), d = sim.dist(ln, c, s);
          if (d < 0 || d > 110 || v > 0.5) continue;
          for (let tt = tg; tt < t1; tt += 1 / fps) if (sim.car(ln, k, tt).v > 1) { out.push([tt, d, k]); break; }
        }
        return out.sort((a, b) => a[1] - b[1]);
      },
    };
    memo.set(key, sim);
    return sim;
  };

  // ---------- 机位 ----------
  /** 机位：在屏幕矩形 rect 里看世界上的 (cx, cy)，可见宽度 span 米。返回 { map(p), scale, rect, apply(ctx) }。 */
  P.cam = (rect, { cx, cy, span }) => {
    const sc = rect.w / span, ox = rect.x + rect.w / 2, oy = rect.y + rect.h / 2;
    return { rect, cx, cy, span, scale: sc, map: (p) => [ox + (p[0] - cx) * sc, oy + (p[1] - cy) * sc], apply(ctx) { ctx.translate(ox, oy); ctx.scale(sc, sc); ctx.translate(-cx, -cy); } };
  };
  /** 两组机位插值（span 按比例）。 */
  P.blend = (a, b, k) => ({ cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), span: Math.exp(lerp(Math.log(a.span), Math.log(b.span), k)) });
  /** 机位序列：[[到达, 起步, 机位], …]，sineInOut。 */
  P.path = (moves, t) => { let v = moves[0][2]; for (let i = 1; i < moves.length; i++) { const [e, s0, to] = moves[i]; v = P.blend(v, to, wk.ease.sineInOut(wk.seg(t, s0, e))); } return v; };
  /** 圆角矩形插值（换位、滑入用）。 */
  P.lerpRect = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), r: lerp(a.r ?? 0, b.r ?? 0, k) });
  /** 只在圆角矩形里画。 */
  P.clip = (ctx, r, fn) => { ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, r.r || 0); ctx.clip(); fn(ctx); ctx.restore(); };

  // ---------- 城市底图（世界米） ----------
  /** 街区与楼的布局（按路网与种子生成一次）：返回 { blocks: [{x0,y0,x1,y1,park,bld:[[x,y,w,h],…], trees:[[x,y,r],…]}] }。 */
  const cityMemo = new Map();
  P.cityPlan = (sim, { seed = 3, parks = [] } = {}) => {
    const key = sim.xs.join(',') + '|' + sim.ys.join(',') + '|' + seed + '|' + parks.join(';');
    if (cityMemo.has(key)) return cityMemo.get(key);
    const [X0, Y0, X1, Y1] = sim.ext, r = wk.rng(seed), RW = 6;
    const xb = [X0 - 40, ...sim.xs, X1 + 40], yb = [Y0 - 40, ...sim.ys, Y1 + 40], blocks = [];
    for (let i = 0; i < yb.length - 1; i++) for (let j = 0; j < xb.length - 1; j++) {
      const b = { x0: xb[j] + (j ? RW : 0), y0: yb[i] + (i ? RW : 0), x1: xb[j + 1] - (j < xb.length - 2 ? RW : 0), y1: yb[i + 1] - (i < yb.length - 2 ? RW : 0), park: parks.some(([pi, pj]) => pi === i && pj === j), bld: [], trees: [] };
      const m = 5;
      if (b.park) {
        for (let k = 0; k < 40; k++) b.trees.push([lerp(b.x0 + m, b.x1 - m, r()), lerp(b.y0 + m, b.y1 - m, r()), 2.5 + r() * 2.5]);
      } else {
        // 沿四边排一圈楼，中间留院子
        const depth = 14 + r() * 6;
        for (let x = b.x0 + m; x < b.x1 - m - 8; ) { const w = Math.min(10 + r() * 22, b.x1 - m - x); b.bld.push([x, b.y0 + m, w - 1.5, depth * (0.7 + r() * 0.3)]); b.bld.push([x, b.y1 - m - depth * (0.7 + r() * 0.3), w - 1.5, depth * (0.7 + r() * 0.3)]); x += w; }
        for (let y = b.y0 + m + depth + 2; y < b.y1 - m - depth - 6; ) { const h = Math.min(10 + r() * 18, b.y1 - m - depth - 2 - y); b.bld.push([b.x0 + m, y, depth * (0.6 + r() * 0.3), h - 1.5]); b.bld.push([b.x1 - m - depth * (0.6 + r() * 0.3), y, depth * (0.6 + r() * 0.3), h - 1.5]); y += h; }
        for (let k = 0; k < 4; k++) b.trees.push([lerp(b.x0 + m + depth + 6, b.x1 - m - depth - 6, r()), lerp(b.y0 + m + depth + 6, b.y1 - m - depth - 6, r()), 2 + r() * 2]);
      }
      blocks.push(b);
    }
    const plan = { blocks };
    cityMemo.set(key, plan);
    return plan;
  };
  /** 底图：纸色底、街区、楼（带右下投影）、公园与树、道路、车道线、停车线。在 cam.apply 之后调用（世界米）。detail 0..1 控制车道线等细节（推近时加上）。 */
  P.city = (ctx, sim, plan, { detail = 0, px = 1 } = {}) => {
    const [X0, Y0, X1, Y1] = sim.ext;
    ctx.fillStyle = C.paper; ctx.fillRect(X0 - 400, Y0 - 400, X1 - X0 + 800, Y1 - Y0 + 800);
    for (const b of plan.blocks) {
      ctx.fillStyle = b.park ? C.park : C.block; ctx.beginPath(); ctx.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 3); ctx.fill();
      ctx.fillStyle = 'rgba(30,39,51,0.12)'; for (const [x, y, w, h] of b.bld) ctx.fillRect(x + 1.4, y + 1.4, w, h);
      for (const [x, y, w, h] of b.bld) { ctx.fillStyle = C.building; ctx.fillRect(x, y, w, h); ctx.fillStyle = C.buildingHi; ctx.fillRect(x + 0.6, y + 0.6, w - 1.2, Math.min(2, h * 0.2)); }
      for (const [x, y, rr] of b.trees) { ctx.fillStyle = 'rgba(30,39,51,0.06)'; ctx.beginPath(); ctx.arc(x + 0.8, y + 0.8, rr, 0, TAU); ctx.fill(); ctx.fillStyle = C.tree; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); }
      if (b.park) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(b.x0 + 4, b.y1 - 8); ctx.quadraticCurveTo((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2 - 10, b.x1 - 4, b.y0 + 10); ctx.stroke(); }
    }
    // 道路
    const RW = 12;
    ctx.fillStyle = C.curb;
    for (const y of sim.ys) ctx.fillRect(X0 - 400, y - RW / 2 - 0.5, X1 - X0 + 800, RW + 1);
    for (const x of sim.xs) ctx.fillRect(x - RW / 2 - 0.5, Y0 - 400, RW + 1, Y1 - Y0 + 800);
    ctx.fillStyle = C.road;
    for (const y of sim.ys) ctx.fillRect(X0 - 400, y - RW / 2, X1 - X0 + 800, RW);
    for (const x of sim.xs) ctx.fillRect(x - RW / 2, Y0 - 400, RW, Y1 - Y0 + 800);
    if (detail > 0) {
      ctx.save(); ctx.globalAlpha = detail; ctx.strokeStyle = C.laneMark; ctx.lineWidth = 0.35; ctx.setLineDash([3, 3]);
      for (const y of sim.ys) { ctx.beginPath(); ctx.moveTo(X0 - 400, y); ctx.lineTo(X1 + 400, y); ctx.stroke(); }
      for (const x of sim.xs) { ctx.beginPath(); ctx.moveTo(x, Y0 - 400); ctx.lineTo(x, Y1 + 400); ctx.stroke(); }
      ctx.setLineDash([]);
      // 停车线：每个进口一道白线
      ctx.fillStyle = '#FFFFFF';
      for (const ln of sim.lanes) for (const sp of ln.stops) { const [x, y, a] = sim.world(ln, sp + 0.4); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = 'rgba(150,156,150,0.9)'; ctx.fillRect(-0.25, -2, 0.5, 4); ctx.restore(); }
      // 斑马线
      ctx.fillStyle = 'rgba(200,205,197,0.9)';
      for (const x of sim.xs) for (const y of sim.ys) for (const [dx, dy, hz] of [[-RW / 2 - 2.2, 0, 0], [RW / 2 + 2.2, 0, 0], [0, -RW / 2 - 2.2, 1], [0, RW / 2 + 2.2, 1]]) for (let k = -RW / 2 + 1; k < RW / 2 - 0.5; k += 1.6) { if (hz) ctx.fillRect(x + k, y + dy - 1.2, 0.8, 2.4); else ctx.fillRect(x + dx - 1.2, y + k, 2.4, 0.8); }
      ctx.restore();
    }
  };
  /** 信号：每个路口四个进口的停车线画成短色条（绿 / 黄 / 红）。 */
  P.signals = (ctx, sim, t, { width = 1.2, alpha = 1 } = {}) => {
    ctx.save(); ctx.globalAlpha = alpha;
    for (const ln of sim.lanes) ln.stops.forEach((sp, c) => {
      const st = sim.signal(ln.inter[c][0], ln.inter[c][1], ln.axis, t), [x, y, a] = sim.world(ln, sp + 1.2);
      ctx.fillStyle = st === 'g' ? C.go : st === 'a' ? C.amber : C.stop;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillRect(-width / 2, -2.2, width, 4.4); ctx.restore();
    });
    ctx.restore();
  };
  /** 车速颜色：快 → 石板蓝，慢 → 橙，停 → 红。 */
  P.speedColor = (v, v0 = 13) => { const k = clamp(v / (v0 * 0.75)); return k > 0.55 ? C.car : k > 0.12 ? C.slow : C.idle; };
  /** 所有车：圆角小长方形，车头一道亮线；颜色按速度。big 时画车窗。 */
  P.cars = (ctx, sim, t, { big = 0, filter } = {}) => {
    const L = sim.LEN, W = 1.9;
    for (const ln of sim.lanes) for (let k = 0; k < ln.n; k++) {
      if (filter && !filter(ln, k)) continue;
      const { s, v } = sim.car(ln, k, t), [x, y, a] = sim.world(ln, s - L / 2);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      if (big > 0) { ctx.fillStyle = 'rgba(30,39,51,0.16)'; ctx.beginPath(); ctx.roundRect(-L / 2 + 0.4, -W / 2 + 0.4, L, W, 0.6); ctx.fill(); }
      ctx.fillStyle = P.speedColor(v); ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, 0.6); ctx.fill();
      if (big > 0) {
        ctx.globalAlpha = big; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(L * 0.12, -W * 0.36, L * 0.16, W * 0.72); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-L * 0.36, -W * 0.32, L * 0.12, W * 0.64);
        ctx.fillStyle = '#FFF4C8'; ctx.fillRect(L / 2 - 0.25, -W * 0.42, 0.25, 0.35); ctx.fillRect(L / 2 - 0.25, W * 0.07, 0.25, 0.35);
        if (v < 1.5) { ctx.fillStyle = '#FF6A5E'; ctx.fillRect(-L / 2, -W * 0.42, 0.25, 0.35); ctx.fillRect(-L / 2, W * 0.07, 0.25, 0.35); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  };

  // ---------- 小窗与界面（屏幕像素） ----------
  /**
   * 画中画小窗：圆角白窗、细边框、投影、标题栏（标题 + 副标题 + 「实时」红点），内容区裁切后调用 draw(ctx, body)。
   * k 0→1 从 from（屏幕矩形，缺省为自身缩小 16%）放大到位；rect.r 为圆角；bar 0..1 为标题栏高度比例（换位成主画面时收到 0）。
   * 返回内容区矩形 body。
   */
  P.window = (ctx, s, { rect, title, sub, k = 1, live = true, bar = 1, alpha = 1, from } = {}, draw) => {
    if (k <= 0) return null;
    const u = s.u, e = wk.ease.cubicOut(clamp(k));
    const f = from || { x: rect.x + rect.w * 0.08, y: rect.y + rect.h * 0.12, w: rect.w * 0.84, h: rect.h * 0.84, r: rect.r };
    const R = P.lerpRect(f, rect, e), rr = R.r ?? 14 * u, bk = bar === true ? 1 : bar === false ? 0 : clamp(bar), bh = 40 * u * bk;
    ctx.save(); ctx.globalAlpha = alpha * clamp(k * 2.5);
    ctx.shadowColor = 'rgba(20,30,45,0.22)'; ctx.shadowBlur = 28 * u; ctx.shadowOffsetY = 8 * u;
    ctx.fillStyle = C.win; ctx.beginPath(); ctx.roundRect(R.x, R.y, R.w, R.h, rr); ctx.fill();
    ctx.restore();
    const body = { x: R.x, y: R.y + bh, w: R.w, h: R.h - bh };
    ctx.save(); ctx.globalAlpha = alpha * clamp(k * 2.5);
    P.clip(ctx, { ...R, r: rr }, (g) => { g.save(); g.beginPath(); g.rect(body.x, body.y, body.w, body.h); g.clip(); draw && draw(g, body); g.restore(); });
    if (bk > 0) {
      ctx.globalAlpha = alpha * clamp(k * 2.5) * bk;
      ctx.fillStyle = C.line; ctx.fillRect(R.x, R.y + bh - 1 * u, R.w, 1 * u);
      let x = R.x + 16 * u;
      if (live) { ctx.fillStyle = C.stop; ctx.beginPath(); ctx.arc(x + 4 * u, R.y + bh / 2, 4.5 * u, 0, TAU); ctx.fill(); x += 16 * u; }
      const ta = alpha * clamp(k * 2.5) * bk;
      x += txt(ctx, title || '', x, R.y + bh / 2 + 1 * u, { size: 17 * u, weight: '700', color: C.ink, alpha: ta }) + 10 * u;
      if (sub) txt(ctx, sub, x, R.y + bh / 2 + 1 * u, { size: 15 * u, color: C.sub, alpha: ta });
      ctx.globalAlpha = alpha * clamp(k * 2.5);
    }
    ctx.strokeStyle = 'rgba(30,39,51,0.18)'; ctx.lineWidth = 1.2 * u; ctx.beginPath(); ctx.roundRect(R.x, R.y, R.w, R.h, rr); ctx.stroke();
    ctx.restore();
    return body;
  };
  /** 引线：从小窗最近的角拉到主画面上的点 p，端点一个小圆环。k 控制拉出进度。 */
  P.leader = (ctx, s, rect, p, { k = 1, color = C.accent } = {}) => {
    if (k <= 0) return;
    const u = s.u, corners = [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x, rect.y + rect.h], [rect.x + rect.w, rect.y + rect.h]];
    const a = corners.reduce((m, c) => (Math.hypot(c[0] - p[0], c[1] - p[1]) < Math.hypot(m[0] - p[0], m[1] - p[1]) ? c : m)), e = wk.ease.cubicInOut(clamp(k));
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.6 * u; ctx.setLineDash([6 * u, 4 * u]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], p[0], e), lerp(a[1], p[1], e)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(a[0], a[1], 3.5 * u, 0, TAU); ctx.fill();
    if (e > 0.95) { ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(p[0], p[1], 14 * u, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.15; ctx.beginPath(); ctx.arc(p[0], p[1], 14 * u, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
  /**
   * 曲线图：rect 内画坐标轴、网格与若干条曲线（data 为 [[t, v], …]），只画到 now；末端一个圆点与读数。
   * bands：[[t0, t1, color]] 时间轴下方的色带（如信号灯相位）。
   */
  P.chart = (ctx, s, rect, { series = [], t0, t1, y0 = 0, y1, now = Infinity, k = 1, yLabel, xLabel, bands = [], ticks = 4, pad } = {}) => {
    if (k <= 0) return;
    const u = s.u, pd = pad || { l: 46 * u, r: 18 * u, t: 16 * u, b: 34 * u };
    const x0 = rect.x + pd.l, x1 = rect.x + rect.w - pd.r, ya = rect.y + pd.t, yb = rect.y + rect.h - pd.b;
    const X = (t) => lerp(x0, x1, (t - t0) / (t1 - t0)), Y = (v) => lerp(yb, ya, (v - y0) / (y1 - y0));
    ctx.save(); ctx.globalAlpha = clamp(k);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1 * u;
    for (let i = 0; i <= ticks; i++) { const v = y0 + ((y1 - y0) * i) / ticks, y = Y(v); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); txt(ctx, String(Math.round(v)), x0 - 8 * u, y, { size: 13 * u, family: NUM, color: C.faint, align: 'right' }); }
    for (const [a, b, col] of bands) { const xa = Math.max(x0, X(a)), xb2 = Math.min(x1, X(b)); if (xb2 > xa) { ctx.fillStyle = col; ctx.fillRect(xa, yb + 6 * u, xb2 - xa, 5 * u); } }
    if (yLabel) txt(ctx, yLabel, x0, rect.y + pd.t - 4 * u, { size: 13 * u, color: C.sub, base: 'bottom' });
    if (xLabel) txt(ctx, xLabel, x1, yb + 22 * u, { size: 13 * u, color: C.faint, align: 'right' });
    ctx.restore();
    I_clipLine(ctx, { x: x0, y: ya - 8 * u, w: (Math.min(X(now), x1) - x0) * wk.ease.cubicOut(clamp(k)), h: yb - ya + 16 * u }, () => {
      for (const se of series) {
        ctx.save(); ctx.strokeStyle = se.color || C.accent; ctx.lineWidth = (se.width || 2.4) * u; ctx.lineJoin = 'round';
        if (se.fill) { ctx.fillStyle = se.fill; ctx.beginPath(); ctx.moveTo(X(se.data[0][0]), yb); se.data.forEach(([t, v]) => ctx.lineTo(X(t), Y(v))); ctx.lineTo(X(se.data[se.data.length - 1][0]), yb); ctx.closePath(); ctx.fill(); }
        ctx.beginPath(); se.data.forEach(([t, v], i) => (i ? ctx.lineTo(X(t), Y(v)) : ctx.moveTo(X(t), Y(v)))); ctx.stroke(); ctx.restore();
      }
    });
    // 末端点与读数
    if (now >= t0 && now <= t1 && k >= 1) for (const se of series) {
      if (se.dot === false) continue;
      let v = se.data[0][1]; for (const [t, vv] of se.data) { if (t > now) break; v = vv; }
      const x = X(now), y = Y(v);
      ctx.save(); ctx.fillStyle = se.color || C.accent; ctx.beginPath(); ctx.arc(x, y, 5 * u, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * u; ctx.stroke(); ctx.restore();
      if (se.unit) txt(ctx, `${Math.round(v)} ${se.unit}`, x - 10 * u, y - 16 * u, { size: 16 * u, family: NUM, weight: '700', color: se.color || C.accent, align: 'right' });
    }
    return { X, Y };
  };
  function I_clipLine(ctx, r, fn) { if (r.w <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); fn(); ctx.restore(); }

  /**
   * 时空图：横轴时间、纵轴离停车线的距离（米，向上为前方）；画一条车道上每辆车的轨迹（只画到 now），停车线处一条信号色带；
   * wave（[[t, d], …]）给出时画出起步波连线（k 控制）。
   */
  P.spacetime = (ctx, s, rect, sim, ln, c, { t0, t1, d0 = -90, d1 = 30, now, k = 1, wave, waveK = 0 } = {}) => {
    if (k <= 0) return;
    const u = s.u, pd = { l: 52 * u, r: 18 * u, t: 18 * u, b: 34 * u };
    const x0 = rect.x + pd.l, x1 = rect.x + rect.w - pd.r, ya = rect.y + pd.t, yb = rect.y + rect.h - pd.b;
    const X = (t) => lerp(x0, x1, (t - t0) / (t1 - t0)), Y = (d) => lerp(yb, ya, (d - d0) / (d1 - d0));
    ctx.save(); ctx.globalAlpha = clamp(k);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1 * u;
    for (let d = Math.ceil(d0 / 30) * 30; d <= d1; d += 30) { const y = Y(d); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); txt(ctx, `${-d}`, x0 - 8 * u, y, { size: 13 * u, family: NUM, color: C.faint, align: 'right' }); }
    // 停车线处的信号色带
    const [ii, jj] = ln.inter[c];
    for (let t = t0; t < t1; t += 0.25) { const st = sim.signal(ii, jj, ln.axis, t); ctx.fillStyle = st === 'g' ? C.go : st === 'a' ? C.amber : C.stop; ctx.fillRect(X(t), Y(0) - 2 * u, X(t + 0.25) - X(t) + 0.5, 4 * u); }
    txt(ctx, '停车线', x1, Y(0) - 12 * u, { size: 13 * u, color: C.sub, align: 'right' });
    txt(ctx, '离停车线（米）', x0, rect.y + pd.t - 6 * u, { size: 13 * u, color: C.sub, base: 'bottom' });
    txt(ctx, '时间 →', x1, yb + 22 * u, { size: 13 * u, color: C.faint, align: 'right' });
    ctx.restore();
    const tn = Math.min(now, t1);
    I_clipLine(ctx, { x: x0, y: ya, w: X(tn) - x0, h: yb - ya }, () => {
      ctx.save(); ctx.lineWidth = 1.6 * u; ctx.globalAlpha = clamp(k);
      for (let q = 0; q < ln.n; q++) {
        ctx.beginPath(); let pen = false, prev = null;
        for (let t = t0; t <= tn + 1e-6; t += 0.1) {
          const { s: ss } = sim.car(ln, q, t), d = sim.dist(ln, c, ss) * -1;
          const ok = d >= d0 - 5 && d <= d1 + 5 && (prev === null || Math.abs(d - prev) < 20);
          if (ok) { pen ? ctx.lineTo(X(t), Y(d)) : ctx.moveTo(X(t), Y(d)); pen = true; } else pen = false;
          prev = d;
        }
        ctx.strokeStyle = 'rgba(59,74,92,0.75)'; ctx.stroke();
      }
      ctx.restore();
    });
    if (wave && waveK > 0 && wave.length > 1) {
      const e = wk.ease.cubicOut(clamp(waveK)), pts = wave.map(([t, d]) => [X(t), Y(-d)]), n = Math.max(2, Math.ceil(pts.length * e));
      ctx.save(); ctx.strokeStyle = C.accent; ctx.lineWidth = 3 * u; ctx.lineCap = 'round';
      ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.fillStyle = C.accent; for (const [x, y] of pts.slice(0, n)) { ctx.beginPath(); ctx.arc(x, y, 4 * u, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    return { X, Y };
  };
  /** 小曲线卡：路口旁的迷你小窗，标题 + 一条排队曲线（data [[t,v],…]，只画到 now）+ 当前值。 */
  P.spark = (ctx, s, { x, y, w = 168, h = 92, title, data, t0, t1, y1 = 10, now, k = 1, color = C.accent, hot = 0 } = {}) => {
    if (k <= 0) return;
    const u = s.u, W = w * u, H = h * u, e = wk.ease.cubicOut(clamp(k)), R = { x, y: y + (1 - e) * 16 * u, w: W, h: H, r: 10 * u };
    ctx.save(); ctx.globalAlpha = e;
    ctx.shadowColor = 'rgba(20,30,45,0.18)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 5 * u; ctx.fillStyle = C.win; ctx.beginPath(); ctx.roundRect(R.x, R.y, R.w, R.h, R.r); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = hot ? K.rgba(C.accent, 0.8) : 'rgba(30,39,51,0.16)'; ctx.lineWidth = (hot ? 2 : 1.2) * u; ctx.stroke();
    txt(ctx, title, R.x + 12 * u, R.y + 17 * u, { size: 14 * u, weight: '700', color: C.ink });
    let v = data[0][1], vmax = 0; for (const [t, vv] of data) { if (t <= now) { v = vv; vmax = Math.max(vmax, vv); } }
    txt(ctx, `峰值 ${vmax}`, R.x + R.w - 12 * u, R.y + 17 * u, { size: 13 * u, family: NUM, color: C.sub, align: 'right' });
    const x0 = R.x + 12 * u, x1 = R.x + R.w - 12 * u, ya = R.y + 32 * u, yb = R.y + R.h - 12 * u, X = (t) => lerp(x0, x1, (t - t0) / (t1 - t0)), Y = (vv) => lerp(yb, ya, vv / y1);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1 * u; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.stroke();
    ctx.restore();
    I_clipLine(ctx, { x: x0 - 2 * u, y: ya - 4 * u, w: (Math.min(X(now), x1) - x0) * e + 4 * u, h: yb - ya + 8 * u }, () => {
      ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = K.rgba(color, 0.14); ctx.beginPath(); ctx.moveTo(X(data[0][0]), yb); data.forEach(([t, vv]) => ctx.lineTo(X(t), Y(Math.min(vv, y1)))); ctx.lineTo(X(data[data.length - 1][0]), yb); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2 * u; ctx.lineJoin = 'round'; ctx.beginPath(); data.forEach(([t, vv], i) => (i ? ctx.lineTo(X(t), Y(Math.min(vv, y1))) : ctx.moveTo(X(t), Y(Math.min(vv, y1))))); ctx.stroke(); ctx.restore();
    });
    return R;
  };
  /** 标题块：左上角大标题 + 小字说明，浅色半透明底。 */
  P.title = (ctx, s, { x, y, title, sub, k = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), tw = Math.max(P.measure(ctx, title, 34 * u, SANS, '700'), P.measure(ctx, sub || '', 17 * u, SANS)) + 44 * u;
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(x, y, tw, 98 * u, 14 * u); ctx.fill();
    ctx.fillStyle = C.accent; ctx.fillRect(x + 20 * u, y + 20 * u, 4 * u, 58 * u); ctx.restore();
    txt(ctx, title, x + 36 * u, y + 38 * u, { size: 34 * u, weight: '700', color: C.ink, alpha: e });
    if (sub) txt(ctx, sub, x + 36 * u, y + 72 * u, { size: 17 * u, color: C.sub, alpha: e });
  };
  P.measure = (ctx, str, size, family = SANS, weight = '') => { ctx.font = wk.font(family, Math.round(size), weight); return ctx.measureText(str).width; };
  /** 图例：车速三色与信号三色。 */
  P.legend = (ctx, s, { x, y, k = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), items = [[C.car, '行驶'], [C.slow, '减速'], [C.idle, '停车'], null, [C.go, '绿灯'], [C.stop, '红灯']];
    let w = 24 * u; for (const it of items) w += it ? P.measure(ctx, it[1], 15 * u) + 34 * u : 14 * u;
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(x, y, w, 40 * u, 10 * u); ctx.fill(); ctx.restore();
    let cx = x + 16 * u;
    for (const it of items) {
      if (!it) { ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = C.line; ctx.fillRect(cx, y + 10 * u, 1 * u, 20 * u); ctx.restore(); cx += 14 * u; continue; }
      ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = it[0]; ctx.beginPath(); ctx.roundRect(cx, y + 14 * u, 18 * u, 10 * u, 3 * u); ctx.fill(); ctx.restore();
      cx += 26 * u; cx += txt(ctx, it[1], cx, y + 20 * u, { size: 15 * u, color: C.sub, alpha: e }) + 8 * u;
    }
  };
  /** 模拟时钟：右上角「模拟时间 mm:ss · 倍速」。 */
  P.clock = (ctx, s, { x, y, t, speed = '1×', k = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, mm = String(Math.floor(t / 60)).padStart(2, '0'), ss = (t % 60).toFixed(1).padStart(4, '0'), str = `${mm}:${ss}`;
    const w = P.measure(ctx, str, 22 * u, NUM, '700') + P.measure(ctx, '模拟时间', 14 * u) + P.measure(ctx, speed, 14 * u, NUM) + 64 * u;
    ctx.save(); ctx.globalAlpha = clamp(k); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(x - w, y, w, 44 * u, 10 * u); ctx.fill(); ctx.restore();
    let cx = x - w + 16 * u;
    cx += txt(ctx, '模拟时间', cx, y + 22 * u, { size: 14 * u, color: C.sub, alpha: k }) + 10 * u;
    cx += txt(ctx, str, cx, y + 23 * u, { size: 22 * u, family: NUM, weight: '700', color: C.ink, alpha: k }) + 12 * u;
    txt(ctx, speed, cx, y + 23 * u, { size: 14 * u, family: NUM, weight: '700', color: C.accent, alpha: k });
  };
  /** 「示意」角标：深色小牌，固定在画面右上角，全片不撤。 */
  P.sample = (ctx, s, text = '示意') => {
    const u = s.u, w = 70 * u, h = 34 * u, x = s.W - 36 * u - w, y = 30 * u;
    ctx.save(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8 * u); ctx.fill(); ctx.restore();
    txt(ctx, text, x + w / 2, y + h / 2 + 1 * u, { size: 18 * u, weight: '700', color: '#FFFFFF', align: 'center' });
    return { x, y, w, h };
  };
  /** 屏幕上的标注牌：白底圆角小牌 + 一句话，可带一个指向点的短线。 */
  P.note = (ctx, s, { x, y, text, k = 1, color = C.ink, size = 18, align = 'left', point } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), w = P.measure(ctx, text, size * u, SANS, '700') + 28 * u, h = size * u * 2, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.save(); ctx.globalAlpha = e;
    if (point) { ctx.strokeStyle = color; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.moveTo(x0 + w / 2, y + h / 2); ctx.lineTo(point[0], point[1]); ctx.stroke(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(point[0], point[1], 4 * u, 0, TAU); ctx.fill(); }
    ctx.shadowColor = 'rgba(20,30,45,0.16)'; ctx.shadowBlur = 12 * u; ctx.shadowOffsetY = 4 * u;
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(x0, y + (1 - e) * 10 * u, w, h, h / 2); ctx.fill(); ctx.restore();
    txt(ctx, text, x0 + 14 * u, y + h / 2 + (1 - e) * 10 * u + 1 * u, { size: size * u, weight: '700', color, alpha: e });
  };
})();
