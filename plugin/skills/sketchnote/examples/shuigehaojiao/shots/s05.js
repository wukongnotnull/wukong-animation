// s05 —— 投影、荧光笔打勾、强调短线、波浪底线、火柴小人、小图标（太阳）
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done, F = wk.film.full;
    const cardAt = (i) => ({ ...F, shadow: wk.stagger(wk.seg(t, 0.1, 1.0), i, 4, 0, 1, 0.5), check: wk.stagger(wk.seg(t, 0.7, 1.4), i, 3, 0, 1, 0.4) });
    wk.film.scene(ctx, s, V.full, {
      ...D.s04,
      cards: [cardAt(0), cardAt(1), cardAt(2)],
      end: { ...D.s04.end, shadow: wk.stagger(wk.seg(t, 0.1, 1.0), 3, 4, 0, 1, 0.5), wavy: wk.seg(t, 1.4, 1.8) },
      sparks: wk.seg(t, 1.2, 1.6), wake: wk.seg(t, 1.0, 1.7), sun: wk.seg(t, 1.3, 2.0), sunFill: wk.seg(t, 1.9, 2.2), sign: wk.seg(t, 1.9, 2.4),
    });
  },
});
