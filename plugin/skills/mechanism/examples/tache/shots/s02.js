// s02 —— 分色、转动、转向箭头
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const go = wk.seg(t, 0.4, 4.0);
    wk.film.scene(ctx, s, wk.film.blend(V.ring, V.chain, wk.seg(t, 2.8, 4, 'sineInOut')), { draw: 1, title: 1, power: wk.seg(t, 0.1, 0.6), drive: wk.seg(t, 1.6, 2.4), spin: wk.seg(t, 0.5, 1.1), turn: 0.9 * go * go * 3.6 });
  },
});
