// 全片共用：一面标识墙、一条路线，镜头只管取景。小人从「站立」牌走出来，上楼梯，楼梯变成自行车，骑过一排牌子，
// 到「出口」牌下车站定，自行车变成箭头亮起。时间都用全片时间（s.gt）；坐标按 1080p 设计，取景变换里统一乘 s.u。
// 拍网格与 audio/music.mjs 一致：100 BPM，一步 0.3 秒（半拍）。
(function () {
  const P = wk.picto, C = P.palette;
  const M = 22.5; // 模数：小人身高 360
  const FLOOR = 760, XR = 1520, RUN = 3.7, RISE = 2.5, NS = 5, G2 = FLOOR - NS * RISE * M; // 楼梯起点、级数、平台高度
  const T = { walk: 3.6, step: 0.3, top: 7.2, ride: 7.9, stop: 11.5, speed: 480 };
  // 落脚点：平地 4 步、楼梯 5 级、平台 2 步，首尾各并一次脚
  const TREADS = (() => {
    const t = [[960, FLOOR], [960, FLOOR]], last = XR - 1.9 * M;
    for (let i = 1; i <= 4; i++) t.push([960 + ((last - 960) * i) / 4, FLOOR]);
    for (let k = 1; k <= NS; k++) t.push([XR + ((k - 0.5) * RUN - 0.3) * M, FLOOR - k * RISE * M]);
    const x = t[t.length - 1][0];
    return [...t, [x + 130, G2], [x + 260, G2], [x + 260, G2]];
  })();
  const END_X = TREADS[TREADS.length - 1][0], BIKE0 = END_X - P.bike.seat[0] * M, BIKE1 = BIKE0 + T.speed * (T.stop - T.ride - 0.2);
  const ARROW = [4110, G2 - 68];
  const STAIRS = P.shift(P.glyphs.stairs({ n: NS, run: RUN, rise: RISE, landing: 16 }), XR / M, FLOOR / M);
  const bikeAt = (x, spin) => P.shift(P.glyphs.bike(spin), x / M, G2 / M);
  const mix = (a, b, k) => [wk.lerp(a[0], b[0], k), wk.lerp(a[1], b[1], k)];

  /** 车的位置：匀速骑行，最后 0.4 秒匀减速停住。 */
  const bikeX = (gt) => {
    const t = wk.clamp(gt - T.ride, 0, T.stop - T.ride), t1 = T.stop - T.ride - 0.4, x = wk.clamp((t - t1) / 0.4);
    return BIKE0 + T.speed * (Math.min(t, t1) + 0.4 * (x - (x * x) / 2));
  };

  /** 小人此刻的画法（交给 P.figure）。 */
  function figure(gt, lit) {
    const stand = (x, ground, turn, pose) => ({ x, y: ground - P.HIP * M, m: M, turn, pose });
    if (gt < T.walk) {
      // 站在牌里：左右看一眼、挥两下手，然后转成侧面
      const up = wk.seg(gt, 2.5, 2.7) - wk.seg(gt, 3.15, 3.35);
      return stand(960, FLOOR, wk.seg(gt, 3.3, 3.6), {
        look: wk.keys(gt, [[1.6, 0], [1.75, -0.5], [2.0, -0.5], [2.15, 0.5], [2.4, 0.5], [2.5, 0]]),
        armR: [wk.lerp(0.14, 2.25, up) * (1 - wk.seg(gt, 3.3, 3.6)), up * wk.keys(gt, [[2.7, 0.25], [2.82, -0.7], [2.94, 0.25], [3.06, -0.7], [3.18, 0]])],
      });
    }
    if (gt < T.top) {
      const st = P.stepper((gt - T.walk) / T.step, TREADS, { m: M });
      return { x: st.hip[0], y: st.hip[1], m: M, turn: 1, pose: st.pose };
    }
    // 骑车：髋落在车座上，手够车把，脚踩着曲柄转
    const bx = bikeX(gt), ang = Math.max(0, gt - T.ride) * ((Math.PI * 2) / 0.6) + 0.5;
    const on = (p) => [bx + p[0] * M, G2 + p[1] * M], bb = on(P.bike.bb), pedal = (a) => [bb[0] + Math.cos(a) * P.bike.crank * M, bb[1] + Math.sin(a) * P.bike.crank * M];
    const seat = { x: on(P.bike.seat)[0], y: on(P.bike.seat)[1], lean: 0.45, head: -0.25, reach: on(P.bike.bar), footR: pedal(ang), footL: pedal(ang + Math.PI) };
    const x0 = gt < T.ride ? END_X : BIKE1 + P.bike.seat[0] * M, st = P.joints(stand(x0, G2, 1));
    const k = gt < T.ride ? wk.seg(gt, 7.35, 7.85, 'sineInOut') : 1 - wk.seg(gt, T.stop + 0.05, T.stop + 0.45, 'sineInOut');
    if (k <= 0) {
      // 下车以后：转回正面，箭头亮起时抬手一指
      const tn = 1 - wk.seg(gt, 12.5, 12.8), pt = wk.seg(gt, lit, lit + 0.2);
      return stand(x0, G2, tn, { armR: [wk.lerp(0.14, 1.5, pt) * (1 - tn), 0] });
    }
    const hip = mix(st.hip, [seat.x, seat.y], k);
    return {
      x: hip[0], y: hip[1], m: M, turn: 1,
      pose: { lean: seat.lean * k, head: seat.head * k, reachR: mix(st.handR, seat.reach, k), reachL: mix(st.handL, seat.reach, k), footR: mix(st.endR, seat.footR, k), footL: mix(st.endL, seat.footL, k) },
    };
  }

  /** 道具此刻的笔画：楼梯 →（形变）自行车 →（形变）箭头。 */
  function prop(gt) {
    if (gt <= T.top) return STAIRS;
    const bx = bikeX(gt), spin = (bx - BIKE0) / (3.55 * M);
    if (gt < 7.8) return P.morph(STAIRS, bikeAt(BIKE0, 0), wk.seg(gt, T.top, 7.8, 'sineInOut'));
    if (gt <= 11.8) return bikeAt(bx, spin);
    return P.morph(bikeAt(bx, spin), P.shift(P.glyphs.arrow(0), ARROW[0] / M, ARROW[1] / M), wk.seg(gt, 11.8, 12.5, 'sineInOut'));
  }

  /** 取景：全景（整面墙）→ 中景（匀速横移，看小人走上楼梯）→ 近景（镜头以车速的 0.35 倍跟着走，车从画左骑到画右）→ 中景（出口牌）。
   *  镜头都是慢速匀速的平移：墙上的牌面是大块平涂的硬边色块，移得快了相邻帧差会超标。 */
  function view(gt, f, bx) {
    const V = [
      { cx: 1240, cy: 450, zoom: 0.7 },
      { cx: 1300 + (gt - 3.6) * 305, cy: 440, zoom: 1.15 },
      { cx: BIKE0 + 507 + 0.35 * (bx - BIKE0), cy: G2 - 150, zoom: 1.3 },
      { cx: 3900, cy: 295, zoom: 1.25 },
    ];
    const blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
    return blend(blend(blend(V[0], V[1], wk.seg(gt, 2.9, 5.7, 'sineInOut')), V[2], wk.seg(gt, 6.5, 9.1, 'sineInOut')), V[3], wk.seg(gt, 10.4, 13.0, 'sineInOut'));
  }

  wk.film = {
    /** 画出全片时间 gt 的那一帧。lit 是箭头亮起的时刻（全片时间）。 */
    scene(ctx, s, lit) {
      const gt = s.gt, f = figure(gt, lit), bx = bikeX(gt), strokes = prop(gt), v = view(gt, f, bx);
      const flip = (at) => wk.seg(gt, at, at + (at > 3 ? 0.6 : 0.3), 'sineInOut');
      const glyph = (g, x, y, m) => (c, gr) => P.strokes(c, g, { x, y, m, color: gr.fg });
      const on = gt >= lit && !(gt >= lit + 0.3 && gt < lit + 0.6); // 亮、灭、再亮
      const plates = [
        { x: 200, y: 40, w: 400, h: 400, ground: 'yellow', at: 0.9, content: glyph(P.glyphs.bang(), 400, 385, 22) },
        { x: 200, y: 480, w: 400, h: 400, ground: 'black', at: 1.2, content: glyph(P.glyphs.cup(), 385, 825, 22) },
        { x: 640, y: 40, w: 640, h: 170, ground: 'black', at: 0.6, content: glyph(P.glyphs.arrow(0), 960, 190, 13) },
        { x: 640, y: 240, w: 640, h: 640, ground: 'blue', at: 0.3 },
        { x: 1340, y: 40, w: 1000, h: 840, ground: 'green', at: 1.5 },
        { x: 2440, y: 30, w: 500, h: 520, ground: 'yellow', at: 6.6, content: glyph(P.glyphs.door(wk.seg(bx, 2300, 2480) - wk.seg(bx, 2980, 3160)), 2690, G2, M) },
        {
          x: 3040, y: 30, w: 500, h: 520, ground: 'blue', at: 8.4,
          // 牌里另一个小人：车经过时抬手打招呼，头跟着车转
          content(c, gr) { const up = wk.seg(bx, 2850, 3000) - wk.seg(bx, 3500, 3650); P.figure(c, { x: 3400, y: G2 - P.HIP * M, m: M, turn: 0, color: gr.fg, pose: { look: wk.clamp((bx - 3400) / 500, -0.5, 0.5), armL: [-wk.lerp(0.14, 2.25, up), 0] } }); },
        },
        {
          x: 3640, y: -30, w: 760, h: 650, ground: 'green', at: 9.6,
          content(c, gr) { if (gt < 12.9) return; P.label(c, '出口', { x: 3700, y: 574, size: 62, color: gr.fg }); P.label(c, 'EXIT', { x: 3842, y: 574, size: 44, color: gr.fg, family: 'Inter' }); },
        },
        { x: 4500, y: 30, w: 500, h: 520, ground: 'black', at: 10.8, content: glyph(P.glyphs.lift(), 4750, G2, M) },
      ].map((p) => ({ ...p, m: M, flip: flip(p.at) }));
      const [, , , A, B] = plates;
      P.wall(ctx, s);
      ctx.save();
      ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom * s.u, v.zoom * s.u); ctx.translate(-v.cx, -v.cy);
      P.seams(ctx, { x0: -1500, x1: 6500, y0: -1500, y1: 2200, floor: 940, pitch: 500, m: M });
      P.board(ctx, {
        plates,
        movers(c, g) {
          // 道具跟楼梯牌一起翻开，小人跟站立牌一起翻开
          if (B.flip > 0) {
            c.save(); if (gt < 2) P.flip(c, B);
            P.strokes(c, strokes, { x: 0, y: 0, m: M, color: g.bg, grow: P.GAP });
            P.strokes(c, strokes, { x: 0, y: 0, m: M, color: on && gt > 12.5 ? C.alert : g.fg });
            c.restore();
          }
          if (A.flip > 0) {
            c.save(); if (gt < 1) P.flip(c, A);
            P.knock(g, (color, grow) => P.figure(c, { ...f, color, grow, ground: g.bg }));
            c.restore();
          }
        },
      });
      ctx.restore();
    },
  };
})();
