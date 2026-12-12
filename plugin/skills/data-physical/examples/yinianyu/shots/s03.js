// s03 —— 峰值、纸签：七月最高，柱子变成橙色，挂上纸签
wk.shot({ render(ctx, t, s) {
  const F = wk.film, st = F.draw(ctx, s, F.cam(s.gt));
  wk.dp.tag(ctx, s, wk.three.project(st.cam, F.top(F.PEAK), s), '312', 'mm · 7月（示意）', { alpha: wk.seg(t, 1.3, 1.8), dx: -120, dy: -70 });
} });
