// 全片共用：100 BPM 的拍网格（一拍 0.6 秒，第 0 拍在 0 秒）、击打时刻表、鼓手与鼓组、人群、换色时的波纹。
// 与 audio/music.mjs 的 grid 一致；时间都用全片时间 s.gt。
(function () {
  const S = wk.silhouette, P = S.palette, B = 0.6, at = (b) => +(b * B).toFixed(4);
  const F = (wk.film = {
    bpm: 100,
    cuts: [4.8, 8.4, 13.2], // 三次换镜的时刻
    snare: [1, 2, 3, 4, 5, 6, 7].map(at), // s01 右手落在军鼓上
    hat: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5].map(at), // s01 左手敲踩镲
    headR: [9, 10, 11, 12, 13].map(at), // s02 右槌
    headL: [9.5, 10.5, 11.5, 12.5].map(at), // s02 左槌
    rollR: [23, 23.5].map(at), rollL: [23.25, 23.75].map(at), crash: at(24), // s04 滚奏与收槌
    jumps: [15, 16, 17, 18, 19, 20], // s03 起跳的拍
  });

  /** 换镜时的两圈白色波纹：前后两镜都画，换镜处画面相接。n 是第几次换镜（0 起），(x, y) 是波纹中心。 */
  F.rings = function (ctx, s, n, x, y) {
    const T = F.cuts[n];
    S.ripples(ctx, { x, y, t: s.gt, hits: [T - 0.55, T - 0.35], speed: 0.52 * s.W, life: 1.4, width: 13 * s.u });
  };
  /** 换镜前后各 0.8 秒：新底色盖过来（cover），新剪影揭出来（open）。 */
  F.cover = (s, n) => wk.seg(s.gt, F.cuts[n] - 0.82, F.cuts[n] - 0.03);
  F.open = (t) => wk.seg(t, 0.03, 0.82);
  /** s01 取景下军鼓落点在画面上的位置（第一次换色从这里扩开）。 */
  F.snareAt = (s) => [s.W / 2 + (950 - 990) * 1.22 * s.u, s.H / 2 + (713 - 610) * 1.22 * s.u];
  /**
   * 鼓手与鼓组（侧面，面向右）。tt 是全片时间（定格时由镜头钳住）。坐标按 1080p 设计、乘 u。
   * @param {{theme:object, view?:{cx:number, cy:number, zoom:number}}} o
   */
  F.drummer = function (ctx, s, tt, o) {
    const u = s.u, G = 965 * u, v = o.view || { cx: 990 * u, cy: 610 * u, zoom: 1.22 };
    const hitsR = [...F.snare, ...F.rollR, F.crash], hitsL = [...F.hat, ...F.rollL];
    const beat = S.beat(tt, F.bpm), pR = S.pulse(tt, hitsR), pL = S.pulse(tt, hitsL), end = wk.seg(tt, F.crash + 0.04, F.crash + 0.42, 'cubicOut');
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
    // 身后的色块与军鼓上扩出的波纹
    // 波纹用本段的浅色；压在浅色圆上的那一段改用底色，圈才不断
    const ring = (color) => S.ripples(ctx, { x: 950 * u, y: 713 * u, t: tt, hits: hitsR, speed: 560 * u, life: 0.95, width: 12 * u, rings: 2, color });
    ring(o.theme.tint);
    S.disc(ctx, 700 * u, 560 * u, 330 * u, o.theme.tint, beat.pulse);
    ctx.save();
    ctx.beginPath(); ctx.arc(700 * u, 560 * u, 330 * u * (1 + 0.06 * beat.pulse), 0, Math.PI * 2); ctx.clip();
    ring(o.theme.top);
    ctx.restore();
    const cap = (x0, y0, x1, y1, w0, w1 = w0) => wk.rig.capsule(ctx, { x0: x0 * u, y0: y0 * u, x1: x1 * u, y1: y1 * u }, w0 * u, w1 * u, P.black);
    const plate = (x, y, rx, ry, rot) => { ctx.beginPath(); ctx.ellipse(x * u, y * u, rx * u, ry * u, rot, 0, Math.PI * 2); ctx.fill(); };
    ctx.fillStyle = P.black;
    S.floor(ctx, s, G);
    // 凳子
    cap(525, 787, 655, 787, 36); cap(590, 790, 590, 965, 14); cap(590, 880, 520, 965, 12); cap(590, 880, 660, 965, 12);
    // 大鼓（随拍子一胀）、吊镲（敲响后摇晃）
    const kick = 172 * (1 + 0.035 * beat.pulse);
    plate(1300, 790, kick, kick, 0); cap(1215, 950, 1195, 968, 16); cap(1385, 950, 1405, 968, 16);
    const dc = tt - F.crash, wob = dc > 0 ? 0.2 * Math.exp(-dc * 3) * Math.cos(dc * 16) : 0;
    cap(1200, 350, 1200, 700, 10); plate(1200, 345, 152, 13, -0.1 + wob);
    // 踩镲（左手敲到时一颤）、军鼓
    cap(1075, 505, 1075, 965, 10); cap(1075, 900, 1030, 965, 9); cap(1075, 900, 1120, 965, 9);
    plate(1075, 500, 106, 11, 0.07 * pL * Math.cos((tt % 0.6) * 40)); plate(1075, 516, 106, 10, 0);
    ctx.beginPath(); ctx.roundRect(835 * u, (713 + 3 * pR) * u, 230 * u, 92 * u, 12 * u); ctx.fill();
    cap(829, 716, 1071, 716, 16); cap(950, 800, 950, 965, 13); cap(950, 890, 885, 965, 10); cap(950, 890, 1015, 965, 10);
    // 鼓手：手由挥击曲线带着走；收槌之后双臂举起
    const mix = (a, b, k) => [wk.lerp(a[0], b[0], k), wk.lerp(a[1], b[1], k)], LEN = 228;
    const hand = (hit, a0, sw, up, a1) => {
      const h0 = [hit[0] - Math.cos(a0) * LEN, hit[1] - Math.sin(a0) * LEN];
      return { p: mix([h0[0] - 30 * sw, h0[1] - 108 * sw], up, end), a: wk.lerp(a0 - 1.05 * sw, a1, end) };
    };
    const toCrash = wk.smoothstep(F.rollR[1] + 0.03, F.crash - 0.12, tt);
    const hr = hand(mix([935, 713], [1086, 352], toCrash), wk.lerp(0.42, -0.32, toCrash), S.swing(tt, hitsR), [790, 305], -1.0);
    const hl = hand(tt > F.rollL[0] - 0.14 ? [905, 713] : [1005, 503], tt > F.rollL[0] - 0.14 ? 0.5 : 0.16, S.swing(tt, hitsL), [572, 295], -2.0);
    const bob = Math.max(pR, pL * 0.5) * (1 - end);
    const j = S.person(ctx, {
      x: 600 * u, y: (733 + 6 * bob) * u, h: 850 * u, view: 'side', hair: 'pony', sway: 0.03 * bob - 0.02 * end,
      pose: { lean: 0.14 + 0.04 * bob - 0.2 * end, head: 0.16 * bob - 0.22 * end, legR: [1.28, -1.2 - 0.06 * beat.pulse], legL: [1.5, -1.24], reachR: [hr.p[0] * u, hr.p[1] * u], reachL: [hl.p[0] * u, hl.p[1] * u], bendR: 1, bendL: 1 },
    });
    S.stick(ctx, j.handL[0], j.handL[1], hl.a, LEN * u, 11 * u);
    S.stick(ctx, j.handR[0], j.handR[1], hr.a, LEN * u, 11 * u);
    ctx.restore();
  };

  // 人群：九个人，身高、发型、起跳的习惯各不相同（every 2 的人隔一拍跳一次、跳得更高，不跳的那拍挥拳）
  const CROWD = [
    { x: 0.09, h: 0.41, hair: 'bun', dress: true, every: 1, d: 0.04, arms: 'v' },
    { x: 0.2, h: 0.48, hair: 'cap', every: 2, d: 0.0, arms: 'one' },
    { x: 0.3, h: 0.44, hair: 'long', dress: true, every: 1, d: 0.08, arms: 'v' },
    { x: 0.4, h: 0.50, hair: 'none', every: 1, d: 0.02, arms: 'one' },
    { x: 0.5, h: 0.46, hair: 'pony', every: 1, d: 0.0, arms: 'v' },
    { x: 0.6, h: 0.52, hair: 'afro', every: 2, d: 0.06, arms: 'v' },
    { x: 0.7, h: 0.43, hair: 'bun', every: 1, d: 0.03, arms: 'one' },
    { x: 0.8, h: 0.49, hair: 'none', dress: true, every: 1, d: 0.1, arms: 'v' },
    { x: 0.91, h: 0.45, hair: 'cap', every: 2, d: 0.01, arms: 'one' },
  ];
  F.crowdSize = CROWD.length;
  /** 第 i 个人在全片时间 gt 的摆法（交给 S.person / S.solve）。 */
  F.fan = function (s, i, gt) {
    const c = CROWD[i], b = S.beat(gt - c.d, F.bpm), jump = (k) => F.jumps.includes(k) && (c.every === 1 || k % 2 === 1);
    const hop = S.hop(b.p), air = jump(b.i) && b.p < 0.7, pre = jump(b.i + 1) && b.p >= 0.7;
    const y = air ? hop.y : 0, cr = air || pre ? hop.crouch : 0, up = 1 - cr, pump = jump(b.i) || b.i < 15 ? 0 : b.pulse;
    const flip = i % 2 === 0 ? 1 : -1, bend = 0.06 + 0.5 * cr + (air ? 0.18 * y : 0);
    const high = [2.55 + 0.25 * y - 1.5 * cr + 0.35 * pump, 0.25 - 0.5 * cr - 0.5 * pump], low = c.arms === 'one' ? [0.5 + 0.3 * y + 0.4 * cr, 1.5 - 0.6 * y] : high;
    const [aR, aL] = flip > 0 ? [high, low] : [low, high];
    return {
      x: c.x * s.W, ground: 0.885 * s.H, lift: y * (c.every === 2 ? 0.17 : 0.13) * c.h * s.H, h: c.h * s.H, hair: c.hair, dress: c.dress, sway: -0.05 * y + 0.03 * cr,
      pose: { lean: 0.05 * flip * (pump - 0.4 * cr), head: -0.1 * y, legL: [-bend, 2 * bend - 0.08], legR: [bend, -2 * bend + 0.08], armR: aR, armL: [-aL[0], -aL[1]] },
    };
  };
})();
