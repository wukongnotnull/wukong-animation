// 《夜行》全片是一幅横向的长卷：芦苇荡 → 树林 → 小桥 → 山坡与村子。
// 镜头沿着它一直往右走，各镜只是同一条镜头轨迹上首尾相接的几段（按全片时间 s.gt 取景）。
// 坐标是「画里的坐标」：1080 高的设计像素，地面在 y = 812，x 向右一直延伸到 5000 多。
(function () {
  const S = wk.scratchboard, P = S.palette, C = wk.c2d;
  const GY = 812, BX0 = 2950, BX1 = 3750, CREST = 4250, WATER = GY + 36, HOME = 960;
  const nz = wk.noise(78);
  const sheet = (list, o) => S.sheet(list, o);
  const given = (list) => S.sheet(list, { order: 'given' });

  // —— 地形：芦苇荡与林地是平的，桥面拱起，过桥后上坡到坡顶，再往下落进山谷 ——
  const deck = (x) => GY - 62 * Math.sin(Math.PI * wk.clamp((x - BX0) / (BX1 - BX0)));
  function ground(x) {
    if (x < BX0) return GY + nz.n1(x / 240) * 7 * (1 - wk.smoothstep(BX0 - 260, BX0 - 40, x));
    if (x <= BX1) return deck(x);
    if (x < CREST) return GY - 106 * wk.ease.sineInOut((x - BX1) / (CREST - BX1));
    return GY - 106 + 420 * Math.pow((x - CREST) / 600, 1.5);
  }
  const groundLine = (x0, x1, step = 36) => { const o = []; for (let x = x0; x <= x1; x += step) o.push([x, ground(x)]); return o; };

  // —— 镜头轨迹（全片时间 → 取景）：关键帧之间取一小段时间的平均，速度不会突变 ——
  const smooth = (keys, t, log) => {
    let v = 0;
    for (let i = -3; i <= 3; i++) { const q = wk.keys(t + i * 0.13, keys); v += log ? Math.log(q) : q; }
    return log ? Math.exp(v / 7) : v / 7;
  };
  const KX = [[0, 960], [1.2, 985], [4, 1860], [8, 2960], [11.5, 3715], [13.7, 4560], [15, 4560]];
  const KZ = [[0, 1], [3.4, 1], [6.0, 1.45], [7.7, 1.45], [9.2, 2.1], [11.2, 2.1], [13.4, 0.78], [15, 0.78]];
  const KY = [[0, 540], [3.4, 540], [6.0, 640], [7.7, 640], [9.2, 690], [11.2, 690], [13.4, 440], [15, 440]];
  const KLEAD = [[0, -1000], [1.7, 560], [11.3, 560], [13.9, 1560], [15, 1560]];
  const KFOX = [[0, 790], [1.2, 815], [4, 1690], [8, 2790], [11.5, 3545], [13.5, CREST], [15, CREST]];
  function camera(s, gt) {
    const tall = s.orientation === 'portrait';
    return { x: smooth(KX, gt), y: smooth(KY, gt) - (tall ? 60 : 0), zoom: smooth(KZ, gt, true) * (tall ? 1.35 : 1), home: HOME };
  }

  // ───────────────────────── 长卷（只算一次） ─────────────────────────
  let world = null;
  function build() {
    const r = wk.rng(78), B = {};

    // —— 天：星、几缕薄云、满月与月晕 ——
    const mx = 520, my = 215, MR = 70, mare = [[-22, -14, 20], [18, 10, 16], [-8, 28, 13], [28, -26, 10]];
    B.sky = sheet([
      ...S.stars({ x: -500, y: -520, w: 3300, h: 1150, n: 560, seed: 1 }),
      ...S.ripples({ x: 100, y: 268, w: 1500, h: 84, rows: 5, len: [160, 420], width: 2, fill: 0.42, seed: 2 }),
    ]);
    B.moon = sheet([
      ...S.ring(mx, my, MR, MR, 3.6, { n: 16 }),
      ...S.hatch({
        bounds: [mx - MR, my - MR, 2 * MR, 2 * MR], inside: (x, y) => Math.hypot(x - mx, y - my) < MR - 4, angle: -0.6, spacing: 4.6, len: [16, 38], pitch: 0.7, width: 2.5, bend: 0.05, seed: 3,
        density: (x, y) => { let d = 1; for (const [a, b, rr] of mare) d = Math.min(d, wk.smoothstep(rr * 0.6, rr * 1.3, Math.hypot(x - mx - a, y - my - b))); return 0.12 + 0.88 * d; },
      }),
      ...S.glow(mx, my, MR + 16, MR + 72, 54, 2.2, 4),
    ]);

    // —— 远山：山脊线，向着月亮的坡排线密、背着的疏 ——
    const ridge = C.ridge({ x0: -500, x1: 3500, y: 660, amp: 46, freq: 7, peaks: [[0.1, 60, 0.06], [0.28, 90, 0.07], [0.45, 50, 0.05], [0.66, 150, 0.07], [0.78, 250, 0.09], [0.9, 190, 0.07]], step: 26, rough: 0.2, seed: 11 });
    B.farMask = [[...ridge, [3500, 1700], [-500, 1700]]];
    const slopeCuts = (dy, len, seed) => S.fringe(ridge.map(([x, y]) => [x, y + dy]), {
      spacing: 9, len, absolute: true, inset: -5, width: 2, seed,
      lean: (x, y, tan) => (tan < 0 ? Math.PI - 1.12 : 1.12), density: (x, y, tan) => (tan < -0.04 ? 0.92 : tan > 0.04 ? 0.22 : 0.5),
    });
    B.far = sheet([...S.trace(ridge, { w: 2.6, piece: [60, 170], gap: [4, 14], seed: 12 }), ...slopeCuts(0, [26, 70], 13), ...slopeCuts(64, [20, 52], 14)]);

    // —— 中层：细芦苇、远处的树干与灌木、对岸线；山谷里的田埂、小路与村子 ——
    const mid = [], midMask = [], lamps = [];
    const midReeds = [];
    for (let x = -120; x < 1900; x += r.range(18, 44)) midReeds.push(...S.reed({ x, y: GY - 26, h: r.range(150, 300), lean: r.range(6, 46), w: 1.7, leaves: 2, plume: 9, seed: Math.round(x) + 500 }));
    B.midReeds = sheet(midReeds);
    mid.push(...S.trace([[-400, GY - 22], [1200, GY - 20], [3350, GY - 22]], { w: 1.8, piece: [90, 260], gap: [14, 60], seed: 41 }));
    for (let x = 1690; x < 3260; x += r.range(x < 2750 ? 70 : 150, x < 2750 ? 170 : 300)) {
      const w = r.range(36, 72), ph = r() * 40, left = (y) => x - w / 2 + nz.n1(y / 300 + ph) * 8, right = (y) => x + w / 2 + nz.n1(y / 300 + ph) * 8, poly = [];
      for (let y = -700; y <= GY - 18; y += 80) poly.push([left(y), y]);
      for (let y = GY - 18; y >= -700; y -= 80) poly.push([right(y), y]);
      midMask.push(poly);
      mid.push(...S.bark({ left, right, y0: -700, y1: GY - 18, cols: 5, w: 1.8, len: [40, 120], seed: Math.round(x) }));
    }
    const crown = (cx, cy, rx, ry, seed, w = 1.9) => S.hatch({
      bounds: [cx - rx, cy - ry, rx * 2, ry * 2], inside: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, spacing: 6, len: [8, 15], pitch: 0.75, width: w, bend: 0.3, spread: 0.5, seed,
      dir: (x, y) => Math.atan2(y - cy - ry * 0.4, x - cx), density: (x, y) => wk.clamp(0.25 + 0.7 * (0.5 - (x - cx) / rx * 0.35 - (y - cy) / ry * 0.6)),
    });
    for (let x = 2690; x < 3300; x += r.range(90, 160)) mid.push(...crown(x, GY - 50 - r() * 16, r.range(54, 84), r.range(34, 50), Math.round(x) + 9));
    // 山谷：田埂一道道横着，小路从坡下弯进村口
    for (let k = 0; k < 7; k++) {
      const pts = [];
      for (let x = 3180; x <= 4640; x += 60) pts.push([x, 922 + k * 30 + 13 * Math.sin(x / 210 + k * 1.3) + (x - 3180) * 0.012 * k]);
      mid.push(...S.trace(pts, { w: 1.9, piece: [70, 220], gap: [16, 90], smooth: true, seed: 60 + k }));
    }
    mid.push(...S.hatch({ bounds: [3180, 930, 1460, 210], spacing: 30, len: [7, 13], pitch: 2.6, width: 1.6, angle: 0, dir: () => -Math.PI / 2 + 0.2, density: () => 0.55, seed: 68 }));
    mid.push(...S.trace([[3140, 1040], [3230, 968], [3300, 922], [3352, 896]], { w: 2.6, piece: [12, 22], gap: [10, 16], smooth: true, seed: 69 }));
    // 村子：后排小、前排大。屋顶朝月亮，瓦一排排刮亮；墙留黑，只刮受光的一条边；窗里是灯
    const HOUSES = [
      [3476, 838, 84, 36, 32, 1, 0], [3640, 832, 92, 38, 34, 1, 1], [3800, 836, 80, 34, 30, 0, 0], [3962, 834, 96, 40, 34, 1, 0], [4112, 840, 84, 36, 30, 1, 0],
      [3398, 874, 122, 54, 46, 1, 1], [3548, 886, 150, 62, 54, 2, 0], [3724, 868, 106, 50, 42, 1, 0], [3852, 892, 170, 70, 60, 2, 1], [4048, 876, 122, 54, 46, 1, 0], [4192, 888, 140, 60, 52, 2, 0],
    ];
    B.chimneys = [];
    HOUSES.forEach(([x, y, w, h, rh, nw, chim], i) => {
      const wall = [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], roof = [[x - 10, y - h], [x + 14, y - h - rh], [x + w - 14, y - h - rh], [x + w + 10, y - h]];
      midMask.push(wall, roof);
      mid.push(
        ...S.hatch({ bounds: [x - 10, y - h - rh, w + 20, rh], inside: S.inside(roof), angle: 0, spacing: 11, len: [9, 13], pitch: 0.4, width: 2, dir: () => Math.PI / 2 + 0.12, density: (px) => wk.lerp(0.98, 0.6, (px - x) / w), seed: 70 + i }),
        ...S.trace([roof[1], roof[2]], { w: 2.6, piece: [40, 90], seed: 90 + i }), ...S.trace([roof[0], roof[3]], { w: 2.2, piece: [40, 90], seed: 110 + i }),
        S.line(x, y - h, x, y, 2.2), ...S.trace([[x, y], [x + w, y]], { w: 1.7, piece: [20, 50], gap: [6, 20], seed: 130 + i }),
        ...S.hatch({ bounds: [x + 3, y - h + 5, w - 6, h - 9], spacing: 9, len: [8, 20], pitch: 2.2, width: 1.4, angle: 0, density: (px) => wk.lerp(0.5, 0.12, (px - x) / w), seed: 150 + i }),
      );
      for (let k = 0; k < nw; k++) {
        const wx = x + w * (nw === 1 ? 0.56 : 0.3 + 0.4 * k), wy = y - h * 0.6, ww = Math.max(10, h * 0.24), wh = ww * 1.25;
        mid.push(...S.trace([[wx - ww / 2, wy - wh / 2], [wx + ww / 2, wy - wh / 2], [wx + ww / 2, wy + wh / 2], [wx - ww / 2, wy + wh / 2], [wx - ww / 2, wy - wh / 2]], { w: 1.5, piece: [10, 20], gap: [0, 2], jitter: 0.3, seed: 170 + i * 3 + k }));
        lamps.push(
          ...S.hatch({ bounds: [wx - ww / 2 + 1.5, wy - wh / 2 + 1.5, ww - 3, wh - 3], angle: 0, spacing: wh / 2 - 1.5, len: [wh / 2 - 3, wh / 2 - 2], pitch: 0.22, width: 2, dir: () => Math.PI / 2, jitter: 0.1, seed: 200 + i * 3 + k }),
          ...S.glow(wx, wy, ww * 0.95, ww * 2.1, 12, 1.5, 230 + i * 3 + k),
        );
      }
      if (chim) {
        const qx = x + w * 0.74, qy = y - h - rh;
        mid.push(S.line(qx, qy + 6, qx, qy - 16, 2), S.line(qx + 11, qy + 6, qx + 11, qy - 16, 1.5), S.line(qx - 2, qy - 16, qx + 13, qy - 16, 2));
        B.chimneys.push([qx + 6, qy - 20, i]);
      }
    });
    [[3352, 862, 40, 30], [3526, 830, 30, 22], [3702, 850, 34, 26], [3766, 822, 28, 20], [4008, 852, 38, 28], [4156, 858, 32, 26], [4268, 840, 44, 34], [4366, 868, 50, 36], [3600, 818, 26, 20], [3900, 814, 30, 22]].forEach(([cx, cy, rx, ry], i) => {
      mid.push(...crown(cx, cy, rx, ry, 300 + i, 1.7), S.line(cx + 2, cy + ry * 0.6, cx + 2, cy + ry + 14, 2));
    });
    // 村口的一盏灯
    mid.push(S.line(3322, 912, 3322, 852, 2), S.line(3322, 852, 3336, 850, 1.6));
    lamps.push(...S.ring(3338, 862, 5, 7, 2.2), S.line(3336, 858, 3340, 866, 3), ...S.glow(3338, 862, 12, 30, 12, 1.5, 290));
    B.mid = sheet(mid);
    B.midMask = midMask;
    B.lamps = sheet(lamps, { order: 'given' });

    // —— 主层 ——
    // 水面：芦苇荡与桥下的溪水
    B.marsh = sheet(S.ripples({ x: -500, y: GY + 26, w: 2250, h: 470, rows: 22, len: [30, 110], width: 1.9, focus: { x: 640, spread: 300 }, fill: 0.5, seed: 21 }));
    B.stream = sheet(S.ripples({ x: BX0 - 20, y: WATER + 8, w: BX1 - BX0 + 40, h: 440, rows: 22, len: [24, 84], width: 1.9, focus: { x: 3350, spread: 230 }, fill: 0.62, seed: 22 }));
    // 岸上的芦苇（狐狸身后）
    const reeds = [];
    for (let x = -260; x < 1720; x += r.range(20, 62)) {
      if (r() > (x < 1400 ? 0.85 : 0.5)) continue;
      reeds.push(...S.reed({ x, y: ground(x) - 2, h: r.range(250, 430), lean: r.range(8, 64), w: 2.6, leaves: 4, plume: 16, seed: Math.round(x) + 900 }));
    }
    B.reeds = sheet(reeds);
    // 林子：四棵大树（受光在左），树皮、节疤、露出地面的根
    B.trunkMask = [];
    const trunks = [];
    const trunkAt = (x, w, seed, y1) => {
      const ph = seed * 7.3, flare = (y) => 1 + 0.9 * Math.pow(wk.clamp((y - (y1 - 150)) / 150), 2.2), wob = (y) => nz.n1(y / 260 + ph) * 10;
      return { left: (y) => x - (w / 2) * flare(y) + wob(y), right: (y) => x + (w / 2) * flare(y) * 0.95 + wob(y) };
    };
    const trunkPoly = (t, y0, y1) => { const p = []; for (let y = y0; y <= y1; y += 50) p.push([t.left(y), y]); for (let y = y1; y >= y0; y -= 50) p.push([t.right(y), y]); return p; };
    [[1840, 150], [2120, 196], [2440, 132], [2725, 168]].forEach(([x, w], i) => {
      const y1 = ground(x) + 6, t = trunkAt(x, w, i + 1, y1), edge = [];
      for (let y = -700; y <= y1; y += 40) edge.push([t.left(y), y]);
      B.trunkMask.push(trunkPoly(t, -700, y1));
      trunks.push(...S.bark({ ...t, y0: -700, y1, cols: Math.round(w / 9), w: 2.8, seed: 20 + i }), ...S.trace(edge, { w: 3.2, piece: [70, 180], gap: [3, 9], seed: 30 + i }));
      for (let k = 0; k < 2; k++) {
        const ky = r.range(380, 700), kx = wk.lerp(t.left(ky), t.right(ky), r.range(0.3, 0.6));
        trunks.push(...S.ring(kx, ky, 8, 13, 2.2), ...S.ring(kx, ky, 15, 23, 1.8, { a0: 1.9, a1: 5.2 }), ...S.ring(kx, ky, 22, 33, 1.5, { a0: 2.3, a1: 4.6 }));
      }
      for (let k = -1; k <= 1; k += 2) trunks.push(S.curve(x + k * w * 0.62, y1 - 34, x + k * w * 0.95, y1 - 8, x + k * w * 1.25, y1 + 4, 2.6), S.curve(x + k * w * 0.4, y1 - 16, x + k * w * 0.8, y1 + 2, x + k * w * 1.02, y1 + 8, 2));
    });
    // 横枝（猫头鹰蹲在上面）与一枝垂下来的叶子
    const limb = [[2196, 508], [2262, 484], [2340, 466], [2424, 455], [2470, 452]];
    B.limbMask = [[...limb.map(([x, y], i) => [x, y - 12 + i * 2.2]), ...limb.map(([x, y], i) => [x, y + 12 - i * 2.2]).reverse()]];
    trunks.push(...S.trace(limb.map(([x, y], i) => [x, y - 10 + i * 2]), { w: 3, piece: [50, 110], seed: 44 }), ...S.trace(limb.map(([x, y]) => [x, y - 1]), { w: 1.8, piece: [30, 70], gap: [10, 30], seed: 45 }), ...S.trace(limb.map(([x, y], i) => [x, y + 9 - i * 2]), { w: 1.7, piece: [30, 80], gap: [8, 26], seed: 46 }));
    const spray = (x0, y0, x1, y1, seed) => {
      const out = [S.curve(x0, y0, (x0 + x1) / 2, y0 - 10, x1, y1, 2.2)], rr = wk.rng(seed);
      for (let k = 0; k < 16; k++) {
        const f = rr.range(0.15, 1), bx = wk.lerp(x0, x1, f), by = wk.lerp(y0, y1, f) - 10 * Math.sin(f * 3), an = rr.range(0.5, 2.6), L = rr.range(16, 30);
        out.push([bx, by, bx + Math.cos(an) * L * 0.5 - 5, by + Math.sin(an) * L * 0.5, bx + Math.cos(an) * L, by + Math.sin(an) * L, 3.2], [bx, by, bx + Math.cos(an) * L * 0.5 + 5, by + Math.sin(an) * L * 0.5, bx + Math.cos(an) * L, by + Math.sin(an) * L, 2]);
      }
      return out;
    };
    trunks.push(...spray(1775, 430, 1640, 470, 47), ...spray(2500, 392, 2610, 440, 48), ...spray(2790, 520, 2890, 560, 49));
    B.trunks = sheet(trunks);
    // 地面：岸线、土、蕨、落叶；溪岸
    const floor = [];
    floor.push(...S.trace(groundLine(-500, BX0 - 56), { w: 3, piece: [60, 190], gap: [4, 16], seed: 50 }));
    floor.push(...S.fringe(groundLine(-500, BX0 - 56), { spacing: 15, len: [5, 15], absolute: true, lean: Math.PI / 2 - 0.4, inset: -5, width: 1.7, density: () => 0.6, seed: 51 }));
    for (let x = 1700; x < 2900; x += r.range(110, 230)) floor.push(...S.tuft({ x, y: ground(x) + 2, n: 9, h: [44, 96], spread: 0.95, droop: 0.55, w: 2.3, seed: Math.round(x) + 5 }));
    floor.push(...S.hatch({ bounds: [1660, GY + 12, 1240, 54], spacing: 13, len: [6, 12], pitch: 3, width: 1.9, bend: 0.4, spread: 3, density: () => 0.4, seed: 53 }));
    const bankL = [[BX0 - 60, ground(BX0 - 60)], [BX0 - 24, GY + 3], [BX0 + 2, GY + 20], [BX0 + 14, WATER + 6]], bankR = [[BX1 - 14, WATER + 6], [BX1 - 2, GY + 20], [BX1 + 24, GY + 3], [BX1 + 60, ground(BX1 + 60)]];
    floor.push(...S.trace(bankL, { w: 3, piece: [30, 60], smooth: true, seed: 54 }), ...S.trace(bankR, { w: 3, piece: [30, 60], smooth: true, seed: 55 }));
    floor.push(...S.hatch({ bounds: [BX0 - 70, GY + 6, 74, 44], inside: (x, y) => y > GY + 4 + (x - (BX0 - 70)) * 0.3, spacing: 7, len: [8, 16], pitch: 1.2, width: 1.7, angle: 0.5, density: () => 0.6, seed: 56 }));
    floor.push(...S.hatch({ bounds: [BX1 - 4, GY + 6, 74, 44], inside: (x, y) => y > GY + 26 - (x - BX1) * 0.3, spacing: 7, len: [8, 16], pitch: 1.2, width: 1.7, angle: -0.5, density: () => 0.4, seed: 57 }));
    B.floor = sheet(floor);
    // 小桥：拱起的桥身（木纹顺着拱走）、桥板的缝、两组桥墩和它们在水里的影子；远侧的栏杆
    const bridge = [], dx = (x0, x1, dy, step = 30) => { const o = []; for (let x = x0; x <= x1; x += step) o.push([x, deck(x) + dy]); return o; };
    B.bridgeMask = [[...dx(BX0 - 34, BX1 + 34, 0), ...dx(BX0 - 34, BX1 + 34, 22).reverse()]];
    bridge.push(...S.trace(dx(BX0 - 34, BX1 + 34, 0), { w: 3.6, piece: [80, 200], gap: [3, 8], seed: 61 }), ...S.trace(dx(BX0 - 34, BX1 + 34, 22), { w: 2.6, piece: [60, 160], gap: [4, 12], seed: 62 }));
    for (const dy of [6, 11, 16]) bridge.push(...S.trace(dx(BX0 - 30, BX1 + 30, dy), { w: 1.6, piece: [24, 90], gap: [8, 44], seed: 63 + dy }));
    for (let x = BX0 - 20; x < BX1 + 30; x += 34) bridge.push(S.line(x, deck(x) + 2, x - 1, deck(x) + 20, 1.7));
    bridge.push(...S.trace(dx(BX0 + 10, BX1 - 10, -74), { w: 1.7, piece: [50, 150], gap: [6, 20], seed: 66 }));
    for (let x = BX0 + 90; x < BX1 - 20; x += 100) bridge.push(S.line(x, deck(x) - 74, x, deck(x) - 2, 1.5));
    for (const px of [3180, 3520]) {
      for (const o of [-26, 26]) {
        const x = px + o, y0 = deck(x) + 20, y1 = WATER + 12;
        B.bridgeMask.push([[x - 8, y0], [x + 8, y0], [x + 8, y1], [x - 8, y1]]);
        bridge.push(S.line(x - 7, y0, x - 7, y1, 2.6), S.line(x + 7, y0, x + 7, y1, 1.6), S.line(x - 1, y0 + 8, x - 2, y1 - 6, 1.3), ...S.ring(x, y1, 15, 3.4, 1.6), ...S.ring(x, y1 + 2, 27, 6, 1.4, { a0: 0.2, a1: 2.9 }));
        for (let k = 0; k < 6; k++) bridge.push(S.line(x - 7 - k * 0.8 + ((k * 37) % 7) - 3, y1 + 14 + k * 13, x + 7 + k * 0.8 + ((k * 53) % 7) - 3, y1 + 14 + k * 13, 2.2 - k * 0.2));
      }
      bridge.push(S.line(px - 19, deck(px) + 28, px + 19, WATER - 2, 1.8), S.line(px + 19, deck(px) + 28, px - 19, WATER - 2, 1.8));
    }
    B.bridge = sheet(bridge);
    // 近侧的栏杆（在狐狸前面）
    const rail = [];
    rail.push(...S.trace(dx(BX0 - 6, BX1 + 6, -60), { w: 3, piece: [70, 190], gap: [3, 8], seed: 71 }), ...S.trace(dx(BX0 - 6, BX1 + 6, -52), { w: 2, piece: [60, 170], gap: [4, 12], seed: 72 }), ...S.trace(dx(BX0 + 20, BX1 - 20, -28), { w: 2.2, piece: [60, 170], gap: [4, 14], seed: 73 }));
    for (let x = BX0 + 40; x < BX1; x += 100) rail.push(S.line(x - 6, deck(x) + 6, x - 6, deck(x) - 66, 2.6), S.line(x + 6, deck(x) + 6, x + 6, deck(x) - 66, 1.8), S.line(x - 7, deck(x) - 66, x + 7, deck(x) - 66, 2.6), S.line(x, deck(x) - 2, x - 1, deck(x) - 48, 1.2));
    B.rail = sheet(rail);
    // 山坡：坡顶的草被月光勾亮，坡身往下越来越暗
    const hillTop = groundLine(BX1 + 24, CREST + 640, 24);
    B.hillMask = [[[BX1 - 14, WATER + 6], [BX1 - 2, GY + 20], ...hillTop, [CREST + 640, 1700], [BX1 - 14, 1700]]];
    const hill = [];
    hill.push(...S.trace(groundLine(BX1 + 56, CREST + 640, 24), { w: 3, piece: [60, 180], gap: [4, 14], seed: 81 }));
    hill.push(...S.fringe(hillTop, { spacing: 5, len: [9, 30], absolute: true, lean: -Math.PI / 2 + 0.3, inset: 3, width: 2.2, bend: 0.14, spread: 0.3, density: (x) => 0.3 + 0.7 * Math.exp(-(((x - CREST) / 210) ** 2)), seed: 82 }));
    hill.push(...S.hatch({
      bounds: [BX1 + 10, 690, CREST - BX1 + 640, 520], inside: (x, y) => y > ground(x) + 12, spacing: 15, len: [16, 42], pitch: 1.5, width: 1.9, bend: 0.08, seed: 83,
      dir: (x) => Math.atan2(ground(x + 20) - ground(x - 20), 40), density: (x, y) => 0.75 * Math.exp(-(y - ground(x)) / 110),
    }));
    B.hill = sheet(hill);
    // 脚边的草（在狐狸前面，压住脚）
    const grass = [];
    for (let x = -480; x < CREST + 600; x += r.range(34, 120)) {
      if (x > BX0 - 80 && x < BX1 + 70) continue;
      grass.push(...S.tuft({ x, y: ground(x) + 12 + r() * 8, n: r.int(4, 7), h: [14, 40], spread: 0.6, w: 2.1, seed: Math.round(x) + 77 }));
    }
    B.grass = sheet(grass);

    // —— 前景：贴着镜头的几株大芦苇、一棵树、收尾处的草 ——
    const fore = [];
    [[400, 560, 50], [790, 640, 80], [1210, 520, 40], [1530, 610, 70], [1880, 540, 56], [2210, 600, 84]].forEach(([x, h, lean], i) => fore.push(...S.reed({ x, y: 1180, h, lean, w: 4.6, leaves: 3, plume: 22, seed: 600 + i })));
    for (let x = 4520; x < 7000; x += r.range(150, 380)) { const n = r.int(4, 9), h = r.range(70, 190); fore.push(...S.tuft({ x, y: 1150 + r.range(0, 40), n, h: [h * 0.45, h], spread: r.range(0.35, 0.8), droop: r.range(0.1, 0.5), lean: r.range(-14, 22), w: r.range(3.2, 4.4), seed: Math.round(x) + 3 })); }
    B.fore = sheet(fore);
    const ft = trunkAt(3170, 210, 9, 1700);
    B.foreMask = [trunkPoly(ft, -900, 1700)];
    const fedge = [];
    for (let y = -900; y <= 1700; y += 50) fedge.push([ft.left(y), y]);
    B.foreTrunk = sheet([...S.bark({ ...ft, y0: -900, y1: 1700, cols: 12, w: 3.6, len: [90, 240], seed: 29 }), ...S.trace(fedge, { w: 4.2, piece: [90, 220], gap: [4, 10], seed: 28 })]);

    // —— 猫头鹰（蹲在横枝上，狐狸走过时眨一下眼）——
    const ox = 2318, oy = 428;
    B.owlMask = [Array.from({ length: 18 }, (_, i) => [ox + Math.cos((i / 18) * 6.2832) * 28, oy + Math.sin((i / 18) * 6.2832) * 42])];
    B.owl = sheet([
      ...S.hatch({ bounds: [ox - 26, oy - 12, 52, 54], inside: (x, y) => ((x - ox) / 25) ** 2 + ((y - oy - 4) / 38) ** 2 < 1, angle: 0, spacing: 8, len: [8, 12], pitch: 0.95, width: 2, bend: 0.55, jitter: 0.25, density: (x) => 0.95 - 0.5 * wk.clamp((x - ox) / 26), seed: 91 }),
      ...S.ring(ox, oy + 2, 27, 41, 2.2, { a0: 2.2, a1: 7.3, n: 8 }),
      S.line(ox - 22, oy - 34, ox - 15, oy - 50, 3), S.line(ox + 22, oy - 34, ox + 15, oy - 50, 2.4), S.curve(ox - 20, oy - 36, ox, oy - 30, ox + 20, oy - 36, 2),
      S.line(ox - 3, oy - 14, ox, oy - 6, 2.4), S.line(ox + 3, oy - 14, ox, oy - 6, 2.4),
      S.line(ox - 12, oy + 42, ox - 14, oy + 50, 2), S.line(ox - 6, oy + 42, ox - 6, oy + 51, 2), S.line(ox + 6, oy + 42, ox + 6, oy + 51, 2), S.line(ox + 12, oy + 42, ox + 14, oy + 50, 2),
    ]);
    B.owlOpen = sheet([...S.ring(ox - 11, oy - 20, 8, 8, 2.2), ...S.ring(ox + 11, oy - 20, 8, 8, 2.2), S.line(ox - 13, oy - 20, ox - 9, oy - 20, 5), S.line(ox + 9, oy - 20, ox + 13, oy - 20, 5)]);
    B.owlShut = sheet([S.curve(ox - 18, oy - 21, ox - 11, oy - 16, ox - 4, oy - 21, 2.4), S.curve(ox + 4, oy - 21, ox + 11, oy - 16, ox + 18, oy - 21, 2.4)]);

    B.fox = buildFox();
    return B;
  }

  // ───────────────────────── 狐狸 ─────────────────────────
  // 自己的坐标：朝右，原点在身子正下方的地面，y 向下。全身是顺着毛向排开的短刮痕，背上受月光最密、腹下最疏。
  function buildFox() {
    const F = {};
    const body = [[-106, -136], [-62, -150], [0, -151], [52, -153], [92, -158], [112, -172], [128, -186], [134, -150], [125, -112], [100, -84], [40, -75], [-30, -79], [-82, -86], [-113, -106]];
    const back = [[128, -186], [112, -172], [92, -158], [52, -153], [0, -151], [-62, -150], [-106, -136]];
    F.bodyPoly = body;
    F.body = given([
      ...S.hatch({
        bounds: [-116, -190, 254, 120], inside: S.inside(body), angle: Math.PI, spacing: 5, len: [15, 27], pitch: 0.5, width: 2.3, bend: 0.05, seed: 31,
        dir: (x, y) => Math.PI - 0.3 * ((y + 118) / 36), density: (x, y) => wk.clamp(0.18 + 0.82 * Math.pow(wk.clamp(1 - (y + 158) / 86), 0.8) + (x > 86 && y > -152 ? 0.5 : 0)),
      }),
      ...S.fringe(back, { spacing: 4.5, len: [13, 22], absolute: true, lean: Math.PI + 0.3, inset: 9, width: 2.3, seed: 32 }),
      ...S.fringe([[100, -84], [40, -75], [-30, -79], [-82, -86]], { spacing: 9, len: [8, 14], absolute: true, lean: Math.PI - 0.7, inset: 6, width: 1.8, seed: 33 }),
    ]);
    // 头（以颈根为轴）：毛从鼻尖向后散开；眼睛和鼻头留黑
    const head = [[-8, 16], [-4, -20], [14, -38], [20, -42], [26, -80], [40, -45], [45, -44], [60, -76], [63, -34], [75, -18], [95, -4], [99, 4], [91, 11], [62, 17], [38, 27], [10, 27]];
    const earIn = [S.inside([[23, -46], [27, -70], [36, -46]]), S.inside([[48, -46], [58, -66], [59, -40]])];
    F.headPoly = head;
    F.head = given([
      ...S.hatch({
        bounds: [-10, -82, 112, 112], inside: (x, y) => S.inside(head)(x, y) && Math.hypot(x - 57, y + 11) > 7.5 && Math.hypot(x - 95, y - 3) > 6 && !earIn[0](x, y) && !earIn[1](x, y),
        angle: 0, spacing: 4.4, len: [8, 15], pitch: 0.55, width: 2, seed: 34, dir: (x, y) => Math.atan2(y - 6, x - 100), density: (x, y) => wk.clamp(0.5 + 0.5 * (1 - (y + 40) / 60)),
      }),
      ...S.ring(57, -11, 6.5, 4.6, 1.5), S.line(55, -13, 59, -12, 2.4),
      ...S.fringe([[38, 27], [10, 27], [-8, 16]], { spacing: 4.5, len: [12, 20], absolute: true, lean: 2.3, inset: 6, width: 2, seed: 35 }),
      S.curve(82, 8, 98, 16, 112, 28, 1.2), S.curve(80, 10, 94, 22, 104, 36, 1.2), S.curve(78, 11, 88, 26, 92, 40, 1.1),
    ]);
    // 尾（以尾根为轴）：又长又蓬，毛顺着尾巴向后散开，尾尖最白
    const ax = C.smoothPath([[0, 0], [-52, 6], [-112, 30], [-170, 36]], 6).pts, hw = (u) => 5 + 30 * Math.sin(Math.PI * Math.pow(u, 0.72)) * (u < 1 ? 1 : 0);
    const tailL = [], tailR = [], tail = [], rt = wk.rng(36);
    ax.forEach(([x, y], i) => {
      const a = ax[Math.max(0, i - 1)], b = ax[Math.min(ax.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, h = hw(i / (ax.length - 1));
      tailL.push([x + nx * h, y + ny * h]); tailR.push([x - nx * h, y - ny * h]);
    });
    F.tailPoly = [...tailL, ...tailR.reverse()];
    for (let i = 0; i < 230; i++) {
      const u = Math.pow(rt(), 0.8), v = rt.range(-1, 1), k = Math.min(ax.length - 2, Math.floor(u * (ax.length - 1))), a = ax[k], b = ax[k + 1], tan = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const h = hw(u) * 0.82 * v, x = a[0] - Math.sin(tan) * h, y = a[1] + Math.cos(tan) * h, an = tan + v * 0.42 + rt.range(-0.1, 0.1), L = rt.range(20, 38) * (0.7 + 0.5 * u), keep = rt();
      if (keep > 0.45 + 0.55 * wk.smoothstep(0.6, 0.9, u) + (v < 0 ? 0 : 0.25)) continue;
      tail.push([x, y, x + Math.cos(an) * L * 0.5, y + Math.sin(an) * L * 0.5 + 2, x + Math.cos(an) * L, y + Math.sin(an) * L, rt.range(1.9, 2.6), u]);
    }
    tail.sort((p, q) => p[7] - q[7]);
    F.tail = given(tail.map((t) => t.slice(0, 7)));
    // 腿：上段有毛，下段是深色的「袜子」，只刮两道边
    const seg = (len, w0, w1, dens, seed, sock) => {
      const poly = [[-w0 / 2, -4], [w0 / 2, -4], [w1 / 2, len], [-w1 / 2, len]], list = [];
      if (!sock) list.push(...S.hatch({ bounds: [-w0 / 2, -2, w0, len], inside: S.inside(poly), angle: Math.PI / 2, spacing: 4.6, len: [10, 18], pitch: 0.6, width: 2, density: (x) => wk.clamp(dens * (0.9 - x / w0)), seed }));
      else list.push(S.line(-w0 / 2 + 1, 0, -w1 / 2 + 1, len - 2, 1.9 * dens), S.line(w0 / 2 - 1, 2, w1 / 2 - 1, len - 3, 1.3 * dens), S.curve(-w1 / 2, len, 2, len + 5, w1 / 2 + 7, len + 2, 2.2 * dens));
      return { poly, sheet: given(list), len };
    };
    F.legs = {
      nf: { up: seg(48, 25, 15, 1, 37), lo: seg(46, 13, 10, 1, 38, true), hip: [84, -96] },
      ff: { up: seg(48, 23, 14, 0.5, 39), lo: seg(46, 12, 9, 0.7, 40, true), hip: [98, -98] },
      nh: { up: seg(50, 42, 18, 1, 41), lo: seg(54, 14, 10, 1, 42, true), hip: [-76, -102] },
      fh: { up: seg(50, 38, 16, 0.5, 43), lo: seg(54, 13, 9, 0.7, 44, true), hip: [-60, -102] },
    };
    return F;
  }

  // 画狐狸：x 为它在长卷上的位置，appear 0..1 为刮出多少，stop 0..1 为停下站定（抬头）
  function fox(L, x, gt, appear, stop) {
    if (appear <= 0) return;
    const F = world.fox, opt = { progress: appear, front: false, tail: 0.3 };
    const ph = (x / 150) * Math.PI * 2, go = 1 - stop, bob = 2.6 * Math.sin(ph * 2) * go;
    const tilt = Math.atan2(ground(x + 70) - ground(x - 70), 140) * 0.8;
    const leg = (lg, off, hind) => {
      const q = ph + off * Math.PI * 2, a1 = (hind ? -0.16 : -0.04) - (hind ? 0.36 : 0.42) * Math.sin(q) * go;
      const a2 = (hind ? 0.5 : 0.06) + 0.7 * Math.max(0, Math.cos(q)) * go;
      L.part({ x: lg.hip[0], y: lg.hip[1] + bob, rot: a1 }, () => {
        L.mask([lg.up.poly], 3);
        L.scratch(lg.up.sheet, opt);
        L.part({ x: 0, y: lg.up.len - 2, rot: a2 - a1 * 0.3 }, () => { L.mask([lg.lo.poly], 3); L.scratch(lg.lo.sheet, opt); });
      });
    };
    L.part({ x, y: ground(x) + 3, rot: tilt }, () => {
      leg(F.legs.ff, 0.5, false);
      leg(F.legs.fh, 0.75, true);
      L.part({ x: -106, y: -124 + bob, rot: 0.1 * Math.sin(ph * 0.5 + 0.6) * go + 0.05 * Math.sin(gt * 1.3) + 0.2 * stop }, () => { L.mask([F.tailPoly], 5); L.scratch(F.tail, opt); });
      L.part({ x: 0, y: bob }, () => { L.mask([F.bodyPoly], 5); L.scratch(F.body, opt); });
      leg(F.legs.nh, 0.25, true);
      leg(F.legs.nf, 0, false);
      L.part({ x: 116, y: -166 + bob, rot: 0.14 + 0.04 * Math.sin(ph * 2 + 1) * go - 0.36 * stop }, () => { L.mask([F.headPoly], 5); L.scratch(F.head, opt); });
    });
  }

  // 炊烟：一缕弯弯曲曲往上飘的线，随时间缓缓扭动
  function smoke(x, y, gt, seed) {
    const out = [];
    let px = x, py = y;
    for (let i = 1; i <= 7; i++) {
      const h = i * 17, a = h * 0.07 - gt * 1.5 + seed, xx = x + h * 0.4 + Math.sin(a) * (3 + h * 0.1), yy = y - h;
      out.push([px, py, (px + xx) / 2 + Math.cos(a) * 4, (py + yy) / 2, xx, yy, 2.3 * (1 - i / 10)]);
      px = xx; py = yy;
    }
    return out;
  }

  wk.film = {
    /**
     * 画长镜头在全片时间 s.gt 的那一帧。
     * @param {{lamps?:number, title?:number}} [o] lamps 0..1 灯一盏盏亮起；title 0..1 题字刮出
     */
    take(ctx, s, o = {}) {
      const B = world || (world = build()), gt = s.gt, cam = camera(s, gt), lead = smooth(KLEAD, gt);
      const wind = { t: gt, amp: 9, y0: GY, h: 300 }, water = { t: gt, amount: 0.5, speed: 2.2 };
      S.board(ctx, s);
      S.layer(ctx, s, cam, { depth: 0.05, lead }, (L) => {
        L.scratch(B.sky, { shimmer: { t: gt, amount: 0.45, speed: 1.7 } });
        L.scratch(B.moon);
      });
      S.layer(ctx, s, cam, { depth: 0.3, lead }, (L) => { L.mask(B.farMask); L.scratch(B.far); });
      S.layer(ctx, s, cam, { depth: 0.6, lead }, (L) => {
        L.mask(B.midMask);
        L.scratch(B.midReeds, { wind: { ...wind, amp: 6, y0: GY - 26 } });
        L.scratch(B.mid);
        if ((o.lamps ?? 0) > 0) L.scratch(B.lamps, { color: P.lamp, progress: o.lamps, front: false, tail: 0.2 });
        for (const [x, y, i] of B.chimneys) L.scratch(S.sheet(smoke(x, y, gt, i), { order: 'given', scatter: 0 }));
      });
      S.layer(ctx, s, cam, { depth: 1, lead }, (L) => {
        L.scratch(B.marsh, { shimmer: water });
        L.scratch(B.stream, { shimmer: water });
        L.scratch(B.reeds, { wind });
        L.mask(B.trunkMask);
        L.mask(B.limbMask);
        L.scratch(B.trunks);
        L.scratch(B.floor);
        L.mask(B.bridgeMask);
        L.scratch(B.bridge);
        L.mask(B.hillMask);
        L.scratch(B.hill);
        L.mask(B.owlMask);
        L.scratch(B.owl);
        L.scratch(gt > 6.25 && gt < 6.5 ? B.owlShut : B.owlOpen);
        fox(L, smooth(KFOX, gt), gt, wk.seg(gt, 0.7, 1.8), wk.seg(gt, 13.0, 13.9, 'sineInOut'));
        L.scratch(B.rail, { halo: 3 });
        L.scratch(B.grass, { halo: 2.4 });
      });
      S.layer(ctx, s, cam, { depth: 1.25, lead }, (L) => {
        L.mask(B.foreMask);
        L.scratch(B.foreTrunk);
        L.scratch(B.fore, { halo: 2.6, wind: { ...wind, amp: 16, y0: 1180, h: 560 } });
      });
      const tall = s.orientation === 'portrait';
      S.title(ctx, s, '夜行', { x: (tall ? 0.74 : 0.805) * s.W, y: (tall ? 0.12 : 0.17) * s.H, size: 96 * s.u, progress: o.title ?? 0 });
    },
  };
})();
