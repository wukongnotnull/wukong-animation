// s02 —— 勾线、贴金箔、缠枝、书写、缓移
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.corner, V.bird, wk.seg(t, 1.9, 4, 'sineInOut')), {
      iniLine: 1, iniFill: 1, iniGold: 1, iniCurl: 1,
      frame: wk.seg(t, 0, 0.7), bars: wk.seg(t, 0.3, 1.3), vine: wk.seg(t, 0.6, 4), corners: wk.seg(t, 0.9, 1.6), text: wk.seg(t, 1.0, 2.8), filler: wk.seg(t, 2.3, 3.0), medals: wk.seg(t, 1.9, 3.3),
    });
  },
});
