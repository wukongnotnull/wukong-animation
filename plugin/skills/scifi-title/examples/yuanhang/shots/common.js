// 全片一片深空：星空、一颗行星、行星背后的恒星（主光 + 2D 镜头光）、一艘飞船。相机沿行星边缘缓慢上移。
(function () {
  const TH = wk.three, F = wk.sf, P = F.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('yuanhang', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { ambient: ['#203048', 0.15] });
    const key = new T.DirectionalLight(P.sun, 3.2); key.position.set(-50, 4, -200); scene.add(key);
    const fill = new T.DirectionalLight('#7C9CC8', 1.1); fill.position.set(6, 3, 10); scene.add(fill);
    F.stars(scene);
    const pl = F.planet(scene, { r: 10 }); pl.group.position.set(0, -10.6, -6);
    const ship = F.ship(scene);
    return { scene, key, pl, ship, cam: TH.perspective(30, { near: 0.05, far: 900 }) };
  });
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      ctx.fillStyle = P.space; ctx.fillRect(0, 0, s.W, s.H);
      st.pl.group.rotation.y = 0.6 + t * 0.012;
      // 恒星：从行星边缘后升起
      const sunH = lerp(-14, 9, seg(t, 3.6, 9.5, 'sineOut'));
      st.key.position.set(-50, sunH, -200);
      st.pl.atmo.material.uniforms.sunDir.value.set(-0.25, sunH / 200 + 0.05, -1).normalize();
      const k = seg(t, 9.0, 12.0, 'sineInOut');
      st.ship.position.set(lerp(1.6, -2.0, k), lerp(0.2, 1.0, k), lerp(-1.5, -60, k * k));
      st.ship.rotation.set(0.05, 0, lerp(-0.25, 0, k));
      st.ship.visible = t > 8.8 && t < 13.2;
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 54 : 30;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'aces', exposure: 1.1 });
      const sp = TH.project(st.cam, [-50, sunH, -200], s);
      // 恒星被行星挡住时不画镜头光：按升起程度淡入
      F.flare(ctx, s, sp, seg(t, 5.2, 7.5));
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [0, lerp(-0.6, -0.4, seg(gt, 0, 4)), 6], look: [0, 0.6, -40] }, B = { pos: [0, 0.2, 6], look: [0, 0.8, -40] };
      const C = { pos: [0.6, 0.4, 7.5], look: [0.2, 0.9, -40] }, D = { pos: [0, 1.4, 9], look: [0, 1.2, -40] };
      return mix(mix(mix(A, B, seg(gt, 3.0, 6.5, 'sineInOut')), C, seg(gt, 7.4, 9.2, 'sineInOut')), D, seg(gt, 11.0, 14.0, 'sineInOut'));
    },
  };
})();
