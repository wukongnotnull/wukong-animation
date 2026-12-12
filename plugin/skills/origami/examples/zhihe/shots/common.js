// 全片：桌上一张纸折成小三角，变成纸鹤，飞过三排风琴折的山，飞向纸太阳。相机路径是全片时间的函数。
(function () {
  const TH = wk.three, O = wk.ori, P = O.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('zhihe', (T) => {
    const scene = new T.Scene();
    scene.fog = new T.Fog(P.bg, 25, 110);
    TH.lights(scene, { hemi: ['#FFFFFF', '#B8A68E', 0.9], key: { color: '#FFF2DE', intensity: 3.0, pos: [-8, 12, 6], area: 10, radius: 3 }, fill: { color: '#DDE7FF', intensity: 0.5, pos: [8, 4, 8] } });
    const table = TH.mesh(scene, new T.PlaneGeometry(600, 600), O.paper(P.table), [0, 0, 0], [-90, 0, 0]);
    const sheet = O.sheet(scene, { h: 1.6 });
    const crane = O.crane(scene);
    const far = new T.Group(); far.position.set(0, 0, -30); scene.add(far);
    O.ridge(far, { x0: -40, x1: 40, n: 24, h: 9, seed: 3, color: P.mint, z: -10 });
    O.ridge(far, { x0: -36, x1: 36, n: 20, h: 6.5, seed: 4, color: P.teal, z: -4 });
    O.ridge(far, { x0: -32, x1: 32, n: 18, h: 4, seed: 5, color: P.indigo, z: 2 });
    const sun = new T.Mesh(new T.CircleGeometry(3.2, 10), new T.MeshBasicMaterial({ color: P.sun })); sun.position.set(6, 9, -46); far.add(sun);
    return { scene, table, sheet, crane, far, sun, cam: TH.perspective(38, { far: 300 }) };
  });
  const pop = (k) => { const c = 1.70158, x = k - 1; return k <= 0 ? 1e-3 : k >= 1 ? 1 : 1 + (c + 1) * x * x * x + c * x * x; };
  function craneAt(t) {
    const k = seg(t, 8.0, 15, 'sineIn');
    return [lerp(0, 3, k), 0.5 + lerp(0, 8, k) + 0.25 * Math.sin(t * 2.2) * seg(t, 7.8, 8.4), lerp(0, -26, k)];
  }
  wk.film = {
    craneAt,
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      O.backdrop(ctx, s);
      st.sheet.fold(seg(t, 0.6, 1.8, 'sineInOut'), seg(t, 2.2, 3.4, 'sineInOut'));
      // 小三角立起、缩小，纸鹤长出来
      const morph = seg(t, 4.2, 5.0, 'sineInOut');
      st.sheet.group.position.y = 0.6 * seg(t, 3.6, 4.2, 'sineInOut');
      st.sheet.group.scale.setScalar(Math.max(1e-3, 1 - morph));
      st.sheet.group.visible = morph < 1;
      const c = craneAt(t), ck = pop(seg(t, 4.5, 5.2));
      st.crane.group.visible = ck > 0.01;
      st.crane.group.scale.setScalar(ck * 1.1);
      st.crane.group.position.set(...c);
      st.crane.group.rotation.set(0, Math.PI / 2 * seg(t, 7.6, 8.6, 'sineInOut') + 0.3, 0.12 * Math.sin(t * 1.4));
      const open = seg(t, 5.4, 6.4, 'sineInOut');
      O.flap(st.crane, t < 7.6 ? 0.25 : (t - 7.6) * 1.3 + 0.25, lerp(0.05, 0.7, seg(t, 7.4, 8.2)));
      st.crane.wings.forEach((w) => { w.rotation.x += -w.userData.side * (1 - open) * 1.3; });
      st.far.position.y = lerp(-16, 0, seg(t, 7.0, 10.0, 'sineOut'));
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 66 : 38;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      return st;
    },
    cam(gt) {
      const c = craneAt(gt), mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [3.2, 4.6, 5.6], look: [0, 0.2, 0] };
      const B = { pos: [0.4, 1.5, 4.4], look: [0, 0.7, 0] };
      const C = { pos: [c[0] + 4, c[1] + 2.2, c[2] + 9], look: [c[0], c[1] + 0.6, c[2] - 6] };
      const D = { pos: [c[0] - 1, c[1] + 0.8, c[2] + 15], look: [c[0] + 1, c[1], c[2] - 30] };
      return mix(mix(mix(A, B, seg(gt, 3.4, 4.6, 'sineInOut')), C, seg(gt, 7.2, 8.8, 'sineInOut')), D, seg(gt, 11.0, 13.5, 'sineInOut'));
    },
  };
})();
