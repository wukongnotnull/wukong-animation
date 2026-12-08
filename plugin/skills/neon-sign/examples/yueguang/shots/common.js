// 全片同一面墙：砖墙、湿地面、店名招牌（月光面馆）、吊在下面的「营业中」、碗与热气、箭头、店门。
// 镜头只决定全片时间 gt，取景与点亮都是 gt 的纯函数，相邻镜头首尾帧一致（转场「连续」）。
(function () {
  const N = wk.neon, P = N.palette;
  // 取景关键帧（全片时间，秒）：[时刻, [cx 比例, cy 比例, 倍数]]
  const CAM = [
    [0, [0.5, 0.5, 1]], [2.8, [0.515, 0.5, 1.05]], [4.0, [0.665, 0.535, 2.0]], [6.5, [0.672, 0.53, 2.08]],
    [8.3, [0.315, 0.325, 4.2]], [10.6, [0.345, 0.318, 4.4]], [13.0, [0.5, 0.5, 1]], [15, [0.5, 0.5, 1]],
  ];
  function camAt(s, gt) {
    let i = 1;
    while (i < CAM.length - 1 && gt > CAM[i][0]) i++;
    const [t0, a] = CAM[i - 1], [t1, b] = CAM[i];
    const k = wk.seg(gt, t0, t1, 'sineInOut');
    const A = { cx: a[0] * s.W, cy: a[1] * s.H, zoom: a[2] }, B = { cx: b[0] * s.W, cy: b[1] * s.H, zoom: b[2] };
    return N.blend(A, B, k);
  }
  // 点亮时刻（与 film.json 的 cues 一致）
  const hum = (gt, seed, x) => x * N.hum(gt, seed);
  wk.film = {
    scene(ctx, s, gt) {
      const W = s.W, H = s.H, u = s.u;
      const F = N.begin(ctx, s, camAt(s, gt));
      N.wall(F);
      N.ground(F);
      // 线管、变压器、电线
      N.conduit(F, [[0.1 * W, 0.44 * H], [0.1 * W, 0.3 * H], [0.2 * W, 0.3 * H]]);
      N.conduit(F, [[0.1 * W, 0.57 * H], [0.1 * W, F.ground]]);
      N.box(F, { x: 0.0625 * W, y: 0.44 * H, w: 0.075 * W, h: 0.13 * H, label: '高压', on: N.ignite(gt, 1.6, 0.1) });
      N.cable(F, [0.137 * W, 0.53 * H], [0.27 * W, 0.6 * H], { sag: 30 * u });
      N.cable(F, [0.8 * W, 0.3 * H], [0.855 * W, 0.37 * H], { sag: 18 * u });
      N.cable(F, [0.74 * W, 0.62 * H], [0.6 * W, 0.7 * H], { sag: 26 * u });
      N.door(F, { x: 0.855 * W, y: 0.38 * H, w: 0.12 * W, h: F.ground - 0.38 * H, on: wk.seg(gt, 12.0, 12.8, 'sineInOut') });
      // 店名招牌
      N.plate(F, { x: 0.2 * W, y: 0.1 * H, w: 0.6 * W, h: 0.28 * H });
      N.text(F, '月光面馆', { x: 0.5 * W, y: 0.232 * H, size: 0.22 * H, color: P.pink, tracking: 0.08, on: (i) => hum(gt, 10 + i, N.ignite(gt, 8.3 + i * 0.3)) });
      N.tube(F, [N.wavePts(0.31 * W, 0.348 * H, 0.69 * W, 0.348 * H, 7 * u, 3.5, 70)], { color: P.warm, width: 10 * u, supports: 170 * u, on: hum(gt, 20, N.ignite(gt, 9.6, 0.3)) });
      N.tube(F, [{ pts: N.starPts(0.24 * W, 0.165 * H, 0.038 * H), closed: true }, { pts: N.starPts(0.763 * W, 0.305 * H, 0.03 * H), closed: true }], {
        color: P.cyan, width: 8 * u, on: (i) => hum(gt, 30 + i, N.ignite(gt, 10.0 + i * 0.3)) * (gt > 13.4 ? 0.75 + 0.25 * Math.cos((gt - 13.4) * 2.2 + i * Math.PI) : 1),
      });
      // 吊链与「营业中」小牌
      for (const x of [0.6, 0.74]) { N.bolt(F, x * W, 0.372 * H, 6 * u); N.chain(F, [x * W, 0.375 * H], [x * W, 0.478 * H]); }
      N.plate(F, { x: 0.56 * W, y: 0.47 * H, w: 0.22 * W, h: 0.15 * H, r: 10 * u, bolts: false, seed: 5 });
      N.tube(F, [{ pts: N.rectPts(0.572 * W, 0.49 * H, 0.196 * W, 0.11 * H), closed: true }], { color: P.warm, width: 7 * u, round: 16 * u, supports: 120 * u, on: hum(gt, 40, N.ignite(gt, 4.5)) });
      N.text(F, '营业中', { x: 0.67 * W, y: 0.543 * H, size: 0.088 * H, color: P.cyan, tracking: 0.12, on: (i) => hum(gt, 50 + i, i === 1 ? N.flicker(gt, 5.5) : N.ignite(gt, i ? 6.35 : 4.95)) });
      // 碗与热气
      const bx = 0.34 * W, by = 0.6 * H, br = 0.068 * H;
      N.tube(F, [
        { pts: [[bx - br * 1.15, by], ...N.arcPts(bx, by, br * 1.15, 0, Math.PI, 26, br * 0.95).slice(0, -1)], closed: true },
        [[bx - br * 0.4, by + br * 1.12], [bx + br * 0.4, by + br * 1.12]],
        [[bx + br * 0.15, by - br * 0.15], [bx + br * 1.25, by - br * 1.35]],
        [[bx + br * 0.45, by - br * 0.1], [bx + br * 1.5, by - br * 1.15]],
      ], { color: P.warm, width: 9 * u, round: 10 * u, on: (i) => hum(gt, 60 + i, N.ignite(gt, 12.3 + (i > 1 ? 0.15 : 0))) });
      N.tube(F, [0, 1, 2].map((k) => N.wavePts(bx - br * 0.55 + k * br * 0.42, by - br * 0.3, bx - br * 0.55 + k * br * 0.42, by - br * 1.55, br * 0.09, 1.25, 30)), {
        color: P.cyan, width: 7 * u, on: (i) => hum(gt, 70 + i, N.ignite(gt, 12.6 + i * 0.2)),
      });
      // 箭头：三节追逐灯指向店门
      N.tube(F, [0, 1, 2].map((k) => { const x = 0.63 * W + k * 0.055 * W, y = 0.7 * H, h = 0.035 * H; return [[x, y - h], [x + h * 0.85, y], [x, y + h]]; }), {
        color: P.pink, width: 9 * u, round: 6 * u, on: (i) => hum(gt, 80 + i, N.chase(gt, 13.2, i, 3, 0.36, 0.15) * N.ignite(gt, 13.2)),
      });
      N.finish(F, { t: gt, wash: 1, reflect: 0.85, squash: 0.22, drips: 0.9 });
    },
  };
})();
