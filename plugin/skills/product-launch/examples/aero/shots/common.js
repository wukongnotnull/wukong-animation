// 全片一个虚构产品 AERO（耳机盒）。120 BPM，第一拍在 0.2 秒；产品姿态、盖子与灯光都是全片时间的函数。
(function () {
  const TH = wk.three, L = wk.pl, P = L.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('aero', (T) => {
    const scene = new T.Scene();
    const lights = TH.lights(scene, { hemi: ['#FFFFFF', '#202530', 0.5], key: { color: '#FFFFFF', intensity: 3.2, pos: [3, 8, 6], area: 4, radius: 6 } });
    const rimA = new T.DirectionalLight(P.accent, 2.4); rimA.position.set(-6, 3, -4); scene.add(rimA);
    const rimB = new T.DirectionalLight(P.accent2, 1.8); rimB.position.set(6, 2, -5); scene.add(rimB);
    TH.ground(scene, { shadowOnly: true, opacity: 0.45 });
    const prod = L.product(scene);
    return { scene, lights, prod, cam: TH.perspective(30) };
  });
  wk.film = {
    pose(t) {
      const enter = wk.ease.cubicOut(seg(t, 3.5, 5.2));
      return { y: lerp(-3, 0, enter), rot: lerp(-2.6, 0.5, wk.ease.cubicOut(seg(t, 3.5, 6.8))) + lerp(0, -0.5, seg(t, 6.8, 9)), tilt: lerp(0.5, 0.08, enter) };
    },
    draw(ctx, s, cam) {
      const t = s.gt, st = build(), p = this.pose(t);
      L.stage(ctx, s, { glow: seg(t, 3.4, 4.4) });
      st.prod.group.position.set(0, p.y, 0); st.prod.group.rotation.set(p.tilt, p.rot, 0);
      if (t > 11.5) st.prod.group.rotation.y = lerp(st.prod.group.rotation.y, 0, wk.ease.cubicInOut(seg(t, 11.5, 12.5)));
      const open = wk.ease.cubicInOut(seg(t, 7.6, 8.6)) * (1 - wk.ease.cubicInOut(seg(t, 11.4, 12.2)));
      st.prod.lid.rotation.x = -1.75 * open;
      st.prod.led.material.color.set(t > 8.4 ? P.led : '#203038');
      TH.look(st.cam, cam.pos, cam.look);
      st.cam.fov = s.orientation === 'portrait' ? 52 : 30;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'aces', exposure: 1.1 });
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [0, 2.2, 7.4], look: [0, 0.95, 0] }, B = { pos: [1.2, 3.4, 5.2], look: [0, 1.1, 0] }, C = { pos: [0, 2.0, 6.4], look: [0, 1.3, 0] };
      return mix(mix(A, B, seg(gt, 7.0, 8.4, 'sineInOut')), C, seg(gt, 10.8, 12.4, 'sineInOut'));
    },
  };
})();
