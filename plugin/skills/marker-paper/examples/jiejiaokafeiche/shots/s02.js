// s02 —— 马克笔平涂（遮阳篷、招牌、车身灰面一遍、暗面两遍、窗里）
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.mid, {
      guide: 1, line: 1, lettering: 1,
      awning: wk.seg(t, 0.1, 1.0), sign: wk.seg(t, 0.7, 1.1), body: wk.seg(t, 0.9, 2.0), side: wk.seg(t, 1.6, 2.5), inside: wk.seg(t, 2.1, 2.9),
    });
  },
});
