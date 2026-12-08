// 《一次反击》：一次进攻从头到尾是同一段比赛，四个镜头共用这里的球场、球员走位、机位轨道与包装层。
// 比赛时间 g 在两处定格时停住（3.3 秒起画线讲解，8.2 秒恢复播放；13.5 秒进球后再定格），球员和球的位置只由 g 决定。
(function () {
  const T = wk.telestrator, V = wk.vg, P = T.palette;
  const FREEZE = 3.3, PLAY = 8.2, END = 13.5;
  const gameTime = (gt) => (gt < FREEZE ? gt : gt < PLAY ? FREEZE : Math.min(gt, END) - (PLAY - FREEZE));
  // 比赛时间上的几个节点
  const G = { pass1: [3.5, 4.8], cross: [5.05, 6.15], shot: [7.3, 7.72] };

  // 画在球场上的线（球场坐标，米）
  const RUN11 = [[20, 53], [28, 51.6], [36, 47.5]];
  const RUN9 = [[25, 37], [31, 34.3], [38, 34.4], [43, 35.3]];
  const PASS1 = [[14.2, 32.6], [25, 40.5], [36.2, 47]];
  const PASS2 = [[36.6, 46.6], [40.4, 41], [43.2, 36.2]];
  const GAP = [[29.6, 41.6], [28.8, 29.4], [40, 30.4], [40, 40.2]];

  const L = 'linear';
  const TRACKS = {
    b8: [[0, [3, 31]], [3.3, [13, 32], L], [5.6, [19, 33], 'quadOut']],
    b7: [[0, [5, 13]], [3.3, [14, 13], L], [8.4, [35, 12], L]],
    o6: [[0, [-3, 33.6]], [3.3, [8.6, 33.2], L], [8.4, [19, 33.6], L]],
    o4: [[0, [27, 43]], [3.3, [29.4, 43.6], L], [4.8, [33.4, 46], L], [6.2, [39, 42], L], [8.4, [45, 38.5], L]],
    o5: [[0, [26.6, 27]], [3.3, [28.6, 27.6], L], [5, [32, 29.6], L], [6.2, [38, 32], L], [7.3, [44, 33.2], L], [8.4, [47, 33.8], L]],
    o2: [[0, [23, 15]], [3.3, [25, 14.6], L], [8.4, [37, 13.6], L]],
    o3: [[0, [8, 61]], [3.3, [16, 59], L], [4.8, [29, 53], L], [8.4, [41, 46], L]],
    gk: [[0, [50.6, 34]], [3.3, [50.4, 34.2], L], [6.2, [49.7, 34.5], L], [7.3, [49.3, 34.3], L], [7.8, [49.9, 31.8], 'quadOut']],
  };
  /** 某名球员在比赛时间 g 的位置。 */
  function where(id, g) {
    if (id === 'b11') {
      if (g < 3.3) return V.track([[0, [9, 55]], [3.3, RUN11[0], L]], g);
      if (g < 4.8) { const q = T.along(RUN11, wk.ease.sineInOut(wk.seg(g, 3.35, 4.8))); return [q.x, q.y]; }
      return V.track([[4.8, RUN11[2]], [5.1, [36.6, 47.2], L], [8.4, [42, 44], 'quadOut']], g);
    }
    if (id === 'b9') {
      if (g < 3.3) return V.track([[0, [23, 37.6]], [3.3, RUN9[0], L]], g);
      if (g < 6.1) { const q = T.along(RUN9, wk.ease.sineInOut(wk.seg(g, 3.5, 6.1))); return [q.x, q.y]; }
      return V.track([[6.1, RUN9[3]], [7.3, [46.6, 35.1], L], [8.4, [48.4, 35], 'quadOut']], g);
    }
    return V.track(TRACKS[id], g);
  }
  const ROSTER = [['b8', 'home', 8], ['b11', 'home', 11], ['b9', 'home', 9], ['b7', 'home', 7], ['o6', 'away', 6], ['o4', 'away', 4], ['o5', 'away', 5], ['o2', 'away', 2], ['o3', 'away', 3], ['gk', 'keeper', 1]];
  function players(g) {
    return ROSTER.map(([id, team, no], i) => {
      const a = where(id, g), b = where(id, g - 0.08), vx = (a[0] - b[0]) / 0.08, vy = (a[1] - b[1]) / 0.08, v = Math.hypot(vx, vy);
      const p = { id, team, no, x: a[0], y: a[1], speed: wk.clamp(v / 6), phase: g * 10 + i * 1.7, face: Math.abs(vx) > 0.4 ? Math.sign(vx) : team === 'home' ? 1 : -1 };
      if (id === 'gk') { p.face = -1; p.tilt = -1.1 * wk.ease.quadOut(wk.seg(g, 7.36, 7.8)); }
      return p;
    });
  }
  function ball(g) {
    const feet = (id, lead) => { const q = where(id, g); return { x: q[0] + lead + 0.3 * Math.sin(g * 10), y: q[1] - 0.5, h: 0, spin: g * 6 }; };
    if (g < G.pass1[0]) return feet('b8', 1.3);
    if (g < G.pass1[1]) { const k = wk.seg(g, ...G.pass1), q = T.along(PASS1, wk.lerp(k, wk.ease.quadOut(k), 0.4)); return { x: q.x, y: q.y, h: 0, spin: g * 14 }; }
    if (g < G.cross[0]) return { x: 36.9, y: 46.8, h: 0, spin: g * 6 };
    if (g < G.cross[1]) { const k = wk.seg(g, ...G.cross), q = T.along(PASS2, k); return { x: q.x, y: q.y, h: 0.9 * Math.sin(Math.PI * k), spin: g * 14 }; }
    if (g < G.shot[0]) return feet('b9', 1.2);
    const k = wk.seg(g, ...G.shot), a = where('b9', G.shot[0]), drop = wk.seg(g, G.shot[1], G.shot[1] + 0.7);
    return { x: wk.lerp(a[0] + 1.2, 53.9, k) - 0.5 * wk.ease.quadOut(drop), y: wk.lerp(a[1] - 0.5, 36.3, k), h: (0.2 + 1.2 * k) * (1 - wk.ease.quadIn(drop)), spin: g * 16 };
  }

  // 机位轨道（全片时间）：[x, y, zoom]
  const CAM = [[0, [22, 34, 1]], [3.3, [24, 35, 1.05], L], [4.7, [25.5, 41, 1.5]], [8, [26.5, 41, 1.55], L], [9.7, [34, 45, 2]], [11.1, [41, 38.5, 2.1]], [12, [43.5, 36.2, 2.02]], [13.3, [41, 34, 1.16]], [15.5, [41, 34, 1.2], L]];
  // 讲解条：[进场, 退场, 序号, 文字]
  const NOTES = [[0.5, 3.2, '', '蓝队 8 号带球推进'], [3.6, 4.75, '1', '圈出持球人：蓝队 8 号'], [5.05, 6.65, '2', '虚线是传球，实线是跑位'], [6.95, 8.1, '3', '两名中卫之间：空当 16 米'], [8.45, 11.6, '4', '按线播放'], [12.9, 99, '5', '进球 · 两脚传球打穿防线']];

  wk.film = {
    /**
     * 画一帧。st 里是这一镜的标注进度（0..1）：ring 圈、pass 传球线、runs 两条跑位线、gap 空当与距离、cone 射门角度、goal 进球、hero 圈出进球者。
     */
    play(ctx, s, st = {}) {
      const gt = s.gt, g = gameTime(gt), c = V.track(CAM, gt), cam = T.cam(s, { x: c[0], y: c[1], zoom: c[2] });
      const frozen = wk.seg(gt, FREEZE, FREEZE + 0.4) * (1 - wk.seg(gt, PLAY - 0.2, PLAY + 0.2)) + 0.6 * wk.seg(gt, END, END + 0.4);
      const dg = g - G.shot[1], bulge = dg > 0 ? 1.1 * Math.exp(-dg * 3.2) * Math.abs(Math.cos(dg * 8)) : 0;
      T.pitch(ctx, s, cam, { t: g, net: { bulge, y: 36.3, h: 1.3 } });
      const ps = players(g), by = (id) => ps.find((p) => p.id === id), b8 = by('b8'), b9 = by('b9');
      // 垫在球员脚下的标注
      const gone = wk.seg(gt, PLAY, PLAY + 0.8);
      T.zone(ctx, s, cam, GAP, { k: st.gap ?? 0, alpha: 1 - gone });
      const sh = where('b9', Math.min(g, G.shot[0]));
      T.zone(ctx, s, cam, [[sh[0] + 1, sh[1] - 0.3], [52.5, 30.34], [52.5, 37.66]], { k: st.cone ?? 0, alpha: 1 - 0.5 * wk.seg(gt, END, END + 0.5), step: 0.9, seed: 4 });
      T.spot(ctx, s, cam, { x: b8.x, y: b8.y, k: wk.seg(st.ring ?? 0, 0.5, 1) * (1 - gone), t: gt });
      T.spot(ctx, s, cam, { x: b9.x, y: b9.y, k: st.hero ?? 0, t: gt });
      T.cast(ctx, s, cam, ps, ball(g));
      T.freeze(ctx, s, frozen);
      // 压在定格画面上的手绘标注；播放时线被球和球员「吃掉」
      T.ring(ctx, s, cam, { x: 13, y: 32, r: 2.6, k: wk.seg(st.ring ?? 0, 0, 0.75), alpha: 1 - gone, seed: 5 });
      T.label(ctx, s, cam, { x: 13, y: 32, text: '持球', k: wk.seg(st.ring ?? 0, 0.6, 1), alpha: 1 - gone });
      T.pass(ctx, s, cam, PASS1, { k: st.pass ?? 0, from: wk.seg(g, ...G.pass1), seed: 11 });
      T.run(ctx, s, cam, RUN11, { k: wk.seg(st.runs ?? 0, 0, 0.42), from: wk.ease.sineInOut(wk.seg(g, 3.35, 4.8)), seed: 12 });
      T.run(ctx, s, cam, RUN9, { k: wk.seg(st.runs ?? 0, 0.42, 0.84), from: wk.ease.sineInOut(wk.seg(g, 3.5, 6.1)), seed: 13 });
      T.pass(ctx, s, cam, PASS2, { k: wk.seg(st.runs ?? 0, 0.8, 1), from: wk.seg(g, ...G.cross), seed: 14 });
      T.measure(ctx, s, cam, [28.6, 28.6], [29.4, 42.6], { k: wk.seg(st.gap ?? 0, 0.3, 1), text: '16 米', alpha: 1 - gone });
      T.ring(ctx, s, cam, { x: b9.x, y: b9.y, r: 2.6, k: wk.seg(st.hero ?? 0, 0, 0.7), seed: 21 });
      T.label(ctx, s, cam, { x: b9.x, y: b9.y, text: '9 号 · 进球', k: wk.seg(st.hero ?? 0, 0.5, 1) });
      T.finish(ctx, s);
      // 包装层
      const sec = 10 + Math.floor(g * 1.0);
      T.scorebug(ctx, s, { k: wk.seg(gt, 0.2, 0.7), home: { name: '蓝队', score: st.goal > 0 ? 2 : 1, prev: 1 }, away: { name: '橙队', score: 1 }, clock: `67:${sec}`, flash: st.goal ?? 0 });
      T.tag(ctx, s, { k: wk.seg(gt, 0.3, 0.8), mode: frozen > 0.5 ? 'freeze' : 'play' });
      for (const [a, b, no, text] of NOTES) if (gt >= a && gt < b + 0.3) T.caption(ctx, s, { k: wk.seg(gt, a, a + 0.6), out: wk.seg(gt, b, b + 0.3), no, text });
    },
  };
})();
