// 全片一颗宝石：亮起 → 特写 → 变色（钻石 → 蓝宝石 → 红宝石 → 钻石）→ 片名。
(function () {
  const G = wk.gem, P = wk.gem.palette, seg = wk.seg, lerp = wk.lerp;
  const mixHex = (a, b, k) => { const A = wk.gl.color(a), B = wk.gl.color(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k) * 255).toString(16).padStart(2, '0')).join(''); };
  function tint(t) {
    let c = P.diamond;
    c = mixHex(c, P.sapphire, seg(t, 7.6, 8.6, 'sineInOut'));
    c = mixHex(c, P.ruby, seg(t, 9.4, 10.4, 'sineInOut'));
    c = mixHex(c, P.diamond, seg(t, 11.2, 12.2, 'sineInOut'));
    return c;
  }
  wk.film = {
    scene(ctx, s, cam) {
      const t = s.gt, u = s.u, on = seg(t, 0.1, 1.6, 'sineInOut');
      G.render(ctx, s, { yaw: t * 0.32, tilt: cam.tilt, dist: cam.dist, tint: tint(t), light: t * 0.25 - 2.2 * (1 - on), t });
      if (on < 1) { ctx.fillStyle = `rgba(0,0,0,${0.9 * (1 - on)})`; ctx.fillRect(0, 0, s.W, s.H); }
      const R = 360 * u * 4.6 / cam.dist;
      G.glints(ctx, s.W / 2, s.H / 2 - 90 * u * 4.6 / cam.dist, R * 0.8, t, { n: 7, size: 120 * u * Math.sqrt(4.6 / cam.dist), k: on, seed: 5 });
    },
    cams: { full: { dist: 5.6, tilt: 0.35 }, near: { dist: 3.0, tilt: 0.75 }, mid: { dist: 4.4, tilt: 0.45 } },
    blend(a, b, k) { return { dist: lerp(a.dist, b.dist, k), tilt: lerp(a.tilt, b.tilt, k) }; },
  };
})();
