// 全片同一片夜海：灯塔在右，小船从左向右驶近。灰度作画，最后 1-bit 抖动。
(function () {
  const O = wk.onebit, X = wk.px;
  wk.film = {
    draw(s, o) {
      const buf = X.buffer(O.W, O.H, '#000'), g = buf.ctx;
      // 推拉在灰度阶段做（抖动网格固定在屏幕上，推拉时点阵不闪）
      const v = o.view;
      if (v) { g.translate(O.W / 2, O.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy); }
      const dawn = o.dawn ?? 0;
      O.gradient(g, 0, 0, O.W, 140, 0.0 + 0.5 * dawn, 0.12 + 0.55 * dawn);
      O.stars(g, s.gt, 60, 110);
      O.glow(g, 90, 45, 40, 0.9, 0.5 * (1 - dawn));
      g.fillStyle = O.gray(0.95); g.beginPath(); g.arc(90, 45, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = O.gray(0.05 + 0.45 * dawn); g.beginPath(); g.arc(94, 42, 8, 0, Math.PI * 2); g.fill();
      O.sea(g, 140, s.gt * 1.2, 0.1 + 0.32 * dawn);
      O.rock(g, 320, 146, 60, 18);
      O.lighthouse(g, 320, 132, 62, o.beam ?? 0, o.beamOn ?? 0);
      const bx = o.boatX ?? 120, by = 168 + Math.sin(s.gt * 1.6) * 1.5;
      O.boat(g, bx, by, 16, Math.sin(s.gt * 1.6 + 0.8) * 0.08, o.lantern ?? 1);
      if ((o.title ?? 0) > 0) X.cjk(g, '夜航', 200, 70, { size: 34, color: '#ffffff', align: 'center', count: Math.ceil(2 * o.title) });
      g.setTransform(1, 0, 0, 1, 0, 0);
      return buf;
    },
  };
})();
