// 全片同一关：主角位置与卷动量是全片时间的纯函数；关卡物件按世界坐标摆放。
(function () {
  const B = wk.eightbit, X = wk.px, P = wk.eightbit.palette;
  const SPEED = 60; // 像素格/秒
  const RUN1 = [3.8, 8.6], RUN2 = [10.3, 12.05]; // 两段奔跑（全片时间）
  const L = { gems: [202, 216, 230, 244], rock: 216, platforms: [[92, 70, 32], [272, 62, 48], [500, 68, 48]], bell: 354, beacon: 468 };
  const run = (gt, [a, b]) => (Math.min(Math.max(gt, a), b) - a) * SPEED;
  wk.film = {
    level: L, SPEED,
    /** 主角左边的世界坐标。 */
    heroX: (gt) => 60 + run(gt, RUN1) + run(gt, RUN2),
    /** 卷动量：第一段跟着主角，第二段镜头放慢，让烽火台留在画面里。 */
    scroll: (gt) => run(gt, RUN1) + run(gt, RUN2) / 3,
    running: (gt) => (gt > RUN1[0] && gt < RUN1[1]) || (gt > RUN2[0] && gt < RUN2[1]),
    /** 第 i 颗宝石离地的高度：摆成主角跳起的弧线。 */
    gemY: (i) => B.GROUND - 14 - [9, 31, 29, 5][i],
    /** o: { jump（离地高度）, got（已吃到的宝石数）, gems, points, swing, pop（铃里弹出的宝石 0..1）, plus（+100 上飘 0..1）, lit（烽火 0..1）, title } */
    world(s, o) {
      const F = wk.film, gt = s.gt, scroll = Math.round(F.scroll(gt));
      const buf = X.buffer(B.W, B.H, P.sky), g = buf.ctx;
      B.backdrop(g, scroll, gt);
      B.ground(g, scroll);
      L.platforms.forEach(([x, y, w]) => B.platform(g, x - scroll, y, w));
      B.rock(g, L.rock - scroll);
      B.bell(g, L.bell - scroll, o.swing ?? 0);
      B.beacon(g, L.beacon - scroll, o.lit ?? 0, gt);
      L.gems.forEach((x, i) => { if (i >= (o.got ?? 0)) B.gem(g, x - scroll, F.gemY(i), gt + i * 0.15); });
      const pop = o.pop ?? 0;
      if (pop > 0 && pop < 1) B.gem(g, L.bell - 3 - scroll, B.GROUND - B.BELL_H - 22 - Math.sin(Math.PI * Math.min(pop * 1.2, 1) * 0.5) * 30, gt);
      if ((o.plus ?? 0) > 0 && o.plus < 1) X.text(g, '+100', L.bell - scroll, B.GROUND - B.BELL_H - 34 - o.plus * 12, { color: P.white, shadow: P.navy, align: 'center' });
      const jump = o.jump ?? 0;
      B.hero(g, Math.round(F.heroX(gt)) - scroll, Math.round(B.GROUND - 16 - jump), jump > 0 ? 'jump' : F.running(gt) ? X.frame(['run1', 'run2'], gt, 10) : 'run2');
      if (!o.title) B.hud(g, o.points ?? 0, o.gems ?? 0);
      return buf;
    },
    /** 推近时把镜头中心夹在缓冲里，四周不露黑边。 */
    view(cx, cy, zoom) {
      const hw = B.W / (2 * zoom), hh = B.H / (2 * zoom);
      return { cx: wk.clamp(cx, hw, B.W - hw), cy: wk.clamp(cy, hh, B.H - hh), zoom };
    },
  };
})();
