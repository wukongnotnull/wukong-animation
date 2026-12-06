// 全片同一个夜：一盏主灯、两盏远灯；转速与烛光用全片时间，跨镜连续。
(function () {
  const Z = wk.zoumadeng;
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        close: { cx: s.W / 2, cy: 0.52 * s.H, zoom: 2.1 },
        mid: { cx: s.W / 2, cy: 0.42 * s.H, zoom: 1.45 },
      };
    },
    blend(a, b, k) {
      return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
    },
    /** light = [主灯, 左远灯, 右远灯] 的亮度 */
    scene(ctx, s, view, light) {
      const u = s.u, gt = s.gt, sway = Math.sin(gt * 1.3);
      Z.night(ctx, s);
      ctx.save();
      Z.view(ctx, s, view);
      Z.lantern(ctx, s, { x: 0.17 * s.W, y: 0.36 * s.H, r: 100 * u, h: 180 * u, rot: 0.5 * gt + 1, light: light[1], flicker: Z.flicker(gt, 3), sway, blur: 5 * u, seed: 5 });
      Z.lantern(ctx, s, { x: 0.84 * s.W, y: 0.4 * s.H, r: 115 * u, h: 205 * u, rot: 0.42 * gt + 2, light: light[2], flicker: Z.flicker(gt, 9), sway, blur: 4 * u, seed: 6 });
      Z.lantern(ctx, s, { x: 0.5 * s.W, y: 0.52 * s.H, r: 235 * u, h: 430 * u, rot: 0.45 * gt, light: light[0], flicker: Z.flicker(gt), sway });
      ctx.restore();
    },
  };
})();
