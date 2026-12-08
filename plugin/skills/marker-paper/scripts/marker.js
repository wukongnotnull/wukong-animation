/* 马克笔速写 · 风格积木 —— 挂在 wk.marker 下。依赖 wk.c2d。
 * 设计手绘的画法：针管笔先把形肯定地勾出来（直线一段一笔、线头略出头），
 * 再用宽扁笔头的马克笔一笔笔平涂：每一笔是一条有宽度、有方向的半透明色带，
 * 同一支笔重叠的地方变深，起笔和收笔处因为停顿略深；亮面留白，灰面一遍，暗面两到三遍。
 * 最后用白色高光笔点几下。色带一律 multiply 叠在纸上，没有水迹和晕染。
 * 尺寸按 1080p 设计，长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const M = (wk.marker = {});
  const TAU = Math.PI * 2;

  /** 纸、针管笔与一套马克笔（STYLE.md「2. 色彩」） */
  M.palette = {
    paper: '#FCFBF7', // 马克笔专用纸
    ink: '#23242B', // 针管笔
    pencil: '#B4BCC8', // 起稿的透视辅助线
    teal: '#62BFB2', // 主色：青绿
    red: '#E9614B', // 点缀：朱红
    yellow: '#F5C743', // 招牌黄
    kraft: '#CC9A66', // 牛皮纸 / 木色
    green: '#86BF62', // 树的亮部
    pine: '#4F9458', // 树的暗部
    sky: '#A6D2EE', // 天空
    g2: '#D4D2CC', // 暖灰 2 号：浅投影
    g5: '#99968F', // 暖灰 5 号：投影、轮胎
    g8: '#5F5D59', // 暖灰 8 号：最暗处
    white: '#FFFFFF', // 高光笔
  };
  const P = M.palette;

  // ───────────── 纸与取景 ─────────────

  /** 取景变换：以页面上的点 (cx, cy) 为中心放大 zoom 倍。 */
  M.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };

  /** 两个取景之间插值（倍数按对数插值）。 */
  M.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  /** 白色略光滑的纸（缓存）：极细的颗粒、四边极淡的暗角。每帧第一句。 */
  M.paper = function (ctx, s) {
    ctx.drawImage(C.cached(`marker-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.paper;
      g.fillRect(0, 0, w, h);
      const r = wk.rng(97);
      g.fillStyle = 'rgba(90,80,60,0.035)';
      for (let i = 0; i < (w * h) / 220; i++) g.fillRect(r() * w, r() * h, 1, 1);
      const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.5, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      gr.addColorStop(0, 'rgba(70,60,40,0)');
      gr.addColorStop(1, 'rgba(70,60,40,0.06)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }), 0, 0);
  };

  // ───────────── 针管笔 ─────────────

  function segment(ctx, a, b, o, sd) {
    const u = o.u, r = wk.rng(sd), over = (o.over ?? 7) * u;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const e0 = over * r.range(0.3, 1.2), e1 = over * r.range(0.3, 1.2), bend = r.range(-1, 1) * Math.min(1.6 * u, L * 0.012) * (o.wobble ?? 1);
    const x0 = a[0] - ux * e0, y0 = a[1] - uy * e0, T = L + e0 + e1, k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const x1 = x0 + ux * T * k, y1 = y0 + uy * T * k;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 - uy * bend * k, (y0 + y1) / 2 + ux * bend * k, x1, y1);
    ctx.stroke();
    if (o.double && k > 0.2) {
      // 第二道：略错开、略短，像快速勾线时又带了一笔
      const off = r.range(1.2, 2.2) * u * (r() < 0.5 ? -1 : 1), s0 = r.range(0.05, 0.2), s1 = wk.lerp(s0, r.range(0.75, 0.98), wk.seg(k, 0.2, 1));
      ctx.save();
      ctx.globalAlpha *= 0.7;
      ctx.beginPath();
      ctx.moveTo(x0 + ux * T * s0 - uy * off, y0 + uy * T * s0 + ux * off);
      ctx.lineTo(x0 + ux * T * s1 - uy * off * 0.4, y0 + uy * T * s1 + ux * off * 0.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * 针管笔线稿：折线的每一段各画一笔，两端略出头（透视线出头）；按 progress 一段段画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {object} o
   * @param {number} o.u
   * @param {number} [o.width]      线宽，缺省 3.2u
   * @param {string} [o.color]      缺省墨色
   * @param {number} [o.progress=1]
   * @param {number} [o.over=7]     出头长度（1080p 像素）
   * @param {boolean} [o.close]     闭合
   * @param {boolean} [o.double]    主要轮廓再带一道
   * @param {boolean} [o.curve]     点列是曲线：整条平滑着画，不分段、不出头
   * @param {number} [o.seed=1]
   */
  M.ink = function (ctx, pts, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0 || pts.length < 2) return;
    const all = o.close ? [...pts, pts[0]] : pts, sd = o.seed ?? 1;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineWidth = o.width ?? 3.2 * o.u;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.curve) {
      const path = C.smoothPath(all, 3 * o.u), end = path.total * pr;
      ctx.beginPath();
      for (let i = 0; i < path.pts.length && path.len[i] <= end; i++) i ? ctx.lineTo(path.pts[i][0], path.pts[i][1]) : ctx.moveTo(path.pts[i][0], path.pts[i][1]);
      ctx.stroke();
    } else {
      const lens = [];
      let total = 0;
      for (let i = 0; i < all.length - 1; i++) { lens.push(Math.hypot(all[i + 1][0] - all[i][0], all[i + 1][1] - all[i][1])); total += lens[i]; }
      let acc = 0;
      for (let i = 0; i < all.length - 1; i++) {
        const k = wk.seg(pr * total, acc, acc + lens[i]);
        acc += lens[i];
        if (k > 0) segment(ctx, all[i], all[i + 1], { ...o, progress: k }, sd * 13 + i);
      }
    }
    ctx.restore();
  };

  /** 起稿的辅助线：很淡、很细、出头很长的一根直线（地平线、透视线）。o: { u, progress, seed } */
  M.guide = function (ctx, a, b, o) {
    M.ink(ctx, [a, b], { width: 1.6 * o.u, color: P.pencil, over: 40, wobble: 0.5, ...o });
  };

  /** 椭圆的点列（车轮、杯口）。 */
  M.ellipsePts = function (cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 30, rot = 0) {
    const out = [], cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      out.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
    }
    return out;
  };

  /** 手画椭圆：一圈多一点，首尾错开。o 同 ink。 */
  M.ellipse = function (ctx, cx, cy, rx, ry, o) {
    const r = wk.rng(o.seed ?? 2), pts = [], a0 = o.start ?? -2.2;
    for (let i = 0; i <= 28; i++) {
      const a = a0 + (i / 28) * (TAU + 0.35), k = 1 + r.range(-0.012, 0.012) + 0.03 * (i / 28);
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    M.ink(ctx, pts, { ...o, curve: true });
  };

  /**
   * 针管笔排线：在多边形内画一组平行细线（最暗的缝、车底、窗内）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} poly
   * @param {{u:number, angle?:number, spacing?:number, width?:number, progress?:number, seed?:number}} o
   */
  M.hatch = function (ctx, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u, a = o.angle ?? -0.9, sp = o.spacing ?? 9 * u, ca = Math.cos(a), sa = Math.sin(a), r = wk.rng(o.seed ?? 5);
    const [bx, by, bw, bh] = bbox(poly), cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2, n = Math.ceil((2 * R) / sp);
    ctx.save();
    ctx.clip(pathOf(poly));
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineWidth = o.width ?? 2 * u;
    ctx.lineCap = 'round';
    for (let i = 0; i < Math.floor(n * pr); i++) {
      const d = -R + i * sp + r.range(-0.2, 0.2) * sp, h = R * r.range(0.9, 1.05);
      ctx.beginPath();
      ctx.moveTo(cx - sa * d - ca * h, cy + ca * d - sa * h);
      ctx.lineTo(cx - sa * d + ca * h, cy + ca * d + sa * h);
      ctx.stroke();
    }
    ctx.restore();
  };

  // ───────────── 马克笔 ─────────────

  function bbox(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return [x0, y0, x1 - x0, y1 - y0];
  }
  function pathOf(poly) {
    const p = new Path2D();
    poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  }

  /**
   * 把后面的笔触挡在几个形状之外（给天空、地面的大笔触留出主体；给暗面留出亮的小形体）。
   * 每个形状各裁一次，形状之间可以重叠。调用前后自己 ctx.save() / ctx.restore()。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][][]} polys
   */
  M.keepOut = function (ctx, polys) {
    for (const poly of polys) {
      const p = new Path2D();
      p.rect(-1e5, -1e5, 2e5, 2e5);
      poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
      ctx.clip(p, 'evenodd');
    }
  };

  /**
   * 马克笔的一笔：从 a 到 b 的一条宽扁色带（斜切的笔头、两侧略深的边、起收笔处的停顿深点），multiply 叠色。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[]} a 起点 @param {number[]} b 终点（色带中线）
   * @param {object} o
   * @param {number} o.u
   * @param {string} o.color
   * @param {number} [o.nib]        笔头宽，缺省 30u
   * @param {number} [o.alpha=0.8]  一遍的浓度；同色叠两遍自然变深
   * @param {number} [o.progress=1]
   * @param {number} [o.skew=0.28]  笔头斜切的程度（相对笔宽）
   * @param {boolean} [o.dwell=true] 起收笔的停顿深点
   * @param {number} [o.seed=1]
   */
  M.stroke = function (ctx, a, b, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u, nib = o.nib ?? 30 * u, h = nib / 2, r = wk.rng(o.seed ?? 1);
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const sk = (o.skew ?? 0.28) * nib * 0.5, len = L * pr;
    const at = (t, d) => [a[0] + ux * (t + (d / h) * sk) + nx * d, a[1] + uy * (t + (d / h) * sk) + ny * d];
    const quad = (t0, t1) => { const q = [at(t0, -h), at(t1, -h), at(t1, h), at(t0, h)]; ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const alpha = o.alpha ?? 0.8;
    ctx.fillStyle = C.rgba(o.color, alpha);
    quad(0, len);
    // 笔头两侧墨水略多：两道窄边
    ctx.fillStyle = C.rgba(o.color, alpha * 0.16);
    for (const sg of [-1, 1]) {
      const d0 = sg * h, d1 = sg * (h - 2.2 * u);
      ctx.beginPath();
      [at(0, d0), at(len, d0), at(len, d1), at(0, d1)].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
    // 笔毡的细纹
    ctx.strokeStyle = C.rgba(o.color, alpha * 0.1);
    ctx.lineWidth = 1.6 * u;
    for (let i = 0; i < 3; i++) {
      const d = r.range(-0.8, 0.8) * h, p0 = at(0, d), p1 = at(len, d);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    // 起笔、收笔停顿处更深
    if (o.dwell !== false) {
      const dw = Math.min(len * 0.5, nib * r.range(0.16, 0.3));
      ctx.fillStyle = C.rgba(o.color, alpha * 0.26);
      quad(0, dw);
      if (pr >= 1) quad(len - dw * r.range(0.6, 1.1), len);
    }
    ctx.restore();
  };

  /**
   * 马克笔平涂：在多边形内按 angle 方向一笔挨一笔地涂，相邻两笔略有重叠（叠痕），来回走笔；
   * 按 progress 一笔笔扫过。要更深就对暗部的多边形再调一遍（同色叠加）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} poly
   * @param {object} o
   * @param {number} o.u
   * @param {string} o.color
   * @param {number} [o.angle=0]     走笔方向（弧度）
   * @param {number} [o.nib]         笔头宽，缺省 30u
   * @param {number} [o.overlap=0.14] 相邻两笔重叠的比例
   * @param {number} [o.gap=0]       每笔两端离边线留白的最大长度（1080p 像素）；0 为涂满
   * @param {number} [o.alpha=0.8]
   * @param {number} [o.progress=1]
   * @param {boolean} [o.reverse]    从另一侧开始涂
   * @param {number} [o.seed=1]
   */
  M.fill = function (ctx, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u, nib = o.nib ?? 30 * u, a = o.angle ?? 0, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const r = wk.rng(o.seed ?? 1), gap = (o.gap ?? 0) * u;
    let n0 = Infinity, n1 = -Infinity;
    for (const [x, y] of poly) { const d = x * nx + y * ny; n0 = Math.min(n0, d); n1 = Math.max(n1, d); }
    const step = nib * (1 - (o.overlap ?? 0.14)), count = Math.max(1, Math.ceil((n1 - n0 - nib * 0.2) / step));
    const bands = [];
    for (let i = 0; i < count; i++) {
      const d = n0 + nib * 0.42 + i * step;
      let t0 = Infinity, t1 = -Infinity;
      for (const dd of [d - nib * 0.46, d, d + nib * 0.46]) {
        for (let j = 0; j < poly.length; j++) {
          const p = poly[j], q = poly[(j + 1) % poly.length], dp = p[0] * nx + p[1] * ny - dd, dq = q[0] * nx + q[1] * ny - dd;
          if (dp * dq < 0) {
            const k = dp / (dp - dq), t = (p[0] + (q[0] - p[0]) * k) * ux + (p[1] + (q[1] - p[1]) * k) * uy;
            t0 = Math.min(t0, t); t1 = Math.max(t1, t);
          }
        }
      }
      const g0 = gap ? r.range(0.2, 1) * gap : -nib * 0.4, g1 = gap ? r.range(0.2, 1) * gap : -nib * 0.4, tilt = r.range(-0.012, 0.012);
      if (t1 - t0 > nib * 0.3) bands.push({ d, t0: t0 + g0, t1: t1 - g1, tilt });
    }
    if (o.reverse) bands.reverse();
    ctx.save();
    ctx.clip(pathOf(poly));
    bands.forEach((bd, i) => {
      const k = wk.stagger(pr, i, bands.length, 0, 1, 0.25);
      if (k <= 0) return;
      const flip = i % 2 === 1, ta = flip ? bd.t1 : bd.t0, tb = flip ? bd.t0 : bd.t1, len = tb - ta;
      const pa = [ux * ta + nx * bd.d, uy * ta + ny * bd.d], pb = [ux * tb + nx * (bd.d + len * bd.tilt), uy * tb + ny * (bd.d + len * bd.tilt)];
      M.stroke(ctx, pa, pb, { u, color: o.color, nib, alpha: o.alpha, progress: k, dwell: gap > 0, seed: (o.seed ?? 1) * 17 + i });
    });
    ctx.restore();
  };

  /**
   * 几笔松散的大笔触（天空、地面）：在一个范围里平行地扫几笔，长短不一、互相错开，可部分重叠。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, u:number, color:string, count?:number, angle?:number, nib?:number, alpha?:number, progress?:number, seed?:number}} o
   *   x, y, w, h 为这几笔所占的范围
   */
  M.swash = function (ctx, o) {
    const u = o.u, n = o.count ?? 4, nib = o.nib ?? 46 * u, a = o.angle ?? -0.12, ux = Math.cos(a), uy = Math.sin(a), r = wk.rng(o.seed ?? 3);
    for (let i = 0; i < n; i++) {
      const k = wk.stagger(o.progress ?? 1, i, n, 0, 1, 0.3);
      const y = o.y + nib / 2 + ((o.h - nib) * i) / Math.max(1, n - 1), len = o.w * r.range(0.55, 1), x0 = o.x + (o.w - len) * r();
      if (k <= 0) continue;
      const flip = i % 2 === 1, p0 = [x0, y - (uy * len) / 2], p1 = [x0 + ux * len, y + (uy * len) / 2];
      M.stroke(ctx, flip ? p1 : p0, flip ? p0 : p1, { u, color: o.color, nib, alpha: o.alpha ?? 0.8, progress: k, seed: (o.seed ?? 3) * 7 + i });
    }
  };

  /**
   * 树冠：先用亮绿和暗绿各扫几笔短色带（方向略有变化），再用针管笔绕着画一圈松散的波浪轮廓。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, u:number, progress?:number, line?:number, seed?:number}} o
   *   x, y 为树冠中心，r 为半径；progress 上色进度，line 轮廓进度
   */
  M.foliage = function (ctx, o) {
    const { x, y, r, u } = o, rg = wk.rng(o.seed ?? 6), pr = o.progress ?? 1, nib = r * 0.3;
    const lumps = [[0, 0, 0.82], [-0.5, 0.2, 0.52], [0.52, 0.16, 0.56], [-0.12, -0.42, 0.56], [0.3, -0.34, 0.46]];
    const strokes = [];
    // 亮绿：每个叶团两三笔，方向大致一致，铺到轮廓边上但不涂满
    for (let i = 0; i < 12; i++) {
      const [lx, ly, lr] = lumps[i % lumps.length], a = -0.7 + rg.range(-0.3, 0.3), len = r * lr * rg.range(1.0, 1.5);
      const cx = x + (lx * 1.15 + rg.range(-0.35, 0.35) * lr) * r, cy = y + (ly * 1.15 + rg.range(-0.4, 0.4) * lr) * r;
      strokes.push({ a: [cx - (Math.cos(a) * len) / 2, cy - (Math.sin(a) * len) / 2], b: [cx + (Math.cos(a) * len) / 2, cy + (Math.sin(a) * len) / 2], dark: false });
    }
    // 暗绿：背光的右下再压几笔短的
    for (let i = 0; i < 5; i++) {
      const a = -0.6 + rg.range(-0.3, 0.3), len = r * rg.range(0.4, 0.7), cx = x + r * rg.range(0.0, 0.6), cy = y + r * rg.range(0.1, 0.55);
      strokes.push({ a: [cx - (Math.cos(a) * len) / 2, cy - (Math.sin(a) * len) / 2], b: [cx + (Math.cos(a) * len) / 2, cy + (Math.sin(a) * len) / 2], dark: true });
    }
    strokes.forEach((st, i) => {
      const k = wk.stagger(pr, i, strokes.length, 0, 1, 0.5);
      if (k > 0) M.stroke(ctx, st.a, st.b, { u, color: st.dark ? P.pine : P.green, nib: nib * (st.dark ? 0.8 : 1), alpha: st.dark ? 0.6 : 0.62, progress: k, seed: (o.seed ?? 6) + i });
    });
    const kl = o.line ?? 0;
    if (kl > 0) {
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const a = -2.4 + (i / 60) * (TAU + 0.3), bump = 1 + 0.1 * Math.sin(i * 1.9) + 0.06 * Math.sin(i * 0.7 + 1);
        pts.push([x + Math.cos(a) * r * 1.02 * bump, y + Math.sin(a) * r * 0.9 * bump]);
      }
      M.ink(ctx, pts, { u, width: 2.6 * u, curve: true, progress: kl, seed: (o.seed ?? 6) + 50 });
    }
  };

  // ───────────── 高光笔与文字 ─────────────

  /**
   * 白色高光笔：不透明的白线（短线、反光斜线），最后画。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {{u:number, width?:number, progress?:number}} o
   */
  M.gel = function (ctx, pts, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const path = C.smoothPath(pts, 3 * o.u), end = path.total * pr;
    ctx.save();
    ctx.strokeStyle = P.white;
    ctx.lineWidth = o.width ?? 5 * o.u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < path.pts.length && path.len[i] <= end; i++) i ? ctx.lineTo(path.pts[i][0], path.pts[i][1]) : ctx.moveTo(path.pts[i][0], path.pts[i][1]);
    ctx.stroke();
    ctx.restore();
  };

  /** 高光点：一组白点依次点上。o: { u, r?, progress } */
  M.dots = function (ctx, pts, o) {
    ctx.save();
    ctx.fillStyle = P.white;
    pts.forEach(([x, y, k = 1], i) => {
      const p = wk.stagger(o.progress ?? 1, i, pts.length, 0, 1, 0.5);
      if (p <= 0) return;
      ctx.beginPath();
      ctx.arc(x, y, (o.r ?? 4.5 * o.u) * k * Math.min(1, p * 2), 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  };

  /**
   * 手写字（针管笔写的标注、落款、招牌字）：逐字写出；bold 时描边加粗。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, bold?:boolean|number, progress?:number, align?:CanvasTextAlign, rotate?:number}} o y 为基线
   * @returns {number} 整行宽度
   */
  M.write = function (ctx, text, o) {
    const chars = [...text];
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.rotate) ctx.rotate(o.rotate);
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = ctx.strokeStyle = o.color || P.ink;
    ctx.lineJoin = 'round';
    const bold = o.bold === true ? 0.05 : o.bold || 0;
    ctx.lineWidth = o.size * bold;
    const total = ctx.measureText(text).width;
    let x = o.align === 'center' ? -total / 2 : o.align === 'right' ? -total : 0;
    chars.forEach((ch, i) => {
      const w = ctx.measureText(ch).width, k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.3);
      if (k > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - o.size * 0.1, -o.size * 1.15, (w + o.size * 0.2) * k, o.size * 1.6);
        ctx.clip();
        ctx.fillText(ch, x, 0);
        if (bold) ctx.strokeText(ch, x, 0);
        ctx.restore();
      }
      x += w;
    });
    ctx.restore();
    return total;
  };
})();
