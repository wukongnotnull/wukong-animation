/* 纸偶动画 · 风格积木 —— 挂在 wk.puppet 下。依赖 wk.c2d、wk.rig（rig2d）。
 * 纸偶的画面：牛皮纸底上，一层层剪出来的彩纸布景（带投影），纸偶的四肢是一片片纸，关节处钉着铜扣；
 * 动作是"一拍二"的顿挫（每秒 12 格），布景像舞台片一样升起、滑入。示范角色是原创的纸偶邮差。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const R = wk.rig;
  const U = (wk.puppet = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  U.palette = { kraft: '#E6D8BC', cream: '#F4ECDA', red: '#D2584C', blue: '#3D6F91', navy: '#2C4A63', mustard: '#E3AC45', green: '#6A9468', greenDark: '#4E7653', dark: '#3A332C', brass: '#C9A24A', skin: '#F0CDA8' };
  const P = U.palette;

  /** 牛皮纸底（缓存纸纹）。 */
  U.kraft = function (ctx, s) {
    const img = wk.c2d.cached(`puppet-kraft:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => g.drawImage(wk.c2d.paper(w, h, { color: P.kraft, seed: 41, fibers: 320, grain: 0.07, mottle: 0.05 }), 0, 0));
    ctx.fillStyle = P.kraft; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /** 一片剪纸：多边形 / 路径函数 + 颜色，带向下的柔和投影。 */
  U.cut = function (ctx, draw, color, u, depth = 1) {
    ctx.save();
    ctx.shadowColor = 'rgba(40,25,10,0.3)'; ctx.shadowBlur = 8 * u * depth; ctx.shadowOffsetY = 5 * u * depth; ctx.shadowOffsetX = 2 * u * depth;
    ctx.fillStyle = color; ctx.beginPath(); draw(ctx); ctx.fill();
    ctx.restore();
  };

  /** 布景：纸太阳、两层撕边的山、草地；rise 0..1 各层从下方升起，scroll 让各层按远近横移。 */
  U.stage = function (ctx, s, o) {
    const W = s.W, H = s.H, u = s.u, rise = o.rise ?? 1, sc = o.scroll ?? 0;
    U.cut(ctx, (c) => c.arc(0.78 * W, 0.24 * H + (1 - wk.clamp(rise * 1.5)) * 0.4 * H, 80 * u, 0, TAU), P.mustard, u);
    const hill = (y0, amp, len, color, sp, k, seed) => {
      const dy = (1 - wk.ease.cubicOut(wk.clamp(k))) * 0.7 * H, r = wk.rng(seed);
      const jit = Array.from({ length: 80 }, () => r.range(-6, 6) * u);
      U.cut(ctx, (c) => { c.moveTo(-20, H + 20); for (let i = 0; i <= 60; i++) { const x = -20 + (i / 60) * (W + 40); c.lineTo(x, y0 + dy - amp * (0.5 + 0.5 * Math.sin((x + sc * sp) / len + seed)) + jit[i]); } c.lineTo(W + 20, H + 20); c.closePath(); }, color, u, 1.4);
    };
    hill(0.62 * H, 170 * u, 300 * u, P.greenDark, 0.25, wk.seg(rise, 0, 0.6), 1);
    hill(0.72 * H, 110 * u, 210 * u, P.green, 0.5, wk.seg(rise, 0.2, 0.8), 2);
    const gy = 0.84 * H + (1 - wk.ease.cubicOut(wk.seg(rise, 0.4, 1))) * 0.3 * H;
    U.cut(ctx, (c) => c.rect(-20, gy, W + 40, H), P.cream, u, 1.6);
  };

  /** 铜扣：关节上的小圆钉。 */
  U.fastener = function (ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = P.brass; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,10,0.5)'; ctx.lineWidth = r * 0.2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.restore();
  };

  /**
   * 纸偶邮差（侧面）：J 为 wk.rig.solve 的结果。每段肢体是一片圆头纸片，关节有铜扣；蓝制服、帽子、挎包。
   * @returns {{hand:number[], head:number[]}}
   */
  U.postman = function (ctx, J, Hh, u) {
    const limb = (b, w, color) => U.cut(ctx, (c) => { const a = Math.atan2(b.y1 - b.y0, b.x1 - b.x0); c.arc(b.x0, b.y0, w / 2, a + Math.PI / 2, a - Math.PI / 2); c.arc(b.x1, b.y1, w / 2, a - Math.PI / 2, a + Math.PI / 2); c.closePath(); }, color, u);
    const shoe = (b) => U.cut(ctx, (c) => c.ellipse(b.x1, b.y1, 0.06 * Hh, 0.03 * Hh, 0, 0, TAU), P.dark, u);
    const pin = (x, y) => U.fastener(ctx, x, y, 0.016 * Hh);
    // 远侧
    limb(J.thighL, 0.08 * Hh, P.navy); limb(J.shinL, 0.07 * Hh, P.navy); shoe(J.footL);
    limb(J.armL, 0.065 * Hh, P.navy); limb(J.foreL, 0.06 * Hh, P.navy);
    // 躯干
    const sx = J.spine.x0, sy = J.spine.y0, tx = J.spine.x1, ty = J.spine.y1, a = Math.atan2(ty - sy, tx - sx);
    U.cut(ctx, (c) => { const w = 0.2 * Hh, nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2; c.moveTo(sx + nx, sy + ny); c.lineTo(tx + nx * 0.85, ty + ny * 0.85); c.arc(tx, ty, w * 0.425, a + Math.PI / 2, a - Math.PI / 2, true); c.lineTo(sx - nx, sy - ny); c.closePath(); }, P.blue, u, 1.2);
    ctx.fillStyle = P.mustard; for (const q of [0.3, 0.55, 0.8]) { ctx.beginPath(); ctx.arc(sx + (tx - sx) * q + 0.03 * Hh, sy + (ty - sy) * q, 0.012 * Hh, 0, TAU); ctx.fill(); }
    // 挎包
    U.cut(ctx, (c) => c.roundRect(sx - 0.13 * Hh, sy - 0.09 * Hh, 0.13 * Hh, 0.11 * Hh, 0.015 * Hh), P.red, u);
    ctx.strokeStyle = P.red; ctx.lineWidth = 0.014 * Hh; ctx.beginPath(); ctx.moveTo(sx - 0.07 * Hh, sy - 0.09 * Hh); ctx.lineTo(tx + 0.04 * Hh, ty + 0.03 * Hh); ctx.stroke();
    // 头与帽子
    const hx = J.head.x1, hy = J.head.y1, hr = 0.085 * Hh;
    U.cut(ctx, (c) => c.arc(hx, hy, hr, 0, TAU), P.skin, u);
    U.cut(ctx, (c) => { c.arc(hx, hy - hr * 0.25, hr * 1.02, Math.PI, 0); c.lineTo(hx + hr * 1.7, hy - hr * 0.2); c.lineTo(hx + hr * 1.6, hy - hr * 0.05); c.lineTo(hx - hr * 1.02, hy - hr * 0.25); c.closePath(); }, P.blue, u);
    ctx.fillStyle = P.dark; ctx.beginPath(); ctx.arc(hx + hr * 0.45, hy + hr * 0.1, hr * 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(210,88,76,0.5)'; ctx.beginPath(); ctx.arc(hx + hr * 0.25, hy + hr * 0.45, hr * 0.2, 0, TAU); ctx.fill();
    // 近侧
    limb(J.thighR, 0.08 * Hh, P.blue); limb(J.shinR, 0.07 * Hh, P.blue); shoe(J.footR);
    limb(J.armR, 0.065 * Hh, P.blue); limb(J.foreR, 0.06 * Hh, P.blue);
    U.cut(ctx, (c) => c.arc(J.foreR.x1, J.foreR.y1, 0.035 * Hh, 0, TAU), P.skin, u);
    pin(J.armR.x0, J.armR.y0); pin(J.foreR.x0, J.foreR.y0); pin(J.thighR.x0, J.thighR.y0); pin(J.shinR.x0, J.shinR.y0); pin(tx, ty - 0.01 * Hh);
    return { hand: [J.foreR.x1, J.foreR.y1], head: [hx, hy] };
  };

  /** 信封：白纸片加红色封口线。 */
  U.letter = function (ctx, x, y, size, rot, u) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    U.cut(ctx, (c) => c.rect(-size / 2, -size * 0.32, size, size * 0.64), '#FFFDF6', u);
    ctx.strokeStyle = P.red; ctx.lineWidth = size * 0.05; ctx.beginPath(); ctx.moveTo(-size / 2, -size * 0.32); ctx.lineTo(0, 0); ctx.lineTo(size / 2, -size * 0.32); ctx.stroke();
    ctx.restore();
  };

  /** 纸房子与信箱：(x, y) 为房子底边左端；flag 0..1 信箱小旗竖起。返回信箱投信口位置。 */
  U.house = function (ctx, x, y, S, flag, u) {
    U.cut(ctx, (c) => c.rect(x, y - S, S * 1.1, S), P.cream, u, 1.3);
    U.cut(ctx, (c) => { c.moveTo(x - S * 0.12, y - S); c.lineTo(x + S * 0.55, y - S * 1.55); c.lineTo(x + S * 1.22, y - S); c.closePath(); }, P.red, u, 1.3);
    U.cut(ctx, (c) => c.rect(x + S * 0.62, y - S * 0.55, S * 0.3, S * 0.55), P.navy, u);
    U.cut(ctx, (c) => c.rect(x + S * 0.15, y - S * 0.72, S * 0.3, S * 0.3), P.mustard, u);
    const mx = x - S * 0.55, my = y - S * 0.62;
    U.cut(ctx, (c) => c.rect(mx + S * 0.1, my, S * 0.05, S * 0.62), P.dark, u);
    U.cut(ctx, (c) => { c.moveTo(mx - S * 0.08, my); c.lineTo(mx - S * 0.08, my - S * 0.16); c.arc(mx + S * 0.08, my - S * 0.16, S * 0.16, Math.PI, 0); c.lineTo(mx + S * 0.34, my); c.closePath(); }, P.blue, u);
    ctx.save(); ctx.translate(mx + S * 0.3, my - S * 0.04); ctx.rotate(-wk.clamp(flag) * Math.PI / 2);
    U.cut(ctx, (c) => { c.rect(0, -S * 0.02, S * 0.2, S * 0.04); c.rect(S * 0.14, -S * 0.1, S * 0.08, S * 0.1); }, P.red, u); ctx.restore();
    U.fastener(ctx, mx + S * 0.3, my - S * 0.04, S * 0.025);
    ctx.fillStyle = P.dark; ctx.fillRect(mx - S * 0.02, my - S * 0.2, S * 0.2, S * 0.03);
    return [mx + S * 0.08, my - S * 0.19];
  };

  /** 标题：剪纸字——奶白纸条上的深色粗字，带投影，k 从上方落下。 */
  U.title = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y - (1 - wk.ease.cubicOut(k)) * 300 * o.u); ctx.rotate(-0.03);
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    const w = ctx.measureText(text).width + o.size;
    U.cut(ctx, (c) => c.rect(-w / 2, -o.size * 0.8, w, o.size * 1.6), P.cream, o.u, 1.5);
    ctx.fillStyle = P.dark; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, o.size * 0.04);
    ctx.restore();
  };

  void R;
})();
