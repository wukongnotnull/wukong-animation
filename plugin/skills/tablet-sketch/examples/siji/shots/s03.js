// s03 —— 手写字、圈画、箭头、荧光笔、数字笔迹、笔尖光标、拉远到全景
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's03', t, [[0, V.C], [4.6, V.C], [5.3, V.F]]);
  },
});
