// s03 —— 排线、投影、杯碟、苹果、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.cup, V.full, wk.seg(t, 1.8, 3.5, 'sineInOut')), {
      guide: 1, contour: 1, erase: 1,
      shade: { teapot: 1, cup: wk.seg(t, 0.1, 1.2), apple: wk.seg(t, 1.6, 2.8) },
      shadow: { teapot: 1, cup: wk.seg(t, 0.8, 1.6), apple: wk.seg(t, 2.2, 3.2) },
    });
  },
});
