// 全片一幅毛毡风景：天空底板、太阳、三层山丘、树、一朵云、雨滴、花。每片按全片时间滑入或弹出，相机缓推。
(function () {
  const TH = wk.three, F = wk.felt, P = F.palette, seg = wk.seg, lerp = wk.lerp;
  const FLOWERS = [[-5.2, -1.2, 10.0], [-2.8, -1.7, 10.25], [-0.6, -1.3, 10.5], [1.6, -1.8, 10.75], [3.6, -1.4, 11.0], [5.6, -1.6, 11.25]];
  const build = () => TH.scene('yiduoyun', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { hemi: ['#FFFFFF', '#9DB8A8', 1.0], key: { color: '#FFF3DE', intensity: 2.4, pos: [-6, 8, 12], area: 12, radius: 6, mapSize: 2048 }, fill: { color: '#D6ECFF', intensity: 0.6, pos: [8, 2, 10] } });
    const backShape = new T.Shape(); backShape.moveTo(-16, -9); backShape.lineTo(16, -9); backShape.lineTo(16, 9); backShape.lineTo(-16, 9); backShape.closePath();
    F.piece(scene, backShape, P.sky, { z: -1.7, depth: 0.1 });
    const sun = new T.Group(); scene.add(sun);
    const sunDisc = F.piece(sun, F.circle(1.3), P.sun, { z: 0 }); F.stitches(sunDisc, { inset: 0.18 });
    const hills = [
      F.piece(scene, F.hill(32, 4.2, { peak: 0.3, base: -6 }), P.hill1, { z: -1.2 }),
      F.piece(scene, F.hill(30, 3.0, { peak: 0.68, base: -6 }), P.hill2, { z: -0.6 }),
      F.piece(scene, F.hill(34, 2.0, { peak: 0.45, base: -6 }), P.hill3, { z: 0 }),
    ];
    hills.forEach((h) => F.stitches(h, { inset: 0.2, gap: 0.3 }));
    const trees = [[-6.0, 2.6], [-4.4, 2.9], [5.2, 1.6]].map(([x, y], i) => { const g = new T.Group(); g.position.set(x, y, i < 2 ? -1.05 : -0.45); scene.add(g); F.piece(g, F.circle(0.6), P.tree, { z: 0 }).position.y = 0.7; const tr = new T.Shape(); tr.moveTo(-0.1, -0.4); tr.lineTo(0.1, -0.4); tr.lineTo(0.1, 0.3); tr.lineTo(-0.1, 0.3); tr.closePath(); F.piece(g, tr, P.trunk, { z: -0.05, depth: 0.08 }); return g; });
    const cloud = F.piece(scene, F.cloud(4.2, 1.6), P.cloud, { z: 0.1 }); F.stitches(cloud, { color: '#9ED3E6', inset: 0.2 });
    const drops = [], rng = wk.rng(57);
    for (let i = 0; i < 12; i++) { const d = F.piece(scene, F.drop(0.14), P.rain, { z: 0.5, depth: 0.08 }); d.userData.x = (rng() - 0.5) * 3.4; d.userData.at = 8.0 + rng() * 2.2; drops.push(d); }
    const flowers = FLOWERS.map(([x, y, at], i) => { const g = new T.Group(); g.position.set(x, y + 0.2, 0.3); scene.add(g); const f = F.piece(g, F.flowerShape(0.42), i % 2 ? P.flower : P.flower2, { z: 0, depth: 0.08 }); F.piece(g, F.circle(0.13), i % 2 ? P.flower2 : P.flower, { z: 0.14, depth: 0.05 }); g.userData.at = at; return g; });
    return { scene, sun, hills, trees, cloud, drops, flowers, cam: TH.perspective(34) };
  });
  const pop = (k) => { const c = 1.70158, x = k - 1; return k <= 0 ? 1e-3 : k >= 1 ? 1 : 1 + (c + 1) * x * x * x + c * x * x; };
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      ctx.fillStyle = P.sky; ctx.fillRect(0, 0, s.W, s.H);
      const base = [-2.6, -3.7, -4.7];
      st.hills.forEach((h, i) => { const k = wk.ease.cubicOut(seg(t, 0.2 + i * 0.45, 1.3 + i * 0.45)); h.position.y = lerp(base[i] - 6, base[i], k); });
      st.trees.forEach((g, i) => { g.position.y = [0.9, 1.25, -0.9][i]; g.scale.setScalar(pop(seg(t, 1.9 + i * 0.25, 2.4 + i * 0.25))); });
      st.sun.position.set(3.6, lerp(-1.5, 3.2, seg(t, 1.2, 3.6, 'sineOut')), -1.45);
      st.sun.rotation.z = t * 0.15;
      const cx = lerp(-12, 3.4, seg(t, 4.0, 7.2, 'sineInOut')) + lerp(0, 11, seg(t, 11.6, 14.4, 'sineInOut'));
      st.cloud.position.set(cx, 2.4 + 0.12 * Math.sin(t * 1.3), 0);
      st.drops.forEach((d) => { const k = (t - d.userData.at) / 1.5; d.visible = k > 0 && k < 1; d.position.set(cx + d.userData.x, lerp(2.2, -3.4, k * k), 0); });
      st.flowers.forEach((g) => { g.scale.setScalar(pop(seg(t, g.userData.at, g.userData.at + 0.5))); g.rotation.z = 0.06 * Math.sin(t * 1.6 + g.position.x); });
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 64 : 34;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      return st;
    },
    cam(gt) {
      const k1 = seg(gt, 3.6, 5.0, 'sineInOut'), k2 = seg(gt, 7.2, 8.6, 'sineInOut'), k3 = seg(gt, 11.2, 13.0, 'sineInOut');
      const A = [[0, 0.5, 21], [0, 0.4, 0]], B = [[1.8, 1.4, 14], [2.4, 1.6, 0]], C = [[0.8, 0.2, 11], [1.2, 0.0, 0]], D = [[0, 0.6, 20.5], [0, 0.5, 0]];
      const mix = (a, b, k) => [a[0].map((v, i) => lerp(v, b[0][i], k)), a[1].map((v, i) => lerp(v, b[1][i], k))];
      const [pos, look] = mix(mix(mix(A, B, k1), C, k2), D, k3);
      pos[2] -= 0.3 * seg(gt, 0, 3.6);
      return { pos, look };
    },
  };
})();
