/* 工笔重彩 · 风格积木 —— 挂在 wk.gongbi 下。依赖 wk.c2d（canvas2d）。
 * 工笔的画面靠两件事成立：粗细几乎不变的细线（勾线），和一层层由深到浅的设色（分染、罩染）。
 * 这里把这两件事做成函数，镜头只管"画到哪一步"。尺寸按 1080p 设计，传 u: s.u 换算。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const G = (wk.gongbi = {});

  /** 绢底 + 矿物色（STYLE.md「2. 色彩」） */
  G.palette = {
    silk: '#D9C7A0', // 熟绢
    silkDeep: '#B89B6A', // 绢边旧色
    ink: '#2A211B', // 勾线墨
    rouge: '#8E2A2E', // 胭脂（花的勾线与深染）
    cinnabar: '#B8352B', // 朱砂
    pink: '#E7B3A6', // 淡胭脂
    azurite: '#2F5F8A', // 石青
    malachite: '#3F7F63', // 石绿
    malachiteDeep: '#24513F', // 深石绿（叶脉一侧的分染）
    ochre: '#8C5A33', // 赭石
    gamboge: '#D6A23A', // 藤黄
    white: '#F1EADB', // 白粉（提白）
    gold: '#B8913E', // 泥金
  };
  const P = G.palette;

  // ───────────── 绢底 · 技法「绢底」 ─────────────

  /**
   * 铺熟绢（缓存）：暖黄底 + 经纬细纹 + 低频旧色 + 四边略深。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number} [seed=7]
   */
  G.silk = function (ctx, s, seed = 7) {
    const img = C.cached(`gongbi-silk:${s.W}x${s.H}:${seed}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.silk;
      g.fillRect(0, 0, w, h);
      const n = wk.noise(seed);
      // 低频旧色：块状深浅
      const cell = Math.max(6, Math.round(w / 160));
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const v = n.fbm2(x / (w * 0.35), y / (w * 0.35), 3);
          g.fillStyle = v > 0 ? C.rgba(P.silkDeep, v * 0.18) : C.rgba(P.white, -v * 0.12);
          g.fillRect(x, y, cell, cell);
        }
      }
      // 经纬：极细的横竖线
      const step = Math.max(2, Math.round(3 * (s.u || 1)));
      g.lineWidth = 1;
      for (let y = 0; y < h; y += step) {
        g.strokeStyle = C.rgba(P.silkDeep, 0.05 + 0.04 * ((y / step) % 2));
        g.beginPath();
        g.moveTo(0, y + 0.5);
        g.lineTo(w, y + 0.5);
        g.stroke();
      }
      for (let x = 0; x < w; x += step) {
        g.strokeStyle = C.rgba(P.white, 0.05);
        g.beginPath();
        g.moveTo(x + 0.5, 0);
        g.lineTo(x + 0.5, h);
        g.stroke();
      }
      // 四边旧色
      const grad = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, C.rgba(P.silkDeep, 0.45));
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 勾线 · 技法「勾线」 ─────────────

  /**
   * 铁线描：粗细几乎不变的细线，起笔、收笔略收，按 progress 从头画到尾。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 控制点（会被平滑）
   * @param {object} [o]
   * @param {number} [o.width=2.2] 线宽（像素，已乘 u）
   * @param {string} [o.color]     默认勾线墨
   * @param {number} [o.alpha=0.92]
   * @param {number} [o.progress=1]
   * @param {boolean} [o.closed=false] 闭合路径（首尾相接）
   */
  G.line = function (ctx, pts, o = {}) {
    const pr = o.progress ?? 1;
    if (pr <= 0 || pts.length < 2) return;
    const src = o.closed ? [...pts, pts[0], pts[1]] : pts;
    const path = C.smoothPath(src, 1.5);
    const total = o.closed ? path.len[path.len.length - 1] * ((pts.length) / (pts.length + 1)) : path.total;
    const end = total * pr;
    const w = o.width ?? 2.2;
    ctx.save();
    ctx.strokeStyle = C.rgba(o.color || P.ink, o.alpha ?? 0.92);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 分三段画：起笔、行笔、收笔（中段一次 stroke，两端按长度渐细）
    const tip = Math.min(total * 0.12, 18 * w);
    const seg = (a, b, width) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < path.pts.length; i++) {
        const l = path.len[i];
        if (l < a) continue;
        if (l > b) break;
        const [x, y] = path.pts[i];
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    const STEPS = 4;
    for (let k = 0; k < STEPS; k++) {
      const a = (tip * k) / STEPS, b = (tip * (k + 1)) / STEPS;
      if (a >= end) break;
      seg(a, Math.min(b, end), w * (0.45 + (0.55 * (k + 1)) / STEPS));
    }
    if (end > tip) seg(tip, Math.max(tip, Math.min(end, total - tip)), w);
    if (!o.closed && end > total - tip) {
      for (let k = 0; k < STEPS; k++) {
        const a = total - tip + (tip * k) / STEPS, b = total - tip + (tip * (k + 1)) / STEPS;
        if (a >= end) break;
        seg(a, Math.min(b, end), w * (1 - (0.55 * (k + 1)) / STEPS));
      }
    } else if (o.closed && end > total - tip) seg(total - tip, end, w);
    ctx.restore();
  };

  // ───────────── 设色 · 技法「分染」「罩染」「提白」 ─────────────

  function pathOf(pts) {
    const p = new Path2D();
    const sm = C.smoothPath([...pts, pts[0], pts[1]], 3).pts;
    sm.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  }

  /**
   * 设色：在闭合形内先罩一层平色（罩染），再从 from 点向外由深到浅分染，最后沿边提白。
   * progress 0→1 是"一遍遍染上去"：颜色由透明变到足色。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 闭合形的控制点
   * @param {object} o
   * @param {string} o.base       罩染的平色
   * @param {string} o.deep       分染的深色
   * @param {number[]} o.from     分染的深处 [x, y]
   * @param {number} o.reach      分染的半径（像素）：从深到浅的距离
   * @param {number} [o.progress=1]
   * @param {number} [o.white=0]  提白强度 0..1（花瓣边缘一圈白粉）
   * @param {number} [o.u=1]
   */
  G.tint = function (ctx, pts, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u ?? 1;
    const path = pathOf(pts);
    ctx.save();
    ctx.clip(path);
    // 罩染：平色，随遍数加深
    ctx.globalAlpha = 0.25 + 0.6 * wk.ease.sineInOut(wk.seg(pr, 0, 0.6));
    ctx.fillStyle = o.base;
    ctx.fill(path);
    // 分染：深处足色，向外渐淡
    const k = wk.ease.sineInOut(wk.seg(pr, 0.25, 1));
    if (k > 0) {
      const [fx, fy] = o.from;
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, o.reach);
      g.addColorStop(0, C.rgba(o.deep, 0.95 * k));
      g.addColorStop(0.45, C.rgba(o.deep, 0.55 * k));
      g.addColorStop(1, C.rgba(o.deep, 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fill(path);
    }
    // 提白：边内一圈柔白
    const wh = (o.white ?? 0) * wk.seg(pr, 0.6, 1);
    if (wh > 0) {
      ctx.globalAlpha = wh * 0.7;
      ctx.strokeStyle = P.white;
      ctx.lineWidth = 9 * u;
      ctx.filter = `blur(${3 * u}px)`;
      ctx.stroke(path);
      ctx.filter = 'none';
    }
    ctx.restore();
  };

  // ───────────── 花：牡丹 · 技法「牡丹」 ─────────────

  /**
   * 牡丹的花瓣几何（纯函数，同参同结果）。从外层到内层排列，画的时候先外后内。
   * @returns {{pts:number[][], from:number[], reach:number, layer:number}[]}
   */
  G.peonyPetals = function ({ x, y, r, tilt = 0.78, seed = 3 }) {
    const rnd = wk.rng(seed);
    const out = [];
    const layers = [7, 6, 5, 4];
    layers.forEach((n, L) => {
      const len = r * (1 - L * 0.2);
      const off = rnd.range(0, Math.PI * 2);
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2 + rnd.range(-0.12, 0.12);
        const width = ((Math.PI * 2) / n) * (0.75 + 0.15 * L) * len;
        const bumps = 3 + (rnd() < 0.5 ? 1 : 0);
        const local = [];
        local.push([len * 0.12, -width * 0.12]);
        local.push([len * 0.55, -width * 0.5]);
        for (let b = 0; b <= bumps * 2; b++) {
          const q = b / (bumps * 2);
          const ang = (q - 0.5) * 1.6;
          const rr = len * (b % 2 ? 0.9 : 1) * rnd.range(0.95, 1.03);
          local.push([Math.cos(ang) * rr * 0.92 + len * 0.08, Math.sin(ang) * width * 0.62]);
        }
        local.push([len * 0.55, width * 0.5]);
        local.push([len * 0.12, width * 0.12]);
        const ca = Math.cos(a), sa = Math.sin(a);
        const pts = local.map(([px, py]) => [x + (px * ca - py * sa), y + (px * sa + py * ca) * tilt - L * r * 0.06]);
        out.push({ pts, from: [x, y - L * r * 0.06], reach: len * 1.05, layer: L });
      }
    });
    return out;
  };

  /**
   * 一朵牡丹：先勾线（line），再设色（color）。花心几笔泥金点蕊。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.r  花心与花冠半径
   * @param {number} [o.line=1]   勾线进度
   * @param {number} [o.color=1]  设色进度
   * @param {'rouge'|'white'} [o.kind='rouge'] 胭脂牡丹 / 白牡丹
   * @param {number} [o.u=1] @param {number} [o.seed=3]
   */
  G.peony = function (ctx, o) {
    const u = o.u ?? 1;
    const petals = G.peonyPetals(o);
    const white = o.kind === 'white';
    const base = white ? P.white : P.pink;
    const deep = white ? P.pink : P.rouge;
    const lineColor = white ? P.ochre : P.rouge;
    const color = o.color ?? 1, line = o.line ?? 1;
    petals.forEach((pt, i) => {
      const kc = wk.stagger(color, i, petals.length, 0, 1, 0.85);
      const kl = wk.stagger(line, i, petals.length, 0, 1, 0.6);
      // 白描阶段：里层花瓣用绢色"遮"住外层的线，像打了一层底
      if (kl > 0) {
        ctx.save();
        ctx.globalAlpha = wk.seg(kl, 0, 0.3);
        ctx.fillStyle = P.silk;
        ctx.fill(pathOf(pt.pts));
        ctx.restore();
      }
      G.tint(ctx, pt.pts, { base, deep, from: pt.from, reach: pt.reach, progress: kc, white: 0.8, u });
      G.line(ctx, pt.pts, { width: 1.8 * u, color: lineColor, progress: kl, closed: true, alpha: 0.85 });
    });
    // 花蕊：泥金细点
    const ks = wk.seg(color, 0.75, 1);
    if (ks > 0) {
      const r = wk.rng((o.seed ?? 3) + 99);
      ctx.save();
      ctx.globalAlpha = ks;
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * o.r * 0.16;
        ctx.fillStyle = i % 3 ? P.gamboge : P.gold;
        ctx.beginPath();
        ctx.arc(o.x + Math.cos(a) * d, o.y - o.r * 0.2 + Math.sin(a) * d * 0.7, (1.6 + r() * 1.6) * u, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // ───────────── 叶 · 技法「叶」 ─────────────

  /** 叶片几何：叶基 (x,y)，朝 angle 方向长 len。返回 { pts, base, tip }。 */
  G.leafShape = function ({ x, y, len, angle, width = 0.36, bend = 0.15 }) {
    const pts = [];
    const N = 8;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const at = (q, side) => {
      const along = q * len;
      const half = Math.sin(Math.PI * Math.pow(q, 0.8)) * len * width * 0.5;
      const sag = Math.sin(Math.PI * q) * len * bend;
      const px = along, py = side * half + sag;
      return [x + px * ca - py * sa, y + px * sa + py * ca];
    };
    for (let i = 0; i <= N; i++) pts.push(at(i / N, -1));
    for (let i = N - 1; i >= 1; i--) pts.push(at(i / N, 1));
    const vein = [];
    for (let i = 0; i <= 6; i++) vein.push(at(i / 6, 0));
    return { pts, vein, base: [x, y], tip: at(1, 0) };
  };

  /**
   * 一片叶：石绿罩染，叶脉一侧深石绿分染，勾轮廓与叶脉。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} o 同 leafShape，另加 line / color 进度与 u
   */
  G.leaf = function (ctx, o) {
    const u = o.u ?? 1;
    const sh = G.leafShape(o);
    G.tint(ctx, sh.pts, { base: P.malachite, deep: P.malachiteDeep, from: sh.base, reach: o.len * 0.9, progress: o.color ?? 1, u });
    G.line(ctx, sh.pts, { width: 1.7 * u, color: P.ink, progress: o.line ?? 1, closed: true, alpha: 0.8 });
    G.line(ctx, sh.vein, { width: 1.2 * u, color: P.malachiteDeep, progress: wk.seg(o.line ?? 1, 0.4, 1), alpha: 0.9 });
  };

  // ───────────── 枝 · 技法「枝」 ─────────────

  /**
   * 枝干：赭墨双勾（两条平行细线）+ 赭石平涂，节处几点苔。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 枝的中线
   * @param {object} o
   * @param {number} o.width 枝粗（像素，已乘 u），沿枝渐细
   * @param {number} [o.line=1] @param {number} [o.color=1] @param {number} [o.u=1]
   */
  G.branch = function (ctx, pts, o) {
    const u = o.u ?? 1;
    const sm = C.smoothPath(pts, 4);
    const n = sm.pts.length;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const [x, y] = sm.pts[i];
      const [x2, y2] = sm.pts[Math.min(n - 1, i + 1)];
      const [x1, y1] = sm.pts[Math.max(0, i - 1)];
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const w = (o.width / 2) * (1 - 0.6 * (i / (n - 1)));
      L.push([x - (dy / d) * w, y + (dx / d) * w]);
      R.push([x + (dy / d) * w, y - (dx / d) * w]);
    }
    const kc = o.color ?? 1;
    if (kc > 0) {
      const body = [...L, ...R.slice().reverse()];
      ctx.save();
      ctx.globalAlpha = 0.85 * wk.ease.sineInOut(kc);
      const p = new Path2D();
      body.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
      ctx.fillStyle = P.ochre;
      ctx.fill(p);
      ctx.clip(p);
      ctx.strokeStyle = C.rgba(P.ink, 0.35);
      ctx.lineWidth = o.width * 0.35;
      ctx.filter = `blur(${2 * u}px)`;
      ctx.beginPath();
      R.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.restore();
    }
    const kl = o.line ?? 1;
    G.line(ctx, L.filter((_, i) => i % 3 === 0), { width: 1.8 * u, progress: kl, alpha: 0.85 });
    G.line(ctx, R.filter((_, i) => i % 3 === 0), { width: 1.8 * u, progress: kl, alpha: 0.85 });
    // 苔点
    const km = wk.seg(kc, 0.6, 1);
    if (km > 0) {
      const r = wk.rng(n * 7 + 3);
      ctx.save();
      ctx.globalAlpha = km * 0.9;
      for (let i = 0; i < 9; i++) {
        const [x, y] = L[Math.floor(r.range(0.1, 0.8) * n)];
        ctx.fillStyle = i % 2 ? P.malachiteDeep : P.ink;
        ctx.beginPath();
        ctx.ellipse(x, y, (2 + r() * 2.5) * u, (1.5 + r() * 1.5) * u, r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // ───────────── 禽鸟 · 技法「禽鸟」 ─────────────

  /**
   * 一只栖枝的小鸟（侧身向左），石青头背、白粉胸腹、赭石翅，丝毛细线。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} o
   * @param {number} o.x @param {number} o.y  脚爪落点
   * @param {number} [o.size=1]  1 ≈ 体长 220px@1080p
   * @param {number} [o.flip=false] 朝右
   * @param {number} [o.head=0]  头部转动（弧度，小幅）
   * @param {number} [o.line=1] @param {number} [o.color=1] @param {number} [o.u=1]
   */
  G.bird = function (ctx, o) {
    const u = (o.u ?? 1) * (o.size ?? 1);
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.flip) ctx.scale(-1, 1);
    const S = (pts) => pts.map(([x, y]) => [x * u, y * u]);
    const body = S([[-40, -60], [-10, -78], [30, -74], [62, -52], [70, -30], [50, -12], [10, -6], [-28, -16], [-48, -36]]);
    const tail = S([[56, -36], [120, -14], [150, 0], [126, -2], [62, -20]]);
    const wing = S([[-6, -66], [30, -68], [66, -46], [92, -28], [48, -26], [8, -38]]);
    const belly = S([[-44, -40], [-28, -22], [6, -10], [36, -14], [20, -34], [-14, -44]]);
    const lc = o.line ?? 1, cc = o.color ?? 1;
    const parts = [
      { pts: tail, base: P.azurite, deep: P.ink, from: tail[0], reach: 90 * u },
      { pts: body, base: P.azurite, deep: '#1E3C59', from: body[1], reach: 90 * u },
      { pts: belly, base: P.white, deep: P.gamboge, from: belly[0], reach: 70 * u },
      { pts: wing, base: P.ochre, deep: P.ink, from: wing[0], reach: 110 * u },
    ];
    parts.forEach((p, i) => {
      G.tint(ctx, p.pts, { base: p.base, deep: p.deep, from: p.from, reach: p.reach, progress: wk.stagger(cc, i, parts.length, 0, 1, 0.6), white: i === 2 ? 0.5 : 0, u });
      G.line(ctx, p.pts, { width: 1.6 * u, progress: wk.stagger(lc, i, parts.length, 0, 0.85, 0.5), closed: true, alpha: 0.85 });
    });
    // 头：可小幅转动
    ctx.save();
    ctx.translate(-34 * u, -62 * u);
    ctx.rotate(o.head ?? 0);
    const head = S([[-24, -2], [-16, -22], [4, -26], [18, -12], [14, 6], [-6, 10]]);
    G.tint(ctx, head, { base: P.azurite, deep: '#1E3C59', from: head[2], reach: 30 * u, progress: cc, u });
    G.line(ctx, head, { width: 1.6 * u, progress: wk.seg(lc, 0.1, 0.6), closed: true, alpha: 0.85 });
    const kb = wk.seg(lc, 0.5, 0.8);
    if (kb > 0) {
      ctx.globalAlpha = kb;
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.moveTo(-22 * u, -10 * u);
      ctx.lineTo(-40 * u, -6 * u);
      ctx.lineTo(-21 * u, -3 * u);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-8 * u, -12 * u, 3.2 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.white;
      ctx.beginPath();
      ctx.arc(-7 * u, -13 * u, 1 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // 丝毛：翅上几排细羽线
    const kf = wk.seg(cc, 0.6, 1);
    if (kf > 0) {
      ctx.globalAlpha = kf * 0.6;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 0.9 * u;
      for (let i = 0; i < 7; i++) {
        const x0 = (12 + i * 10) * u, y0 = (-60 + i * 4.5) * u;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x0 + 12 * u, y0 + 10 * u, x0 + 22 * u, y0 + 20 * u);
        ctx.stroke();
      }
    }
    // 爪
    ctx.globalAlpha = wk.seg(lc, 0.7, 1);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(4 * u, -8 * u);
    ctx.lineTo(0, 0);
    ctx.moveTo(18 * u, -8 * u);
    ctx.lineTo(16 * u, 0);
    ctx.stroke();
    ctx.restore();
  };

  // ───────────── 题款与印章 · 技法「题款」「印章」 ─────────────

  /** 竖排题款（右起，小楷），默认马善政楷书、墨色。参数同 wk.c2d.verticalText。 */
  G.inscribe = function (ctx, text, o) {
    C.verticalText(ctx, text, { family: 'Ma Shan Zheng', color: P.ink, alpha: 0.88, ...o });
  };

  /** 朱文/白文印（朱砂）。参数同 wk.c2d.seal。 */
  G.seal = function (ctx, o) {
    C.seal(ctx, { color: P.cinnabar, family: 'Ma Shan Zheng', ...o });
  };

  // ───────────── 镜头取景 · 运动语言「缓推」 ─────────────

  /**
   * 以画面上一点为中心放大取景（同一幅画换景别 / 缓推）。之后画的东西都在"画内坐标"里。
   * 用法：ctx.save(); wk.gongbi.view(ctx, s, { cx, cy, zoom }); …画… ctx.restore();
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{cx:number, cy:number, zoom:number}} v  cx/cy 是画内坐标（像素），zoom ≥ 1
   */
  G.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
})();
