// s04 —— 叠化（松林 → 夜海与月）、片名、漏光
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { portrait: 1, forest: 1, sea: wk.seg(t, 0.2, 2.6, 'sineInOut'), eye: 1, title: wk.seg(t, s.cueIn('片名'), s.cueOut('片名')) });
  },
});
