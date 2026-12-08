/* Q 版萌系 · 风格积木 —— 挂在 wk.chibi 下。依赖 wk.c2d、wk.rig（rig2d）。
 * Q 版的画面：两三头身的小人——头占一半、眼睛又大又亮、手脚短短的；粉嫩的配色、柔和的棕色细描边、腮红；
 * 动作是一蹦一蹦的，情绪用小星星、爱心、汗滴这些符号来放大。示范角色是原创的"团子"。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const R = wk.rig;
  const C = (wk.chibi = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  C.palette = { bg1: '#FFF0F3', bg2: '#E6F3FF', dot: '#FFFFFF', skin: '#FFE4D2', blush: '#FFB0B8', hair: '#7B4B3A', hairHi: '#A9705A', dress: '#8ED4C8', dress2: '#5DB9AB', shoe: '#F58E86', eye: '#3B2A2A', line: '#6B4A44', star: '#FFD24A', heart: '#FF7C96', white: '#FFFFFF', toast: '#F2C078', crust: '#C98A45' };
  const P = C.palette;

  /** 背景：粉到浅蓝的渐变、缓慢上飘的白色圆点。 */
  C.bg = function (ctx, s, t) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, P.bg2); g.addColorStop(1, P.bg1);
    ctx.fillStyle = g; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    const r = wk.rng(6);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 26; i++) { const x = r() * s.W, y = ((r() * s.H - t * 14 * s.u * r.range(0.5, 1.5)) % s.H + s.H) % s.H; ctx.beginPath(); ctx.arc(x, y, r.range(10, 34) * s.u, 0, TAU); ctx.fill(); }
  };

  /**
   * 团子（原创 Q 版女孩）：大头、丸子头、大眼、小裙子、短手短脚。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, ground:number, H:number, pose?:object, eyes?:'open'|'happy'|'sparkle'|'closed', mouth?:'smile'|'open'|'munch', blush?:number, tilt?:number, squash?:number, lift?:number, u:number}} o
   * @returns {{head:number[], handR:number[], handL:number[]}}
   */
  C.girl = function (ctx, o) {
    const Hh = o.H, u = o.u, lw = 4 * u, sq = (o.squash ?? 0) * 0.06;
    const def = R.humanoid(Hh, { head: 0.24, torso: 0.2, arm: 0.14, leg: 0.1 });
    const pose = o.pose || {};
    const J0 = R.solve(def, pose, { x: 0, y: 0 });
    const low = Math.max(J0.footR.y1, J0.footL.y1, J0.shinR.y1, J0.shinL.y1);
    const J = R.solve(def, pose, { x: 0, y: -low });
    ctx.save();
    ctx.translate(o.x, o.ground - (o.lift ?? 0));
    ctx.scale(1 - sq * 0.6, 1 + sq);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const sh = 0.085 * Hh, hp = 0.05 * Hh, st = { stroke: P.line, line: lw };
    const off = (b, dx) => ({ x0: b.x0 + dx, y0: b.y0, x1: b.x1 + dx, y1: b.y1 });
    const hx = J.head.x1, hy = J.head.y1, hr = 0.27 * Hh;
    // 后发与丸子
    ctx.fillStyle = P.hair; ctx.strokeStyle = P.line; ctx.lineWidth = lw;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + sx * hr * 0.72, hy - hr * 0.86, hr * 0.34, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(hx, hy, hr * 1.06, 0, TAU); ctx.fill(); ctx.stroke();
    // 腿与鞋
    for (const [sd, dx] of [['L', -hp], ['R', hp]]) {
      R.capsule(ctx, off(J['thigh' + sd], dx), 0.075 * Hh, 0.07 * Hh, P.skin, st);
      R.capsule(ctx, off(J['shin' + sd], dx), 0.07 * Hh, 0.065 * Hh, P.skin, st);
      const f = off(J['shin' + sd], dx);
      ctx.fillStyle = P.shoe; ctx.beginPath(); ctx.ellipse(f.x1 + 0.01 * Hh, f.y1 + 0.005 * Hh, 0.06 * Hh, 0.04 * Hh, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
    // 裙子
    const sy0 = J.spine.y1 + 0.01 * Hh, sy1 = J.spine.y0 + 0.07 * Hh;
    ctx.fillStyle = P.dress; ctx.beginPath(); ctx.moveTo(-0.085 * Hh, sy0); ctx.lineTo(0.085 * Hh, sy0); ctx.quadraticCurveTo(0.15 * Hh, (sy0 + sy1) / 2, 0.17 * Hh, sy1); ctx.quadraticCurveTo(0, sy1 + 0.03 * Hh, -0.17 * Hh, sy1); ctx.quadraticCurveTo(-0.15 * Hh, (sy0 + sy1) / 2, -0.085 * Hh, sy0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.dress2; ctx.beginPath(); ctx.ellipse(0, sy1 - 0.012 * Hh, 0.15 * Hh, 0.018 * Hh, 0, 0, Math.PI); ctx.fill();
    // 头
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(o.tilt ?? 0);
    ctx.fillStyle = P.skin; ctx.beginPath(); ctx.arc(0, 0, hr, 0, TAU); ctx.fill(); ctx.stroke();
    // 腮红
    const bl = o.blush ?? 0.6;
    ctx.fillStyle = P.blush; ctx.globalAlpha = bl;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * hr * 0.62, hr * 0.32, hr * (o.mouth === 'munch' ? 0.2 : 0.15), hr * 0.09, 0, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    // 眼
    const ex = hr * 0.42, ey = hr * 0.1, erx = hr * 0.17, ery = hr * 0.24;
    for (const sx of [-1, 1]) {
      const cx = sx * ex;
      if (o.eyes === 'happy' || o.eyes === 'closed') {
        ctx.strokeStyle = P.eye; ctx.lineWidth = lw * 1.3; ctx.beginPath();
        if (o.eyes === 'happy') ctx.arc(cx, ey + ery * 0.4, erx, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(cx, ey - ery * 0.3, erx, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke(); ctx.strokeStyle = P.line; ctx.lineWidth = lw;
      } else {
        ctx.fillStyle = P.eye; ctx.beginPath(); ctx.ellipse(cx, ey, erx, ery, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = P.hairHi; ctx.beginPath(); ctx.ellipse(cx, ey + ery * 0.35, erx * 0.7, ery * 0.45, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = P.white;
        const big = o.eyes === 'sparkle' ? 1.45 : 1;
        { ctx.beginPath(); ctx.arc(cx + erx * 0.28, ey - ery * 0.38, erx * 0.38 * big, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(cx - erx * 0.35, ey + ery * 0.35, erx * 0.18 * big, 0, TAU); ctx.fill(); if (big > 1) { ctx.beginPath(); ctx.arc(cx + erx * 0.35, ey + ery * 0.5, erx * 0.14, 0, TAU); ctx.fill(); } }
      }
    }
    // 嘴
    ctx.strokeStyle = P.line; ctx.lineWidth = lw;
    ctx.beginPath();
    if (o.mouth === 'open') { ctx.moveTo(-hr * 0.12, hr * 0.5); ctx.quadraticCurveTo(0, hr * 0.78, hr * 0.12, hr * 0.5); ctx.closePath(); ctx.fillStyle = P.heart; ctx.fill(); ctx.stroke(); }
    else if (o.mouth === 'munch') { ctx.moveTo(-hr * 0.1, hr * 0.56); ctx.quadraticCurveTo(-hr * 0.05, hr * 0.5, 0, hr * 0.56); ctx.quadraticCurveTo(hr * 0.05, hr * 0.62, hr * 0.1, hr * 0.56); ctx.stroke(); }
    else { ctx.arc(0, hr * 0.44, hr * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    // 刘海
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, hr - lw * 0.3, 0, TAU); ctx.clip();
    ctx.fillStyle = P.hair; ctx.beginPath(); ctx.moveTo(-hr * 1.1, -hr * 1.1); ctx.lineTo(hr * 1.1, -hr * 1.1); ctx.lineTo(hr * 1.1, hr * 0.1);
    ctx.quadraticCurveTo(hr * 0.75, -hr * 0.5, hr * 0.38, -hr * 0.34); ctx.quadraticCurveTo(hr * 0.2, -hr * 0.15, hr * 0.08, -hr * 0.36); ctx.quadraticCurveTo(-hr * 0.45, -hr * 0.6, -hr * 1.1, hr * 0.15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = P.hairHi; ctx.lineWidth = lw * 1.4; ctx.beginPath(); ctx.arc(-hr * 0.1, -hr * 0.2, hr * 0.62, Math.PI * 1.2, Math.PI * 1.55); ctx.stroke();
    ctx.restore();
    ctx.restore();
    // 两只手臂（画在头之后，举手时不被大头挡住）
    ctx.strokeStyle = P.line; ctx.lineWidth = lw;
    for (const [sd, dx] of [['L', -sh], ['R', sh]]) { R.capsule(ctx, off(J['arm' + sd], dx), 0.06 * Hh, 0.055 * Hh, P.skin, st); R.capsule(ctx, off(J['fore' + sd], dx), 0.055 * Hh, 0.06 * Hh, P.skin, st); }
    ctx.restore();
    const sx = 1 - sq * 0.6, sy = 1 + sq, base = o.ground - (o.lift ?? 0);
    return { head: [o.x + hx * sx, base + hy * sy], handR: [o.x + (J.foreR.x1 + sh) * sx, base + J.foreR.y1 * sy], handL: [o.x + (J.foreL.x1 - sh) * sx, base + J.foreL.y1 * sy] };
  };

  /** 四角小星星：k 0..1 弹出并旋转。 */
  C.sparkle = function (ctx, x, y, r, k = 1, color) {
    const e = Math.sin(Math.min(1, k) * Math.PI * 0.5) * r;
    if (e <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * 0.8);
    ctx.fillStyle = color || P.star;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? e * 0.32 : e; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  };

  /** 爱心：q 0..1 上飘并淡出。 */
  C.heart = function (ctx, x, y, r, q) {
    if (q <= 0 || q >= 1) return;
    ctx.save(); ctx.translate(x + Math.sin(q * 8) * r * 0.5, y - q * r * 7); ctx.scale(Math.min(1, q * 5), Math.min(1, q * 5)); ctx.globalAlpha = 1 - q * q;
    ctx.fillStyle = P.heart; ctx.beginPath(); ctx.moveTo(0, r * 0.9);
    ctx.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.6, -r * 1.3, 0, -r * 0.4); ctx.bezierCurveTo(r * 0.6, -r * 1.3, r * 1.6, -r * 0.2, 0, r * 0.9); ctx.fill(); ctx.restore();
  };

  /** 吐司：圆角方片加面包边，bite 0..1 被咬掉一角（在离屏画布上挖，不会挖穿背景）。 */
  C.toast = function (ctx, x, y, size, bite, u) {
    const pad = 12 * u, n = Math.ceil(size + pad * 2), off = wk.c2d.offscreen(n, n), g = off.ctx;
    g.translate(n / 2, n / 2);
    g.fillStyle = P.toast; g.strokeStyle = P.crust; g.lineWidth = 7 * u; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-size / 2, -size / 2, size, size, size * 0.22); g.fill(); g.stroke();
    if (bite > 0) { g.globalCompositeOperation = 'destination-out'; for (const [dx, dy] of [[0.5, -0.5], [0.3, -0.52], [0.52, -0.28]]) { g.beginPath(); g.arc(dx * size, dy * size, size * 0.2 * bite, 0, TAU); g.fill(); } }
    ctx.drawImage(off.canvas, x - n / 2, y - n / 2);
  };

  /** 气泡字：白底圆角气泡里的粗圆字，弹出。 */
  C.bubble = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = Math.min(1, k * 2.5) * (1 + Math.sin(k * Math.PI) * 0.12);
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(e, e);
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    const w = ctx.measureText(text).width + o.size * 1.2, h = o.size * 1.9;
    ctx.fillStyle = P.white; ctx.strokeStyle = P.heart; ctx.lineWidth = 6 * o.u;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.heart; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, o.size * 0.04);
    ctx.restore();
  };
})();
