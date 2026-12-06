// s04 —— 瓶身、转瓶、题名、款识
wk.shot({
  render(ctx, t, s) {
    const Q = wk.qinghua, u = s.u;
    Q.ground(ctx, s);
    Q.vase(ctx, s, { ...wk.film.vase(s), rot: wk.film.rot(s), bands: wk.film.bands() });
    Q.title(ctx, '青花', { x: 0.78 * s.W, y: 0.2 * s.H, size: 120 * u, progress: wk.seg(t, 0.3, 1.6) });
    Q.mark(ctx, { x: 0.78 * s.W, y: 0.68 * s.H, r: 54 * u, text: '悟空年製', progress: wk.seg(t, s.cueIn('款识'), s.cueOut('款识')), u });
  },
});
