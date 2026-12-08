// 全片同一张等距信息图：咖啡园 → 烘焙坊 → 货运 → 咖啡馆。
(function () {
  const I = wk.isoinfo, L = wk.line, P = wk.isoinfo.palette;
  // 路线只走建筑朝向观众的一侧（前面或右边），货车不会被楼挡住，也不会画到屋顶上
  const ROUTE = [[3.6, 4.2], [8.2, 4.2], [8.2, 6.0], [12.0, 6.0], [12.0, 10.15], [10.6, 10.15]];
  wk.film = {
    ROUTE,
    cam(s) { return L.iso({ ox: 0.5 * s.W, oy: 0.07 * s.H, k: 76 * s.u }); },
    views(s) {
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, farm: { cx: 0.42 * s.W, cy: 0.36 * s.H, zoom: 1.5 }, road: { cx: 0.6 * s.W, cy: 0.64 * s.H, zoom: 1.3 } };
    },
    blend: L.blendView,
    /** st: { tiles, trees, roast, cafe, route, truck, badges, title } */
    scene(ctx, s, v, st) {
      const u = s.u, Pj = wk.film.cam(s);
      I.bg(ctx, s);
      ctx.save();
      L.view(ctx, s, v);
      const tiles = [{ x: 0, y: 1, w: 4, d: 4, color: '#D9E7C8' }, { x: 5, y: 1, w: 3.5, d: 3.5, color: P.tile }, { x: 5.2, y: 5, w: 7.3, d: 2, color: '#E6E0D2' }, { x: 9, y: 7.4, w: 3.6, d: 3.4, color: '#F0DCCB' }];
      tiles.forEach((t, i) => I.tile(ctx, Pj, { ...t, u, grow: wk.stagger(st.tiles ?? 0, i, 4, 0, 1, 0.5) }));
      I.route(ctx, Pj, ROUTE, { u, progress: st.route ?? 0 });
      [[0.8, 1.8], [2.0, 1.6], [3.2, 2.0], [0.9, 3.2], [2.2, 3.6], [3.3, 3.5], [1.2, 4.6], [2.6, 4.7]].forEach(([x, y], i) => I.tree(ctx, Pj, { x, y, z: 0.15, h: 0.9, color: i % 3 ? P.green : '#5E9E66', grow: wk.stagger(st.trees ?? 0, i, 8, 0, 1, 0.6), u }));
      I.building(ctx, Pj, { x: 5.6, y: 1.6, z: 0.15, w: 2.3, d: 2.2, h: 1.8, color: P.brown, roof: P.red, chimney: true, grow: st.roast ?? 0, u });
      if ((st.roast ?? 0) >= 1) I.smoke(ctx, Pj(7.35, 2.0, 0.15 + 1.8 + 0.12 + 0.8), { t: s.gt, size: 16 * u });
      I.building(ctx, Pj, { x: 9.2, y: 7.7, z: 0.15, w: 2.2, d: 1.8, h: 1.4, color: P.blue, roof: P.yellow, grow: st.cafe ?? 0, u });
      if ((st.truck ?? 0) > 0) { const a = I.along(ROUTE, st.truck); I.truck(ctx, Pj, { ...a, u }); }
      const kb = st.badges ?? 0;
      I.badge(ctx, Pj(2, 3, 1.6), { num: 1, title: '种植', text: '高海拔咖啡园采摘鲜果', color: P.green, side: 'right', lift: 60, progress: wk.stagger(kb, 0, 4, 0, 1, 0.4), u });
      I.badge(ctx, Pj(6.7, 2.7, 2.2), { num: 2, title: '烘焙', text: '生豆在 200℃ 下烘焙', color: P.red, side: 'right', lift: 110, progress: wk.stagger(kb, 1, 4, 0, 1, 0.4), u });
      I.badge(ctx, Pj(10.2, 6.0, 0.6), { num: 3, title: '运输', text: '密封包装后送往城市', color: P.yellow, side: 'right', lift: 70, progress: wk.stagger(kb, 2, 4, 0, 1, 0.4), u });
      I.badge(ctx, Pj(10.3, 8.6, 1.6), { num: 4, title: '冲煮', text: '咖啡师磨豆、萃取、出杯', color: P.blue, side: 'left', progress: wk.stagger(kb, 3, 4, 0, 1, 0.4), u });
      ctx.restore();
      I.title(ctx, '一杯咖啡的旅程', '从一颗果实到你手中', { x: 0.06 * s.W, y: 0.11 * s.H, size: 58 * u, progress: st.title ?? 0 });
    },
  };
})();
