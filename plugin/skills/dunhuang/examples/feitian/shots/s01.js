// s01 —— 泥墙、灯照、飞天、飘带、卷云、散花、剥落、裂纹、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.full, V.near, wk.seg(t, 2.9, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, { lamp: wk.seg(t, 0.7, 2.0), lampMove: wk.seg(t, 0, 1.0) });
  },
});
