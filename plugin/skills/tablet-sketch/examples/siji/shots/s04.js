// s04 —— 手写字、圈重点、箭头、下划线、笔尖光标
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's04', t, [[0, V.F]]);
  },
});
