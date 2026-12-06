// 全片同一块版：天、远山、雾、田垄、牛、犁、扶犁的人、红日与刻字。各镜只传取景和「刻到哪一步」。
(function () {
  const K = wk.woodcut, P = K.palette;
  const memo = {};

  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const W = s.W, H = s.H, u = s.u, r = wk.rng(76), n = wk.noise(76);
    const m = 0.05 * H, fx = m, fy = m, fw = W - 2 * m, fh = H - 2 * m, x1 = fx + fw, y1 = fy + fh;
    const B = { fx, fy, fw, fh, ft: 11 * u };

    // —— 天：上沿一整条黑，排刀自下而上越刻越窄（天光从山后漫上来）——
    const skyB = 0.275 * H;
    B.sky = [[fx, fy], [x1, fy], [x1, skyB], [fx, skyB]];
    B.skyCuts = K.rows({
      x: fx, y: fy + 14 * u, w: fw, h: skyB - fy, spacing: 12.5 * u, len: [110 * u, 460 * u], gap: [14 * u, 70 * u],
      width: (x, y) => wk.lerp(1.2, 19, Math.pow(wk.clamp((y - fy) / (skyB - fy)), 1.5)) * u, jitter: 0.35, reverse: true, seed: 11,
    });

    // —— 远山：山脊折线、整片黑，向阳的坡刀痕宽、背阴的坡刀痕细 ——
    const ridge = wk.c2d.ridge({ x0: fx, x1, y: 0.462 * H, amp: 0.03 * H, freq: 2.4, peaks: [[0.13, 0.15 * H, 0.1], [0.56, 0.1 * H, 0.085], [0.85, 0.19 * H, 0.12]], step: 27 * u, rough: 0.3, seed: 4 });
    const mtnB = 0.535 * H;
    B.ridge = ridge;
    B.mtn = [...ridge, [x1, mtnB], [fx, mtnB]];
    const lit = (sl) => (sl > 0.1 ? 1 : sl < -0.1 ? 0 : 0.5);
    const slope = (dy, len, wLit, wDark, seed) => K.along(ridge.map(([x, y]) => [x, y + dy]), {
      spacing: 10.5 * u, len, offset: 6 * u, seed,
      width: (x, y, sl) => wk.lerp(wDark, wLit, lit(sl)) * u,
      angle: (x, y, sl) => (sl > 0 ? 1.12 : Math.PI - 1.12),
    });
    B.mtnCuts = [...slope(0, [46 * u, 120 * u], 8, 2.4, 21), ...slope(0.045 * H, [36 * u, 90 * u], 6, 1.6, 22)];
    // 山脚入雾：横刀越往下越宽，直到整片挖空
    B.mistCuts = K.rows({
      x: fx, y: 0.475 * H, w: fw, h: mtnB - 0.475 * H + 12 * u, spacing: 11 * u, len: [80 * u, 300 * u], gap: [8 * u, 40 * u],
      width: (x, y) => wk.lerp(2, 17, Math.pow(wk.clamp((y - 0.475 * H) / (mtnB - 0.475 * H)), 1.3)) * u, jitter: 0.3, seed: 23,
    });

    // —— 田：一整片黑，田垄一行行横刻，近处的刀大、远处的刀小；犁过的地方刀短而乱 ——
    const fieldT = 0.6 * H, yg = 0.83 * H;
    const top = [];
    for (let x = fx; x <= x1 + 1; x += 60 * u) top.push([x, fieldT + n.n1(x / (300 * u)) * 7 * u]);
    B.field = [...top, [x1, y1], [fx, y1]];
    B.yg = yg;
    const furrows = [];
    for (let y = fieldT + 9 * u, i = 0; y < y1 - 6 * u; i++) {
      const q = wk.clamp((y - fieldT) / (y1 - fieldT)), sp = wk.lerp(9, 50, Math.pow(q, 1.25)) * u, far = y < yg + 2 * u;
      const L = (far ? wk.lerp(260, 620, q) : wk.lerp(110, 250, q)) * u, w = sp * (far ? 0.93 : 0.36);
      let x = fx - r() * L;
      // 人和牛脚下留一道实的黑（地面），再往近处是暗的田
      if (!(y > yg - 2 * u && y < yg + 16 * u)) while (x < x1) {
        const ploughed = !far && x > 0.6 * W;
        const len = L * r.range(0.6, 1.5) * (ploughed ? 0.36 : 1), yy = y + n.n1(x / (420 * u) + i * 3.7) * sp * (far ? 0.08 : 0.22);
        const tilt = ploughed ? r.range(0.25, 0.6) * (r() < 0.5 ? -1 : 1) : r.range(-0.012, 0.012), dir = i % 2 ? -1 : 1;
        const hx = (Math.cos(tilt) * len) / 2 * dir, hy = (Math.sin(tilt) * len) / 2 * dir;
        furrows.push([x + len / 2 - hx, yy - hy, x + len / 2 + hx, yy + hy, w * r.range(0.85, 1.15) * (ploughed ? 1.3 : 1)]);
        // 近处没犁的地：垄上几刀短茬
        if (!far && !ploughed && r() < 0.6) furrows.push([x + len * 0.3, yy - w, x + len * 0.3 + r.range(-4, 4) * u, yy - w - sp * r.range(0.35, 0.6), sp * 0.11]);
        x += len + (far ? r.range(-0.12, -0.04) : r.range(0.1, 0.3)) * L;
      }
      y += sp;
    }
    B.furrows = furrows;

    // —— 田边的树与小屋 ——
    B.trees = [];
    B.treeCuts = [];
    [[0.075, 62, 78], [0.118, 46, 58], [0.158, 70, 96], [0.815, 54, 70], [0.925, 74, 100], [0.957, 44, 56]].forEach(([fxk, rw, rh], i) => {
      const cx = fxk * W, by = fieldT + 6 * u, rr = wk.rng(40 + i), crown = [];
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + 0.3, j = rr.range(0.8, 1.12);
        crown.push([cx + Math.cos(a) * rw * u * j, by - rh * u * 0.95 + Math.sin(a) * rh * u * 0.5 * j]);
      }
      B.trees.push(crown, [[cx - 5 * u, by - rh * u * 0.6], [cx + 5 * u, by - rh * u * 0.6], [cx + 7 * u, by + 4 * u], [cx - 7 * u, by + 4 * u]]);
      for (let k = 0; k < 5; k++) {
        const a = -2.4 + k * 0.42, x0 = cx + Math.cos(a) * rw * u * 0.72, y0 = by - rh * u * 0.95 + Math.sin(a) * rh * u * 0.36;
        B.treeCuts.push([x0, y0, x0 - 6 * u, y0 + rr.range(16, 30) * u, 5 * u]);
      }
    });
    const hx = 0.868 * W, hy = fieldT + 4 * u;
    B.hut = {
      roof: [[hx - 62 * u, hy - 34 * u], [hx - 30 * u, hy - 78 * u], [hx + 40 * u, hy - 78 * u], [hx + 66 * u, hy - 34 * u]],
      wall: [[hx - 46 * u, hy - 34 * u], [hx + 50 * u, hy - 34 * u], [hx + 50 * u, hy], [hx - 46 * u, hy]],
      door: [[hx - 8 * u, hy - 26 * u], [hx + 10 * u, hy - 26 * u], [hx + 10 * u, hy], [hx - 8 * u, hy]],
    };
    B.hutCuts = Array.from({ length: 9 }, (_, k) => [hx - 34 * u + k * 9 * u, hy - 74 * u, hx - 50 * u + k * 12.5 * u, hy - 38 * u, 3.6 * u]);

    // —— 牛（头朝左，低头拉犁）：局部坐标，肩高为 1，原点在身下的地面 ——
    const oh = 0.27 * H, ox = 0.335 * W;
    const O = (pts) => pts.map(([x, y]) => [ox + x * oh, yg + y * oh]);
    B.ox = [
      O([[0.78, -0.95], [0.88, -0.87], [0.93, -0.7], [0.89, -0.5], [0.7, -0.4], [0.4, -0.33], [0.05, -0.31], [-0.3, -0.35], [-0.52, -0.42], [-0.66, -0.54], [-0.75, -0.7], [-0.75, -0.9], [-0.65, -1.04], [-0.5, -1.1], [-0.34, -1.06], [-0.12, -0.97], [0.2, -0.94], [0.52, -0.97]]), // 身
      O([[-0.64, -1.0], [-0.86, -0.97], [-1.02, -0.82], [-1.13, -0.64], [-1.19, -0.52], [-1.15, -0.43], [-1.02, -0.44], [-0.9, -0.52], [-0.78, -0.6], [-0.66, -0.62]]), // 头
      O([[-0.8, -1.0], [-0.77, -1.14], [-0.64, -1.26], [-0.44, -1.25], [-0.57, -1.19], [-0.67, -1.1], [-0.7, -0.99]]), // 角
      O([[-0.7, -0.93], [-0.52, -0.92], [-0.6, -0.81]]), // 耳
      O([[-0.54, -0.5], [-0.34, -0.46], [-0.38, -0.3], [-0.41, -0.24], [-0.4, -0.08], [-0.36, 0], [-0.53, 0], [-0.5, -0.1], [-0.5, -0.24], [-0.55, -0.34]]), // 近前腿
      O([[-0.7, -0.56], [-0.56, -0.5], [-0.66, -0.34], [-0.73, -0.26], [-0.79, -0.1], [-0.77, 0], [-0.93, 0], [-0.9, -0.12], [-0.84, -0.3], [-0.78, -0.44]]), // 远前腿
      O([[0.56, -0.52], [0.9, -0.56], [0.88, -0.4], [0.8, -0.3], [0.86, -0.22], [0.82, -0.08], [0.86, 0], [0.69, 0], [0.7, -0.1], [0.72, -0.22], [0.64, -0.3], [0.56, -0.4]]), // 近后腿
      O([[0.4, -0.4], [0.6, -0.42], [0.52, -0.28], [0.5, -0.2], [0.44, -0.08], [0.46, 0], [0.29, 0], [0.32, -0.1], [0.38, -0.22], [0.36, -0.3]]), // 远后腿
      O([[0.84, -0.93], [0.95, -0.86], [1.01, -0.56], [1.06, -0.36], [0.98, -0.3], [0.95, -0.52], [0.89, -0.8]]), // 尾
    ];
    B.yoke = K.limb(O([[-0.7, -0.7], [-0.63, -0.9], [-0.5, -1.1], [-0.42, -1.16]]), 20 * u, 14 * u);
    const hair = (line, o) => K.along(O(line), { spacing: 9 * u, offset: 6 * u, ...o });
    const C = (pts, w) => ({ pts: O(pts), w: w * u });
    B.oxCuts = [
      ...hair([[-0.5, -1.06], [-0.3, -1.01], [0.1, -0.93], [0.5, -0.95], [0.78, -0.91]], { len: [22 * u, 58 * u], width: 6 * u, angle: 1.3, seed: 31 }), // 背脊
      ...hair([[-0.34, -0.82], [-0.02, -0.76], [0.34, -0.78]], { spacing: 13 * u, len: [16 * u, 40 * u], width: 3.4 * u, angle: 1.35, seed: 32 }), // 腹侧的短毛
      ...hair([[0.82, -0.86], [0.86, -0.56]], { spacing: 12 * u, len: [18 * u, 40 * u], width: 4.5 * u, angle: 2.6, seed: 33 }), // 臀
    ];
    B.oxCurves = [
      C([[-0.44, -0.98], [-0.52, -0.8], [-0.5, -0.6], [-0.42, -0.46]], 9), C([[-0.34, -0.96], [-0.4, -0.78], [-0.36, -0.58]], 7), // 肩
      C([[-0.14, -0.9], [-0.18, -0.7], [-0.12, -0.5]], 6), C([[0.0, -0.89], [-0.04, -0.7], [0.02, -0.5]], 6), C([[0.14, -0.89], [0.1, -0.7], [0.16, -0.52]], 6), C([[0.28, -0.9], [0.25, -0.72], [0.3, -0.56]], 5.5), // 肋
      C([[0.5, -0.9], [0.62, -0.78], [0.66, -0.62], [0.62, -0.5]], 9), C([[0.62, -0.92], [0.74, -0.8], [0.78, -0.62]], 6), // 髋
      C([[-0.76, -1.02], [-0.72, -1.14], [-0.62, -1.22], [-0.5, -1.235]], 5), // 角上的亮
      C([[-0.84, -0.93], [-1.0, -0.8], [-1.12, -0.6]], 6), C([[-0.78, -0.7], [-0.92, -0.6], [-1.04, -0.5]], 4), // 鼻梁、颊
      C([[-0.9, -0.85], [-0.84, -0.83], [-0.88, -0.8]], 9), // 眼
      C([[-1.15, -0.52], [-1.1, -0.5]], 7), // 鼻孔
      C([[-0.48, -0.44], [-0.46, -0.24], [-0.47, -0.1]], 5), C([[-0.66, -0.5], [-0.76, -0.3], [-0.85, -0.1]], 4), C([[0.64, -0.5], [0.72, -0.32], [0.76, -0.1]], 6), C([[0.46, -0.38], [0.44, -0.24], [0.38, -0.1]], 4), // 四条腿
      C([[-0.53, -0.065], [-0.37, -0.065]], 4.5), C([[-0.93, -0.065], [-0.77, -0.065]], 4.5), C([[0.68, -0.065], [0.86, -0.065]], 4.5), C([[0.29, -0.065], [0.46, -0.065]], 4.5), // 蹄
      C([[0.9, -0.85], [0.97, -0.6], [1.02, -0.36]], 4), // 尾
    ];

    // —— 扶犁的人（朝左，身子前倾）：局部坐标，身高为 1 ——
    const mh = 0.37 * H, mx = 0.682 * W;
    const M = (pts) => pts.map(([x, y]) => [mx + x * mh, yg + y * mh]);
    const hand = M([[-0.36, -0.535]])[0];
    B.hand = hand;
    B.man = [
      M([[0.03, -0.45], [0.15, -0.45], [0.25, -0.2], [0.34, -0.03], [0.37, 0], [0.2, 0], [0.13, -0.2]]), // 后腿
      M([[-0.05, -0.45], [0.08, -0.45], [-0.05, -0.22], [-0.14, -0.04], [-0.12, 0], [-0.28, 0], [-0.2, -0.06], [-0.15, -0.24]]), // 前腿
      M([[-0.11, -0.81], [0.07, -0.82], [0.17, -0.63], [0.16, -0.42], [-0.06, -0.42], [-0.15, -0.6]]), // 身
      M([[-0.09, -0.78], [-0.01, -0.69], [-0.31, -0.5], [-0.39, -0.52], [-0.37, -0.57]]), // 臂
      M([[-0.12, -0.9], [0.03, -0.9], [0.04, -0.8], [-0.06, -0.77], [-0.14, -0.82]]), // 头
      M([[-0.29, -0.9], [0.2, -0.9], [-0.03, -1.05]]), // 斗笠
    ];
    B.fist = M([[-0.415, -0.58], [-0.35, -0.6], [-0.305, -0.55], [-0.315, -0.49], [-0.385, -0.47], [-0.425, -0.515]]);
    const Cm = (pts, w) => ({ pts: M(pts), w: w * u });
    B.manCurves = [
      ...[-0.25, -0.17, -0.09, -0.01, 0.07, 0.15].map((bx) => Cm([[-0.03 + (bx + 0.03) * 0.18, -1.02], [bx, -0.915]], 6)), // 斗笠的篾纹
      Cm([[-0.27, -0.9], [0.18, -0.9]], 5), // 帽檐
      Cm([[0.03, -0.79], [0.12, -0.64], [0.13, -0.46]], 8), Cm([[-0.04, -0.76], [0.04, -0.62], [0.05, -0.47]], 5.5), Cm([[-0.1, -0.68], [-0.07, -0.56], [-0.04, -0.46]], 4), // 背上的衣褶
      Cm([[-0.07, -0.44], [0.16, -0.44]], 6), // 腰带
      Cm([[-0.06, -0.73], [-0.2, -0.62], [-0.33, -0.545]], 5.5), Cm([[-0.2, -0.585], [-0.17, -0.63]], 6), // 臂、挽起的袖口
      Cm([[0.1, -0.42], [0.2, -0.22], [0.29, -0.05]], 6), Cm([[0.0, -0.42], [-0.08, -0.24], [-0.17, -0.07]], 6), // 两条腿
      Cm([[-0.16, -0.2], [-0.05, -0.17]], 7), Cm([[0.15, -0.18], [0.26, -0.21]], 7), // 卷起的裤脚
      Cm([[-0.4, -0.565], [-0.335, -0.58]], 4.2), Cm([[-0.405, -0.54], [-0.33, -0.555]], 4.2), Cm([[-0.405, -0.515], [-0.335, -0.53]], 4.2), Cm([[-0.395, -0.492], [-0.34, -0.505]], 4.2), // 指节
    ];

    // —— 犁：犁梢（把手）、犁底、犁铧、弯弯的犁辕、犁箭；绳套从牛轭拉到犁辕头 ——
    const X = (x, y) => [x * u, yg + y * u];
    const beamTip = X(985, -118);
    B.plough = [
      K.limb([X(1128, -2), X(1140, -70), X(1154, -140), [hand[0] + 2 * u, hand[1] + 10 * u], [hand[0] - 4 * u, hand[1] - 34 * u]], 17 * u, 12 * u), // 犁梢
      K.limb([X(1050, 6), X(1138, -4)], 20 * u, 16 * u), // 犁底
      [X(1012, 16), X(1074, -30), X(1090, 10)], // 犁铧
      K.limb([X(1146, -92), X(1100, -122), X(1040, -132), beamTip], 18 * u, 11 * u), // 犁辕
      K.limb([X(1062, -128), X(1070, -6)], 9 * u), // 犁箭
    ];
    B.ploughCurves = [
      { pts: [X(1024, 10), X(1070, -22)], w: 5 * u }, { pts: [X(1060, 2), X(1130, -6)], w: 4 * u },
      { pts: [X(1134, -20), X(1147, -100), X(1160, -170)], w: 4 * u }, { pts: [X(1136, -98), X(1090, -124), X(1030, -130)], w: 4.5 * u },
    ];
    const yokeAt = O([[-0.62, -0.84]])[0];
    B.rope = [yokeAt, O([[-0.1, -0.66]])[0], O([[0.6, -0.58]])[0], [beamTip[0] - 20 * u, beamTip[1] + 10 * u], beamTip];

    // —— 泥浪：犁铧后面翻起的土，一道道卷起来的弯刀；新犁出的沟里是又宽又亮的碎刀 ——
    B.mud = [];
    B.mudBlocks = [];
    for (let i = 0; i < 7; i++) {
      const bx = (1066 + i * 62) * u, by = yg + (46 + i * 2) * u, R = (64 - i * 5) * u, pts = [];
      for (let k = 0; k <= 9; k++) { const a = Math.PI * (0.98 + 1.0 * (k / 9)); pts.push([bx + Math.cos(a) * R * (1 - 0.05 * k) + k * 4.5 * u, by + Math.sin(a) * R * 0.92 + Math.max(0, k - 6) * 7 * u]); }
      // 浪身：一块压在田上的黑，浪背一道宽刀、浪腹几道短刀
      B.mudBlocks.push([...pts.map(([x, y]) => [x - 2 * u, y - 9 * u]), [bx + R * 1.1, by + 6 * u], [bx - R * 1.05, by + 6 * u]]);
      B.mud.push({ pts, w: (17 - i * 1.3) * u });
      for (let k = 0; k < 3; k++) B.mud.push({ pts: [[bx - R * (0.5 - k * 0.42), by - R * (0.5 + 0.16 * (1 - Math.abs(k - 1)))], [bx - R * (0.36 - k * 0.42), by - 4 * u]], w: (8 - i * 0.6) * u });
    }
    const rm = wk.rng(55);
    B.wake = [];
    for (let x = 1500 * u; x < x1 - 30 * u; x += rm.range(26, 54) * u) {
      const y = yg + rm.range(34, 60) * u, a = rm.range(-0.5, 0.5), L = rm.range(26, 60) * u;
      B.wake.push([x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, rm.range(7, 14) * u]);
    }

    // —— 红日与刻字的位置 ——
    B.sun = { x: 0.365 * W, y0: 0.5 * H, y1: 0.318 * H, R: 0.066 * H };
    B.title = { x: 0.872 * W, y: 0.105 * H, size: 58 * u };
    return (memo[key] = B);
  }

  const DONE = { sky: 1, mtn: 1, field: 1, ox: 1, man: 1, mud: 1 };

  // 印一张：纸、朱红版、墨版。st 各项 0..1：rub 拓印、sky 天、mtn 山、field 田垄、ox 牛、man 人与犁、mud 泥浪、sun 红日、title 刻字
  function plate(ctx, s, v, st) {
    const B = build(s), u = s.u, view = K.view(s, v);
    const q = (k) => wk.clamp(st[k] ?? 0);
    K.paper(ctx, s);
    // 朱红版：红日从山后升起（被远山挡住的部分不印）
    if (q('sun') > 0) {
      const cy = wk.lerp(B.sun.y0, B.sun.y1, wk.ease.sineInOut(q('sun')));
      K.print(ctx, s, { view, color: P.red, seed: 8, wear: 0.8 }, (g) => {
        K.block(g, K.disc(B.sun.x, cy, B.sun.R));
        K.clear(g, B.mtn);
      });
    }
    // 墨版
    K.print(ctx, s, { view, rub: st.rub ?? 1 }, (g) => {
      g.save();
      g.beginPath();
      g.rect(B.fx, B.fy, B.fw, B.fh);
      g.clip();
      K.block(g, B.sky);
      K.knife(g, null, (k) => k.all(B.skyCuts, q('sky')));
      K.block(g, B.mtn);
      K.knife(g, B.mtn, (k) => { k.all(B.mtnCuts, q('mtn')); k.all(B.mistCuts, wk.seg(q('mtn'), 0, 0.6) * 0.55 + q('mtn') * 0.45); });
      // 飞鸟：几道小黑楔，慢慢飞过天光
      K.ink(g, null, (k) => {
        for (let i = 0; i < 5; i++) {
          const bx = B.fx + ((0.52 + i * 0.07 + 0.012 * s.gt) % 1) * B.fw, by = (0.3 + 0.022 * ((i * 3) % 5)) * s.H + Math.sin(s.gt * 0.7 + i) * 5 * u;
          const f = Math.sin(s.gt * 5 + i * 1.3) * 7 * u, S = (15 - i * 1.4) * u;
          k.cut(bx, by, bx - S, by - S * 0.5 + f, 5 * u);
          k.cut(bx, by, bx + S, by - S * 0.5 + f, 5 * u);
        }
      });
      K.block(g, B.field);
      K.knife(g, B.field, (k) => k.all(B.furrows, q('field')));
      K.figure(g, B.trees, 4 * u);
      K.knife(g, null, (k) => k.all(B.treeCuts, q('mtn')));
      K.figure(g, [B.hut.roof], 4 * u);
      K.clear(g, B.hut.wall);
      K.block(g, B.hut.door);
      K.knife(g, B.hut.roof, (k) => k.all(B.hutCuts, q('mtn')));
      // 牛
      K.figure(g, B.ox, 6 * u);
      K.knife(g, null, (k) => {
        k.all(B.oxCuts, q('ox'));
        B.oxCurves.forEach((c, i) => k.curve(c.pts, c.w, wk.stagger(q('ox'), i, B.oxCurves.length, 0.15, 1, 0.7)));
        k.curve(B.rope, 6 * u, wk.seg(q('ox'), 0.5, 1));
      });
      K.figure(g, [B.yoke], 4 * u);
      // 犁与人
      K.figure(g, B.plough, 5 * u);
      K.figure(g, B.man, 6 * u);
      K.figure(g, [B.fist], 3.5 * u);
      K.knife(g, null, (k) => {
        B.manCurves.forEach((c, i) => k.curve(c.pts, c.w, wk.stagger(q('man'), i, B.manCurves.length, 0, 1, 0.7)));
        B.ploughCurves.forEach((c, i) => k.curve(c.pts, c.w, wk.stagger(q('man'), i, B.ploughCurves.length, 0.5, 1, 0.6)));
      });
      // 泥浪：犁铧后面翻起的土，压在人脚前
      if (q('mud') > 0) {
        const nb = Math.ceil(wk.clamp(q('mud') * 1.6) * B.mudBlocks.length);
        K.figure(g, B.mudBlocks.slice(0, nb), 0);
        K.knife(g, null, (k) => {
          k.all(B.wake, q('mud'));
          B.mud.forEach((c, i) => k.curve(c.pts, c.w, wk.stagger(q('mud'), i, B.mud.length, 0, 1, 0.7)));
        });
      }
      K.title(g, '春耕', { ...B.title, progress: q('title'), u });
      g.restore();
      K.frame(g, B.fx, B.fy, B.fw, B.fh, B.ft);
    });
  }

  wk.film = {
    /** 四个取景；push 0..1 为镜内的缓推（最多放大 3%） */
    views(s, push = 0) {
      const W = s.W, H = s.H, z = 1 + 0.03 * push;
      return {
        full: { cx: W / 2, cy: H / 2, zoom: 1 },
        ox: { cx: 0.42 * W, cy: 0.665 * H, zoom: 1.72 * z },
        hand: { cx: 0.6 * W, cy: 0.745 * H, zoom: 2.9 * z },
      };
    },
    /** 刻完的状态（换版时垫在下面的旧画面用），可再覆盖几项 */
    done: (o) => ({ ...DONE, ...o }),
    /** 画一帧：取景 v、各项进度 st。 */
    scene: plate,
    /** 换版：旧画面 from = { v, st } 垫底，新画面沿拓印轨迹盖上来（lay 0..1）。 */
    change(ctx, s, from, lay, v, st) {
      if (lay < 1) plate(ctx, s, from.v, from.st);
      K.lay(ctx, s, lay, () => plate(ctx, s, v, st));
    },
  };
})();
