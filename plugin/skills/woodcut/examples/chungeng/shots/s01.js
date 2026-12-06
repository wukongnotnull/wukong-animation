// s01 —— 纸、拓印、黑块、排刀（天、远山、田垄）、版框
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, {
      rub: wk.seg(t, 0.3, 1.6), sky: wk.seg(t, 1.4, 2.8), mtn: wk.seg(t, 2.0, 3.4), field: wk.seg(t, 2.5, 3.8),
    });
  },
});
