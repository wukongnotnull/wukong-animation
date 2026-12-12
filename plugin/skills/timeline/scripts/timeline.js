/* 时间线积木 —— 挂在 wk.tl 下。依赖 wk.d3、wk.vg（svg-gsap）、wk.c2d。
 * 一条墨色的时间轴横穿画面：年份刻度、事件圆点、上下交错的卡片（大年份 + 一句话 + 小图标）；
 * 镜头沿着时间往前推，「现在」的标记一路走。世界坐标按年份排开，取景是平移加缩放。
 */
(function () {
  'use strict';
  const D = wk.d3;
  const tl = (wk.tl = {});

  tl.palette = { paper: '#F4EFE6', ink: '#22252A', mute: '#8A857C', line: '#22252A', accent: '#D9534F', card: '#FFFFFF', shade: 'rgba(60,40,20,0.12)', gold: '#E2A93B', teal: '#3E8E8B' };

  /** 纸面背景。 */
  tl.paper = function (ctx, s) {
    ctx.fillStyle = tl.palette.paper; ctx.fillRect(0, 0, s.W, s.H);
    const g = ctx.createRadialGradient(s.W / 2, s.H / 2, s.H * 0.3, s.W / 2, s.H / 2, s.W * 0.75);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(120,90,50,0.10)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /**
   * 取景：world x（像素，按年份比例尺排开）→ 画面 x。view = { cx, zoom }。
   * 返回 { X(x), k: zoom }，纵向以画面中线为轴。
   */
  tl.view = function (s, view) { return { X: (x) => (x - view.cx) * view.zoom + s.W / 2, Y: (y) => s.H / 2 + y * view.zoom, z: view.zoom }; };

  /** 时间轴：从 x0 画到 x0 + (x1-x0)·k，年份刻度依次出现。 */
  tl.axis = function (ctx, s, V, scale, years, k, { y = 0 } = {}) {
    const u = s.u, P = tl.palette, [x0, x1] = scale.range(), xe = x0 + (x1 - x0) * k, yy = V.Y(y);
    ctx.save(); ctx.strokeStyle = P.line; ctx.lineWidth = 4 * u * Math.max(0.6, V.z); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(V.X(x0), yy); ctx.lineTo(V.X(xe), yy); ctx.stroke();
    ctx.fillStyle = P.mute; ctx.font = wk.font('Inter', 22 * u * Math.max(0.8, V.z), '700'); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    years.forEach((yr) => { const x = scale(yr); if (x > xe) return; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(V.X(x), yy - 8 * u); ctx.lineTo(V.X(x), yy + 8 * u); ctx.stroke(); ctx.fillText(String(yr), V.X(x), yy + 16 * u * V.z); });
    ctx.restore();
  };

  /** 事件：轴上一个圆点 + 一根竖线 + 一张卡片（side 1 在上、-1 在下）。k 0..1 弹出。icon 是 (ctx, size) => void。 */
  tl.event = function (ctx, s, V, x, ev, k, { side = 1, hi = false } = {}) {
    if (k <= 0) return;
    const u = s.u, P = tl.palette, z = V.z, X = V.X(x), Y = V.Y(0), a = Math.min(1, k), pop = wk.vg.backOut(Math.min(1, k));
    const cw = 420 * u * z, ch = 290 * u * z, stem = 80 * u * z, cy = side > 0 ? Y - stem - ch : Y + stem;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, side > 0 ? Y - stem * pop : Y + stem * pop); ctx.stroke();
    ctx.fillStyle = hi ? P.accent : P.ink; ctx.beginPath(); ctx.arc(X, Y, 11 * u * z * pop, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.paper; ctx.beginPath(); ctx.arc(X, Y, 5 * u * z * pop, 0, Math.PI * 2); ctx.fill();
    ctx.translate(X, cy + ch / 2); ctx.scale(pop, pop); ctx.translate(-X, -(cy + ch / 2));
    ctx.fillStyle = P.shade; ctx.fillRect(X - cw / 2 + 6 * u, cy + 8 * u, cw, ch);
    ctx.fillStyle = P.card; ctx.fillRect(X - cw / 2, cy, cw, ch);
    ctx.fillStyle = hi ? P.accent : P.ink; ctx.fillRect(X - cw / 2, cy, cw, 8 * u * z);
    const L = X - cw / 2 + 26 * u * z;
    ctx.fillStyle = hi ? P.accent : P.ink; ctx.font = wk.font('Inter', 84 * u * z, '900'); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(String(ev.year), L, cy + 112 * u * z);
    ctx.fillStyle = P.ink; ctx.font = wk.font('Noto Sans SC', 38 * u * z, '800'); ctx.fillText(ev.title, L, cy + 180 * u * z);
    ctx.fillStyle = P.mute; ctx.font = wk.font('Noto Sans SC', 28 * u * z, '500'); ctx.fillText(ev.note || '', L, cy + 232 * u * z);
    if (ev.icon) { ctx.save(); ctx.translate(X + cw / 2 - 80 * u * z, cy + 76 * u * z); ev.icon(ctx, 56 * u * z); ctx.restore(); }
    ctx.restore();
  };

  /** 背景的大号年份（描边、很淡），跟着镜头当前看的年份走。 */
  tl.watermark = function (ctx, s, year, { alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save(); ctx.globalAlpha = 0.05 * alpha; ctx.fillStyle = tl.palette.ink; ctx.font = wk.font('Inter', 460 * u, '900'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.round(year)), s.W / 2, s.H * 0.52); ctx.restore();
  };

  /** 「现在」标记：一个倒三角 + 竖虚线，跟着时间走。 */
  tl.now = function (ctx, s, V, x, { label = '' } = {}) {
    const u = s.u, P = tl.palette, X = V.X(x), Y = V.Y(0);
    ctx.save(); ctx.strokeStyle = P.accent; ctx.lineWidth = 2 * u; ctx.setLineDash([6 * u, 6 * u]); ctx.beginPath(); ctx.moveTo(X, Y - 340 * u); ctx.lineTo(X, Y + 340 * u); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = P.accent; ctx.beginPath(); ctx.moveTo(X - 12 * u, Y - 360 * u); ctx.lineTo(X + 12 * u, Y - 360 * u); ctx.lineTo(X, Y - 342 * u); ctx.closePath(); ctx.fill();
    if (label) { ctx.font = wk.font('Inter', 24 * u, '800'); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(label, X, Y - 368 * u); }
    ctx.restore();
  };

  /** 几个简单图标（线描），尺寸 size 像素，原点在中心。 */
  tl.icons = {
    shop(g, z) { g.strokeStyle = tl.palette.ink; g.lineWidth = z * 0.08; g.strokeRect(-z / 2, -z * 0.15, z, z * 0.6); g.beginPath(); g.moveTo(-z * 0.6, -z * 0.15); g.lineTo(-z * 0.45, -z * 0.5); g.lineTo(z * 0.45, -z * 0.5); g.lineTo(z * 0.6, -z * 0.15); g.closePath(); g.stroke(); g.strokeRect(-z * 0.12, z * 0.1, z * 0.24, z * 0.35); },
    two(g, z) { g.save(); g.translate(-z * 0.25, z * 0.05); g.scale(0.7, 0.7); tl.icons.shop(g, z); g.restore(); g.save(); g.translate(z * 0.3, -z * 0.05); g.scale(0.7, 0.7); tl.icons.shop(g, z); g.restore(); },
    phone(g, z) { g.strokeStyle = tl.palette.ink; g.lineWidth = z * 0.08; g.beginPath(); g.roundRect(-z * 0.28, -z * 0.5, z * 0.56, z, z * 0.1); g.stroke(); g.beginPath(); g.arc(0, z * 0.36, z * 0.05, 0, Math.PI * 2); g.stroke(); },
    tool(g, z) { g.strokeStyle = tl.palette.ink; g.lineWidth = z * 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(-z * 0.4, z * 0.4); g.lineTo(z * 0.15, -z * 0.15); g.stroke(); g.strokeRect(z * 0.05, -z * 0.5, z * 0.4, z * 0.25); },
    cake(g, z) { g.strokeStyle = tl.palette.accent; g.lineWidth = z * 0.08; g.strokeRect(-z * 0.45, -z * 0.05, z * 0.9, z * 0.45); g.beginPath(); g.moveTo(0, -z * 0.05); g.lineTo(0, -z * 0.4); g.stroke(); g.fillStyle = tl.palette.gold; g.beginPath(); g.ellipse(0, -z * 0.48, z * 0.07, z * 0.12, 0, 0, Math.PI * 2); g.fill(); },
  };

  /** 片名。 */
  tl.title = function (ctx, s, str, sub, { x, y, alpha = 1, align = 'left' } = {}) {
    if (alpha <= 0) return;
    const u = s.u, P = tl.palette;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = P.ink;
    ctx.font = wk.font('Noto Sans SC', 88 * u, '900'); ctx.fillText(str, x, y);
    ctx.font = wk.font('Inter', 24 * u, '700'); ctx.letterSpacing = `${6 * u}px`; ctx.fillStyle = P.accent; ctx.fillText(sub, x + 4 * u, y + 50 * u);
    ctx.restore();
  };
  tl.sample = function (ctx, s, text = '故事为虚构') {
    const u = s.u;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', 22 * u, '600'); ctx.fillStyle = tl.palette.mute; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText(text, s.W - 40 * u, s.H - 32 * u); ctx.restore();
  };
  void D;
})();
