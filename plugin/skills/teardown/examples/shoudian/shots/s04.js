// s04 —— 编号引线、零件表
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const c = [1, 1, 1, 1, ...[5, 6, 7, 8].map((n, i) => wk.seg(t, 0.1 + i * 0.3, 0.8 + i * 0.3))];
    wk.film.scene(ctx, s, V.full, { draw: 1, title: 1, axis: 1, explode: 1, callouts: c, table: wk.seg(t, 1.2, 3.0) });
  },
});
