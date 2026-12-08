// s02 —— 灯箱、胶片条、放大镜
wk.shot({
  render(ctx, t, s) {
    const f13 = wk.film.frameAt(s, 1, 1), f17 = wk.film.frame17(s);
    // 放大镜从印样上滑到胶片上，沿着片子一格格移过去，停在第 17 格
    const k1 = wk.seg(t, 0, 0.9, 'sineInOut'), k2 = wk.seg(t, 0.9, 3.0, 'sineInOut');
    const lx = wk.lerp(wk.lerp(0.86 * s.W, f13.x, k1), f17.x, k2), ly = wk.lerp(wk.lerp(0.83 * s.H, f13.y, k1), f17.y, k2);
    wk.film.scene(ctx, s, wk.film.camera(s, s.gt), { lx, ly });
    wk.lighttable.finish(ctx, s);
  },
});
