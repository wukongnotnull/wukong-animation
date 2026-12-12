// 全片一座山谷：两侧山脊、中间一个湖、湖边的树和石头、一群鸟。相机路径是全片时间的函数。
(function () {
  const TH = wk.three, L = wk.lp, seg = wk.seg, lerp = wk.lerp;
  const N = wk.noise(40);
  const height = (x, z) => {
    const valley = Math.min(1, Math.abs(x + 2.5 * Math.sin(z * 0.08)) / 14);
    const ridge = valley * valley * 9 + 2.2 * N.fbm2(x * 0.07, z * 0.07, 4) * valley;
    const back = Math.max(0, -z - 10) * 0.35;
    return Math.max(-0.4, ridge + back * valley + 0.8 * N.fbm2(x * 0.18 + 9, z * 0.18, 2) - 0.6);
  };
  const build = () => TH.scene('shangu', (T) => {
    const scene = new T.Scene();
    scene.fog = new T.Fog(L.palette.fog, 18, 70);
    TH.lights(scene, { hemi: ['#FFD9C4', '#5A4E7A', 1.3], key: { color: '#FFD7A8', intensity: 2.6, pos: [-6, 10, -30], area: 30, mapSize: 2048, radius: 2, far: 90 } });
    L.terrain(scene, { size: 70, seg: 56, height, seed: 40 });
    const water = L.water(scene, { w: 16, d: 26, y: 0.05, seg: 14 });
    water.position.z = 4;
    const trees = [], rng = wk.rng(41);
    for (let i = 0; i < 26; i++) {
      const z = -6 + rng() * 22, side = rng() < 0.5 ? -1 : 1, x = side * (5.5 + rng() * 6) - 2.5 * Math.sin(z * 0.08);
      const y = height(x, z);
      if (y < 0.3 || y > 4.5) continue;
      const tr = L.tree(scene, { h: 1.8 + rng() * 1.4, seed: 40 + i }); tr.position.set(x, y - 0.05, z); trees.push(tr);
    }
    for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * (5 + i * 0.6), z = 6 + i * 2; L.rock(scene, { r: 0.5 + (i % 3) * 0.25, seed: 50 + i }).position.set(x, height(x, z) + 0.1, z); }
    const birds = [];
    for (let i = 0; i < 7; i++) birds.push(L.bird(scene));
    return { scene, water, trees, birds, cam: TH.perspective(42, { far: 200 }) };
  });
  // 相机关键帧：[时间, 位置, 看向]
  const KEYS = [
    [0, [0, 9, 34], [0, 6, -20]],
    [4, [0, 7, 30], [0, 3, -10]],
    [8, [-1, 2.4, 17], [-2, 1.2, 0]],
    [11.5, [3.5, 1.4, 11], [-3, 1.2, 2]],
    [15, [0, 16, 36], [0, 1, -4]],
  ];
  function camAt(t) {
    let i = 0;
    while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const [t0, p0, l0] = KEYS[i], [t1, p1, l1] = KEYS[i + 1], k = wk.ease.sineInOut(wk.clamp((t - t0) / (t1 - t0)));
    return { pos: p0.map((v, j) => lerp(v, p1[j], k)), look: l0.map((v, j) => lerp(v, l1[j], k)) };
  }
  wk.film = {
    draw(ctx, s, o = {}) {
      const t = s.gt, st = build();
      const sunY = lerp(0.78, 0.36, seg(t, 0, 6, 'sineOut')) + 0.2 * seg(t, 11.5, 15, 'sineInOut');
      L.sky(ctx, s, { sunX: 0.52, sunY, sunR: 105 });
      L.waves(st.water, t);
      st.birds.forEach((b, i) => {
        const k = (t - 8.2 - i * 0.12) / 3.4, on = k > 0 && k < 1;
        b.visible = on;
        if (!on) return;
        b.position.set(lerp(-16, 10, k) + (i % 3) * 0.9, 5.2 + Math.sin(i * 1.7) * 0.5 + k * 1.0, -4 - (i % 4) * 1.2);
        b.rotation.y = -Math.PI / 2;
        L.flap(b, t * 2.4 + i * 0.37);
      });
      const c = camAt(t);
      TH.look(st.cam, c.pos, c.look);
      st.cam.fov = s.orientation === 'portrait' ? 68 : 42;
      TH.draw(ctx, s, st.scene, st.cam, { exposure: lerp(0.75, 1.05, seg(t, 0, 4)), tone: 'aces' });
      return st;
    },
  };
})();
