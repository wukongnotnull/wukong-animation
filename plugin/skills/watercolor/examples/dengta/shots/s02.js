// s02 —— 晕染、罩染、水迹边、干笔、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.tower, V.sea, wk.seg(t, 2.6, 4, 'sineInOut')), {
      sketch: 1, sky: 1, sea: 1, head: 1, rock: wk.seg(t, 0.1, 1.0), tower: wk.seg(t, 0.6, 1.2), bands: wk.seg(t, 1.0, 1.8), shade: wk.seg(t, 1.6, 2.2), lantern: wk.seg(t, 1.9, 2.5),
    });
  },
});
