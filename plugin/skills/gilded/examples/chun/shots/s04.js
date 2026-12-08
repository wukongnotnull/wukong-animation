// s04 —— 金箔高光扫过整页
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, {
      iniLine: 1, iniFill: 1, iniGold: 1, iniCurl: 1, frame: 1, bars: 1, vine: 1, corners: 1, text: 1, filler: 1, medals: 1, panLine: 1, panFill: 1, panGold: 1, trace: 1,
      sheen: wk.seg(t, s.cueIn('高光'), s.cueOut('高光'), 'sineInOut'),
    });
  },
});
