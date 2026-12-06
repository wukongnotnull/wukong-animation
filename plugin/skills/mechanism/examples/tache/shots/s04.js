// s04 —— 分色、转动、图例
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { draw: 1, title: 1, power: 1, drive: 1, spin: 1, ratio: 1, output: wk.seg(t, 0.1, 0.8), legend: wk.seg(t, 0.6, 2.2), turn: 0.9 * 3.6 + 1.8 * (3.5 + t) });
  },
});
