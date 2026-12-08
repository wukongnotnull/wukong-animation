// s03 —— 剪影人形、起跳曲线、条形频谱、同心圆波纹、白线（飘带）、波纹换色
wk.shot({
  render(ctx, t, s) {
    const S = wk.silhouette, F = wk.film, th = S.themes.aqua, u = s.u, W = s.W, H = s.H, gt = s.gt, floor = 0.885 * H;
    S.bg(ctx, s, 'aqua');
    S.reveal(ctx, s, { x: 0.5 * W, y: 0.62 * H, k: F.open(t) }, () => {
      // 身后的频谱条和每次起跳扩出的半圈波纹
      S.spectrum(ctx, { x: 0.04 * W, y: floor, w: 0.92 * W, h: 0.44 * H, n: 30, beat: S.beat(gt, F.bpm), color: th.tint, seed: s.seed });
      S.ripples(ctx, { x: 0.5 * W, y: floor, t: gt, hits: F.jumps.map((b) => b * 0.6), speed: 0.5 * W, life: 1.0, width: 12 * u, color: th.tint, rings: 2, gap: 0.14 });
      S.floor(ctx, s, floor);
      for (let i = 0; i < F.crowdSize; i++) S.person(ctx, F.fan(s, i, gt));
      // 中间那个人手里的白飘带：手一起一落，波就顺着飘带甩出去
      const hand = (tt) => S.solve(F.fan(s, 4, tt)).handR;
      S.line(ctx, S.trail(hand, gt, { n: 36, dt: 0.02, dx: 14 * u, dy: -8 * u, sag: 110 * u, wave: 30 * u, freq: 1.7, smooth: 3 }), { width: 10 * u, taper: true });
    });
    S.swap(ctx, s, { theme: 'sun', x: 0.5 * W, y: floor, k: F.cover(s, 2) });
    F.rings(ctx, s, 1, 0.5 * W, 0.62 * H);
    F.rings(ctx, s, 2, 0.5 * W, floor);
  },
});
