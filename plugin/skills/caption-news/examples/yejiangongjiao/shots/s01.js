// s01 —— 夜空、楼房、路灯、小人、字幕块、栏目角标
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, { badge: wk.seg(t, 0.15, 0.7), cap: [['夜里 9 点以后', '青禾市*没有公交*'], wk.seg(t, 0.5, 1.5), wk.seg(t, 3.3, 3.65)] });
  },
});
