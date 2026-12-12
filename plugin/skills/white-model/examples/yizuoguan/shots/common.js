// 全片一张模型桌：木底板、等高线地形、五个体块、橙色雨棚、小人与树。太阳时刻随全片时间变化。
(function () {
  const TH = wk.three, M = wk.wm, P = M.palette, seg = wk.seg, lerp = wk.lerp;
  const TOP = 5 * 0.25;
  const BLOCKS = [
    { w: 4.2, h: 1.2, d: 2.6, pos: [-0.8, TOP, 0.2], at: 4.2 },
    { w: 2.0, h: 2.4, d: 2.0, pos: [1.9, TOP, -0.4], at: 4.7 },
    { w: 5.4, h: 0.5, d: 1.4, pos: [0.3, TOP + 1.2, -0.2], rot: 8, at: 5.2 },
    { w: 1.2, h: 3.4, d: 1.2, pos: [-2.6, TOP, -1.0], at: 5.7 },
    { w: 3.0, h: 0.8, d: 1.6, pos: [0.6, TOP, 2.2], rot: -12, at: 6.2 },
  ];
  const build = () => TH.scene('yizuoguan', (T) => {
    const scene = new T.Scene();
    const L = TH.lights(scene, { hemi: ['#FFFFFF', '#B9BEC6', 1.3], key: { color: '#FFFFFF', intensity: 2.6, pos: [10, 18, 12], area: 12, radius: 3, mapSize: 2048 } });
    TH.mesh(scene, TH.roundedBox(22, 0.4, 16, 0.05, 2), M.mat(P.wood), [0, -0.2, 0]);
    const terrain = M.contours(scene, { r: 8.5, layers: 5, seed: 140 });
    const plinth = M.block(scene, 7.4, TOP, 7.2, { pos: [0, 0, 0.9] });
    const blocks = BLOCKS.map((b) => M.block(scene, b.w, b.h, b.d, { pos: b.pos, rot: b.rot || 0 }));
    const canopy = new T.Group(); scene.add(canopy);
    TH.mesh(canopy, new T.BoxGeometry(2.4, 0.08, 1.2), TH.matte(P.accent, { roughness: 0.6 }), [0, 0, 0]);
    for (const x of [-1.0, 1.0]) TH.mesh(canopy, new T.CylinderGeometry(0.03, 0.03, 0.9, 8), M.mat(), [x, -0.45, 0.45]);
    const people = [], trees = [], rng = wk.rng(140);
    for (let i = 0; i < 10; i++) people.push(M.person(scene, [-1.6 + rng() * 4, TOP, 2.9 + rng() * 1.4]));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; trees.push(M.tree(scene, [Math.cos(a) * 4.6, TOP, 0.9 + Math.sin(a) * 3.3], 0.6 + rng() * 0.4)); }
    return { scene, L, terrain, plinth, blocks, canopy, people, trees, cam: TH.perspective(30, { far: 300 }) };
  });
  const pop = (k) => { const c = 1.70158, x = k - 1; return k <= 0 ? 1e-3 : k >= 1 ? 1 : 1 + (c + 1) * x * x * x + c * x * x; };
  wk.film = {
    TOP,
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      M.backdrop(ctx, s);
      st.terrain.children.forEach((m, i) => { const k = wk.ease.cubicOut(seg(t, 0.4 + i * 0.45, 1.2 + i * 0.45)); m.position.y = i * 0.25 + (1 - k) * 2.5; m.visible = k > 0; });
      { const k = wk.ease.cubicOut(seg(t, 2.8, 3.6)); st.plinth.visible = k > 0; st.plinth.scale.set(1, Math.max(1e-3, k), 1); }
      st.blocks.forEach((g, i) => { const b = BLOCKS[i], k = wk.ease.cubicOut(seg(t, b.at, b.at + 0.9)); g.visible = k > 0; g.position.set(b.pos[0], b.pos[1] + (1 - k) * 4, b.pos[2]); });
      const kc = wk.ease.cubicOut(seg(t, 8.0, 8.8));
      st.canopy.visible = kc > 0; st.canopy.position.set(0.6, TOP + 0.9 + (1 - kc) * 2.5, 3.4);
      st.people.forEach((p, i) => { p.scale.setScalar(pop(seg(t, 8.6 + i * 0.08, 9.0 + i * 0.08))); });
      st.trees.forEach((tr, i) => tr.scale.setScalar(pop(seg(t, 2.8 + i * 0.1, 3.3 + i * 0.1))));
      const sunH = t < 11.5 ? 10.5 : lerp(8, 16.5, seg(t, 11.5, 15, 'sineInOut'));
      st.L.key.position.set(...M.sun(sunH));
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 54 : 30;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral', exposure: 1.05 });
      return { st, sunH };
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const az = (deg, r, y, look) => ({ pos: [Math.sin((deg * Math.PI) / 180) * r, y, Math.cos((deg * Math.PI) / 180) * r], look });
      const A = az(lerp(20, 32, seg(gt, 0, 4)), 26, 17, [0, 0.8, 0]), B = az(lerp(36, 44, seg(gt, 4, 8)), 15, 8.5, [0, 1.8, 0]), C = az(14, 11.5, 4.6, [-0.4, 2.0, 1.6]), D = az(lerp(30, 40, seg(gt, 11.5, 15)), 27, 16, [0, 1.0, 0]);
      return mix(mix(mix(A, B, seg(gt, 3.6, 4.8, 'sineInOut')), C, seg(gt, 7.4, 8.6, 'sineInOut')), D, seg(gt, 11.2, 12.8, 'sineInOut'));
    },
  };
})();
