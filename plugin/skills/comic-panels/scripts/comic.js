/* 漫画分镜 · 风格积木 —— 挂在 wk.comic 下。依赖 wk.c2d（canvas2d）。
 * 漫画分镜的画面：一页黑白漫画——斜切的分格、粗黑格线、网点、集中线、速度线、对话气泡、巨大的拟声字；
 * 没上墨的格子是淡蓝色的铅笔框，轮到它时整格"砸"进来；镜头在格子之间移动，全片只有一种点缀色。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const K = (wk.comic = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  K.palette = { paper: '#FDFCF8', white: '#FFFFFF', ink: '#141414', pencil: '#9CC3E6', spot: '#E8372C' };
  const P = K.palette;
  const trace = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };

  /** 稿纸（每帧第一句）。 */
  K.page = function (ctx, s) { ctx.fillStyle = P.paper; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); };

  /** 多边形的外接框：{ x, y, w, h, cx, cy }。 */
  K.bbox = function (pts) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  };

  /** 取景：让一个格子占满画面的 fit（默认 82%）。返回 { cx, cy, zoom }。 */
  K.view = function (s, pts, fit = 0.82) { const b = K.bbox(pts); return { cx: b.cx, cy: b.cy, zoom: Math.min(s.W / b.w, s.H / b.h) * fit }; };

  /** 叠化：k 0..1 从 a 画面过渡到 b 画面（a、b 各自把整幅画满）。格子之间换取景用它，不做长距离横移。 */
  K.dissolve = function (ctx, s, k, a, b) {
    k = wk.clamp(k);
    if (k <= 0) return a(ctx);
    if (k >= 1) return b(ctx);
    a(ctx);
    const off = wk.c2d.offscreen(s.W, s.H);
    b(off.ctx);
    ctx.save(); ctx.globalAlpha = wk.ease.sineInOut(k); ctx.drawImage(off.canvas, 0, 0); ctx.restore();
  };

  /** 铅笔框：还没上墨的格子（淡蓝色细线），alpha 0..1。 */
  K.sketch = function (ctx, pts, u, alpha = 1) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = P.pencil; ctx.lineWidth = 3 * u; ctx.lineJoin = 'round';
    trace(ctx, pts); ctx.stroke();
    const b = K.bbox(pts); ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.moveTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.stroke();
    void b; ctx.restore();
  };

  /**
   * 分格：k 0..1 整格"砸"进来（略放大归位、快速显现）；draw(ctx, bbox) 在格内绘制（已裁切），最后描粗黑格线。
   * 格子占满画面时用 soft（慢慢上墨），否则一下子出现一大片黑白会被判成闪烁。
   * @param {CanvasRenderingContext2D} ctx @param {number[][]} pts 四边形顶点 @param {number} k @param {(ctx:CanvasRenderingContext2D, b:object)=>void} draw @param {{u:number, line?:number, soft?:boolean}} o
   */
  K.panel = function (ctx, pts, k, draw, o) {
    k = wk.clamp(k);
    if (k <= 0) return;
    const b = K.bbox(pts), z = 1 + (o.soft ? 0.03 : 0.1) * (1 - wk.ease.cubicOut(k));
    ctx.save();
    ctx.globalAlpha = o.soft ? wk.ease.sineInOut(k) : Math.min(1, k * 2.5);
    ctx.translate(b.cx, b.cy); ctx.scale(z, z); ctx.translate(-b.cx, -b.cy);
    ctx.save(); trace(ctx, pts); ctx.fillStyle = P.white; ctx.fill(); ctx.clip(); draw(ctx, b); ctx.restore();
    trace(ctx, pts); ctx.strokeStyle = P.ink; ctx.lineWidth = o.line ?? 9 * o.u; ctx.lineJoin = 'miter'; ctx.stroke();
    ctx.restore();
  };

  /**
   * 网点：在 draw 给出的区域里铺 45° 网点。pitch 点距（像素），size 点的半径占点距的比例（0.15 浅、0.4 深）。
   */
  K.tone = function (ctx, draw, o) {
    const pitch = Math.max(4, Math.round(o.pitch)), r = pitch * (o.size ?? 0.28), color = o.color || P.ink;
    const tile = wk.c2d.cached(`comic-tone:${pitch}:${r.toFixed(2)}:${color}`, pitch * 2, pitch * 2, (g) => {
      g.fillStyle = color;
      for (const [x, y] of [[0.5, 0.5], [1.5, 1.5]]) { g.beginPath(); g.arc(x * pitch, y * pitch, r, 0, TAU); g.fill(); }
    });
    ctx.save(); ctx.fillStyle = ctx.createPattern(tile, 'repeat'); ctx.beginPath(); draw(ctx); ctx.fill(); ctx.restore();
  };

  /** 集中线：从外圈指向 (cx, cy) 的一圈尖楔，内圈半径 r0 附近参差不齐。pulse 让内端轻微伸缩。 */
  K.focus = function (ctx, cx, cy, r0, r1, n, seed, o = {}) {
    const r = wk.rng(seed);
    ctx.save(); ctx.fillStyle = o.color || P.ink; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = ((i + r.range(-0.35, 0.35)) / n) * TAU, w = r.range(0.004, 0.016), ri = r0 * (r.range(1, 1.5) + (o.pulse ?? 0) * r.range(-0.1, 0.1));
      ctx.moveTo(cx + Math.cos(a) * ri, cy + Math.sin(a) * ri);
      ctx.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
      ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
      ctx.closePath();
    }
    ctx.fill(); ctx.restore();
  };

  /** 速度线：铺满外接框 b 的一组平行线，angle 为方向，flow 让线沿方向流动。 */
  K.speed = function (ctx, b, o) {
    const r = wk.rng(o.seed ?? 1), a = o.angle ?? 0, dx = Math.cos(a), dy = Math.sin(a), L = Math.hypot(b.w, b.h);
    ctx.save(); ctx.strokeStyle = o.color || P.ink;
    for (let i = 0; i < (o.n ?? 40); i++) {
      const off = (r() - 0.5) * L, len = r.range(0.25, 0.9) * L, ph = (((r() + (o.flow ?? 0) * r.range(0.6, 1.4)) % 1) * 2 - 1) * L * 0.6;
      const px = b.cx - dy * off + dx * ph, py = b.cy + dx * off + dy * ph;
      ctx.lineWidth = r.range(1.5, 6) * o.u;
      ctx.beginPath(); ctx.moveTo(px - (dx * len) / 2, py - (dy * len) / 2); ctx.lineTo(px + (dx * len) / 2, py + (dy * len) / 2); ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * 气泡：kind 为 round（圆气泡，可带指向 tail 的尖角）、shout（爆炸形）、box（旁白框）。文字用 \n 换行。k 弹出。
   * @param {{x:number, y:number, size:number, kind?:string, tail?:number[], k?:number, seed?:number, u:number}} o
   */
  K.bubble = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, lines = String(text).split('\n'), e = Math.min(1, k * 2.5) * (1 + Math.sin(k * Math.PI) * 0.1), kind = o.kind || 'round';
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '700');
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)), pad = kind === 'box' ? 0.55 : 1.1;
    const rx = tw / 2 + o.size * pad, ry = (lines.length * o.size * 1.3) / 2 + o.size * (kind === 'box' ? 0.35 : 0.8);
    ctx.translate(o.x, o.y); ctx.scale(e, e);
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = 5 * u; ctx.lineJoin = 'miter'; ctx.miterLimit = 6;
    ctx.beginPath();
    if (kind === 'shout') { const n = 20, r = wk.rng(o.seed ?? 3); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, m = i % 2 ? 1 : r.range(1.3, 1.6); ctx.lineTo(Math.cos(a) * rx * m, Math.sin(a) * ry * m); } ctx.closePath(); }
    else if (kind === 'box') ctx.rect(-rx, -ry, rx * 2, ry * 2);
    else if (o.tail) { const tx = o.tail[0] - o.x, ty = o.tail[1] - o.y, a = Math.atan2(ty / ry, tx / rx), da = 0.2; ctx.ellipse(0, 0, rx, ry, 0, a + da, a - da + TAU); ctx.lineTo(tx, ty); ctx.closePath(); }
    else ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * o.size * 1.3 + o.size * 0.04));
    ctx.restore();
  };

  /** 拟声字：倾斜的特粗大字（黑字白边再套黑边），逐字变大，k 弹出。(x, y) 为第一个字的中心。 */
  K.sfx = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = Math.min(1, k * 3) * (1 + Math.sin(k * Math.PI) * 0.2);
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.12); ctx.transform(1, 0, -0.25, 1, 0, 0); ctx.scale(e, e);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    let x = 0;
    [...text].forEach((ch, i) => {
      const sz = o.size * (1 + 0.16 * i);
      ctx.font = wk.font('Noto Sans SC', Math.round(sz), '900');
      const w = ctx.measureText(ch).width, cx = x + (i ? w / 2 : 0), cy = -i * o.size * 0.1;
      ctx.strokeStyle = P.ink; ctx.lineWidth = sz * 0.2; ctx.strokeText(ch, cx, cy);
      ctx.strokeStyle = P.white; ctx.lineWidth = sz * 0.1; ctx.strokeText(ch, cx, cy);
      ctx.fillStyle = o.color || P.ink; ctx.fillText(ch, cx, cy);
      x = cx + w * 0.42;
    });
    ctx.restore();
  };

  /** 爆点：尖角星形（白底黑边），k 弹出。 */
  K.burst = function (ctx, x, y, r0, r1, n, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = Math.min(1, k * 3) * (1 + Math.sin(k * Math.PI) * 0.15), r = wk.rng(o.seed ?? 5);
    ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, rr = i % 2 ? r0 : r1 * r.range(0.8, 1.1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = o.fill || P.white; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = o.line ?? 4; ctx.lineJoin = 'miter'; ctx.stroke();
    ctx.restore();
  };

  /** 剪影小人的姿态（单位：身高；原点在两脚之间的地面，y 向上为负；面向右）。 */
  K.poses = {
    stand: { head: [0, -0.9], neck: [0, -0.8], hip: [0, -0.45], elbowL: [-0.1, -0.62], handL: [-0.12, -0.45], elbowR: [0.1, -0.62], handR: [0.12, -0.45], kneeL: [-0.05, -0.22], footL: [-0.07, 0], kneeR: [0.05, -0.22], footR: [0.07, 0] },
    dribble: { head: [0.09, -0.83], neck: [0.06, -0.74], hip: [-0.03, -0.43], elbowL: [-0.07, -0.6], handL: [-0.12, -0.5], elbowR: [0.17, -0.6], handR: [0.25, -0.5], kneeL: [-0.1, -0.24], footL: [-0.17, 0], kneeR: [0.09, -0.25], footR: [0.1, 0] },
    guard: { head: [0, -0.85], neck: [0, -0.76], hip: [0, -0.41], elbowL: [-0.17, -0.7], handL: [-0.27, -0.8], elbowR: [0.17, -0.7], handR: [0.27, -0.8], kneeL: [-0.11, -0.22], footL: [-0.17, 0], kneeR: [0.11, -0.22], footR: [0.17, 0] },
    shoot: { head: [0.02, -0.9], neck: [0, -0.8], hip: [-0.02, -0.45], elbowL: [0.04, -0.9], handL: [0.02, -1.05], elbowR: [0.11, -0.92], handR: [0.09, -1.09], kneeL: [-0.09, -0.26], footL: [-0.15, -0.07], kneeR: [0.04, -0.24], footR: [0.0, -0.02] },
    block: { head: [0, -0.9], neck: [0, -0.8], hip: [0.01, -0.45], elbowL: [-0.07, -0.92], handL: [-0.1, -1.08], elbowR: [0.03, -0.9], handR: [0.0, -1.04], kneeL: [-0.05, -0.23], footL: [-0.08, -0.03], kneeR: [0.07, -0.24], footR: [0.1, -0.04] },
  };

  /**
   * 剪影小人：按姿态画一个黑色剪影（粗线四肢、圆头）。flip 为 true 时面向左；outline 给剪影加一圈白边（压在速度线上时用）。
   * @returns {Record<string, number[]>} 各关节的画面坐标
   */
  K.figure = function (ctx, x, y, H, pose, o = {}) {
    const p = typeof pose === 'string' ? K.poses[pose] : pose, d = o.flip ? -1 : 1, J = {};
    for (const n of Object.keys(p)) J[n] = [x + p[n][0] * H * d, y + p[n][1] * H];
    const chain = (w, ...ns) => { ctx.lineWidth = w; ctx.beginPath(); ns.forEach((n, i) => (i ? ctx.lineTo(J[n][0], J[n][1]) : ctx.moveTo(J[n][0], J[n][1]))); ctx.stroke(); };
    const pass = (extra, color) => {
      ctx.strokeStyle = color; ctx.fillStyle = color;
      chain(0.075 * H + extra, 'hip', 'kneeL', 'footL'); chain(0.075 * H + extra, 'hip', 'kneeR', 'footR');
      chain(0.14 * H + extra, 'neck', 'hip');
      chain(0.06 * H + extra, 'neck', 'elbowL', 'handL'); chain(0.06 * H + extra, 'neck', 'elbowR', 'handR');
      ctx.beginPath(); ctx.arc(J.head[0], J.head[1], 0.07 * H + extra / 2, 0, TAU); ctx.fill();
    };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (o.outline) pass(o.outline * 2, P.white);
    pass(0, o.color || P.ink);
    ctx.restore();
    return J;
  };

  /** 球：白底黑边加两道弧线，rot 旋转。 */
  K.ball = function (ctx, x, y, r, rot, u) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 1.25, 0, r, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(r * 1.25, 0, r, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
    ctx.restore();
  };

  /**
   * 眼神特写：铺满外接框 b 的一双眼——锯齿刘海、压低的粗眉、带网点的虹膜、高光、汗滴。narrow 0..1 眯眼，look -1..1 视线。
   */
  K.eyes = function (ctx, b, o) {
    const u = o.u, cx = b.cx, cy = b.y + b.h * 0.6, narrow = o.narrow ?? 0, n = 9;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    K.tone(ctx, (c) => c.rect(b.x, b.y, b.w, b.h * 0.5), { pitch: 9 * u, size: 0.2 });
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(b.x + b.w + 30 * u, b.y - 30 * u); ctx.lineTo(b.x - 30 * u, b.y - 30 * u);
    for (let i = 0; i <= n; i++) { const x = b.x + (i / n) * b.w; ctx.lineTo(x - (b.w / n) * 0.5, b.y + b.h * (0.12 + 0.04 * ((i * 7) % 3))); ctx.lineTo(x, b.y + b.h * (0.3 + 0.07 * ((i * 5) % 3))); }
    ctx.closePath(); ctx.fill();
    for (const sx of [-1, 1]) {
      const ex = cx + sx * b.w * 0.23, ew = b.w * 0.16, eh = b.h * 0.19 * (1 - 0.45 * narrow);
      const inner = [ex - sx * ew, cy + eh * 0.3], top = [ex - sx * ew * 0.15, cy - eh], outer = [ex + sx * ew, cy - eh * 0.5], bottom = [ex + sx * ew * 0.35, cy + eh * 0.75];
      ctx.save();
      ctx.beginPath(); ctx.moveTo(inner[0], inner[1]); ctx.quadraticCurveTo(top[0] - sx * ew * 0.4, top[1], top[0], top[1]); ctx.quadraticCurveTo(outer[0] - sx * ew * 0.3, top[1], outer[0], outer[1]); ctx.quadraticCurveTo(outer[0], bottom[1], bottom[0], bottom[1]); ctx.quadraticCurveTo(inner[0] + sx * ew * 0.4, bottom[1], inner[0], inner[1]); ctx.closePath();
      ctx.fillStyle = P.white; ctx.fill(); ctx.clip();
      const ix = ex + (o.look ?? 0) * ew * 0.25, iy = cy - eh * 0.1, ir = b.h * 0.19;
      ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill();
      K.tone(ctx, (c) => c.arc(ix, iy, ir, 0, TAU), { pitch: 6 * u, size: 0.36 });
      ctx.strokeStyle = P.ink; ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(ix, iy, ir * 0.48, 0, TAU); ctx.fill();
      ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(ix - ir * 0.38, iy - ir * 0.4, ir * 0.26, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ix + ir * 0.42, iy + ir * 0.4, ir * 0.11, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 12 * u; ctx.beginPath(); ctx.moveTo(inner[0], inner[1]); ctx.quadraticCurveTo(top[0] - sx * ew * 0.4, top[1], top[0], top[1]); ctx.quadraticCurveTo(outer[0] - sx * ew * 0.3, top[1], outer[0], outer[1]); ctx.stroke();
      ctx.lineWidth = 3.5 * u; ctx.beginPath(); ctx.moveTo(outer[0], outer[1]); ctx.quadraticCurveTo(outer[0], bottom[1], bottom[0], bottom[1]); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(ex - sx * ew * 1.05, cy - eh * 1.25 - b.h * 0.02); ctx.lineTo(ex + sx * ew * 1.1, cy - eh * 1.5 - b.h * 0.13); ctx.lineTo(ex + sx * ew * 1.1, cy - eh * 1.5 - b.h * 0.1); ctx.lineTo(ex - sx * ew * 0.95, cy - eh * 1.25 + b.h * 0.05); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3 * u; for (let i = 0; i < 3; i++) { const hx = ex + sx * ew * (0.5 + i * 0.22), hy = cy + eh * 1.25; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 14 * u, hy + 26 * u); ctx.stroke(); }
    }
    const dy = (o.drop ?? 0) * b.h * 0.12, sxp = b.x + b.w * 0.93, syp = b.y + b.h * 0.56 + dy, sr = 13 * u;
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.moveTo(sxp, syp - sr * 2.4); ctx.quadraticCurveTo(sxp + sr * 1.3, syp, sxp, syp + sr); ctx.quadraticCurveTo(sxp - sr * 1.3, syp, sxp, syp - sr * 2.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
})();
