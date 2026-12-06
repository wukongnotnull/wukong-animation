/* 极简线条 · 风格积木 —— 挂在 wk.minimal 下。依赖 wk.vg（svg-gsap）。
 * 极简线条的画面：大片白底上，一根细黑线像不抬笔一样连续画下去，画出物件的轮廓，
 * 又顺势走向下一个物件；全片只有一个小小的强调色块。线条走得慢而稳，笔尖处有一个小圆点。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const M = (wk.minimal = {});

  /** 色板（STYLE.md「2. 色彩」） */
  M.palette = { paper: '#FAFAF7', ink: '#1A1A1A', accent: '#E8743B', soft: '#B5B5B0' };
  const P = M.palette;

  /** 纸面（每帧第一句）。 */
  M.paper = function (ctx, s) { ctx.fillStyle = P.paper; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); };

  /**
   * 平滑：把稀疏的控制点用 Catmull-Rom 插值成密集点列（让一笔线圆润）。
   * @param {number[][]} pts @param {number} [seg=10] 每段插值点数
   */
  M.smooth = function (pts, seg = 10) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < seg; k++) {
        const t = k / seg, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };

  const lens = new WeakMap();
  function cum(pts) {
    if (lens.has(pts)) return lens.get(pts);
    const c = [0];
    for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    lens.set(pts, c);
    return c;
  }

  /**
   * 一笔线：画出 [from, to]（0..1，按长度）之间的部分，笔尖处一个小圆点。to 前进就是画，from 前进就是收。
   * @param {CanvasRenderingContext2D} ctx @param {number[][]} pts 密集点列
   * @param {{from?:number, to:number, width:number, color?:string, dot?:boolean}} o
   * @returns {number[]|null} 笔尖位置
   */
  M.stroke = function (ctx, pts, o) {
    const c = cum(pts), L = c[c.length - 1], a = (o.from ?? 0) * L, b = wk.clamp(o.to) * L;
    if (b <= a) return null;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineWidth = o.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let started = false, tip = null;
    for (let i = 1; i < pts.length; i++) {
      if (c[i] < a) continue;
      if (c[i - 1] > b) break;
      const s0 = Math.max(a, c[i - 1]), s1 = Math.min(b, c[i]), d = c[i] - c[i - 1] || 1;
      const p = (sv) => [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * ((sv - c[i - 1]) / d), pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * ((sv - c[i - 1]) / d)];
      if (!started) { ctx.moveTo(...p(s0)); started = true; }
      tip = p(s1);
      ctx.lineTo(...tip);
    }
    ctx.stroke();
    if (o.dot !== false && tip && o.to < 1) { ctx.fillStyle = o.color || P.ink; ctx.beginPath(); ctx.arc(tip[0], tip[1], o.width * 1.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return tip;
  };

  /** 强调色块：一个小圆（或给定半径），k 0..1 由点长大。 */
  M.dot = function (ctx, x, y, r, k, color) {
    const e = V.backOut(wk.clamp(k), 1.4);
    if (e <= 0) return;
    ctx.fillStyle = color || P.accent;
    ctx.beginPath(); ctx.arc(x, y, r * e, 0, Math.PI * 2); ctx.fill();
  };

  /** 小字：细体，字距宽，淡入上浮。 */
  M.caption = (ctx, text, o) => V.line(ctx, text, { family: 'Noto Sans SC', weight: '300', color: P.ink, tracking: 0.3, ...o });
})();
