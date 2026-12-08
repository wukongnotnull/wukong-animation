// s01 —— 白板与笔槽、白板笔线条、手写字、手画圆、板擦擦除、白板笔跟着笔画、推近细节
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's01', t, [[0, V.M], [4.7, V.M], [5.4, V.N]]);
  },
});
