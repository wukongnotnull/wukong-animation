// s01 —— 速写本纸、辅助线、外形线、茶壶、杯碟、苹果、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.teapot, wk.seg(t, 3.0, 4, 'sineInOut')), {
      guide: wk.seg(t, 0.2, 1.3), contour: wk.seg(t, 0.9, 3.0),
    });
  },
});
