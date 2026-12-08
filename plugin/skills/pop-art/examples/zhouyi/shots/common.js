// 《周一早晨》四格：闹钟 → 拍闹钟的手 → 咖啡 → 窗外的太阳。
// 每格是一张画面函数（按全片时间 gt 画），坐标是 1920×1080 的设计像素；镜头之间用「网点铺开」转场：
// 新一格的镜头先把上一格接着画完，再让新画面透过由小变大的圆点盖上来。
(function () {
  const P = wk.popart, K = P.palette, TAU = Math.PI * 2;
  const LW = 8; // 主轮廓（设计像素）
  const SLAP = 5.6; // 手拍下闹钟（全片时间，与 film.json 的 cues「啪」一致）
  const beat = (gt) => Math.floor((gt - SLAP) / 0.5); // 拍下之后配乐的拍子（120 BPM）
  const swap = (gt, a, b) => (beat(gt) % 2 === 0 ? a : b); // 一拍一换：红蓝两色亮度接近，换色不闪

  // 取景：设计坐标 → 画面。竖版按画高放大、以 fx 为中心裁切（STYLE.md「画幅重排规则」）。
  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.H / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-(tall ? v.fx ?? v.cx : v.cx), -v.cy);
    draw(tall);
    ctx.restore();
  }
  const ALL = [-1400, -600, 4720, 2280]; // 竖版也盖得住的背景范围

  // ───────────────────────── 闹钟 ─────────────────────────
  // 自己的坐标：原点在钟面中心，R 为钟身半径。ring 0..1 为响铃的强度，squash 为被压扁的比例。
  function clock(ctx, gt, o) {
    const R = o.R, ring = o.ring ?? 0, sq = o.squash ?? 0, ph = gt * 52;
    ctx.save();
    ctx.translate(o.x, o.y + R * sq * 0.9);
    ctx.rotate(ring * 0.035 * Math.sin(ph * 0.9));
    ctx.translate(ring * R * 0.02 * Math.sin(ph * 1.3), 0);
    ctx.scale(1 + sq * 0.12, 1 - sq);
    const lw = LW * (R / 300) * 1.25;
    // 脚
    for (const sd of [-1, 1]) P.shape(ctx, (g) => { g.save(); g.translate(sd * R * 0.6, R * 0.86); g.rotate(sd * -0.5); g.roundRect(-R * 0.09, -R * 0.06, R * 0.18, R * 0.3, R * 0.06); g.restore(); }, { fill: K.ink, line: lw });
    // 两只铃：圆顶、铃口，响铃时左右摆
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(sd * R * 0.6, -R * 0.9);
      ctx.rotate(sd * 0.55 + ring * 0.16 * Math.sin(ph + (sd > 0 ? 1.6 : 0)));
      P.stroke(ctx, [[0, R * 0.05], [0, R * 0.3]], lw * 2.2);
      const rb = R * 0.4;
      P.shape(ctx, (g) => { g.moveTo(-rb, 0); g.arc(0, 0, rb, Math.PI, TAU); g.lineTo(rb * 1.08, rb * 0.12); g.lineTo(-rb * 1.08, rb * 0.12); g.closePath(); }, { fill: K.yellow, dots: { color: K.red, step: R * 0.085, density: P.shade(0, -rb * 0.3, rb, { dir: sd > 0 ? 0.2 : Math.PI - 0.2, from: 0, to: 1.1, max: 0.75 }) }, line: lw }, [-rb * 1.2, -rb * 1.1, rb * 2.4, rb * 1.4]);
      P.stroke(ctx, [[-rb * 0.55, -rb * 0.55], [-rb * 0.25, -rb * 0.82]], lw * 1.1, { color: '#FFFFFF' });
      P.shape(ctx, (g) => g.arc(0, -rb * 1.02, rb * 0.13, 0, TAU), { fill: K.ink, line: 0 });
      ctx.restore();
    }
    // 小锤：在两只铃之间来回敲
    ctx.save();
    ctx.translate(0, -R * 0.98);
    ctx.rotate(ring * 0.5 * Math.sin(ph * 1.1));
    P.stroke(ctx, [[0, 0], [0, -R * 0.38]], lw * 1.6);
    P.shape(ctx, (g) => g.arc(0, -R * 0.42, R * 0.08, 0, TAU), { fill: K.ink, line: 0 });
    ctx.restore();
    // 钟身：红，右下网点阴影，左上一道高光
    P.shape(ctx, (g) => g.arc(0, 0, R, 0, TAU), { fill: K.red, dots: { color: K.ink, step: R * 0.07, density: P.shade(0, 0, R, { from: 0.15, to: 1.05, max: 0.85 }) }, line: lw * 1.3 }, [-R, -R, 2 * R, 2 * R]);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = R * 0.07;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.89, Math.PI * 1.08, Math.PI * 1.38); ctx.stroke();
    ctx.lineWidth = R * 0.05;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.89, Math.PI * 1.45, Math.PI * 1.52); ctx.stroke();
    ctx.restore();
    // 钟面：纸白，蓝色细网点压在右下
    const F = R * 0.74;
    P.shape(ctx, (g) => g.arc(0, 0, F, 0, TAU), { fill: '#FFFFFF', dots: { color: K.blue, step: R * 0.06, density: P.shade(0, 0, F, { from: 0.3, to: 1.2, max: 0.5 }) }, line: lw }, [-F, -F, 2 * F, 2 * F]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, big = i % 3 === 0, r0 = F * (big ? 0.72 : 0.8), r1 = F * 0.9;
      P.stroke(ctx, [[Math.sin(a) * r0, -Math.cos(a) * r0], [Math.sin(a) * r1, -Math.cos(a) * r1]], lw * (big ? 1.5 : 0.9));
    }
    // 指针：七点整
    const hand = (a, len, w) => P.shape(ctx, (g) => { g.save(); g.rotate(a); g.moveTo(-w, F * 0.12); g.lineTo(-w * 0.6, -len); g.lineTo(0, -len - w * 1.6); g.lineTo(w * 0.6, -len); g.lineTo(w, F * 0.12); g.closePath(); g.restore(); }, { fill: K.ink, line: 0 });
    hand((7 / 12) * TAU, F * 0.46, R * 0.05);
    hand(0, F * 0.68, R * 0.035);
    P.shape(ctx, (g) => g.arc(0, 0, R * 0.07, 0, TAU), { fill: K.red, line: lw * 0.8 });
    ctx.restore();
  }

  // 响铃的震动纹：铃两侧三道弧，一闪一闪
  function buzz(ctx, gt, x, y, R, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = K.ink;
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
      const on = Math.sin(gt * 30 + i * 2 + sd) > -0.3;
      if (!on) continue;
      const rr = R * (0.55 + i * 0.2) * k;
      ctx.lineWidth = LW * (R / 300) * (1.6 - i * 0.3);
      ctx.beginPath();
      ctx.arc(x + sd * R * 0.62, y - R * 0.95, rr, sd > 0 ? -0.9 : Math.PI - 0.5, sd > 0 ? 0.5 : Math.PI + 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ───────────────────────── 手 ─────────────────────────
  // 侧面的手，手心朝下、手指朝左；原点在手掌底边的着力点。袖子是红条纹的白睡衣。
    const THUMB = [[110, -50], [30, -40], [-30, -22], [-62, 0], [-46, 22], [20, 16], [110, 6]];
  const poly = (pts) => (g) => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const skin = (b) => ({ fill: '#FFFFFF', dots: { color: K.red, step: 15, angle: 0.3, density: 0.42, ...b }, line: LW });
  function arm(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1.15, 1.15);
    // 袖子：从手腕伸向右上角
    const a = -0.62, ca = Math.cos(a), sa = Math.sin(a), w0 = 118, L = 1100, cx0 = 250, cy0 = -84;
    const nx = -sa, ny = ca;
    const sleeve = [[cx0 + nx * w0, cy0 + ny * w0], [cx0 - nx * w0, cy0 - ny * w0], [cx0 + ca * L - nx * w0 * 1.25, cy0 + sa * L - ny * w0 * 1.25], [cx0 + ca * L + nx * w0 * 1.25, cy0 + sa * L + ny * w0 * 1.25]];
    P.shape(ctx, poly(sleeve), { fill: '#FFFFFF', line: LW });
    ctx.save();
    ctx.beginPath(); poly(sleeve)(ctx); ctx.clip();
    for (let k = -3; k <= 3; k++) P.stroke(ctx, [[cx0 + nx * k * 36 - ca * 40, cy0 + ny * k * 36 - sa * 40], [cx0 + nx * k * 40 + ca * L, cy0 + ny * k * 40 + sa * L]], 14, { color: K.red });
    P.dots(ctx, { x: cx0 - 200, y: cy0 - 800, w: 1100, h: 1000, step: 14, color: K.ink, density: (px, py) => wk.smoothstep(-20, 140, (px - cx0) * nx + (py - cy0) * ny) * 0.6 });
    ctx.restore();
    P.shape(ctx, poly(sleeve), { line: LW });
    // 袖口
    const cuff = [[cx0 + nx * w0 * 1.04 - ca * 6, cy0 + ny * w0 * 1.04 - sa * 6], [cx0 - nx * w0 * 1.04 - ca * 6, cy0 - ny * w0 * 1.04 - sa * 6], [cx0 - nx * w0 * 1.06 + ca * 52, cy0 - ny * w0 * 1.06 + sa * 52], [cx0 + nx * w0 * 1.06 + ca * 52, cy0 + ny * w0 * 1.06 + sa * 52]];
    P.shape(ctx, poly(cuff), { fill: K.blue, line: LW });
    // 手：四根手指从后往前一根根叠（小指在最上、最短），手掌，最后是压在前面的拇指
    const finger = (x0, y0, len, w, dens) => P.shape(ctx, (g) => g.roundRect(x0 - len, y0 - w / 2, len + 40, w, w / 2), skin({ density: dens }), [x0 - len - 10, y0 - w, len + 60, w * 2]);
    finger(-30, -96, 150, 36, 0.62);
    finger(-34, -66, 188, 38, 0.52);
    finger(-38, -36, 206, 40, 0.42);
    P.shape(ctx, poly([[250, -150], [130, -134], [10, -112], [-50, -96], [-60, -40], [-40, 6], [150, 8], [252, -14]]), skin({ density: (px, py) => 0.28 + 0.4 * wk.smoothstep(-100, 10, py) }), [-70, -160, 330, 180]);
    finger(-42, -6, 190, 40, 0.36);
    P.stroke(ctx, [[30, -124], [52, -110], [78, -122]], LW * 0.55, { smooth: true });
    P.shape(ctx, poly(THUMB), skin({ density: 0.55 }), [-80, -70, 180, 90]);
    P.stroke(ctx, [[-56, -16], [-38, -4]], LW * 0.5);
    ctx.restore();
  }

  // ───────────────────────── 杯子 ─────────────────────────
  // 原点在杯口中心；rx 为杯口半宽。band 为杯身色带的颜色（一拍一换）。
  function mug(ctx, o) {
    const rx = o.rx, ry = rx * 0.23, h = rx * 1.55, bx = rx * 0.9, lw = LW * (rx / 260) * 1.15;
    ctx.save();
    ctx.translate(o.x, o.y);
    // 托盘
    if (o.saucer) {
      P.shape(ctx, (g) => g.ellipse(0, h + ry * 0.2, rx * 1.5, ry * 1.35, 0, 0, TAU), { fill: K.blue, dots: { color: K.ink, step: rx * 0.06, density: (x, y) => wk.smoothstep(h, h + ry * 1.3, y) * 0.8 }, line: lw }, [-rx * 1.6, h - ry, rx * 3.2, ry * 3]);
      P.shape(ctx, (g) => g.ellipse(0, h - ry * 0.05, rx * 0.98, ry * 0.75, 0, 0, TAU), { fill: K.blue, dots: { color: K.ink, step: rx * 0.06, density: 0.55 }, line: lw * 0.7 }, [-rx, h - ry, rx * 2, ry * 2]);
    }
    // 把手
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = K.ink; ctx.lineWidth = rx * 0.25 + lw * 2;
    ctx.beginPath(); ctx.ellipse(rx * 0.95, h * 0.45, rx * 0.36, h * 0.26, 0, -1.3, 1.3); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = rx * 0.25;
    ctx.beginPath(); ctx.ellipse(rx * 0.95, h * 0.45, rx * 0.36, h * 0.26, 0, -1.3, 1.3); ctx.stroke();
    ctx.restore();
    // 杯身
    const body = (g) => { g.moveTo(-rx, 0); g.lineTo(-bx, h - ry); g.ellipse(0, h - ry, bx, ry, 0, Math.PI, 0, true); g.lineTo(rx, 0); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI); g.closePath(); };
    P.shape(ctx, body, { fill: '#FFFFFF', dots: { color: K.blue, step: rx * 0.055, density: (x) => 0.9 * wk.smoothstep(rx * 0.05, rx * 0.95, x) }, line: lw }, [-rx, -ry, rx * 2, h + ry]);
    // 色带：两道顺着杯身弯的带子
    ctx.save();
    ctx.beginPath(); body(ctx); ctx.clip();
    for (const [y0, t] of [[h * 0.36, h * 0.16], [h * 0.62, h * 0.06]]) {
      P.shape(ctx, (g) => { g.ellipse(0, y0, rx * 1.2, ry, 0, Math.PI, 0, true); g.ellipse(0, y0 + t, rx * 1.2, ry, 0, 0, Math.PI); g.closePath(); }, { fill: o.band, line: lw * 0.8 });
    }
    ctx.restore();
    // 杯口与咖啡
    P.shape(ctx, (g) => g.ellipse(0, 0, rx, ry, 0, 0, TAU), { fill: '#FFFFFF', line: lw });
    P.shape(ctx, (g) => g.ellipse(0, ry * 0.12, rx * 0.86, ry * 0.72, 0, 0, TAU), { fill: K.ink, line: 0 });
    P.stroke(ctx, [[-rx * 0.5, ry * 0.05], [-rx * 0.2, -ry * 0.3], [rx * 0.15, -ry * 0.32]], lw * 1.1, { color: '#FFFFFF', smooth: true });
    // 杯身左边的高光
    P.stroke(ctx, [[-rx * 0.78, h * 0.12], [-rx * 0.72, h * 0.3]], lw * 1.6, { color: '#FFFFFF' });
    P.stroke(ctx, [[-rx * 0.7, h * 0.78], [-rx * 0.66, h * 0.86]], lw * 1.6, { color: '#FFFFFF' });
    ctx.restore();
  }

  // 一缕热气：白底黑边的弯带子，往上越来越细；k 为升起多少
  function steam(ctx, gt, x, y, H, w0, ph, k) {
    if (k <= 0) return;
    const n = 26, L = [], Rr = [];
    for (let i = 0; i <= n; i++) {
      const f = (i / n) * k, yy = y - f * H, xx = x + Math.sin(f * 7 + ph - gt * 2.6) * H * 0.07 * (0.3 + f), w = w0 * (1 - f * 0.85);
      L.push([xx - w, yy]); Rr.push([xx + w, yy]);
    }
    P.shape(ctx, poly([...L, ...Rr.reverse()]), { fill: '#FFFFFF', line: LW * 0.9 });
  }

  // ───────────────────────── 四格画面 ─────────────────────────
  wk.film = {
    SLAP,
    /** 第一格：闹钟特写。 */
    alarm(ctx, s, gt) {
      const ring = wk.seg(gt, 0.2, 0.5) * (gt < 8 ? 1 : 0);
      stage(ctx, s, { cx: 960, cy: 560, zoom: wk.lerp(1, 1.04, wk.seg(gt, 0, 4.6, 'sineInOut')), fx: 960 }, (tall) => {
        P.rays(ctx, { x: 960, y: 560, r: 2600, n: 22, rot: gt * 0.05, colors: [K.yellow, K.paper] });
        P.dots(ctx, { x: ALL[0], y: ALL[1], w: ALL[2], h: ALL[3], step: 30, color: K.blue, grow: wk.seg(gt, 0.1, 1.5, 'sineOut'), density: (x, y) => wk.smoothstep(380, 900, Math.hypot(x - 960, (y - 560) * 1.4)) * 0.85 });
        buzz(ctx, gt, 960, 590, 300, ring);
        clock(ctx, gt, { x: 960, y: 590, R: 300, ring });
        const bp = wk.seg(gt, 0.4, 1.1), bx = tall ? 960 : 1480, by = tall ? 170 : 250;
        P.burst(ctx, { x: bx, y: by, rx: tall ? 290 : 360, ry: tall ? 150 : 200, pop: bp, rot: -0.1, fill: Math.floor(gt / 0.4) % 2 ? K.blue : K.red, inner: K.yellow, line: LW * 1.2, spikes: 15, seed: 11 });
        P.word(ctx, '叮铃铃', { x: bx, y: by, size: tall ? 96 : 120, pop: wk.seg(gt, 0.6, 1.2), fill: K.red, rot: -0.1, tilt: 0.1, rise: 0.05, seed: 3 });
        if (!tall) P.word(ctx, '铃！', { x: 430, y: 240, size: 92, pop: wk.seg(gt, 1.3, 1.7), fill: K.yellow, rot: 0.16, tilt: 0.1, seed: 4 });
      });
    },
    /** 第二格：手拍下闹钟（中景）。 */
    slap(ctx, s, gt) {
      const t = gt - SLAP, ring = t < 0 ? 1 : 0, hit = wk.seg(t, 0, 0.12);
      const sq = t < 0 ? 0 : 0.2 * Math.exp(-t * 3) * Math.cos(t * 16) + 0.07 * hit;
      const [dx, dy] = P.shake(gt, SLAP, 0.5, 4);
      stage(ctx, s, { cx: 960 - dx, cy: 540 - dy, zoom: wk.lerp(1, 1.03, wk.seg(gt, 4, 8.6, 'sineInOut')), fx: 900 }, (tall) => {
        // 墙：黄底红网点
        ctx.fillStyle = K.yellow; ctx.fillRect(ALL[0], ALL[1], ALL[2], ALL[3]);
        P.dots(ctx, { x: ALL[0], y: ALL[1], w: ALL[2], h: 760 - ALL[1], step: 34, color: K.red, density: 0.3, angle: 0.3 });
        // 撞击的爆炸框在钟后面
        const bxy = tall ? [900, 260] : [640, 290];
        P.burst(ctx, { x: bxy[0], y: bxy[1], rx: 380, ry: 270, pop: wk.seg(t, 0, 0.9), rot: 0.08, fill: '#FFFFFF', inner: swap(gt, K.red, K.blue), line: LW * 1.2, spikes: 17, jag: 0.36, seed: 21 });
        P.lines(ctx, { x: 900, y: 420, r0: 520, r1: 1500, n: 64, width: 9, k: wk.seg(t, 0, 0.7) * (1 - wk.seg(t, 1.6, 2.3)), seed: 22 });
        // 台灯
        P.shape(ctx, poly([[1380, 720], [1420, 720], [1415, 470], [1385, 470]]), { fill: K.ink, line: LW });
        P.shape(ctx, poly([[1280, 500], [1520, 500], [1462, 300], [1338, 300]]), { fill: '#FFFFFF', dots: { color: K.blue, step: 18, density: (x) => 0.2 + 0.6 * wk.smoothstep(1300, 1520, x) }, line: LW }, [1270, 290, 260, 220]);
        P.shape(ctx, (g) => g.ellipse(1400, 726, 80, 18, 0, 0, TAU), { fill: K.ink, line: LW });
        // 床头柜
        P.shape(ctx, poly([[180, 760], [1740, 760], [1660, 700], [260, 700]]), { fill: K.blue, line: LW });
        P.stroke(ctx, [[300, 712], [760, 712]], 7, { color: '#FFFFFF' });
        P.shape(ctx, (g) => g.rect(180, 760, 1560, 420), { fill: K.blue, dots: { color: K.ink, step: 22, density: (x, y) => 0.25 + 0.5 * wk.smoothstep(760, 1000, y) }, line: LW }, [180, 760, 1560, 420]);
        P.shape(ctx, (g) => g.rect(560, 830, 800, 140), { fill: K.blue, line: LW });
        P.shape(ctx, (g) => g.roundRect(900, 880, 120, 34, 12), { fill: K.yellow, line: LW * 0.8 });
        // 闹钟
        buzz(ctx, gt, 900, 560, 150, ring);
        clock(ctx, gt, { x: 900, y: 560, R: 150, ring, squash: sq });
        // 手：从右上角落下来，5.6s 拍在钟顶
        const k = wk.seg(gt, 4.75, SLAP, 'sineIn'), ty = 560 - 150 * 1.18 + 150 * sq * 1.6;
        if (k > 0) {
          P.lines(ctx, { x: 1300 - 380 * k, y: -120 + 300 * k, r0: 0, r1: 520, n: 9, width: 7, angle: -0.95, spread: 150, k: k < 1 ? wk.seg(k, 0.3, 1) : 1 - wk.seg(t, 0, 0.3), seed: 23 });
          arm(ctx, wk.lerp(1300, 790, k), wk.lerp(-240, ty, k), wk.lerp(-0.45, 0, k));
        }
        const wxy = tall ? [900, 150] : [400, 200];
        P.word(ctx, '啪！', { x: wxy[0], y: wxy[1], size: tall ? 150 : 170, pop: wk.seg(t, 0.25, 0.8), fill: K.yellow, rot: -0.16, tilt: 0.12, seed: 24 });
      });
    },
    /** 第三格：咖啡（近景）。 */
    coffee(ctx, s, gt) {
      const t = gt - 8;
      stage(ctx, s, { cx: 960, cy: 540, zoom: wk.lerp(1, 1.035, wk.seg(gt, 8, 12, 'sineInOut')), fx: 900 }, (tall) => {
        ctx.fillStyle = K.red; ctx.fillRect(ALL[0], ALL[1], ALL[2], ALL[3]);
        // 网点从杯子向外铺开
        P.dots(ctx, { x: ALL[0], y: ALL[1], w: ALL[2], h: ALL[3], step: 40, color: K.yellow, angle: 0.4, density: (x, y) => 0.25 + 0.55 * wk.smoothstep(200, 1100, Math.hypot(x - 900, y - 560)), front: { x: 900, y: 560, r: wk.lerp(150, 1500, wk.seg(t, 0.3, 2.6, 'sineInOut')), soft: 420 } });
        P.lines(ctx, { x: 900, y: 520, r0: 560, r1: 1400, n: 48, width: 7, k: wk.seg(t, 0.4, 1.2, 'cubicOut'), seed: 31, color: K.ink });
        // 桌沿
        P.shape(ctx, poly([[ALL[0], 905], [ALL[2], 905], [ALL[2], 2000], [ALL[0], 2000]]), { fill: K.blue, dots: { color: K.ink, step: 22, density: (x, y) => 0.15 + 0.5 * wk.smoothstep(905, 1060, y) }, line: LW }, [-600, 905, 3200, 400]);
        mug(ctx, { x: 900, y: 430, rx: 250, saucer: true, band: swap(gt, K.blue, K.red) });
        for (const [x, ph, d] of [[810, 0, 0], [905, 2.1, 0.25], [1000, 4, 0.5]]) steam(ctx, gt, x, 410, 330, 24, ph, wk.seg(t, 0.15 + d, 1.4 + d, 'sineOut'));
        P.caption(ctx, '七点零一分。', { x: tall ? 640 : 1300, y: tall ? 70 : 96, size: 58, line: LW, pop: wk.seg(t, 1.2, 1.6) });
      });
    },
    /** 第四格：窗外的太阳（全景），气泡「早！」，定格。 */
    window(ctx, s, gt) {
      const t = gt - 11.5, still = wk.seg(t, 2.2, 2.8, 'sineOut');
      const tt = 11.5 + wk.lerp(t, 2.5, still); // 定格：本镜 2.2–2.8s 慢下来，之后画面停在同一刻
      stage(ctx, s, { cx: 960, cy: 540, zoom: wk.lerp(1, 1.025, wk.seg(gt, 11.5, 14.3, 'sineInOut')), fx: 820 }, (tall) => {
        // 墙
        ctx.fillStyle = K.blue; ctx.fillRect(ALL[0], ALL[1], ALL[2], ALL[3]);
        P.dots(ctx, { x: ALL[0], y: ALL[1], w: ALL[2], h: ALL[3], step: 30, color: K.ink, density: 0.22, angle: 0.3 });
        // 窗外：放射的天、太阳、屋顶
        const WX = 560, WY = 110, WW = 860, WH = 640;
        ctx.save();
        ctx.beginPath(); ctx.rect(WX, WY, WW, WH); ctx.clip();
        const sy = wk.lerp(470, 390, wk.seg(tt, 11.5, 13.6, 'sineOut'));
        P.rays(ctx, { x: 1120, y: sy, r: 1400, n: 18, rot: tt * 0.06, colors: [K.yellow, K.paper] });
        P.shape(ctx, (g) => g.arc(1120, sy, 140, 0, TAU), { fill: K.yellow, dots: { color: K.red, step: 20, density: P.shade(1120, sy, 140, { from: -0.2, to: 1, max: 0.8 }) }, line: LW }, [970, sy - 150, 300, 300]);
        P.stroke(ctx, [[1040, sy - 70], [1010, sy - 20]], LW * 1.4, { color: '#FFFFFF' });
        const roofs = [[560, 600, 150, 0], [700, 560, 120, 1], [810, 620, 170, 0], [980, 580, 130, 1], [1100, 640, 160, 0], [1250, 590, 180, 1]];
        roofs.forEach(([x, y, w, red], i) => {
          P.shape(ctx, (g) => g.rect(x, y, w, 400), { fill: K.blue, dots: { color: K.ink, step: 16, density: (px) => 0.2 + 0.5 * wk.smoothstep(x, x + w, px) }, line: LW * 0.8 }, [x, y, w, 400]);
          P.shape(ctx, poly([[x - 12, y], [x + w + 12, y], [x + w * 0.5, y - (red ? 70 : 30)]]), { fill: red ? K.red : K.ink, line: LW * 0.8 });
          for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) if ((i + r + c) % 3) P.shape(ctx, (g) => g.rect(x + w * (0.2 + c * 0.38), y + 30 + r * 60, w * 0.22, 32), { fill: K.yellow, line: LW * 0.5 });
        });
        ctx.restore();
        // 窗框与十字窗棂
        P.shape(ctx, (g) => { g.rect(WX - 44, WY - 44, WW + 88, WH + 88); g.rect(WX, WY, WW, WH); }, { fill: '#FFFFFF', rule: 'evenodd', line: LW });
        P.shape(ctx, (g) => { g.rect(WX + WW / 2 - 16, WY, 32, WH); g.rect(WX, WY + WH * 0.45 - 16, WW, 32); }, { fill: '#FFFFFF', line: LW });
        P.shape(ctx, (g) => g.rect(WX - 90, WY + WH + 30, WW + 180, 46), { fill: '#FFFFFF', dots: { color: K.blue, step: 12, density: 0.45 }, line: LW }, [WX - 90, WY + WH + 30, WW + 180, 46]);
        // 窗帘：一拍一换红蓝（定格后停在红）
        const cur = still >= 1 ? K.red : swap(tt, K.red, K.blue);
        for (const sd of [-1, 1]) {
          const x0 = sd < 0 ? WX - 200 : WX + WW + 200, x1 = sd < 0 ? WX + 70 : WX + WW - 70;
          const pts = [[x0, WY - 80], [x1, WY - 80], [x1 - sd * 10, WY + 220], [x1 - sd * 120, WY + WH + 20], [x0, WY + WH + 60]];
          P.shape(ctx, poly(pts), { fill: cur, dots: { color: K.ink, step: 16, density: (x) => 0.5 * wk.smoothstep(x1, x0, x) }, line: LW }, [Math.min(x0, x1) - 10, WY - 90, Math.abs(x1 - x0) + 140, WH + 160]);
          for (let k = 1; k <= 3; k++) { const f = k / 4; P.stroke(ctx, [[wk.lerp(x0, x1, f), WY - 70], [wk.lerp(x0, x1 - sd * 120, f) + sd * 10, WY + WH + 30]], LW * 0.8); }
        }
        P.shape(ctx, (g) => g.rect(WX - 260, WY - 110, WW + 520, 40), { fill: K.ink, line: 0 });
        // 窗台上的杯子
        mug(ctx, { x: 1260, y: WY + WH - 2, rx: 46, band: K.red });
        for (const [x, ph] of [[1248, 0], [1274, 2]]) steam(ctx, tt, x, WY + WH - 8, 90, 7, ph, 1);
        // 人：背影，头发黑底蓝高光，睡衣红条纹
        const hx = 760, hy = 800;
        P.shape(ctx, poly([[hx - 380, 1200], [hx - 330, 960], [hx - 120, 900], [hx + 120, 900], [hx + 330, 960], [hx + 380, 1200]]), { fill: '#FFFFFF', line: LW });
        ctx.save();
        ctx.beginPath(); poly([[hx - 380, 1200], [hx - 330, 960], [hx - 120, 900], [hx + 120, 900], [hx + 330, 960], [hx + 380, 1200]])(ctx); ctx.clip();
        for (let k = -5; k <= 5; k++) P.stroke(ctx, [[hx + k * 70, 890], [hx + k * 84, 1210]], 18, { color: K.red });
        ctx.restore();
        P.shape(ctx, poly([[hx - 380, 1200], [hx - 330, 960], [hx - 120, 900], [hx + 120, 900], [hx + 330, 960], [hx + 380, 1200]]), { line: LW });
        P.shape(ctx, (g) => g.rect(hx - 62, 860, 124, 70), skin({ step: 12 }), [hx - 70, 850, 140, 90]);
        P.shape(ctx, (g) => g.ellipse(hx + 166, hy - 6, 30, 46, 0, 0, TAU), skin({ step: 12 }), [hx + 110, hy - 60, 80, 100]);
        P.shape(ctx, (g) => g.ellipse(hx - 166, hy - 6, 30, 46, 0, 0, TAU), skin({ step: 12 }), [hx - 190, hy - 60, 80, 100]);
        P.shape(ctx, (g) => { g.ellipse(hx, hy - 40, 158, 172, 0, 0, TAU); }, { fill: K.ink, line: LW });
        ctx.save();
        ctx.lineCap = 'round'; ctx.strokeStyle = K.blue; ctx.lineWidth = 12;
        for (const [a0, a1, r] of [[-2.5, -1.7, 120], [-2.3, -1.85, 92], [-1.2, -0.7, 125]]) { ctx.beginPath(); ctx.ellipse(hx, hy - 40, r, r * 1.08, 0, a0, a1); ctx.stroke(); }
        ctx.restore();
        // 气泡「早！」（12.7s）
        const bxy = tall ? [820, 300] : [380, 372];
        P.bubble(ctx, { x: bxy[0], y: bxy[1], rx: 200, ry: 135, tail: [hx - 140, hy - 170], pop: wk.seg(gt, 12.7, 13.05), line: LW });
        const kb = P.pop(wk.seg(gt, 12.8, 13.15));
        if (kb > 0) {
          ctx.save();
          ctx.translate(bxy[0], bxy[1]); ctx.scale(kb, kb);
          ctx.font = wk.font('Noto Sans SC', 132, '900'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = K.ink;
          ctx.fillText('早！', 10, 6);
          ctx.restore();
        }
        P.caption(ctx, '周一早晨', { x: tall ? 560 : 84, y: tall ? 70 : 80, size: 60, line: LW, pop: wk.seg(gt, 13.3, 13.7) });
      });
    },
  };
})();
