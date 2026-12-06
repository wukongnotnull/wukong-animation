// 全片同一关：卷动量是全片时间的纯函数；关卡物件按世界坐标摆放。
(function () {
  const B = wk.eightbit, X = wk.px, P = wk.eightbit.palette;
  const SPEED = 60; // 像素格/秒
  wk.film = {
    // 关卡世界：x 为世界坐标
    level: { bricks: [[300, 64], [316, 64], [348, 64], [364, 64]], block: [332, 64], gap: [460, 500], flag: 640 },
    world(s, o) {
      const g = X.buffer(B.W, B.H, P.sky).ctx;
      const scroll = o.scroll;
      B.backdrop(g, scroll);
      B.ground(g, scroll);
      const L = wk.film.level;
      L.bricks.forEach(([x, y]) => B.brick(g, Math.round(x - scroll), y));
      B.block(g, Math.round(L.block[0] - scroll), L.block[1], o.bump ?? 0, (o.bump ?? 0) > 0.5);
      if ((o.coin ?? 0) > 0 && (o.coin ?? 0) < 1) { const k = o.coin; B.coin(g, L.block[0] - scroll + 4, L.block[1] - 16 - Math.sin(Math.PI * k) * 28, s.gt); }
      if ((o.score ?? 0) > 0) X.text(g, '+100', L.block[0] - scroll - 2, L.block[1] - 28 - o.score * 10, { color: P.white, count: 4 });
      B.flagpole(g, Math.round(L.flag - scroll), 24, 88, o.flag ?? 0);
      for (let i = 0; i < 4; i++) { const cx = 220 + i * 20 - scroll; if (cx > -10 && !(o.got && i < o.got)) B.coin(g, cx, 90, s.gt + i * 0.1); }
      B.hero(g, Math.round(o.heroX - scroll), Math.round(o.heroY), o.pose, false);
      B.hud(g, o.points ?? 0, o.coins ?? 0, 300 - Math.floor(s.gt * 2));
      return X.buffer.last = { canvas: g.canvas, w: B.W, h: B.H };
    },
    SPEED,
  };
})();
