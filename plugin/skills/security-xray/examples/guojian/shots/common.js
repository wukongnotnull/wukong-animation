// 全片一只行李箱：随传送带扫进 → 看内容 → 一瓶水被圈出 → 取出后复检通过。
(function () {
  const X = wk.xray, seg = wk.seg, lerp = wk.lerp;
  const BW = 1180, BH = 640;
  function bagAt(s, t) {
    const enter = seg(t, 0.2, 3.0, 'sineOut');
    return { x: lerp(1.45 * s.W, 0.47 * s.W, enter), y: 0.52 * s.H };
  }
  wk.film = {
    bagAt, BW, BH,
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.56 * s.W, cy: 0.46 * s.H, zoom: 1.6 }, bottle: { cx: 0.33 * s.W, cy: 0.47 * s.H, zoom: 2.3 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v, st = {}) {
      const t = s.gt, u = s.u, L = X.layers(s), b = bagAt(s, t);
      let items;
      X.with(L, (g) => { g.translate(s.W / 2, s.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy); }, () => {
        X.belt(L, s, b.y + BH * u / 2 + 10 * u, (1.45 * s.W - b.x));
        X.with(L, (g) => g.translate(b.x, b.y), () => { items = X.suitcase(L, BW * u, BH * u, u, { bottle: st.bottle ?? 1 }); });
      });
      // 扫描线：箱子从右边进来，扫描线在画面右侧；已经越过它的部分才显示
      const scanX = Math.min(1, ((0.86 * s.W - v.cx) * v.zoom + s.W / 2) / s.W);
      X.render(ctx, s, L, { scan: t < 3.2 ? scanX : 1, t });
      const toS = (p) => [((b.x + p[0]) - v.cx) * v.zoom + s.W / 2, ((b.y + p[1]) - v.cy) * v.zoom + s.H / 2];
      if (st.alert) { const [x, y] = toS(items.bottle); X.alert(ctx, s, x, y, 140 * u * v.zoom, 300 * u * v.zoom, '液体 · 请取出', st.alert); }
      X.ui(ctx, s, { bag: st.bag || 'BAG 0127', status: st.status || 'SCANNING …', time: `08:42:${String(10 + Math.floor(t)).padStart(2, '0')}`, tool: st.tool ?? 0 });
    },
  };
})();
