// s04 —— 纸纹、文字：拉回全景，窗外有星星，片名写在纸上
wk.shot({ render(ctx, t, s) {
  const F = wk.film, B = wk.ibook, seg = wk.seg, portrait = s.orientation === 'portrait';
  F.draw(ctx, s, F.blend(F.near, { ...F.full, target: [0, portrait ? 0.6 : 3.5, 0] }, seg(t, 0, 3.2, 'sineInOut')));
  const x = s.W / 2, y = (portrait ? 0.14 : 0.1) * s.H;
  B.text(ctx, '小熊的晚上', { x, y, size: 76 * s.u, weight: '400', alpha: seg(t, 1.9, 2.6) });
  B.text(ctx, '等距绘本  ·  Isometric Picture Book', { x, y: y + 70 * s.u, size: 26 * s.u, weight: '600', alpha: seg(t, 2.2, 2.9) * 0.8, family: 'Inter', tracking: 0.05 });
} });
