// 全片一座方块岛：岛体、树、灯塔、片名各是一组体素，每格按自己的落下时间出现。相机绕岛缓转。
(function () {
  const TH = wk.three, V = wk.vx, seg = wk.seg, lerp = wk.lerp;
  const GROUPS = {};
  const build = () => TH.scene('fangkuaidao', (T) => {
    const scene = new T.Scene(), rng = wk.rng(41);
    scene.fog = new T.Fog(V.palette.sky1, 60, 300);
    TH.lights(scene, { hemi: ['#FFFFFF', '#7FA8C9', 1.5], key: { color: '#FFF1D6', intensity: 2.4, pos: [-12, 24, 16], area: 16, radius: 2 } });
    V.sea(scene);
    const island = V.island({ r: 9, seed: 41, height: 3 });
    const top = new Map();
    island.forEach((c) => top.set(`${c[0]},${c[2]}`, Math.max(top.get(`${c[0]},${c[2]}`) ?? -9, c[1])));
    const trees = [];
    [[-4, -3], [-5, 2], [3, -5], [-1, -6], [5, 1]].forEach(([x, z], i) => trees.push(...V.tree(x, (top.get(`${x},${z}`) ?? 1) + 1, z, { h: 3 + (i % 2), seed: 41 + i })));
    const lh = V.lighthouse(3, (top.get('3,3') ?? 1) + 1, 3, 6);
    const title = V.textCells('方块岛', { px: 14 });
    const mk = (cells, delay) => { const m = TH.voxels(cells, { palette: V.colors, gap: 0.04 }); scene.add(m); m.userData.at = cells.map((c, i) => delay(c, i, rng)); return m; };
    GROUPS.island = mk(island, (c, i, r) => 0.3 + (c[1] + 6) * 0.32 + r() * 0.35);
    GROUPS.trees = mk(trees, (c, i, r) => 4.2 + (c[1] - 2) * 0.22 + r() * 0.2);
    GROUPS.lh = mk(lh, (c) => 8.1 + (c[1] - 2) * 0.22);
    GROUPS.title = mk(title, (c, i, r) => 11.9 + (c[0] + 22) * 0.025 + r() * 0.25);
    // 片名朝向收尾时的相机方位
    GROUPS.title.position.set(0, 17, 0); GROUPS.title.rotation.y = (wk.film.camAt(15).azimuth * Math.PI) / 180;
    const halo = new T.Mesh(new T.SphereGeometry(1.4, 16, 12), new T.MeshBasicMaterial({ color: '#FFE27A', transparent: true, opacity: 0, depthWrite: false }));
    const glow = new T.PointLight('#FFD86B', 0, 14, 1.6);
    glow.position.set(3.5, (top.get('3,3') ?? 1) + 7.5, 3.5);
    scene.add(glow);
    halo.position.copy(glow.position); scene.add(halo);
    return { scene, glow, halo, cam: TH.perspective(36, { far: 400 }) };
  });
  wk.film = {
    draw(ctx, s, cam) {
      const t = s.gt, st = build();
      V.sky(ctx, s);
      for (const m of Object.values(GROUPS)) TH.voxelPose(m, (c, i) => { const y = V.fall((t - m.userData.at[i]) / 0.7, 9); return y === null ? null : { y }; });
      const lit = seg(t, 10.4, 10.9) * (0.9 + 0.1 * Math.sin(t * 9));
      st.glow.intensity = 120 * lit; st.halo.material.opacity = 0.45 * lit; st.halo.scale.setScalar(0.8 + 0.4 * lit);
      TH.orbit(st.cam, cam);
      st.cam.fov = s.orientation === 'portrait' ? 62 : 36;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      return st;
    },
    camAt(t) {
      const az = 30 + 3 * t, k = seg(t, 4, 6, 'sineInOut'), k2 = seg(t, 8, 9.5, 'sineInOut'), k3 = seg(t, 11.5, 13.2, 'sineInOut');
      const radius = lerp(lerp(lerp(46, 34, k), 24, k2), 58, k3), y = lerp(lerp(lerp(2, 2, k), 5, k2), 10, k3), el = lerp(lerp(lerp(22, 24, k), 16, k2), 12, k3);
      const tx = lerp(0, 3, k2) * (1 - k3), tz = lerp(0, 3, k2) * (1 - k3);
      return { target: [tx, y, tz], radius, azimuth: az, elevation: el };
    },
  };
})();
