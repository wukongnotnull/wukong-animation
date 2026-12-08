// s03 —— 形状浮现（钥匙）
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s), M = F.masks(s), g0 = s.gt - t; // g0：本镜起点的全片时间
    F.scene(ctx, s, F.blend(V.mid, V.full, wk.seg(t, 2.9, 4, 'sineInOut')), {
      rain: 0.75 - 0.25 * wk.seg(t, 0.2, 1.5),
      hero: F.hero(s),
      shape: { mask: M.key, from: g0 + s.cueIn('钥匙'), within: s.cueOut('钥匙') - s.cueIn('钥匙') },
    });
  },
});
