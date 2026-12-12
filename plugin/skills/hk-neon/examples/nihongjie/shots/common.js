// 全片一条夜里的窄街：两侧楼面、横竖霓虹招牌（招牌在地下有一份镜像作倒影）、半透明湿地面、一辆的士。
(function () {
  const TH = wk.three, H = wk.hk, P = H.palette, seg = wk.seg, lerp = wk.lerp;
  const SIGNS = [
    ['冰室', P.cyan, true, 2.6, [-3.0, 5.2, -4], 0.5], ['旅馆', P.pink, true, 3.0, [3.0, 6.0, -7], 0.9], ['茶餐厅', P.orange, false, 1.0, [-2.4, 3.6, -9], 1.3],
    ['押', P.red, false, 1.5, [2.6, 4.2, -2.5], 1.7], ['夜总会', P.green, true, 3.6, [-3.0, 7.0, -13], 2.1], ['麻雀', P.yellow, true, 2.2, [3.0, 4.6, -12], 2.5],
    ['电器', P.cyan, false, 1.0, [2.4, 3.2, -16], 2.9], ['酒家', P.pink, true, 2.6, [-3.0, 5.0, -19], 3.2],
  ];
  const build = () => TH.scene('nihongjie', (T) => {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2('#0A2024', 0.03);
    TH.lights(scene, { ambient: ['#6FA8A0', 0.25] });
    const fa = (seed) => new T.MeshStandardMaterial({ map: TH.texture(H.facadeArt({ seed }), { repeat: [9, 2.2] }), roughness: 0.9, emissive: '#ffffff', emissiveMap: TH.texture(H.facadeArt({ seed }), { repeat: [9, 2.2] }), emissiveIntensity: 0.3 });
    TH.mesh(scene, new T.BoxGeometry(1, 18, 40), fa(1), [-4.0, 9, -10]);
    TH.mesh(scene, new T.BoxGeometry(1, 18, 40), fa(2), [4.0, 9, -10]);
    const world = new T.Group(), mirror = new T.Group(); scene.add(world, mirror);
    mirror.scale.y = -1;
    const signs = SIGNS.map(([txt, col, vert, h, pos, at]) => {
      const art = H.signArt(txt, { color: col, vertical: vert });
      const rot = pos[0] < 0 ? Math.PI / 2 : -Math.PI / 2;
      const a = H.sign(world, art, h, pos, { rotY: rot * 0.55, color: col }), b = H.sign(mirror, art, h, pos, { rotY: rot * 0.55, color: col });
      return { a, b, at, txt };
    });
    // 湿地面：半透明，透出下面的倒影
    const ground = TH.mesh(scene, new T.PlaneGeometry(8, 60), new T.MeshStandardMaterial({ color: P.ground, roughness: 0.35, metalness: 0.3, transparent: true, opacity: 0.42 }), [0, 0, -10], [-90, 0, 0]);
    ground.receiveShadow = false;
    const taxi = new T.Group(); scene.add(taxi);
    TH.mesh(taxi, TH.roundedBox(1.8, 0.6, 4.2, 0.12, 2), TH.matte(P.taxi, { roughness: 0.3, metalness: 0.2 }), [0, 0.55, 0]);
    TH.mesh(taxi, TH.roundedBox(1.6, 0.5, 2.2, 0.12, 2), TH.matte('#2A1A1C', { roughness: 0.1 }), [0, 1.05, -0.2]);
    TH.mesh(taxi, new T.BoxGeometry(0.5, 0.18, 0.3), new T.MeshBasicMaterial({ color: '#FFF0C0' }), [0, 1.38, -0.2]);
    for (const x of [-0.6, 0.6]) TH.mesh(taxi, new T.BoxGeometry(0.3, 0.16, 0.05), new T.MeshBasicMaterial({ color: '#FFFBE0' }), [x, 0.6, 2.12]);
    for (const x of [-0.6, 0.6]) TH.mesh(taxi, new T.BoxGeometry(0.3, 0.14, 0.05), new T.MeshBasicMaterial({ color: '#FF2020' }), [x, 0.6, -2.12]);
    const head = new T.PointLight('#FFF0C0', 0, 12, 1.5); head.position.set(0, 0.8, 3); taxi.add(head);
    return { scene, signs, taxi, head, cam: TH.perspective(40, { far: 200 }) };
  });
  // 招牌亮度：亮起之后保持；「冰室」在 8.2–10.5s 接触不良
  function glow(sg, t) {
    let k = seg(t, sg.at, sg.at + 0.15);
    if (k > 0 && k < 1) k = (Math.floor(t * 40) % 3 ? 0.2 : 1);
    if (sg.txt === '冰室' && t > 8.2 && t < 10.5) { const ph = Math.floor(t * 24); k = [1, 1, 0.45, 1, 0.4, 0.4, 1, 1, 1, 0.5, 1, 1][ph % 12]; }
    return k;
  }
  wk.film = {
    scene(ctx, s, t, view) {
      const st = build();
      ctx.fillStyle = P.sky; ctx.fillRect(0, 0, s.W, s.H);
      st.signs.forEach((sg) => { const k = glow(sg, t); for (const x of [sg.a, sg.b]) { x.mat.opacity = 0.15 + 0.85 * k; x.halo.material.opacity = 0.14 * k; x.mat.color.setScalar(0.25 + 0.75 * k); } });
      const z = lerp(-30, 14, seg(t, 4.0, 7.6));
      st.taxi.position.set(0.9, 0, z); st.taxi.visible = t > 4.0 && t < 7.6; st.head.intensity = 30;
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 66 : 40;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'aces', exposure: 1.2 });
    },
    draw(ctx, s, view, { smear = false } = {}) {
      if (smear) wk.hk.smear(ctx, s, s.gt, (g, tt) => this.scene(g, s, tt, this.cam(tt)), { n: 3, dt: 1 / 24 });
      else this.scene(ctx, s, s.gt, view);
      H.grade(ctx, s);
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [0, 1.6, lerp(10, 8, seg(gt, 0, 4))], look: [0, 4.2, -12] }, B = { pos: [-1.6, 1.2, 6], look: [0.6, 1.4, -6] };
      const Cv = { pos: [-0.8, 3.0, 2.6], look: [-3.0, 3.6, -4.6] }, D = { pos: [0, 8.5, 11], look: [0, 4.5, -14] };
      return mix(mix(mix(A, B, seg(gt, 2.8, 4.8, 'sineInOut')), Cv, seg(gt, 6.8, 8.8, 'sineInOut')), D, seg(gt, 10.2, 13.8, 'sineInOut'));
    },
  };
})();
