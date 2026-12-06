/* 构成主义海报 · 风格积木 —— 挂在 wk.constructivism 下。依赖 wk.vg（svg-gsap）。
 * 构成主义海报的画面：米黄纸上的红与黑，强烈的对角线构图，大块的楔形、粗条、圆，
 * 粗黑体字沿斜线排列，箭头指向前方，工业剪影；运动沿对角线冲出、旋转、放射。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const C = (wk.constructivism = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  C.palette = { paper: '#EDE3CC', red: '#C8102E', black: '#161414', gray: '#8A8274', cream: '#F7F0DE' };
  const P = C.palette;

  /** 纸面（带极淡的纸纹，缓存）。 */
  C.paper = function (ctx, s) {
    const img = wk.c2d.cached(`cons-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => g.drawImage(wk.c2d.paper(w, h, { color: P.paper, seed: 17, fibers: 80, grain: 0.05, mottle: 0.03 }), 0, 0));
    ctx.fillStyle = P.paper;
    ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /** 楔形：从 (x, y) 指向 angle 的三角楔，长 len、底宽 base；k 0..1 从尖端伸出。 */
  C.wedge = function (ctx, x, y, angle, len, base, color, k = 1) {
    const L = len * wk.ease.cubicOut(wk.clamp(k));
    if (L <= 0) return;
    const nx = -Math.sin(angle), ny = Math.cos(angle);
    V.draw(ctx, [[x, y], [x + Math.cos(angle) * L + nx * base / 2 * (L / len), y + Math.sin(angle) * L + ny * base / 2 * (L / len)], [x + Math.cos(angle) * L - nx * base / 2 * (L / len), y + Math.sin(angle) * L - ny * base / 2 * (L / len)]], { fill: color });
  };

  /** 斜置粗条：中心 (x, y)、角度 angle、长 len、粗 w；k 从一端伸出。 */
  C.bar = function (ctx, x, y, angle, len, w, color, k = 1) {
    const L = len * wk.ease.cubicInOut(wk.clamp(k));
    if (L <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(-len / 2, -w / 2, L, w);
    ctx.restore();
  };

  /** 箭头：沿 angle 方向的粗箭头，k 伸出。 */
  C.arrow = function (ctx, x, y, angle, len, w, color, k = 1) {
    const L = len * wk.ease.cubicOut(wk.clamp(k));
    if (L <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(0, -w / 2, Math.max(0, L - w * 1.6), w);
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(L - w * 2, -w * 1.4); ctx.lineTo(L - w * 2, w * 1.4); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /** 同心圆环（像齿轮 / 靶），rot 旋转，带若干缺口。 */
  C.rings = function (ctx, x, y, r, rot, color, k = 1) {
    const e = wk.ease.cubicOut(wk.clamp(k));
    if (e <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(e, e);
    ctx.strokeStyle = color;
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = r * 0.12;
      const rr = r * (1 - i * 0.3);
      for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.arc(0, 0, rr, (a / 6) * TAU + i * 0.3, (a / 6) * TAU + i * 0.3 + TAU / 6 - 0.18); ctx.stroke(); }
    }
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /** 工厂剪影：烟囱与厂房（黑），底边在 y。 */
  C.factory = function (ctx, x, y, w, h, color, k = 1) {
    const e = wk.ease.cubicOut(wk.clamp(k));
    if (e <= 0) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(x, y - h * 0.35 * e, w, h * 0.35 * e);
    for (let i = 0; i < 4; i++) { const sx = x + w * (0.1 + i * 0.22); ctx.moveTo(sx, y - h * 0.35 * e); ctx.lineTo(sx + w * 0.11, y - h * 0.35 * e - w * 0.08); ctx.lineTo(sx + w * 0.11, y - h * 0.35 * e); }
    ctx.rect(x + w * 0.75, y - h * e, w * 0.07, h * e);
    ctx.rect(x + w * 0.88, y - h * 0.8 * e, w * 0.06, h * 0.8 * e);
    ctx.fill();
    ctx.restore();
  };

  /**
   * 斜排粗字：一行字沿 angle 倾斜排列，逐字从斜线后方冲出（k）。
   * @param {CanvasRenderingContext2D} ctx @param {string} text @param {{x:number, y:number, size:number, angle:number, k:number, color?:string, bg?:string, tracking?:number}} o bg 给出时字后垫一条色块
   */
  C.slant = function (ctx, text, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);
    if (o.bg) {
      const w = V.measure(ctx, text, 'Noto Sans SC', o.size, '900') * (1 + (o.tracking ?? 0)) + o.size * 0.6;
      C.bar(ctx, w / 2 - o.size * 0.3, -o.size * 0.36, 0, w, o.size * 1.25, o.bg, wk.seg(o.k, 0, 0.5));
    }
    V.chars(ctx, text, { x: 0, y: 0, size: o.size, weight: '900', tracking: o.tracking ?? 0, each: (i, ch, n) => { const ki = wk.ease.cubicOut(wk.stagger(o.k, i, n, 0, 1, 0.6)); return { dx: (1 - ki) * -o.size * 2, alpha: ki > 0 ? 1 : 0, color: o.color || P.black }; } });
    ctx.restore();
  };
})();
