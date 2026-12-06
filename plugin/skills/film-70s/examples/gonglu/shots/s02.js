// s02 —— 公路景、旅行车、扬尘、70 年代后期
wk.shot({
  render(ctx, t, s) {
    const S = wk.seventies, H = s.H, hz = 0.5 * H;
    S.road(ctx, s, { sun: 0.32 - 0.02 * t, dash: t * 0.6 });
    const q = wk.ease.sineInOut(wk.seg(t, 0, 4.4));
    const y = wk.lerp(H * 1.05, hz + 0.18 * H, q), w = wk.lerp(520, 150, q) * s.u;
    S.dust(ctx, s.W / 2, y - w * 0.1, w * 0.6, s.gt);
    S.car(ctx, { x: s.W / 2, y, w, u: s.u });
    S.finish(ctx, s);
  },
});
