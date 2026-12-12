/* 黏土定格积木 —— 挂在 wk.clay 下。依赖 wk.three。
 * 捏出来的东西：形体略微不规整、表面有指纹和压痕（噪声凹凸），柔和的摄影棚灯；
 * 动作按定格的节奏走（默认 12 格/秒，一拍两帧），每一拍物件都有一点点"颤"。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const clay = (wk.clay = {});

  clay.palette = {
    sweep: '#F3D9B1', sweep2: '#E8C08C', ground: '#9CC46B', ground2: '#86B05A', shell: '#E0863F', shell2: '#F2B45A', body: '#B7D9C9', eye: '#2B2320', white: '#FBF6EC',
    stem: '#5E9E4A', petal: '#F06C8C', petal2: '#FFD15C', rock: '#B9A99A', text: '#C8553D', ink: '#3B2A22',
  };

  /** 定格时间：把连续时间量化到每秒 fps 格。 */
  clay.step = function (t, fps = 12) { return Math.floor(t * fps + 1e-6) / fps; };
  /** 当前是第几格（给颤动取种子）。 */
  clay.frame = function (t, fps = 12) { return Math.floor(t * fps + 1e-6); };

  /** 不规整：每个顶点沿法线按低频噪声推拉 amount（世界单位）。几何体会被改写。 */
  clay.lumpy = function (geometry, { seed = 1, amount = 0.04, freq = 2.2 } = {}) {
    const n = wk.noise(seed), p = geometry.attributes.position, nm = geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = amount * n.fbm2(x * freq + z * 0.7, y * freq - z * 0.5, 3);
      p.setXYZ(i, x + nm.getX(i) * d, y + nm.getY(i) * d, z + nm.getZ(i) * d);
    }
    geometry.computeVertexNormals();
    return geometry;
  };

  /** 黏土材质：哑光，指纹凹凸。 */
  clay.mat = function (color, { seed = 3, bump = 0.6 } = {}) {
    const tex = TH.noise({ size: 256, seed, scale: 6, octaves: 5, fibers: 90, contrast: 1.4 });
    tex.repeat && tex.repeat.set(2, 2);
    return TH.matte(color, { roughness: 0.78, bump: tex, bumpScale: bump });
  };

  /** 捏出一块：几何体先变不规整再上黏土材质。 */
  clay.blob = function (parent, geometry, color, pos = [0, 0, 0], o = {}) {
    return TH.mesh(parent, clay.lumpy(geometry, o), clay.mat(color, o), pos, o.rot || [0, 0, 0]);
  };

  /** 颤动：每一格给物件一个很小的位移和角度（只依赖格号）。 */
  clay.boil = function (obj, frame, { amount = 0.012, seed = 1 } = {}) {
    const r = wk.rng((seed * 7919 + frame * 104729) >>> 0);
    obj.position.x += (r() - 0.5) * amount; obj.position.y += (r() - 0.5) * amount; obj.position.z += (r() - 0.5) * amount;
    obj.rotation.z += (r() - 0.5) * amount * 0.8;
  };

  /** 摄影棚背景：一块向上弯的无缝背景纸。 */
  clay.sweep = function (parent, { w = 40, color = clay.palette.sweep } = {}) {
    const T = TH.lib(), pts = [];
    for (let i = 0; i <= 30; i++) { const k = i / 30; pts.push(k < 0.5 ? [lerp(14, -2, k / 0.5), 0] : [-2 - 8 * Math.sin(((k - 0.5) / 0.5) * Math.PI / 2), 8 - 8 * Math.cos(((k - 0.5) / 0.5) * Math.PI / 2)]); }
    const geo = new T.PlaneGeometry(w, 1, 40, pts.length - 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const row = Math.round((0.5 - p.getY(i)) * (pts.length - 1)); const [z, y] = pts[row]; p.setXYZ(i, p.getX(i), y, z); }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, TH.matte(color, { roughness: 1, side: 'double' }));
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  function lerp(a, b, k) { return a + (b - a) * k; }

  /** 蜗牛：螺旋壳（一串越来越小的球）、身体（拉长的胶囊）、两根触角和眼睛。面向 +x。 */
  clay.snail = function (parent, { seed = 35 } = {}) {
    const T = TH.lib(), P = clay.palette, g = new T.Group();
    const body = clay.blob(g, new T.CapsuleGeometry(0.32, 1.6, 8, 20), P.body, [0, 0.3, 0], { seed, amount: 0.03, rot: [0, 0, 90] });
    body.scale.set(1, 1, 0.8);
    const shell = new T.Group(); shell.position.set(-0.2, 0.95, 0); g.add(shell);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.62, r = 0.62 * Math.exp(-i * 0.13);
      clay.blob(shell, new T.SphereGeometry(r * 0.62, 18, 14), i % 2 ? P.shell : P.shell2, [Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, -0.02 * i], { seed: seed + i, amount: 0.02 });
    }
    const head = new T.Group(); head.position.set(1.05, 0.5, 0); g.add(head);
    const stalks = [-0.14, 0.14].map((z, k) => {
      const st = new T.Group(); st.position.set(0, 0.1, z); head.add(st);
      clay.blob(st, new T.CylinderGeometry(0.05, 0.07, 0.6, 8), P.body, [0, 0.3, 0], { seed: seed + 30 + k, amount: 0.01 });
      clay.blob(st, new T.SphereGeometry(0.11, 14, 10), P.white, [0, 0.64, 0], { seed: seed + 40 + k, amount: 0.01 });
      TH.mesh(st, new T.SphereGeometry(0.05, 10, 8), TH.matte(P.eye, { roughness: 0.3 }), [0.07, 0.66, 0]);
      return st;
    });
    parent.add(g);
    return { group: g, shell, head, stalks, body };
  };

  /** 花：一根弯茎、两片叶、一朵花（花瓣按 bloom 0..1 张开）。 */
  clay.flower = function (parent, { seed = 9 } = {}) {
    const T = TH.lib(), P = clay.palette, g = new T.Group();
    const curve = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(0.1, 0.8, 0), new T.Vector3(-0.1, 1.6, 0), new T.Vector3(0.05, 2.2, 0)]);
    clay.blob(g, new T.TubeGeometry(curve, 24, 0.07, 8), P.stem, [0, 0, 0], { seed, amount: 0.015 });
    for (const [y, sd] of [[0.6, 1], [1.1, -1]]) { const l = clay.blob(g, new T.SphereGeometry(0.28, 14, 10), P.stem, [sd * 0.25, y, 0], { seed: seed + y * 10, amount: 0.02 }); l.scale.set(1.4, 0.35, 0.7); l.rotation.z = sd * 0.5; }
    const head = new T.Group(); head.position.set(0.05, 2.25, 0); g.add(head);
    clay.blob(head, new T.SphereGeometry(0.2, 16, 12), P.petal2, [0, 0, 0], { seed: seed + 50, amount: 0.02 });
    const petals = [];
    for (let i = 0; i < 7; i++) {
      const piv = new T.Group(); piv.rotation.z = (i / 7) * Math.PI * 2; head.add(piv);
      const pt = clay.blob(piv, new T.SphereGeometry(0.22, 14, 10), P.petal, [0, 0.32, 0], { seed: seed + 60 + i, amount: 0.02 }); pt.scale.set(0.75, 1.25, 0.35);
      petals.push(piv);
    }
    parent.add(g);
    return { group: g, head, petals };
  };
  clay.bloom = function (fl, k) { fl.petals.forEach((p) => p.scale.setScalar(Math.max(1e-3, k))); fl.head.rotation.x = (1 - k) * 0.4; };

  /** 黏土字：粗圆体，先画一圈深色压边，再填色，最后左上一道高光。 */
  clay.text = function (ctx, str, { x, y, size, color = clay.palette.text, alpha = 1, family = 'Noto Sans SC', weight = '900', tracking = 0.06 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${tracking * size}px`; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(60,30,10,0.35)'; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetY = size * 0.08;
    ctx.strokeStyle = clay.palette.ink; ctx.lineWidth = size * 0.16; ctx.strokeText(str, x, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = '#FFFFFF'; ctx.save(); ctx.beginPath(); ctx.rect(x - size * str.length, y - size, size * str.length * 2, size * 0.75); ctx.clip(); ctx.fillText(str, x - size * 0.02, y - size * 0.03); ctx.restore();
    ctx.restore();
  };
})();
