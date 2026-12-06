// s04 —— 榜题、飞天、散花
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full);
    wk.dunhuang.cartouche(ctx, { x: 0.1 * s.W, y: 0.16 * s.H, size: 80 * s.u, text: '飛天', progress: wk.seg(t, s.cueIn('榜题'), s.cueOut('榜题')), u: s.u });
  },
});
