// s04 —— 手写字、方框、下划线、磁贴便签、白板笔跟着笔画
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's04', t, [[0, V.F]]);
  },
});
