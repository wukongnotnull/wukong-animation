// s04 —— 拉回全景：那瓶水被取出（淡去），复检通过，片名
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s), out = wk.seg(t, 0.1, 0.9, 'sineInOut');
    F.scene(ctx, s, F.blend(V.bottle, V.full, wk.seg(t, 0.8, 3.2, 'sineInOut')), { bottle: 1 - out, status: out >= 1 ? '✓ 复检通过' : '⚠ 发现液体', alert: 1 - out });
    const u = s.u;
    wk.xray.title(ctx, '安检 X 光', { x: 70 * u, y: 0.875 * s.H - 6 * u, size: 50 * u, alpha: wk.seg(t, 2.8, 3.5) });
    wk.xray.title(ctx, '有机物橙 · 混合物绿 · 金属蓝', { x: 70 * u, y: 0.875 * s.H + 40 * u, size: 24 * u, weight: '500', color: wk.xray.palette.uiDim, alpha: wk.seg(t, 3.0, 3.7) });
  },
});
