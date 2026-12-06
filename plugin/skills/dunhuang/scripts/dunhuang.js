/* 敦煌壁画 · 风格积木 —— 挂在 wk.dunhuang 下。依赖 wk.c2d（canvas2d）。
 * 壁画的画面：土墙上的矿物色，经年剥落、开裂、变色；飞天乘着飘带在云与散花间飞。
 * 先画墙，再画形象，最后整幅盖一层"岁月"（剥落斑块与裂纹），形象就像长在墙里。
 * 尺寸按 1080p 设计，传 u: s.u 换算。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = (wk.dunhuang = {});

  /** 土墙 + 矿物色（STYLE.md「2. 色彩」） */
  D.palette = {
    wall: '#D7B58A', // 泥墙
    wallDeep: '#B48558', // 墙面旧色
    red: '#A9452F', // 土红
    ochre: '#7A4329', // 赭（变色的肤色、深线）
    green: '#4F8B74', // 石绿
    lapis: '#2E5888', // 青金
    white: '#EBDCC1', // 粉白
    line: '#3A271D', // 墨线（已氧化）
    gold: '#C79E4B', // 金
    cave: '#0F0906', // 洞窟的暗
  };
  const P = D.palette;
  const TAU = Math.PI * 2;

  // ───────────── 墙 · 技法「泥墙」 ─────────────

  /** 泥墙底（缓存）：土黄、块状旧色、细砂。每帧第一句。 */
  D.wall = function (ctx, s, seed = 21) {
    const img = C.cached(`dh-wall:${s.W}x${s.H}:${seed}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.wall, seed, fibers: 0, grain: 0.1, mottle: 0.05 }), 0, 0);
      const n = wk.noise(seed + 1);
      const cell = Math.max(6, Math.round(w / 200));
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        const v = n.fbm2(x / (w * 0.25), y / (w * 0.25), 4);
        g.fillStyle = v > 0 ? C.rgba(P.wallDeep, v * 0.35) : C.rgba(P.white, -v * 0.2);
        g.fillRect(x, y, cell, cell);
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 岁月 · 技法「剥落」「裂纹」 ─────────────

  /**
   * 岁月层（缓存）：不规则的剥落斑块（露出泥墙）和细裂纹，盖在形象之上。每帧最后画（题字之前）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{amount?:number, seed?:number}} [o] amount 剥落多少（0..1）
   */
  D.age = function (ctx, s, o = {}) {
    const amount = o.amount ?? 1, seed = o.seed ?? 33;
    const img = C.cached(`dh-age:${s.W}x${s.H}:${seed}:${amount}`, s.W, s.H, (g, w, h) => {
      const r = wk.rng(seed), u = s.u;
      const n = wk.noise(seed);
      // 剥落斑块：噪声阈值得到的块状区域，用泥墙色盖上
      // 先在 1/4 分辨率上算，再平滑放大，斑块边缘才是不规则的软边而不是方块
      const q = 4, lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const lo = C.offscreen(lw, lh);
      const img = lo.ctx.createImageData(lw, lh);
      const wall = [1, 3, 5].map((i) => parseInt(P.wall.slice(i, i + 2), 16));
      const white = [1, 3, 5].map((i) => parseInt(P.white.slice(i, i + 2), 16));
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const v = n.fbm2((x * q) / (150 * u), (y * q) / (150 * u), 5);
        const th = 0.52 - 0.1 * amount;
        if (v > th) {
          const c = v > th + 0.12 ? white : wall, i = (y * lw + x) * 4;
          img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
          img.data[i + 3] = Math.min(200, (v - th) * 1800);
        }
      }
      lo.ctx.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lo.canvas, 0, 0, w, h);
      // 变暗的水渍
      for (let i = 0; i < 6; i++) {
        const x = r() * w, y = r() * h, rr = r.range(80, 220) * u;
        const gr = g.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, C.rgba(P.wallDeep, 0.18));
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      // 裂纹：随机折线，分叉
      g.strokeStyle = C.rgba(P.line, 0.35);
      g.lineWidth = 1.1 * u;
      const crack = (x, y, a, len, depth) => {
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 8; k++) {
          a += r.range(-0.5, 0.5);
          x += Math.cos(a) * len / 8;
          y += Math.sin(a) * len / 8;
          g.lineTo(x, y);
          if (depth < 2 && r() < 0.18) { g.stroke(); crack(x, y, a + r.range(-1, 1), len * 0.5, depth + 1); g.beginPath(); g.moveTo(x, y); }
        }
        g.stroke();
      };
      for (let i = 0; i < 14 * amount; i++) crack(r() * w, r() * h, r() * TAU, r.range(120, 320) * u, 0);
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 线与色 · 技法「铁线」「平涂」 ─────────────

  function shape(g, pts, { fill, line, width, smoothClose = true }) {
    const sm = smoothClose ? C.smoothPath([...pts, pts[0], pts[1]], 3).pts : pts;
    g.beginPath();
    sm.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); }
  }

  // ───────────── 飞天 · 技法「飞天」「飘带」 ─────────────

  /**
   * 飘带：一条细长的带子，从起点往后飘，越往后摆幅越大，按时间 t 起伏。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} spine 静止时的中线
   * @param {object} o
   * @param {number} o.width   起点宽度（像素）
   * @param {string} o.color
   * @param {number} o.t       时间（秒）
   * @param {number} o.amp     末端摆幅（像素）
   * @param {number} [o.phase=0]
   * @param {number} [o.u=1]
   */
  D.ribbon = function (g, spine, o) {
    const path = C.smoothPath(spine, 6);
    const n = path.pts.length;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1);
      const [x, y] = path.pts[i];
      const [x2, y2] = path.pts[Math.min(n - 1, i + 1)], [x1, y1] = path.pts[Math.max(0, i - 1)];
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d;
      const wave = Math.sin(q * 7 - o.t * 3.2 + (o.phase ?? 0)) * o.amp * q * q;
      const w = o.width * (1 - 0.75 * q) * (0.75 + 0.25 * Math.cos(q * 9 - o.t * 3.2));
      const cx = x + nx * wave, cy = y + ny * wave;
      L.push([cx + nx * w / 2, cy + ny * w / 2]);
      R.push([cx - nx * w / 2, cy - ny * w / 2]);
    }
    g.beginPath();
    [...L, ...R.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = o.color;
    g.fill();
    g.strokeStyle = P.line;
    g.lineWidth = 1.6 * (o.u ?? 1);
    g.stroke();
    // 带子中间一道粉白的翻折线
    g.beginPath();
    for (let i = 2; i < n - 2; i++) { const x = (L[i][0] + R[n - 1 - i][0]) / 2, y = (L[i][1] + R[n - 1 - i][1]) / 2; i === 2 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.strokeStyle = C.rgba(P.white, 0.55);
    g.lineWidth = 1.4 * (o.u ?? 1);
    g.stroke();
  };

  /**
   * 变宽的带状形（躯干、手臂、长裙）：沿平滑中线两侧按 widths 展开（widths 沿中线等分插值）。
   * @returns {{L:number[][], R:number[][]}} 两侧轮廓点，画衣褶用
   */
  function band(g, spine, widths, st) {
    const path = C.smoothPath(spine, 4), n = path.pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const f = (path.len[i] / (path.total || 1)) * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(f));
      const w = wk.lerp(widths[k], widths[k + 1], f - k) / 2;
      const [x, y] = path.pts[i], [x2, y2] = path.pts[Math.min(n - 1, i + 1)], [x1, y1] = path.pts[Math.max(0, i - 1)];
      const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
      L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]);
    }
    g.beginPath();
    [...L, ...R.slice().reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (st.fill) { g.fillStyle = st.fill; g.fill(); }
    if (st.line) { g.strokeStyle = st.line; g.lineWidth = st.width; g.lineJoin = 'round'; g.stroke(); }
    return { L, R };
  }

  /**
   * 一身飞天：侧身横飞（头朝左），身体成一道弯：胸口抬起、长裙向后上方飘；一手前伸托花、一手在身后上扬，
   * 高髻金冠、头光、项圈臂钏、斜披的青金帔帛，两条长飘带向后飘。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.S  胸口位置与尺度（S ≈ 头到腰的长度）
   * @param {number} [o.angle=0]   身体倾角（弧度）
   * @param {boolean} [o.flip=false] 头朝右
   * @param {number} [o.t=0]       时间（飘带与裙摆起伏）
   * @param {string} [o.ribbonA] @param {string} [o.ribbonB] 两条飘带的颜色
   * @param {string} [o.skirt]     长裙颜色（默认石绿）
   * @param {string} [o.wrap]      腰裙颜色（默认土红）
   * @param {number} [o.u=1]
   */
  D.apsara = function (ctx, o) {
    const S = o.S, u = o.u ?? 1, t = o.t ?? 0;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    if (o.flip) ctx.scale(-1, 1);
    const T = (px, py) => [px * S, py * S];
    const lw = 2.2 * u, ink = { line: P.line, width: lw };
    const sw = Math.sin(t * 2.4) * 0.05, arm = Math.sin(t * 1.6) * 0.02;
    const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * S, y * S, r * S, 0, TAU); ctx.fill(); };
    const stroke = (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S))); ctx.stroke(); };
    // 飘带（在身后）：一条从身后上扬的手里飘出，一条从前臂下绕过
    D.ribbon(ctx, [T(-0.6, -0.2), T(-0.44, -0.74 + arm), T(0.3, -1.0), T(1.2, -0.82), T(2.1, -1.0), T(2.9, -0.78), T(3.6, -0.95)], { width: 0.2 * S, color: o.ribbonA || P.red, t, amp: 0.33 * S, u });
    D.ribbon(ctx, [T(-0.8, 0.05), T(-0.3, 0.46), T(0.5, 0.62), T(1.4, 0.48), T(2.2, 0.66), T(2.9, 0.46), T(3.5, 0.6)], { width: 0.18 * S, color: o.ribbonB || P.lapis, t, amp: 0.3 * S, phase: 1.7, u });
    // 身后上扬的手臂
    dot(-0.45, -0.75 + arm, 0.042, P.ochre); ctx.strokeStyle = P.line; ctx.lineWidth = lw * 0.8; ctx.stroke();
    band(ctx, [T(-0.72, -0.12), T(-0.36, -0.36 + arm * 0.5), T(-0.44, -0.72 + arm)], [0.1 * S, 0.085 * S, 0.055 * S], { fill: P.ochre, ...ink, width: lw * 0.8 });
    stroke([[-0.47, -0.6 + arm], [-0.38, -0.61 + arm]], P.gold, 3.5 * u);
    // 头光
    ctx.fillStyle = '#93A986';
    ctx.strokeStyle = P.lapis;
    ctx.lineWidth = 0.05 * S;
    ctx.beginPath();
    ctx.arc(...T(-1.12, -0.3), 0.34 * S, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = P.red;
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.arc(...T(-1.12, -0.3), 0.27 * S, 0, TAU);
    ctx.stroke();
    // 裙的后摆
    band(ctx, [T(1.1, 0.02), T(1.7, -0.1 + sw * 1.4), T(2.2, -0.08 + sw * 2.6)], [0.24 * S, 0.17 * S, 0.02 * S], { fill: o.skirt || P.green, ...ink });
    // 长裙：从腰到向后上方飘起的裙尾
    const skirt = band(ctx, [T(-0.3, 0.06), T(0.1, 0.2), T(0.7, 0.16), T(1.3, -0.08 + sw), T(1.85, -0.4 + sw * 1.6), T(2.4, -0.5 + sw * 2.4)], [0.3 * S, 0.42 * S, 0.4 * S, 0.33 * S, 0.27 * S, 0.02 * S], { fill: o.skirt || P.green, ...ink });
    const n = skirt.L.length;
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 1.2 * u;
    for (const [f, a, b] of [[0.26, 0.2, 0.9], [0.52, 0.28, 0.82], [0.76, 0.2, 0.92]]) {
      ctx.beginPath();
      for (let i = Math.round(n * a); i < n * b; i++) { const x = wk.lerp(skirt.L[i][0], skirt.R[i][0], f), y = wk.lerp(skirt.L[i][1], skirt.R[i][1], f); i === Math.round(n * a) ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // 身躯、斜披的帔帛
    band(ctx, [T(-0.94, -0.11), T(-0.6, -0.02), T(-0.26, 0.07)], [0.25 * S, 0.3 * S, 0.25 * S], { fill: P.ochre, ...ink });
    band(ctx, [T(-0.86, -0.19), T(-0.62, -0.03), T(-0.4, 0.17)], [0.09 * S, 0.1 * S, 0.09 * S], { fill: o.ribbonB || P.lapis, ...ink, width: lw * 0.7 });
    // 腰裙与金腰带
    const wrap = band(ctx, [T(-0.32, 0.05), T(0.0, 0.17), T(0.36, 0.21)], [0.31 * S, 0.44 * S, 0.43 * S], { fill: o.wrap || P.red, ...ink });
    ctx.strokeStyle = P.gold; ctx.lineWidth = 5 * u; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(...wrap.L[1]); ctx.lineTo(...wrap.R[1]); ctx.stroke();
    ctx.strokeStyle = P.white; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(...wrap.L[wrap.L.length - 3]); ctx.lineTo(...wrap.R[wrap.R.length - 3]); ctx.stroke();
    // 颈、项圈
    band(ctx, [T(-0.93, -0.12), T(-1.04, -0.2)], [0.1 * S, 0.1 * S], { fill: P.ochre, ...ink, width: lw * 0.8 });
    ctx.strokeStyle = P.gold; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...T(-0.95, -0.22)); ctx.quadraticCurveTo(...T(-0.8, -0.1), ...T(-0.9, 0.05)); ctx.stroke();
    dot(-0.83, -0.08, 0.022, P.red);
    // 头：脸、耳、发、高髻、金冠
    ctx.save();
    ctx.translate(...T(-1.12, -0.3));
    ctx.rotate(-0.22);
    ctx.fillStyle = P.ochre; ctx.strokeStyle = P.line; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(0, 0, 0.15 * S, 0.185 * S, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.line;
    ctx.beginPath(); ctx.ellipse(0.02 * S, -0.02 * S, 0.158 * S, 0.19 * S, 0, -Math.PI * 0.98, -Math.PI * 0.02); ctx.quadraticCurveTo(0.09 * S, -0.1 * S, 0.0, -0.11 * S); ctx.quadraticCurveTo(-0.08 * S, -0.12 * S, -0.138 * S, -0.03 * S); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.17 * S, 0.02 * S, 0.035 * S, 0.11 * S, 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-0.02 * S, -0.27 * S, 0.075 * S, 0, TAU); ctx.arc(0.08 * S, -0.25 * S, 0.062 * S, 0, TAU); ctx.fill();
    ctx.strokeStyle = P.gold; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.11 * S, -0.165 * S); ctx.quadraticCurveTo(0.02 * S, -0.22 * S, 0.14 * S, -0.15 * S); ctx.stroke();
    for (const [x, y] of [[-0.05, -0.215], [0.03, -0.225], [0.1, -0.2]]) { ctx.fillStyle = P.red; ctx.beginPath(); ctx.arc(x * S, y * S, 0.018 * S, 0, TAU); ctx.fill(); }
    ctx.fillStyle = P.ochre; ctx.strokeStyle = P.line; ctx.lineWidth = lw * 0.7;
    ctx.beginPath(); ctx.ellipse(0.115 * S, 0.02 * S, 0.028 * S, 0.05 * S, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.gold; ctx.beginPath(); ctx.arc(0.115 * S, 0.085 * S, 0.02 * S, 0, TAU); ctx.fill();
    // 五官：肤色氧化变深后，留下来的是墨线的细眉和粉白提过的眼、鼻梁、下颏
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.5 * u; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.115 * S, -0.035 * S); ctx.quadraticCurveTo(-0.085 * S, -0.06 * S, -0.05 * S, -0.04 * S);
    ctx.moveTo(-0.01 * S, -0.04 * S); ctx.quadraticCurveTo(0.03 * S, -0.06 * S, 0.065 * S, -0.035 * S);
    ctx.stroke();
    ctx.strokeStyle = P.white; ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.moveTo(-0.105 * S, 0.01 * S); ctx.quadraticCurveTo(-0.08 * S, 0.026 * S, -0.055 * S, 0.01 * S);
    ctx.moveTo(-0.005 * S, 0.01 * S); ctx.quadraticCurveTo(0.025 * S, 0.026 * S, 0.055 * S, 0.01 * S);
    ctx.moveTo(-0.03 * S, -0.02 * S); ctx.lineTo(-0.036 * S, 0.06 * S);
    ctx.moveTo(-0.06 * S, 0.145 * S); ctx.quadraticCurveTo(-0.03 * S, 0.16 * S, 0.0, 0.145 * S);
    ctx.stroke();
    ctx.fillStyle = P.red; ctx.strokeStyle = P.line; ctx.lineWidth = 1 * u;
    ctx.beginPath(); ctx.ellipse(-0.035 * S, 0.104 * S, 0.028 * S, 0.013 * S, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    // 前伸托花的手臂、臂钏、手里的花
    dot(-1.53, 0.08 + arm, 0.042, P.ochre); ctx.strokeStyle = P.line; ctx.lineWidth = lw * 0.8; ctx.stroke();
    band(ctx, [T(-0.86, -0.02), T(-1.15, 0.2 + arm), T(-1.5, 0.1 + arm)], [0.1 * S, 0.085 * S, 0.055 * S], { fill: P.ochre, ...ink, width: lw * 0.8 });
    stroke([[-0.96, 0.02], [-1.02, 0.11]], P.gold, 3.5 * u);
    stroke([[-1.4, 0.09 + arm], [-1.38, 0.17 + arm]], P.gold, 3.5 * u);
    D.flower(ctx, ...T(-1.62, 0.0 + arm), 0.13 * S, t * 0.3, P.red, u);
    ctx.restore();
  };

  // ───────────── 云与花 · 技法「卷云」「散花」 ─────────────

  /** 一朵小花（五瓣），用于散花。 */
  D.flower = function (ctx, x, y, r, rot, color, u = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 1 * u;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.5, r * 0.3, a, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = P.gold;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  /**
   * 散花：一片区域里的花瓣缓缓飘落、转动（位置是 t 的纯函数，循环下落）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, n?:number, t:number, alpha?:number, u?:number, seed?:number}} o
   */
  D.petals = function (ctx, o) {
    const r = wk.rng(o.seed ?? 8), u = o.u ?? 1, n = o.n ?? 16;
    const colors = [P.red, P.white, P.lapis, P.green];
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    for (let i = 0; i < n; i++) {
      const x0 = r(), speed = r.range(0.04, 0.08), ph = r(), size = r.range(9, 16) * u, c = colors[i % colors.length];
      const q = (ph + o.t * speed) % 1;
      const x = o.x + (x0 + Math.sin(q * TAU + i) * 0.03) * o.w;
      const y = o.y + q * o.h;
      ctx.globalAlpha = (o.alpha ?? 1) * Math.min(1, q * 6, (1 - q) * 6);
      D.flower(ctx, x, y, size, o.t * (0.6 + i * 0.05) + i, c, u);
    }
    ctx.restore();
  };

  /**
   * 卷云：一团几层色带的如意卷云（石绿、青金、粉白相间），云尾拖向一侧。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, S:number, flip?:boolean, drift?:number, u?:number}} o
   */
  D.cloud = function (ctx, o) {
    const S = o.S, u = o.u ?? 1, f = o.flip ? -1 : 1, dx = o.drift ?? 0;
    const bands = [[1, P.green], [0.75, P.lapis], [0.5, P.white]];
    for (const [k, c] of bands) {
      ctx.fillStyle = c;
      ctx.strokeStyle = P.line;
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      for (const [cx, cy, rr] of [[0, 0, 0.5], [0.6 * f, -0.2, 0.38], [-0.55 * f, 0.05, 0.36]]) {
        ctx.moveTo(o.x + dx + cx * S + rr * k * S, o.y + cy * S);
        ctx.arc(o.x + dx + cx * S, o.y + cy * S, rr * k * S, 0, TAU);
      }
      ctx.fill();
      ctx.stroke();
    }
    // 云尾
    ctx.strokeStyle = P.green;
    ctx.lineWidth = 0.16 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(o.x + dx - 0.7 * S * f, o.y + 0.25 * S);
    ctx.quadraticCurveTo(o.x + dx - 1.5 * S * f, o.y + 0.55 * S, o.x + dx - 2.3 * S * f, o.y + 0.3 * S);
    ctx.stroke();
  };

  // ───────────── 边饰与榜题 · 技法「卷草边」「榜题」 ─────────────

  /** 卷草纹边饰带：上下两道色线，中间连续的卷草（S 形卷叶）。 */
  D.border = function (ctx, { x, y, w, h, u = 1 }) {
    ctx.save();
    ctx.fillStyle = P.red;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = P.lapis;
    ctx.fillRect(x, y, w, h * 0.12);
    ctx.fillRect(x, y + h * 0.88, w, h * 0.12);
    const n = Math.round(w / (h * 1.6));
    const step = w / n;
    ctx.strokeStyle = P.white;
    ctx.lineWidth = 3 * u;
    ctx.fillStyle = P.green;
    for (let i = 0; i < n; i++) {
      const cx = x + (i + 0.5) * step, cy = y + h / 2;
      ctx.beginPath();
      ctx.moveTo(cx - step / 2, cy);
      ctx.bezierCurveTo(cx - step / 4, cy - h * 0.35, cx + step / 4, cy + h * 0.35, cx + step / 2, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy - h * 0.12 * (i % 2 ? -1 : 1), h * 0.16, h * 0.09, i % 2 ? 0.6 : -0.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 榜题：一条竖长的浅色题框，里面竖排墨字，逐字显现。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, size:number, text:string, progress?:number, u?:number}} o x 为框中心、y 为框顶
   */
  D.cartouche = function (ctx, o) {
    const chars = [...o.text], u = o.u ?? 1, pr = o.progress ?? 1;
    const w = o.size * 1.5, h = o.size * (chars.length * 1.15 + 0.6);
    const kb = wk.seg(pr, 0, 0.3);
    if (kb <= 0) return;
    ctx.save();
    ctx.globalAlpha = wk.ease.sineInOut(kb);
    ctx.fillStyle = P.white;
    ctx.fillRect(o.x - w / 2, o.y, w, h * kb);
    ctx.strokeStyle = P.red;
    ctx.lineWidth = 4 * u;
    ctx.strokeRect(o.x - w / 2, o.y, w, h * kb);
    ctx.restore();
    ctx.save();
    ctx.font = wk.font('Ma Shan Zheng', Math.round(o.size));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = P.line;
    chars.forEach((ch, i) => {
      const k = wk.stagger(wk.seg(pr, 0.3, 1), i, chars.length, 0, 1, 0.5);
      if (k <= 0) return;
      ctx.globalAlpha = wk.ease.sineInOut(k);
      ctx.fillText(ch, o.x, o.y + o.size * (0.3 + i * 1.15));
    });
    ctx.restore();
  };

  // ───────────── 洞窟之光 · 技法「灯照」 ─────────────

  /**
   * 洞窟的暗与一圈灯光：灯光圈里看得见壁画，圈外沉入暗色。open 0→1 时光圈扩大到整幅照亮。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{x:number, y:number, r:number, open?:number}} o
   */
  D.lamp = function (ctx, s, o) {
    const open = wk.clamp(o.open ?? 0);
    if (open >= 1) return;
    const R = wk.lerp(o.r, Math.hypot(s.W, s.H), wk.ease.sineInOut(open));
    const g = ctx.createRadialGradient(o.x, o.y, R * 0.35, o.x, o.y, R);
    g.addColorStop(0, 'rgba(15,9,6,0)');
    g.addColorStop(1, C.rgba(P.cave, 0.94 * (1 - open)));
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.restore();
  };

  /** 以画内点为中心放大取景，用法同 wk.gongbi.view。 */
  D.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
})();
