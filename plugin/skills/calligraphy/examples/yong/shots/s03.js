// s03 —— 化、磔（捺）、飞白
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s);
    wk.shufa.dissolve(ctx, s, wk.seg(t, 0, 0.8, 'sineInOut'), (c) => F.scene(c, s, V.mid, t), (c) => F.scene(c, s, wk.shufa.blend(V.na, V.tail, wk.seg(t, 2.2, 4, 'sineInOut')), t));
  },
});
