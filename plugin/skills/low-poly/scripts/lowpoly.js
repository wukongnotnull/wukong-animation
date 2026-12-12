/* 低多边形积木 —— 挂在 wk.lp 下。依赖 wk.three。
 * 三角面一块一块分明：地形按高度给每个面上一种颜色，平面法线，没有贴图；
 * 天空是 2D 渐变加多边形太阳，远处用雾压淡。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const lp = (wk.lp = {});

  lp.palette = {
    sky0: '#2B2D5C', sky1: '#E9708A', sky2: '#FFC38A', sun: '#FFE7A8', fog: '#F2A88E',
    water: '#5DB7C9', sand: '#E8CF94', grass: '#7DBE6A', grass2: '#4F9D5D', rock: '#8C7F8E', rock2: '#6B6378', snow: '#F7F1F2',
    leaf: '#3E8A55', leaf2: '#5FAE5E', trunk: '#7A5543', bird: '#2E2A44', ink: '#FFFFFF',
  };

  /** 天空：三段竖向渐变 + 多边形太阳（12 边形，带一圈光晕）。sunY 是太阳中心在画面里的高度比例。 */
  lp.sky = function (ctx, s, { sunX = 0.5, sunY = 0.55, sunR = 110 } = {}) {
    const P = lp.palette, g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, P.sky0); g.addColorStop(0.55, P.sky1); g.addColorStop(0.85, P.sky2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
    const x = sunX * s.W, y = sunY * s.H, r = sunR * s.u;
    const halo = ctx.createRadialGradient(x, y, r, x, y, r * 4);
    halo.addColorStop(0, 'rgba(255,220,170,0.45)'); halo.addColorStop(1, 'rgba(255,220,170,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, s.W, s.H);
    ctx.fillStyle = P.sun; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.fill();
  };

  /** 按高度取面的颜色（同一高度带内用 rng 在两种颜色间挑，打破规整）。 */
  lp.colorAt = function (h, r, slope) {
    const P = lp.palette;
    if (h < 0.35) return P.sand;
    if (slope > 0.62 || h > 5.2) return h > 6.6 ? P.snow : (r < 0.5 ? P.rock : P.rock2);
    return r < 0.55 ? P.grass : P.grass2;
  };

  /**
   * 地形：size×size 的平面，seg 段，高度由 height(x, z) 给出（世界单位）。返回平面法线、每面一色的网格。
   * @returns THREE.Mesh
   */
  lp.terrain = function (parent, { size = 60, seg = 48, height, seed = 1, jitter = 0.35 } = {}) {
    const T = TH.lib(), rng = wk.rng(seed);
    const base = new T.PlaneGeometry(size, size, seg, seg);
    base.rotateX(-Math.PI / 2);
    const p0 = base.attributes.position, step = size / seg;
    for (let i = 0; i < p0.count; i++) {
      const x = p0.getX(i) + (rng() - 0.5) * step * jitter, z = p0.getZ(i) + (rng() - 0.5) * step * jitter;
      p0.setXYZ(i, x, height(x, z), z);
    }
    const g = base.toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
    const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
      const n = new T.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize();
      c.set(lp.colorAt((a.y + b.y + d.y) / 3, rng(), 1 - Math.abs(n.y)));
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    m.receiveShadow = true; m.castShadow = true;
    parent.add(m);
    return m;
  };

  /** 水面：一块略带起伏的低多边形平面（起伏随 t 变化），半透明。 */
  lp.water = function (parent, { w = 20, d = 20, y = 0.2, seg = 16 } = {}) {
    const T = TH.lib(), g = new T.PlaneGeometry(w, d, seg, seg).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: lp.palette.water, flatShading: true, roughness: 0.7, metalness: 0, transparent: true, opacity: 0.9 }));
    m.position.y = y; m.receiveShadow = true;
    m.userData.rest = Float32Array.from(g.attributes.position.array);
    parent.add(m);
    return m;
  };
  /** 水面起伏（每帧调用一次）。 */
  lp.waves = function (m, t, amp = 0.08) {
    const p = m.geometry.attributes.position, r = m.userData.rest;
    for (let i = 0; i < p.count; i++) { const x = r[i * 3], z = r[i * 3 + 2]; p.setY(i, amp * Math.sin(x * 0.9 + t * 1.6) * Math.cos(z * 0.7 - t * 1.1)); }
    p.needsUpdate = true;
    m.geometry.computeVertexNormals();
  };

  /** 树：一截树干 + 两三层错位的低多边形圆锥。 */
  lp.tree = function (parent, { h = 2.4, seed = 1 } = {}) {
    const T = TH.lib(), g = new T.Group(), r = wk.rng(seed), P = lp.palette;
    TH.mesh(g, new T.CylinderGeometry(0.1, 0.14, h * 0.3, 5), TH.matte(P.trunk, { flat: true }), [0, h * 0.15, 0]);
    for (let k = 0; k < 3; k++) {
      const cone = TH.lowpoly(new T.ConeGeometry(h * (0.34 - k * 0.07), h * 0.45, 6, 1), { seed: seed * 13 + k, amount: 0.06 });
      TH.mesh(g, cone, TH.matte(r() < 0.5 ? P.leaf : P.leaf2, { flat: true }), [0, h * (0.42 + k * 0.2), 0], [0, r() * 60, 0]);
    }
    parent.add(g);
    return g;
  };

  /** 石头：压扁的低多边形二十面体。 */
  lp.rock = function (parent, { r = 0.8, seed = 1 } = {}) {
    const T = TH.lib(), m = TH.mesh(parent, TH.lowpoly(new T.IcosahedronGeometry(r, 0), { seed, amount: r * 0.25 }), TH.matte(lp.palette.rock, { flat: true }));
    m.scale.y = 0.6;
    return m;
  };

  /** 鸟：两片三角翅膀，flap 0..1 扇动相位。 */
  lp.bird = function (parent) {
    const T = TH.lib(), g = new T.Group(), mat = TH.matte(lp.palette.bird, { flat: true, side: 'double' });
    for (const side of [-1, 1]) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, side * 0.9, 0, 0.05], 3));
      geo.computeVertexNormals();
      const w = new T.Mesh(geo, mat); w.userData.side = side; g.add(w);
    }
    parent.add(g);
    return g;
  };
  lp.flap = function (bird, phase) {
    bird.children.forEach((w) => { w.rotation.z = w.userData.side * Math.sin(phase * Math.PI * 2) * 0.7; });
  };

  /** 文字（白字带一点投影，压在天空上）。 */
  lp.text = function (ctx, str, { x, y, size, weight = '800', alpha = 1, family = 'Noto Sans SC', tracking = 0, color = lp.palette.ink } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (tracking) ctx.letterSpacing = `${tracking * size}px`;
    ctx.shadowColor = 'rgba(43,45,92,0.45)'; ctx.shadowBlur = size * 0.25; ctx.shadowOffsetY = size * 0.05;
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore();
  };
})();
