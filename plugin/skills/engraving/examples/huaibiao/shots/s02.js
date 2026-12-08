// s02 —— 刻度、罗马数字、点线（表盘的亮部）、指针
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, {
      ...wk.film.done('watch'),
      track: wk.seg(s.gt, 3.4, 5.0), num: wk.seg(t, 0.2, 1.7), dial: wk.seg(t, 0.7, 2.0), hands: wk.seg(t, 1.5, 2.4),
    });
  },
});
