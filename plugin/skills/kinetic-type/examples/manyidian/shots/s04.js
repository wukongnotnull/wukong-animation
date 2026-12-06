// s04 —— 波浪起伏、小字
wk.shot({
  render(ctx, t, s) {
    const K = wk.kinetic, V = wk.vg, size = 300 * s.u;
    K.bg(ctx, s);
    const up = wk.seg(t, 0, 0.8, 'sineInOut');
    ctx.save(); ctx.globalAlpha = 1 - up; K.line(ctx, '才能', { x: s.W / 2, y: s.H / 2 - up * 0.25 * s.H, size: 200 * s.u, scale: 1 - 0.4 * up }); ctx.restore();
    const k = wk.seg(t, 0.4, 1.4);
    K.line(ctx, '看见', { x: s.W / 2, y: s.H / 2, size, scale: 0.7 + 0.3 * wk.vg.backOut(k), fx: (i, ch, n) => ({ ...K.fx('wave', s.gt * 0.5, { size })(i, ch, n), alpha: k, color: i === 1 ? K.palette.accent : K.palette.ink }) });
    V.line(ctx, '慢一点，再慢一点，才能看见。', { x: s.W / 2, y: 0.82 * s.H, size: 40 * s.u, align: 'center', color: K.palette.dim, weight: '500', rise: wk.seg(t, 1.6, 2.4) });
    K.beat(ctx, s, K.pulse(s.gt, 84, 0.3));
  },
});
