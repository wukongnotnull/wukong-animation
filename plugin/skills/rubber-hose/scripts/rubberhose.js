/* 橡皮管卡通 · 风格积木 —— 挂在 wk.rubber 下。依赖 wk.c2d、wk.rig（rig2d）、wk.post（film-post）。
 * 橡皮管卡通的画面：黑白（略带暖调）的老动画——角色四肢像橡皮管，没有关节、能任意弯；
 * 大圆眼带一个"切角"，白手套、大圆鞋；所有东西都跟着节拍一压一弹（太阳、山丘也在跳）；带胶片颗粒。
 * 这里的角色是原创的"茶壶先生"。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const R = wk.rig;
  const H = (wk.rubber = {});
  const TAU = Math.PI * 2;

  /** 灰阶（STYLE.md「2. 色彩」） */
  H.palette = { cream: '#EFE6D2', white: '#FFFDF6', ink: '#1A1714', gray: '#9A9286', light: '#D8CFBB' };
  const P = H.palette;

  /** 节拍：返回 { phase（一拍内 0..1）, squash（拍点压扁、随后弹起，约 -1..1） }。 */
  H.beat = function (t, bpm) {
    const b = 60 / bpm, ph = (((t % b) + b) % b) / b;
    return { phase: ph, squash: Math.cos(ph * TAU) };
  };

  /** 背景：奶油色天空、会转的太阳、跟着节拍起伏的两层山丘、地面。 */
  H.stage = function (ctx, s, t, bpm, scroll = 0) {
    const W = s.W, Hh = s.H, u = s.u, q = H.beat(t, bpm).squash;
    ctx.fillStyle = P.cream; ctx.fillRect(-W, -Hh, W * 3, Hh * 3);
    // 太阳
    const sx = 0.82 * W, sy = 0.2 * Hh, sr = 70 * u * (1 + 0.04 * q);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.4);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * sr * 1.3, Math.sin(a) * sr * 1.3); ctx.lineTo(Math.cos(a) * sr * 1.7, Math.sin(a) * sr * 1.7); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = 8 * u;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill(); ctx.stroke();
    // 山丘
    const hill = (y0, amp, len, fill, sp, k) => {
      ctx.beginPath(); ctx.moveTo(-10, Hh);
      for (let x = -10; x <= W + 10; x += 20 * u) ctx.lineTo(x, y0 - amp * (1 + 0.05 * q * k) * (0.5 + 0.5 * Math.sin((x + scroll * sp) / len)));
      ctx.lineTo(W + 10, Hh); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 7 * u; ctx.stroke();
    };
    hill(0.66 * Hh, 150 * u, 260 * u, P.light, 0.3, 1);
    hill(0.74 * Hh, 90 * u, 190 * u, P.gray, 0.6, -1);
    ctx.fillStyle = P.white; ctx.fillRect(-10, 0.8 * Hh, W + 20, 0.2 * Hh + 10);
    ctx.fillStyle = P.ink; ctx.fillRect(-10, 0.8 * Hh, W + 20, 7 * u);
    for (let i = -1; i < 14; i++) { const x = ((i * 170 * u - scroll) % (W + 340 * u) + W + 340 * u) % (W + 340 * u) - 170 * u; ctx.fillRect(x, 0.9 * Hh, 70 * u, 6 * u); }
  };

  /**
   * 茶壶先生：圆壶身（白底粗黑边）、壶盖、壶嘴、把手、切角大眼、软管四肢、白手套、大圆鞋。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, ground:number, S:number, squash?:number, feet?:number[][], hands?:number[][], lid?:number, blink?:number, mouth?:'smile'|'o', look?:number, u:number}} o
   *   feet / hands 为相对坐标（x 向右、y 向上为负，单位像素，原点在两脚之间的地面）；lid 壶盖抬起 0..1
   * @returns {{spout:number[], body:number[]}} 壶嘴口与壶身中心的画面坐标
   */
  H.teapot = function (ctx, o) {
    const S = o.S, u = o.u, leg = 0.9 * S, by = -(leg + 0.85 * S), b = (o.squash ?? 0) * 0.07;
    const sx = 1 - b * 0.6, sy = 1 + b, lw = 8 * u, out = { outline: P.ink, line: lw * 0.75 };
    const feet = o.feet || [[-0.4 * S, 0], [0.4 * S, 0]], hands = o.hands || [[-0.95 * S, by + 0.55 * S], [0.95 * S, by + 0.55 * S]];
    ctx.save();
    ctx.translate(o.x, o.ground); ctx.scale(sx, sy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const limb = (p0, p2, bulge, col) => { const m = [(p0[0] + p2[0]) / 2 + bulge[0], (p0[1] + p2[1]) / 2 + bulge[1]]; R.hose(ctx, p0, m, p2, { width: 0.16 * S, color: col || P.ink, ...out }); };
    const shoe = (f) => { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.ellipse(f[0] + 0.14 * S, f[1] - 0.16 * S, 0.42 * S, 0.2 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = P.white; ctx.beginPath(); ctx.ellipse(f[0] + 0.3 * S, f[1] - 0.24 * S, 0.1 * S, 0.05 * S, -0.3, 0, TAU); ctx.fill(); };
    const glove = (h) => { ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = lw * 0.75; ctx.beginPath(); ctx.arc(h[0], h[1], 0.2 * S, 0, TAU); ctx.fill(); ctx.stroke(); ctx.lineWidth = lw * 0.5; for (const d of [-0.07, 0.04]) { ctx.beginPath(); ctx.moveTo(h[0] + d * S, h[1] - 0.16 * S); ctx.lineTo(h[0] + d * S, h[1] - 0.02 * S); ctx.stroke(); } };
    // 远侧的腿和手
    limb([-0.35 * S, -leg], [feet[0][0], feet[0][1] - 0.2 * S], [-0.18 * S, 0]); shoe(feet[0]);
    limb([-0.6 * S, by + 0.3 * S], hands[0], [-0.25 * S, 0.2 * S]);
    // 把手
    R.hose(ctx, [-0.8 * S, by - 0.45 * S], [-1.45 * S, by], [-0.8 * S, by + 0.45 * S], { width: 0.14 * S, color: P.white, ...out });
    // 壶嘴
    R.hose(ctx, [0.8 * S, by + 0.2 * S], [1.3 * S, by - 0.05 * S], [1.45 * S, by - 0.6 * S], { width: 0.26 * S, color: P.white, ...out });
    // 壶身
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(0, by, S, 0.9 * S, 0, 0, TAU); ctx.fill(); ctx.stroke();
    // 壶盖
    const ly = by - 0.86 * S - (o.lid ?? 0) * 0.5 * S;
    ctx.beginPath(); ctx.ellipse(0, ly, 0.5 * S, 0.12 * S, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(0, ly - 0.2 * S, 0.11 * S, 0, TAU); ctx.fill();
    // 眼：竖椭圆 + 切角
    const look = (o.look ?? 0) * 0.05 * S, blink = 1 - 0.9 * (o.blink ?? 0);
    for (const ex of [-0.24, 0.24]) {
      const cx = ex * S + look + 0.1 * S, cy = by - 0.22 * S;
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.ellipse(cx, cy, 0.1 * S, 0.21 * S * blink, 0, 0, TAU); ctx.fill();
      if (blink > 0.5) { ctx.fillStyle = P.white; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 0.14 * S, cy - 0.2 * S); ctx.lineTo(cx + 0.16 * S, cy - 0.05 * S); ctx.closePath(); ctx.fill(); }
    }
    // 嘴
    ctx.strokeStyle = P.ink; ctx.lineWidth = lw * 0.7;
    ctx.beginPath();
    if (o.mouth === 'o') { ctx.ellipse(0.12 * S, by + 0.3 * S, 0.07 * S, 0.09 * S, 0, 0, TAU); ctx.fillStyle = P.ink; ctx.fill(); }
    else { ctx.arc(0.1 * S, by + 0.1 * S, 0.4 * S, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    // 近侧的腿和手
    limb([0.35 * S, -leg], [feet[1][0], feet[1][1] - 0.2 * S], [0.18 * S, 0]); shoe(feet[1]);
    limb([0.6 * S, by + 0.35 * S], hands[1], [0.25 * S, 0.2 * S]);
    glove(hands[0]); glove(hands[1]);
    ctx.restore();
    return { spout: [o.x + 1.45 * S * sx, o.ground + (by - 0.75 * S) * sy], body: [o.x, o.ground + by * sy] };
  };

  /** 音符：从一点升起的一串小音符（随时间上飘、左右摆、淡出）。 */
  H.notes = function (ctx, at, t, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.fillStyle = P.ink; ctx.strokeStyle = P.ink; ctx.lineWidth = 5 * o.u; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.45 + i / 4) % 1, x = at[0] + Math.sin(q * 6 + i) * 40 * o.u + q * 60 * o.u, y = at[1] - q * 320 * o.u, r = 16 * o.u;
      ctx.globalAlpha = k * Math.min(1, q * 6) * (1 - q);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.75, -0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + r * 0.9, y); ctx.lineTo(x + r * 0.9, y - r * 3); ctx.lineTo(x + r * 2.2, y - r * 2.4); ctx.stroke();
    }
    ctx.restore();
  };

  /** 标题字：粗体字加黑色厚影（老动画片头的味道），k 弹出。 */
  H.title = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = 1 + Math.sin(k * Math.PI) * 0.15;
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.05); ctx.scale(e * Math.min(1, k * 2.5), e * Math.min(1, k * 2.5));
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(o.size));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.strokeStyle = P.ink; ctx.lineWidth = o.size * 0.16; ctx.strokeText(text, 0, 0);
    ctx.fillStyle = o.color || P.white; ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  /** 圈入圈出（黑色外圈、中间圆孔）。k 1 全开。 */
  H.iris = function (ctx, s, k, at) {
    if (k >= 1) return;
    const [cx, cy] = at, Rr = Math.hypot(s.W, s.H) * wk.clamp(k);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.rect(0, 0, s.W, s.H); ctx.arc(cx, cy, Math.max(1, Rr), 0, TAU); ctx.fill('evenodd'); ctx.restore();
  };

  /** 老动画后期：暖调黑白、颗粒、划痕、闪烁、暗角、圆角片框。 */
  H.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.2, contrast: 1.08 });
    wk.post.grain(ctx, s, { amount: 0.28, size: 1.8 });
    wk.post.damage(ctx, s, { scratches: 0.8, dust: 3, alpha: 0.4, color: '#000' });
    wk.post.flicker(ctx, s, { amount: 0.04 });
    wk.post.vignette(ctx, s, { amount: 0.5 });
    wk.post.matte(ctx, s, { round: 60 });
  };
})();
