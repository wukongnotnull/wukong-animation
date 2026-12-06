// s03 —— 路灯亮起、灯光晕、景深
wk.shot({
  render(ctx, t, s) {
    const cam = 72 + Math.min(t, 1.2) * 14 - 0.5 * 14 * Math.max(0, Math.min(t, 1.2) - 1.2);
    const hx = 148 + Math.min(t, 1.2) * 22;
    const on = wk.seg(t, s.cueIn('点灯'), s.cueOut('点灯'));
    const z = 1.3 + 0.3 * wk.ease.sineInOut(wk.seg(t, 0, 1.3)) - 0.6 * wk.ease.sineInOut(wk.seg(t, 1.6, 3.5));
    wk.film.scene(ctx, s, { cam, heroX: hx, walking: t < 1.2, lamp: on, lit: 0.2, zoom: z, cy: 110 - 20 * wk.ease.sineInOut(wk.seg(t, 1.6, 3.5)) });
  },
});
