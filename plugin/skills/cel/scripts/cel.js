/* 赛璐璐动画 · 风格积木 —— 挂在 wk.cel 下。依赖 wk.c2d（canvas2d）。
 * 赛璐璐的画面：角色是平涂色块加一档硬边阴影、细的深色描线；背景是画出来的蓝天白云和草坡；
 * 动得很省——头发、围巾、裙摆在风里飘，眼睛眨一下，高光闪一下；需要速度时加速度线。
 * 示范角色是原创的围巾少女。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = (wk.cel = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  C.palette = {
    skyTop: '#3B8BDE', skyLow: '#C4E5FA', cloud: '#FFFFFF', cloudShade: '#CFE0F2', grass: '#72C44E', grassShade: '#3F9442', grassHi: '#A8E06C',
    skin: '#FFE1CB', skinShade: '#EDB99C', hair: '#3C2C4C', hairHi: '#6C5B88', scarf: '#E9463C', scarfShade: '#B52E30',
    shirt: '#FFFFFF', shirtShade: '#C8D3E6', skirt: '#2E3F6E', skirtShade: '#1F2B50', line: '#2A2030', iris: '#3A72D4', irisDark: '#234A9A', white: '#FFFFFF',
  };
  const P = C.palette;

  /** 背景天空：渐变蓝天与几朵带底部阴影的积云（缓慢飘动）。 */
  C.sky = function (ctx, s, t) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H * 0.9);
    g.addColorStop(0, P.skyTop); g.addColorStop(1, P.skyLow);
    ctx.fillStyle = g; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    const r = wk.rng(12), u = s.u;
    for (let i = 0; i < 6; i++) {
      const x = ((r() * 1.4 * s.W + t * 14 * u * r.range(0.5, 1.2)) % (1.4 * s.W)) - 0.2 * s.W, y = r.range(0.08, 0.5) * s.H, sc = r.range(0.7, 1.5) * u;
      const puff = (dy, col) => { ctx.fillStyle = col; ctx.beginPath(); for (const [dx, yy, rr] of [[-90, 10, 50], [-40, -22, 66], [30, -30, 74], [95, 4, 54], [0, 16, 70]]) { ctx.moveTo(x + dx * sc + rr * sc, y + (yy + dy) * sc); ctx.arc(x + dx * sc, y + (yy + dy) * sc, rr * sc, 0, TAU); } ctx.fill(); };
      puff(14, P.cloudShade); puff(0, P.cloud);
    }
  };

  /** 草坡在横坐标 x 处的坡面高度（让角色踩在坡上）。top 与 hill 的 top 相同。 */
  C.hillY = function (s, top, x) {
    const W = s.W, H = s.H, bx = (q) => (1 - q) * (1 - q) * -0.1 * W + 2 * q * (1 - q) * 0.3 * W + q * q * 1.1 * W;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bx(m) < x) lo = m; else hi = m; }
    const q = (lo + hi) / 2;
    return (1 - q) * (1 - q) * 1.1 * H + 2 * q * (1 - q) * (top - 0.16 * H) + q * q * (top + 0.22 * H);
  };

  /** 草坡：一道圆弧形的山坡，背光面一档深绿，坡上几簇随风摆的草。top 为坡顶 y。 */
  C.hill = function (ctx, s, t, top) {
    const W = s.W, H = s.H, u = s.u;
    const path = () => { ctx.beginPath(); ctx.moveTo(-0.1 * W, H * 1.1); ctx.quadraticCurveTo(0.3 * W, top - 0.16 * H, 1.1 * W, top + 0.22 * H); ctx.lineTo(1.1 * W, H * 1.1); ctx.closePath(); };
    path(); ctx.fillStyle = P.grass; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = P.grassShade; ctx.beginPath(); ctx.moveTo(-0.1 * W, H * 1.1); ctx.quadraticCurveTo(0.2 * W, top + 0.1 * H, 1.1 * W, top + 0.5 * H); ctx.lineTo(1.1 * W, H * 1.2); ctx.closePath(); ctx.fill();
    const r = wk.rng(3);
    ctx.strokeStyle = P.grassHi; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = r() * W, y = top + r.range(0.0, 0.3) * H + (x / W) * 0.1 * H, sway = Math.sin(t * 3 + x * 0.01) * 12 * u + 10 * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway * 0.4, y - 16 * u, x + sway, y - 26 * u); ctx.stroke(); }
    ctx.restore();
  };

  /**
   * 飘带：一条随风飘的带子（头发束、围巾），根部固定、越到末端摆得越大；fill 为亮面，shade 给出时沿下缘加一档阴影。
   */
  C.ribbon = function (ctx, x, y, o) {
    const n = 14, up = [], dn = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n, wob = Math.sin(o.phase - q * 5) * o.amp * q, px = x + Math.cos(o.angle) * o.len * q - Math.sin(o.angle) * wob, py = y + Math.sin(o.angle) * o.len * q + Math.cos(o.angle) * wob + q * q * (o.droop ?? 0);
      const w = wk.lerp(o.w0, o.w1, q) / 2;
      up.push([px + Math.sin(o.angle) * w, py - Math.cos(o.angle) * w]); dn.push([px - Math.sin(o.angle) * w, py + Math.cos(o.angle) * w]);
    }
    const poly = (a, b) => { ctx.beginPath(); a.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); for (let i = b.length - 1; i >= 0; i--) ctx.lineTo(b[i][0], b[i][1]); ctx.closePath(); };
    poly(up, dn); ctx.fillStyle = o.fill; ctx.fill();
    if (o.shade) { const mid = up.map((p, i) => [(p[0] + dn[i][0] * 2) / 3, (p[1] + dn[i][1] * 2) / 3]); poly(mid, dn); ctx.fillStyle = o.shade; ctx.fill(); }
    poly(up, dn); ctx.strokeStyle = P.line; ctx.lineWidth = o.line; ctx.lineJoin = 'round'; ctx.stroke();
  };

  /**
   * 围巾少女（原创）：站在坡上、面向右前方；头发与围巾向右飘，裙摆轻摆。
   * @param {{x:number, ground:number, H:number, t:number, arm?:number, blink?:number, u:number}} o arm 0..1 右臂抬起（投掷 / 挥手）
   * @returns {{hand:number[], head:number[]}}
   */
  C.girl = function (ctx, o) {
    const H = o.H, u = o.u, lw = 3.5 * u, x = o.x, g = o.ground, t = o.t;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = P.line;
    const box = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
    const tone = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    const hx = x + 0.01 * H, hy = g - 0.86 * H, hr = 0.085 * H, sh = g - 0.74 * H, hip = g - 0.5 * H;
    // 后面的头发束
    for (let i = 0; i < 4; i++) C.ribbon(ctx, hx - hr * 0.5, hy - hr * 0.2 + i * hr * 0.35, { angle: 0.12 + i * 0.07, len: (0.34 - i * 0.03) * H, w0: hr * 0.9, w1: hr * 0.15, phase: t * 4 + i * 0.8, amp: 0.035 * H, fill: P.hair, line: lw });
    // 腿与鞋
    for (const dx of [-0.035, 0.035]) { box([[x + dx * H - 0.03 * H, hip], [x + dx * H + 0.03 * H, hip], [x + dx * H + 0.024 * H, g - 0.03 * H], [x + dx * H - 0.024 * H, g - 0.03 * H]], P.skin); box([[x + dx * H - 0.028 * H, g - 0.035 * H], [x + dx * H + 0.045 * H, g - 0.035 * H], [x + dx * H + 0.05 * H, g], [x + dx * H - 0.028 * H, g]], P.line); }
    // 裙
    const sw = Math.sin(t * 4) * 0.012 * H;
    box([[x - 0.07 * H, hip - 0.06 * H], [x + 0.07 * H, hip - 0.06 * H], [x + 0.12 * H + sw, hip + 0.16 * H], [x - 0.1 * H + sw * 0.5, hip + 0.16 * H]], P.skirt);
    tone([[x - 0.07 * H, hip - 0.06 * H], [x - 0.02 * H, hip - 0.06 * H], [x - 0.04 * H + sw * 0.5, hip + 0.16 * H], [x - 0.1 * H + sw * 0.5, hip + 0.16 * H]], P.skirtShade);
    // 上衣
    box([[x - 0.075 * H, sh], [x + 0.075 * H, sh], [x + 0.07 * H, hip - 0.05 * H], [x - 0.07 * H, hip - 0.05 * H]], P.shirt);
    tone([[x - 0.073 * H, sh + lw], [x - 0.02 * H, sh + lw], [x - 0.03 * H, hip - 0.05 * H - lw], [x - 0.068 * H, hip - 0.05 * H - lw]], P.shirtShade);
    // 左臂（垂着）
    box([[x - 0.1 * H, sh + 0.01 * H], [x - 0.065 * H, sh + 0.01 * H], [x - 0.07 * H, sh + 0.24 * H], [x - 0.1 * H, sh + 0.24 * H]], P.shirtShade);
    // 脖子与头
    box([[x - 0.02 * H, sh - 0.04 * H], [x + 0.025 * H, sh - 0.04 * H], [x + 0.025 * H, sh + 0.01 * H], [x - 0.02 * H, sh + 0.01 * H]], P.skinShade);
    ctx.beginPath(); ctx.ellipse(hx, hy, hr * 0.92, hr, 0, 0, TAU); ctx.fillStyle = P.skin; ctx.fill(); ctx.stroke();
    // 脸：眼、嘴
    const bl = 1 - 0.9 * (o.blink ?? 0);
    for (const ex of [0.05, 0.5]) { ctx.fillStyle = P.irisDark; ctx.beginPath(); ctx.ellipse(hx + ex * hr, hy + hr * 0.1, hr * 0.13, hr * 0.2 * bl, 0, 0, TAU); ctx.fill(); if (bl > 0.5) { ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(hx + ex * hr + hr * 0.04, hy + hr * 0.02, hr * 0.05, 0, TAU); ctx.fill(); } }
    ctx.beginPath(); ctx.arc(hx + hr * 0.3, hy + hr * 0.5, hr * 0.12, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    // 头发（头顶与刘海）+ 高光
    ctx.beginPath(); ctx.arc(hx - hr * 0.05, hy - hr * 0.12, hr * 1.06, Math.PI * 0.92, Math.PI * 2.08); ctx.quadraticCurveTo(hx + hr * 0.6, hy - hr * 0.5, hx + hr * 0.2, hy - hr * 0.15); ctx.quadraticCurveTo(hx - hr * 0.2, hy - hr * 0.45, hx - hr * 0.6, hy - hr * 0.05); ctx.closePath(); ctx.fillStyle = P.hair; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = P.hairHi; ctx.lineWidth = lw * 1.6; ctx.beginPath(); ctx.arc(hx - hr * 0.05, hy - hr * 0.12, hr * 0.78, Math.PI * 1.25, Math.PI * 1.7); ctx.stroke(); ctx.strokeStyle = P.line; ctx.lineWidth = lw;
    // 围巾：脖子一圈 + 向右飘的两条
    C.ribbon(ctx, x - 0.02 * H, sh - 0.005 * H, { angle: 0.1, len: 0.42 * H, w0: 0.05 * H, w1: 0.04 * H, phase: t * 5, amp: 0.04 * H, fill: P.scarf, shade: P.scarfShade, line: lw });
    C.ribbon(ctx, x - 0.02 * H, sh + 0.02 * H, { angle: 0.3, len: 0.3 * H, w0: 0.05 * H, w1: 0.04 * H, phase: t * 5 + 1.3, amp: 0.035 * H, fill: P.scarf, shade: P.scarfShade, line: lw });
    box([[x - 0.06 * H, sh - 0.035 * H], [x + 0.06 * H, sh - 0.035 * H], [x + 0.065 * H, sh + 0.025 * H], [x - 0.065 * H, sh + 0.025 * H]], P.scarf);
    // 右臂：从肩向前上方抬起
    const a = wk.lerp(1.45, -0.9, wk.clamp(o.arm ?? 0)), sx = x + 0.07 * H, sy = sh + 0.025 * H, ex2 = sx + Math.cos(a) * 0.13 * H, ey2 = sy + Math.sin(a) * 0.13 * H, hx2 = ex2 + Math.cos(a - 0.4) * 0.12 * H, hy2 = ey2 + Math.sin(a - 0.4) * 0.12 * H;
    ctx.lineWidth = 0.05 * H + lw * 2; ctx.strokeStyle = P.line; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex2, ey2); ctx.lineTo(hx2, hy2); ctx.stroke();
    ctx.lineWidth = 0.05 * H; ctx.strokeStyle = P.shirt; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex2, ey2); ctx.lineTo(hx2, hy2); ctx.stroke();
    ctx.lineWidth = lw; ctx.strokeStyle = P.line; ctx.fillStyle = P.skin; ctx.beginPath(); ctx.arc(hx2, hy2, 0.028 * H, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    return { hand: [hx2, hy2], head: [hx, hy] };
  };

  /** 眼睛特写（铺满画面）：皮肤底、刘海、两只大眼（虹膜上暗下亮、瞳孔、两处高光、粗上睫毛）。blink 0..1，look -1..1 视线左右。 */
  C.eyes = function (ctx, s, o) {
    const W = s.W, H = s.H, u = s.u, bl = 1 - (o.blink ?? 0);
    ctx.fillStyle = P.skin; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = P.skinShade; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 0.3 * H); ctx.quadraticCurveTo(0.7 * W, 0.2 * H, 0.5 * W, 0.34 * H); ctx.quadraticCurveTo(0.25 * W, 0.2 * H, 0, 0.36 * H); ctx.closePath(); ctx.fill();
    for (const cx of [0.3 * W, 0.7 * W]) {
      const cy = 0.56 * H, rx = 0.13 * W, ry = 0.2 * H * Math.max(0.06, bl);
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fillStyle = P.white; ctx.fill(); ctx.clip();
      const ix = cx + (o.look ?? 0) * 0.035 * W, ir = 0.115 * W;
      ctx.fillStyle = P.iris; ctx.beginPath(); ctx.arc(ix, cy, ir, 0, TAU); ctx.fill();
      ctx.fillStyle = P.irisDark; ctx.beginPath(); ctx.arc(ix, cy - ir * 0.35, ir, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.line; ctx.beginPath(); ctx.arc(ix, cy, ir * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = P.white; const sp = 1 + 0.15 * Math.sin((o.t ?? 0) * 6);
      ctx.beginPath(); ctx.ellipse(ix + ir * 0.4, cy - ir * 0.42, ir * 0.24 * sp, ir * 0.3 * sp, -0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ix - ir * 0.42, cy + ir * 0.45, ir * 0.11, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = P.line; ctx.lineCap = 'round'; ctx.lineWidth = 22 * u; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.lineWidth = 10 * u; ctx.beginPath(); ctx.moveTo(cx - rx * 0.9, cy - 0.3 * H); ctx.quadraticCurveTo(cx, cy - 0.36 * H, cx + rx * 0.9, cy - 0.31 * H); ctx.stroke();
    }
    ctx.fillStyle = P.hair; ctx.strokeStyle = P.line; ctx.lineWidth = 6 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 0.2 * H); ctx.quadraticCurveTo(0.8 * W, 0.05 * H, 0.62 * W, 0.24 * H); ctx.quadraticCurveTo(0.5 * W, 0.04 * H, 0.36 * W, 0.26 * H); ctx.quadraticCurveTo(0.2 * W, 0.06 * H, 0, 0.26 * H); ctx.closePath(); ctx.fill(); ctx.stroke();
  };

  /** 纸飞机：白色亮面加一档阴影。 */
  C.plane = function (ctx, x, y, size, rot, u) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineJoin = 'round'; ctx.strokeStyle = P.line; ctx.lineWidth = 3 * u;
    ctx.fillStyle = P.shirtShade; ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.7, size * 0.1); ctx.lineTo(-size * 0.45, size * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.white; ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.8, -size * 0.45); ctx.lineTo(-size * 0.7, size * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };

  /** 速度线：朝一个方向的白色细长线（随时间流动），k 强度。 */
  C.speed = function (ctx, s, t, k, angle = -0.2) {
    if (k <= 0) return;
    const r = wk.rng(8);
    ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.75 * k})`; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = r() * s.H, sp = r.range(1.2, 2.6), len = r.range(120, 420) * s.u, x = ((r() * s.W - t * sp * s.W) % (1.3 * s.W) + 1.3 * s.W) % (1.3 * s.W) - 0.15 * s.W;
      ctx.lineWidth = r.range(2, 6) * s.u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len); ctx.stroke();
    }
    ctx.restore();
  };

  /** 片名：白字深色描边，淡入上浮。 */
  C.title = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(o.size)); ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.strokeStyle = P.line; ctx.lineWidth = o.size * 0.1; ctx.strokeText(text, o.x, o.y + (1 - k) * 20);
    ctx.fillStyle = P.white; ctx.fillText(text, o.x, o.y + (1 - k) * 20);
    ctx.restore();
  };
})();
