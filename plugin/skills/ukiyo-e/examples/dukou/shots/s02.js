// s02 —— 色版、ぼかし、套版偏差、木纹
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s), k = (a, b) => wk.seg(t, a, b, 'sineInOut');
    F.scene(ctx, s, wk.ukiyo.blend(V.mid, V.close, wk.seg(t, 1.9, 4, 'sineInOut')), {
      plates: { loess: k(0.1, 0.6), ochre: k(0.45, 0.95), pink: k(0.8, 1.3), indigo: k(1.15, 1.65), vermilion: k(1.5, 1.9), prussian: k(1.5, 2.9) },
    });
  },
});
