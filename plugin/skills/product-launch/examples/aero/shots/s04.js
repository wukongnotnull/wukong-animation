// s04 —— 砸字、名字：产品正面停住，名字 AERO 砸下；上市日期（示意）
wk.shot({ render(ctx, t, s) {
  const F = wk.film, L = wk.pl, T = s.gt, u = s.u, p = s.orientation === 'portrait'; F.draw(ctx, s, F.cam(T));
  const b0 = L.beat(24);
  L.slam(ctx, s, 'AERO', (T - b0) / 0.3, { x: s.W / 2, y: (p ? 0.2 : 0.2) * s.H, size: p ? 150 : 190, family: 'Inter', tracking: 0.25, gradient: true });
  ctx.save(); ctx.globalAlpha = wk.seg(T, b0 + 1.0, b0 + 1.5); ctx.fillStyle = L.palette.white; ctx.font = wk.font('Noto Sans SC', 36 * u, '700'); ctx.textAlign = 'center'; ctx.letterSpacing = `${10 * u}px`;
  ctx.fillText('即将上市', s.W / 2, (p ? 0.28 : 0.31) * s.H); ctx.restore();
  ctx.fillStyle = `rgba(255,255,255,${0.15 * Math.exp(-8 * Math.max(0, T - b0)) * (T > b0 ? 1 : 0)})`; ctx.fillRect(0, 0, s.W, s.H);
  L.disclaimer(ctx, s);
} });
