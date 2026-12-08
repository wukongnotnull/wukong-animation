// s04 —— 公交车开门、小人上车、字幕块
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, { bus: 1, routes: 3, dim: 1 - wk.seg(t, 0.3, 1.0), door: 1 - wk.seg(t, 2.85, 3.25), board: wk.seg(t, 0.6, 2.8), cap: [['晚归的人', '*有车回家*了'], wk.seg(t, 0.7, 1.7), 0] });
  },
});
