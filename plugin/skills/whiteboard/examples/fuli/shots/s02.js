// s02 —— 白板笔线条、箭头、柱子、手写字、白板笔跟着笔画
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's02', t, [[0, V.N], [4.85, V.N], [5.6, V.S0]]);
  },
});
