// 全片的版面与取景：同一扇窗上的几张剪纸。
(function () {
  wk.film = {
    layout(s) {
      const W = s.W, H = s.H, u = s.u;
      return {
        rosette: { x: 0.5 * W, y: 0.47 * H, r: 330 * u },
        bigFish: { x: 0.5 * W, y: 0.5 * H, size: 300 * u },
        fishL: { x: 0.19 * W, y: 0.5 * H, size: 165 * u, flip: true },
        fishR: { x: 0.81 * W, y: 0.5 * H, size: 165 * u },
        fu: { x: 0.5 * W, y: 0.44 * H, size: 360 * u },
        title: { x: 0.5 * W, y: 0.85 * H, size: 104 * u },
      };
    },
    blend(a, b, k) {
      return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
    },
    /** 两条鱼：k 0→1 从画外游进来，spread 0→1 从相对（中间）散到两侧；身子轻轻摆 */
    pairFish(ctx, s, k, t, spread = 1) {
      const L = wk.film.layout(s), J = wk.jianzhi;
      const e = wk.ease.cubicOut(k);
      for (const [f, dir] of [[L.fishL, -1], [L.fishR, 1]]) {
        const x = wk.lerp(0.5 + dir * 0.17, f.x / s.W, wk.ease.sineInOut(spread)) * s.W + dir * (1 - e) * 0.5 * s.W;
        const y = f.y + Math.sin(t * 2.2 + dir) * 8 * s.u;
        J.fish(ctx, s, { ...f, x, y, angle: Math.sin(t * 2.2 + dir) * 0.05 * dir, lift: 0.8 });
      }
    },
  };
})();
