/* 火柴人 · 风格积木 —— 挂在 wk.stick 下。依赖 wk.c2d、wk.rig（rig2d）。
 * 火柴人的画面：一页横线笔记本纸，圆头加几根线的小人，地面是一条线，道具也只有几笔；
 * 表演全靠姿态和时机：走、挠头、助跑、起跳。偶尔一个手写的符号（? ! 耶）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const R = wk.rig;
  const S = (wk.stick = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { paper: '#FBFAF5', ink: '#222222', rule: '#C4D6E8', margin: '#E9A8A4', accent: '#E5484D' };
  const P = S.palette;

  /** 笔记本纸（缓存）：横线与左侧红色页边线。 */
  S.paper = function (ctx, s) {
    const img = wk.c2d.cached(`stick-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.paper; g.fillRect(0, 0, w, h);
      g.strokeStyle = P.rule; g.lineWidth = 1.5 * s.u;
      for (let y = 90 * s.u; y < h; y += 54 * s.u) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = P.margin; g.beginPath(); g.moveTo(120 * s.u, 0); g.lineTo(120 * s.u, h); g.stroke();
    });
    ctx.fillStyle = P.paper; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 画火柴人：J 为 wk.rig.solve 的结果（人形骨架）。圆头、躯干、四肢都是同样粗细的线。
   * @param {CanvasRenderingContext2D} ctx @param {object} J @param {{width:number, head:number, color?:string, face?:'smile'|'o'|'none'}} o
   */
  S.figure = function (ctx, J, o) {
    ctx.save();
    ctx.strokeStyle = o.color || P.ink; ctx.lineWidth = o.width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const line = (...bs) => { ctx.beginPath(); ctx.moveTo(bs[0].x0, bs[0].y0); bs.forEach((b) => ctx.lineTo(b.x1, b.y1)); ctx.stroke(); };
    line(J.thighL, J.shinL, J.footL); line(J.armL, J.foreL);
    line(J.spine);
    line(J.thighR, J.shinR, J.footR); line(J.armR, J.foreR);
    const hx = J.head.x1, hy = J.head.y1;
    ctx.fillStyle = P.paper;
    ctx.beginPath(); ctx.arc(hx, hy, o.head, 0, TAU); ctx.fill(); ctx.stroke();
    if (o.face && o.face !== 'none') {
      const dir = J.head.x1 >= J.spine.x0 - 1 ? 1 : 1;
      ctx.fillStyle = o.color || P.ink;
      for (const dx of [0.1, 0.5]) { ctx.beginPath(); ctx.arc(hx + dx * o.head * dir, hy - o.head * 0.15, o.width * 0.45, 0, TAU); ctx.fill(); }
      ctx.lineWidth = o.width * 0.6;
      ctx.beginPath();
      if (o.face === 'o') ctx.arc(hx + 0.35 * o.head, hy + o.head * 0.35, o.head * 0.16, 0, TAU);
      else ctx.arc(hx + 0.3 * o.head, hy + o.head * 0.2, o.head * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** 一条手画的线（地面、道具）：按 k 从头画到尾。 */
  S.line = function (ctx, pts, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    let total = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
    let left = total * k;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink; ctx.lineWidth = o.width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && left > 0; i++) { const q = Math.min(1, left / (seg[i - 1] || 1)); ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q); left -= seg[i - 1]; }
    ctx.stroke();
    ctx.restore();
  };

  /** 手写符号 / 文字：弹一下出现，略微歪着。 */
  S.mark = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = 1 + (1 - k) * 0 + Math.sin(Math.min(1, k) * Math.PI) * 0.25;
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.08); ctx.scale(e * Math.min(1, k * 3), e * Math.min(1, k * 3));
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = o.color || P.accent;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  /** 小旗：旗杆加三角旗，旗面随 t 飘。 */
  S.flag = function (ctx, x, y, h, t, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    S.line(ctx, [[x, y], [x, y - h]], { width: o.width, k });
    if (k < 1) return;
    const w = h * 0.5, f = Math.sin(t * 5) * h * 0.04;
    ctx.save();
    ctx.fillStyle = P.accent;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w, y - h * 0.82 + f); ctx.lineTo(x, y - h * 0.64); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  void R;
})();
