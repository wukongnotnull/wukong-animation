/* 金箔彩绘 · 风格积木 —— 挂在 wk.gilded 下。依赖 wk.c2d（canvas2d）。
 * 手抄本插图式的一页：羊皮纸底；主体是平涂的矿物色（青金蓝、朱红、孔雀绿、象牙白），细黑线勾边；
 * 金箔贴在背景、装饰圆、首字与边框上——有压印纹、细裂纹、一片片的箔缝，高光随取景流动；
 * 边框是缠枝藤蔓、花朵与几何纹的装饰带。顺序：线稿描出 → 色块平涂 → 金箔贴上并闪过高光 → 缠枝沿边框生长。
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const G = (wk.gilded = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  G.palette = {
    parchment: '#EDDDBB', // 羊皮纸
    ink: '#2A1D14', // 勾线墨
    lapis: '#22408E', // 青金蓝
    lapisLight: '#4A6CC0',
    vermilion: '#C23B22', // 朱红
    malachite: '#2E7B5A', // 孔雀绿
    malachiteLight: '#62A47E',
    ivory: '#F5ECD7', // 象牙白
    blossom: '#E2A6A0', // 花瓣粉（朱红兑象牙白）
    umber: '#6E4A2C', // 枝干
    gold: '#C9A043', // 金箔
    goldDark: '#7E5A1C',
    goldLight: '#F4DE8E',
  };
  const P = G.palette;

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  G.mix = mix;

  /** 多边形点 → Path2D（closed）。 */
  G.path = function (pts, closed = true) {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    if (closed) p.closePath();
    return p;
  };
  function bboxOf(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  G.bbox = bboxOf;

  // ───────────── 羊皮纸 ─────────────

  /** 羊皮纸（缓存）：暖白底、低频斑驳、微皱的明暗、四周略深。画在取景变换里。 */
  G.parchment = function (ctx, s) {
    const img = C.cached(`gild-parch:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.parchment, seed: 21, mottle: 0.05, fibers: 60, grain: 0.04 }), 0, 0);
      const n = wk.noise(22), q = Math.max(2, Math.round(6 * s.u)), lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const lo = C.offscreen(lw, lh), im = lo.ctx.createImageData(lw, lh);
      const f = (x, y) => n.fbm2(x * 0.012, y * 0.012, 3);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        // 斑驳：几处淡褐的水渍；微皱：低频起伏的浮雕（左上亮、右下暗），幅度很小
        const st = Math.max(0, n.fbm2(x * 0.02 + 40, y * 0.02, 3) - 0.2), d = f(x, y) - f(x + 1.5, y + 1.5);
        const i = (y * lw + x) * 4;
        if (st * 3 > Math.abs(d) * 40) { im.data[i] = 140; im.data[i + 1] = 95; im.data[i + 2] = 40; im.data[i + 3] = Math.min(255, st * 110); }
        else { const v = d > 0 ? 255 : 70; im.data[i] = v; im.data[i + 1] = d > 0 ? 250 : 45; im.data[i + 2] = d > 0 ? 235 : 20; im.data[i + 3] = Math.min(255, Math.abs(d) * 420); }
      }
      lo.ctx.putImageData(im, 0, 0);
      g.imageSmoothingEnabled = true;
      g.globalAlpha = 0.45;
      g.drawImage(lo.canvas, 0, 0, w, h);
      g.globalAlpha = 1;
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.58);
      v.addColorStop(0, 'rgba(120,80,30,0)');
      v.addColorStop(1, 'rgba(120,80,30,0.22)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 线与色 ─────────────

  /**
   * 细黑线按进度描出（勾边）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {{u:number, progress?:number, width?:number, color?:string, closed?:boolean, alpha?:number}} o
   */
  G.outline = function (ctx, pts, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0 || pts.length < 2) return;
    const all = o.closed !== false ? [...pts, pts[0]] : pts;
    let total = 0;
    const seg = [];
    for (let i = 1; i < all.length; i++) { const d = Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]); seg.push(d); total += d; }
    let left = total * k;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.globalAlpha *= o.alpha ?? 0.92;
    ctx.lineWidth = o.width ?? 1.8 * o.u;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...all[0]);
    for (let i = 1; i < all.length && left > 0; i++) {
      const d = seg[i - 1];
      if (d <= left) ctx.lineTo(...all[i]);
      else { const q = left / d; ctx.lineTo(all[i - 1][0] + (all[i][0] - all[i - 1][0]) * q, all[i - 1][1] + (all[i][1] - all[i - 1][1]) * q); }
      left -= d;
    }
    ctx.stroke();
    ctx.restore();
  };

  // 只贴纹理的 bbox 那一块（纹理与画面同为画内坐标）
  function sub(ctx, tex, b) {
    const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y)), w = Math.min(tex.width, Math.ceil(b.x + b.w)) - x, h = Math.min(tex.height, Math.ceil(b.y + b.h)) - y;
    if (w > 0 && h > 0) ctx.drawImage(tex, x, y, w, h, x, y, w, h);
  }

  // 颜料的细颗粒（白 + alpha，缓存）：矿物色平涂里的颗粒和笔刷纹
  function grainTex(s) {
    return C.cached(`gild-grain:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const n = wk.noise(31), q = Math.max(1, Math.round(2 * s.u)), lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const lo = C.offscreen(lw, lh), im = lo.ctx.createImageData(lw, lh), r = wk.rng(32);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const v = n.n2(x * 0.5, y * 0.5) * 0.5 + n.n2(x * 0.05, y * 0.4) * 0.5;
        const i = (y * lw + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = v > 0 ? 255 : 0;
        im.data[i + 3] = Math.min(255, Math.abs(v) * 70 + r() * 18);
      }
      lo.ctx.putImageData(im, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lo.canvas, 0, 0, w, h);
    });
  }

  /**
   * 矿物色平涂：一块不透明的平涂色，边缘略深、带颜料颗粒；progress 让颜色沿 angle 方向一笔笔刷满。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number[][]} pts
   * @param {{color:string, progress?:number, angle?:number, edge?:number, light?:string, hole?:number[][], seed?:number}} o
   *   light 受光的一侧（左上）提亮的颜色；hole 挖空的内形（画环形边带）
   */
  G.flat = function (ctx, s, pts, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const shape = G.path(pts), b = bboxOf(pts), u = s.u;
    if (o.hole) shape.addPath(G.path(o.hole));
    ctx.save();
    ctx.clip(shape, 'evenodd');
    if (k < 1) {
      // 沿 angle 刷过去的前沿：参差的笔头
      const a = o.angle ?? 0.35, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, R = Math.hypot(b.w, b.h) / 2 + 4 * u, n = wk.noise((o.seed ?? 1) % 97 + 3);
      const front = -R + 2 * R * wk.ease.sineInOut(k);
      const wipe = new Path2D();
      wipe.moveTo(cx - dx * R - nx * R, cy - dy * R - ny * R);
      for (let i = 0; i <= 16; i++) { const q = -R + (2 * R * i) / 16, f = front + n.n1(i * 0.8) * 10 * u; wipe.lineTo(cx + dx * f + nx * q, cy + dy * f + ny * q); }
      wipe.lineTo(cx - dx * R + nx * R, cy - dy * R + ny * R);
      wipe.closePath();
      ctx.clip(wipe);
    }
    ctx.fillStyle = o.color;
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    if (o.light) {
      const gr = ctx.createLinearGradient(b.x, b.y, b.x + b.w * 0.7, b.y + b.h * 0.7);
      gr.addColorStop(0, C.rgba(o.light, 0.55));
      gr.addColorStop(1, C.rgba(o.light, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.5;
    sub(ctx, grainTex(s), b);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // 边缘略深（两道叠起来的半透明描边，比模糊便宜）
    ctx.strokeStyle = 'rgba(40,20,10,0.14)';
    ctx.lineWidth = (o.edge ?? 5) * u;
    ctx.stroke(shape);
    ctx.lineWidth = (o.edge ?? 5) * u * 0.5;
    ctx.stroke(shape);
    ctx.restore();
  };

  /** 白色细描（矿物色上的高光线、花蕊、羽纹）：按进度描出。 */
  G.tracery = function (ctx, pts, o) {
    G.outline(ctx, pts, { ...o, color: o.color || P.ivory, width: o.width ?? 1.4 * o.u, closed: false, alpha: o.alpha ?? 0.85 });
  };

  // ───────────── 金箔 ─────────────

  // 金箔纹理（缓存，画内坐标）：箔缝、细裂纹、轻微的斑驳；punch 为压印的小圆点阵
  function goldTex(s, punch) {
    return C.cached(`gild-goldtex:${s.W}x${s.H}:${punch ? 1 : 0}`, s.W, s.H, (g, w, h) => {
      const u = s.u, r = wk.rng(punch ? 52 : 51), n = wk.noise(53);
      if (punch) {
        // 压印：圆点组成的菱形格 + 每格中心一个小花点
        const st = 16 * u;
        g.fillStyle = 'rgba(90,55,10,0.55)';
        for (let y = 0; y < h + st; y += st) for (let x = (Math.round(y / st) % 2) * st / 2; x < w + st; x += st) {
          g.beginPath(); g.arc(x, y, 1.6 * u, 0, TAU); g.fill();
        }
        g.strokeStyle = 'rgba(90,55,10,0.3)';
        g.lineWidth = 0.9 * u;
        for (let y = st / 2; y < h; y += st * 2) for (let x = st / 2; x < w; x += st * 2) { g.beginPath(); g.arc(x, y, 4 * u, 0, TAU); g.stroke(); }
        return;
      }
      // 斑驳：金面不同处的薄厚
      const q = Math.max(2, Math.round(8 * u)), lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const lo = C.offscreen(lw, lh), im = lo.ctx.createImageData(lw, lh);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const v = n.fbm2(x * 0.08, y * 0.08, 3), i = (y * lw + x) * 4;
        im.data[i] = 110; im.data[i + 1] = 70; im.data[i + 2] = 20;
        im.data[i + 3] = Math.max(0, Math.min(255, (v + 0.2) * 65));
      }
      lo.ctx.putImageData(im, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lo.canvas, 0, 0, w, h);
      // 箔缝：方形箔片的接缝（略歪）
      const sh = 54 * u;
      g.strokeStyle = 'rgba(100,65,15,0.35)';
      g.lineWidth = 1 * u;
      for (let x = 0; x < w; x += sh) { g.beginPath(); g.moveTo(x + r.range(-3, 3) * u, 0); g.lineTo(x + r.range(-3, 3) * u, h); g.stroke(); }
      for (let y = 0; y < h; y += sh) { g.beginPath(); g.moveTo(0, y + r.range(-3, 3) * u); g.lineTo(w, y + r.range(-3, 3) * u); g.stroke(); }
      // 细裂纹：折线小步随机走
      g.strokeStyle = 'rgba(70,40,8,0.5)';
      g.lineWidth = 0.8 * u;
      for (let i = 0; i < 160; i++) {
        let x = r() * w, y = r() * h, a = r() * TAU;
        g.beginPath(); g.moveTo(x, y);
        for (let j = 0, m = r.int(4, 10); j < m; j++) { a += r.range(-0.9, 0.9); x += Math.cos(a) * r.range(4, 12) * u; y += Math.sin(a) * r.range(4, 12) * u; g.lineTo(x, y); }
        g.stroke();
      }
    });
  }

  /**
   * 金箔：在形内一片片贴上金箔（progress），带压印、箔缝、裂纹；底色是随 phase 流动的金属渐变，
   * sheen 0..1 是一道斜向高光扫过的位置（不给则不扫）。形外有一圈立粉的投影和细黑边。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number[][]|number[][][]} polys 一个或多个多边形
   * @param {{progress?:number, phase?:number, sheen?:number, punch?:boolean, sheet?:number, seed?:number, outline?:boolean}} o
   *   phase 金属渐变的相位（随取景 cx 变化，镜头移动时反光流动）
   */
  G.gold = function (ctx, s, polys, o = {}) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const list = Array.isArray(polys[0][0]) ? polys : [polys], u = s.u;
    const shape = new Path2D();
    list.forEach((p) => shape.addPath(G.path(p)));
    const b = bboxOf(list.flat());
    // 箔片：网格方片，从左上到右下、带一点随机的先后
    const sh = o.sheet ?? 54 * u, nc = Math.ceil(b.w / sh), nr = Math.ceil(b.h / sh), r = wk.rng(o.seed ?? 7);
    const cells = [];
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) cells.push({ x: b.x + i * sh, y: b.y + j * sh, t: ((i + j) / Math.max(1, nc + nr - 2)) * 0.75 + r() * 0.2 });
    ctx.save();
    if (k >= 1) {
      ctx.save();
      ctx.shadowColor = 'rgba(70,40,10,0.45)';
      ctx.shadowBlur = 4 * u;
      ctx.shadowOffsetX = 1.5 * u;
      ctx.shadowOffsetY = 2 * u;
      ctx.fillStyle = P.goldDark;
      ctx.fill(shape);
      ctx.restore();
    }
    ctx.clip(shape);
    if (k < 1) {
      const laid = new Path2D();
      let any = false;
      for (const c of cells) if (c.t < k * 1.02) { laid.rect(c.x - 2 * u, c.y - 2 * u, sh + 4 * u, sh + 4 * u); any = true; }
      if (!any) { ctx.restore(); return; }
      ctx.clip(laid);
    }
    const ph = o.phase ?? 0;
    const gr = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h * 0.6);
    for (let i = 0; i <= 12; i++) {
      const v = 0.5 + 0.5 * Math.cos(TAU * ((i / 12) * 1.3 + ph));
      gr.addColorStop(i / 12, v < 0.5 ? mix(P.goldDark, P.gold, v * 2) : mix(P.gold, P.goldLight, (v - 0.5) * 2));
    }
    ctx.fillStyle = gr;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.globalCompositeOperation = 'multiply';
    sub(ctx, goldTex(s, false), b);
    if (o.punch) sub(ctx, goldTex(s, true), b);
    ctx.globalCompositeOperation = 'screen';
    // 新贴上的箔片闪一下
    if (k < 1.2) for (const c of cells) {
      const d = k - c.t;
      if (d > 0 && d < 0.12) { ctx.fillStyle = `rgba(255,244,200,${0.55 * (1 - d / 0.12)})`; ctx.fillRect(c.x, c.y, sh, sh); }
    }
    if (o.sheen != null) {
      // 斜向高光带：位置 sheen 0..1 从画面左上扫到右下（全画面坐标，跨多个金块时连成一道）
      const L = s.W + s.H, c = -0.2 * L + 1.4 * L * o.sheen, w = 0.12 * L;
      const hg = ctx.createLinearGradient(c - w, 0, c + w, w * 0.5);
      hg.addColorStop(0, 'rgba(255,240,190,0)');
      hg.addColorStop(0.5, 'rgba(255,246,215,0.9)');
      hg.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
    ctx.restore();
    if (o.outline !== false && k >= 1) {
      ctx.save();
      ctx.strokeStyle = C.rgba(P.ink, 0.8);
      ctx.lineWidth = 1.2 * u;
      ctx.stroke(shape);
      ctx.restore();
    }
  };

  /** 金色小圆点（花心、边框上的点饰）：不贴箔，用金属渐变直接点上。 */
  G.goldDot = function (ctx, x, y, r, o = {}) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const rr = r * (0.3 + 0.7 * wk.ease.cubicOut(k));
    const gr = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.35, rr * 0.1, x, y, rr);
    gr.addColorStop(0, P.goldLight);
    gr.addColorStop(0.6, P.gold);
    gr.addColorStop(1, P.goldDark);
    ctx.save();
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.rgba(P.ink, 0.7);
    ctx.lineWidth = Math.max(0.6, rr * 0.12);
    ctx.stroke();
    ctx.restore();
  };

  // ───────────── 形 ─────────────

  /** 叶形：从 (x, y) 出发、朝 ang 方向、长 len、宽 wid 的尖叶（点列）。 */
  G.leaf = function (x, y, len, ang, wid = 0.36, n = 10) {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, a = [], b = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n, w = Math.sin(Math.PI * Math.pow(q, 0.8)) * len * wid * 0.5;
      a.push([x + dx * len * q + nx * w, y + dy * len * q + ny * w]);
      b.push([x + dx * len * q - nx * w, y + dy * len * q - ny * w]);
    }
    return [...a, ...b.reverse().slice(1)];
  };

  /** 花瓣（一片圆头瓣）：从花心 (cx, cy) 朝 ang 方向，长 r。 */
  G.petal = function (cx, cy, r, ang, wid = 0.75, n = 14) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n, a = Math.PI * (q - 0.5);
      const px = r * (0.15 + 0.85 * Math.cos(a) * 0.5 + 0.5 * (1 - Math.abs(q - 0.5) * 2) * 0.6), py = Math.sin(a) * r * wid * 0.5;
      out.push([cx + Math.cos(ang) * px - Math.sin(ang) * py, cy + Math.sin(ang) * px + Math.cos(ang) * py]);
    }
    out.unshift([cx, cy]);
    return out;
  };

  /** 圆 / 椭圆点列。 */
  G.circle = function (cx, cy, rx, ry = rx, n = 40, a0 = 0) {
    return Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  };

  /** 拱顶画框：底边 y + h、半圆拱顶（点列）。 */
  G.arch = function (x, y, w, h, n = 30) {
    const r = w / 2, out = [[x, y + h], [x, y + r]];
    for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; out.push([x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]); }
    out.push([x + w, y + h]);
    return out;
  };

  /** 树枝：沿脊线由粗到细的条形（点列）。 */
  G.branch = function (spine, w0, w1) {
    const sm = C.smoothPath(spine, 6).pts, a = [], b = [];
    sm.forEach((p, i) => {
      const q = i / (sm.length - 1), w = wk.lerp(w0, w1, q) / 2;
      const p2 = sm[Math.min(i + 1, sm.length - 1)], p1 = sm[Math.max(i - 1, 0)], dx = p2[0] - p1[0], dy = p2[1] - p1[1], d = Math.hypot(dx, dy) || 1;
      a.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]);
      b.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]);
    });
    return [...a, ...b.reverse()];
  };

  // 沿折线等距重采样
  function along(pts, step) {
    const out = [pts[0].slice()], len = [0];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / step));
      for (let k = 1; k <= n; k++) { out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]); acc += d / n; len.push(acc); }
    }
    return { pts: out, len, total: acc };
  }

  /**
   * 缠枝：沿 path（边框带的中线）生长的波状藤蔓，波峰两侧交替长出卷须、叶与花；progress 0..1 为长到哪。
   * 花开得比藤慢半拍，由小到大。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number[][]} path
   * @param {{progress?:number, amp:number, period:number, seed?:number, flowers?:string[]}} o
   */
  G.vine = function (ctx, s, path, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const u = s.u, A = along(path, 4 * u), grown = A.total * k, amp = o.amp, per = o.period, r = wk.rng(o.seed ?? 3);
    const S = A.pts.map((p, i) => {
      const a = A.pts[Math.min(i + 1, A.pts.length - 1)], b = A.pts[Math.max(i - 1, 0)], dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1;
      const off = Math.sin((A.len[i] / per) * TAU) * amp;
      return { x: p[0] - (dy / d) * off, y: p[1] + (dx / d) * off, nx: -dy / d, ny: dx / d, tx: dx / d, ty: dy / d, l: A.len[i] };
    });
    // 茎：墨线外框 + 绿芯
    const stem = (w, col) => {
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < S.length && S[i].l <= grown; i++) i ? ctx.lineTo(S[i].x, S[i].y) : ctx.moveTo(S[i].x, S[i].y);
      ctx.stroke(); ctx.restore();
    };
    stem(4.6 * u, P.ink);
    stem(2.4 * u, P.malachite);
    // 每个波峰：一侧卷须 + 叶，隔一个波峰一朵花
    const flowers = o.flowers || [P.vermilion, P.lapis];
    const nPk = Math.floor(A.total / (per / 2));
    for (let j = 0; j < nPk; j++) {
      const L0 = per / 4 + (j * per) / 2;
      if (L0 > grown) break;
      const i = Math.min(S.length - 1, Math.round((L0 / A.total) * (S.length - 1)));
      const p = S[i], side = j % 2 ? 1 : -1, e = wk.clamp((grown - L0) / (per * 0.9));
      const ang = Math.atan2(p.ny * side, p.nx * side);
      // 卷须：一段向外打卷的螺线
      const curl = [];
      for (let q = 0; q <= 1.0001; q += 0.05) { const a = ang + side * q * 4.2 + 0.6 * side, rr = amp * 0.95 * (1 - q * 0.75); curl.push([p.x + Math.cos(a) * rr * q + p.tx * amp * 0.6 * q, p.y + Math.sin(a) * rr * q + p.ty * amp * 0.6 * q]); }
      G.outline(ctx, curl, { u, progress: e, width: 1.6 * u, closed: false });
      // 叶：沿茎方向斜出
      const la = Math.atan2(p.ty, p.tx) + side * 0.9 + r.range(-0.15, 0.15);
      const lf = G.leaf(p.x, p.y, amp * 1.25 * wk.ease.cubicOut(e), la, 0.42, 8);
      if (e > 0.05) {
        ctx.save(); ctx.fillStyle = j % 3 ? P.malachite : P.malachiteLight; ctx.fill(G.path(lf)); ctx.restore();
        G.outline(ctx, lf, { u, width: 1.2 * u });
        G.tracery(ctx, [[p.x, p.y], [p.x + Math.cos(la) * amp * 0.9 * e, p.y + Math.sin(la) * amp * 0.9 * e]], { u, width: 0.9 * u, alpha: 0.6 });
      }
      if (j % 2 === 0) {
        const fe = wk.clamp((grown - L0 - per * 0.25) / (per * 0.8));
        if (fe > 0) {
          const fx = p.x + Math.cos(ang) * amp * 0.85, fy = p.y + Math.sin(ang) * amp * 0.85, fr = amp * 0.62 * wk.ease.cubicOut(fe), col = flowers[(j / 2) % flowers.length];
          for (let m = 0; m < 5; m++) {
            const pt = G.petal(fx, fy, fr, (m / 5) * TAU + j, 0.8, 10);
            ctx.save(); ctx.fillStyle = col; ctx.fill(G.path(pt)); ctx.restore();
            G.outline(ctx, pt, { u, width: 1 * u, alpha: 0.8 });
          }
          G.goldDot(ctx, fx, fy, fr * 0.32, { progress: wk.seg(fe, 0.5, 1) });
        }
      }
    }
  };

  // ───────────── 首字与文字 ─────────────

  /**
   * 装饰首字：金底方框里一个大字（青金蓝、白描高光、黑边），框为朱红 / 青金双色边带白点；
   * 金底上有压印纹与小卷草。st: { line, fill, gold, curl, phase, sheen } 各 0..1。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{x:number, y:number, size:number, char:string, family?:string}} o
   * @param {{line?:number, fill?:number, gold?:number, curl?:number, phase?:number, sheen?:number}} st
   */
  G.initial = function (ctx, s, o, st) {
    const u = s.u, { x, y, size } = o, bw = size * 0.075;
    const sq = (m) => [[x + m, y + m], [x + size - m, y + m], [x + size - m, y + size - m], [x + m, y + size - m]];
    // 边带
    if ((st.fill ?? 0) > 0) {
      G.flat(ctx, s, sq(0), { color: P.vermilion, progress: st.fill, angle: 0.5, hole: sq(bw * 0.55), seed: 3 });
      G.flat(ctx, s, sq(bw * 0.55), { color: P.lapis, hole: sq(bw), progress: wk.seg(st.fill, 0.15, 1), angle: 0.5, seed: 4 });
    }
    G.gold(ctx, s, sq(bw), { progress: st.gold ?? 0, phase: st.phase, sheen: st.sheen, punch: true, sheet: size / 5, seed: 9 });
    // 金底上的小卷草（朱红、孔雀绿）
    const ck = st.curl ?? 0;
    if (ck > 0) {
      const inner = size - bw * 2, cx = x + size / 2, cy = y + size / 2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4, ox = cx + Math.cos(a) * inner * 0.36, oy = cy + Math.sin(a) * inner * 0.36, curl = [];
        for (let q = 0; q <= 1.0001; q += 0.04) { const aa = a + Math.PI + q * 5, rr = inner * 0.13 * (1 - q * 0.7); curl.push([ox + Math.cos(aa) * rr, oy + Math.sin(aa) * rr]); }
        const e = wk.stagger(ck, i, 4, 0, 1, 0.4);
        G.outline(ctx, curl, { u, progress: e, width: 3.2 * u, closed: false, color: i % 2 ? P.malachite : P.vermilion, alpha: 1 });
        if (e > 0.6) G.goldDot(ctx, ox + Math.cos(a) * inner * 0.08, oy + Math.sin(a) * inner * 0.08, 5 * u, { progress: wk.seg(e, 0.6, 1) });
      }
    }
    // 大字：青金蓝填色（从上往下刷）、白描高光、黑边（先描）
    const fam = o.family || 'ZCOOL XiaoWei', fs = Math.round(size * 0.68);
    ctx.save();
    ctx.font = wk.font(fam, fs);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tx = x + size / 2, ty = y + size / 2 + size * 0.02;
    const fk = st.fill ?? 0;
    if (fk > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, size, size * wk.ease.sineInOut(wk.seg(fk, 0.2, 1)) + 1); ctx.clip();
      const gr = ctx.createLinearGradient(x, y, x + size, y + size);
      gr.addColorStop(0, P.lapisLight); gr.addColorStop(0.6, P.lapis); gr.addColorStop(1, '#172C66');
      ctx.fillStyle = gr;
      ctx.fillText(o.char, tx, ty);
      ctx.strokeStyle = C.rgba(P.ivory, 0.75);
      ctx.lineWidth = 1.4 * u;
      ctx.strokeText(o.char, tx - size * 0.012, ty - size * 0.012);
      ctx.restore();
    }
    const lk = st.line ?? 0;
    if (lk > 0) {
      ctx.save();
      // 描线：沿对角线扫出
      const e = wk.ease.sineInOut(lk), d = size * 2 * e;
      ctx.beginPath(); ctx.moveTo(x - 2, y - 2); ctx.lineTo(x + d, y - 2); ctx.lineTo(x - 2, y + d); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6 * u; ctx.lineJoin = 'round';
      ctx.strokeText(o.char, tx, ty);
      ctx.restore();
      G.outline(ctx, sq(0), { u, progress: lk, width: 2.2 * u });
      G.outline(ctx, sq(bw), { u, progress: wk.seg(lk, 0.2, 1), width: 1.6 * u });
    }
    ctx.restore();
    // 边带上的白点
    if (fk > 0.8) for (let i = 0; i < 4; i++) for (let j = 1; j < 8; j++) {
      const q = j / 8, m = bw * 0.3, pts = [[x + size * q, y + m], [x + size - m, y + size * q], [x + size * (1 - q), y + size - m], [x + m, y + size * (1 - q)]];
      ctx.save(); ctx.globalAlpha = wk.seg(fk, 0.8, 1); ctx.fillStyle = P.ivory; ctx.beginPath(); ctx.arc(...pts[i], 2.2 * u, 0, TAU); ctx.fill(); ctx.restore();
    }
  };

  /**
   * 书写的文字（手抄本正文）：墨色楷书逐字写出，每行首字可用朱红（rubric）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string[]} lines
   * @param {{x:number, y:number, size:number, lead?:number, progress?:number, rubric?:boolean, family?:string}} o y 为首行基线
   */
  G.script = function (ctx, lines, o) {
    const total = lines.reduce((a, l) => a + [...l].length, 0), k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.font = wk.font(o.family || 'Ma Shan Zheng', Math.round(o.size));
    ctx.textBaseline = 'alphabetic';
    let idx = 0;
    lines.forEach((ln, li) => {
      let x = o.x;
      [...ln].forEach((ch, ci) => {
        const e = wk.clamp(k * total - idx);
        idx++;
        const w = ctx.measureText(ch).width;
        if (e > 0) {
          ctx.globalAlpha = Math.min(1, e * 1.5) * 0.92;
          ctx.fillStyle = o.rubric && ci === 0 ? P.vermilion : P.ink;
          ctx.fillText(ch, x, o.y + li * (o.lead ?? 1.55) * o.size);
        }
        x += w;
      });
    });
    ctx.restore();
  };

  // ───────────── 取景 ─────────────

  /** 以画内点为中心放大取景（作用于 ctx）。 */
  G.view = function (s, v) {
    return (g) => { g.translate(s.W / 2, s.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy); };
  };
  /** 两个取景之间插值（倍数按对数插值）。 */
  G.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
  /** 取景不出画：放大后可见范围不超过 [0, W] × [0, H]。 */
  G.clampView = function (s, v) {
    const hw = s.W / 2 / v.zoom, hh = s.H / 2 / v.zoom;
    return { cx: wk.clamp(v.cx, hw, s.W - hw), cy: wk.clamp(v.cy, hh, s.H - hh), zoom: Math.max(1, v.zoom) };
  };
  /** 金属反光的相位：随取景中心移动（镜头一动，金面上的明暗就流动）。 */
  G.phaseOf = function (s, v) {
    return (v.cx / s.W) * 0.3 + (v.cy / s.H) * 0.15 + Math.log(v.zoom) * 0.08;
  };
})();
