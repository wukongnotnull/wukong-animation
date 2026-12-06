// s02 —— 行走两帧、沿路移动、跟随推近
wk.shot({
  render(ctx, t, s) {
    const q = wk.seg(t, 0, 3.4);
    // 路线：从 (132,172) 上到 (132,84)，再右转到 (220,84)
    const up = Math.min(1, q * 2), right = Math.max(0, q * 2 - 1);
    const hx = 132 + 88 * right, hy = 172 - 88 * up;
    const moving = q < 1;
    const buf = wk.film.draw(s, { hx, hy, dir: up < 1 ? 'up' : 'down', step: moving ? Math.floor(s.gt * 6) : 0 });
    const z = 1 + 0.6 * wk.ease.sineInOut(wk.seg(t, 0, 2.0));
    wk.px.present(ctx, s, buf, { bg: '#000', view: { cx: wk.lerp(160, hx + 7, (z - 1) / 0.6), cy: wk.lerp(90, hy + 6, (z - 1) / 0.6), zoom: z } });
  },
});
