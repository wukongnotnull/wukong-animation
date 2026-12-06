/* 瑞士国际主义 · 风格积木 —— 挂在 wk.swiss 下。依赖 wk.vg（svg-gsap）。
 * 瑞士风格的画面：严格的栏格、左对齐、无衬线粗体大字、大量留白、黑白加一种红；
 * 运动沿栏格线发生：横线划出、文字整行升起、数字像翻牌一样滚到位。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const S = (wk.swiss = {});

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { paper: '#F2F0EB', ink: '#111111', red: '#E1251B', gray: '#9A9A9A', grid: '#D9D5CC' };
  const P = S.palette;

  /** 纸面（每帧第一句）。 */
  S.paper = function (ctx, s) { ctx.fillStyle = P.paper; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); };

  /** 版面网格：12 栏 × 8 行，边距 90、栏距 24（1080p）。返回 vg.grid 的取格函数。 */
  S.grid = (s) => V.grid(s.W, s.H, { cols: 12, rows: 8, margin: 90 * s.u, gutter: 24 * s.u });

  /** 网格线：栏线自上而下划出（k 0..1），极淡。 */
  S.gridLines = function (ctx, s, cell, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1 * s.u;
    for (let c = 0; c < 12; c++) {
      const r = cell(c, 0), kk = wk.stagger(k, c, 12, 0, 1, 0.6);
      for (const x of [r.x, r.x + r.w]) { ctx.beginPath(); ctx.moveTo(x, 90 * s.u); ctx.lineTo(x, 90 * s.u + (s.H - 180 * s.u) * kk); ctx.stroke(); }
    }
    ctx.restore();
  };

  /** 横线：从左划到右（k），粗细 width。 */
  S.rule = function (ctx, x, y, w, k, width, color) {
    if (k <= 0) return;
    ctx.fillStyle = color || P.ink;
    ctx.fillRect(x, y, w * wk.ease.cubicInOut(wk.clamp(k)), width);
  };

  /**
   * 翻牌数字：每一位从 0 滚到目标数字（逐位错开），不是数字的字符直接显示。
   * @param {CanvasRenderingContext2D} ctx @param {string} text 例如 '07:45'
   * @param {{x:number, y:number, size:number, k:number, color?:string, weight?:string}} o y 为基线
   */
  S.roll = function (ctx, text, o) {
    const chars = [...text];
    ctx.save();
    ctx.globalAlpha *= wk.seg(o.k, 0, 0.2);
    ctx.font = V.font('Inter', o.size, o.weight || '800');
    ctx.textBaseline = 'alphabetic';
    let x = o.x;
    chars.forEach((ch, i) => {
      const w = ctx.measureText(/\d/.test(ch) ? '0' : ch).width;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 2, o.y - o.size * 0.82, w + 4, o.size * 0.92);
      ctx.clip();
      ctx.fillStyle = o.color || P.ink;
      if (/\d/.test(ch)) {
        const target = +ch, kk = wk.ease.cubicOut(wk.stagger(o.k, i, chars.length, 0, 1, 0.5));
        const pos = (target + 10) * kk; // 多滚一圈再停（每位约 1–2 秒）
        for (let d = Math.floor(pos) - 1; d <= Math.floor(pos) + 1; d++) {
          const dy = (d - pos) * o.size * 0.92;
          ctx.fillText(String(((d % 10) + 10) % 10), x, o.y + dy);
        }
      } else { ctx.globalAlpha *= wk.seg(o.k, 0.2, 0.5); ctx.fillText(ch, x, o.y); }
      ctx.restore();
      x += w;
    });
    ctx.restore();
    return x - o.x;
  };

  /** 标题：无衬线特粗，左对齐，整行升起。 */
  S.title = (ctx, text, o) => V.line(ctx, text, { family: o.family || 'Noto Sans SC', weight: o.weight || '900', color: o.color || P.ink, ...o });
  /** 正文：左对齐段落，逐行升起。 */
  S.body = (ctx, text, o) => V.paragraph(ctx, text, { family: 'Noto Sans SC', weight: '400', color: P.ink, lead: 1.55, ...o });
  /** 小标签：英文大写、字距加宽。 */
  S.label = (ctx, text, o) => V.line(ctx, text.toUpperCase(), { family: 'Inter', weight: '700', tracking: 0.12, color: o.color || P.ink, ...o });

  /** 时钟：红色圆点 + 进度弧 + 12 刻度；k 弧进度。 */
  S.clock = function (ctx, s, cx, cy, r, k, hand) {
    const u = s.u;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, on = i / 12 < k;
      ctx.fillStyle = on ? P.ink : P.grid;
      ctx.fillRect(cx + Math.cos(a - Math.PI / 2) * r - 3 * u, cy + Math.sin(a - Math.PI / 2) * r - 3 * u, 6 * u, 6 * u);
    }
    V.arc(ctx, cx, cy, r * 0.82, k, { color: P.red, width: 18 * u });
    if (hand !== undefined) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(hand); ctx.fillStyle = P.ink; ctx.fillRect(-3 * u, -r * 0.62, 6 * u, r * 0.62); ctx.restore(); }
    ctx.fillStyle = P.red;
    ctx.beginPath(); ctx.arc(cx, cy, 10 * u, 0, Math.PI * 2); ctx.fill();
  };
})();
