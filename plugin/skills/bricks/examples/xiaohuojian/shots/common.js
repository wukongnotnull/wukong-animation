// 全片一架积木火箭：底板、六层砖身、窗、圆砖与锥顶、四片尾翼、火焰块与烟团。每块有自己的扣上时间。
(function () {
  const TH = wk.three, B = wk.brick, P = B.palette, seg = wk.seg, lerp = wk.lerp;
  const parts = [];
  const build = () => TH.scene('xiaohuojian', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { hemi: ['#FFFFFF', '#C9A36A', 1.1], key: { color: '#FFF3DE', intensity: 3.0, pos: [-9, 16, 10], area: 12, radius: 3 }, fill: { color: '#D6E6FF', intensity: 0.7, pos: [10, 6, 6] } });
    B.baseplate(scene, 16);
    const rocket = new T.Group(); scene.add(rocket);
    const add = (obj, rest, at, o = {}) => { obj.userData.rest = rest; obj.userData.at = at; obj.userData.o = o; parts.push(obj); return obj; };
    // 发射台：灰色薄板
    add(B.brick(scene, 6, 6, P.gray, { h: B.PLATE }), [0, 0, 0], 0.3);
    // 砖身：每层两块 2×4，层与层转 90°
    const colors = [P.white, P.white, P.red, P.white, P.white, P.white];
    for (let L = 0; L < 6; L++) for (let k = 0; k < 2; k++) {
      const rot = L % 2, b = B.brick(rocket, rot ? 4 : 2, rot ? 2 : 4, colors[L]);
      const off = k ? 1 : -1, rest = rot ? [0, B.PLATE + L * B.H, off] : [off, B.PLATE + L * B.H, 0];
      add(b, rest, 0.9 + L * 0.45 + k * 0.18, { seed: L * 2 + k + 1 });
    }
    // 窗：蓝色 2×1 薄板贴在正面
    const win = B.brick(rocket, 2, 1, P.sky, { h: B.PLATE, studs: false }); win.rotation.x = Math.PI / 2;
    const winG = new T.Group(); winG.add(win); rocket.add(winG); win.position.set(0, 0, 0);
    add(winG, [0, B.PLATE + 4.2 * B.H, 2.2], 3.6, { drop: 0, tilt: 0 });
    const top = new T.Group(); rocket.add(top);
    B.round(top, 4, P.red);
    add(top, [0, B.PLATE + 6 * B.H, 0], 4.6, { drop: 7, dur: 1.5 });
    const cone = B.cone(rocket, 3.6, 2.6, P.red);
    add(cone, [0, B.PLATE + 7 * B.H + 0.05, 0], 5.6, { drop: 7, dur: 1.5 });
    [[2.5, 0, 0, 0], [-2.5, 0, 0, 0], [0, 0, 2.5, 1], [0, 0, -2.5, 1]].forEach(([x, y, z, r], i) => {
      const f = B.brick(rocket, r ? 2 : 1, r ? 1 : 2, P.yellow, { h: B.H * 2 });
      const fg = new T.Group(); fg.add(f); rocket.add(fg);
      add(fg, [x, B.PLATE, z], 7.6 + i * 0.3, { seed: 40 + i });
    });
    // 火焰与烟团
    const flames = [0, 1, 2].map((i) => { const f = B.brick(rocket, 2 - (i % 2), 2 - (i % 2), i ? P.flame : P.orange, { h: B.H, glow: true, studs: false }); f.position.set(0, -B.H * (i + 1), 0); return f; });
    const puffs = [], rng = wk.rng(63);
    for (let i = 0; i < 14; i++) { const p = B.brick(scene, 2, 2, i % 3 ? P.white : P.gray); p.userData.dir = [Math.cos((i / 14) * Math.PI * 2) * (0.6 + rng()), 0.2 + rng() * 0.6, Math.sin((i / 14) * Math.PI * 2) * (0.6 + rng())]; p.userData.spin = rng() * 3; puffs.push(p); }
    return { scene, rocket, flames, puffs, cam: TH.perspective(34, { far: 400 }) };
  });
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      B.backdrop(ctx, s);
      parts.forEach((p) => B.snap(p, p.userData.rest, (t - p.userData.at) / (p.userData.o.dur || 0.6), p.userData.o));
      const ign = seg(t, 9.0, 9.6), lift = seg(t, 11.6, 15, 'quadIn');
      st.flames.forEach((f, i) => { f.visible = ign > 0; f.scale.set(1, Math.max(1e-3, ign * (0.8 + 0.25 * Math.sin(t * 23 + i * 2.1))), 1); });
      const shake = ign * (1 - lift) * 0.04;
      st.rocket.position.set(Math.sin(t * 41) * shake, lift * 22, Math.cos(t * 37) * shake);
      st.puffs.forEach((p, i) => {
        const k = seg(t, 11.4 + i * 0.02, 16.2);
        p.visible = k > 0 && k < 1;
        const d = p.userData.dir, r = lerp(0.5, 7, wk.ease.cubicOut(k));
        p.position.set(d[0] * r, d[1] * r * 0.6, d[2] * r);
        p.rotation.set(k * p.userData.spin, k * p.userData.spin * 0.7, 0);
        p.scale.setScalar(Math.max(1e-3, Math.sin(k * Math.PI) * 1.2));
      });
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 60 : 34;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [14, 13, 20], look: [0, 3.6, 0] }, Bv = { pos: [5.2, 12.6, 8.6], look: [0, 8.4, 0] }, C = { pos: [10, 4.5, 13], look: [0, 4, 0] };
      const rise = seg(gt, 11.6, 15, 'quadIn') * 22;
      const D = { pos: [17, 7, 26], look: [0, 6.5 + rise * 0.3, 0] };
      const a = { pos: [lerp(14, 12, seg(gt, 0, 4)), 13, 20], look: A.look };
      return mix(mix(mix(a, Bv, seg(gt, 3.6, 4.8, 'sineInOut')), C, seg(gt, 7.0, 8.2, 'sineInOut')), D, seg(gt, 10.8, 12.4, 'sineInOut'));
    },
  };
})();
