// 全片一间切开的小房间：地板、两面墙、窗、书架、台灯、地毯、小熊和书。物件按全片时间放进来，天色与灯光随时间变化。
(function () {
  const TH = wk.three, B = wk.ibook, P = B.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('xiaoxiong', (T) => {
    const scene = new T.Scene(), root = new T.Group(); scene.add(root);
    const L = TH.lights(scene, { hemi: ['#FFF4E2', '#C9A27A', 1.4], key: { color: '#FFE6C4', intensity: 1.6, pos: [8, 14, 10], area: 8, radius: 4 } });
    const room = B.room(root, { w: 8, d: 8, h: 5 });
    // 窗：右墙上的窗框 + 窗外天色（发光面）
    const sky = new T.Mesh(new T.PlaneGeometry(2.2, 1.8), new T.MeshBasicMaterial({ color: P.dusk }));
    sky.position.set(1.4, 2.9, -3.66); root.add(sky);
    const frame = new T.Group(); root.add(frame);
    for (const [w, h, x, y] of [[2.5, 0.16, 1.4, 3.86], [2.5, 0.16, 1.4, 1.94], [0.16, 2.0, 0.22, 2.9], [0.16, 2.0, 2.58, 2.9], [0.1, 1.8, 1.4, 2.9]]) B.block(frame, w, h, 0.14, P.wood, [x, y, -3.6], [0, 0, 0], 0.03);
    const stars = new T.Group(); root.add(stars);
    const rng = wk.rng(132);
    for (let i = 0; i < 9; i++) { const st = new T.Mesh(new T.CircleGeometry(0.035 + rng() * 0.03, 6), new T.MeshBasicMaterial({ color: P.star, transparent: true })); st.position.set(0.45 + rng() * 1.9, 2.15 + rng() * 1.5, -3.64); stars.add(st); }
    // 书架（左墙）
    const shelf = new T.Group(); root.add(shelf);
    B.block(shelf, 0.6, 3, 2.4, P.wood2, [-3.6, 1.5, -1.6]);
    const books = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const h = 0.5 + ((i * 7 + row * 3) % 4) * 0.06;
      books.push(B.block(shelf, 0.42, h, 0.22, [P.book1, P.book2, P.book3][(i + row) % 3], [-3.35, 0.35 + row * 0.95 + h / 2, -2.4 + i * 0.36], [0, 0, 0], 0.03));
    }
    // 地毯、台灯
    const rug = B.thing(root, new T.CylinderGeometry(2.1, 2.1, 0.06, 40), P.rug, [0.6, 0.03, 0.8]);
    B.thing(rug, new T.CylinderGeometry(1.5, 1.5, 0.07, 40), P.rug2, [0, 0.01, 0]);
    const lamp = new T.Group(); lamp.position.set(-1.4, 0, -2.6); root.add(lamp);
    B.thing(lamp, new T.CylinderGeometry(0.35, 0.42, 0.12, 24), P.wood2, [0, 0.06, 0]);
    B.thing(lamp, new T.CylinderGeometry(0.05, 0.05, 2.1, 10), P.wood2, [0, 1.1, 0]);
    const shade = B.thing(lamp, new T.CylinderGeometry(0.32, 0.62, 0.62, 24, 1, true), P.shade, [0, 2.3, 0]);
    shade.material.side = T.DoubleSide;
    const bulb = new T.PointLight(P.glow, 0, 7, 1.6); bulb.position.set(0, 1.9, 0.4); lamp.add(bulb);
    const glowBall = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), new T.MeshBasicMaterial({ color: '#FFF2C8' })); glowBall.position.set(0, 2.15, 0); lamp.add(glowBall);
    // 小熊与书
    const bear = B.bear(root); bear.group.position.set(0.6, 0.07, 0.8); bear.group.rotation.y = 0.35;
    const book = B.book(bear.group); book.group.position.set(0, 0.95, 0.62); book.group.rotation.x = 0.9;
    const items = [shelf, rug, lamp, bear.group, frame];
    return { scene, root, room, L, sky, stars, shelf, books, rug, lamp, bulb, glowBall, bear, book, items, cam: TH.ortho(10) };
  });
  const T0 = { floor: 0.2, left: 0.9, right: 1.3, frame: 1.9, shelf: 2.3, rug: 2.7, lamp: 3.1, bear: 3.5 };
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build(), T = TH.lib(), pop = (k) => { const c = 1.70158, x = k - 1; return k <= 0 ? 1e-3 : k >= 1 ? 1 : 1 + (c + 1) * x * x * x + c * x * x; };
      B.backdrop(ctx, s);
      st.root.position.y = lerp(-8, 0, wk.ease.cubicOut(seg(t, T0.floor, T0.floor + 0.8)));
      st.room.left.scale.y = Math.max(1e-3, wk.ease.cubicOut(seg(t, T0.left, T0.left + 0.6)));
      st.room.left.position.y = 2.5 * st.room.left.scale.y;
      st.room.right.scale.y = Math.max(1e-3, wk.ease.cubicOut(seg(t, T0.right, T0.right + 0.6)));
      st.room.right.position.y = 2.5 * st.room.right.scale.y;
      const kf = pop(seg(t, T0.frame, T0.frame + 0.5));
      st.items[4].scale.setScalar(kf); st.sky.scale.setScalar(kf);
      [['shelf', st.shelf], ['rug', st.rug], ['lamp', st.lamp], ['bear', st.bear.group]].forEach(([k, o]) => { const v = pop(seg(t, T0[k], T0[k] + 0.5)); o.scale.setScalar(v); o.visible = v > 0.01; });
      // 天色：黄昏 → 夜
      const night = seg(t, 4.3, 6.2, 'sineInOut');
      st.sky.material.color.set(P.dusk).lerp(new T.Color(P.night), night);
      st.stars.children.forEach((x, i) => { x.material.opacity = seg(t, 6 + i * 0.25, 6.6 + i * 0.25) * (0.75 + 0.25 * Math.sin(t * 3 + i)); });
      st.L.hemi.intensity = lerp(1.4, 0.55, night); st.L.key.intensity = lerp(1.6, 0.25, night);
      const on = seg(t, 6.0, 6.25);
      st.bulb.intensity = 9 * on; st.glowBall.material.color.set('#8A7A62').lerp(new T.Color('#FFF2C8'), on);
      // 小熊：翻页、抬头
      st.book.hinge.rotation.z = Math.PI * seg(t, 8.8, 9.8, 'sineInOut');
      st.bear.head.rotation.x = lerp(0.35, -0.12, seg(t, 10.2, 10.9, 'sineInOut'));
      st.bear.head.rotation.z = 0.06 * Math.sin(t * 1.3);
      st.bear.group.position.y = 0.07 + 0.02 * Math.sin(t * 2.2);
      const vh = (s.orientation === 'portrait' ? 1.9 : 1) * view.viewHeight;
      TH.orbit(st.cam, { target: view.target, radius: 40, azimuth: view.azimuth ?? 45, elevation: 30, viewHeight: vh });
      TH.draw(ctx, s, st.scene, st.cam);
      B.paper(ctx, s, 0.5);
      return st;
    },
    full: { target: [0, 2, 0], viewHeight: 11.5, azimuth: 45 },
    mid: { target: [0, 2.4, -1.5], viewHeight: 7.5, azimuth: 42 },
    near: { target: [0.6, 1.4, 0.9], viewHeight: 3.6, azimuth: 40 },
    blend(a, b, k) { return { target: a.target.map((v, i) => lerp(v, b.target[i], k)), viewHeight: Math.exp(lerp(Math.log(a.viewHeight), Math.log(b.viewHeight), k)), azimuth: lerp(a.azimuth, b.azimuth, k) }; },
  };
})();
