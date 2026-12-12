// 全片一颗示意地球：缓慢自转，一条 30° 倾角的轨道，卫星沿轨道从正面飞过，星下点轨迹逐帧延长；目标区取轨迹上 10.5 秒时的星下点。
(function () {
  const TH = wk.three, S = wk.sat, P = S.palette, seg = wk.seg, lerp = wk.lerp;
  const ROT = (t) => 0.2 - 0.03 * t;
  const build = () => TH.scene('guojing', (T) => {
    const scene = new T.Scene();
    const earth = S.globe(scene, { r: 5 });
    const orbit = S.orbit(earth.group, { R: 6.3, inc: 30, raan: 10 });
    const satl = S.satellite(earth.group);
    const track = S.track(earth.group, 5);
    return { scene, earth, orbit, satl, track, cam: TH.perspective(34, { far: 200 }) };
  });
  const phase = (t) => 0.02 + 0.022 * t;
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      ctx.fillStyle = P.bg; ctx.fillRect(0, 0, s.W, s.H);
      st.earth.group.rotation.y = ROT(t);
      const ph = phase(t), p = st.orbit.pos(ph);
      st.satl.group.position.set(...p); st.satl.group.lookAt(0, 0, 0); st.satl.group.scale.setScalar(0.6);
      st.satl.blink.visible = Math.floor(t * 2) % 2 === 0;
      st.satl.group.visible = t > 3.2;
      st.track.update(st.orbit, Math.max(0.02, phase(3.4)), Math.max(phase(3.4) + 0.001, ph));
      st.track.line.visible = t > 3.4;
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 56 : 34;
      TH.draw(ctx, s, st.scene, st.cam);
      st.earth.group.updateMatrixWorld();
      const tl = st.orbit.pos(phase(10.5)), L = Math.hypot(...tl), tw = new (TH.lib().Vector3)((tl[0] / L) * 5, (tl[1] / L) * 5, (tl[2] / L) * 5).applyMatrix4(st.earth.group.matrixWorld);
      const camDir = st.cam.position.clone().normalize(), front = tw.clone().normalize().dot(camDir) > 0.15;
      const tp = TH.project(st.cam, [tw.x, tw.y, tw.z], s); tp.visible = tp.visible && front;
      S.sample(ctx, s);
      return { st, tp, ph };
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [0, 2.5, lerp(22, 20, seg(gt, 0, 4))], look: [0, 0, 0] }, B = { pos: [3.5, 4.5, 15], look: [0.8, 1.2, 0] };
      const C = { pos: [2.4, 4.2, 11.5], look: [0.9, 1.9, 3.2] }, D = { pos: [-1, 3, 21], look: [0, 0, 0] };
      return mix(mix(mix(A, B, seg(gt, 3.0, 5.4, 'sineInOut')), C, seg(gt, 7.0, 9.2, 'sineInOut')), D, seg(gt, 10.8, 13.4, 'sineInOut'));
    },
  };
})();
