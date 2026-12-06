// s04 —— 窗户亮起、入夜、缓拉
wk.shot({
  render(ctx, t, s) {
    const cam = 88.8 + t * 3;
    const d = wk.seg(t, 0, 3.0, 'sineInOut');
    wk.film.scene(ctx, s, { cam, heroX: 174.4, lamp: 1, lit: 0.2 + 0.7 * d, dusk: 0.8 * d, zoom: 1.0, cy: 90 });
  },
});
