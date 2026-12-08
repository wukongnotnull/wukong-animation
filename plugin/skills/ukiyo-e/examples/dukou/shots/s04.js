// s04 —— 云带、远山、题签、印章
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s);
    F.scene(ctx, s, V.full, {
      plates: { loess: 1, ochre: 1, pink: 1, indigo: 1, vermilion: 1, prussian: 1 },
      cloud: wk.seg(t, 0.2, 2.3),
      title: wk.seg(t, s.cueIn('题签'), s.cueOut('题签')),
      seal: wk.seg(t, s.cueIn('印章'), s.cueOut('印章')),
    });
  },
});
