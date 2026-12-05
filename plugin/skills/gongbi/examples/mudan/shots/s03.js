// s03 —— 禽鸟、勾线、分染、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.bird, V.full, wk.seg(t, 2.5, 3.5, 'sineInOut'));
    wk.film.scene(ctx, s, view, {
      branch: 1, leafLine: 1, flowerLine: 1, flowerColor: 1, leafColor: 1,
      birdLine: wk.seg(t, 0.0001, 1.3, 'sineInOut'),
      birdColor: wk.seg(t, 0.9, 2.3, 'sineInOut'),
      head: -0.12 * wk.seg(t, 2.0, 2.6, 'sineInOut'),
      text: 0, seal: 0,
    });
  },
});
