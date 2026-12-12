// s03 —— 目标区、扫描框、读数：推到目标区，扫描框锁定，读数跳动
wk.shot({ render(ctx, t, s) {
  const { tp } = wk.film.draw(ctx, s, wk.film.cam(s.gt)), S = wk.sat, seg = wk.seg;
  S.target(ctx, s, tp, s.gt, { label: 'AREA-3', alpha: seg(t, 0.3, 0.8) });
  if (tp.visible) S.scan(ctx, s, tp, s.gt, { size: 220, alpha: seg(t, 1.0, 1.5) });
  const n = Math.floor(s.gt * 12);
  S.panel(ctx, s, s.W - 60 * s.u, 60 * s.u, 'TARGET LOCK', [['距离', `${(612 - Math.min(90, n * 2.2)).toFixed(0)} km`], ['状态', t > 1.6 ? '已锁定' : '搜索中']], { alpha: seg(t, 0.8, 1.3), align: 'right' });
} });
