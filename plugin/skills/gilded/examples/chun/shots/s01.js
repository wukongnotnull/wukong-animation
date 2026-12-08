// s01 —— 羊皮纸、勾线、矿物色平涂、贴金箔、压印、卷草、缓拉
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.initial, V.corner, wk.seg(t, 2.8, 4, 'sineInOut')), {
      iniLine: wk.seg(t, 0.1, 1.0), iniFill: wk.seg(t, 0.8, 1.8), iniGold: wk.seg(t, 1.5, 2.6), iniCurl: wk.seg(t, 2.3, 3.1), sheen: wk.seg(t, 2.4, 3.8),
    });
  },
});
