// s04 —— 绕看、标题：相机绕到侧面看整年起伏，片名
wk.shot({ render(ctx, t, s) {
  const F = wk.film; F.draw(ctx, s, F.cam(s.gt));
  const portrait = s.orientation === 'portrait';
  wk.dp.title(ctx, s, '一年的雨', 'PHYSICAL DATA · 实体数据', { x: (portrait ? 0.08 : 0.06) * s.W, y: (portrait ? 0.12 : 0.16) * s.H, alpha: wk.seg(t, 1.3, 2.0) });
} });
