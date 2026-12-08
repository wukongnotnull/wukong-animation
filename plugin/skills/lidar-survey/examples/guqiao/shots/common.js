// 全片一座石拱桥与两岸：扫描仪从岸边一圈圈扫出场景 → 推到桥 → 绕到侧面测量 → 升高俯瞰。
(function () {
  const L = wk.lidar, seg = wk.seg, lerp = wk.lerp;
  let CLOUD = null;
  function build() {
    if (CLOUD) return CLOUD;
    const C = L.cloud(), rng = wk.rng(2026);
    const ground = (x, z) => { const ax = Math.abs(x + 1.5 * Math.sin(z * 0.12)); const bank = ax < 7 ? -3 : ax < 11 ? -3 + (ax - 7) * 0.75 : 0; return bank + 0.4 * Math.sin(x * 0.3 + z * 0.2) + 0.3 * Math.cos(z * 0.37); };
    // 地形（河面上几乎没有回波）
    L.surface(C, rng, 26000, (a, b) => { const x = -32 + a * 64, z = -26 + b * 52, y = ground(x, z); return y > -2.9 ? [x, y, z] : null; });
    L.surface(C, rng, 900, (a, b) => { const x = -8 + a * 16, z = -26 + b * 52; return Math.abs(x + 1.5 * Math.sin(z * 0.12)) < 7 ? [x, -3.05, z] : null; }, 1);
    // 桥：桥面、两侧立面（拱券下方挖空）、拱腹、栏板
    const R = 9, top = 2.2, under = (x) => (Math.abs(x) < R ? -3 + 5.2 * Math.sqrt(1 - (x / R) ** 2) : -3 + 0.6), hw = 2.2;
    L.surface(C, rng, 2600, (a, b) => [-15 + a * 30, top + 0.3 * Math.cos(((-15 + a * 30) / 15) * 1.2) - 0.3, -hw + b * 2 * hw]);
    for (const zs of [-hw, hw]) L.surface(C, rng, 3200, (a, b) => { const x = -15 + a * 30, yb = Math.max(under(x), ground(x, zs)), yt = top + 0.3 * Math.cos((x / 15) * 1.2) - 0.3; return yb < yt ? [x, yb + b * (yt - yb), zs] : null; });
    L.surface(C, rng, 1600, (a, b) => { const x = -R + a * 2 * R; return [x, under(x), -hw + b * 2 * hw]; });
    for (const zs of [-hw, hw]) L.surface(C, rng, 900, (a, b) => { const x = -15 + a * 30, y0 = top + 0.3 * Math.cos((x / 15) * 1.2) - 0.3; return [x, y0 + b * 0.9, zs]; });
    // 树
    for (const [x, z, h, r] of [[-18, -9, 6.5, 2.8], [-21, 6, 7.5, 3.2], [-14, 14, 5.8, 2.6], [17, -12, 7, 3], [20, 3, 6.2, 2.7], [15, 13, 7.8, 3.3], [-26, -18, 6, 2.6], [25, 18, 6.6, 2.8]]) L.tree(C, rng, x, z, ground(x, z), h, r);
    return (CLOUD = C.done());
  }
  const ORIGIN = [-17, 0.4, 7];
  wk.film = {
    ORIGIN,
    cams(t) {
      return {
        wide: { look: [-6, -1, 2], angle: -0.9, elev: 0.42, dist: 42 },
        bridge: { look: [-1, -0.5, 0], angle: -0.55, elev: 0.3, dist: 30 },
        side: { look: [0, -0.5, 0], angle: lerp(-0.15, 0.12, seg(t, 7.5, 11, 'sineInOut')), elev: 0.08, dist: 27 },
        top: { look: [0, -1, 0], angle: lerp(0.3, 0.75, seg(t, 11, 15, 'sineInOut')), elev: 0.82, dist: 52 },
      };
    },
    blend(a, b, k) { return { look: a.look.map((v, i) => lerp(v, b.look[i], k)), angle: lerp(a.angle, b.angle, k), elev: lerp(a.elev, b.elev, k), dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), k)) }; },
    scene(ctx, s, c, st = {}) {
      const t = s.gt, C = build(), cam = L.camera(c.look, c.angle, c.elev, c.dist);
      ctx.fillStyle = L.palette.bg; ctx.fillRect(0, 0, s.W, s.H);
      const reach = lerp(0, 62, seg(t, 0.3, 9.0, 'sineIn'));
      const shown = L.draw(ctx, s, C, { cam, hmin: -3.5, hmax: 8, origin: ORIGIN, reach: t > 9 ? Infinity : reach, front: 1.6 });
      L.scanner(ctx, s, cam, ORIGIN, t);
      if (st.measure) {
        L.measure(ctx, s, cam, [-9, -3, 2.6], [9, -3, 2.6], '跨度 18.0 m', st.measure[0]);
        L.measure(ctx, s, cam, [0, -3, 2.6], [0, 2.2, 2.6], '拱高 5.2 m', st.measure[1]);
      }
      const total = Math.round(Math.min(1, reach / 62) * 1284503);
      L.hud(ctx, s, { title: 'LIDAR SURVEY  ·  STONE BRIDGE 01', points: t > 9 ? 1284503 : total, mode: 'COLOR BY ELEVATION', hmin: -3.5, hmax: 8, alpha: seg(t, 0.2, 0.9) });
      void shown;
    },
  };
})();
