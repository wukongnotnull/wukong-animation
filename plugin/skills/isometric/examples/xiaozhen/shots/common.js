// 全片一座等距小镇：底座、河、路、房子、树、小车。物件按全片时间长出来，取景是全片时间的函数。
(function () {
  const TH = wk.three, I = wk.iso, seg = wk.seg, lerp = wk.lerp, P = I.palette;
  const HOUSES = [
    { x: -3.2, z: -2.4, w: 2, d: 1.8, h: 1.6, roof: P.roof, at: 3.7 },
    { x: -0.6, z: -2.6, w: 1.8, d: 1.6, h: 2.3, roof: P.roof2, wall: P.wall2, at: 4.1 },
    { x: 2.0, z: -2.3, w: 2.2, d: 1.8, h: 1.5, roof: P.roof3, at: 4.5 },
    { x: -3.0, z: 2.6, w: 1.8, d: 1.8, h: 1.9, roof: P.roof2, at: 4.9 },
    { x: 3.4, z: 2.5, w: 1.8, d: 1.6, h: 1.4, roof: P.roof, wall: P.wall2, at: 5.3 },
  ];
  const TREES = [[-4.6, -0.2, 5.6], [-1.8, 0.0, 5.8], [0.6, 2.8, 6.0], [4.6, -0.4, 6.2], [1.0, -4.2, 6.4], [-4.4, 4.2, 6.6], [4.5, 4.4, 6.8]];
  const build = () => TH.scene('xiaozhen', (T) => {
    const scene = new T.Scene(), root = new T.Group();
    scene.add(root);
    I.lights(scene, 12);
    const slab = I.slab(root, 12, 12, { top: P.grass });
    const road = TH.mesh(root, new T.BoxGeometry(12, 0.06, 1.4), TH.toon(P.road), [0, 0.11, 0.2]);
    const dashes = new T.Group(); root.add(dashes);
    for (let i = 0; i < 8; i++) TH.mesh(dashes, new T.BoxGeometry(0.6, 0.02, 0.1), TH.toon(P.line), [-5.2 + i * 1.5, 0.15, 0.2]);
    const river = TH.mesh(root, new T.BoxGeometry(1.2, 0.05, 12), TH.matte(P.water, { roughness: 0.25 }), [0.1, 0.1, 0]);
    const bridge = TH.mesh(root, TH.roundedBox(1.9, 0.2, 1.7, 0.05, 2), TH.toon('#E9DCC6'), [0.1, 0.2, 0.2]);
    const houses = HOUSES.map((h) => { const g = I.house(root, h); g.position.set(h.x, 0.08, h.z); return g; });
    const trees = TREES.map(([x, z], i) => { const g = I.tree(root, { h: 1.2 + (i % 3) * 0.2, seed: 39 + i }); g.position.set(x, 0.08, z); return g; });
    const car = I.car(root);
    const cam = TH.ortho(14);
    return { scene, root, slab, road, dashes, river, bridge, houses, trees, car, cam };
  });
  function carX(t) { return lerp(-5.5, 5.5, seg(t, 7.6, 12.2, 'sineInOut')); }
  wk.film = {
    carAt: (t) => [carX(t), 0.08, 0.5],
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      I.backdrop(ctx, s);
      const kSlab = wk.ease.cubicOut(seg(t, 0.2, 1.4));
      st.root.position.y = lerp(6, 0, kSlab);
      st.slab.scale.setScalar(Math.max(1e-3, lerp(0.85, 1, kSlab)));
      const kRoad = seg(t, 1.3, 2.4, 'cubicOut');
      st.road.scale.set(Math.max(1e-3, kRoad), 1, 1); st.road.visible = kRoad > 0.02; st.dashes.visible = kRoad > 0.98;
      const kRiver = seg(t, 1.8, 2.9, 'cubicOut');
      st.river.scale.set(1, 1, Math.max(1e-3, kRiver)); st.river.visible = kRiver > 0.02; st.bridge.visible = kRiver > 0.6;
      st.bridge.scale.setScalar(Math.max(1e-3, I.pop(seg(t, 2.6, 3.2))));
      HOUSES.forEach((h, i) => { const k = I.pop(seg(t, h.at, h.at + 0.6)); st.houses[i].scale.set(Math.max(1e-3, k), Math.max(1e-3, k), Math.max(1e-3, k)); st.houses[i].visible = k > 0.001; });
      TREES.forEach((tr, i) => { const k = I.pop(seg(t, tr[2], tr[2] + 0.5)); st.trees[i].scale.setScalar(Math.max(1e-3, k)); st.trees[i].visible = k > 0.001; });
      const cx = carX(t);
      st.car.position.set(cx, 0.08, 0.5); st.car.visible = t > 7.4 && t < 12.4;
      I.view(st.cam, s, view);
      TH.draw(ctx, s, st.scene, st.cam);
      return st;
    },
    views: {
      full: { target: [0, 0.5, 0], viewHeight: 15, azimuth: 45 },
      mid: { target: [0, 1, -1], viewHeight: 10.5, azimuth: 45 },
    },
    blend(a, b, k) {
      return { target: a.target.map((v, i) => lerp(v, b.target[i], k)), viewHeight: Math.exp(lerp(Math.log(a.viewHeight), Math.log(b.viewHeight), k)), azimuth: lerp(a.azimuth, b.azimuth, k) };
    },
  };
})();
