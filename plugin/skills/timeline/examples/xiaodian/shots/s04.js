// s04 —— 事件卡、片名：2025 三十周年的卡片亮起，拉回全景；片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s);
  const p = s.orientation === 'portrait';
  wk.tl.title(ctx, s, '小店三十年', 'TIMELINE · 时间线', { x: (p ? 0.08 : 0.06) * s.W, y: (p ? 0.14 : 0.16) * s.H, alpha: wk.seg(t, 1.6, 2.3) });
} });
