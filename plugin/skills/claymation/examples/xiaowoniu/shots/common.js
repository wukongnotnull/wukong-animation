// 全片一个黏土小景：背景纸、草地、几块石头、蜗牛、花。动作都用定格时间（12 格/秒）。
(function () {
  const TH = wk.three, C = wk.clay, P = C.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('xiaowoniu', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { hemi: ['#FFF1DC', '#B48C64', 0.9], key: { color: '#FFE9CC', intensity: 3.2, pos: [-5, 9, 7], area: 8, radius: 6, mapSize: 2048 }, fill: { color: '#CFE3FF', intensity: 0.5, pos: [6, 4, 6] } });
    C.sweep(scene, { w: 40 });
    const ground = C.blob(scene, new T.SphereGeometry(1, 96, 48), P.ground, [0, -0.32, 1], { seed: 1, amount: 0.05, freq: 1.6, bump: 0.8 });
    ground.scale.set(7.2, 0.4, 3.4);
    const rng = wk.rng(35);
    for (let i = 0; i < 5; i++) { const r = C.blob(scene, new T.SphereGeometry(0.25 + rng() * 0.2, 14, 10), P.rock, [-5 + i * 2.4 + rng(), 0.05, -0.6 + rng() * 2.4], { seed: 70 + i, amount: 0.05 }); r.scale.y = 0.6; }
    for (let i = 0; i < 18; i++) { const b = C.blob(scene, new T.ConeGeometry(0.08, 0.4 + rng() * 0.3, 6), i % 2 ? P.ground2 : P.stem, [-5.5 + rng() * 11, 0.15, -0.8 + rng() * 3], { seed: 90 + i, amount: 0.02 }); b.rotation.z = (rng() - 0.5) * 0.5; }
    const snail = C.snail(scene);
    const flower = C.flower(scene); flower.group.position.set(3.2, 0, 0.4);
    return { scene, snail, flower, cam: TH.perspective(30) };
  });
  const snailX = (t) => lerp(-7.5, 1.4, seg(t, 0.3, 13.2));
  wk.film = {
    draw(ctx, s, camFn) {
      const t = C.step(s.gt), f = C.frame(s.gt), st = build();
      ctx.fillStyle = P.sweep; ctx.fillRect(0, 0, s.W, s.H);
      const sn = st.snail;
      sn.group.position.set(snailX(t), 0.05, 1.1); sn.group.rotation.set(0, 0, 0);
      const squash = 1 + 0.06 * Math.sin(t * 5);
      sn.body.scale.set(1, 1, 0.8); sn.group.scale.set(squash, 1 / squash, 1);
      C.boil(sn.group, f, { seed: 1 });
      const look = seg(t, 5.0, 5.8) * (1 - seg(t, 12.6, 13.2)) + seg(t, 13.4, 14.0);
      sn.stalks.forEach((k, i) => { k.scale.y = 0.75 + 0.25 * Math.abs(Math.sin(t * 2.2 + i)) + 0.25 * look; k.rotation.z = -0.3 * look * (i ? 1 : 0.8) + 0.1 * Math.sin(t * 1.7 + i); });
      sn.head.rotation.z = 0.35 * seg(t, 13.3, 14.0);
      const fl = st.flower;
      C.bloom(fl, wk.ease.cubicOut(seg(t, 8.0, 10.6)));
      fl.group.rotation.z = 0.04 * Math.sin(t * 1.4);
      fl.group.position.set(3.2, 0, 0.4);
      C.boil(fl.group, f, { seed: 2, amount: 0.008 });
      const c = camFn(s.gt);
      TH.look(st.cam, c.pos, c.look);
      st.cam.fov = s.orientation === 'portrait' ? 52 : 30;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral', exposure: 1.05 });
      return st;
    },
    snailX,
    // 全片一条相机路径：各段之间用 1.2 秒移过去
    cam(gt) {
      const x = snailX(C.step(gt)), mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const wide = { pos: [lerp(-1.5, -1.0, seg(gt, 0, 4)), 3.2, 12], look: [-0.8, 0.9, 0.6] };
      const near = { pos: [x + 2.6, 1.3, 4.6], look: [x + 1.0, 1.0, 1.1] };
      const mid = { pos: [lerp(5.4, 4.8, seg(gt, 7.5, 11.5)), 2.4, 6.6], look: [3.1, 1.7, 0.4] };
      const end = { pos: [lerp(1.6, 1.0, seg(gt, 11.5, 15)), 3.0, 11.5], look: [1.2, 1.4, 0.6] };
      const k1 = seg(gt, 3.3, 4.5, 'sineInOut'), k2 = seg(gt, 6.9, 8.1, 'sineInOut'), k3 = seg(gt, 11.0, 12.4, 'sineInOut');
      return mix(mix(mix(wide, near, k1), mid, k2), end, k3);
    },
  };
})();
