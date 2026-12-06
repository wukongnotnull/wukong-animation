// s02 —— 排线、投影、擦亮、茶壶、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.teapot, V.cup, wk.seg(t, 2.6, 4, 'sineInOut')), {
      guide: 1, contour: 1,
      shade: { teapot: wk.seg(t, 0.2, 1.8) },
      shadow: { teapot: wk.seg(t, 1.4, 2.4) },
      erase: wk.seg(t, 2.0, 2.5),
    });
  },
});
