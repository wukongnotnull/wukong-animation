// s04 —— 黏土字：蜗牛爬到花下，抬头；片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam);
  const C = wk.clay, a = wk.seg(t, 1.6, 2.1), k = C.step(t);
  const y = (s.orientation === 'portrait' ? 0.14 : 0.16) * s.H + (1 - wk.ease.cubicOut(wk.seg(k, 1.6, 2.1))) * -40 * s.u;
  C.text(ctx, '小蜗牛', { x: s.W / 2, y, size: 120 * s.u, alpha: a });
  C.text(ctx, 'CLAYMATION · 黏土定格', { x: s.W / 2, y: y + 110 * s.u, size: 30 * s.u, alpha: wk.seg(t, 2.1, 2.6), color: '#5E9E4A', family: 'Inter', weight: '800', tracking: 0.15 });
} });
