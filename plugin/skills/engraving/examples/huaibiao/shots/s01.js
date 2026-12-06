// s01 —— 纸、版痕、轮廓线、随形雕线（表壳、表冠、提环）、表链、落影
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, {
      out: wk.seg(t, 0.3, 1.4), shade: wk.seg(t, 1.0, 2.9), crown: wk.seg(t, 1.3, 2.7), chain: wk.seg(t, 1.5, 3.2), shadow: wk.seg(t, 2.0, 3.4),
      track: wk.seg(s.gt, 3.4, 5.0),
    });
  },
});
