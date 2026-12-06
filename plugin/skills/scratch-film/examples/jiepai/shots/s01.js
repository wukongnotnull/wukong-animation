// s01 —— 黑片、片孔、刻字、直刻后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.scratch;
    K.leader(ctx, s);
    K.sprockets(ctx, s, s.gt * 220 * s.u);
    const k = wk.seg(t, 0.4, 1.4);
    if (k > 0) K.text(ctx, s, '节 拍', { x: s.W / 2, y: s.H / 2, size: 200 * s.u * (0.9 + 0.1 * k) });
    K.line(ctx, s, [[0.3 * s.W, 0.68 * s.H], [0.7 * s.W, 0.68 * s.H]], { progress: wk.seg(t, 1.2, 2.2), width: 5, seed: 3 });
    K.finish(ctx, s);
  },
});
