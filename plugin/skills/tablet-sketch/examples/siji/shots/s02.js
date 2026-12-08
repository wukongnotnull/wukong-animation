// s02 —— 数字笔迹、圈画、虚线、角度弧、手写字（公式）、箭头、下划线、笔尖光标、平移到空白处
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.frame(ctx, s, 's02', t, [[0, V.B], [3.65, V.B], [4.4, V.C]]);
  },
});
