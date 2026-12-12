// s04 —— 烟团、积木字：火箭升空，烟团积木散开，片名标签
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const B = wk.brick, portrait = s.orientation === 'portrait', x = (portrait ? 0.5 : 0.24) * s.W, y = (portrait ? 0.62 : 0.42) * s.H;
  B.label(ctx, '小火箭', { x, y, size: 84 * s.u, alpha: wk.seg(t, 1.6, 2.1) });
  B.label(ctx, 'TOY BRICKS · 积木', { x, y: y + 108 * s.u, size: 28 * s.u, alpha: wk.seg(t, 2.0, 2.5), color: '#2C6BD6', family: 'Inter', weight: '800' });
} });
