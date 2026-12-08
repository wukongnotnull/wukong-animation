// s04 —— 点彩（长椅、标题）
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { sky: 1, skyHi: 1, cloud: 1, sun: 1, far: 1, red: 1, yellow: 1, crown: 1, crownLit: 1, shade: 1, trunk: 1, lawn: 1, path: 1, bench: wk.seg(t, 0.1, 0.9), title: wk.seg(t, s.cueIn('标题'), s.cueOut('标题')) });
  },
});
