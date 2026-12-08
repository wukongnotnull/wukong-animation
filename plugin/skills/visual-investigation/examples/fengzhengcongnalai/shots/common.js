// 《风筝从哪来》：五个镜头是同一块分析界面；素材画面、标注、时间轴何时出现都按全片时间 s.gt 写在这里。
// 素材是虚构街区的航拍示意（1600 × 900 素材单位，1 单位约 0.25 米）；素材时间 ft 从 14:02:00 起算，由时间轴播放头决定。
(function () {
  const I = wk.vinv, P = I.palette, TAU = Math.PI * 2;
  const D2R = Math.PI / 180;

  // ---------- 街区布局（素材单位） ----------
  const ROADS = { ew: { y: 470, w: 72 }, a: { x: 560, w: 60 }, b: { x: 1240, w: 50 } };
  const BLOCKS = {
    nw: [0, 0, 527, 431], n: [593, 0, 1212, 431], ne: [1268, 0, 1600, 431],
    sw: [0, 509, 527, 900], s: [593, 509, 1212, 900], se: [1268, 509, 1600, 900],
  };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // 楼：[底面, 高, 种子, 楼顶设备]
  const BUILDINGS = [
    [rect(610, 40, 755, 165), 55, 3, [{ type: 'tank', x: 0.72, y: 0.62 }, { type: 'ac', x: 0.25, y: 0.3 }, { type: 'ac', x: 0.38, y: 0.3 }, { type: 'vent', x: 0.3, y: 0.75 }]],
    [rect(785, 25, 960, 140), 40, 5, [{ type: 'solar', x: 0.3, y: 0.35 }, { type: 'solar', x: 0.3, y: 0.7 }, { type: 'solar', x: 0.72, y: 0.35 }, { type: 'stair', x: 0.75, y: 0.72, w: 22, h: 16 }]],
    [rect(990, 25, 1195, 190), 85, 7],
    [rect(610, 200, 725, 300), 30, 9, [{ type: 'ac', x: 0.3, y: 0.4 }, { type: 'vent', x: 0.7, y: 0.6 }]],
    [rect(765, 175, 905, 285), 48, 11, [{ type: 'stair', x: 0.3, y: 0.5 }, { type: 'tank', x: 0.78, y: 0.32, r: 8 }, { type: 'ac', x: 0.72, y: 0.75 }]],
    [rect(945, 225, 1195, 330), 35, 13],
    [rect(1285, 20, 1440, 200), 75, 15],
    [rect(1465, 20, 1590, 150), 40, 17],
    [rect(1465, 180, 1590, 330), 50, 19],
    [rect(1285, 235, 1440, 410), 32, 21],
    [rect(15, 525, 250, 700), 50, 23],
    [rect(275, 525, 510, 650), 35, 25],
    [rect(15, 730, 250, 885), 28, 27],
    [rect(275, 680, 510, 885), 62, 29],
    [rect(610, 530, 760, 680), 45, 31],
    [rect(780, 530, 900, 640), 25, 33],
    [rect(610, 705, 900, 885), 38, 35],
    // 7 号楼：目标楼，天台有楼梯间、水箱与一排花盆
    [rect(930, 585, 1150, 790), 70, 37, [{ type: 'stair', x: 0.16, y: 0.22, w: 30, h: 22 }, { type: 'tank', x: 0.86, y: 0.2, r: 11 }, { type: 'plants', x: 0.5, y: 0.88, w: 60 }, { type: 'ac', x: 0.15, y: 0.72 }, { type: 'ac', x: 0.27, y: 0.72 }, { type: 'vent', x: 0.86, y: 0.7 }]],
    [rect(930, 815, 1195, 885), 20, 39],
    [rect(1285, 530, 1450, 700), 60, 41],
    [rect(1480, 530, 1590, 760), 45, 43],
    [rect(1285, 725, 1450, 885), 30, 45],
    [rect(1480, 785, 1590, 885), 26, 47],
  ];
  const TARGET = BUILDINGS[17];
  const lean = (p, h) => [p[0] + 0.02 * h, p[1] - 0.14 * h];
  const roofPt = (b, fx, fy) => { const [pts, h] = b; const a = lean(pts[0], h), c = lean(pts[2], h); return [a[0] + (c[0] - a[0]) * fx, a[1] + (c[1] - a[1]) * fy]; };
  // 参照点（画面 A 与画面 B 里都看得见的四处）
  const MARKS = [roofPt(BUILDINGS[0], 0.72, 0.62), roofPt(BUILDINGS[4], 0.3, 0.5), [835, 352], roofPt(BUILDINGS[3], 1, 1)];
  const TREES = [[835, 352, 17], [735, 352, 15], [925, 366, 16], [1020, 372, 18], [1110, 380, 15], [655, 372, 13],
    [1330, 440, 0], [1500, 440, 0],
    [700, 500, 0], [1180, 690, 14], [1180, 610, 13], [1320, 715, 0], [560, 920, 0], [40, 715, 13], [262, 712, 12], [262, 520, 0], [525, 680, 0]].filter((t) => t[2] > 0);
  const STREET_TREES = []; for (let x = 620; x < 1200; x += 58) STREET_TREES.push([x, 422, 11]); for (let x = 1290; x < 1600; x += 58) STREET_TREES.push([x, 520, 10]); for (let y = 540; y < 900; y += 62) STREET_TREES.push([515, y, 10]);

  // ---------- 风筝与放风筝的人 ----------
  const F = roofPt(TARGET, 0.5, 0.3); // 放风筝的人在 7 号楼天台
  const T1 = 10, T2 = 31, T3 = 52;
  const theta = (ft) => wk.keys(ft, [[0, -2.62], [T1, -2.5], [T2, -2.12], [T3, -1.8], [60, -1.72]]) + 0.025 * Math.sin(ft * 1.7);
  const kiteAt = (ft) => { const a = theta(ft), R = 500 + 14 * Math.sin(ft * 0.45); return [F[0] + Math.cos(a) * R, F[1] + Math.sin(a) * R]; };
  const K1 = kiteAt(T1), K2 = kiteAt(T2), K3 = kiteAt(T3);
  // 三次读出的风筝线方向（带一点读数误差，所以不会严丝合缝交在一点）
  const dirOf = (K, errDeg) => { const a = Math.atan2(F[1] - K[1], F[0] - K[0]) + errDeg * D2R; return [Math.cos(a), Math.sin(a)]; };
  const D1 = dirOf(K1, 1.1), D2 = dirOf(K2, -1.4), D3 = dirOf(K3, 0.9);
  const X12 = I.intersect(K1, D1, K2, D2), X23 = I.intersect(K2, D2, K3, D3), X13 = I.intersect(K1, D1, K3, D3);
  const HIT = [(X12[0] + X23[0] + X13[0]) / 3, (X12[1] + X23[1] + X13[1]) / 3];
  const brg = (d) => I.bearing([0, 0], d).toFixed(1) + '°';

  // ---------- 素材画面 ----------
  function plate(g) {
    I.ground(g, { color: P.court, seed: 4 });
    for (const [k, [x0, y0, x1, y1]] of Object.entries(BLOCKS)) {
      I.lot(g, rect(x0, y0, x1, y1), { color: P.walk, grain: 0.6, seed: x0 + y0 });
      if (k === 'nw') continue;
      I.lot(g, rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14), { color: P.court, grain: 0.8, seed: x0 + 3 });
    }
    // 道路与路口
    I.road(g, [0, ROADS.ew.y], [I.FW, ROADS.ew.y], { w: ROADS.ew.w, lanes: 4, seed: 2 });
    I.road(g, [ROADS.a.x, 0], [ROADS.a.x, I.FH], { w: ROADS.a.w, lanes: 2, seed: 3 });
    I.road(g, [ROADS.b.x, 0], [ROADS.b.x, I.FH], { w: ROADS.b.w, lanes: 2, center: false, seed: 5 });
    for (const x of [ROADS.a.x, ROADS.b.x]) {
      const w = x === ROADS.a.x ? ROADS.a.w : ROADS.b.w;
      I.junction(g, x, ROADS.ew.y, w + 6, ROADS.ew.w + 6);
      I.zebra(g, x - w / 2 - 16, ROADS.ew.y, ROADS.ew.w, 22, 0); I.zebra(g, x + w / 2 + 16, ROADS.ew.y, ROADS.ew.w, 22, 0);
      I.zebra(g, x, ROADS.ew.y - ROADS.ew.w / 2 - 16, w, 22, Math.PI / 2); I.zebra(g, x, ROADS.ew.y + ROADS.ew.w / 2 + 16, w, 22, Math.PI / 2);
    }
    // 井盖
    for (const [x, y] of [[300, 462], [880, 482], [1420, 458], [552, 230], [1246, 690]]) { g.fillStyle = '#3A3E43'; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); g.strokeStyle = '#5C6166'; g.lineWidth = 0.8; g.stroke(); }
    park(g);
    // 楼（自北向南画，南边的楼压住北边的投影）
    [...BUILDINGS].sort((a, b) => a[0][0][1] - b[0][0][1]).forEach(([pts, h, seed, items]) => I.building(g, pts, { h, seed, items }));
    // 路边停着的车
    const parked = [[640, 438, 0, '#9AA3AC'], [700, 438, 0, '#C4C1B8'], [990, 438, 0, '#7E6E62'], [1060, 438, Math.PI, '#B7BEC4'], [1320, 502, 0, '#8B969F'], [1380, 502, 0, '#C9C6BD'], [1540, 502, Math.PI, '#6F7A84'],
      [100, 502, 0, '#A9AFB4'], [180, 502, Math.PI, '#86786C'], [585, 620, Math.PI / 2, '#B1B5B8'], [1262, 300, Math.PI / 2, '#9CA6AD']];
    parked.forEach(([x, y, a, c]) => I.car(g, x, y, a, c, 21));
    STREET_TREES.forEach(([x, y, r], i) => I.tree(g, x, y, r, 60 + i));
    TREES.forEach(([x, y, r], i) => I.tree(g, x, y, r, 30 + i));
  }
  /** 西北角的街心公园：草地、弯曲的小路、水池、亭子、一圈树。 */
  function park(g) {
    const [x0, y0, x1, y1] = BLOCKS.nw;
    I.lot(g, rect(x0 + 12, y0 + 12, x1 - 12, y1 - 12), { color: P.grass, grain: 1.2, seed: 77 });
    g.save(); g.lineCap = 'round';
    const path = (pts, w) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = '#9E9A8C'; g.lineWidth = w + 3; g.stroke(); g.strokeStyle = '#B9B4A3'; g.lineWidth = w; g.stroke(); };
    path([[20, 400], [120, 330], [230, 300], [330, 250], [420, 160], [510, 120]], 14);
    path([[60, 30], [110, 120], [200, 190], [230, 300], [260, 410]], 11);
    g.restore();
    // 水池
    g.fillStyle = '#8A8676'; g.beginPath(); g.ellipse(360, 340, 92, 50, -0.25, 0, TAU); g.fill();
    g.fillStyle = P.water; g.beginPath(); g.ellipse(360, 340, 84, 43, -0.25, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.2;
    for (const [dx, dy, l] of [[-30, -10, 30], [10, 8, 40], [30, -16, 22]]) { g.beginPath(); g.moveTo(360 + dx, 340 + dy); g.lineTo(360 + dx + l, 340 + dy - l * 0.25); g.stroke(); }
    // 亭子（六角顶）
    const px = 140, py = 120;
    g.fillStyle = 'rgba(12,16,22,0.38)'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.lineTo(px + 18 + Math.cos(a) * 30, py + 14 + Math.sin(a) * 30); } g.fill();
    g.fillStyle = '#8B5E46'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.lineTo(px + Math.cos(a) * 30, py + Math.sin(a) * 30); } g.closePath(); g.fill();
    g.strokeStyle = '#B07A5C'; g.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 30, py + Math.sin(a) * 30); g.stroke(); }
    // 树
    const r = wk.rng(91);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU, x = 264 + Math.cos(a) * 225 + (r() - 0.5) * 30, y = 216 + Math.sin(a) * 180 + (r() - 0.5) * 30;
      if (x < 22 || x > 505 || y < 22 || y > 410) continue;
      I.tree(g, x, y, 13 + r() * 8, 100 + i);
    }
    for (const [x, y, rr] of [[250, 120, 20], [300, 180, 15], [110, 250, 18], [440, 270, 16]]) I.tree(g, x, y, rr, x);
  }

  // 行车：[车道, 初始位置, 速度（素材单位/秒）, 颜色]
  const TRAFFIC = [
    ['w1', 100, 44, '#C8CCD0'], ['w1', 820, 40, '#6E7C8A'], ['w2', 400, 52, '#B85C4A'], ['w2', 1300, 48, '#D4CFC2'],
    ['e1', 260, 46, '#E0DED6'], ['e1', 1100, 42, '#5B6670'], ['e2', 600, 55, '#9A8F7D'], ['e2', 1500, 50, '#3F6E8C'],
    ['as', 200, 38, '#C1C5C8'], ['an', 700, 36, '#8C4F44'], ['bs', 120, 30, '#D6D3CA'], ['bn', 520, 32, '#6D7882'],
  ];
  function lanePos(lane, d) {
    const span = lane[0] === 'w' || lane[0] === 'e' ? I.FW + 200 : I.FH + 200, p = (((d % span) + span) % span) - 100;
    switch (lane) {
      case 'w1': return [I.FW - p, 461, Math.PI]; case 'w2': return [I.FW - p, 443, Math.PI];
      case 'e1': return [p, 479, 0]; case 'e2': return [p, 497, 0];
      case 'as': return [545, p, Math.PI / 2]; case 'an': return [575, I.FH - p, -Math.PI / 2];
      case 'bs': return [1229, p, Math.PI / 2]; default: return [1251, I.FH - p, -Math.PI / 2];
    }
  }
  /** 会动的部分：车、公园里的行人、风筝与风筝线、天台上的人。 */
  function live(g, ft, { kite = true } = {}) {
    for (const [lane, x0, v, c] of TRAFFIC) { const [x, y, a] = lanePos(lane, x0 + v * ft); I.car(g, x, y, a, c, 22); }
    for (let i = 0; i < 5; i++) { const k = (((ft * 0.012 + i * 0.21) % 1) + 1) % 1, path = [[20, 400], [120, 330], [230, 300], [330, 250], [420, 160], [510, 120]]; const p = wk.keys(k, path.map((q, j) => [j / (path.length - 1), q])); I.walker(g, p[0] + (i % 2 ? 3 : -3), p[1], i % 2 ? '#D9D2C4' : '#C47F5E'); }
    I.figure(g, F[0], F[1], { ang: Math.atan2(kiteAt(ft)[1] - F[1], kiteAt(ft)[0] - F[0]) + Math.PI / 2, size: 8.5 });
    if (kite) {
      const K = kiteAt(ft);
      I.kiteString(g, K, F, { len: 170, sag: 5 });
      I.kite(g, K[0], K[1], { ang: Math.atan2(K[1] - F[1], K[0] - F[0]), size: 15, ft });
    }
  }

  // ---------- 时间表（全片秒） ----------
  const T = {
    scan: [0.2, 1.5], hud: [1.2, 1.7], grid: [1.4, 2.1], tl: [0.3, 1.1], cardA: [0.6, 1.1], cardB: [0.85, 1.35], detect: [2.3, 2.9],
    box1: [4.7, 5.3], chip1: [5.0, 5.4], row1: [5.0, 5.4], loupe1: [5.2, 6.0], ray1: [5.7, 6.3], ext1: [6.2, 6.7], ang1: [6.3, 6.9], row2: [6.5, 6.9], key1: [6.4, 6.7],
    split: [7.0, 7.7], headB: [7.0, 7.6], match: [7.9, 9.1], row3: [9.0, 9.4], ray2: [9.3, 9.9], ang2: [9.7, 10.2], row4: [9.9, 10.3], key2: [9.2, 9.5],
    unsplit: [10.4, 11.0], cursor: [10.9, 11.2], press: [11.15, 11.25], drag: [11.25, 12.3], release: [12.3, 12.4], key3: [12.3, 12.6], ray3: [12.5, 13.0], ext: [12.9, 13.5], hit: [13.4, 13.9], row5: [12.8, 13.2], row6: [13.7, 14.1],
    roof: [15.0, 15.6], roofChip: [15.3, 15.8], meas: [15.6, 16.2], cone: [15.8, 16.4], loupe2: [16.0, 16.8], verdict: [15.6, 16.4],
  };
  function views() {
    return {
      full: { cx: 800, cy: 450, zoom: 1 },
      full2: { cx: 806, cy: 456, zoom: 1.02 },
      kite: { cx: 735, cy: 370, zoom: 1.95 },
      kite2: { cx: 728, cy: 366, zoom: 2.02 },
      splitA: { cx: 712, cy: 262, zoom: 2.05 },
      splitB: { cx: 770, cy: 250, zoom: 2.3, rot: 0.15 },
      mid: { cx: 850, cy: 400, zoom: 1.38 },
      end: { cx: 830, cy: 470, zoom: 1.06 },
    };
  }

  wk.film = {
    play(ctx, s) {
      const t = s.gt, u = s.u, L = I.layout(s), V = views(), seg = (k, e) => wk.seg(t, k[0], k[1], e);
      const still = I.still('fengzheng', s, plate);
      const scene = (g, ft, o) => { still.draw(g); live(g, ft, o); };
      // 素材时间：开场正常播放到 T1 暂停；分屏时跳到画面 B 的 T2；之后被拖到 T3
      const head = t < 3.5 ? 6.5 + t : wk.keys(t, [[7.0, T1], [7.6, T2], [T.drag[0], T2], [T.drag[1], T3]], wk.ease.cubicInOut);
      const ftA = t < T.unsplit[0] ? Math.min(head, T1) : head;

      I.desk(ctx, s, L);
      I.topbar(ctx, s, L, { crumbs: ['案卷 KT-0417', '风筝从哪来'], status: '2 段素材 · 已同步' });

      // ----- 素材视窗 -----
      const sp = seg(T.split, 'cubicInOut') * (1 - seg(T.unsplit, 'cubicInOut'));
      const [ra, rb] = I.split(L.view, sp, 6 * u);
      const vA = I.path([[0, 0, V.full], [3.4, 0, V.full2], [4.8, 3.3, V.kite], [7.0, 4.8, V.kite2], [7.7, 7.0, V.splitA], [11.4, 10.4, V.mid], [15.3, 13.9, V.full], [17.5, 15.3, V.end]], t);
      const camA = I.cam(ra, vA);
      const scanY = t < T.scan[1] ? L.view.y + L.view.h * seg(T.scan) : L.view.y + L.view.h;
      I.clip(ctx, { x: ra.x, y: ra.y, w: ra.w, h: Math.max(0, scanY - ra.y) }, (c) => I.shoot(c, camA, (g) => scene(g, ftA)));
      if (t < T.scan[1]) {
        // 还没扫到的部分：载入提示
        const ky = Math.max(scanY + 60 * u, L.view.y + L.view.h * 0.5), pct = Math.round(seg(T.scan) * 100);
        I.clip(ctx, { x: L.view.x, y: scanY, w: L.view.w, h: L.view.y + L.view.h - scanY }, () => {
          I.text(ctx, `载入素材 A · 航拍 01 … ${pct}%`, L.view.x + L.view.w / 2, ky, { size: 20 * u, color: P.dim, align: 'center' });
          ctx.fillStyle = P.grid; ctx.fillRect(L.view.x + L.view.w / 2 - 160 * u, ky + 26 * u, 320 * u, 4 * u);
          ctx.fillStyle = P.cyan; ctx.fillRect(L.view.x + L.view.w / 2 - 160 * u, ky + 26 * u, 320 * u * seg(T.scan), 4 * u);
        });
      }
      I.scan(ctx, s, L.view, seg(T.scan));
      I.hud(ctx, s, camA, { k: seg(T.hud), label: sp > 0.5 ? 'A · 航拍 01 · K1' : 'A · 航拍 01', tc: I.tc(ftA), state: sp > 0.3 ? '' : t < 3.5 ? '播放中' : '已暂停', grid: seg(T.grid) * (1 - sp), scale: sp < 0.5 });
      const mA = camA.map;

      // 检测：开场末尾风筝上出现准星
      const det = seg(T.detect) * (1 - seg(T.box1));
      if (det > 0) I.reticle(ctx, s, { x: mA(kiteAt(ftA))[0], y: mA(kiteAt(ftA))[1], r: 30, k: det, spin: t * 0.6 });

      // ----- 标注：画面 A -----
      I.clip(ctx, ra, () => {
        const a1 = mA(K1), b1 = mA([K1[0] + D1[0] * 150, K1[1] + D1[1] * 150]);
        const hitScr = mA(HIT), ext1 = Math.hypot(hitScr[0] - b1[0], hitScr[1] - b1[1]) + 90 * u;
        const extAll = seg(T.ext);
        // 目标 01：风筝 K1
        const bw = 64 * u * camA.zoom / 2, kOld = t > T.drag[0] ? 0.45 : 1;
        I.box(ctx, s, { x: a1[0] - bw, y: a1[1] - bw, w: bw * 2, h: bw * 2 }, { k: seg(T.box1) * (t > T.drag[0] ? 1 - 0.55 * seg(T.drag) : 1) });
        I.chip(ctx, s, { x: a1[0] - bw, y: a1[1] - bw - 6 * u, num: '01', text: t > T.drag[0] ? 'K1' : '风筝 · K1', k: seg(T.chip1) * kOld + (kOld < 1 ? 0.55 : 0) * 0, size: 18 });
        // 方位线 1
        I.ray(ctx, s, a1, b1, { k: seg(T.ray1), ext: ext1 * Math.max(seg(T.ext1) * 0.45, extAll), extK: 1, width: 2.4 });
        if (sp < 0.5 && t < T.ext[0]) I.angle(ctx, s, { x: a1[0], y: a1[1], r: 58, dir: Math.atan2(D1[1], D1[0]) + camA.rot, north: camA.rot - Math.PI / 2, k: seg(T.ang1) * (1 - seg(T.unsplit)), label: `方位 ${brg(D1)}`, labelR: 2.4 });
        // 方位线 2（由画面 B 换算过来）与 3
        if (t >= T.unsplit[0]) {
          const k2v = seg(T.unsplit);
          const a2 = mA(K2), b2 = mA([K2[0] + D2[0] * 150, K2[1] + D2[1] * 150]), ext2 = Math.hypot(hitScr[0] - b2[0], hitScr[1] - b2[1]) + 90 * u;
          I.point(ctx, s, { x: a2[0], y: a2[1], k: k2v, color: P.cyan });
          I.chip(ctx, s, { x: a2[0] + 12 * u, y: a2[1] - 10 * u, num: '02', text: 'K2 · 来自 B', k: k2v, size: 16 });
          I.ray(ctx, s, a2, b2, { k: k2v, ext: ext2 * Math.max(0.35, extAll), extK: k2v, width: 2.4, dash: [10, 5] });
          const a3 = mA(K3), b3 = mA([K3[0] + D3[0] * 150, K3[1] + D3[1] * 150]), ext3 = Math.hypot(hitScr[0] - b3[0], hitScr[1] - b3[1]) + 90 * u;
          const kr3 = seg(T.ray3);
          if (kr3 > 0) {
            const bw3 = 30 * u * camA.zoom;
            I.box(ctx, s, { x: a3[0] - bw3, y: a3[1] - bw3, w: bw3 * 2, h: bw3 * 2 }, { k: seg(T.key3) });
            I.chip(ctx, s, { x: a3[0] + bw3 + 8 * u, y: a3[1] - bw3, num: '03', text: 'K3', k: seg(T.key3), size: 16, side: 'bottom' });
            I.ray(ctx, s, a3, b3, { k: kr3, ext: ext3 * extAll, extK: 1, width: 2.4 });
            if (t < T.hit[1] + 0.4) I.angle(ctx, s, { x: a3[0], y: a3[1], r: 52, dir: Math.atan2(D3[1], D3[0]) + camA.rot, north: camA.rot - Math.PI / 2, k: seg([12.7, 13.2]) * (1 - seg([13.9, 14.3])), label: `方位 ${brg(D3)}`, labelR: 2.6 });
          }
          // 交汇：误差椭圆与交点
          const kh = seg(T.hit);
          if (kh > 0) {
            const xs = [X12, X23, X13].map(mA);
            ctx.save(); ctx.fillStyle = 'rgba(240,84,75,0.22)'; ctx.globalAlpha = kh; ctx.beginPath(); xs.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.restore();
            I.ellipse(ctx, s, { x: hitScr[0], y: hitScr[1], rx: 26 * u * camA.zoom, ry: 17 * u * camA.zoom, rot: -0.4, k: kh });
            I.reticle(ctx, s, { x: hitScr[0], y: hitScr[1], r: 18, k: kh, color: P.red });
            if (t < T.roof[0] + 0.3) I.chip(ctx, s, { x: hitScr[0] + 40 * u, y: hitScr[1] + 26 * u, num: '04', text: '交汇点 ±3 m', k: seg([13.6, 14.0]) * (1 - seg([14.8, 15.2])), size: 17, side: 'bottom', color: P.red });
          }
        }
        // 结论：7 号楼天台
        const kr = seg(T.roof);
        if (kr > 0) {
          const top = TARGET[0].map((p) => lean(p, TARGET[1])).map(mA);
          const x0 = Math.min(...top.map((p) => p[0])), y0 = Math.min(...top.map((p) => p[1])), x1 = Math.max(...top.map((p) => p[0])), y1 = Math.max(...top.map((p) => p[1]));
          I.box(ctx, s, { x: x0 - 6 * u, y: y0 - 6 * u, w: x1 - x0 + 12 * u, h: y1 - y0 + 12 * u }, { k: kr, color: P.red, width: 2.4, fill: 0.08 });
          I.chip(ctx, s, { x: x0 - 6 * u, y: y1 + 14 * u, num: '7', text: '推断位置 · 示意', k: seg(T.roofChip), size: 19, side: 'bottom', color: P.red });
          const a3 = mA(K3), f = mA(F);
          I.cone(ctx, s, { x: f[0], y: f[1], dir: Math.atan2(a3[1] - f[1], a3[0] - f[0]), spread: 0.32, len: Math.hypot(a3[0] - f[0], a3[1] - f[1]) / u * 1.1, k: seg(T.cone) });
          I.measure(ctx, s, f, a3, { k: seg(T.meas), label: '水平距离 125 m · 示意', off: -34, color: P.text });
        }
      });

      // ----- 画面 B（分屏右半） -----
      if (sp > 0.01) {
        const camB = I.cam(rb, V.splitB), mB = camB.map, ftB = T2;
        I.shoot(ctx, camB, (g) => scene(g, ftB));
        ctx.save(); ctx.fillStyle = P.desk; if (rb.x > ra.x) ctx.fillRect(ra.x + ra.w, L.view.y, rb.x - ra.x - ra.w, L.view.h); else ctx.fillRect(L.view.x, ra.y + ra.h, L.view.w, rb.y - ra.y - ra.h); ctx.restore();
        I.hud(ctx, s, camB, { k: sp, label: 'B · 航拍 02 · K2', tc: I.tc(ftB), scale: false, north: true });
        I.clip(ctx, rb, () => {
          const a2 = mB(K2), b2 = mB([K2[0] + D2[0] * 150, K2[1] + D2[1] * 150]);
          const bw = 30 * u * camB.zoom;
          I.box(ctx, s, { x: a2[0] - bw, y: a2[1] - bw, w: bw * 2, h: bw * 2 }, { k: seg([8.0, 8.5]) });
          I.chip(ctx, s, { x: a2[0] - bw, y: a2[1] - bw - 6 * u, num: '02', text: '风筝 · K2', k: seg([8.2, 8.6]), size: 18 });
          I.ray(ctx, s, a2, b2, { k: seg(T.ray2), ext: 260 * u, extK: seg([9.8, 10.2]), width: 2.4 });
          I.angle(ctx, s, { x: a2[0], y: a2[1], r: 58, dir: Math.atan2(D2[1], D2[0]) + camB.rot, north: camB.rot - Math.PI / 2, k: seg(T.ang2), label: `方位 ${brg(D2)}`, labelR: 2.4 });
        });
        // 对应点连线：跨过分隔条
        if (sp > 0.95) {
          MARKS.forEach((p, i) => I.match(ctx, s, mA(p), mB(p), { k: wk.stagger(t, i, 4, T.match[0], T.match[1], 0.5) * (1 - seg([10.2, 10.45])), n: i + 1 }));
          I.chip(ctx, s, { x: L.view.x + L.view.w / 2, y: L.view.y + L.view.h - 26 * u, text: '对齐 4 个参照点 · 换算到画面 A', k: seg([9.0, 9.4]) * (1 - seg([10.2, 10.4])), size: 17, side: 'top', align: 'center' });
        }
      }

      // ----- 放大镜 -----
      const kl1 = seg(T.loupe1) * (1 - seg([6.7, 7.0]));
      if (kl1 > 0) {
        const c = mA(K1), sw = 60 * u * camA.zoom / 2, dst = { x: L.view.x + L.view.w - 420 * u, y: L.view.y + 80 * u, w: 380 * u, h: 260 * u };
        I.loupe(ctx, s, { src: { x: c[0] - sw, y: c[1] - sw * 0.7, w: sw * 2, h: sw * 1.4 }, dst, k: kl1, label: '放大 ×2.5' }, (g, r) => { const cm = I.cam(r, { cx: K1[0] - 14, cy: K1[1] - 4, zoom: (2.5 * camA.scale) / Math.max(r.w / I.FW, r.h / I.FH) }); g.save(); cm.apply(g); scene(g, ftA); g.restore(); });
      }
      const kl2 = seg(T.loupe2);
      if (kl2 > 0) {
        const c = mA(F), sw = 26 * u * camA.zoom, dst = { x: L.view.x + 40 * u, y: L.view.y + 130 * u, w: 340 * u, h: 230 * u };
        I.loupe(ctx, s, { src: { x: c[0] - sw, y: c[1] - sw * 0.7, w: sw * 2, h: sw * 1.4 }, dst, k: kl2, label: '放大 ×2.5 · 天台上有人', color: P.red }, (g, r) => { const cm = I.cam(r, { cx: F[0] + 4, cy: F[1] + 10, zoom: (2.5 * camA.scale) / Math.max(r.w / I.FW, r.h / I.FH) }); g.save(); cm.apply(g); scene(g, head); g.restore(); });
      }

      // ----- 侧栏 -----
      const sd = L.side, sx = sd.x + 20 * u, sw2 = sd.w - 40 * u;
      let y = sd.y + 26 * u;
      I.section(ctx, s, { x: sx, y, w: sw2, title: '素材', right: '2', k: seg(T.cardA) });
      const thumbA = I.thumb('A', 140, 88, (g) => scene(g, T1));
      const thumbB = I.thumb('B', 140, 88, (g) => { g.translate(800, 450); g.rotate(0.15); g.scale(1.1, 1.1); g.translate(-800, -450); scene(g, T2); });
      const actB = sp;
      I.card(ctx, s, { x: sx, y: y + 30 * u, w: sw2, thumb: thumbA, title: '航拍 01 · 东北向', meta: '14:02:00 起 · 60 s', k: seg(T.cardA), active: 1 - actB, tag: 'A' });
      I.card(ctx, s, { x: sx, y: y + 128 * u, w: sw2, thumb: thumbB, title: '航拍 02 · 另一架次', meta: '14:02:22 起 · 22 s', k: seg(T.cardB), active: actB, tag: 'B' });
      y += 250 * u;
      I.section(ctx, s, { x: sx, y, w: sw2, title: '标注', right: String([T.row1, T.row2, T.row3, T.row4, T.row5, T.row6].filter((r) => t >= r[0]).length), k: seg(T.cardA) });
      const rows = [
        [T.row1, P.cyan, '目标 · 风筝', '3 帧'],
        [T.row2, P.cyan, '方位线 K1', brg(D1)],
        [T.row3, P.cyan, '参照点对齐 A↔B', '4 / 4'],
        [T.row4, P.cyan, '方位线 K2', brg(D2)],
        [T.row5, P.cyan, '方位线 K3', brg(D3)],
        [T.row6, P.red, '交汇点', '±3 m'],
      ];
      const cur = rows.reduce((a, r, i) => (t >= r[0][0] ? i : a), -1);
      rows.forEach(([tt, c, label, value], i) => I.row(ctx, s, { x: sx, y: y + 26 * u + i * 44 * u, w: sw2, color: c, num: i + 1, label, value, k: seg(tt), active: i === cur ? 1 : 0, valueColor: c === P.red ? P.red : P.text }));
      // 推断
      const kv = seg(T.verdict);
      const by = sd.y + sd.h - 150 * u;
      ctx.save(); ctx.strokeStyle = kv > 0 ? P.red : P.rule; ctx.globalAlpha = 0.4 + 0.6 * kv; ctx.lineWidth = 1.2 * u; ctx.strokeRect(sx, by, sw2, 130 * u); ctx.restore();
      I.text(ctx, '推断', sx + 16 * u, by + 26 * u, { size: 16 * u, weight: '700', color: kv > 0 ? P.red : P.faint });
      if (kv <= 0) I.text(ctx, t < T.hit[0] ? '等待三条方位线…' : '三线已交汇，核对楼顶…', sx + 16 * u, by + 66 * u, { size: 18 * u, color: P.faint });
      else {
        I.text(ctx, '南街区 7 号楼天台', sx + 16 * u, by + 64 * u, { size: 26 * u, weight: '700', color: P.text, alpha: kv });
        I.meter(ctx, s, { x: sx + 16 * u, y: by + 98 * u, w: sw2 - 32 * u, label: '三线交汇 · 示意', value: 0.82 * kv, k: kv, color: P.red });
      }

      // ----- 时间轴 -----
      const tlo = I.timeline(ctx, s, L.tl, {
        span: [0, 60], head, k: seg(T.tl),
        tracks: [
          { name: '航拍 01', tag: 'A', from: 0, to: 60, active: 1 - actB * (t < T.unsplit[0] ? 1 : 0), thumb: (j) => I.thumb('tA' + j, 84, 52, (g) => scene(g, j * 2.9)), keys: [{ t: T1, label: 'K1', k: seg(T.key1) }, { t: T3, label: 'K3', k: seg(T.key3) }] },
          { name: '航拍 02', tag: 'B', from: 22, to: 44, active: t < T.unsplit[0] ? actB : 0, thumb: (j) => I.thumb('tB' + j, 84, 52, (g) => { g.translate(800, 450); g.rotate(0.15); g.translate(-800, -450); scene(g, 22 + j * 2.9); }), keys: [{ t: T2, label: 'K2', k: seg(T.key2) }] },
        ],
      });
      // 鼠标：抓住播放头拖到 T3
      const kc = seg(T.cursor) * (1 - seg([12.9, 13.3]));
      if (kc > 0) {
        const press = seg(T.press) * (1 - seg(T.release));
        I.cursor(ctx, s, { x: tlo.headX + 4 * u, y: tlo.headY + 6 * u + (1 - seg(T.cursor, 'cubicOut')) * 60 * u, k: kc, press });
      }
      I.finish(ctx, s);
    },
  };
})();
