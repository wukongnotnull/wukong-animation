// 全片一座 5×5 街区的小城：车沿路循环快速行驶，一列小火车沿中间横街穿过，傍晚窗户亮起。
(function () {
  const TH = wk.three, TS = wk.tilt, P = TS.palette, seg = wk.seg, lerp = wk.lerp;
  const build = () => TH.scene('xiaochengyitian', (T) => {
    const scene = new T.Scene();
    const L = TH.lights(scene, { hemi: ['#FFFFFF', '#8D96A3', 1.3], key: { color: '#FFF3DC', intensity: 3.0, pos: [-20, 30, 14], area: 26, radius: 2, mapSize: 2048, far: 120 } });
    const city = TS.city(scene, { n: 5, block: 6, road: 1.6, seed: 120 });
    const cars = [], rng = wk.rng(121), lanes = [];
    for (let i = 1; i < 5; i++) { const c = -city.span / 2 + city.pitch * i - city.road / 2; lanes.push({ axis: 'x', c: c - 0.4, dir: 1 }, { axis: 'x', c: c + 0.4, dir: -1 }, { axis: 'z', c: c - 0.4, dir: -1 }, { axis: 'z', c: c + 0.4, dir: 1 }); }
    for (let i = 0; i < 34; i++) { const lane = lanes[i % lanes.length], car = TS.car(scene, P.car[Math.floor(rng() * P.car.length)]); car.scale.setScalar(1.35); car.userData = { lane, speed: 7 + rng() * 5, off: rng() * 60 }; cars.push(car); }
    const train = new T.Group(); scene.add(train);
    for (let k = 0; k < 4; k++) { const w = TH.mesh(train, TH.roundedBox(2.2, 0.8, 0.8, 0.12, 2), TH.matte(k ? P.train2 : P.train, { roughness: 0.4 }), [-k * 2.4, 0.5, 0]); TH.mesh(w, new T.BoxGeometry(2.0, 0.12, 0.82), TH.matte(P.train, { roughness: 0.4 }), [0, 0.1, 0]); }
    return { scene, L, city, cars, train, cam: TH.perspective(32, { far: 400 }) };
  });
  wk.film = {
    draw(ctx, s, view, blur) {
      const t = s.gt, st = build(), T = TH.lib(), len = st.city.span + 20;
      ctx.fillStyle = P.sky; ctx.fillRect(0, 0, s.W, s.H);
      st.cars.forEach((car) => {
        const { lane, speed, off } = car.userData, p = TS.loop(t, speed, off, len) * lane.dir;
        if (lane.axis === 'x') { car.position.set(p, 0, lane.c); car.rotation.y = lane.dir > 0 ? 0 : Math.PI; } else { car.position.set(lane.c, 0, p); car.rotation.y = lane.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
      });
      const midRoad = -st.city.span / 2 + st.city.pitch * 3 - st.city.road / 2;
      st.train.position.set(lerp(-26, 30, seg(t, 7.6, 12.2)), 0, midRoad + 0.05);
      const dusk = seg(t, 11.4, 13.6, 'sineInOut');
      st.L.key.intensity = lerp(3.0, 0.9, dusk); st.L.hemi.intensity = lerp(1.3, 0.65, dusk);
      st.L.key.color.set('#FFF3DC').lerp(new T.Color('#FF9A5A'), dusk);
      st.city.winMat.emissiveIntensity = 1.4 * seg(t, 12.6, 14.0);
      ctx.fillStyle = `rgba(30,40,80,${0.4 * dusk})`; ctx.fillRect(0, 0, s.W, s.H);
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 56 : 32;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      TS.grade(ctx, s);
      TS.blur(ctx, s, blur || { focus: 0.52, band: 0.09, max: 16 });
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [lerp(-6, -2, seg(gt, 0, 4)), 30, 30], look: [0, 0, 2] }, B = { pos: [6, 17, 16], look: [5.2, 0, 0.6] }, C = { pos: [lerp(-2, 3, seg(gt, 7, 11.5)), 15, 11.5], look: [lerp(0, 5, seg(gt, 7, 11.5)), 0.3, 3.6] }, D = { pos: [0, 27, 25], look: [0, 0, 1] };
      return mix(mix(mix(A, B, seg(gt, 2.6, 5.4, 'sineInOut')), C, seg(gt, 6.4, 9.2, 'sineInOut')), D, seg(gt, 10.2, 13.4, 'sineInOut'));
    },
  };
})();
