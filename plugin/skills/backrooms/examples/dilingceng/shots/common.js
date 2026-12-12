// 全片一层黄色的迷宫：走廊、拐角、大房间、远处一条长走廊。相机沿路径手持前进。
(function () {
  const TH = wk.three, B = wk.br, P = B.palette, seg = wk.seg, lerp = wk.lerp;
  const MAP = [
    '##############',
    '#............#',
    '#.##.#..#.##.#',
    '#.##........##',
    '#....#..#....#',
    '####.######..#',
    '####.######..#',
    '####.######..#',
    '####........##',
    '##############',
  ];
  const build = () => TH.scene('dilingceng', (T) => {
    const scene = new T.Scene();
    scene.fog = new T.Fog(P.fog, 6, 34);
    TH.lights(scene, { hemi: ['#FFF6D8', '#8E7A44', 1.6] });
    const mz = B.maze(scene, MAP, { cell: 4, height: 3 });
    const lamps = [0, 1, 2].map(() => { const l = new T.PointLight('#FFF3C8', 6, 14, 1.6); scene.add(l); return l; });
    return { scene, mz, lamps, cam: TH.perspective(58, { far: 120 }) };
  });
  // 路径：走廊 (4,7)→(4,4)，右转进大房间 (6,4)→(9,3)，再看向上方长走廊 (1,1)→(12,1)
  const KEYS = [[0, [4, 7.6], [4, 3]], [3.4, [4, 5.6], [4.6, 3]], [6, [4.3, 4.6], [7, 3.4]], [8, [5.2, 4], [9, 3]], [11.5, [7.4, 3.2], [7.6, 2.2]], [15, [7.6, 1.4], [1, 1]]];
  function pathAt(t) {
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const [t0, p0, l0] = KEYS[i], [t1, p1, l1] = KEYS[i + 1], k = wk.ease.sineInOut(wk.clamp((t - t0) / (t1 - t0)));
    return { p: [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)], l: [lerp(l0[0], l1[0], k), lerp(l0[1], l1[1], k)] };
  }
  wk.film = {
    draw(ctx, s, { flick = 1, tracking = 0 } = {}) {
      const t = s.gt, st = build();
      ctx.fillStyle = P.fog; ctx.fillRect(0, 0, s.W, s.H);
      const { p, l } = pathAt(t), cp = st.mz.at(p[0], p[1]), cl = st.mz.at(l[0], l[1]);
      const [dx, dy, dr] = B.handheld(t, 1.4), bob = 0.03 * Math.sin(t * 6.2);
      st.cam.position.set(cp[0] + dx, 1.6 + dy + bob, cp[1]);
      st.cam.up.set(0, 1, 0); st.cam.lookAt(cl[0], 1.5, cl[1]); st.cam.rotateZ(dr);
      st.cam.fov = s.orientation === 'portrait' ? 78 : 58;
      // 相机附近的三盏灯跟着走，模拟头顶的日光灯
      st.lamps.forEach((lp, i) => { const a = st.mz.at(lerp(p[0], l[0], 0.15 * i), lerp(p[1], l[1], 0.15 * i)); lp.position.set(a[0], 2.8, a[1]); lp.intensity = 6 * (i === 0 ? flick : 1); });
      st.mz.lights.forEach((m, i) => m.material.color.set(P.light).multiplyScalar(i % 7 === 3 ? 0.55 + 0.45 * flick : 1));
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral', exposure: 1.15 });
      const sec = 7 + Math.floor(t), stamp = `SEP 03 1996  02:14:${String(sec).padStart(2, '0')}`;
      B.vhs(ctx, s, { stamp, tracking });
      return st;
    },
  };
})();
