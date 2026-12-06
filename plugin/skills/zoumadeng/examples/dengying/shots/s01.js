// s01 —— 夜色、灯纸、烛光、转影、灯帽、流苏、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.full, V.close, wk.seg(t, 2.7, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, [wk.seg(t, s.cueIn('点灯'), s.cueOut('点灯'), 'sineInOut'), 0.12, 0.12]);
  },
});
