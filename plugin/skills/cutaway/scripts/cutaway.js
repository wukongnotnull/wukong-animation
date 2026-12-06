/* 线稿剖面 · 风格积木 —— 挂在 wk.cutaway 下。依赖 wk.c2d、wk.line（lineart）。
 * 剖面图的画面：米白底上一件东西的黑色线稿，一半保持外观，另一半被"切开"露出内部；
 * 被切到的实体画 45° 剖面线，内部的流动（热、气、水、电）用红蓝两色的流动箭头表示。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const K = (wk.cutaway = {});

  /** 米白底、墨线与两种流动色（STYLE.md「2. 色彩」） */
  K.palette = {
    bg: '#F5F2EA', ink: '#1C1C1C', soft: '#7A7A7A', fill: '#FFFFFF', shade: '#E4E0D6',
    hot: '#E4572E', cold: '#2F7FC1', liquid: '#F3C48B',
  };
  const P = K.palette;

  /** 米白底（缓存）。每帧第一句。 */
  K.bg = function (ctx, s) {
    const img = wk.c2d.cached(`cut-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.drawImage(wk.c2d.paper(w, h, { color: P.bg, seed: 6, fibers: 0, grain: 0.03, mottle: 0.015 }), 0, 0);
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 外形线（粗）。o 同 wk.line.path，另收 u。 */
  K.outline = (ctx, pts, o) => L.path(ctx, pts, { color: P.ink, width: 3 * o.u, ...o });
  /** 内部线（细）。 */
  K.inner = (ctx, pts, o) => L.path(ctx, pts, { color: P.ink, width: 1.6 * o.u, ...o });

  /**
   * 平涂一块（白或浅灰），不描边：给外观面、切面打底。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} poly
   * @param {{color?:string, alpha?:number}} [o]
   */
  K.fill = function (ctx, poly, o = {}) {
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.fillStyle = o.color || P.fill;
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /** 剖面：白底 + 45° 剖面线 + 外框线。 */
  K.section = function (ctx, poly, o) {
    K.fill(ctx, poly);
    L.hatch(ctx, poly, { spacing: (o.spacing ?? 7) * o.u, color: P.ink, width: 1 * o.u, progress: o.progress, angle: o.angle });
    L.path(ctx, poly, { color: P.ink, width: 1.6 * o.u, closed: true, progress: o.progress });
  };

  /** 外观明暗：在一个形的右侧加一条竖向浅灰暗带（左上光）。 */
  K.shadeSide = function (ctx, poly, x0, x1, o = {}) {
    ctx.save();
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${o.alpha ?? 0.14})`);
    ctx.fillStyle = g;
    ctx.fillRect(x0, -1e5, x1 - x0, 2e5);
    ctx.restore();
  };

  /**
   * 切开：只在 clip 矩形里画 draw（内部），矩形随 progress 从切线向一侧打开。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, progress:number, dir?:1|-1}} o 切开区域（progress 1 时全开）
   * @param {(ctx:CanvasRenderingContext2D)=>void} draw
   */
  K.cut = function (ctx, o, draw) {
    const k = wk.ease.cubicInOut(wk.clamp(o.progress));
    if (k <= 0) return;
    ctx.save();
    ctx.beginPath();
    const w = o.w * k;
    if ((o.dir ?? 1) > 0) ctx.rect(o.x, o.y, w, o.h); else ctx.rect(o.x + o.w - w, o.y, w, o.h);
    ctx.clip();
    draw(ctx);
    ctx.restore();
  };

  /**
   * 流动箭头：沿一条路径排列的一串小箭头（或虚线段），随时间向前流动，循环。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 路径
   * @param {{color:string, t:number, speed?:number, gap?:number, size?:number, alpha?:number, u:number}} o speed 像素/秒
   */
  K.flow = function (ctx, pts, o) {
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
    const gap = (o.gap ?? 34) * o.u, size = (o.size ?? 9) * o.u, off = ((o.t * (o.speed ?? 60) * o.u) % gap + gap) % gap;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.fillStyle = o.color;
    for (let d = off; d < total; d += gap) {
      let t = d, i = 0;
      while (i < segs.length - 1 && t > segs[i]) { t -= segs[i]; i++; }
      const k = segs[i] ? t / segs[i] : 0;
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, a = Math.atan2(y1 - y0, x1 - x0);
      const fade = Math.min(1, d / (gap * 1.5), (total - d) / (gap * 1.5));
      ctx.globalAlpha = (o.alpha ?? 1) * Math.max(0, fade);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.6, -size * 0.6);
      ctx.lineTo(-size * 0.2, 0);
      ctx.lineTo(-size * 0.6, size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  /** 引线标注（墨色、细）。参数同 wk.line.callout，另收 u。 */
  K.callout = (ctx, from, to, o) => L.callout(ctx, from, to, { color: P.ink, width: 1.3 * o.u, size: 30 * o.u, family: 'Noto Sans SC', ...o });

  /** 标题与结论：左上角标题、下方一行结论（可用颜色强调关键词）。 */
  K.title = function (ctx, text, o) {
    L.label(ctx, text, { x: o.x, y: o.y, size: o.size, color: P.ink, family: 'Noto Sans SC', weight: '800', progress: o.progress });
  };
  K.text = (ctx, text, o) => L.label(ctx, text, { color: P.ink, family: 'Noto Sans SC', ...o });
})();
