// s04 —— 刷印、横批、画坊印
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { ink: 1, red: 1, yellow: 1, peach: 1, green: 1, purple: 1, text: wk.seg(t, 0.3, 1.3) });
    wk.nianhua.stamp(ctx, { x: 0.86 * s.W, y: 0.84 * s.H, size: 64 * s.u, text: '畫坊', progress: wk.seg(t, s.cueIn('落印'), s.cueOut('落印')), seed: 4 });
  },
});
