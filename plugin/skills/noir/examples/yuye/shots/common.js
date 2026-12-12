// 全片一条雨夜小巷：两面砖墙、湿地面、路灯、楼上一扇百叶窗、一个穿风衣戴礼帽的人。
(function () {
  const TH = wk.three, N = wk.noir, P = N.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('yuye', (T) => {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2('#1A1A1E', 0.04);
    TH.lights(scene, { ambient: ['#8890A0', 0.3] });
    const back = new T.PointLight('#D8DCE6', 60, 30, 1.2); back.position.set(0, 3, -24); scene.add(back);
    const brick = TH.texture(N.brickArt(), { repeat: [6, 2] }), bump = TH.texture(N.brickArt(), { repeat: [6, 2], color: false });
    const wallMat = new T.MeshStandardMaterial({ map: brick, bumpMap: bump, bumpScale: 2, roughness: 0.85 });
    TH.mesh(scene, new T.BoxGeometry(0.4, 9, 40), wallMat, [-3.2, 4.5, -8]);
    TH.mesh(scene, new T.BoxGeometry(0.4, 9, 40), wallMat, [3.2, 4.5, -8]).castShadow = false;
    TH.mesh(scene, new T.PlaneGeometry(6.4, 40), new T.MeshStandardMaterial({ color: P.ground, roughness: 0.18, metalness: 0.4 }), [0, 0, -8], [-90, 0, 0]);
    const lamp = N.lamp(scene, [-2.6, 0, -2.0]);
    // 楼上的百叶窗：嵌在右墙上，朝巷子里打光
    const win = new T.Group(); win.position.set(2.95, 3.6, 0.4); win.rotation.y = -Math.PI / 2; scene.add(win);
    const bl = N.blinds(win, [0, 0, 0], { w: 2.0, h: 2.2, n: 14, dir: [-0.3, -0.45, 0.59], intensity: 260 });
    const fig = N.figure(scene); fig.group.position.set(-1.75, 0, -2.0); fig.group.rotation.y = 0.5;
    return { scene, lamp, bl, fig, cam: TH.perspective(36, { far: 120 }) };
  });
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      ctx.fillStyle = P.black; ctx.fillRect(0, 0, s.W, s.H);
      // 路灯接触不良：偶尔闪一下（按时间确定）
      const flick = (t > 1.2 && t < 1.32) || (t > 1.45 && t < 1.5) ? 0.25 : 1;
      st.lamp.light.intensity = 300 * flick; st.lamp.cone.material.opacity = 0.12 * flick;
      st.bl.setOpen(seg(t, 8.2, 10.2, 'sineInOut'));
      st.bl.light.intensity = 260 * seg(t, 7.8, 8.4);
      const walk = seg(t, 12.0, 15, 'sineIn');
      st.fig.group.position.set(lerp(-1.75, -0.4, walk), 0, lerp(-2.0, -7.5, walk));
      st.fig.group.rotation.y = lerp(0.5, Math.PI, seg(t, 11.6, 12.4, 'sineInOut'));
      st.fig.hat.rotation.x = 0.12 + 0.05 * seg(t, 5.0, 6.0) - 0.05 * seg(t, 10.2, 11.0);
      TH.look(st.cam, view.pos, view.look);
      if (view.roll) st.cam.rotateZ(view.roll);
      st.cam.fov = s.orientation === 'portrait' ? 62 : 36;
      N.haze(ctx, s, TH.project(st.cam, [0, 2.5, -30], s));
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'aces', exposure: 1.3 });
      N.rain(ctx, s, { alpha: view.rain ?? 0.3 });
      N.grade(ctx, s);
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)), roll: lerp(a.roll || 0, b.roll || 0, k) });
      const A = { pos: [0.6, 1.2, lerp(9, 8, seg(gt, 0, 4))], look: [-1.0, 2.0, -3] }, B = { pos: [-0.2, 1.9, 0.4], look: [-1.75, 2.1, -2.0], roll: 0 };
      const Cv = { pos: [1.0, 2.4, 4.6], look: [-1.0, 1.6, -1.6], roll: 0.0 }, D = { pos: [1.8, 7.5, 6.5], look: [-0.6, 0.5, -5], roll: 0.16 };
      return mix(mix(mix(A, B, seg(gt, 2.6, 5.4, 'sineInOut')), Cv, seg(gt, 6.4, 9.0, 'sineInOut')), D, seg(gt, 10.6, 13.4, 'sineInOut'));
    },
  };
})();
