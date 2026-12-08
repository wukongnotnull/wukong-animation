// s01 —— 水彩纸、辅助线、钢笔线、排线、电线、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.shop, wk.seg(t, 2.8, 4, 'sineInOut')), {
      guide: wk.seg(t, 0.1, 0.7), frame: wk.seg(t, 0.3, 2.0), far: wk.seg(t, 1.1, 2.3), wires: wk.seg(t, 1.6, 2.8), detail: wk.seg(t, 1.3, 3.0), hatch: wk.seg(t, 2.3, 3.2),
    });
  },
});
