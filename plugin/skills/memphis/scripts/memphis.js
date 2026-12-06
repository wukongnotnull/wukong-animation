/* 孟菲斯 · 风格积木 —— 挂在 wk.memphis 下。依赖 wk.vg（svg-gsap）。
 * 孟菲斯的画面：粉、薄荷、柠檬黄、天蓝等糖果色平涂，粗黑描边，到处是波浪线、锯齿、圆点、三角、
 * 半圆、格纹的小图形，像撒了一桌彩纸；图形回弹弹出、扭动、互相变形，热闹而俏皮。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const M = (wk.memphis = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  M.palette = { bg: '#FFF4E4', pink: '#FF8FB1', mint: '#7FDCC0', yellow: '#FFD84D', blue: '#5AB8F0', purple: '#A98BFF', coral: '#FF6B5B', ink: '#1C1C1C' };
  const P = M.palette;
  M.colors = [P.pink, P.mint, P.yellow, P.blue, P.purple, P.coral];

  /** 底：奶白底上一层极淡的圆点格（缓存）。 */
  M.bg = function (ctx, s) {
    const img = wk.c2d.cached(`memphis-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(28,28,28,0.08)';
      const st = 36 * s.u;
      for (let y = st / 2; y < h; y += st) for (let x = ((y / st) % 2) * st / 2; x < w; x += st) { g.beginPath(); g.arc(x, y, 3 * s.u, 0, TAU); g.fill(); }
    });
    ctx.fillStyle = P.bg; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /** 波浪线（粗黑或彩色），phase 让它扭动；k 从左画出。 */
  M.squiggle = function (ctx, x, y, len, amp, phase, color, width, k = 1) {
    const n = 40, end = Math.ceil(n * wk.clamp(k));
    if (end < 2) return;
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= end; i++) { const q = i / n; const px = x + q * len, py = y + Math.sin(q * TAU * 2 + phase) * amp; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
    ctx.restore();
  };

  /** 锯齿线。 */
  M.zigzag = function (ctx, x, y, len, amp, n, color, width, k = 1) {
    const pts = [];
    const m = Math.ceil(n * 2 * wk.clamp(k));
    for (let i = 0; i <= m; i++) pts.push([x + (i / (n * 2)) * len, y + (i % 2 ? -amp : amp)]);
    if (pts.length > 1) V.draw(ctx, pts, { stroke: color, width, closed: false, cap: 'round' });
  };

  /**
   * 一个彩纸小图形：kind 'circle' | 'tri' | 'half' | 'ring' | 'square' | 'dots' | 'grid' | 'star'，
   * 黑描边 + 偏移的黑影（硬投影）；pop 0..1 回弹弹出。
   */
  M.piece = function (ctx, s, o) {
    const pop = wk.clamp(o.pop ?? 1);
    if (pop <= 0) return;
    const sc = V.backOut(pop, 2.4), r = o.size / 2, u = s.u, lw = (o.line ?? 5) * u;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? 0);
    ctx.scale(sc, sc);
    const path = new Path2D();
    switch (o.kind) {
      case 'circle': path.arc(0, 0, r, 0, TAU); break;
      case 'tri': path.moveTo(0, -r); path.lineTo(r, r * 0.8); path.lineTo(-r, r * 0.8); path.closePath(); break;
      case 'half': path.arc(0, r * 0.4, r, Math.PI, 0); path.closePath(); break;
      case 'ring': path.arc(0, 0, r, 0, TAU); path.arc(0, 0, r * 0.5, 0, TAU, true); break;
      case 'square': path.rect(-r, -r, 2 * r, 2 * r); break;
      case 'star': { const pts = V.star(0, 0, r, 5, 0.5); pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); break; }
      default: path.rect(-r, -r, 2 * r, 2 * r);
    }
    ctx.save(); ctx.translate(8 * u, 8 * u); ctx.fillStyle = P.ink; ctx.fill(path, 'evenodd'); ctx.restore();
    ctx.fillStyle = o.color; ctx.fill(path, 'evenodd');
    if (o.pattern === 'dots' || o.pattern === 'stripes') {
      ctx.save(); ctx.clip(path, 'evenodd'); ctx.fillStyle = P.ink;
      if (o.pattern === 'dots') for (let y = -r; y < r; y += 16 * u) for (let x = -r; x < r; x += 16 * u) { ctx.beginPath(); ctx.arc(x, y, 3 * u, 0, TAU); ctx.fill(); }
      else for (let x = -r * 2; x < r * 2; x += 18 * u) { ctx.save(); ctx.translate(x, 0); ctx.rotate(0.6); ctx.fillRect(-3 * u, -r * 2, 6 * u, r * 4); ctx.restore(); }
      ctx.restore();
    }
    ctx.lineWidth = lw; ctx.strokeStyle = P.ink; ctx.lineJoin = 'round'; ctx.stroke(path);
    ctx.restore();
  };

  /**
   * 变形块：在几个点列形之间按 keys 变形（vg.morph），黑描边加硬投影。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {number[][][]} shapes @param {number} k 0..shapes.length-1 的连续值
   */
  M.morphing = function (ctx, s, shapes, k, color) {
    const i = Math.min(shapes.length - 2, Math.floor(k)), f = wk.ease.cubicInOut(wk.clamp(k - i));
    const pts = V.morph(shapes[i], shapes[i + 1], f, 120);
    const u = s.u;
    V.draw(ctx, pts.map(([x, y]) => [x + 10 * u, y + 10 * u]), { fill: P.ink });
    V.draw(ctx, pts, { fill: color, stroke: P.ink, width: 6 * u });
  };

  /** 标题：粗黑体字，每字彩色 + 黑描边 + 硬投影，逐字回弹，之后轻轻跳动。 */
  M.title = function (ctx, s, text, o) {
    const u = s.u;
    const each = (shadow) => (i, ch, n) => {
      const ki = wk.stagger(o.k, i, n, 0, 1, 0.55);
      if (ki <= 0) return { skip: true };
      const bob = Math.sin((o.t ?? 0) * 5 + i) * 6 * u * wk.clamp((o.k - 0.9) * 10);
      const off = shadow ? 9 * u : 0;
      return { dx: off, dy: off + bob + (1 - V.backOut(ki, 2.6)) * 40 * u, scale: V.backOut(ki, 2.6), rot: Math.sin(i * 1.7) * 0.06, color: shadow ? P.ink : M.colors[i % M.colors.length] };
    };
    // 先画黑色硬投影，再画彩色字
    V.chars(ctx, text, { x: o.x, y: o.y, size: o.size, weight: '900', align: 'center', tracking: 0.04, each: each(true) });
    V.chars(ctx, text, { x: o.x, y: o.y, size: o.size, weight: '900', align: 'center', tracking: 0.04, each: each(false) });
  };
})();
