/* lineart 工具包 —— 挂在 wk.line 下。依赖 wk.c2d（canvas2d）。
 * 技术图与图解的共同语言：干净的线按进度画出来、尺寸线、引线标注、剖面排线、箭头、网格、等距投影。
 * 所有函数直接画在传入的 ctx 上（调用方先设好 strokeStyle / lineWidth 或通过参数传入）。
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。尺寸为实际像素。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const L = (wk.line = {});
  const TAU = Math.PI * 2;

  function len(pts) {
    let s = 0;
    for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return s;
  }

  /**
   * 折线按进度画出（从第一点到最后一点）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {{color?:string, width?:number, progress?:number, closed?:boolean, dash?:number[], alpha?:number, cap?:CanvasLineCap}} [o]
   * @returns {number[]|null} 当前笔尖位置（画到哪），进度为 0 时为 null
   */
  L.path = function (ctx, pts, o = {}) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0 || pts.length < 2) return null;
    const P = o.closed ? [...pts, pts[0]] : pts;
    const total = len(P), end = total * pr;
    ctx.save();
    if (o.color) ctx.strokeStyle = o.color;
    if (o.width) ctx.lineWidth = o.width;
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.lineCap = o.cap || 'round';
    ctx.lineJoin = 'round';
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]);
    let acc = 0, tip = P[0];
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i];
      const d = Math.hypot(x1 - x0, y1 - y0);
      if (acc + d >= end) {
        const k = d ? (end - acc) / d : 0;
        tip = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
        ctx.lineTo(tip[0], tip[1]);
        break;
      }
      ctx.lineTo(x1, y1);
      tip = [x1, y1];
      acc += d;
    }
    if (o.closed && pr >= 1) ctx.closePath();
    ctx.stroke();
    ctx.restore();
    return tip;
  };

  /** 圆 / 圆弧的点列（a0→a1，顺时针为正）。 */
  L.arcPts = function (cx, cy, r, a0 = 0, a1 = TAU, n = 48, ry = r) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]);
    }
    return out;
  };

  /** 圆按进度画出（从 a0 起）。o 同 L.path。 */
  L.circle = function (ctx, cx, cy, r, o = {}) {
    return L.path(ctx, L.arcPts(cx, cy, r, o.a0 ?? -Math.PI / 2, (o.a0 ?? -Math.PI / 2) + TAU, Math.max(24, Math.round(r / 3)), o.ry ?? r), o);
  };

  /** 矩形按进度画出（左上角起顺时针）。 */
  L.rect = function (ctx, x, y, w, h, o = {}) {
    return L.path(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { ...o, closed: true });
  };

  /**
   * 箭头：线 + 实心三角箭头（箭头在线画完后出现）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 路径（最后一点为箭头尖）
   * @param {{color?:string, width?:number, head?:number, progress?:number, double?:boolean}} [o]
   */
  L.arrow = function (ctx, pts, o = {}) {
    const pr = wk.clamp(o.progress ?? 1);
    const tip = L.path(ctx, pts, { ...o, progress: pr });
    if (!tip || pr < 0.98) return;
    const head = o.head ?? (o.width ?? ctx.lineWidth) * 5;
    const tri = (a, b) => {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ctx.save();
      ctx.fillStyle = o.color || ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[0] - Math.cos(ang - 0.38) * head, b[1] - Math.sin(ang - 0.38) * head);
      ctx.lineTo(b[0] - Math.cos(ang + 0.38) * head, b[1] - Math.sin(ang + 0.38) * head);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    tri(pts[pts.length - 2], pts[pts.length - 1]);
    if (o.double) tri(pts[1], pts[0]);
  };

  /**
   * 文字标签（等宽或无衬线），可按进度逐字出现。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, family?:string, weight?:string, align?:CanvasTextAlign, baseline?:CanvasTextBaseline, progress?:number, rotate?:number}} o
   * @returns {number} 文字宽度
   */
  L.label = function (ctx, text, o) {
    const pr = wk.clamp(o.progress ?? 1);
    ctx.save();
    ctx.font = wk.font(o.family || 'JetBrains Mono', Math.round(o.size), o.weight || '');
    ctx.fillStyle = o.color || ctx.strokeStyle;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    const w = ctx.measureText(text).width;
    if (pr > 0) {
      ctx.translate(o.x, o.y);
      if (o.rotate) ctx.rotate(o.rotate);
      const chars = [...text];
      const shown = chars.slice(0, Math.ceil(chars.length * pr)).join('');
      if (o.align === 'center' || o.align === 'right') {
        // 居中 / 右对齐时整行一起淡入，避免逐字时位置跳动
        ctx.globalAlpha *= wk.ease.sineInOut(pr);
        ctx.fillText(text, 0, 0);
      } else ctx.fillText(shown, 0, 0);
    }
    ctx.restore();
    return w;
  };

  /**
   * 尺寸线：两端界线 + 中间带双箭头的尺寸线 + 数字，按进度画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[]} a @param {number[]} b 被标注的两点
   * @param {{offset:number, text:string, size:number, color?:string, width?:number, progress?:number, family?:string}} o offset 尺寸线离开被标注边的距离（正值在左手侧）
   */
  L.dimension = function (ctx, a, b, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d, off = o.offset;
    const a2 = [a[0] + nx * off, a[1] + ny * off], b2 = [b[0] + nx * off, b[1] + ny * off];
    const ext = Math.sign(off) * (o.size * 0.5);
    const w = o.width ?? 1.2;
    L.path(ctx, [a, [a2[0] + nx * ext, a2[1] + ny * ext]], { color: o.color, width: w, progress: wk.seg(pr, 0, 0.3) });
    L.path(ctx, [b, [b2[0] + nx * ext, b2[1] + ny * ext]], { color: o.color, width: w, progress: wk.seg(pr, 0, 0.3) });
    const m = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2];
    const k = wk.seg(pr, 0.25, 0.8);
    if (k > 0) {
      const p0 = [m[0] - (dx / 2) * k, m[1] - (dy / 2) * k], p1 = [m[0] + (dx / 2) * k, m[1] + (dy / 2) * k];
      L.arrow(ctx, [m, p1], { color: o.color, width: w, head: o.size * 0.55 });
      L.arrow(ctx, [m, p0], { color: o.color, width: w, head: o.size * 0.55 });
    }
    const kt = wk.seg(pr, 0.7, 1);
    if (kt > 0) {
      ctx.save();
      ctx.translate(m[0] + nx * o.size * 0.75 * Math.sign(off || 1), m[1] + ny * o.size * 0.75 * Math.sign(off || 1));
      let ang = Math.atan2(dy, dx);
      if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
      ctx.rotate(ang);
      L.label(ctx, o.text, { x: 0, y: 0, size: o.size, color: o.color, align: 'center', progress: kt, family: o.family });
      ctx.restore();
    }
  };

  /**
   * 引线标注：从被标注点出发的折线 + 端点小圆 + 文字（可带编号圆圈）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[]} from 被标注点
   * @param {number[]} to   文字所在的端点
   * @param {{text:string, size:number, color?:string, width?:number, progress?:number, num?:string|number, family?:string, dot?:boolean}} o
   */
  L.callout = function (ctx, from, to, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const right = to[0] >= from[0];
    const elbow = [to[0] - (right ? 1 : -1) * o.size * 1.2, to[1]];
    const color = o.color || ctx.strokeStyle;
    if (o.dot !== false) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha *= wk.seg(pr, 0, 0.15);
      ctx.beginPath();
      ctx.arc(from[0], from[1], (o.width ?? 1.4) * 2.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    L.path(ctx, [from, elbow, to], { color, width: o.width ?? 1.4, progress: wk.seg(pr, 0.05, 0.6) });
    const kt = wk.seg(pr, 0.55, 1);
    if (kt <= 0) return;
    let x = to[0] + (right ? 1 : -1) * o.size * 0.4;
    if (o.num !== undefined) {
      const r = o.size * 0.62, cx = x + (right ? r : -r);
      ctx.save();
      ctx.globalAlpha *= kt;
      ctx.strokeStyle = color;
      ctx.lineWidth = o.width ?? 1.4;
      ctx.beginPath();
      ctx.arc(cx, to[1], r, 0, TAU);
      ctx.stroke();
      ctx.restore();
      L.label(ctx, String(o.num), { x: cx, y: to[1], size: o.size * 0.75, color, align: 'center', progress: kt, family: o.family });
      x = cx + (right ? r + o.size * 0.35 : -r - o.size * 0.35);
    }
    L.label(ctx, o.text, { x, y: to[1], size: o.size, color, align: right ? 'left' : 'right', progress: kt, family: o.family });
  };

  /**
   * 剖面线：多边形内的 45° 平行细线（按进度一根根画出）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} poly
   * @param {{spacing:number, angle?:number, color?:string, width?:number, progress?:number}} o
   */
  L.hatch = function (ctx, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
    const a = o.angle ?? Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    ctx.save();
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    if (o.color) ctx.strokeStyle = o.color;
    ctx.lineWidth = o.width ?? 1;
    const n = Math.ceil((2 * R) / o.spacing);
    const shown = Math.ceil(n * pr);
    ctx.beginPath();
    for (let i = 0; i < shown; i++) {
      const d = -R + i * o.spacing;
      ctx.moveTo(cx - sa * d - ca * R, cy + ca * d - sa * R);
      ctx.lineTo(cx - sa * d + ca * R, cy + ca * d + sa * R);
    }
    ctx.stroke();
    ctx.restore();
  };

  /**
   * 网格背景：细格 + 每 major 格一道粗线。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, step:number, major?:number, color:string, alpha?:number, majorAlpha?:number, width?:number}} o
   */
  L.grid = function (ctx, o) {
    ctx.save();
    ctx.strokeStyle = o.color;
    ctx.lineWidth = o.width ?? 1;
    const major = o.major ?? 5;
    const draw = (alpha, every) => {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0, x = o.x; x <= o.x + o.w + 0.5; x += o.step, i++) if (i % every === 0) { ctx.moveTo(x, o.y); ctx.lineTo(x, o.y + o.h); }
      for (let i = 0, y = o.y; y <= o.y + o.h + 0.5; y += o.step, i++) if (i % every === 0) { ctx.moveTo(o.x, y); ctx.lineTo(o.x + o.w, y); }
      ctx.stroke();
    };
    draw(o.alpha ?? 0.12, 1);
    draw(o.majorAlpha ?? 0.25, major);
    ctx.restore();
  };

  // ───────────── 等距投影 ─────────────

  /**
   * 等距投影：世界坐标 (x, y, z)（z 向上）→ 画面坐标。原点 (ox, oy)，单位长度 k 像素。
   * @param {{ox:number, oy:number, k:number}} cam
   * @returns {(x:number, y:number, z?:number) => number[]}
   */
  L.iso = function (cam) {
    const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
    return (x, y, z = 0) => [cam.ox + (x - y) * c * cam.k, cam.oy + (x + y) * s * cam.k - z * cam.k];
  };

  /**
   * 等距立方体：三个可见面（顶、左、右）按给定颜色填充并描边。h 随 grow 0→1 从地面升起。
   * @param {CanvasRenderingContext2D} ctx
   * @param {(x:number,y:number,z?:number)=>number[]} P 由 L.iso 得到的投影
   * @param {{x:number, y:number, z?:number, w:number, d:number, h:number, top:string, left:string, right:string, line?:string, width?:number, grow?:number, alpha?:number}} o
   */
  L.box = function (ctx, P, o) {
    const g = wk.clamp(o.grow ?? 1);
    if (g <= 0) return;
    const z0 = o.z ?? 0, h = o.h * wk.ease.cubicOut(g);
    const { x, y, w, d } = o;
    const face = (pts, fill) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (o.line) { ctx.strokeStyle = o.line; ctx.lineWidth = o.width ?? 1.5; ctx.lineJoin = 'round'; ctx.stroke(); }
    };
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    face([P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)], o.left);
    face([P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z0 + h), P(x + w, y, z0 + h)], o.right);
    face([P(x, y, z0 + h), P(x + w, y, z0 + h), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)], o.top);
    ctx.restore();
  };

  /** 颜色加减明度（#rrggbb, k -1..1）。用于等距体三面的明暗。 */
  L.shade = function (hex, k) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const t = k > 0 ? 255 : 0, a = Math.abs(k);
    return `rgb(${c.map((v) => Math.round(v + (t - v) * a)).join(',')})`;
  };

  // ───────────── 取景 ─────────────

  /** 以画内点为中心放大取景（主画布）。 */
  L.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };

  /** 两个取景之间插值（倍数按对数插值）。 */
  L.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  /** 齿轮外形点列：z 个齿，外径 r，齿高 th，转角 rot。 */
  L.gearPts = function (cx, cy, r, z, th, rot = 0) {
    const out = [], n = z * 4;
    for (let i = 0; i <= n; i++) {
      const a = rot + (i / n) * TAU;
      const phase = i % 4;
      const rr = phase === 1 || phase === 2 ? r : r - th;
      out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return out;
  };

  void C;
})();
