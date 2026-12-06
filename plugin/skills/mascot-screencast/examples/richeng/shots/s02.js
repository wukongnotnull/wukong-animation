// s02 —— 走到按钮、指、按下、推近
wk.shot({
  render(ctx, t, s) {
    const L = wk.film.layout(s), V = wk.film.views(s);
    const x0 = L.win.x + 520 * s.u, x1 = L.btn.x - 50 * s.u, q = wk.seg(t, 0, 1.8, 'sineInOut');
    const hit = s.cueIn('按下');
    const pose = q < 1 ? (Math.floor(s.gt * 8) % 2 ? 'walk' : 'idle') : 'point';
    const k = wk.ease.sineInOut(wk.seg(t, 0.4, 2.2));
    wk.film.scene(ctx, s, wk.mascot.blend(V.full, V.btn, k), {
      bot: { x: wk.lerp(x0, x1, q), pose },
      bubble: { text: '第一步：点这里', k: wk.seg(t, 1.9, 2.1), count: wk.seg(t, 2.0, 2.6) },
      hover: wk.seg(t, 1.8, 2.1), press: wk.seg(t, hit, hit + 0.1) * (1 - wk.seg(t, hit + 0.25, hit + 0.4)),
      dlg: { k: wk.seg(t, hit + 0.3, hit + 0.7), typed: 0, focus: 0 },
    });
  },
});
