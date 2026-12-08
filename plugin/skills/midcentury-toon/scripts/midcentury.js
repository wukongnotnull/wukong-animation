/* 50 年代扁平卡通 · 风格积木 —— 挂在 wk.midcentury 下。依赖 wk.c2d（canvas2d）、wk.post（film-post）。
 * 上世纪中叶「现代主义」扁平动画：极度几何化的造型（三角身子、细线腿、方块头、点眼睛），
 * 色块故意偏离线稿（填色整体错开一点），有限的复古色板；背景是平面化的室内：斜窗框、回旋镖桌、星芒、几笔植物；
 * 线条带干刷颗粒、整幅有纸纹。有限动画：身体不动、只换嘴和手，姿势之间直接跳变（hold / key）。
 * 规则：render 是 t 的纯函数；随机只用 wk.rng / wk.noise；长度都已乘 s.u（积木里按传入的 u 或 S 换算）。
 */
(function () {
  'use strict';
  const C = wk.c2d, TAU = Math.PI * 2;
  const M = (wk.midcentury = {});

  /** 色板（STYLE.md「2. 色彩」） */
  M.palette = { paper: '#EFE4CC', mustard: '#D9A332', teal: '#3D8A84', tomato: '#D6532E', gray: '#B5A893', ink: '#1E1B18', skin: '#F2D6B3', coffee: '#4B2F20', crema: '#A06C42', pale: '#CFE0D3' };
  const P = M.palette;

  // ───────────────────────── 时间：有限动画 ─────────────────────────

  /** 一拍几：把时间量化到每秒 fps 张（12 ≈ 一拍二半，10 = 30fps 下一拍三）。 */
  M.hold = (t, fps = 10) => Math.floor(t * fps + 1e-6) / fps;
  /** 关键姿势直接跳变：keys = [[t0, v0], [t1, v1] …]，返回最后一个 t ≤ 当前时间的值（不插值）。 */
  M.key = function (t, keys) {
    let v = keys[0][1];
    for (const [k, val] of keys) if (t >= k) v = val;
    return v;
  };

  // ───────────────────────── 笔触与色块 ─────────────────────────

  /** 干刷线条纹理（缓存）：墨色里有横向的飞白缝。 */
  function dryPattern(ctx, color) {
    const img = C.cached(`mc-dry:${color}`, 192, 192, (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      const r = wk.rng(31);
      for (let i = 0; i < 260; i++) { g.globalAlpha = r.range(0.15, 0.7); g.fillRect(r() * w, r() * h, r.range(4, 26), r.range(0.6, 1.8)); }
    });
    return ctx.createPattern(img, 'repeat');
  }
  /** 填色刷痕纹理（缓存）：浅色横向刷痕，叠在大色块上。 */
  function brushPattern(ctx) {
    const img = C.cached('mc-brush', 256, 256, (g, w, h) => {
      const r = wk.rng(32);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,248,230,${r.range(0.05, 0.16).toFixed(3)})`; g.fillRect(r() * w - 40, r() * h, r.range(40, 160), r.range(1, 4)); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,25,10,${r.range(0.03, 0.08).toFixed(3)})`; g.fillRect(r() * w - 30, r() * h, r.range(20, 90), r.range(1, 2.5)); }
    });
    return ctx.createPattern(img, 'repeat');
  }

  /** 全片统一的套色错位量（色块相对线稿的偏移）。 */
  M.offset = (u) => [7 * u, -5 * u];

  /**
   * 色块 + 线稿：填色整体错开 off（不跟线稿对齐），线稿是带飞白的干刷线；多边形的线在拐角处略微出头。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]|Path2D} shape 多边形点或路径
   * @param {{fill?:string, line?:string|false, lw?:number, u:number, off?:number[], brush?:boolean, closed?:boolean, over?:number}} o
   */
  M.block = function (ctx, shape, o) {
    const u = o.u, off = o.off || M.offset(u), poly = Array.isArray(shape);
    const path = poly ? new Path2D() : shape;
    if (poly) { shape.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]))); if (o.closed !== false) path.closePath(); }
    if (o.fill) {
      ctx.save(); ctx.translate(off[0], off[1]);
      ctx.fillStyle = o.fill; ctx.fill(path);
      if (o.brush) { ctx.fillStyle = brushPattern(ctx); ctx.fill(path); }
      ctx.restore();
    }
    if (o.line === false) return;
    ctx.save();
    ctx.strokeStyle = dryPattern(ctx, o.line || P.ink); ctx.lineWidth = o.lw ?? 4 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (poly && (o.over ?? 1) > 0) {
      const ov = (o.over ?? 1) * 5 * u, n = shape.length, segs = o.closed === false ? n - 1 : n;
      for (let i = 0; i < segs; i++) {
        const a = shape[i], b = shape[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = ((b[0] - a[0]) / L) * ov, dy = ((b[1] - a[1]) / L) * ov;
        ctx.beginPath(); ctx.moveTo(a[0] - dx, a[1] - dy); ctx.lineTo(b[0] + dx, b[1] + dy); ctx.stroke();
      }
    } else ctx.stroke(path);
    ctx.restore();
  };

  /** 干刷线：一条折线或曲线（pts 用二次曲线平滑）。 */
  M.line = function (ctx, pts, o) {
    ctx.save();
    ctx.strokeStyle = dryPattern(ctx, o.color || P.ink); ctx.lineWidth = o.lw ?? 4 * o.u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (o.smooth && pts.length > 2) { for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); }
    else for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  };

  /** 圆 / 椭圆路径。 */
  const oval = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
  M.oval = oval;

  /** 星芒点（原子时代的四角星 / 多角星）：spikes 个尖，长短相间。 */
  M.star = function (ctx, x, y, r, o) {
    const n = o.spikes ?? 4, rot = o.rot ?? 0, inner = o.inner ?? 0.28, pts = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU - Math.PI / 2, rr = i % 2 ? r * inner : r * (o.alt && (i / 2) % 2 ? 0.6 : 1); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    M.block(ctx, pts, { fill: o.fill ?? P.mustard, u: o.u, lw: o.lw ?? 3 * o.u, line: o.lw === 0 ? false : undefined, over: 0, off: o.off });
  };

  /** 原子星：一圈细辐条，末端是小圆点（墙上的钟与装饰）。 */
  M.atom = function (ctx, x, y, r, o) {
    const n = o.spokes ?? 12, u = o.u;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (o.rot ?? 0), rr = r * (i % 2 ? 0.72 : 1);
      M.line(ctx, [[x + Math.cos(a) * r * 0.32, y + Math.sin(a) * r * 0.32], [x + Math.cos(a) * rr, y + Math.sin(a) * rr]], { u, lw: 3 * u });
      M.block(ctx, oval(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 6 * u), { fill: i % 2 ? P.tomato : P.mustard, u, lw: 2.5 * u });
    }
  };

  // ───────────────────────── 场景 ─────────────────────────

  /**
   * 厨房（平面化室内）：纸色墙、倾斜的大色块、斜窗框（窗外几笔云与太阳）、墙上的原子钟、搁板与几何罐子、
   * 吊灯、回旋镖形台面与细腿、几笔植物、地面菱格。返回台面高度与关键位置。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number, H:number, u:number, t:number}} o t 用于钟的秒针（逐秒跳）
   */
  M.kitchen = function (ctx, o) {
    const W = o.W, H = o.H, u = o.u, off = M.offset(u);
    ctx.fillStyle = P.paper; ctx.fillRect(-W, -H, 3 * W, 3 * H);
    // 倾斜色块
    M.block(ctx, [[0.07 * W, 0.12 * H], [0.43 * W, 0.08 * H], [0.45 * W, 0.7 * H], [0.09 * W, 0.74 * H]], { fill: P.mustard, line: false, u, brush: true });
    M.block(ctx, [[0.78 * W, 0.0], [1.02 * W, 0.0], [1.02 * W, 0.58 * H], [0.84 * W, 0.62 * H]], { fill: P.gray, line: false, u, brush: true });
    // 地面
    M.block(ctx, [[-0.02 * W, 0.83 * H], [1.02 * W, 0.81 * H], [1.02 * W, 1.02 * H], [-0.02 * W, 1.02 * H]], { fill: P.gray, u, brush: true, lw: 4 * u });
    for (let i = -2; i < 14; i++) { const x = i * 0.09 * W; M.line(ctx, [[x, 1.02 * H], [x + 0.12 * W, 0.82 * H]], { u, lw: 2 * u, color: '#8E8270' }); }
    // 斜窗框（平行四边形）
    const wx = 0.55 * W, wy = 0.1 * H, ww = 0.2 * W, wh = 0.34 * H, sk = 0.04 * W;
    M.block(ctx, [[wx + sk, wy], [wx + ww + sk, wy], [wx + ww, wy + wh], [wx, wy + wh]], { fill: P.pale, u, lw: 6 * u, brush: true });
    M.line(ctx, [[wx + sk * 0.5 + ww / 2, wy], [wx + ww / 2, wy + wh]], { u, lw: 4 * u });
    M.line(ctx, [[wx + sk * 0.55, wy + wh * 0.45], [wx + ww + sk * 0.55, wy + wh * 0.45]], { u, lw: 4 * u });
    M.block(ctx, oval(wx + ww * 0.78, wy + wh * 0.25, 0.028 * W), { fill: P.tomato, u, lw: 3 * u });
    M.line(ctx, [[wx + ww * 0.15, wy + wh * 0.7], [wx + ww * 0.3, wy + wh * 0.62], [wx + ww * 0.42, wy + wh * 0.68]], { u, lw: 3 * u, smooth: true });
    M.line(ctx, [[wx + ww * 0.58, wy + wh * 0.82], [wx + ww * 0.7, wy + wh * 0.76], [wx + ww * 0.82, wy + wh * 0.8]], { u, lw: 3 * u, smooth: true });
    // 窗台上的小盆栽：几笔
    M.block(ctx, [[wx + 0.02 * W, wy + wh], [wx + 0.05 * W, wy + wh], [wx + 0.045 * W, wy + wh + 0.05 * H], [wx + 0.025 * W, wy + wh + 0.05 * H]], { fill: P.tomato, u, lw: 3 * u });
    // 原子钟：秒针逐秒跳
    const cx = 0.47 * W, cy = 0.2 * H;
    M.atom(ctx, cx, cy, 0.06 * W, { u, spokes: 12 });
    M.block(ctx, oval(cx, cy, 0.022 * W), { fill: P.paper, u, lw: 3.5 * u });
    const sec = Math.floor(o.t + 1e-6), am = -Math.PI / 2 + (sec / 60) * TAU + 0.6, ah = -Math.PI / 2 + 1.9;
    M.line(ctx, [[cx, cy], [cx + Math.cos(ah) * 0.012 * W, cy + Math.sin(ah) * 0.012 * W]], { u, lw: 4 * u });
    M.line(ctx, [[cx, cy], [cx + Math.cos(am) * 0.019 * W, cy + Math.sin(am) * 0.019 * W]], { u, lw: 2.5 * u, color: P.tomato });
    // 搁板与几何罐子
    const sy = 0.36 * H;
    M.line(ctx, [[0.13 * W, sy], [0.33 * W, sy]], { u, lw: 5 * u });
    M.line(ctx, [[0.15 * W, sy], [0.17 * W, sy + 0.04 * H]], { u, lw: 3 * u }); M.line(ctx, [[0.31 * W, sy], [0.29 * W, sy + 0.04 * H]], { u, lw: 3 * u });
    M.block(ctx, [[0.15 * W, sy], [0.15 * W, sy - 0.1 * H], [0.19 * W, sy - 0.1 * H], [0.19 * W, sy]], { fill: P.teal, u });
    M.block(ctx, [[0.21 * W, sy], [0.235 * W, sy - 0.13 * H], [0.26 * W, sy]], { fill: P.tomato, u });
    M.block(ctx, oval(0.295 * W, sy - 0.04 * H, 0.02 * W, 0.04 * H), { fill: P.paper, u });
    M.star(ctx, 0.235 * W, sy - 0.16 * H, 12 * u, { u, fill: P.ink, lw: 0, off: [0, 0] });
    // 吊灯：锥形灯罩
    const lx = 0.64 * W;
    M.line(ctx, [[lx, -0.02 * H], [lx, 0.06 * H]], { u, lw: 3 * u });
    M.block(ctx, [[lx - 0.04 * W, 0.12 * H], [lx - 0.01 * W, 0.06 * H], [lx + 0.01 * W, 0.06 * H], [lx + 0.04 * W, 0.12 * H]], { fill: P.tomato, u });
    // 墙上的星芒点
    [[0.38 * W, 0.46 * H, 14], [0.5 * W, 0.4 * H, 10], [0.92 * W, 0.12 * H, 13], [0.1 * W, 0.06 * H, 11], [0.82 * W, 0.7 * H, 9]].forEach(([x, y, r], i) => M.star(ctx, x, y, r * u, { u, fill: i % 2 ? P.ink : P.mustard, lw: 2 * u, off: i % 2 ? [0, 0] : off }));
    // 回旋镖台面与细腿
    const ty = 0.6 * H;
    const top = new Path2D();
    top.moveTo(0.5 * W, ty + 0.02 * H); top.quadraticCurveTo(0.56 * W, ty - 0.035 * H, 0.72 * W, ty - 0.01 * H); top.quadraticCurveTo(0.86 * W, ty - 0.04 * H, 0.97 * W, ty - 0.005 * H);
    top.lineTo(0.96 * W, ty + 0.03 * H); top.quadraticCurveTo(0.85 * W, ty + 0.01 * H, 0.73 * W, ty + 0.04 * H); top.quadraticCurveTo(0.6 * W, ty + 0.01 * H, 0.51 * W, ty + 0.05 * H); top.closePath();
    for (const [x0, x1] of [[0.55, 0.52], [0.7, 0.72], [0.9, 0.94]]) {
      M.line(ctx, [[x0 * W, ty + 0.03 * H], [x1 * W, 0.85 * H]], { u, lw: 5 * u });
      M.block(ctx, oval(x1 * W, 0.85 * H, 7 * u), { fill: P.ink, u, lw: 2 * u, off: [0, 0] });
    }
    M.block(ctx, top, { fill: P.tomato, u, lw: 5 * u, brush: true });
    // 植物：几笔叶子、梯形花盆、细腿花架
    const px = 0.08 * W, py = 0.83 * H;
    M.line(ctx, [[px - 0.02 * W, py], [px - 0.01 * W, py - 0.1 * H]], { u, lw: 3 * u }); M.line(ctx, [[px + 0.02 * W, py], [px + 0.01 * W, py - 0.1 * H]], { u, lw: 3 * u });
    M.block(ctx, [[px - 0.035 * W, py - 0.18 * H], [px + 0.035 * W, py - 0.18 * H], [px + 0.025 * W, py - 0.1 * H], [px - 0.025 * W, py - 0.1 * H]], { fill: P.teal, u });
    [[-0.5, 0.2], [-0.2, 0.26], [0.15, 0.24], [0.45, 0.19], [0.75, 0.13]].forEach(([a, L]) => {
      const bx = px, by = py - 0.18 * H, ex = bx + Math.sin(a) * L * H, ey = by - Math.cos(a) * L * H;
      M.line(ctx, [[bx, by], [(bx + ex) / 2 - 0.01 * W * Math.sign(a || 1), (by + ey) / 2], [ex, ey]], { u, lw: 3 * u, smooth: true });
      M.block(ctx, oval(ex, ey, 0.012 * W, 0.03 * H, a), { fill: P.teal, u, lw: 2.5 * u });
    });
    return { counter: ty, floor: 0.83 * H };
  };

  /** 放射星芒背景：交替的芥末黄与纸色楔形，裁在一个圆里；rot 由镜头按一拍三给出。 */
  M.radiant = function (ctx, x, y, r, o) {
    const n = o.rays ?? 16, rot = o.rot ?? 0, u = o.u;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    ctx.fillStyle = o.base || P.paper; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.fillStyle = o.color || P.mustard;
    for (let i = 0; i < n; i++) { const a0 = rot + (i / n) * TAU, a1 = a0 + (0.5 / n) * TAU; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a0, a1); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = brushPattern(ctx); ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
    ctx.save(); ctx.strokeStyle = dryPattern(ctx, P.ink); ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.restore();
  };

  // ───────────────────────── 角色与道具 ─────────────────────────

  /** 手的位置（相对两脚中点，单位身高；x 向右、y 向上为负）：[肘, 手]。near 是近侧（右手），far 是远侧。 */
  M.poses = {
    idle: { near: [[0.17, -0.6], [0.15, -0.47]], far: [[-0.17, -0.6], [-0.15, -0.47]] },
    yawn: { near: [[0.23, -0.95], [0.11, -1.13]], far: [[-0.21, -0.95], [-0.1, -1.13]] },
    reach: { near: [[0.3, -0.72], [0.45, -0.77]], far: [[-0.17, -0.6], [-0.15, -0.47]] },
    press: { near: [[0.32, -0.7], [0.5, -0.7]], far: [[-0.17, -0.6], [-0.15, -0.47]] },
    startle: { near: [[0.26, -0.74], [0.3, -0.96]], far: [[-0.25, -0.74], [-0.28, -0.96]] },
    wait: { near: [[0.16, -0.6], [-0.05, -0.63]], far: [[-0.16, -0.6], [0.06, -0.65]] },
    hold: { near: [[0.2, -0.56], [0.22, -0.7]], far: [[-0.06, -0.55], [0.14, -0.62]] },
    sip: { near: [[0.25, -0.68], [0.17, -0.87]], far: [[-0.06, -0.55], [0.12, -0.64]] },
  };

  /**
   * 方块头先生：三角身子（宽肩窄腰）、细线腿与尖头鞋、方块头（平头发、长三角鼻、点眼）、细线手臂与连指手。
   * 只有嘴、眼、手换样子；身子不动。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, ground:number, S:number, pose?:string, mouth?:'flat'|'o'|'yawn'|'smile'|'talk', eyes?:'dot'|'wide'|'shut'|'sleepy', tilt?:number, cup?:number, u:number}} o cup 有值时手里端杯（值为咖啡液面 0..1）
   */
  M.man = function (ctx, o) {
    const S = o.S, u = o.u, X = (v) => o.x + v * S, Yy = (v) => o.ground + v * S, ps = M.poses[o.pose || 'idle'];
    const lw = 0.008 * S;
    // 腿与鞋
    for (const [hx, fx] of [[-0.03, -0.06], [0.03, 0.05]]) {
      M.line(ctx, [[X(hx), Yy(-0.42)], [X(fx), Yy(-0.015)]], { u, lw });
      M.block(ctx, [[X(fx - 0.02), Yy(0)], [X(fx - 0.015), Yy(-0.03)], [X(fx + 0.09), Yy(0)]], { fill: P.ink, u, lw: lw * 0.6, over: 0, off: [0, 0] });
    }
    // 远侧手臂
    const arm = (a, front) => {
      const sh = [X(front ? 0.12 : -0.12), Yy(-0.76)], e = [X(a[0][0]), Yy(a[0][1])], h = [X(a[1][0]), Yy(a[1][1])];
      M.line(ctx, [sh, e, h], { u, lw });
      const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
      M.block(ctx, oval(h[0], h[1], 0.03 * S, 0.022 * S, ang), { fill: P.skin, u, lw: lw * 0.8 });
      if (o.pose === 'reach' || o.pose === 'press') { if (front) M.line(ctx, [[h[0], h[1]], [h[0] + Math.cos(ang) * 0.05 * S, h[1] + Math.sin(ang) * 0.05 * S]], { u, lw: lw * 0.9 }); }
      M.line(ctx, [[h[0] - 0.01 * S, h[1] - 0.012 * S], [h[0] + 0.012 * S, h[1] - 0.03 * S]], { u, lw: lw * 0.7 });
    };
    arm(ps.far, false);
    // 身子：倒三角（宽肩窄腰）+ 领口 + 领带 + 腰
    M.block(ctx, [[X(-0.05), Yy(-0.4)], [X(0.05), Yy(-0.4)], [X(0.055), Yy(-0.44)], [X(-0.055), Yy(-0.44)]], { fill: P.ink, u, lw: lw * 0.7, off: [0, 0] });
    M.block(ctx, [[X(-0.17), Yy(-0.79)], [X(0.15), Yy(-0.79)], [X(0.05), Yy(-0.43)], [X(-0.06), Yy(-0.43)]], { fill: P.teal, u, lw, brush: true });
    M.block(ctx, [[X(-0.04), Yy(-0.79)], [X(0.04), Yy(-0.79)], [X(0.0), Yy(-0.71)]], { fill: P.paper, u, lw: lw * 0.7, over: 0.6 });
    M.block(ctx, [[X(-0.012), Yy(-0.74)], [X(0.012), Yy(-0.74)], [X(0.006), Yy(-0.56)], [X(0), Yy(-0.54)], [X(-0.006), Yy(-0.56)]], { fill: P.tomato, u, lw: lw * 0.6, over: 0 });
    M.line(ctx, [[X(-0.11), Yy(-0.6)], [X(-0.06), Yy(-0.6)]], { u, lw: lw * 0.7 });
    // 头：方块（可略歪）
    ctx.save();
    ctx.translate(X(0.0), Yy(-0.9)); ctx.rotate(o.tilt ?? -0.04);
    const h = 0.2 * S;
    M.line(ctx, [[0, 0.1 * S], [0, 0.11 * S + 0.01 * S]], { u, lw });
    M.block(ctx, [[-h / 2, -h / 2], [h / 2, -h / 2], [h / 2, h / 2], [-h / 2, h / 2]], { fill: P.skin, u, lw });
    // 耳
    M.block(ctx, oval(-h * 0.42, 0.01 * S, 0.02 * S, 0.028 * S), { fill: P.skin, u, lw: lw * 0.7 });
    // 平头发：顶上一块，前沿锯齿
    M.block(ctx, [[-h * 0.56, -h * 0.5], [h * 0.52, -h * 0.5], [h * 0.52, -h * 0.4], [h * 0.36, -h * 0.3], [h * 0.26, -h * 0.4], [h * 0.12, -h * 0.3], [0, -h * 0.4], [-h * 0.3, -h * 0.4], [-h * 0.3, -h * 0.05], [-h * 0.56, -h * 0.05]], { fill: P.ink, u, lw: lw * 0.6, off: [0, 0], over: 0 });
    // 鼻：长三角伸出脸外
    M.block(ctx, [[h * 0.3, -h * 0.12], [h * 0.82, h * 0.12], [h * 0.32, h * 0.16]], { fill: P.tomato, u, lw: lw * 0.8 });
    // 眼
    const ey = -h * 0.12, ex = [h * 0.04, h * 0.24], eye = o.eyes || 'dot';
    for (const x of ex) {
      if (eye === 'shut') M.line(ctx, [[x - 0.018 * S, ey], [x, ey + 0.012 * S], [x + 0.018 * S, ey]], { u, lw: lw * 0.8, smooth: true });
      else if (eye === 'sleepy') M.line(ctx, [[x - 0.016 * S, ey + 0.004 * S], [x + 0.016 * S, ey + 0.004 * S]], { u, lw: lw * 0.9 });
      else { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(x, ey, (eye === 'wide' ? 0.016 : 0.009) * S, 0, TAU); ctx.fill(); if (eye === 'wide') M.block(ctx, oval(x, ey, 0.03 * S), { u, lw: lw * 0.6 }); }
    }
    M.line(ctx, [[ex[0] - 0.02 * S, ey - (eye === 'wide' ? 0.06 : 0.035) * S], [ex[1] + 0.02 * S, ey - (eye === 'wide' ? 0.06 : 0.04) * S]], { u, lw: lw * 0.7 });
    // 嘴
    const my = h * 0.3, mx = h * 0.18, m = o.mouth || 'flat';
    if (m === 'o' || m === 'yawn') { M.block(ctx, oval(mx, my, (m === 'yawn' ? 0.035 : 0.016) * S, (m === 'yawn' ? 0.045 : 0.02) * S), { fill: P.ink, u, lw: lw * 0.6, off: [0, 0] }); if (m === 'yawn') M.block(ctx, oval(mx, my + 0.02 * S, 0.02 * S, 0.012 * S), { fill: P.tomato, u, line: false, off: [0, 0] }); }
    else if (m === 'smile') M.line(ctx, [[mx - 0.04 * S, my - 0.01 * S], [mx, my + 0.02 * S], [mx + 0.04 * S, my - 0.012 * S]], { u, lw: lw * 0.8, smooth: true });
    else if (m === 'talk') M.block(ctx, [[mx - 0.03 * S, my - 0.005 * S], [mx + 0.03 * S, my - 0.005 * S], [mx, my + 0.025 * S]], { fill: P.ink, u, lw: lw * 0.6, off: [0, 0], over: 0 });
    else M.line(ctx, [[mx - 0.025 * S, my], [mx + 0.025 * S, my]], { u, lw: lw * 0.8 });
    ctx.restore();
    // 近侧手臂（在身子前）与杯子
    if (o.cup != null) { const hd = ps.near[1]; M.cup(ctx, { x: X(hd[0]) + 0.035 * S, y: Yy(hd[1]) + 0.03 * S, S: 0.11 * S, level: o.cup, u, saucer: o.pose === 'hold' }); }
    arm(ps.near, true);
  };

  /** 咖啡杯：几何的直筒杯与把手、芥末黄杯身、可选的碟子；level 0..1 液面。(x, y) 是杯底中心。 */
  M.cup = function (ctx, o) {
    // o.steam 0..1 杯口冒热气（一拍三换形），o.t 全片时间
    const S = o.S, u = o.u, lw = Math.max(2 * u, 0.045 * S);
    if (o.saucer) M.block(ctx, [[o.x - 0.75 * S, o.y], [o.x + 0.75 * S, o.y], [o.x + 0.55 * S, o.y + 0.12 * S], [o.x - 0.55 * S, o.y + 0.12 * S]], { fill: P.teal, u, lw });
    M.block(ctx, oval(o.x + 0.48 * S, o.y - 0.5 * S, 0.22 * S, 0.24 * S), { line: P.ink, u, lw });
    M.block(ctx, [[o.x - 0.45 * S, o.y - 0.9 * S], [o.x + 0.45 * S, o.y - 0.9 * S], [o.x + 0.38 * S, o.y], [o.x - 0.38 * S, o.y]], { fill: P.mustard, u, lw, brush: true });
    const lv = wk.clamp(o.level ?? 0);
    if (lv > 0.02) M.block(ctx, [[o.x - 0.4 * S, o.y - 0.85 * S], [o.x + 0.4 * S, o.y - 0.85 * S], [o.x + 0.36 * S, o.y - 0.78 * S], [o.x - 0.36 * S, o.y - 0.78 * S]], { fill: P.coffee, u, line: false, off: [0, 0] });
    M.line(ctx, [[o.x - 0.3 * S, o.y - 0.45 * S], [o.x + 0.3 * S, o.y - 0.45 * S]], { u, lw: lw * 0.7, color: P.tomato });
    if ((o.steam ?? 0) > 0) {
      const k = Math.floor((o.t ?? 0) * 10) % 3;
      for (let i = 0; i < 2; i++) {
        const x0 = o.x + (i ? 0.18 : -0.18) * S, w = (((i + k) % 3) - 1) * 0.08 * S;
        M.line(ctx, [[x0, o.y - 1.0 * S], [x0 + 0.12 * S + w, o.y - 1.25 * S], [x0 - 0.1 * S - w, o.y - 1.5 * S], [x0 + 0.06 * S, o.y - 1.75 * S * Math.min(1, o.steam)]], { u, lw: lw * 0.7, smooth: true });
      }
    }
  };

  /**
   * 咖啡机：梯形机身（暖灰、芥末黄腰带）、青绿圆顶与红顶钮、圆表盘、红按钮、出水嘴、滴盘、小圆脚；
   * shake 抖动（镜头按一拍二给出）、pressed 按下、steam 冒汽（0..1，一拍三换形）。
   * @returns {{button:number[], spout:number[], tray:number[]}} 关键点画面坐标
   */
  M.machine = function (ctx, o) {
    const S = o.S, u = o.u, lw = 0.012 * S, sh = o.shake ?? 0;
    const r = wk.rng(Math.floor((o.t ?? 0) * 15) + 3), jx = sh ? r.range(-1, 1) * sh * 0.012 * S : 0, jy = sh ? r.range(-1, 1) * sh * 0.008 * S : 0, jr = sh ? r.range(-1, 1) * sh * 0.02 : 0;
    const x = o.x, y = o.y;
    ctx.save(); ctx.translate(x + jx, y + jy); ctx.rotate(jr);
    const L = (v) => v * S;
    for (const fx of [-0.3, 0.3]) M.block(ctx, oval(L(fx), -L(0.02), L(0.035)), { fill: P.ink, u, lw: lw * 0.6, off: [0, 0] });
    M.block(ctx, [[-L(0.38), -L(0.04)], [L(0.38), -L(0.04)], [L(0.28), -L(0.72)], [-L(0.28), -L(0.72)]], { fill: P.gray, u, lw, brush: true });
    M.block(ctx, [[-L(0.315), -L(0.5)], [L(0.315), -L(0.5)], [L(0.305), -L(0.56)], [-L(0.305), -L(0.56)]], { fill: P.mustard, u, lw: lw * 0.7 });
    const dome = new Path2D(); dome.moveTo(-L(0.3), -L(0.72)); dome.quadraticCurveTo(-L(0.3), -L(0.98), 0, -L(0.98)); dome.quadraticCurveTo(L(0.3), -L(0.98), L(0.3), -L(0.72)); dome.closePath();
    M.block(ctx, dome, { fill: P.teal, u, lw, brush: true });
    M.block(ctx, oval(0, -L(1.01), L(0.04)), { fill: P.tomato, u, lw: lw * 0.7 });
    // 出水凹槽（黑）、出水嘴、滴盘
    const al = new Path2D(); al.moveTo(-L(0.12), -L(0.05)); al.lineTo(-L(0.12), -L(0.36)); al.quadraticCurveTo(-L(0.12), -L(0.44), L(0.06), -L(0.44)); al.quadraticCurveTo(L(0.24), -L(0.44), L(0.24), -L(0.36)); al.lineTo(L(0.24), -L(0.05)); al.closePath();
    M.block(ctx, al, { fill: P.ink, u, lw: lw * 0.7, off: [0, 0] });
    M.block(ctx, [[L(0.0), -L(0.44)], [L(0.12), -L(0.44)], [L(0.1), -L(0.415)], [L(0.075), -L(0.415)], [L(0.075), -L(0.39)], [L(0.045), -L(0.39)], [L(0.045), -L(0.415)], [L(0.02), -L(0.415)]], { fill: P.gray, u, lw: lw * 0.5, over: 0, off: [0, 0] });
    M.block(ctx, [[-L(0.11), -L(0.05)], [L(0.23), -L(0.05)], [L(0.22), -L(0.085)], [-L(0.1), -L(0.085)]], { fill: P.gray, u, lw: lw * 0.5, off: [0, 0] });
    // 表盘
    const gx = L(0.15), gy = -L(0.64), gr = L(0.065);
    M.block(ctx, oval(gx, gy, gr), { fill: P.paper, u, lw: lw * 0.8 });
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.8 + i * 0.233); M.line(ctx, [[gx + Math.cos(a) * gr * 0.7, gy + Math.sin(a) * gr * 0.7], [gx + Math.cos(a) * gr * 0.9, gy + Math.sin(a) * gr * 0.9]], { u, lw: lw * 0.4 }); }
    const na = Math.PI * (0.9 + 1.2 * wk.clamp(o.gauge ?? 0.1));
    M.line(ctx, [[gx, gy], [gx + Math.cos(na) * gr * 0.8, gy + Math.sin(na) * gr * 0.8]], { u, lw: lw * 0.55, color: P.tomato });
    // 按钮
    const pr = o.pressed ? 0.8 : 1;
    M.block(ctx, [[-L(0.25), -L(0.52)], [-L(0.18), -L(0.52)], [-L(0.18), -L(0.68)], [-L(0.25), -L(0.68)]], { fill: P.ink, u, lw: lw * 0.6, off: [0, 0] });
    M.block(ctx, oval(-L(0.215) - (o.pressed ? 0 : L(0.02)), -L(0.6), L(0.04) * pr, L(0.055) * pr), { fill: P.tomato, u, lw: lw * 0.8 });
    // 蒸汽：一拍三换形的三团圆
    const st = wk.clamp(o.steam ?? 0);
    if (st > 0) {
      const k = Math.floor((o.t ?? 0) * 10) % 3;
      [[0.12, -1.1, 0.06], [0.2, -1.22, 0.075], [0.1, -1.34, 0.05]].forEach(([px, py, pr2], i) => {
        if (i > st * 3) return;
        const w = ((i + k) % 3) * 0.015;
        M.block(ctx, oval(L(px + w), L(py - w), L(pr2 + w * 0.5)), { fill: P.paper, u, lw: lw * 0.6 });
      });
    }
    ctx.restore();
    return { button: [x - L(0.235), y - L(0.6)], spout: [x + L(0.06), y - L(0.39)], tray: [x + L(0.06), y - L(0.085)] };
  };

  /** 滴落的咖啡：从出水嘴到杯口，每拍二换一个位置（不平滑）。k 0..1 滴的时段内。 */
  M.drips = function (ctx, o) {
    if ((o.k ?? 0) <= 0 || o.k >= 1) return;
    const t = M.hold(o.t, 15), len = o.to - o.from[1], u = o.u;
    for (let i = 0; i < 3; i++) {
      const q = ((t * 1.6 + i / 3) % 1), y = o.from[1] + q * q * len, r = o.r;
      const p = new Path2D(); p.moveTo(o.from[0], y - r * 2.2); p.quadraticCurveTo(o.from[0] + r * 1.1, y - r * 0.2, o.from[0], y + r); p.quadraticCurveTo(o.from[0] - r * 1.1, y - r * 0.2, o.from[0], y - r * 2.2);
      M.block(ctx, p, { fill: P.crema, line: P.paper, u, lw: 2.5 * u, off: [0, 0] });
    }
  };

  /** 闪光：多角星芒 pop（0→1.25→1，每拍二一跳），外圈几根短线。 */
  M.flash = function (ctx, x, y, r, k, o) {
    if (k <= 0) return;
    const sc = k < 0.25 ? 0.5 : k < 0.5 ? 1.25 : 1, u = o.u;
    M.star(ctx, x, y, r * sc, { u, spikes: 8, inner: 0.42, alt: true, fill: P.mustard, lw: 4 * u, rot: o.rot ?? 0 });
    M.star(ctx, x, y, r * 0.42 * sc, { u, spikes: 4, inner: 0.3, fill: P.paper, lw: 3 * u, rot: 0.4 });
    if (k >= 0.25) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; M.line(ctx, [[x + Math.cos(a) * r * 1.35 * sc, y + Math.sin(a) * r * 1.35 * sc], [x + Math.cos(a) * r * 1.6 * sc, y + Math.sin(a) * r * 1.6 * sc]], { u, lw: 4 * u }); }
  };

  /** 片名：每个字压在一块歪斜的色块上（色块错开），字高低错落；k 0..1 逐字跳出（不淡入）。 */
  M.title = function (ctx, text, o) {
    const chars = [...text], n = chars.length, size = o.size, u = o.u, cols = [P.mustard, P.teal, P.tomato, P.gray];
    const shown = Math.floor(wk.clamp(o.k ?? 1) * n + 1e-6);
    chars.forEach((ch, i) => {
      if (i >= shown) return;
      const r = wk.rng(i * 7 + 3), x = o.x + i * size * 1.12, y = o.y + (i % 2 ? -0.12 : 0.1) * size, rot = r.range(-0.12, 0.12);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      M.block(ctx, [[-0.5 * size, -0.55 * size], [0.5 * size, -0.6 * size], [0.52 * size, 0.5 * size], [-0.48 * size, 0.55 * size]], { fill: cols[i % 4], u, lw: 3 * u, off: [0.12 * size, -0.08 * size] });
      ctx.fillStyle = P.ink; ctx.font = wk.font('ZCOOL XiaoWei', Math.round(size * 0.82)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0.03 * size);
      ctx.restore();
    });
  };

  /** 取景：view = { cx, cy, zoom }。 */
  M.view = function (ctx, s, v) { ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy); };

  /** 收尾：纸纹（multiply）、细颗粒。 */
  M.finish = function (ctx, s) {
    wk.post.paper(ctx, s, { color: P.paper, alpha: 0.35, seed: 5 });
    wk.post.grain(ctx, s, { amount: 0.06, size: 1.6 });
  };
})();
