// 全片一个影棚：四个球落下 → 两个相融 → 汇成一团并长出圆环、方块 → 绕转、整体呼吸起伏。
(function () {
  const R = wk.ray, seg = wk.seg, lerp = wk.lerp, ease = wk.ease;
  const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  function scene(t) {
    const fall = (i) => { const k = seg(t, 0.3 + i * 0.45, 1.2 + i * 0.45); return k <= 0 ? 6 : lerp(5, 0, ease.quadIn(Math.min(1, k * 1.15))) + (k > 0.87 ? Math.sin((k - 0.87) / 0.13 * Math.PI) * 0.18 : 0); };
    const pair = ease.sineInOut(seg(t, 4.0, 6.6)), gather = ease.sineInOut(seg(t, 7.6, 10.4)), breathe = Math.sin(t * 1.6) * 0.06 * seg(t, 10.5, 11.5);
    const home = [[-1.6, 0.0, 0.3, 0.62], [-0.2, 0.0, -0.4, 0.52], [1.4, 0.0, 0.5, 0.56], [0.4, 0.0, 1.5, 0.42]];
    const spheres = home.map((h, i) => {
      let p = [h[0], h[2]];
      if (i === 0) p = [lerp(h[0], -1.0, pair), lerp(h[2], 0.0, pair)];
      if (i === 1) p = [lerp(h[0], -0.25, pair), lerp(h[2], -0.1, pair)];
      p = [lerp(p[0], [-0.55, 0.15, 0.55, 0.05][i], gather), lerp(p[1], [0.05, -0.25, 0.25, 0.45][i], gather)];
      const r = h[3] * (1 - 0.25 * gather) * (1 + breathe * (i % 2 ? 1 : -1));
      return [p[0], -1 + r + fall(i) + Math.sin(t * 1.6 + i) * 0.05 * gather, p[1], r];
    });
    const g0 = seg(t, 8.6, 9.8), grow = 1 + 2.7 * Math.pow(g0 - 1, 3) + 1.7 * Math.pow(g0 - 1, 2);
    const torus = { pos: [lerp(0.2, 0.15, gather), lerp(-0.6, 0.55, gather) + breathe, -0.05], R: 0.62 * grow, r: 0.16 * grow, rx: 1.2 + t * 0.3, rz: 0.3 * Math.sin(t * 0.7) };
    const box = { pos: [lerp(1.8, 1.25, gather), -1 + 0.38 * Math.min(1, grow) + 0.02, lerp(-0.6, -0.5, gather)], size: 0.36 * Math.min(1, grow), ry: t * 0.4, rz: 0 };
    return { spheres, torus, box, blend: lerp(0.22, 0.5, seg(t, 4.0, 10.0)) };
  }
  wk.film = {
    cams(t) {
      return {
        full: { cam: R.orbit([0, -0.2, 0], -0.25, 7.2, 2.4), look: [0, -0.3, 0], fov: 1.8 },
        pair: { cam: R.orbit([-0.6, -0.4, 0], -0.4, 3.4, 0.9), look: [-0.6, -0.5, 0], fov: 1.8 },
        mid: { cam: R.orbit([0.2, -0.2, 0], 0.2, 5.0, 1.6), look: [0.2, -0.3, 0], fov: 1.8 },
        end: { cam: R.orbit([0.2, -0.2, 0], lerp(0.2, 1.4, seg(t, 11, 15, 'sineInOut')), 5.6, 1.9), look: [0.2, -0.05, 0], fov: 1.8 },
      };
    },
    blend(a, b, k) { return { cam: L3(a.cam, b.cam, k), look: L3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) }; },
    scene(ctx, s, c) { R.render(ctx, s, { ...scene(s.gt), ...c }); },
  };
})();
