// s04 —— 人群、新闻片后期
wk.shot({
  render(ctx, t, s) {
    const N = wk.newsreel;
    N.street(ctx, s);
    N.crowd(ctx, s, s.gt, { y: s.H - 80 * s.u });
    N.finish(ctx, s);
  },
});
