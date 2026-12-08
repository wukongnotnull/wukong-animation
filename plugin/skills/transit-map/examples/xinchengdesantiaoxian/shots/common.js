// 《新城的三条线》：四个镜头是同一张线路图、同一条机位轨道；底图、线路、车站、列车何时出现都按全片时间 s.gt 写在这里。
// 城市、线路、站名全部虚构。坐标单位是「格」（整张图 31 × 17 格）。
(function () {
  const T = wk.transit, C = T.palette, [RED, BLUE, AMBER] = C.lines;

  // ---------- 线路图数据（格） ----------
  const RIVER = T.route([[-2, 12.5], [7, 12.5], [10, 9.5], [20.5, 9.5], [23.5, 12.5], [33, 12.5]], 1.4);
  const PARKS = [[[2.2, 6.4, 7.4, 10.6], '西山公园'], [[14.2, 1.4, 17.6, 4.4], '植物园'], [[23.4, 7.8, 28, 10.8], '东湖湿地']];
  const DISTRICTS = [['老城区', 5.6, 3.0], ['滨江新区', 9.8, 14.9], ['新港', 25.6, 13.4]];
  const L1 = T.route([[1.5, 5], [8, 5], [10, 7], [20, 7], [22, 5], [28.5, 5]]);
  const L2 = T.route([[12, 0.8], [12, 11], [14, 13], [14, 15.2]]);
  const L3 = T.route([[27.5, 1], [24, 1], [19, 6], [19, 12], [22, 15], [27, 15]]);
  const A = [12, 7], B = [19, 7];
  const S1 = [
    { name: '西岭', at: [1.5, 5], side: 'n', kind: 'end' }, { name: '果园路', at: [4, 5], side: 's' }, { name: '柳巷', at: [6.5, 5], side: 'n' },
    { name: '文昌', at: [9, 6], side: 'ne' }, { name: '中央广场', at: A, side: 'ne', kind: 'x' }, { name: '鼓楼', at: [15, 7], side: 'n' },
    { name: '新港路', at: B, side: 'sw', kind: 'x' }, { name: '东湖', at: [21, 6], side: 'se' }, { name: '观澜', at: [24.5, 5], side: 'n' }, { name: '海门', at: [28.5, 5], side: 'n', kind: 'end' },
  ];
  const S2 = [
    { name: '北山', at: [12, 0.8], side: 'e', kind: 'end' }, { name: '青石', at: [12, 2.5], side: 'w' }, { name: '大学城', at: [12, 4.5], side: 'w' },
    { at: A, kind: 'x' }, { name: '滨江', at: [12, 10.6], side: 'w' }, { name: '云台', at: [13, 12], side: 'ne' }, { name: '南湖', at: [14, 14.1], side: 'e' }, { name: '南站', at: [14, 15.2], side: 'e', kind: 'end' },
  ];
  const S3 = [
    { name: '东岭', at: [27.5, 1], side: 's', kind: 'end' }, { name: '松风', at: [25.6, 1], side: 's' }, { name: '星湾', at: [23, 2], side: 'se' }, { name: '晴川', at: [21, 4], side: 'nw' },
    { at: B, kind: 'x' }, { name: '江心', at: [19, 10.8], side: 'e' }, { name: '渔港', at: [20.5, 13.5], side: 'ne' }, { name: '灯塔', at: [24, 15], side: 's' }, { name: '港口', at: [27, 15], side: 's', kind: 'end' },
  ];
  const dA1 = L1.locate(A), dB1 = L1.locate(B), dA2 = L2.locate(A), dB3 = L3.locate(B);
  // 行程：北山 → 2 号线 → 中央广场换乘 → 1 号线 → 新港路换乘 → 3 号线 → 港口
  const TRIP = T.journey([[L2, 0, dA2, BLUE], [L1, dA1, dB1, RED], [L3, dB3, L3.total, AMBER]], { t0: 12.9, speed: 12, dwell: 0.4 });

  // ---------- 时间表（全片秒） ----------
  const TM = {
    frame: [0.2, 0.9], river: [0.4, 2.0], parks: [1.3, 2.1], districts: [1.8, 2.5], title: [0.5, 1.1], compass: [0.9, 1.4], legend: [2.2, 2.8],
    l1: [3.7, 6.9], leg1: [6.4, 6.9], l2: [7.6, 9.1], leg2: [8.9, 9.4], l3: [8.9, 10.5], leg3: [10.3, 10.8], badges: [10.6, 11.2],
    dim: [12.7, 13.1], legendOut: [12.5, 12.9], card: [12.8, 13.4],
  };
  const V = {
    full: { cx: 15, cy: 8, zoom: 1 },
    west: { cx: 8.5, cy: 6.4, zoom: 1.38 }, east: { cx: 20.5, cy: 6.4, zoom: 1.38 },
    hub: { cx: 15, cy: 7.3, zoom: 2.3 }, hub2: { cx: 15.2, cy: 7.4, zoom: 2.38 },
    end: { cx: 15.2, cy: 8.1, zoom: 1.04 },
  };

  wk.film = {
    play(ctx, s) {
      const t = s.gt, u = s.u, seg = (k, e) => wk.seg(t, k[0], k[1], e);
      const v = T.path([[0, 0, V.full], [4.6, 3.3, V.west], [7.2, 4.6, V.east], [9.2, 7.3, V.hub], [11.8, 9.2, V.hub2], [13.3, 11.8, V.full], [17, 13.3, V.end]], t);
      const cam = T.cam(s, v);
      const h1 = L1.total * seg(TM.l1, 'sineInOut'), h2 = L2.total * seg(TM.l2, 'sineInOut'), h3 = L3.total * seg(TM.l3, 'sineInOut');
      const dim = 1 - 0.7 * seg(TM.dim);

      T.paper(ctx, s);
      ctx.save(); cam.apply(ctx);
      T.frame(ctx, { x0: -0.3, y0: -0.3, x1: 30.3, y1: 16.3, k: seg(TM.frame) });
      ctx.save(); ctx.beginPath(); ctx.rect(-0.3, -0.3, 30.6, 16.6); ctx.clip();
      // 底图：公园、河、片区名
      PARKS.forEach(([r, name], i) => T.park(ctx, r, { k: wk.stagger(t, i, 3, TM.parks[0], TM.parks[1], 0.4), name }));
      T.river(ctx, RIVER, { k: seg(TM.river), name: '清 水 河', nameAt: [15.6, 9.5] });
      DISTRICTS.forEach(([name, x, y], i) => T.district(ctx, name, x, y, { k: wk.stagger(t, i, 3, TM.districts[0], TM.districts[1], 0.4) }));
      ctx.restore();

      // 线路（行程开始后，非行程部分压暗）
      T.line(ctx, L1, { color: RED, head: h1, dot: true, alpha: dim });
      T.line(ctx, L2, { color: BLUE, head: h2, dot: true, alpha: dim });
      T.line(ctx, L3, { color: AMBER, head: h3, dot: true, alpha: dim });
      for (const [rt, d0, d1, color] of TRIP.done(t)) T.line(ctx, rt, { color, from: d0, head: d1 });
      // 车站
      T.stations(ctx, L1, S1, { color: RED, head: h1, alpha: dim });
      T.stations(ctx, L2, S2, { color: BLUE, head: h2, alpha: dim });
      T.stations(ctx, L3, S3, { color: AMBER, head: h3, alpha: dim });
      // 换乘站：第二条线经过时胶囊出现
      const kA = Math.min(1, (h2 - dA2) / 0.4), kB = Math.min(1, (h3 - dB3) / 0.4);
      T.interchange(ctx, A[0], A[1], { dir: 'h', k: h1 > dA1 ? (h2 > dA2 ? kA : 0) : 0 });
      T.interchange(ctx, B[0], B[1], { dir: 'h', k: h1 > dB1 ? (h3 > dB3 ? kB : 0) : 0 });
      // 换乘前，单线经过时只是普通刻度
      if (h1 > dA1 && h2 <= dA2) T.tick(ctx, L1, dA1, { color: RED, side: 'n' });
      if (h1 > dB1 && h3 <= dB3) T.tick(ctx, L1, dB1, { color: RED, side: 's' });
      // 近景：换乘站旁的线路号小圆
      const kb = seg(TM.badges) * (1 - seg([11.6, 12.0]));
      if (kb > 0) for (const [p, cols, x0, dy] of [[A, [[RED, '1'], [BLUE, '2']], 0.75, 0.55], [B, [[RED, '1'], [AMBER, '3']], -1.25, -0.55]]) {
        cols.forEach(([col, n], i) => {
          const x = p[0] + x0 + i * 0.44, y = p[1] + dy;
          ctx.save(); ctx.globalAlpha = kb; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 0.19, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          T.label(ctx, n, x, y, 'c', { size: 0.24, color: '#FFFFFF', weight: '700', k: kb, halo: false });
        });
      }
      // 列车
      if (t >= TRIP.starts[0] - 0.3) {
        const p = TRIP.pos(t), last = t >= TRIP.end;
        const pulse = p.arrive >= 0 && p.arrive < 0.8 ? p.arrive / 0.8 : last ? wk.seg(t, TRIP.end, TRIP.end + 0.9) : 0;
        T.train(ctx, { x: p.x, y: p.y, color: p.color, k: wk.seg(t, TRIP.starts[0] - 0.3, TRIP.starts[0]), pulse, r: 0.3 });
      }
      ctx.restore();

      // ----- 界面 -----
      T.title(ctx, s, { x: 36 * u, y: 30 * u, title: '新城轨道交通线路示意图', sub: '3 条线 · 25 座车站 · 2 座换乘站 · 虚构城市，示意', k: seg(TM.title) });
      T.legend(ctx, s, {
        x: 36 * u, y: s.H - 36 * u, k: seg(TM.legend) * (1 - seg(TM.legendOut)),
        lines: [{ name: '1 号线', color: RED, from: '西岭', to: '海门', k: seg(TM.leg1) }, { name: '2 号线', color: BLUE, from: '北山', to: '南站', k: seg(TM.leg2) }, { name: '3 号线', color: AMBER, from: '东岭', to: '港口', k: seg(TM.leg3) }],
      });
      const prog = wk.seg(t, TRIP.starts[0], TRIP.end);
      T.tripCard(ctx, s, { x: 36 * u + 470 * u, y: s.H - 36 * u, from: '北山', to: '港口', legs: [{ color: BLUE, name: '2 号线 · 3 站' }, { color: RED, name: '1 号线 · 2 站' }, { color: AMBER, name: '3 号线 · 4 站' }], note: t >= TRIP.end ? '已到达 · 换乘 2 次 · 约 28 分钟（示意）' : '换乘 2 次 · 约 28 分钟（示意）', k: seg(TM.card), progress: prog });
      T.compass(ctx, s, { x: s.W - 71 * u, y: 118 * u, k: seg(TM.compass) });
      T.sample(ctx, s);
    },
  };
})();
