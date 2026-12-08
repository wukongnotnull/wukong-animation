// 全片同一片夜海：灯塔在右，小船从左向右驶近。灰度作画，最后 1-bit 抖动。
(function () {
  const O = wk.onebit, X = wk.px;
  const SEA = 112; // 海平线
  wk.film = {
    SEA,
    draw(s, o) {
      const buf = X.buffer(O.W, O.H, '#000'), g = buf.ctx;
      // 推拉在灰度阶段做（抖动网格固定在屏幕上，推拉时点阵不闪）
      const v = o.view;
      if (v) { g.translate(O.W / 2, O.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy); }
      const dawn = o.dawn ?? 0;
      // 月夜的天不是纯黑：高处 0.1、海平线 0.36，点阵才撒得开
      O.gradient(g, 0, 0, O.W, SEA, 0.1 + 0.42 * dawn, 0.36 + 0.36 * dawn);
      O.clouds(g, s.gt, 52, 96, 0.55 + 0.3 * dawn, 0.55);
      O.stars(g, s.gt, 40, 62, 1 - dawn);
      O.glow(g, 72, 36, 40, 0.95, 0.6 * (1 - dawn));
      g.fillStyle = O.gray(0.97); g.beginPath(); g.arc(72, 36, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = O.gray(0.16 + 0.42 * dawn); g.beginPath(); g.arc(76.5, 33.5, 7.5, 0, Math.PI * 2); g.fill();
      O.sea(g, SEA, s.gt * 1.2, 0.2 + 0.28 * dawn);
      O.hills(g, SEA);
      O.shimmer(g, 72, SEA, O.H, s.gt, 0.95, 0.9 * (1 - dawn));
      O.rock(g, 256, 118, 54, 16);
      O.lighthouse(g, 256, 106, 52, o.beam ?? 0, o.beamOn ?? 0);
      const bx = o.boatX ?? 96, by = 136 + Math.sin(s.gt * 1.6) * 1.5;
      O.shimmer(g, bx - 8, by + 4, by + 20, s.gt + 2, 0.9, 0.7 * (o.lantern ?? 1));
      O.boat(g, bx, by, 13, Math.sin(s.gt * 1.6 + 0.8) * 0.08, o.lantern ?? 1);
      if ((o.title ?? 0) > 0) {
        // 片名：白字四周垫一圈黑，压在点阵天空上也读得清
        const n = Math.ceil(2 * o.title);
        for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1], [-2, -2], [2, 2], [-2, 2], [2, -2]]) X.cjk(g, '夜航', 160 + dx, 50 + dy, { size: 32, color: '#000000', align: 'center', count: n });
        X.cjk(g, '夜航', 160, 50, { size: 32, color: '#ffffff', align: 'center', count: n });
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      return buf;
    },
  };
})();
