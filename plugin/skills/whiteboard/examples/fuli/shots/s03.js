// s03 —— 白板笔线条、曲线、箭头、手写字、白板笔跟着笔画、镜头跟笔、拉回全板
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), [a, b] = wk.film.curveAt(s);
    wk.film.frame(ctx, s, 's03', t, [[0, V.S0], [a, V.S0], [b, V.S1], [4.25, V.S1], [5.1, V.F]]);
  },
});
