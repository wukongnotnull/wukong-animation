// s04 —— 换版、套红（红日）、刻字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), V0 = wk.film.views(s, 1);
    wk.film.change(ctx, s, { v: V0.hand, st: wk.film.done() }, wk.seg(t, 0, 1.1), V.full, wk.film.done({
      sun: wk.seg(t, s.cueIn('日出'), s.cueOut('日出')), title: wk.seg(t, s.cueIn('刻字'), s.cueOut('刻字')),
    }));
  },
});
