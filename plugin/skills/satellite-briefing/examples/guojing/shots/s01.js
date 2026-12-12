// s01 —— 地球、经纬网：深色大屏上一颗转动的地球，经纬网与海岸线发着青光
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  wk.sat.panel(ctx, s, 60 * s.u, 60 * s.u, 'GLOBAL VIEW', [['自转', '0.030 rad/s'], ['时间', `0${Math.floor(s.gt)}:4${Math.floor(s.gt * 7) % 10} UTC`]], { alpha: wk.seg(t, 0.5, 1.2) });
} });
