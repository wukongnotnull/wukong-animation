// s01 —— 无限画布、数字笔迹、手写字、圈画、箭头、排线阴影、笔尖光标、工具条、平移到空白处
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's01', t, [[0, V.A], [4.85, V.A], [5.6, V.B]]);
  },
});
