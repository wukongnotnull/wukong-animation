// s04 —— 体素文字：拉远，片名的方块落在岛的上空
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.camAt(s.gt));
  wk.vx.text(ctx, 'VOXEL  ·  体素', { x: s.W / 2, y: (s.orientation === 'portrait' ? 0.86 : 0.9) * s.H, size: 32 * s.u, weight: '800', alpha: wk.seg(t, 2.2, 2.8), family: 'Noto Sans SC' });
} });
