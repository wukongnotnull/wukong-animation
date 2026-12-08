// 全片同一张无限画布：左上一块画太阳与地球轨道，右边空白处放大画倾斜的地轴，
// 再往下平移画夏冬受光对比，最后拉远到全景，在左下写结论并圈出来。
// 各镜只负责自己那一段笔画和取景；前面各镜的笔画按写完的样子画出。
(function () {
  const T = wk.tablet, P = T.palette;
  const TILT = (23.5 * Math.PI) / 180;
  const AX = [Math.sin(TILT), -Math.cos(TILT)]; // 地轴朝北的方向：上端偏右，方向在整条轨道上不变

  /** 取景（画布坐标按 1080p 设计，乘 s.u） */
  function views(s) {
    const u = s.u, V = (cx, cy, zoom) => ({ cx: cx * u, cy: cy * u, zoom });
    return { A: V(960, 540, 1), B: V(2560, 470, 1.75), C: V(2640, 1340, 1.15), F: V(1720, 912, 0.56) };
  }

  const memo = {};
  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const u = s.u, p = (x, y) => [x * u, y * u], ax = (c, len) => [[c[0] - AX[0] * len, c[1] - AX[1] * len], [c[0] + AX[0] * len, c[1] + AX[1] * len]];

    // —— s01：太阳、轨道、两个位置上的地球（全景，100%）——
    const a = T.script({ u, zoom: 1, start: 0.15, seed: 1 });
    a.text('为什么会有四季？', { x: 140 * u, y: 150 * u, size: 66 * u, color: P.white, dur: 0.75 });
    a.stroke([p(136, 180), p(420, 176), p(700, 171)], { color: P.yellow, width: 3.2 });
    a.circle(960 * u, 560 * u, 60 * u, 60 * u, { color: P.yellow, start: -1.6, turns: 1.06 });
    for (let i = 0; i < 8; i++) {
      const g = (i / 8) * Math.PI * 2 - Math.PI / 2, c = [Math.cos(g), Math.sin(g)];
      a.stroke([p(960 + c[0] * 80, 560 + c[1] * 80), p(960 + c[0] * 104, 560 + c[1] * 104)], { color: P.yellow, width: 3, gap: 0.025 });
    }
    a.text('太阳', { x: 960 * u, y: 715 * u, size: 40 * u, color: P.yellow, align: 'center' });
    a.circle(960 * u, 560 * u, 560 * u, 190 * u, { color: P.white, width: 2.6, start: -2.4, turns: 1.03, speed: 2 });
    a.arrow([p(1000, 750), p(1030, 749.4)], { color: P.white, head: 18, width: 2.6 });
    a.arrow([p(920, 370), p(890, 370.6)], { color: P.white, head: 18, width: 2.6 });
    const E1 = p(400, 560), E2 = p(1520, 560), er = 56 * u;
    for (const [E, toward, label] of [[E1, 0, '6月'], [E2, Math.PI, '12月']]) {
      a.circle(E[0], E[1], er, er, { color: P.cyan, start: -2, turns: 1.04 });
      a.hatch(E[0], E[1], er, toward, { color: P.cyan, spacing: 9, angle: 1.0 });
      a.stroke(ax(E, 90 * u), { color: P.pink, width: 3.4 });
      a.text(label, { x: E[0], y: E[1] + 124 * u, size: 44 * u, color: P.green, align: 'center' });
    }
    // 常见的误会：不是因为离太阳远近
    a.text('不是因为远近', { x: 960 * u, y: 905 * u, size: 46 * u, color: P.white, align: 'center' });
    a.stroke([p(826, 924), p(905, 921)], { color: P.pink, width: 3.4 });

    // —— s02：放大画一个大地球，看地轴斜多少（近景，175%）——
    const b = T.script({ u, zoom: 1.75, start: 0.1, seed: 2 });
    const c2 = p(2560, 480), R = 185 * u;
    b.circle(c2[0], c2[1], R, R, { color: P.cyan, start: -2.1, turns: 1.04 });
    b.stroke(T.arc(c2[0], c2[1], R, R * 0.27, 0.05, Math.PI - 0.05, TILT, 30), { color: P.cyan, curve: true, width: 3 });
    b.dashes(p(2560, 228), p(2560, 742), 7, { color: P.white, alpha: 0.55, width: 2.6 });
    b.stroke(ax(c2, 268 * u), { color: P.pink, width: 4.2 });
    b.stroke(T.arc(c2[0], c2[1], 120 * u, 120 * u, -Math.PI / 2, -Math.PI / 2 + TILT, 0, 12), { color: P.pink, curve: true, width: 3 });
    b.text('θ', { x: 2580 * u, y: 340 * u, size: 30 * u, color: P.pink });
    const top = [c2[0] + AX[0] * 222 * u, c2[1] + AX[1] * 222 * u];
    b.arrow(T.arc(top[0], top[1], 44 * u, 13 * u, 0.4, Math.PI * 1.75, TILT, 20), { color: P.white, width: 2.6, head: 14 });
    b.text('N', { x: 2680 * u, y: 222 * u, size: 30 * u, color: P.white, align: 'center' });
    b.text('地轴', { x: 2432 * u, y: 736 * u, size: 36 * u, color: P.pink, align: 'right' });
    b.text('θ ≈ 23.5°', { x: 2790 * u, y: 330 * u, size: 38 * u, color: P.pink });
    b.text('方向不变', { x: 2790 * u, y: 396 * u, size: 34 * u, color: P.white });
    b.stroke([p(2786, 414), p(2940, 410)], { color: P.green, width: 3 });

    // —— s03：平移到下面的空白处，夏冬受光对比（中景，115%）——
    const c = T.script({ u, zoom: 1.15, start: 0.15, seed: 3 });
    const panel = (cx, title, elev, sunLen, result, rc) => {
      c.text(title, { x: cx * u, y: 1010 * u, size: 56 * u, color: P.green, align: 'center' });
      const hx = cx + 20, gy = 1540, d = [Math.cos(elev), Math.sin(elev)], sp = 44;
      const sun = [hx - d[0] * (sunLen + 50), gy - d[1] * (sunLen + 50)];
      c.circle(sun[0] * u, sun[1] * u, 28 * u, 28 * u, { color: P.yellow, turns: 1.05 });
      c.stroke([p(hx - 240, gy), p(hx + 240, gy)], { color: P.white, width: 3 });
      for (const o of [-1, 0, 1]) {
        const end = [hx + (o * sp) / Math.sin(elev), gy];
        c.arrow([p(end[0] - d[0] * sunLen, gy - d[1] * sunLen), p(end[0] - d[0] * 6, gy - d[1] * 6)], { color: P.yellow, width: 3, head: 16, gap: 0.03 });
      }
      const span = sp / Math.sin(elev) + 18;
      c.marker([p(hx - span, gy + 2), p(hx + span, gy + 2)], { color: P.yellow, width: 22, alpha: 0.38 });
      c.text(result, { x: hx * u, y: 1612 * u, size: 38 * u, color: rc, align: 'center' });
    };
    panel(2220, '夏天 · 直射', (70 * Math.PI) / 180, 360, '光集中 → 热', P.yellow);
    c.stroke([p(2640, 940), p(2640, 1680)], { color: P.white, alpha: 0.35, width: 2.4 });
    panel(3050, '冬天 · 斜射', (27 * Math.PI) / 180, 330, '光分散 → 冷', P.cyan);

    // —— s04：拉远到全景，写结论并圈出来（全景，56%）——
    const d = T.script({ u, zoom: 0.56, start: 0.25, seed: 4, perChar: 0.11 });
    d.text('因为地轴是斜的', { x: 880 * u, y: 1440 * u, size: 118 * u, color: P.yellow, align: 'center', track: 0.06 });
    d.circle(880 * u, 1398 * u, 560 * u, 140 * u, { color: P.pink, width: 4.2, start: -2.7, turns: 1.1, tilt: -0.03 });
    d.arrow([p(2392, 838), p(2010, 910), p(1690, 1090), p(1468, 1330)], { color: P.pink, width: 4, head: 26 });
    d.text('所以有四季', { x: 880 * u, y: 1660 * u, size: 84 * u, color: P.green, align: 'center', track: 0.06 });
    d.stroke([p(660, 1694), p(890, 1690), p(1104, 1686)], { color: P.green, width: 3.4, gap: 0.04 });
    d.stroke([p(690, 1716), p(1080, 1710)], { color: P.green, width: 3.4 });
    d.text('示意 · 未按比例', { x: 3330 * u, y: 1790 * u, size: 46 * u, color: P.dim, align: 'right', dur: 0.4 });

    return (memo[key] = { s01: a.items, s02: b.items, s03: c.items, s04: d.items });
  }

  const ORDER = ['s01', 's02', 's03', 's04'];
  wk.film = {
    views,
    /** 画出某镜的时刻 t：前面各镜的笔画写完，本镜按 t 写；cam 为本镜的取景关键帧 [[t, view], …] */
    frame(ctx, s, id, t, cam) {
      const parts = build(s), v = T.camera(t, cam);
      T.canvas(ctx, s, v);
      const list = ORDER.slice(0, ORDER.indexOf(id)).map((k) => ({ items: parts[k], t: Infinity }));
      list.push({ items: parts[id], t });
      const info = T.render(ctx, s, v, list);
      T.hud(ctx, s, v, info);
    },
    /** 本镜最后一笔的结束时间（调时长用） */
    end(s, id) {
      const it = build(s)[id];
      return it[it.length - 1].t1;
    },
  };
})();
