// s03 —— 勾线、矿物色平涂、贴金箔、白描与金点、缓拉
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.bird, V.full, wk.seg(t, 1.5, 3.5, 'sineInOut')), {
      iniLine: 1, iniFill: 1, iniGold: 1, iniCurl: 1, frame: 1, bars: 1, vine: wk.seg(t, -3.4, 0.6), corners: 1, text: 1, filler: 1, medals: 1,
      panLine: wk.seg(t, 0, 0.8), panFill: wk.seg(t, 0.5, 1.8), panGold: wk.seg(t, 1.3, 2.2), trace: wk.seg(t, 1.7, 2.5),
    });
  },
});
