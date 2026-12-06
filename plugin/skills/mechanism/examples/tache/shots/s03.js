// s03 —— 分色、链条、转向箭头、传动比
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.chain, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { draw: 1, title: 1, power: 1, drive: 1, spin: 1, ratio: wk.seg(t, 0.4, 1.8), turn: 0.9 * 3.6 + 1.8 * t });
  },
});
