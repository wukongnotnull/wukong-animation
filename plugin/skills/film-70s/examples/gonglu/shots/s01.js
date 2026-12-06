// s01 —— 公路景、片名、光斑、70 年代后期
wk.shot({
  render(ctx, t, s) {
    const S = wk.seventies;
    S.road(ctx, s, { sun: 0.4 - 0.02 * t });
    S.flare(ctx, s, 0.62 * s.W, 0.5 * s.H - 0.16 * s.H, 0.8);
    S.title(ctx, s, '公 路', { x: s.W / 2, y: 0.36 * s.H, size: 150 * s.u, progress: wk.seg(t, s.cueIn('片名'), s.cueOut('片名')) * (1 - wk.seg(t, 3.2, 4.0)) });
    S.finish(ctx, s);
  },
});
