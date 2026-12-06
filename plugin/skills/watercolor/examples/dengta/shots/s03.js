// s03 —— 晕染、提白、干笔、海鸥、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.sea, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), {
      sketch: 1, sky: 1, sea: 1, head: 1, rock: 1, tower: 1, bands: 1, shade: 1, lantern: 1, boat: wk.seg(t, 0.1, 1.3), lift: wk.seg(t, 0.9, 1.9), gulls: wk.seg(t, 1.2, 2.0),
    });
  },
});
