/* 彩铅科普 · 风格积木 —— 挂在 wk.cpencil 下。依赖 wk.c2d、wk.dry（drymedia）。
 * 自然笔记里的彩色铅笔插图：先用浅铅笔起稿，再顺着一个方向用短排线一层层叠色
 * （浅底色 → 同色系深色 → 补色压暗），高光处留出纸白，最后用深一号的彩铅把形收住，写上标注。
 * 这里提供纸、起稿线、定形线、方向排线叠色、手写标注与引线，以及叶片、根茎等常用几何。
 * 尺寸按 1080p 设计，长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = wk.dry;
  const K = (wk.cpencil = {});
  const TAU = Math.PI * 2;

  /** 纸、铅笔与一盒彩铅（STYLE.md「2. 色彩」） */
  K.palette = {
    paper: '#F7F2E6', // 暖白画纸
    graphite: '#8F8A84', // 起稿铅笔
    ink: '#4E4038', // 标注字、引线（深褐彩铅）
    cream: '#E9D49A', // 浅赭黄：种仁、根的底色
    ochre: '#D29A3A', // 赭黄：暖面第二层
    sienna: '#C9955F', // 浅赭石：土壤底色
    brown: '#8D5A3B', // 赭褐：种皮、土壤第二层
    umber: '#59412F', // 深褐：最暗处
    lime: '#B4D070', // 嫩绿：芽、叶的底色
    green: '#5E9C45', // 叶绿：第二层
    pine: '#2F6B4A', // 墨绿：叶的暗部、定形线
    sky: '#9CC3E2', // 天蓝：天空、冷的浅色
    violet: '#6E6596', // 蓝紫：补色，压暖色的暗部
    yellow: '#F0CB4E', // 柠檬黄：阳光
    red: '#C4553F', // 朱红：编号、重点
  };
  const P = K.palette;

  /** 暖白画纸（缓存）：细齿纹、极淡的暗角。每帧第一句。 */
  K.paper = function (ctx, s) {
    D.surface(ctx, s, { color: P.paper, tooth: 0.09, scale: 1.6, vignette: 0.08, seed: 11 });
  };

  /**
   * 画一组彩铅笔触（纸齿透出白点、multiply 叠到纸上）。参数同 wk.dry.paint，默认 grain 0.42。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o  { view?, grain?, alpha? }
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  K.layer = function (ctx, s, o, draw) {
    D.paint(ctx, s, { grain: 0.42, scale: 1.5, seed: 13, ...o }, draw);
  };

  /** 起稿线：浅铅笔、细、一道，先于一切颜色。o: { u, progress, seed } */
  K.sketch = function (g, pts, o) {
    D.line(g, pts, { width: 1.5 * o.u, color: P.graphite, alpha: 0.6, passes: 1, wobble: 0.25, taper: [0.05, 0.08], ...o });
  };

  /** 定形线：深一号的彩铅把形收住，两道、两端收尖。o: { u, color, progress, seed, weight } */
  K.contour = function (g, pts, o) {
    D.line(g, pts, { width: 2.1 * o.u * (o.weight ?? 1), color: P.umber, alpha: 0.8, passes: 2, wobble: 0.3, taper: [0.1, 0.18], ...o });
  };

  const pathCache = new WeakMap();
  /** 多边形 → Path2D（按点列对象缓存）。 */
  function pathOf(shape) {
    if (shape instanceof Path2D) return shape;
    let p = pathCache.get(shape);
    if (!p) pathCache.set(shape, (p = D.polyPath(shape)));
    return p;
  }
  /** 留白孔列表 → 「整幅减去这些孔」的路径（配 evenodd 裁切；按列表对象缓存）。 */
  function holesOf(holes) {
    let p = pathCache.get(holes);
    if (!p) {
      p = new Path2D();
      p.rect(-1e5, -1e5, 2e5, 2e5);
      for (const h of holes) p.addPath(D.polyPath(h));
      pathCache.set(holes, p);
    }
    return p;
  }

  /**
   * 方向排线（一层颜色）：在多边形内顺着 angle 铺一排排短线，线与线略有长短、轻重、角度的出入；
   * 按 progress 朝 sweep 方向扫过去。holes 里的多边形不上色（高光留白、给别的形体让位）。
   * 画在 K.layer 的回调里；多层叠色就按「浅 → 深 → 补色」多调几次，每层换一点角度。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} poly
   * @param {object} o
   * @param {number} o.u
   * @param {string} o.color
   * @param {number} [o.angle=-0.9]   排线方向（弧度）
   * @param {number} [o.spacing]      行距，默认 4.2u
   * @param {number} [o.len]          每根短线的长度，默认 44u
   * @param {number} [o.width]        笔宽，默认 2.3u
   * @param {number} [o.alpha=0.55]
   * @param {number} [o.progress=1]
   * @param {number} [o.sweep]        上色扫过的方向（弧度），默认与排线垂直
   * @param {number[][][]} [o.holes]  留白的多边形（彼此不要重叠；可以伸到 poly 外面）
   * @param {number[][]} [o.within]   再裁一道的外形（暗部月牙不要涂出形体时用）
   * @param {boolean} [o.loose]       不沿外形裁切，改为向外接椭圆的边缘渐渐稀疏（天空、背景的松散排线）
   * @param {number} [o.jitter=0.08]  角度抖动（弧度）
   * @param {number} [o.seed=1]
   */
  K.shade = function (g, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u;
    const [bx, by, bw, bh] = o.bounds || D.bbox(poly);
    const cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2;
    const a = o.angle ?? -0.9, ca = Math.cos(a), sa = Math.sin(a);
    const sp = o.spacing ?? 4.2 * u, len = o.len ?? 44 * u, width = o.width ?? 2.3 * u;
    const sw = o.sweep ?? a + Math.PI / 2, cw = Math.cos(sw), sn = Math.sin(sw);
    const ext = (Math.abs(cw) * bw + Math.abs(sn) * bh) / 2 || 1; // 外接框在扫过方向上的半宽
    const band = 0.14, front = pr * (1 + band);
    const r = wk.rng(o.seed ?? 1);
    const n = wk.noise((o.seed ?? 1) + 7);
    const jit = o.jitter ?? 0.08, alpha = o.alpha ?? 0.55;
    g.save();
    if (!o.loose) g.clip(pathOf(poly));
    if (o.within) g.clip(pathOf(o.within));
    if (o.holes && o.holes.length) g.clip(holesOf(o.holes), 'evenodd');
    g.strokeStyle = o.color;
    g.lineCap = 'round';
    for (let d = -R; d <= R; d += sp) {
      let along = -R - r() * len;
      while (along < R) {
        const L = len * r.range(0.65, 1.25);
        const jd = r.range(-0.35, 0.35) * sp, ja = r.range(-1, 1) * jit;
        const wv = r.range(0.75, 1.2), bend = r.range(-1, 1), av = r.range(0.7, 1);
        const mx = cx - sa * (d + jd) + ca * (along + L / 2), my = cy + ca * (d + jd) + sa * (along + L / 2);
        along += L * 0.7;
        if (mx < bx - L || mx > bx + bw + L || my < by - L || my > by + bh + L) continue;
        const q = ((mx - cx) * cw + (my - cy) * sn) / (2 * ext) + 0.5;
        const k = wk.clamp((front - q) / band);
        if (k <= 0) continue;
        const edge = o.loose ? 1 - wk.smoothstep(0.45, 1, Math.hypot((mx - cx) / (bw / 2), (my - cy) / (bh / 2))) : 1;
        if (edge <= 0.02) continue;
        const hx = (Math.cos(a + ja) * L) / 2, hy = (Math.sin(a + ja) * L) / 2;
        const x0 = mx - hx, y0 = my - hy, x1 = x0 + 2 * hx * k, y1 = y0 + 2 * hy * k;
        g.globalAlpha = alpha * av * edge * (0.8 + 0.2 * n.n2(mx / (90 * u), my / (90 * u)));
        g.lineWidth = width * wv;
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo((x0 + x1) / 2 - sa * bend * sp * 0.5, (y0 + y1) / 2 + ca * bend * sp * 0.5, x1, y1);
        g.stroke();
      }
    }
    g.restore();
  };

  /**
   * 叠色：同一块形体按顺序叠几层方向排线。layers 每项是一层的 K.shade 参数（可带自己的 poly 只盖一部分）；
   * progress 0→1 时各层依次铺上，后一层在前一层铺到约六成时起笔。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} poly
   * @param {Array<object>} layers  [{ color, angle?, poly?, within?, alpha?, spacing?, len? }, …]
   * @param {{u:number, progress?:number, seed?:number, holes?:number[][][], sweep?:number}} o
   */
  K.layers = function (g, poly, layers, o) {
    const pr = o.progress ?? 1;
    layers.forEach((ly, i) => {
      const k = wk.stagger(pr, i, layers.length, 0, 1, 0.4);
      if (k <= 0) return;
      K.shade(g, ly.poly || poly, { u: o.u, sweep: o.sweep, holes: o.holes, angle: -0.9 + i * 0.28, seed: (o.seed ?? 1) * 31 + i, ...ly, progress: k });
    });
  };

  // ───────────── 几何 ─────────────

  /** 闭合点列（首尾相接，给 sketch / contour 用）。 */
  K.ring = (pts) => [...pts, pts[0]];

  /**
   * 有机的闭合外形：椭圆上加一点起伏，可在某个方向压出一处凹口（豆子的脐、石子的缺口）。
   * @param {{x:number, y:number, rx:number, ry:number, rot?:number, wobble?:number, dent?:number, dentAt?:number, dentWidth?:number, n?:number, seed?:number}} o
   * @returns {number[][]}
   */
  K.blob = function (o) {
    const n = o.n ?? 40, nz = wk.noise(o.seed ?? 1), rot = o.rot ?? 0, cr = Math.cos(rot), sr = Math.sin(rot);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      let da = Math.abs(a - (o.dentAt ?? Math.PI));
      if (da > Math.PI) da = TAU - da;
      const f = 1 + (o.wobble ?? 0.03) * nz.n1(i * 0.45 + 3) - (o.dent ?? 0) * Math.exp(-(da * da) / (o.dentWidth ?? 0.16));
      const lx = Math.cos(a) * o.rx * f, ly = Math.sin(a) * o.ry * f;
      pts.push([o.x + lx * cr - ly * sr, o.y + lx * sr + ly * cr]);
    }
    return pts;
  };

  /**
   * 水滴形：上尖下圆。
   * @param {{x:number, y:number, r:number, n?:number}} o x, y 为中心，r 为最宽处的半径
   * @returns {number[][]}
   */
  K.drop = function (o) {
    const n = o.n ?? 20, pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      pts.push([o.x + o.r * 1.3 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.5), o.y - o.r * 1.5 * Math.cos(t)]);
    }
    return pts;
  };

  /**
   * 沿中线的一条粗细渐变的带子（茎、根、芽）：返回闭合多边形与平滑后的中线。
   * @param {number[][]} pts 中线控制点
   * @param {number} w0 起点宽 @param {number} w1 终点宽
   * @returns {{poly:number[][], axis:number[][], left:number[][], right:number[][]}}
   */
  K.tube = function (pts, w0, w1) {
    const sm = C.smoothPath(pts, 8).pts, left = [], right = [];
    sm.forEach(([x, y], i) => {
      const a = sm[Math.max(0, i - 1)], b = sm[Math.min(sm.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const w = wk.lerp(w0, w1, i / (sm.length - 1)) / 2;
      left.push([x - (dy / l) * w, y + (dx / l) * w]);
      right.push([x + (dy / l) * w, y - (dx / l) * w]);
    });
    return { poly: [...left, ...right.slice().reverse()], axis: sm, left, right };
  };

  /**
   * 叶片：从叶柄点沿 angle 伸出。返回 { outline, rib, veins, upper, lower, light }：
   * outline 闭合外形，rib 主脉，veins 侧脉，upper / lower 主脉两侧的半片（上半片受光），light 高光留白的小块。
   * @param {{x:number, y:number, len:number, wid:number, angle:number, bend?:number, flip?:boolean}} o flip 时两个半片对调（让受光的半片朝向光源）
   */
  K.leaf = function (o) {
    const n = 20, ca = Math.cos(o.angle), sa = Math.sin(o.angle), bend = o.bend ?? 0.1, sd = o.flip ? -1 : 1;
    const at = (ax, off) => [o.x + ca * ax - sa * off, o.y + sa * ax + ca * off];
    const up = [], low = [], rib = [], lit = [], lit2 = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, ax = t * o.len, off = bend * o.len * Math.sin(Math.PI * t);
      const hw = (o.wid / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8);
      rib.push(at(ax, off));
      up.push(at(ax, off - sd * hw));
      low.push(at(ax, off + sd * hw));
      if (t > 0.22 && t < 0.62) { lit.push(at(ax, off - sd * hw * 0.62)); lit2.push(at(ax, off - sd * hw * 0.3)); }
    }
    const veins = [];
    for (let k = 1; k <= 5; k++) {
      const i = Math.round((k / 6.4) * n), j = Math.min(n, i + 3);
      const mid = (p, q, f) => [wk.lerp(p[0], q[0], f), wk.lerp(p[1], q[1], f)];
      veins.push([rib[i], mid(rib[j], up[j], 0.5), mid(rib[j], up[j], 0.86)]);
      veins.push([rib[i], mid(rib[j], low[j], 0.5), mid(rib[j], low[j], 0.86)]);
    }
    return { outline: [...up, ...low.slice().reverse()], rib, veins, upper: [...up, ...rib.slice().reverse()], lower: [...rib, ...low.slice().reverse()], light: [...lit, ...lit2.slice().reverse()] };
  };

  // ───────────── 标注 ─────────────

  /**
   * 手写字：逐字从左往右写出。画在 K.layer 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, alpha?:number, progress?:number, align?:CanvasTextAlign}} o y 为基线
   * @returns {number} 整行宽度
   */
  K.write = function (g, text, o) {
    const chars = [...text];
    g.save();
    g.font = wk.font('Long Cang', Math.round(o.size));
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillStyle = C.rgba(o.color || P.ink, o.alpha ?? 0.92);
    const total = g.measureText(text).width;
    let x = o.align === 'center' ? o.x - total / 2 : o.align === 'right' ? o.x - total : o.x;
    chars.forEach((ch, i) => {
      const w = g.measureText(ch).width;
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.3);
      if (k > 0) {
        g.save();
        g.beginPath();
        g.rect(x - 2, o.y - o.size * 1.1, (w + 4) * k, o.size * 1.5);
        g.clip();
        g.fillText(ch, x, o.y);
        g.restore();
      }
      x += w;
    });
    g.restore();
    return total;
  };

  /**
   * 引线标注：从字旁引一根细线到所指的部位，线头点一个小圆点；先引线、后写字。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, to:number[], size:number, u:number, align?:CanvasTextAlign, color?:string, progress?:number, seed?:number}} o
   *   x, y 为字的基线位置；to 为所指的点
   */
  K.label = function (g, text, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const u = o.u, kl = wk.seg(pr, 0, 0.45), kt = wk.seg(pr, 0.35, 1);
    g.save();
    g.font = wk.font('Long Cang', Math.round(o.size));
    const tw = g.measureText(text).width;
    g.restore();
    const left = o.align === 'right' ? o.x - tw : o.align === 'center' ? o.x - tw / 2 : o.x;
    // 引线从字靠近目标的一侧出发
    const cy = o.y - o.size * 0.32;
    const from = o.to[0] < left ? [left - 8 * u, cy] : o.to[0] > left + tw ? [left + tw + 8 * u, cy] : [left + tw / 2, o.to[1] < cy ? o.y - o.size * 0.95 : o.y + o.size * 0.3];
    const mid = [wk.lerp(from[0], o.to[0], 0.5), wk.lerp(from[1], o.to[1], 0.5) - 5 * u];
    D.line(g, [o.to, mid, from], { width: 1.6 * u, color: o.color || P.ink, alpha: 0.75, passes: 1, wobble: 0.2, taper: [0.02, 0.05], progress: kl, seed: o.seed ?? 5 });
    g.save();
    g.fillStyle = C.rgba(o.color || P.ink, 0.85 * Math.min(1, kl * 4));
    g.beginPath();
    g.arc(o.to[0], o.to[1], 3.4 * u, 0, TAU);
    g.fill();
    g.restore();
    K.write(g, text, { x: left, y: o.y, size: o.size, color: o.color, progress: kt });
  };

  /**
   * 小标题：手写字 + 下面一道彩铅来回划的底线。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, size:number, u:number, line?:string, color?:string, progress?:number, align?:CanvasTextAlign, seed?:number}} o
   */
  K.heading = function (g, text, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const u = o.u;
    const tw = K.write(g, text, { x: o.x, y: o.y, size: o.size, color: o.color, align: o.align, progress: wk.seg(pr, 0, 0.7) });
    const x0 = o.align === 'center' ? o.x - tw / 2 : o.align === 'right' ? o.x - tw : o.x;
    const y = o.y + o.size * 0.22, k = wk.seg(pr, 0.6, 1);
    for (let i = 0; i < 3; i++) {
      D.line(g, [[x0 - 4 * u, y + i * 2.2 * u], [x0 + tw * 0.5, y - 2 * u + i * 2.2 * u], [x0 + tw + 6 * u, y + 1 * u + i * 2.2 * u]], { width: 2.6 * u, color: o.line || P.green, alpha: 0.6, passes: 1, wobble: 0.3, taper: [0.04, 0.1], progress: k, seed: (o.seed ?? 3) + i });
    }
  };

  /**
   * 图注：朱红圈里的编号 + 一行手写说明（「② 生根」）。x 为整行的中心。
   * @param {CanvasRenderingContext2D} g
   * @param {number|string} num
   * @param {string} text
   * @param {{x:number, y:number, size:number, u:number, progress?:number, seed?:number}} o y 为基线
   */
  K.caption = function (g, num, text, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const u = o.u, r = o.size * 0.52;
    g.save();
    g.font = wk.font('Long Cang', Math.round(o.size));
    const tw = g.measureText(text).width;
    g.restore();
    const x0 = o.x - (tw + r * 2 + 10 * u) / 2, cx = x0 + r, cy = o.y - o.size * 0.34;
    const circle = [];
    for (let i = 0; i <= 18; i++) { const a = -1.9 + (i / 18) * (TAU + 0.5); circle.push([cx + Math.cos(a) * r * (1 + 0.04 * Math.sin(i)), cy + Math.sin(a) * r * 0.96]); }
    D.line(g, circle, { width: 2 * u, color: P.red, alpha: 0.85, passes: 1, wobble: 0.2, taper: [0.05, 0.1], progress: wk.seg(pr, 0, 0.4), seed: o.seed ?? 8 });
    K.write(g, String(num), { x: cx, y: o.y - o.size * 0.06, size: o.size * 0.8, color: P.red, align: 'center', progress: wk.seg(pr, 0.25, 0.5) });
    K.write(g, text, { x: x0 + r * 2 + 10 * u, y: o.y, size: o.size, progress: wk.seg(pr, 0.4, 1) });
  };

  /**
   * 试色条：页脚的一排小色块，每块是一支彩铅来回涂的几下。
   * @param {CanvasRenderingContext2D} g
   * @param {string[]} colors
   * @param {{x:number, y:number, w:number, h:number, gap:number, u:number, progress?:number}} o
   */
  K.swatches = function (g, colors, o) {
    colors.forEach((c, i) => {
      const k = wk.stagger(o.progress ?? 1, i, colors.length, 0, 1, 0.5);
      if (k <= 0) return;
      const x = o.x + i * (o.w + o.gap);
      D.scribble(g, [[x, o.y], [x + o.w, o.y], [x + o.w, o.y + o.h], [x, o.y + o.h]], { color: c, width: 3 * o.u, spacing: 3.4 * o.u, angle: 1.25, alpha: 0.7, progress: k, seed: 40 + i });
    });
  };
})();
