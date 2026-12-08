// s04 —— 曝光天空、高压线塔、人群剪影、色块、标语大字、胶片后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.kino, P = K.palette, u = s.u, W = s.W, H = s.H;
    K.begin(ctx, s);
    K.sky(ctx, s, { x: 0.92, y: 0.12, light: P.white, dark: P.grey, reach: 1.0, seed: 6 });
    K.rays(ctx, { x: 0.95 * W, y: 0.05 * H, angle: 2.55, spread: 0.9, n: 5, len: 1.5 * W, rot: -0.03 * t, alpha: 0.22, seed: 9 });
    // 红色大旗：旗边是一道起伏的「/」斜线，从左下向右上卷过天空（停在约四成画面）
    const k = wk.seg(t, 0.6, 2.0, 'cubicInOut'), wave = (y) => Math.sin(y / (160 * u) + s.gt * 3) * 26 * u;
    if (k > 0) {
      const edge = (y) => wk.lerp(-0.5 * W, 0.62 * W, k) - (y - 0.5 * H) * 0.55 + wave(y);
      ctx.fillStyle = P.red;
      ctx.beginPath();
      ctx.moveTo(-10 * u, -10 * u);
      for (let y = -10 * u; y <= 1.02 * H; y += 30 * u) ctx.lineTo(Math.max(-10 * u, edge(y)), y);
      ctx.lineTo(-10 * u, 1.02 * H);
      ctx.fill();
      ctx.fillStyle = P.black;
      ctx.globalAlpha = 0.25;
      for (const f of [0.35, 0.62]) {
        ctx.beginPath();
        for (let y = -10 * u; y <= 1.02 * H; y += 30 * u) ctx.lineTo(Math.max(-10 * u, edge(y) * f + wave(y * 1.3) * 0.6), y);
        ctx.lineTo(Math.max(-10 * u, edge(1.02 * H) * f + 18 * u), 1.02 * H);
        for (let y = 1.02 * H; y >= -10 * u; y -= 30 * u) ctx.lineTo(Math.max(-10 * u, edge(y) * f + wave(y * 1.3) * 0.6 + 18 * u), y);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // 坡地「/」：左下低、右上高；远处一座小小的塔
    const gx0 = 0, gy0 = 1.0 * H, gx1 = W, gy1 = 0.5 * H;
    K.pylon(ctx, { x: 0.9 * W, y: 0.56 * H, h: 0.3 * H, w: 90 * u, top: 14 * u, angle: 0.04, color: P.black, lw: 2.4 * u, panels: 8 });
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx1, gy1); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    // 人群沿坡向右上方涌去（与上一镜的大脸相比，一个个都很小）
    K.crowd(ctx, { x0: -0.1 * W, y0: 1.05 * H, x1: 1.0 * W, y1: 0.52 * H, t, n: 46, h: 150 * u, depth: 0.12, speed: 70 * u, color: P.black, flag: P.red, seed: 21 });
    // 片名砸在红旗上
    const kt = wk.seg(t, s.cueIn('片名'), s.cueOut('片名'));
    K.slogan(ctx, '锤与光', { x: 0.07 * W, y: 0.3 * H, size: 220 * u, angle: -0.36, k: kt, color: P.white, tracking: 0.08 });
    K.slogan(ctx, '一部虚构的短片', { x: 0.1 * W, y: 0.46 * H, size: 46 * u, angle: -0.36, k: wk.seg(t, s.cueOut('片名') + 0.1, s.cueOut('片名') + 0.6), color: P.black, tracking: 0.3 });
    K.finish(ctx, s);
  },
});
