// s01 —— 绢底、勾线、枝、叶、牡丹、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.full, V.flower, wk.seg(t, 2.9, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, {
      branch: wk.seg(t, 0.3, 1.8, 'sineInOut'),
      leafLine: wk.seg(t, 0.9, 2.6, 'sineInOut'),
      flowerLine: wk.seg(t, 1.3, 3.2, 'sineInOut'),
      leafColor: 0, flowerColor: 0, birdLine: 0, birdColor: 0, text: 0, seal: 0,
    });
  },
});
