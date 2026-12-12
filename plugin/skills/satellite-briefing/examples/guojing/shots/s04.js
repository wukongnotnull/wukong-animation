// s04 —— 片名：拉回全景，轨迹绕过半个地球；片名
wk.shot({ render(ctx, t, s) {
  const { tp } = wk.film.draw(ctx, s, wk.film.cam(s.gt));
  wk.sat.target(ctx, s, tp, s.gt, { alpha: 1 - wk.seg(t, 0, 1) * 0.5 });
  const portrait = s.orientation === 'portrait';
  wk.sat.title(ctx, s, '过境', 'SATELLITE BRIEFING · 卫星简报', { x: (portrait ? 0.08 : 0.06) * s.W, y: (portrait ? 0.86 : 0.86) * s.H, alpha: wk.seg(t, 1.3, 2.0) });
} });
