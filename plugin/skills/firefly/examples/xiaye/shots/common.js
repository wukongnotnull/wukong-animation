// 全片同一片夏夜草地：第一只萤火亮起 → 越来越多的光点在草上漂浮 → 镜头抬起，树下一群光点同步闪烁 → 一只光点飞近镜头成大光斑。
// 画面只取决于全片时间 s.gt。
(function () {
  const FF = wk.firefly, P = FF.palette;
  const GRASS = {
    far: { p: 0.5, y: 700, n: 900, h: [18, 46], w: [2.5, 4.5], color: P.grassFar, seed: 61 },
    mid: { p: 0.75, y: 880, n: 700, h: [50, 125], w: [4, 7], color: P.grassMid, seed: 62 },
    near: { p: 1, y: 1100, n: 520, h: [120, 300], w: [6, 12], color: P.grassNear, seed: 63 },
  };
  const V = { close: { ox: -240, oy: 330, zoom: 2.5 }, mid: { ox: -60, oy: 200, zoom: 1.3 }, full: { ox: 40, oy: -110, zoom: 1 }, near: { ox: 10, oy: -50, zoom: 1.12 } };
  const KEYS = [[0, V.close], [3.5, V.close], [6.0, V.mid], [7.3, V.mid], [10.0, V.full], [12.0, V.full], [14.0, V.near]];
  const FOCUS = [[0, 1], [3.5, 1], [6, 0.85], [7.3, 0.85], [10, 0.55], [12, 0.55], [13.5, 0.8]];
  const WAVES = [{ at: 9.7, x0: 1000, speed: 850, dur: 1.0 }, { at: 10.9, x0: 1000, speed: 850, dur: 1.0 }];
  const field = () => FF.swarm({ n: 120, seed: 5, x: [-300, 2200], y: [560, 990], p: [0.48, 1.05], wake: [3.0, 7.6] });
  const tree = () => FF.swarm({ n: 64, seed: 8, x: [980, 1720], y: [400, 690], p: [0.42, 0.6], wake: [6.6, 8.8], sync: () => true });
  // 第一只（s01）与飞近镜头的那一只（s04）按剧本走
  function heroes(t) {
    const a = { x: 722 + 10 * Math.sin(t * 0.6), y: 900 - 4 * t, p: 1, size: 1.1, b: Math.max(FF.pulse((t - 0.8) / 1.7), FF.pulse((t - 2.7) / 1.6) * 0.85, t > 4.3 ? FF.pulse((((t - 4.3) % 3.1) / 1.2)) * 0.8 : 0) };
    const k = wk.seg(t, 12.1, 14.9, 'sineInOut');
    const b = { x: wk.lerp(1180, 930, k) + 30 * Math.sin(t * 0.8), y: wk.lerp(760, 520, k) - 40 * Math.sin(k * Math.PI), p: wk.lerp(0.85, 2.25, k * k), size: 1.1, b: wk.seg(t, 11.6, 12.3) * (0.82 + 0.18 * Math.sin(t * 2.1)) };
    return [a, b];
  }
  wk.film = {
    play(ctx, s) {
      const t = s.gt, cam = FF.path(KEYS, t), focus = wk.keys(t, FOCUS, 'sineInOut');
      const syncMix = wk.seg(t, 9.0, 9.6) * (1 - wk.seg(t, 11.7, 12.3));
      const dim = 1 - 0.45 * wk.seg(t, 12.4, 14.4);
      const st = [...FF.state(field(), t, { gain: dim }), ...FF.state(tree(), t, { waves: WAVES, syncMix, gain: dim }), ...heroes(t)];
      const pts = FF.project(s, cam, st, { focus, dof: 1.5 });
      const lights = FF.lights(pts, s);
      FF.backdrop(ctx, s, cam, { moon: [1790, 70, 28], tree: [1330, 612, 1], blur: 10 * wk.seg(focus, 0.75, 1) });
      FF.grass(ctx, s, cam, t, GRASS.far, lights.filter((l) => l.p < 0.65));
      FF.ambient(ctx, s, pts, { filter: (l) => l.p < 0.62, gain: 0.02, r: 560 });
      FF.draw(ctx, s, pts, { pMax: 0.62 });
      FF.grass(ctx, s, cam, t, GRASS.mid, lights.filter((l) => l.p >= 0.6 && l.p < 0.92));
      FF.draw(ctx, s, pts, { pMin: 0.62, pMax: 0.95 });
      FF.grass(ctx, s, cam, t, GRASS.near, lights.filter((l) => l.p >= 0.88 && l.p < 1.2));
      FF.draw(ctx, s, pts, { pMin: 0.95 });
      FF.finish(ctx, s);
      FF.title(ctx, s, { text: '夏夜', x: s.W * 0.27, y: s.H * 0.27, size: 104 * s.u, k: wk.seg(t, 13.4, 14.8) });
    },
  };
})();
