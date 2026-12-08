// 全片一间厨房：机位每镜固定，镜头之间硬切；角色只换手、嘴、眼，姿势直接跳变（M.key），抖动与蒸汽按一拍二、一拍三取帧。
(function () {
  const M = wk.midcentury;
  /** 场景几何：咖啡机放在回旋镖台面上，人按按钮时手正好够到。 */
  function layout(s) {
    const W = s.W, H = s.H, Sm = 0.34 * H, mx = 0.66 * W, my = 0.6 * H - 0.012 * H, floor = 0.83 * H + 0.012 * H;
    const button = [mx - 0.235 * Sm, my - 0.6 * Sm], S = (floor - button[1]) / 0.7;
    return { Sm, mx, my, floor, S, x: button[0] - 0.56 * S };
  }
  wk.film = {
    layout,
    views(s) {
      const g = layout(s);
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        mid: { cx: (g.x + g.mx) / 2, cy: 0.5 * s.H, zoom: 1.55 },
        close: { cx: g.mx + 0.06 * g.Sm, cy: g.my - 0.24 * g.Sm, zoom: 3.1 },
      };
    },
    /** st: { pose, mouth, eyes, tilt, cup, press, shake, gauge, steam, drip, level, cupOnTray, flash, radiant, title } */
    scene(ctx, s, v, st) {
      const u = s.u, g = layout(s), t = s.gt;
      ctx.save();
      M.view(ctx, s, v);
      M.kitchen(ctx, { W: s.W, H: s.H, u, t });
      if (st.radiant) M.radiant(ctx, g.x + 0.05 * g.S, g.floor - 0.8 * g.S, 0.42 * s.H, { u, rot: M.hold(t, 10) * 0.25, rays: 18 });
      const m = M.machine(ctx, { x: g.mx, y: g.my, S: g.Sm, u, t, shake: st.shake, pressed: st.press, gauge: st.gauge, steam: st.steam });
      if (st.cupOnTray) {
        const cS = 0.18 * g.Sm;
        M.drips(ctx, { from: m.spout, to: m.tray[1] - 0.8 * cS, r: 0.016 * g.Sm, k: st.drip, t, u });
        M.cup(ctx, { x: m.tray[0], y: m.tray[1], S: cS, level: st.level, steam: st.cupSteam, t, u });
      }
      M.man(ctx, { x: g.x, ground: g.floor, S: g.S, pose: st.pose, mouth: st.mouth, eyes: st.eyes, tilt: st.tilt, cup: st.cup, u });
      if (st.flash) M.flash(ctx, m.tray[0] + 0.3 * g.Sm, m.tray[1] - 0.28 * g.Sm, 0.12 * g.Sm, st.flash, { u, rot: M.hold(t, 10) * 0.4 });
      if (st.sparkle) [[-0.32, -1.05, 1], [0.38, -1.12, 0.8], [0.42, -0.62, 0.7]].forEach(([dx, dy, k], i) => { if (st.sparkle > i * 0.25) M.star(ctx, g.x + dx * g.S, g.floor + dy * g.S, 0.05 * g.S * k, { u, fill: i % 2 ? M.palette.tomato : M.palette.mustard, lw: 3 * u }); });
      if (st.title) M.title(ctx, '早上的咖啡机', { x: 0.1 * s.W, y: 0.11 * s.H, size: 88 * u, u, k: st.title });
      ctx.restore();
      M.finish(ctx, s);
    },
  };
})();
