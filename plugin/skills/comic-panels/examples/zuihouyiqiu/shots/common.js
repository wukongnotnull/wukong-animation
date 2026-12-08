// 全片是一页四格漫画：球场、眼神、出手、入网。格子按全片时间依次上墨，镜头在格子之间移动。
(function () {
  const K = wk.comic, P = wk.comic.palette, seg = wk.seg, lerp = wk.lerp, TAU = Math.PI * 2;
  const yb = (x) => 515 - (30 * (x - 60)) / 1800, yt = (x) => 547 - (30 * (x - 60)) / 1800;
  function panels(s) {
    const m = (pts) => pts.map((p) => [p[0] * s.u, p[1] * s.u]);
    return {
      A: m([[60, 50], [1190, 50], [1150, yb(1150)], [60, 515]]),
      B: m([[1222, 50], [1860, 50], [1860, 485], [1182, yb(1182)]]),
      C: m([[60, 547], [800, yt(800)], [850, 1030], [60, 1030]]),
      D: m([[832, yt(832)], [1860, 517], [1860, 1030], [882, 1030]]),
    };
  }
  // 各格上墨的时刻
  const INK = { A: [0.2, 0.9], B: [4.3, 5.0], C: [8.3, 9.0], D: [11.9, 12.5] };
  const SOFT = { B: true, C: true };

  function drawA(ctx, b, s, t) {
    const u = s.u, fy = b.y + b.h * 0.56;
    K.tone(ctx, (c) => c.rect(b.x, b.y, b.w, b.h * 0.56), { pitch: 11 * u, size: 0.16 });
    ctx.fillStyle = P.ink;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 48; i++) { ctx.beginPath(); ctx.arc(b.x + (i + (r % 2) * 0.5) * 25 * u, b.y + b.h * (0.4 + r * 0.05), 9 * u, 0, TAU); ctx.fill(); }
    ctx.fillRect(b.x, fy - 8 * u, b.w, 8 * u);
    ctx.fillStyle = P.white; ctx.fillRect(b.x, fy, b.w, b.h);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.ellipse(b.x + b.w * 0.45, b.y + b.h * 0.82, b.w * 0.16, b.h * 0.1, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.72, fy + 10 * u); ctx.lineTo(b.x + b.w * 0.66, b.y + b.h); ctx.moveTo(b.x + b.w * 0.72, fy + 10 * u); ctx.lineTo(b.x + b.w, fy + 26 * u); ctx.stroke();
    // 篮架
    const hx = b.x + b.w * 0.9, hy = b.y + b.h * 0.3;
    ctx.fillStyle = P.ink; ctx.fillRect(hx + 30 * u, hy - 10 * u, 10 * u, b.h); ctx.fillRect(hx + 18 * u, hy - 46 * u, 12 * u, 92 * u);
    ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.moveTo(hx + 18 * u, hy + 30 * u); ctx.lineTo(hx - 34 * u, hy + 30 * u); ctx.stroke();
    ctx.lineWidth = 2 * u; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(hx - 34 * u + i * 13 * u, hy + 30 * u); ctx.lineTo(hx - 26 * u + i * 9 * u, hy + 66 * u); ctx.stroke(); }
    // 记分牌
    const sx = b.cx - 150 * u, sy = b.y + 22 * u;
    ctx.fillStyle = P.ink; ctx.fillRect(sx, sy, 300 * u, 112 * u);
    ctx.fillStyle = P.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = wk.font('Inter', Math.round(50 * u), '800'); ctx.fillText('98 : 99', sx + 150 * u, sy + 38 * u);
    ctx.fillStyle = P.spot; ctx.font = wk.font('Inter', Math.round(36 * u), '800'); ctx.fillText(Math.floor(t * 2) % 2 ? '00:03' : '00 03', sx + 150 * u, sy + 84 * u);
    // 球员
    const gy = b.y + b.h * 0.9;
    K.figure(ctx, b.x + b.w * 0.1, gy - 20 * u, 130 * u, 'stand');
    K.figure(ctx, b.x + b.w * 0.74, gy - 26 * u, 135 * u, 'stand', { flip: true });
    K.figure(ctx, b.x + b.w * 0.5, gy, 165 * u, 'guard', { flip: true });
    const J = K.figure(ctx, b.x + b.w * 0.3, gy, 160 * u, 'dribble');
    const bounce = Math.abs(Math.sin(t * 5));
    K.ball(ctx, J.handR[0] + 6 * u, lerp(gy - 14 * u, J.handR[1] + 16 * u, bounce), 14 * u, t * 3, u * 0.6);
    K.bubble(ctx, '最后三秒，落后一分。', { x: b.x + 190 * u, y: b.y + 52 * u, size: 26 * u, kind: 'box', k: seg(t, 0.9, 1.3), u });
  }

  function drawB(ctx, b, s, t) {
    const u = s.u;
    K.focus(ctx, b.cx, b.y + b.h * 0.6, b.w * 0.37, b.w, 90, 4);
    K.eyes(ctx, b, { narrow: seg(t, 5.4, 6.2, 'sineInOut') * 0.7, look: 0.4, drop: seg(t, 5.2, 7.4), u });
    K.bubble(ctx, '就这一球。', { x: b.x + b.w * 0.24, y: b.y + b.h * 0.9, size: 28 * u, k: seg(t, 5.8, 6.2), u });
  }

  function drawC(ctx, b, s, t) {
    const u = s.u, gy = b.y + b.h * 0.9;
    K.speed(ctx, b, { angle: -1.25, n: 70, seed: 5, u });
    ctx.fillStyle = P.white; ctx.fillRect(b.x, gy, b.w, b.h);
    K.tone(ctx, (c) => c.rect(b.x, gy, b.w, b.h), { pitch: 9 * u, size: 0.3 });
    ctx.fillStyle = P.ink; ctx.fillRect(b.x, gy - 3 * u, b.w, 6 * u);
    K.figure(ctx, b.x + b.w * 0.76, gy - 30 * u, 270 * u, 'block', { flip: true, outline: 5 * u });
    const lift = 26 * u + Math.sin(seg(t, 8.3, 10.6) * Math.PI) * 14 * u;
    const J = K.figure(ctx, b.x + b.w * 0.34, gy - lift, 330 * u, 'shoot', { outline: 6 * u });
    const k = seg(t, 9.3, 10.5, 'quadOut'), x0 = J.handR[0] + 6 * u, y0 = J.handR[1] - 34 * u;
    K.ball(ctx, lerp(x0, b.x + b.w * 1.02, k), lerp(y0, b.y - 50 * u, k) - Math.sin(k * Math.PI) * 30 * u, 32 * u, t * 4, u);
    K.sfx(ctx, '嗖', { x: b.x + b.w * 0.6, y: b.y + b.h * 0.3, size: 110 * u, rot: -0.3, k: seg(t, 9.4, 9.8) });
  }

  function drawD(ctx, b, s, t) {
    const u = s.u, rx = b.x + b.w * 0.6, ry = b.y + b.h * 0.42, rw = 120 * u, rh = 26 * u;
    const kb = seg(t, 12.5, 13.5), by = lerp(b.y - 70 * u, b.y + b.h + 80 * u, kb), hit = seg(t, 12.9, 13.1);
    K.focus(ctx, rx, ry + 40 * u, b.w * 0.3, b.w, 80, 9);
    // 篮板
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = 6 * u; ctx.lineJoin = 'miter';
    ctx.beginPath(); ctx.rect(rx - 150 * u, ry - 190 * u, 300 * u, 170 * u); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4 * u; ctx.strokeRect(rx - 56 * u, ry - 110 * u, 112 * u, 84 * u);
    ctx.fillStyle = P.ink; ctx.fillRect(rx - 10 * u, ry - 24 * u, 20 * u, 24 * u);
    // 篮筐后半圈
    ctx.lineWidth = 9 * u; ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, 0, Math.PI, TAU); ctx.stroke();
    // 球
    if (kb > 0 && kb < 1) K.ball(ctx, rx + Math.sin(kb * 3) * 4 * u, by, 64 * u, t * 5, u);
    // 网：球穿过后左右摆
    const sw = Math.sin((t - 12.9) * 14) * Math.exp(-(t - 12.9) * 2.2) * 22 * u * (t > 12.9 ? 1 : 0), bulge = Math.sin(wk.clamp((by - ry) / (190 * u)) * Math.PI) * 26 * u;
    ctx.lineWidth = 3 * u; ctx.strokeStyle = P.ink;
    for (let i = 0; i <= 8; i++) { const q = i / 8, tx = rx - rw + q * 2 * rw, bx = rx - rw * 0.55 + q * 1.1 * rw + sw; ctx.beginPath(); ctx.moveTo(tx, ry + Math.sin(q * Math.PI) * rh); ctx.quadraticCurveTo((tx + bx) / 2 + (q - 0.5) * 2 * bulge, ry + 90 * u, bx, ry + 180 * u); ctx.stroke(); }
    for (const yy of [60, 120]) { ctx.beginPath(); ctx.ellipse(rx + sw * (yy / 180), ry + yy * u, rw * (1 - 0.3 * (yy / 180)) + bulge * 0.5, rh * 0.8, 0, 0, Math.PI); ctx.stroke(); }
    // 篮筐前半圈
    ctx.lineWidth = 9 * u; ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI); ctx.stroke();
    K.burst(ctx, b.x + b.w * 0.2, b.y + b.h * 0.36, 90 * u, 170 * u, 12, { k: hit, line: 5 * u, seed: 2 });
    K.sfx(ctx, '唰！', { x: b.x + b.w * 0.13, y: b.y + b.h * 0.38, size: 96 * u, rot: -0.14, color: P.spot, k: seg(t, 12.95, 13.3) });
    K.bubble(ctx, '进了！！', { x: b.x + b.w * 0.86, y: b.y + b.h * 0.8, size: 40 * u, kind: 'shout', k: seg(t, 13.5, 13.9), u });
  }
  const DRAW = { A: drawA, B: drawB, C: drawC, D: drawD };

  wk.film = {
    views(s) { const p = panels(s); return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, A: K.view(s, p.A, 0.7), B: K.view(s, p.B), C: K.view(s, p.C) }; },
    /** 慢推：在一个取景上再推近一点（给静止的格子一点生气） */
    push(v, k, amt = 0.05) { return { ...v, zoom: v.zoom * (1 + amt * k) }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, u = s.u, p = panels(s);
      ctx.save();
      ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      K.page(ctx, s);
      for (const id of ['A', 'B', 'C', 'D']) {
        const k = seg(t, INK[id][0], INK[id][1]);
        K.sketch(ctx, p[id], u, 1 - k);
        K.panel(ctx, p[id], k, (c, b) => DRAW[id](c, b, s, t), { u, soft: SOFT[id] });
      }
      ctx.restore();
    },
  };
})();
