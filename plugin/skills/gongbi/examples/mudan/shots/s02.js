// s02 —— 分染、罩染、提白、牡丹、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.flower, V.bird, wk.seg(t, 3.0, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, {
      branch: 1, leafLine: 1, flowerLine: 1,
      flowerColor: wk.seg(t, 0.1, 2.7, 'sineInOut'),
      leafColor: wk.seg(t, 1.2, 3.4, 'sineInOut'),
      birdLine: 0, birdColor: 0, text: 0, seal: 0,
    });
  },
});
