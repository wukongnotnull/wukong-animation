// 全片一张示意地图：三块陆地、三座虚构的城（青港 → 云岭 → 白沙），两段航线。取景是全片时间的函数。
(function () {
  const M = wk.mr, D = wk.d3, seg = wk.seg, lerp = wk.lerp;
  const LAND = D.land({ seed: 67, lon: [95, 140], lat: [8, 42], n: 4, size: 7.5 });
  const CITIES = [['青港', [102, 30], 'QINGGANG', -1], ['云岭', [118, 34], 'YUNLING', 1], ['白沙', [128, 18], 'BAISHA', 1]];
  const LEG = [[0, 1, 4.4, 7.2], [1, 2, 8.4, 11.2]];
  const V = { full: { center: [116, 26], zoom: 1.15 }, leg1: { center: [110, 31], zoom: 1.9 } };
  const mix = (a, b, k) => ({ center: [lerp(a.center[0], b.center[0], k), lerp(a.center[1], b.center[1], k)], zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
  wk.film = {
    view(gt) {
      // 第二段：镜头紧跟飞机（中心沿大圆弧走）
      const f = D.lib().geoInterpolate(CITIES[1][1], CITIES[2][1]), follow = { center: f(seg(gt, 8.4, 11.2, 'sineInOut')), zoom: 2.8 };
      return mix(mix(mix(V.full, V.leg1, seg(gt, 3.0, 4.6, 'sineInOut')), follow, seg(gt, 7.2, 8.8, 'sineInOut')), { ...V.full, zoom: 1.2 }, seg(gt, 11.0, 13.0, 'sineInOut'));
    },
    draw(ctx, s) {
      const t = s.gt, view = this.view(t), portrait = s.orientation === 'portrait';
      const proj = M.projection(s, portrait ? { ...view, zoom: view.zoom * 0.62 } : view);
      M.map(ctx, s, proj, LAND, { k: seg(t, 0, 1.0) });
      let km = 0;
      LEG.forEach(([a, b, t0, t1]) => {
        const k = seg(t, t0, t1, 'sineInOut'), A = CITIES[a][1], B = CITIES[b][1];
        if (t > t0 - 0.6) M.route(ctx, s, M.arc(proj, A, B), k, { ghost: true });
        km += M.km(A, B) * k;
      });
      CITIES.forEach(([n, ll, en, side], i) => M.city(ctx, s, proj(ll), n, { k: seg(t, 0.8 + i * 0.3, 1.3 + i * 0.3), t, side, sub: en }));
      M.sample(ctx, s);
      return { km, proj };
    },
    CITIES, LEG,
  };
})();
