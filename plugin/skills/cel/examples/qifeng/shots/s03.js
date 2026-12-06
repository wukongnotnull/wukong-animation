// s03 —— 眼睛特写（叠化进出）、眨眼、高光、视线移动
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), a = wk.seg(t, 0, 0.7, 'sineInOut') * (1 - wk.seg(t, 2.8, 3.5, 'sineInOut'));
    wk.film.scene(ctx, s, wk.film.blend(V.near, V.full, wk.seg(t, 2.6, 3.5, 'sineInOut')));
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; wk.cel.eyes(ctx, s, { blink: wk.seg(t, 1.5, 1.6) * (1 - wk.seg(t, 1.65, 1.8)), look: wk.seg(t, 0.4, 2.4, 'sineInOut') * 1.6 - 0.6, t: s.gt }); ctx.restore(); }
  },
});
