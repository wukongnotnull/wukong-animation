/* 科普讲解积木 —— 挂在 wk.ex 下。依赖 wk.vg（svg-gsap）、wk.c2d。
 * 黑板式的推导：深灰底、几种柔和的高亮色；图形像有人当场画出来（描边先走一遍再填色），
 * 一步一个变化——切开、移动、重新拼好——关键量用彩色标出，公式一个符号一个符号写出来。
 */
(function () {
  'use strict';
  const ex = (wk.ex = {});

  ex.palette = { bg: '#1C1E22', bg2: '#25282E', chalk: '#ECECE6', mute: '#8E9299', blue: '#58C4DD', yellow: '#F4D35E', red: '#FC6255', green: '#83C167', grid: 'rgba(255,255,255,0.05)' };

  /** 背景：深灰 + 极淡的网格。 */
  ex.board = function (ctx, s) {
    const P = ex.palette, u = s.u;
    const g = ctx.createRadialGradient(s.W / 2, s.H / 2, 0, s.W / 2, s.H / 2, Math.max(s.W, s.H) * 0.7);
    g.addColorStop(0, P.bg2); g.addColorStop(1, P.bg); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
    ctx.strokeStyle = P.grid; ctx.lineWidth = 1;
    for (let x = s.W / 2 % (80 * u); x < s.W; x += 80 * u) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s.H); ctx.stroke(); }
    for (let y = s.H / 2 % (80 * u); y < s.H; y += 80 * u) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s.W, y); ctx.stroke(); }
  };

  /** 当场画出：k 0..0.6 描边走一遍，0.6..1 填色淡入。path 是 Path2D，周长 len 用于虚线动画。 */
  ex.drawIn = function (ctx, path, len, k, { stroke = ex.palette.chalk, fill = null, width = 4, fillAlpha = 0.6 } = {}) {
    if (k <= 0) return;
    ctx.save();
    if (fill && k > 0.6) { ctx.globalAlpha = fillAlpha * Math.min(1, (k - 0.6) / 0.4); ctx.fillStyle = fill; ctx.fill(path); ctx.globalAlpha = 1; }
    ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const d = Math.min(1, k / 0.6) * len; ctx.setLineDash([d, len + 1]); ctx.stroke(path);
    ctx.restore();
  };

  /** 扇形的 Path2D（圆心在原点，从 a0 到 a1）。 */
  ex.wedge = function (r, a0, a1) { const p = new Path2D(); p.moveTo(0, 0); p.arc(0, 0, r, a0, a1); p.closePath(); return p; };

  /**
   * 圆切成 n 个扇形，k 0..1 从「圆」排成「近似长方形」：扇形尖朝上朝下交替、并排放在一行。
   * cx, cy 是圆心；row 是排好后那一行的中心。返回长方形的宽（πr）和高（r）在画面上的位置，方便标注。
   */
  ex.wedges = function (ctx, s, { cx, cy, r, n = 12, k = 0, row = null, colors = [ex.palette.blue, ex.palette.green], width = 3 } = {}) {
    const step = (Math.PI * 2) / n, arcW = r * step, rowX = row ? row[0] : cx, rowY = row ? row[1] : cy, total = (n / 2) * arcW;
    for (let i = 0; i < n; i++) {
      const mid = -Math.PI / 2 + (i + 0.5) * step, up = i % 2 === 0;
      // 排好后：第 i 片的弧中点在一行上，尖朝下（up）或朝上
      const j = Math.floor(i / 2), xEnd = rowX - total / 2 + (j + (up ? 0.5 : 1)) * arcW, yEnd = up ? rowY - r / 2 : rowY + r / 2;
      const rotEnd = up ? Math.PI / 2 - mid : -Math.PI / 2 - mid;
      const kk = wk.ease.cubicInOut(Math.max(0, Math.min(1, k * 1.4 - (i / n) * 0.4)));
      const tipX = cx + (xEnd - cx) * kk, tipY = cy + (yEnd - cy) * kk, rot = rotEnd * kk;
      ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(rot);
      const p = ex.wedge(r, mid - step / 2, mid + step / 2);
      ctx.globalAlpha = 0.55; ctx.fillStyle = colors[i % 2]; ctx.fill(p); ctx.globalAlpha = 1;
      ctx.strokeStyle = ex.palette.chalk; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke(p);
      ctx.restore();
    }
    return { left: rowX - total / 2, right: rowX + total / 2, top: rowY - r / 2, bottom: rowY + r / 2, width: total };
  };

  /** 尺寸标注：两端带短竖线的线段 + 中间的标签（彩色）。 */
  ex.measure = function (ctx, s, a, b, label, { color = ex.palette.yellow, k = 1, offset = 0, size = 40 } = {}) {
    if (k <= 0) return;
    const u = s.u, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang) * offset * u, ny = Math.cos(ang) * offset * u;
    const ex1 = a[0] + nx, ey1 = a[1] + ny, ex2 = ex1 + (b[0] - a[0]) * Math.min(1, k * 1.5), ey2 = ey1 + (b[1] - a[1]) * Math.min(1, k * 1.5);
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex1, ey1); ctx.lineTo(ex2, ey2); ctx.stroke();
    const tick = (x, y) => { ctx.beginPath(); ctx.moveTo(x - Math.sin(ang + Math.PI / 2) * 10 * u, y + Math.cos(ang + Math.PI / 2) * 10 * u); ctx.lineTo(x + Math.sin(ang + Math.PI / 2) * 10 * u, y - Math.cos(ang + Math.PI / 2) * 10 * u); ctx.stroke(); };
    tick(ex1, ey1); if (k > 0.66) tick(ex2, ey2);
    ctx.globalAlpha = Math.max(0, (k - 0.5) * 2); ctx.font = `italic ${wk.font('Inter', size * u, '700')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, (ex1 + ex1 + (b[0] - a[0])) / 2 + nx * 1.2, (ey1 + ey1 + (b[1] - a[1])) / 2 + ny * 1.2);
    ctx.restore();
  };

  /** 公式：tokens 是 [[文字, 颜色?, 斜体?], …]，一个一个写出来（k 0..1）。返回总宽。 */
  ex.formula = function (ctx, s, tokens, { x, y, size = 96, k = 1, align = 'center' } = {}) {
    const u = s.u, fs = size * u, fonts = tokens.map(([, , it]) => (it ? `italic ${wk.font('Inter', fs, '600')}` : wk.font('Noto Sans SC', fs, '700')));
    const ws = tokens.map(([txt], i) => { ctx.font = fonts[i]; return ctx.measureText(txt).width + fs * 0.12; }), W = ws.reduce((a, b) => a + b, 0);
    let px = align === 'center' ? x - W / 2 : x;
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    tokens.forEach(([txt, col], i) => {
      const a = Math.max(0, Math.min(1, k * tokens.length - i));
      if (a > 0) { ctx.globalAlpha = a; ctx.font = fonts[i]; ctx.fillStyle = col || ex.palette.chalk; ctx.fillText(txt, px, y + (1 - a) * fs * 0.25); }
      px += ws[i];
    });
    ctx.restore();
    return W;
  };

  /** 一句说明（底部字幕位）。 */
  ex.caption = function (ctx, s, text, { k = 1, y } = {}) {
    if (k <= 0) return;
    const u = s.u;
    ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.fillStyle = ex.palette.chalk; ctx.font = wk.font('Noto Sans SC', 40 * u, '600'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, s.W / 2, y ?? s.H * 0.88); ctx.restore();
  };

  /** 高亮框：圆角矩形描边绕一圈画出来。 */
  ex.box = function (ctx, s, x, y, w, h, k, { color = ex.palette.yellow } = {}) {
    if (k <= 0) return;
    const p = new Path2D(); p.roundRect(x, y, w, h, 16 * s.u);
    ex.drawIn(ctx, p, 2 * (w + h), Math.min(1, k) * 0.6, { stroke: color, width: 4 * s.u });
  };
})();
