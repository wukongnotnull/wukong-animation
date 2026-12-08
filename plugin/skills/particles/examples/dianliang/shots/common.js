// 全片同一群粒子：散乱漂浮 → 聚成灯泡 → 灯丝点亮、爆散成旋转星云 → 收拢成片名「点亮」。画面只取决于全片时间 s.gt。
(function () {
  const PT = wk.particle, N = 5200, NF = 900;
  const sw = () => PT.swarm({ n: N, seed: 59, box: [1150, 680, -450, 1200], warm: 0.035 });
  // 原创的灯泡图标：玻璃泡、收口、三道螺纹、触点；灯丝单独一组（点亮时变暖色）
  function bulb(g) {
    g.lineWidth = 8;
    g.beginPath();
    g.arc(0, -80, 175, Math.PI * 0.78, Math.PI * 2.22);
    g.quadraticCurveTo(70, 70, 62, 140); g.lineTo(-62, 140); g.quadraticCurveTo(-70, 70, -175 * Math.cos(Math.PI * 0.22), -80 + 175 * Math.sin(Math.PI * 0.22));
    g.stroke();
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-64 + k * 3, 166 + k * 26); g.lineTo(64 - k * 3, 158 + k * 26); g.stroke(); }
    g.beginPath(); g.moveTo(-40, 236); g.quadraticCurveTo(0, 262, 40, 236); g.stroke();
    // 高光弧
    g.lineWidth = 6; g.beginPath(); g.arc(0, -80, 128, Math.PI * 1.08, Math.PI * 1.38); g.stroke();
  }
  function filament(g) {
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(-24, 140); g.lineTo(-55, -17);
    for (let k = 0; k < 4; k++) {
      g.lineTo(-55 + (k + 0.5) * 27.5, -48);
      g.lineTo(-55 + (k + 1) * 27.5, -17);
    }
    g.lineTo(24, 140);
    g.stroke();
  }
  let SHAPES = null;
  function shapes() {
    if (SHAPES) return SHAPES;
    const o = PT.shape('bulb', N - NF, { w: 460, h: 560, step: 2, seed: 11, depth: 14 }, bulb);
    const f = PT.shape('filament', NF, { w: 460, h: 560, step: 1, seed: 12, depth: 6 }, filament);
    const all = new Float32Array(N * 3); all.set(o, 0); all.set(f, (N - NF) * 3);
    SHAPES = { bulb: all, text: PT.textShape('点亮', N, { size: 330, step: 3, seed: 13 }) };
    return SHAPES;
  }
  const timelines = new Map();
  function timeline(portrait) {
    if (timelines.has(portrait)) return timelines.get(portrait);
    const S = sw(), sh = shapes();
    // 星幕与旋臂的长轴跟随画幅；灯泡和字形不跟着转。
    const orient = form => !portrait ? form : (i, t, out) => {
      form(i, t, out);
      const x = out[0]; out[0] = -out[1]; out[1] = x;
    };
    const tl = PT.timeline(S, [
      { at: 0, form: orient(PT.scatter(S, { amp: 70, spin: 0.035 })) },
      { at: 3.3, dur: 2.3, spread: 1.4, bulge: -200, form: PT.formation(sh.bulb, { y: 10, sway: 0.08, jitter: 2 }) },
      // 从热的灯丝向外传开；先后起飞由距灯丝的距离主导，避免整只灯泡同时穿过星核。
      { at: 8.8, dur: 1.95, spread: 0.85, bulge: 320,
        order: i => 0.7 * Math.min(1, Math.hypot(sh.bulb[3*i], sh.bulb[3*i+1] + 30) / 270) + 0.3 * S.rnd[4*i+2],
        form: orient(PT.nebula(S, { radius: 550, speed: 0.25, tilt: 0.85, t0: 8.8 })) },
      { at: 11.6, dur: 2.0, spread: 1.0, bulge: -240, form: PT.formation(sh.text, { y: -40, jitter: 1.5, sway: 0.05 }) },
    ]);
    timelines.set(portrait, tl);
    return tl;
  }
  const V = { full: { cx: 0, cy: 0, zoom: 1 }, mid: { cx: 0, cy: 10, zoom: 1.28 }, near: { cx: 0, cy: 0, zoom: 1.55 } };
  const KEYS = [[0, V.full], [3.6, V.full], [6.4, V.mid], [8.7, V.mid], [11.1, V.near], [12.2, V.near], [14.2, V.full]];
  wk.film = {
    play(ctx, s) {
      const t = s.gt, cam = PT.path(KEYS, t), S = sw();
      const lit = wk.seg(t, 7.5, 8.3, 'sineInOut') * (1 - wk.seg(t, 9.6, 11.4));
      PT.backdrop(ctx, s);
      // 灯泡点亮：灯丝处一团暖光，爆散时散开
      const [fx, fy] = PT.project(s, cam, 0, -22);
      PT.flare(ctx, s, { x: fx, y: fy, r: (380 + 160 * wk.seg(t, 8.9, 10.2)) * cam.zoom * s.u, k: wk.seg(t, 7.5, 8.4, 'sineInOut') * (1 - wk.seg(t, 9.0, 10.4, 'sineInOut')) * 0.55 });
      PT.draw(ctx, s, S, timeline(s.orientation === 'portrait'), t, { cam, size: 2.6, alpha: 0.85, trail: 0.05, glow: 0.5, boost: 1 + 0.5 * (1 - wk.seg(t, 3.3, 5.5)), warm: i => (i >= N - NF ? lit : 0), white: 0.15 * wk.seg(t, 7.5, 8.3) * (1 - wk.seg(t, 9, 10)) + 0.3 * wk.seg(t, 13.2, 14.4) });
      PT.finish(ctx, s);
      PT.caption(ctx, s, { text: '5 200 PARTICLES', x: s.W / 2, y: s.H / 2 + 212 * s.u, size: 30 * s.u, k: wk.seg(t, 14.0, 14.8) });
    },
  };
})();
