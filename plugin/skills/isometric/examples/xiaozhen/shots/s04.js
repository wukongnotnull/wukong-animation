// s04 —— 等距取景、文字：拉回全景，方位慢转，片名落定
wk.shot({ render(ctx, t, s) {
  const F = wk.film, I = wk.iso, seg = wk.seg, u = s.u, k = seg(t, 0, 1.6, 'sineInOut');
  const far = { ...F.views.full, viewHeight: 16, azimuth: 45 + 8 * seg(t, 0.4, 3.5, 'sineInOut'), target: [0, s.orientation === 'portrait' ? 3.4 : 2.2, 0] };
  F.draw(ctx, s, F.blend({ target: [1.2, 0.4, 1.2], viewHeight: 7, azimuth: 38 }, far, k));
  const a = seg(t, 1.2, 1.9), y = (s.orientation === 'portrait' ? 0.16 : 0.15) * s.H + (1 - wk.ease.cubicOut(a)) * 30 * u;
  I.text(ctx, '小镇早晨', { x: s.W / 2, y, size: 92 * u, weight: '900', alpha: a });
  I.text(ctx, 'ISOMETRIC  ·  等距视角', { x: s.W / 2, y: y + 84 * u, size: 30 * u, family: 'Inter', weight: '700', tracking: 0.2, color: I.palette.accent, alpha: seg(t, 1.6, 2.2) });
} });
