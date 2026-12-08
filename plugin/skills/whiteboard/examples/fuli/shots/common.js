// 全片同一块白板：左上是标题、硬币与「本金」，中间是逐年长高的柱子，右边是三十年的曲线，
// 最后在左下写结论框、右上贴一张磁贴便签。数字都是示意（年利率 10%，按年复利）。
// 各镜只负责自己那一段笔画和取景；前面各镜的笔画按写完的样子画出。
(function () {
  const B = wk.whiteboard, P = B.palette;
  const BOARD = [70, 50, 1780, 880];
  const RATE = 1.1;

  /** 取景（画布坐标按 1080p 设计，乘 s.u） */
  function views(s) {
    const u = s.u, V = (cx, cy, zoom) => ({ cx: cx * u, cy: cy * u, zoom });
    return { M: V(600, 365, 1.5), N: V(1030, 590, 1.9), S0: V(1480, 670, 2.5), S1: V(1640, 480, 2.5), F: V(960, 520, 1) };
  }

  const memo = {};
  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const u = s.u, p = (x, y) => [x * u, y * u];

    // —— s01：标题、硬币与本金，「每年 +10」擦掉改成「每年 ×1.1」（中景，150%）——
    const a = B.script({ u, zoom: 1.5, start: 0.15, seed: 1 });
    a.text('复利是什么？', { x: 130 * u, y: 165 * u, size: 62 * u, color: P.black });
    a.stroke([p(126, 190), p(330, 186), p(470, 188)], { color: P.blue, width: 6, dry: 0.6 });
    a.circle(300 * u, 390 * u, 86 * u, 86 * u, { color: P.black });
    a.text('100', { x: 300 * u, y: 408 * u, size: 48 * u, color: P.black, align: 'center' });
    a.text('本金', { x: 300 * u, y: 545 * u, size: 56 * u, color: P.blue, align: 'center' });
    a.text('每年 +10', { x: 470 * u, y: 395 * u, size: 54 * u, color: P.black });
    a.wait(0.45).erase([455 * u, 340 * u, 300 * u, 76 * u], { passes: 2, dur: 0.5 });
    a.text('每年 ×1.1', { x: 470 * u, y: 395 * u, size: 54 * u, color: P.red });
    a.text('利滚利', { x: 470 * u, y: 468 * u, size: 44 * u, color: P.blue });

    // —— s02：逐年长高的柱子（近景，190%）——
    const b = B.script({ u, zoom: 1.9, start: 0.1, seed: 2, speed: 2100 });
    const O = [760, 760], bx = (i) => 790 + i * 80, bh = (i) => 150 * Math.pow(RATE, i);
    b.arrow([p(O[0], O[1] + 10), p(O[0], 392)], { color: P.black, head: 24, speed: 1.5 });
    b.arrow([p(O[0] - 10, O[1]), p(1230, O[1])], { color: P.black, head: 24, speed: 1.5 });
    for (let i = 0; i < 5; i++) {
      b.bar(bx(i) * u, O[1] * u, 50 * u, bh(i) * u, { color: P.blue, spacing: 46, speed: 2.2, gap: 0.04 });
      if (i === 0) {
        const x0 = bx(i) + 25, y0 = O[1] - bh(i) - 16, x1 = bx(i + 1) + 25, y1 = O[1] - bh(i + 1) - 16;
        b.arrow([p(x0, y0), p((x0 + x1) / 2, Math.min(y0, y1) - 30), p(x1, y1)], { color: P.red, curve: true, width: 5, head: 16 });
        b.text('×1.1', { x: ((x0 + x1) / 2) * u, y: (Math.min(y0, y1) - 44) * u, size: 26 * u, color: P.red, align: 'center' });
      }
    }
    b.text('100', { x: (bx(0) + 25) * u, y: (O[1] - bh(0) - 54) * u, size: 28 * u, color: P.black, align: 'center' });
    b.text('146', { x: (bx(4) + 25) * u, y: (O[1] - bh(4) - 18) * u, size: 28 * u, color: P.black, align: 'center' });
    b.text('1', { x: (bx(0) + 25) * u, y: 796 * u, size: 28 * u, align: 'center' });
    b.text('5', { x: (bx(4) + 25) * u, y: 796 * u, size: 28 * u, align: 'center' });
    b.text('年', { x: 1242 * u, y: 772 * u, size: 30 * u });

    // —— s03：三十年的曲线，红线越往后越陡（特写，250%，镜头跟着笔走）——
    const c = B.script({ u, zoom: 2.5, start: 0.15, seed: 3, speed: 2000 });
    const Q = [1410, 760], qx = (n) => Q[0] + n * 12, qy = (v) => Q[1] - (v / 1745) * 400;
    c.stroke([p(Q[0], Q[1]), p(1782, Q[1])], { color: P.black, width: 6, speed: 1.6 });
    c.stroke([p(Q[0], Q[1]), p(Q[0], 340)], { color: P.black, width: 6, speed: 1.6 });
    c.stroke([p(qx(0), qy(100)), p(qx(30), qy(400))], { color: P.blue, width: 5 });
    c.text('30年', { x: qx(30) * u, y: 792 * u, size: 24 * u, align: 'center' });
    c.text('单利', { x: 1700 * u, y: 640 * u, size: 30 * u, color: P.blue });
    const curve = [];
    for (let n = 0; n <= 30; n += 1.5) curve.push(p(qx(n), qy(100 * Math.pow(RATE, n))));
    c.stroke(curve, { color: P.red, curve: true, width: 7.5, dur: 1.3, dry: 0 });
    const curveAt = [c.items[c.items.length - 1].t0, c.items[c.items.length - 1].t1];
    c.arrow([p(qx(28.5), qy(100 * Math.pow(RATE, 28.5))), p(qx(30.6), qy(100 * Math.pow(RATE, 30.6)))], { color: P.red, width: 7.5, head: 18, speed: 0.6 });
    c.text('复利', { x: 1612 * u, y: 392 * u, size: 34 * u, color: P.red });
    c.text('×17', { x: 1700 * u, y: 352 * u, size: 26 * u, color: P.red });

    // —— s04：拉回全板，结论框与便签（全景，100%）——
    const d = B.script({ u, zoom: 1, start: 0.25, seed: 4 });
    d.text('时间是最大的变量', { x: 410 * u, y: 792 * u, size: 58 * u, align: 'center', track: 0.06 });
    d.box(122 * u, 700 * u, 576 * u, 132 * u, { color: P.red, width: 7, over: 10 });
    d.stroke([p(150, 812), p(300, 808)], { color: P.green, width: 6 });
    d.note({ x: 1556 * u, y: 112 * u, w: 196 * u, h: 150 * u, text: '数字\n为示意', size: 38 * u, color: P.black, rot: 0.04 });

    return (memo[key] = { s01: a.items, s02: b.items, s03: c.items, s04: d.items, curveAt });
  }

  const ORDER = ['s01', 's02', 's03', 's04'];
  wk.film = {
    views,
    board: (s) => BOARD.map((x) => x * s.u),
    /** s03 里红色曲线开始、结束书写的时间（镜头跟着它走） */
    curveAt: (s) => build(s).curveAt,
    /** 画出某镜的时刻 t：前面各镜的笔画写完，本镜按 t 写；cam 为本镜的取景关键帧 [[t, view], …] */
    frame(ctx, s, id, t, cam) {
      const parts = build(s), v = B.camera(t, cam);
      const list = ORDER.slice(0, ORDER.indexOf(id)).map((k) => ({ items: parts[k], t: Infinity }));
      list.push({ items: parts[id], t });
      // 先算出笔和板擦在不在手里，再画笔槽（拿走的那支不在槽里）
      const cur = parts[id].find((it) => it.kind !== 'erase' && it.kind !== 'note' && t >= it.t0 - 0.45 && t < it.t1 + 0.5);
      const erasing = parts[id].some((it) => it.kind === 'erase' && t >= it.t0 - 0.3 && t < it.t1 + 0.25);
      B.room(ctx, s, v, { board: wk.film.board(s), seed: 7, using: cur ? B.inkName(cur.color) : null, erasing });
      const info = B.render(ctx, s, v, list);
      B.pen(ctx, s, v, info);
    },
    end(s, id) {
      const it = build(s)[id];
      return it[it.length - 1].t1;
    },
  };
})();
