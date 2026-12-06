// 全片同一张机构图：牙盘 44 齿、飞轮 16 齿；后轮与飞轮同轴。
(function () {
  const M = wk.mech, L = wk.line, P = wk.mech.palette;
  const Z1 = 44, Z2 = 16;
  function geo(s) {
    const u = s.u;
    return { ring: { x: 0.36 * s.W, y: 0.58 * s.H, r: 150 * u }, cog: { x: 0.7 * s.W, y: 0.58 * s.H, r: 150 * u * Z2 / Z1 }, wheelR: 290 * u, crank: 175 * u };
  }
  wk.film = {
    views(s) {
      const g = geo(s);
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, ring: { cx: g.ring.x, cy: g.ring.y, zoom: 1.7 }, chain: { cx: 0.53 * s.W, cy: g.ring.y, zoom: 1.35 } };
    },
    blend: L.blendView,
    /** st: { draw, power, drive, output, turn（牙盘转角）, legend, title, ratio } */
    scene(ctx, s, v, st) {
      const g = geo(s), u = s.u, a1 = st.turn ?? 0, a2 = a1 * (Z1 / Z2);
      M.bg(ctx, s);
      ctx.save();
      L.view(ctx, s, v);
      const d = st.draw ?? 0;
      M.wheel(ctx, { x: g.cog.x, y: g.cog.y, r: g.wheelR, rot: a2, color: P.output, tint: st.output ?? 0, draw: d, u });
      M.chain(ctx, { a: g.ring, b: g.cog, offset: a1 * g.ring.r, color: P.drive, tint: st.drive ?? 0, draw: d, u });
      M.gear(ctx, { ...g.ring, teeth: Z1, rot: a1, color: P.drive, tint: st.drive ?? 0, draw: d, u });
      M.gear(ctx, { ...g.cog, teeth: Z2, rot: a2, color: P.drive, tint: st.drive ?? 0, draw: d, holes: 3, u });
      M.crank(ctx, { x: g.ring.x, y: g.ring.y, len: g.crank, rot: a1 + 0.6, color: P.power, tint: st.power ?? 0, draw: d, u });
      const ks = st.spin ?? 0;
      M.spin(ctx, { x: g.ring.x, y: g.ring.y, r: g.crank + 50 * u, color: P.power, progress: ks, u });
      M.spin(ctx, { x: g.cog.x, y: g.cog.y, r: g.cog.r + 40 * u, color: P.drive, progress: wk.seg(st.ratio ?? 0, 0, 0.6), span: 2.6, u });
      ctx.restore();
      M.text(ctx, '一脚踩下去，轮子转几圈？', { x: 0.06 * s.W, y: 0.1 * s.H, size: 54 * u, weight: '800', progress: st.title ?? 0 });
      M.text(ctx, '牙盘 44 齿 ÷ 飞轮 16 齿 = 踩一圈，后轮转 2.75 圈', { x: 0.06 * s.W, y: 0.17 * s.H, size: 28 * u, color: P.drive, progress: st.ratio ?? 0 });
      M.legend(ctx, { x: 0.78 * s.W, y: 0.12 * s.H, rows: [[P.power, '动力', '踏板 · 曲柄'], [P.drive, '传动', '牙盘 · 链条 · 飞轮'], [P.output, '输出', '后轮']], progress: st.legend ?? 0, u });
    },
  };
})();
