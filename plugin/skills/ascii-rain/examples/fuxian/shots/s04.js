// s04 —— 图形散开、形状浮现（片名）
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s), M = F.masks(s), g0 = s.gt - t; // g0：本镜起点的全片时间
    F.scene(ctx, s, V.full, {
      rain: 0.5,
      hero: F.hero(s),
      shape: [
        { mask: M.key, from: g0 + s.cueIn('钥匙'), within: s.cueOut('钥匙') - s.cueIn('钥匙'), out: g0 + s.cueIn('散开'), outLen: s.cueOut('散开') - s.cueIn('散开') },
        { mask: M.title, from: g0 + s.cueIn('片名'), within: s.cueOut('片名') - s.cueIn('片名') },
      ],
    });
  },
});
