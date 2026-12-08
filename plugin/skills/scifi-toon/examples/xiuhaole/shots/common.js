// 全片一场戏：MOD-7 控制室。工程师拍拍漏液的管子说没事，球球越瞪越大，管子喷出泡泡，两人定格。
// 表演由全片时间决定（一拍二取帧）；各镜只给机位和同步点。
(function () {
  const T = wk.scifitoon, seg = wk.seg, lerp = wk.lerp;
  const FREEZE = 13.4; // 定格时刻（全片时间）
  const snap = (t, a, d = 0.12) => seg(t, a, a + d, 'cubicOut'); // 姿态间的快速过渡
  const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

  /** 工程师的表演。cue：{ pat1, pat2, burst }（全片时间） */
  function engineer(L, t, cue) {
    const h = L.eng.h, px = L.pipe.x - L.pipe.w * 0.5, ex = L.eng.x;
    const patT = [(px - ex) / h + 0.02, (0.6 * L.H - L.floor) / h];
    const turn1 = t >= 4.25, turn2 = t >= 6.0;
    const dir = turn1 && !turn2 ? 1 : -1;
    // 手：扳手扛肩 → 拍管子 → 竖大拇指
    let handF = [0.2, -0.25], handB = [-0.17, -0.27], fistF = 'fist', wrench = true;
    if (turn1 && !turn2) {
      wrench = false; fistF = 'open';
      const press = Math.max(1 - Math.min(1, Math.abs(t - cue.pat1) / 0.18), 1 - Math.min(1, Math.abs(t - cue.pat2) / 0.18));
      const reach = snap(t, 4.55, 0.2) * (1 - snap(t, 5.8, 0.15));
      handF = lerp2([0.15, -0.3], lerp2([patT[0] - 0.05, patT[1] - 0.06], patT, press), reach);
    }
    if (turn2) { wrench = false; fistF = 'thumb'; handF = lerp2([0.15, -0.3], [0.33, -0.5], snap(t, 6.05, 0.15)); }
    const talking = t > 6.2 && t < 7.3;
    const shock = cue.burst ? snap(t, cue.burst + 0.25, 0.1) : 0;
    let look = t < 2.4 ? [-1, 0] : t < 3.4 ? [1, -0.3] : [-1, 0];
    if (turn1 && !turn2) look = [1, 0.4];
    if (turn2) look = [-1, 0];
    if (shock) look = [0, 0];
    const blink = [1.4, 3.6, 6.9].some((b) => t > b && t < b + 0.13) ? 1 : 0;
    let mouth = t < 2.6 ? 'smile' : t < 4.25 ? 'flat' : turn2 ? 'grin' : 'smile';
    if (talking) mouth = 'talk';
    return { x: ex, y: L.floor, h, dir, handF, handB, fistF, wrench, wrenchRot: -0.35, look, blink: shock ? 0 : blink, mouth, talk: Math.abs(Math.sin(t * 13)), brow: t > 2.6 && t < 4.25 ? 1 : 0, wide: shock, sweat: shock ? seg(t, cue.burst + 0.4, cue.burst + 1.8) + 0.01 : 0, lean: Math.sin(t * 2) * 0.01 };
  }

  /** 球球的表演。cue：{ stare: [t1,t2,t3], burst } */
  function buddy(L, t, cue) {
    const st = cue.stare || [], burst = cue.burst;
    let wide = 0;
    st.forEach((a, i) => { wide = Math.max(wide, [0.3, 0.62, 1.0][i] * snap(t, a, 0.07)); });
    if (t >= 8) wide = Math.max(wide, 0);
    if (t >= 11) wide = 1.0;
    if (burst) wide = Math.max(wide, 1.0 + 0.2 * snap(t, burst + 0.15, 0.08));
    const point = seg(t, 0.8, 0.95) * (1 - seg(t, 3.3, 3.45));
    const nervous = t >= (st[1] ?? 99);
    const mouth = burst && t > burst + 0.15 ? 'o' : nervous ? 'wobble' : t < 3.5 ? 'o' : 'smile';
    const flicker = t > 8 ? (Math.floor(t * (nervous ? 10 : 4)) % 2 ? 1 : 0.15) : undefined;
    return { x: L.bud.x, y: L.bud.y + Math.sin(t * 2.4) * 7 * L.u, r: L.bud.r, dir: 1, wide, point, arms: burst ? snap(t, burst + 0.2, 0.1) : 0, look: wide > 0 ? [0.3, 0] : [1, 0], blink: t > 2.2 && t < 2.33 ? 1 : 0, mouth, sweat: t > (st[2] ?? 99) + 0.4 ? seg(t, (st[2] ?? 0) + 0.4, (st[2] ?? 0) + 1.6) + 0.01 : 0, flicker };
  }

  wk.film = {
    views(s) {
      const L = T.layout(s), W = s.W, H = s.H;
      if (s.orientation === 'portrait') return { full: { cx: W / 2, cy: H / 2, zoom: 1 }, mid: { cx: L.eng.x + 0.08 * W, cy: 0.6 * H, zoom: 1.45 }, close: { cx: L.bud.x + 0.04 * W, cy: L.bud.y - 0.01 * H, zoom: 2.4 } };
      return { full: { cx: W / 2, cy: H / 2, zoom: 1 }, mid: { cx: 0.74 * W, cy: 0.56 * H, zoom: 1.8 }, close: { cx: L.bud.x + 0.004 * W, cy: L.bud.y - 0.005 * H, zoom: 3 } };
    },
    /**
     * @param {object} v 机位
     * @param {{pat1?:number, pat2?:number, stare?:number[], burst?:number}} cue 同步点（全片时间）
     * @param {{say?:string, sayAt?:number[], sayWho?:'eng'|'bud', card?:number}} st
     */
    scene(ctx, s, v, cue = {}, st = {}) {
      const L = T.layout(s), u = s.u;
      const raw = s.gt, t = T.twos(Math.min(raw, FREEZE));
      const pat1 = cue.pat1 ?? 5.0, pat2 = cue.pat2 ?? 5.55, burst = cue.burst;
      const c = { pat1, pat2, burst, stare: cue.stare };
      // 管子状态
      const wob = (a) => (t > a ? Math.sin((t - a) * 34) * Math.exp(-(t - a) * 6) * 14 * u : 0);
      const bulge = t < 7.3 ? 0 : t < 11 ? 0.45 * seg(t, 7.3, 8.2) : burst ? lerp(0.45, 1, seg(t, 11, burst)) : 0.45;
      const tau = burst ? t - burst : 0;
      const bub = T.burst(L, tau);
      ctx.save();
      const line = T.view(ctx, s, v);
      T.space(ctx, s, v, L);
      if (bub.outside.length) { ctx.save(); ctx.beginPath(); ctx.arc(L.port.x, L.port.y, L.port.r, 0, Math.PI * 2); ctx.clip(); T.bubbles(ctx, bub.outside, line); ctx.restore(); }
      T.room(ctx, s, v, L);
      T.console(ctx, L, t, { line, alarm: burst ? seg(t, burst, burst + 0.2) : 0 });
      T.tank(ctx, L, t, { line });
      T.plant(ctx, L, t, { line });
      const pr = T.pipe(ctx, L, { t, line, wobble: wob(pat1) + wob(pat2), bulge, burst: burst ? seg(t, burst, burst + 0.15) : 0, drip: t < pat2 ? 1 : 0, puddle: 1 });
      const e = engineer(L, t, c);
      T.engineer(ctx, { ...e, line });
      const b = buddy(L, t, c);
      T.buddy(ctx, { ...b, t, line });
      if (bub.inside.length) T.bubbles(ctx, bub.inside, line);
      // 球球受惊时头顶的惊叹号
      if (cue.stare && t > cue.stare[2]) T.mark(ctx, { x: b.x + b.r * 1.3, y: b.y - b.r * 1.45, text: '!', size: b.r * 0.9, k: seg(t, cue.stare[2], cue.stare[2] + 0.12) });
      if (burst) {
        T.mark(ctx, { x: pr.joint[0] + 40 * u, y: pr.joint[1] - 90 * u, text: '噗！', size: 70 * u, rot: 0.15, color: T.palette.pink, k: seg(t, burst, burst + 0.1) * (1 - seg(t, burst + 0.7, burst + 0.85)) });
      }
      ctx.restore();
      // 对白气泡（屏幕空间，字号不随机位变）
      if (st.say) {
        const k = seg(raw, st.sayAt[0], st.sayAt[0] + 0.15) * (1 - seg(raw, st.sayAt[1], st.sayAt[1] + 0.1));
        const anchor = st.sayWho === 'bud' ? [b.x - b.r * 0.7, b.y - b.r * 1.0] : [e.x - 0.12 * e.h, L.floor - 0.82 * e.h];
        const [ax, ay] = T.toScreen(s, v, anchor[0], anchor[1]);
        T.balloon(ctx, { x: ax, y: ay, text: st.say, size: 56 * u, side: -1, k, u, lift: 50 * u });
      }
      T.finish(ctx, s);
      if (st.card !== undefined) T.card(ctx, s, { x: 0.8 * s.W, y: 0.86 * s.H, text: '修好了吗？', size: 66 * u, k: seg(raw, st.card, st.card + 0.2) });
    },
  };
})();
