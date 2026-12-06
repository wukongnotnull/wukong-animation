// s04 —— 灯光、海鸥、落款
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { sketch: 1, sky: 1, sea: 1, head: 1, rock: 1, tower: 1, bands: 1, shade: 1, lantern: 1, boat: 1, lift: 1, gulls: 1, glow: wk.seg(t, 0.2, 1.2, 'sineInOut') });
    wk.watercolor.title(ctx, '海边的灯塔', { x: 0.93 * s.W, y: 0.93 * s.H, size: 84 * s.u, align: 'right', progress: wk.seg(t, s.cueIn('落款'), s.cueOut('落款')) });
  },
});
