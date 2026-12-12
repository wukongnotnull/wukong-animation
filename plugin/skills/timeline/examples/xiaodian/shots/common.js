// 全片一条虚构小店的时间轴：1995 → 2025，五件事。世界 x 按年份排开，取景沿时间推移。
(function () {
  const L = wk.tl, seg = wk.seg, lerp = wk.lerp;
  const EVENTS = [
    { year: 1995, title: '巷口开张', note: '一间十平米的杂货铺', icon: L.icons.shop, at: 4.2 },
    { year: 2003, title: '第二家店', note: '开到了河对岸', icon: L.icons.two, at: 5.6, side: -1 },
    { year: 2010, title: '有了网店', note: '老顾客在手机上下单', icon: L.icons.phone, at: 8.2 },
    { year: 2018, title: '重新装修', note: '留下了老柜台', icon: L.icons.tool, at: 9.8, side: -1 },
    { year: 2025, title: '三十周年', note: '谢谢每一位街坊', icon: L.icons.cake, at: 11.8, hi: true },
  ];
  wk.film = {
    scale(s) { return wk.d3.lib().scaleLinear([1993, 2027], [0, 3400 * s.u]); },
    view(s, gt) {
      const sc = this.scale(s), portrait = s.orientation === 'portrait', fit = Math.max(portrait ? 0.3 : 0.5, (s.W * 0.92) / (3400 * s.u));
      const full = { cx: sc(2010), zoom: fit }, mid = { cx: sc(1999), zoom: portrait ? 0.55 : 0.85 }, near = { cx: sc(lerp(2010, 2018, seg(gt, 8.0, 11.2, 'sineInOut'))), zoom: portrait ? 0.7 : 1.1 };
      const mix = (a, b, k) => ({ cx: lerp(a.cx, b.cx, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
      return mix(mix(mix(full, mid, seg(gt, 2.8, 4.4, 'sineInOut')), near, seg(gt, 6.8, 8.6, 'sineInOut')), full, seg(gt, 11.4, 13.4, 'sineInOut'));
    },
    draw(ctx, s) {
      const t = s.gt, sc = this.scale(s), V = L.view(s, this.view(s, t));
      L.paper(ctx, s);
      const view = this.view(s, t);
      L.watermark(ctx, s, sc.invert(view.cx), { alpha: seg(t, 3.0, 4.2) * (1 - seg(t, 11.4, 12.6)) });
      L.axis(ctx, s, V, sc, [1995, 2000, 2005, 2010, 2015, 2020, 2025], seg(t, 0.3, 3.0, 'sineInOut'));
      EVENTS.forEach((ev, i) => L.event(ctx, s, V, sc(ev.year), ev, seg(t, ev.at, ev.at + 0.6), { side: ev.side || 1, hi: !!ev.hi }));
      L.sample(ctx, s);
      return { V, sc };
    },
  };
})();
