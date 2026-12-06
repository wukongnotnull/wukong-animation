// s01 —— 有色纸、姿态线、暗块、山坡、老树、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.trunk, wk.seg(t, 3.0, 4, 'sineInOut')), {
      ridge: wk.seg(t, 0.2, 0.9), hill: wk.seg(t, 0.6, 1.8), tree: wk.seg(t, 1.0, 3.2),
    });
  },
});
