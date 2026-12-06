// s04 —— 彩虹、小花、蜡笔大字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { ground: 1, sun: 1, houseLine: 1, houseFill: 1, family: 1, tree: 1, rainbow: wk.seg(t, 0.1, 1.3), flowers: wk.seg(t, 0.6, 1.7), title: wk.seg(t, s.cueIn('标题'), s.cueOut('标题')) });
  },
});
