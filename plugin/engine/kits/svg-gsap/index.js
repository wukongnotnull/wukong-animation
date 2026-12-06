/* svg-gsap 工具包 —— 挂在 wk.vg 下。依赖 wk.c2d（canvas2d）。
 * 名字沿用规划，但不引入 gsap：这里自带可 seek 的关键帧轨道（任意时刻直接求值）、文字逐字拆分动画、
 * SVG 路径（Path2D）、形状变形插值、网格排版与遮罩揭示，供平面排版类风格使用。
 * 规则：所有函数是 t 的纯函数；随机性只来自 seed。尺寸为实际像素。
 */
(function () {
  'use strict';
  const vg = (wk.vg = {});
  const TAU = Math.PI * 2;

  /** 回弹缓动（略过头再回来），s 为过冲量。 */
  vg.backOut = (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
  /** 弹性缓动。 */
  vg.elasticOut = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);

  function easeOf(e) {
    if (typeof e === 'function') return e;
    if (e === 'backOut') return vg.backOut;
    if (e === 'elasticOut') return vg.elasticOut;
    return (e && wk.ease[e]) || wk.ease.sineInOut;
  }

  /**
   * 关键帧轨道：keys 为 [[时间, 值, 缓动?], …]（时间递增，值为数字或等长数组），返回 t 时刻的值。
   * 缓动写在后一个关键帧上，表示"从上一帧到这一帧"的过渡方式；t 在首尾之外取首尾值。
   * @param {Array<[number, number|number[], (string|Function)?]>} keys
   * @param {number} t
   * @returns {number|number[]}
   */
  vg.track = function (keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1];
        const k = easeOf(e)((t - t0) / Math.max(1e-9, t1 - t0));
        return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * k) : v0 + (v1 - v0) * k;
      }
    }
    return keys[keys.length - 1][1];
  };

  /**
   * 进出场：在 [inAt, inAt + dur] 进场（0→1），在 [outAt, outAt + dur] 退场（1→0）。返回 0..1。
   * @param {number} t @param {number} inAt @param {number} [outAt=Infinity] @param {number} [dur=0.5] @param {string|Function} [ease]
   */
  vg.inOut = function (t, inAt, outAt = Infinity, dur = 0.5, ease) {
    const e = easeOf(ease || 'cubicOut');
    return e(wk.clamp((t - inAt) / dur)) * (1 - wk.ease.sineInOut(wk.clamp((t - outAt) / dur)));
  };

  const paths = new Map();
  /** SVG 路径字符串 → Path2D（缓存）。 */
  vg.path = function (d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  };

  /**
   * 画一个形：Path2D 或点列，可填色、描边，可平移旋转缩放（围绕 origin）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {Path2D|number[][]} shape
   * @param {{fill?:string, stroke?:string, width?:number, x?:number, y?:number, rot?:number, scale?:number|number[], origin?:number[], alpha?:number, blend?:GlobalCompositeOperation, dash?:number[]}} o
   */
  vg.draw = function (ctx, shape, o = {}) {
    const p = shape instanceof Path2D ? shape : vg.polyPath(shape, o.closed !== false);
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.blend) ctx.globalCompositeOperation = o.blend;
    ctx.translate(o.x ?? 0, o.y ?? 0);
    const [ox, oy] = o.origin || [0, 0];
    ctx.translate(ox, oy);
    if (o.rot) ctx.rotate(o.rot);
    if (o.scale !== undefined) { const [sx, sy] = Array.isArray(o.scale) ? o.scale : [o.scale, o.scale]; ctx.scale(sx, sy); }
    ctx.translate(-ox, -oy);
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(p); }
    if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.width ?? 2; ctx.lineJoin = 'round'; ctx.lineCap = o.cap || 'round'; if (o.dash) ctx.setLineDash(o.dash); ctx.stroke(p); }
    ctx.restore();
  };

  /** 点列 → Path2D。 */
  vg.polyPath = function (pts, closed = true) {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    if (closed) p.closePath();
    return p;
  };

  /** 常用几何形的点列：正多边形（n 边）、星形（n 角，内径比 inner）。 */
  vg.ngon = (cx, cy, r, n, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + (i / n) * TAU) * r, cy + Math.sin(rot + (i / n) * TAU) * r]);
  vg.star = (cx, cy, r, n, inner = 0.45, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const rr = i % 2 ? r * inner : r; const a = rot + (i / (n * 2)) * TAU; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });

  /** 把点列按弧长重采样成 n 个点（闭合）。用于不同形之间的变形。 */
  vg.resample = function (pts, n, closed = true) {
    const P = closed ? [...pts, pts[0]] : pts;
    const seg = [];
    let total = 0;
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); total += d; }
    const out = [];
    for (let k = 0; k < n; k++) {
      let s = (total * k) / n, i = 0;
      while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
      const q = seg[i] ? s / seg[i] : 0;
      out.push([P[i][0] + (P[i + 1][0] - P[i][0]) * q, P[i][1] + (P[i + 1][1] - P[i][1]) * q]);
    }
    return out;
  };

  /** 圆的点列。 */
  vg.circlePts = (cx, cy, r, n = 64) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU - Math.PI / 2) * r, cy + Math.sin((i / n) * TAU - Math.PI / 2) * r]);

  /**
   * 形变：两个点列（会各自重采样到 n 点，并对齐起点）按 k 插值。
   * @param {number[][]} a @param {number[][]} b @param {number} k @param {number} [n=96]
   */
  vg.morph = function (a, b, k, n = 96) {
    const A = vg.resample(a, n), B = vg.resample(b, n);
    // 对齐：选使总距离最小的起点偏移
    let best = 0, bd = Infinity;
    for (let off = 0; off < n; off += 2) { let d = 0; for (let i = 0; i < n; i += 4) { const q = B[(i + off) % n]; d += (A[i][0] - q[0]) ** 2 + (A[i][1] - q[1]) ** 2; } if (d < bd) { bd = d; best = off; } }
    return A.map((p, i) => { const q = B[(i + best) % n]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; });
  };

  /** 字体字符串。 */
  vg.font = (family, size, weight = '') => wk.font(family, Math.round(size), weight);

  /** 量文字宽度。 */
  vg.measure = function (ctx, text, family, size, weight) {
    ctx.save();
    ctx.font = vg.font(family, size, weight);
    const w = ctx.measureText(text).width;
    ctx.restore();
    return w;
  };

  /**
   * 逐字排版动画：把一行文字拆成字，each(i, ch, n) 返回每个字的变换 { dx, dy, rot, scale, alpha, color, skip }。
   * 字按自然字距排好（align 决定整行对齐），变换围绕每个字的中心。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, family?:string, weight?:string, color?:string, align?:'left'|'center'|'right', tracking?:number, each?:(i:number, ch:string, n:number)=>object, baseline?:CanvasTextBaseline}} o
   * @returns {{x:number, w:number, boxes:{x:number,w:number,ch:string}[]}}
   */
  vg.chars = function (ctx, text, o) {
    const chars = [...text], fam = o.family || 'Noto Sans SC';
    ctx.save();
    ctx.font = vg.font(fam, o.size, o.weight || '');
    ctx.textBaseline = o.baseline || 'alphabetic';
    ctx.textAlign = 'center';
    const tr = (o.tracking ?? 0) * o.size;
    const ws = chars.map((c) => ctx.measureText(c).width);
    const total = ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    let x = o.align === 'center' ? o.x - total / 2 : o.align === 'right' ? o.x - total : o.x;
    const boxes = [];
    chars.forEach((ch, i) => {
      const f = o.each ? o.each(i, ch, chars.length) || {} : {};
      const cx = x + ws[i] / 2;
      boxes.push({ x, w: ws[i], ch });
      if (!f.skip && (f.alpha ?? 1) > 0) {
        ctx.save();
        ctx.globalAlpha *= f.alpha ?? 1;
        ctx.translate(cx + (f.dx ?? 0), o.y + (f.dy ?? 0));
        if (f.rot) ctx.rotate(f.rot);
        if (f.scale !== undefined) { const [sx, sy] = Array.isArray(f.scale) ? f.scale : [f.scale, f.scale]; ctx.scale(sx, sy); }
        ctx.fillStyle = f.color || o.color || '#000';
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
      x += ws[i] + tr;
    });
    ctx.restore();
    return { x: boxes.length ? boxes[0].x : o.x, w: total, boxes };
  };

  /**
   * 文字整行：一次画出，可遮罩揭示（从下往上升起，常见的排版进场）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, family?:string, weight?:string, color?:string, align?:CanvasTextAlign, rise?:number, alpha?:number, tracking?:number}} o rise 0..1：行内文字从行框下方升到位（被行框裁切）
   */
  vg.line = function (ctx, text, o) {
    const rise = wk.clamp(o.rise ?? 1);
    if (rise <= 0) return;
    ctx.save();
    ctx.font = vg.font(o.family || 'Noto Sans SC', o.size, o.weight || '');
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'alphabetic';
    const w = ctx.measureText(text).width, x0 = o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w : o.x;
    ctx.beginPath();
    ctx.rect(x0 - o.size, o.y - o.size * 1.05, w + o.size * 2, o.size * 1.35);
    ctx.clip();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.fillStyle = o.color || '#000';
    ctx.fillText(text, o.x, o.y + (1 - wk.ease.cubicOut(rise)) * o.size * 1.2);
    ctx.restore();
  };

  /**
   * 多行段落：按宽度自动换行（中文逐字、英文按词），逐行升起。返回最后一行的基线 y。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, w:number, size:number, lead?:number, family?:string, weight?:string, color?:string, progress?:number}} o
   */
  vg.paragraph = function (ctx, text, o) {
    ctx.save();
    ctx.font = vg.font(o.family || 'Noto Sans SC', o.size, o.weight || '');
    const tokens = text.match(/[A-Za-z0-9'’.,!?%-]+\s*|\s+|./gu) || [];
    const lines = [];
    let cur = '';
    for (const tk of tokens) { if (ctx.measureText(cur + tk).width > o.w && cur) { lines.push(cur.trimEnd()); cur = tk.trimStart(); } else cur += tk; }
    if (cur) lines.push(cur);
    ctx.restore();
    const lead = (o.lead ?? 1.6) * o.size, n = lines.length;
    lines.forEach((ln, i) => vg.line(ctx, ln, { ...o, y: o.y + i * lead, rise: wk.stagger(o.progress ?? 1, i, n, 0, 1, 0.6) }));
    return o.y + (n - 1) * lead;
  };

  /**
   * 网格：把版面分成 cols 栏 × rows 行（带外边距与栏间距），返回取格函数 cell(c, r, cw?, rh?) → {x, y, w, h}。
   * @param {number} W @param {number} H @param {{cols:number, rows:number, margin:number, gutter:number}} o
   */
  vg.grid = function (W, H, o) {
    const cw = (W - 2 * o.margin - (o.cols - 1) * o.gutter) / o.cols, rh = (H - 2 * o.margin - (o.rows - 1) * o.gutter) / o.rows;
    const cell = (c, r, nc = 1, nr = 1) => ({ x: o.margin + c * (cw + o.gutter), y: o.margin + r * (rh + o.gutter), w: nc * cw + (nc - 1) * o.gutter, h: nr * rh + (nr - 1) * o.gutter });
    cell.cw = cw; cell.rh = rh;
    return cell;
  };

  /**
   * 遮罩揭示：只在矩形里、按方向 dir（'right' | 'left' | 'up' | 'down'）随 k 展开的部分执行 draw。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number,y:number,w:number,h:number}} r @param {number} k @param {string} dir @param {(ctx:CanvasRenderingContext2D)=>void} draw
   */
  vg.reveal = function (ctx, r, k, dir, draw) {
    const e = wk.clamp(k);
    if (e <= 0) return;
    ctx.save();
    ctx.beginPath();
    if (dir === 'left') ctx.rect(r.x + r.w * (1 - e), r.y, r.w * e, r.h);
    else if (dir === 'up') ctx.rect(r.x, r.y + r.h * (1 - e), r.w, r.h * e);
    else if (dir === 'down') ctx.rect(r.x, r.y, r.w, r.h * e);
    else ctx.rect(r.x, r.y, r.w * e, r.h);
    ctx.clip();
    draw(ctx);
    ctx.restore();
  };

  /** 圆弧环（进度弧）：从 a0 开始画 k 圈。 */
  vg.arc = function (ctx, cx, cy, r, k, o = {}) {
    if (k <= 0) return;
    const a0 = o.a0 ?? -Math.PI / 2;
    ctx.save();
    ctx.strokeStyle = o.color || '#000';
    ctx.lineWidth = o.width ?? 4;
    ctx.lineCap = o.cap || 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a0 + TAU * wk.clamp(k));
    ctx.stroke();
    ctx.restore();
  };

  /** 以画内点为中心推拉（主画布）。 */
  vg.view = function (ctx, s, v) { ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy); };
  /** 两个取景之间插值。 */
  vg.blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
})();
