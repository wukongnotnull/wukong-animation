// 全片七滴金属：冒出 → 两滴相融 → 全部汇到中间 → 流成「流动」两个字。位置和大小都是全片时间的函数。
(function () {
  const M = wk.metal, seg = wk.seg, lerp = wk.lerp;
  // [起点 x, y, 半径, 汇聚后的偏移 x, y]（x、y 为画面比例，半径与偏移为 1080p 像素）
  const DROPS = [[0.3, 0.5, 120, -150, -20], [0.53, 0.54, 96, 60, 60], [0.72, 0.3, 84, 150, -50], [0.82, 0.68, 104, 40, -110], [0.16, 0.24, 70, -60, 110], [0.6, 0.8, 78, -30, -10], [0.12, 0.76, 62, 170, 70]];
  function balls(s, t) {
    const u = s.u, W = s.W, H = s.H, pair = seg(t, 3.8, 5.6, 'sineInOut'), gather = seg(t, 8.3, 10.7, 'sineInOut'), melt = seg(t, 11.3, 12.8, 'sineInOut');
    return DROPS.map((d, i) => {
      const born = wk.ease.cubicOut(seg(t, 0.3 + i * 0.3, 1.2 + i * 0.3));
      let x = d[0] * W + Math.sin(t * 0.7 + i * 2.1) * 14 * u, y = d[1] * H + Math.cos(t * 0.6 + i * 1.3) * 12 * u;
      if (i === 0) x = lerp(x, 0.37 * W, pair); if (i === 1) { x = lerp(x, 0.41 * W, pair); y = lerp(y, 0.5 * H, pair); }
      x = lerp(x, 0.5 * W + d[3] * u, gather); y = lerp(y, 0.5 * H + d[4] * u, gather);
      const pulse = 1 + 0.05 * Math.sin(t * 2.4 + i) * gather;
      return [x, y, d[2] * u * born * pulse * (1 - melt)];
    });
  }
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, pair: { cx: 0.385 * s.W, cy: 0.5 * s.H, zoom: 2.1 }, mid: { cx: s.W / 2, cy: s.H / 2, zoom: 1.35 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, u = s.u;
      const mold = M.textMold(s, '流动', { x: s.W / 2, y: 0.46 * s.H, size: 450 * u, tracking: 0.08 });
      M.render(ctx, s, { balls: balls(s, t), t, view: v, mold, moldAmount: seg(t, 11.2, 13.0, 'sineInOut') });
      M.caption(ctx, 'LIQUID  METAL', { x: s.W / 2, y: 0.84 * s.H, size: 34 * u, alpha: seg(t, 13.0, 13.8) * 0.9 });
    },
  };
})();
