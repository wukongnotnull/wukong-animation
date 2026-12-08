// s01 —— 曝光天空、光束、高压线塔、烟囱、烟、电线、色块、标语大字、胶片后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.kino, P = K.palette, u = s.u, W = s.W, H = s.H;
    K.begin(ctx, s);
    // 仰拍：画面整体缓缓上摇、略推近；塔身「\」向左上倒，烟囱「/」向右上倒，两条斜线在画面上方交叉
    const up = wk.seg(t, 0, 4, 'sineInOut');
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(1 + 0.05 * up, 1 + 0.05 * up);
    ctx.rotate(-0.02 * up);
    ctx.translate(-W / 2, -H / 2 + 50 * u * up);
    K.sky(ctx, s, { x: 0.22, y: 0.08, light: P.white, dark: P.grey, reach: 0.95, seed: 3 });
    K.rays(ctx, { x: 0.22 * W, y: 0.04 * H, angle: 0.75, spread: 1.0, n: 6, len: 1.6 * W, rot: 0.04 * t, alpha: 0.2, seed: 7 });
    const top = K.chimney(ctx, { x: 0.16 * W, y: 1.12 * H, h: 1.0 * H, w: 260 * u, top: 120 * u, angle: 0.3, color: P.shadow, lit: P.grey, band: P.silver });
    K.smoke(ctx, { x: top[0], y: top[1], t: s.gt, dir: -0.15, len: 0.75 * W, size: 80 * u, n: 22, rate: 0.12, color: P.shadow, alpha: 0.3, seed: 4 });
    const tips = K.pylon(ctx, { x: 0.8 * W, y: 1.18 * H, h: 1.45 * H, w: 640 * u, top: 70 * u, angle: -0.42, color: P.black, lw: 11 * u });
    K.wires(ctx, tips.map((p, i) => [p, [-0.1 * W, (0.05 + 0.12 * i) * H]]), { lw: 3 * u, sag: 0.05 });
    K.wires(ctx, tips.map((p, i) => [p, [1.1 * W, (0.15 + 0.1 * i) * H]]), { lw: 3 * u, sag: 0.04 });
    ctx.restore();
    // 字幕卡：红色斜条从左下沿「/」方向推出，三个「起来」由小到大依次砸下（重复）
    const A = -0.36, k = wk.seg(t, 1.2, 1.75, 'cubicOut');
    K.slab(ctx, { x: 0.36 * W, y: 0.7 * H, len: 1.15 * W, w: 330 * u, angle: A, skew: 0.35, k, from: -1, color: P.red });
    K.slab(ctx, { x: 0.33 * W, y: 0.9 * H, len: 0.9 * W, w: 26 * u, angle: A, skew: 1, k: wk.seg(t, 1.45, 1.95, 'cubicOut'), from: -1, color: P.black });
    const sizes = [80, 140, 230], xs = [0.07, 0.19, 0.36], ys = [0.86, 0.79, 0.69];
    sizes.forEach((sz, i) => K.slogan(ctx, '起来', { x: xs[i] * W, y: ys[i] * H, size: sz * u, angle: A, k: wk.seg(t, 1.75 + i * 0.4, 2.1 + i * 0.4), color: i === 2 ? P.white : P.black, tracking: 0.04 }));
    K.finish(ctx, s);
  },
});
