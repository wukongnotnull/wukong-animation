// s04 —— 拉高、片名：相机拉高，所有卡片一起抬起，片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const portrait = s.orientation === 'portrait';
  wk.tt.title(ctx, s, '一周计划', 'TABLETOP FLYTHROUGH · 桌面卡片穿梭', { x: (portrait ? 0.08 : 0.06) * s.W, y: (portrait ? 0.12 : 0.15) * s.H, alpha: wk.seg(t, 1.4, 2.1) });
} });
