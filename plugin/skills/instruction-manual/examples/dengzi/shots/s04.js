// s04 —— 等距方块、圆柱、对错符号
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { frames: 1, p1: 1, p2: 1, p3: 1, p4: wk.seg(t, 0.1, 1.3), done: wk.seg(t, s.cueIn('完成'), s.cueOut('完成') + 0.4) });
  },
});
