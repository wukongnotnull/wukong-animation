// s03 —— 眼睛、箭头、粉笔字、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.eye, V.full, wk.seg(t, 2.1, 3.5, 'sineInOut')), {
      title: 1, sun: 1, white: 1, air: 1, scatter: 1, red: 1, eye: wk.seg(t, 0.1, 0.9), toEye: wk.seg(t, 0.8, 2.0),
    });
  },
});
