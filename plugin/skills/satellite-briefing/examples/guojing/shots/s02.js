// s02 —— 轨道、星下点：一颗卫星沿虚线轨道飞来，星下点轨迹一路画在地面上
wk.shot({ render(ctx, t, s) {
  const { ph } = wk.film.draw(ctx, s, wk.film.cam(s.gt));
  wk.sat.panel(ctx, s, 60 * s.u, 60 * s.u, 'SAT-07 · 示意', [['倾角', '30.0°'], ['高度', '520 km'], ['相位', `${(ph * 360).toFixed(1)}°`]], { alpha: wk.seg(t, 0.4, 1.0) });
} });
