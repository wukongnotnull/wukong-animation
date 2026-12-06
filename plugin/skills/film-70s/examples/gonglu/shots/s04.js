// s04 —— 公路景、旅行车、片尾字、70 年代后期
wk.shot({
  render(ctx, t, s) {
    const S = wk.seventies, H = s.H, hz = 0.5 * H;
    S.road(ctx, s, { sun: 0.26 - 0.03 * t });
    const q = wk.seg(t, 0, 3.5);
    S.car(ctx, { x: s.W / 2, y: wk.lerp(hz + 0.12 * H, hz + 0.02 * H, q), w: wk.lerp(110, 16, q) * s.u, u: s.u });
    S.title(ctx, s, '一九七四年 · 夏', { x: s.W / 2, y: 0.72 * s.H, size: 54 * s.u, progress: wk.seg(t, 0.8, 2.0) });
    S.finish(ctx, s);
  },
});
