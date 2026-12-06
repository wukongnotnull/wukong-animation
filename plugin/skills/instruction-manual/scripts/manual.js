/* 说明书插画 · 风格积木 —— 挂在 wk.manual 下。依赖 wk.c2d、wk.line（lineart）。
 * 组装说明书的画面：白纸、粗细一致的黑线、等距视角的零件、一双简化的手、粗箭头；
 * 不用文字，只有步骤号、数量（×4）和对错符号。一步一格，按顺序读。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const M = (wk.manual = {});
  const TAU = Math.PI * 2;

  /** 白纸、黑线、浅灰面与一种动作色（STYLE.md「2. 色彩」） */
  M.palette = { paper: '#FFFFFF', bg: '#EFEFEC', ink: '#111111', face1: '#FFFFFF', face2: '#E3E3E3', face3: '#C8C8C8', move: '#1F6FEB', ok: '#1F9D55', no: '#D7373F' };
  const P = M.palette;

  /** 背景（缓存）：浅灰桌面上的一张白纸（带极淡投影）。每帧第一句。 */
  M.bg = function (ctx, s) {
    const img = wk.c2d.cached(`man-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg;
      g.fillRect(0, 0, w, h);
      const m = 40 * s.u;
      g.shadowColor = 'rgba(0,0,0,0.12)';
      g.shadowBlur = 24 * s.u;
      g.shadowOffsetY = 6 * s.u;
      g.fillStyle = P.paper;
      g.fillRect(m, m, w - 2 * m, h - 2 * m);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 步骤格：圆角框 + 左上角步骤号（大号粗体），按进度画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, num:number, progress?:number, u:number}} o
   */
  M.panel = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const r = 16 * o.u;
    L.path(ctx, [[o.x + r, o.y], [o.x + o.w - r, o.y], [o.x + o.w, o.y + r], [o.x + o.w, o.y + o.h - r], [o.x + o.w - r, o.y + o.h], [o.x + r, o.y + o.h], [o.x, o.y + o.h - r], [o.x, o.y + r]], { color: P.ink, width: 2.5 * o.u, closed: true, progress: wk.seg(pr, 0, 0.7) });
    L.label(ctx, String(o.num), { x: o.x + 26 * o.u, y: o.y + 50 * o.u, size: 64 * o.u, color: P.ink, family: 'Inter', weight: '800', progress: wk.seg(pr, 0.5, 1) });
  };

  /** 等距方块（白 / 浅灰 / 中灰三面，黑线）。参数同 wk.line.box（不含颜色），另收 u。 */
  M.block = function (ctx, Pj, o) {
    L.box(ctx, Pj, { ...o, top: P.face1, left: P.face2, right: P.face3, line: P.ink, width: 2.2 * o.u });
  };

  /** 圆柱（竖立，等距）：顶面椭圆 + 两条侧线 + 底弧，用作凳腿、螺栓。 */
  M.cylinder = function (ctx, Pj, o) {
    const g = wk.clamp(o.grow ?? 1);
    if (g <= 0) return;
    const [bx, by] = Pj(o.x, o.y, o.z ?? 0), [tx, ty] = Pj(o.x, o.y, (o.z ?? 0) + o.h);
    const rx = o.r, ry = o.r * 0.5;
    ctx.save();
    ctx.globalAlpha *= g;
    ctx.fillStyle = P.face2;
    ctx.beginPath();
    ctx.moveTo(tx - rx, ty);
    ctx.lineTo(bx - rx, by);
    ctx.ellipse(bx, by, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(tx + rx, ty);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.face3;
    ctx.fillRect(tx + rx * 0.3, ty, rx * 0.7, by - ty);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.2 * o.u;
    ctx.beginPath();
    ctx.moveTo(tx - rx, ty); ctx.lineTo(bx - rx, by);
    ctx.moveTo(tx + rx, ty); ctx.lineTo(bx + rx, by);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = P.face1;
    ctx.beginPath(); ctx.ellipse(tx, ty, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (o.thread) {
      ctx.lineWidth = 1.2 * o.u;
      for (let y = ty + ry; y < ty + (by - ty) * o.thread; y += 6 * o.u) { ctx.beginPath(); ctx.moveTo(tx - rx, y); ctx.lineTo(tx + rx, y + 3 * o.u); ctx.stroke(); }
    }
    ctx.restore();
  };

  /**
   * 手：简化的手掌轮廓（拇指 + 四指并拢），白底黑线；angle 旋转，flip 镜像，grip 为握拳程度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, size:number, angle?:number, flip?:boolean, alpha?:number, u:number}} o (x, y) 为掌心
   */
  M.hand = function (ctx, o) {
    const S = o.size;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    if (o.flip) ctx.scale(-1, 1);
    ctx.globalAlpha *= o.alpha ?? 1;
    const T = (x, y) => [x * S, y * S];
    const pts = [T(-0.5, 0.9), T(-0.55, 0.2), T(-0.85, -0.05), T(-0.95, -0.3), T(-0.75, -0.35), T(-0.45, -0.15), T(-0.45, -0.55), T(-0.35, -0.95), T(-0.15, -1.0), T(0.0, -0.95), T(0.25, -0.95), T(0.45, -0.85), T(0.5, -0.4), T(0.5, 0.2), T(0.4, 0.9)];
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = P.face1;
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.4 * o.u;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineWidth = 1.4 * o.u;
    for (const x of [-0.15, 0.12]) { ctx.beginPath(); ctx.moveTo(...T(x, -0.9)); ctx.lineTo(...T(x + 0.02, -0.45)); ctx.stroke(); }
    // 袖口
    ctx.lineWidth = 2.4 * o.u;
    ctx.beginPath(); ctx.moveTo(...T(-0.55, 0.9)); ctx.lineTo(...T(0.45, 0.9)); ctx.stroke();
    ctx.restore();
  };

  /** 粗箭头（动作）：蓝色实心箭头，可弯曲。参数同 wk.line.arrow。 */
  M.arrow = (ctx, pts, o) => L.arrow(ctx, pts, { color: P.move, width: 7 * o.u, head: 26 * o.u, ...o });

  /** 旋转箭头：围绕一点的大半圈蓝色箭头（拧紧）。 */
  M.twist = function (ctx, o) {
    L.arrow(ctx, L.arcPts(o.x, o.y, o.r, o.a0 ?? 0.2, (o.a0 ?? 0.2) + (o.span ?? 4.4), 32, o.r * 0.42), { color: P.move, width: 6 * o.u, head: 22 * o.u, progress: o.progress });
  };

  /** 动作虚线：零件移动的轨迹（灰色虚线）。 */
  M.track = (ctx, pts, o) => L.path(ctx, pts, { color: '#888888', width: 2 * o.u, dash: [10 * o.u, 8 * o.u], progress: o.progress });

  /** 数量标记：如 "×4"（粗体，带圆角框）。 */
  M.count = function (ctx, text, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const w = 90 * o.u, h = 50 * o.u;
    ctx.save();
    ctx.globalAlpha *= wk.ease.sineInOut(pr);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.4 * o.u;
    ctx.beginPath();
    ctx.roundRect(o.x - w / 2, o.y - h / 2, w, h, 10 * o.u);
    ctx.stroke();
    ctx.restore();
    L.label(ctx, text, { x: o.x, y: o.y + 2 * o.u, size: 34 * o.u, color: P.ink, family: 'Inter', weight: '800', align: 'center', progress: pr });
  };

  /** 对 / 错符号：绿圈对勾或红圈叉。 */
  M.mark = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const c = o.ok ? P.ok : P.no, r = o.r;
    L.circle(ctx, o.x, o.y, r, { color: c, width: 6 * o.u, progress: wk.seg(pr, 0, 0.5) });
    const k = wk.seg(pr, 0.45, 1);
    if (o.ok) L.path(ctx, [[o.x - r * 0.45, o.y + r * 0.02], [o.x - r * 0.1, o.y + r * 0.35], [o.x + r * 0.5, o.y - r * 0.35]], { color: c, width: 8 * o.u, progress: k });
    else { L.path(ctx, [[o.x - r * 0.4, o.y - r * 0.4], [o.x + r * 0.4, o.y + r * 0.4]], { color: c, width: 8 * o.u, progress: k }); L.path(ctx, [[o.x + r * 0.4, o.y - r * 0.4], [o.x - r * 0.4, o.y + r * 0.4]], { color: c, width: 8 * o.u, progress: wk.seg(k, 0.5, 1) }); }
  };
})();
