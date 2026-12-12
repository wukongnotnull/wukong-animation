// s04 —— 雾、文字：纸鹤飞向远处的纸太阳，片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const O = wk.ori, y = (s.orientation === 'portrait' ? 0.78 : 0.8) * s.H;
  O.text(ctx, '纸鹤', { x: s.W / 2, y, size: 96 * s.u, weight: '800', alpha: wk.seg(t, 1.4, 2.2), color: '#FFFDF8' });
  O.text(ctx, 'ORIGAMI · 折纸', { x: s.W / 2, y: y + 84 * s.u, size: 28 * s.u, weight: '700', family: 'Inter', alpha: wk.seg(t, 1.9, 2.6) * 0.9, color: '#FFFDF8', tracking: 0.35 });
} });
