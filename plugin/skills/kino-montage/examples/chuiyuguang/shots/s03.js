// s03 —— 曝光天空、齿轮、人脸侧影、叠印、胶片后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.kino, P = K.palette, u = s.u, W = s.W, H = s.H;
    K.begin(ctx, s);
    const push = wk.seg(t, 0, 4, 'sineInOut');
    ctx.save();
    ctx.translate(0.4 * W, 0.55 * H);
    ctx.scale(1 + 0.06 * push, 1 + 0.06 * push);
    ctx.translate(-0.4 * W, -0.55 * H);
    K.sky(ctx, s, { x: 0.85, y: 0.15, light: P.white, dark: P.grey, reach: 0.9, seed: 5 });
    // 右上一轮红日，被大齿轮的齿切过
    ctx.fillStyle = P.red;
    ctx.beginPath(); ctx.arc(0.83 * W, 0.24 * H, 150 * u, 0, Math.PI * 2); ctx.fill();
    K.gear(ctx, { x: 0.86 * W, y: 0.62 * H, r: 470 * u, rot: 0.22 * t, teeth: 24, spokes: 6, color: P.black });
    K.gear(ctx, { x: 0.86 * W - 560 * u, y: 0.62 * H + 330 * u, r: 220 * u, rot: -0.22 * t * (24 / 11) + 0.1, teeth: 11, spokes: 5, color: P.shadow });
    // 仰起的侧脸，与慢慢错开的第二次曝光
    const h = 0.94 * H, fx = 0.02 * W, fy = 0.07 * H;
    const drift = 45 * u * wk.seg(t, 0.4, 4, 'sineInOut');
    K.expose(ctx, s, (c) => K.profile(c, { x: fx + drift * 1.4, y: fy - drift * 0.6, h, tilt: -0.14, dark: P.black, mid: P.grey, lit: P.white }), { mode: 'multiply', alpha: 0.28 });
    K.profile(ctx, { x: fx, y: fy, h, tilt: -0.14, dark: P.black, mid: P.grey, lit: P.silver });
    // 白色的小齿轮叠印在脸上（screen：只留下亮的齿形）
    K.expose(ctx, s, (c) => K.gear(c, { x: 0.25 * W, y: 0.52 * H, r: 250 * u, rot: -0.5 * t, teeth: 14, spokes: 4, color: P.white }), { mode: 'screen', alpha: 0.42 });
    ctx.restore();
    K.finish(ctx, s);
  },
});
