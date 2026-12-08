// 全片一场戏：草坡、围巾少女、纸飞机。
(function () {
  const C = wk.cel, seg = wk.seg, lerp = wk.lerp;
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.4 * s.W, cy: 0.57 * s.H, zoom: 1.85 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const W = s.W, H = s.H, u = s.u, t = s.gt, top = 0.62 * H;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      C.sky(ctx, s, t);
      C.hill(ctx, s, t, top);
      const arm = seg(t, 4.8, 5.5, 'sineInOut') * (1 - seg(t, 6.2, 7.0, 'sineInOut')) + seg(t, 11.4, 11.9, 'sineInOut') * (0.8 + 0.2 * Math.sin(t * 8));
      const g = C.girl(ctx, { x: 0.36 * W, ground: C.hillY(s, top, 0.36 * W) + 6 * u, H: 400 * u, t, arm, blink: seg(t, 2.0, 2.1) * (1 - seg(t, 2.15, 2.3)), u });
      // 纸飞机：先在手里，掷出后飞向右上；最后一镜从坡上空飞向远处
      if (t > 3.6 && t < 5.6) C.plane(ctx, g.hand[0] + 14 * u, g.hand[1] - 10 * u, 34 * u, -0.5, u);
      else if (t >= 5.6 && t < 7.6) { const k = seg(t, 5.6, 7.6, 'quadOut'); C.plane(ctx, lerp(g.hand[0], 1.15 * W, k), lerp(g.hand[1], 0.18 * H, k) - Math.sin(k * Math.PI) * 60 * u, 34 * u, -0.45 + Math.sin(k * 9) * 0.08, u); }
      else if (t >= 10.6) { const k = seg(t, 10.6, 14.8); C.plane(ctx, lerp(0.42 * W, 0.92 * W, k), lerp(0.36 * H, 0.14 * H, k) + Math.sin(k * 12) * 14 * u, lerp(44, 12, k) * u, -0.25 + Math.sin(k * 12) * 0.1, u); }
      ctx.restore();
    },
  };
})();
