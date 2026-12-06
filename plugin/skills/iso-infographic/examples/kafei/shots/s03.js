// s03 —— 路径、货车、建筑、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.road, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { tiles: 1, title: 1, trees: 1, roast: 1, route: wk.seg(t, 0.0, 1.0), truck: wk.seg(t, 0.6, s.cueIn('到店'), 'sineInOut'), cafe: wk.seg(t, 1.6, 2.6) });
  },
});
