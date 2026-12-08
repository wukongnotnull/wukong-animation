// s03 —— 出水嘴、滴落、杯子、闪光
wk.shot({
  render(ctx, t, s) {
    const M = wk.midcentury, f0 = s.cueIn('闪光');
    wk.film.scene(ctx, s, wk.film.views(s).close, {
      pose: 'wait', shake: t < 1.8 ? 0.4 : 0, gauge: 0.95, steam: t < 1.8 ? 1 : 0,
      cupOnTray: true, drip: wk.seg(t, 0.15, 1.9), level: M.hold(wk.seg(t, 0.3, 1.9), 6), cupSteam: t >= 1.6 ? M.hold(wk.seg(t, 1.6, 2.2), 6) : 0,
      flash: t >= f0 ? M.hold(wk.seg(t, f0, f0 + 0.6), 7.5) + 0.01 : 0,
    });
  },
});
