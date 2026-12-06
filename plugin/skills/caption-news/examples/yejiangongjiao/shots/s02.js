// s02 —— 公交车进站、字幕块、取景
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, { bus: wk.seg(t, 0.1, s.cueIn('进站')), dim: wk.seg(t, 2.2, 2.9), cap: [['从今晚起', '*夜间公交*开进小城'], wk.seg(t, 0.6, 1.6), wk.seg(t, 3.0, 3.35)] });
  },
});
