// 全片一条沙漠公路：车停在原点附近，路面中线、电线杆往后走（世界在动）；远处台地与低太阳。
(function () {
  const TH = wk.three, R = wk.road, P = R.palette, seg = wk.seg, lerp = wk.lerp;
  const SPEED = 24;
  const build = () => TH.scene('wangxi', (T) => {
    const scene = new T.Scene();
    scene.fog = new T.Fog('#E89A70', 120, 760);
    const L = TH.lights(scene, { hemi: ['#FFD8B0', '#6E4A3A', 1.1], key: { color: '#FFC890', intensity: 3.2, pos: [-6, 6, -40], area: 14, radius: 3, far: 120 } });
    const gr = R.ground(scene);
    R.mesas(scene);
    const poles = R.poles(scene);
    const car = R.car(scene);
    return { scene, L, gr, poles, car, cam: TH.perspective(34, { far: 1500 }) };
  });
  // 车：开头从远处开来（z 由 -140 到 0），之后停在原点、世界往后走；11.5 秒后世界停下，车自己开向落日
  const carZ = (t) => lerp(-140, 0, seg(t, 0, 4.4, 'sineOut')) - SPEED * Math.max(0, t - 11.5);
  const travel = (t) => SPEED * t;
  wk.film = {
    carZ,
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      const sunWorld = [-70, lerp(48, 30, seg(t, 0, 15)), -700];
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 58 : 34;
      R.sky(ctx, s, TH.project(st.cam, sunWorld, s));
      const off = t < 4.4 ? 0 : travel(Math.min(t, 11.5) - 4.4);
      st.gr.lineTex.offset.y = off / 8;
      R.scroll(st.poles, off);
      st.car.group.position.set(1.6, 0, carZ(t));
      st.car.group.position.y = 0.015 * Math.sin(t * 17);
      st.car.wheels.forEach((w) => { w.rotation.x = -t * 20; });
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'aces', exposure: 1.05 });
      R.wires(ctx, s, st.cam, st.poles);
      if (t > 2.0) R.dust(ctx, s, TH.project(st.cam, [1.6, 0.3, carZ(t) + 2.6], s), t, { alpha: 0.3 * seg(t, 2.0, 3.0) });
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [3.2, 1.3, 14], look: [0.5, 1.6, -60] }, B = { pos: [7.8, 1.6, -1.8], look: [1.4, 1.0, -0.6] };
      const C = { pos: [2.6, 1.0, 6.4], look: [1.6, 0.9, 1.4] }, D = { pos: [lerp(6, 4, seg(gt, 11.5, 15)), lerp(9, 16, seg(gt, 11.5, 15)), 26], look: [-2, 1, -60] };
      return mix(mix(mix(A, B, seg(gt, 3.4, 5.4, 'sineInOut')), C, seg(gt, 7.2, 9.0, 'sineInOut')), D, seg(gt, 10.8, 13.2, 'sineInOut'));
    },
  };
})();
