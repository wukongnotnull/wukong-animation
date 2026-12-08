// s02 —— 叠印（雾中松林）、雾带、斜光、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const pushAt = s.orientation === 'portrait' ? 1.4 : 2.3;
    wk.film.scene(ctx, s, wk.film.blend(V.head, V.eye, wk.seg(t, pushAt, 4, 'sineInOut')), { portrait: 1, forest: 0.3 + 0.7 * wk.seg(t, 0, 1.8, 'sineInOut'), eye: wk.seg(t, 2.6, 3.8) });
  },
});
