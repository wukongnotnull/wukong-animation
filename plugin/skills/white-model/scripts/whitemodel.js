/* 白模积木 —— 挂在 wk.wm 下。依赖 wk.three。
 * 建筑模型桌上的白色体块：哑光石膏白、棱边一道细灰线、只有一个点缀色；
 * 地形是一层层叠起的等高线板，配景是白色小人和球形树；太阳角度变化做日照分析。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const wm = (wk.wm = {});

  wm.palette = { bg: '#E9EAEC', bg2: '#D3D6DB', white: '#F7F7F5', plate: '#EFEDE8', wood: '#D9C7A7', edge: '#9AA0A8', glass: '#BFD3DE', accent: '#F26B3A', ink: '#2A2F36', line: '#6E7680' };

  const mats = {};
  /** 石膏白材质（哑光）。 */
  wm.mat = function (color = wm.palette.white) { return (mats[color] ||= TH.matte(color, { roughness: 0.95 })); };

  /** 给网格加棱边细线（只画折角大于 thresh 度的边）。 */
  wm.edges = function (mesh, { color = wm.palette.edge, thresh = 30 } = {}) {
    const T = TH.lib(), l = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, thresh), new T.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }));
    mesh.add(l);
    return mesh;
  };

  /** 体块：w×h×d 的白盒，原点在底面中心，带棱边。 */
  wm.block = function (parent, w, h, d, { color, pos = [0, 0, 0], rot = 0 } = {}) {
    const T = TH.lib(), g = new T.Group(), m = TH.mesh(g, new T.BoxGeometry(w, h, d), wm.mat(color), [0, h / 2, 0]);
    wm.edges(m);
    g.position.set(...pos); g.rotation.y = (rot * Math.PI) / 180;
    parent.add(g);
    return g;
  };

  /** 等高线地形：n 层薄板，每层是噪声决定的不规则圆形轮廓，越高越小。返回各层组成的组（children 是每一层）。 */
  wm.contours = function (parent, { r = 9, layers = 5, step = 0.25, seed = 1, cut = null } = {}) {
    const T = TH.lib(), n = wk.noise(seed), g = new T.Group();
    for (let i = 0; i < layers; i++) {
      const s = new T.Shape(), rr = r * (1 - i / (layers + 0.6));
      for (let k = 0; k <= 64; k++) { const a = (k / 64) * Math.PI * 2, q = rr * (1 + 0.22 * n.fbm2(Math.cos(a) * 1.2 + i * 0.3, Math.sin(a) * 1.2, 3)); const x = Math.cos(a) * q - i * 0.5, y = Math.sin(a) * q * 0.75 - i * 0.4; k ? s.lineTo(x, y) : s.moveTo(x, y); }
      const geo = new T.ExtrudeGeometry(s, { depth: step, bevelEnabled: false, curveSegments: 4 }); geo.rotateX(-Math.PI / 2);
      const m = TH.mesh(g, geo, wm.mat(i % 2 ? wm.palette.plate : wm.palette.white), [0, i * step, 0]);
      wm.edges(m, { thresh: 20 });
    }
    void cut;
    parent.add(g);
    return g;
  };

  /** 配景小人：白色细圆柱 + 小球头（高 0.18，按 1:100 比例约 1.8 米）。 */
  wm.person = function (parent, pos) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, new T.CylinderGeometry(0.025, 0.03, 0.14, 8), wm.mat(), [0, 0.07, 0]);
    TH.mesh(g, new T.SphereGeometry(0.03, 10, 8), wm.mat(), [0, 0.17, 0]);
    g.position.set(...pos); parent.add(g);
    return g;
  };
  /** 配景树：细杆 + 白球。 */
  wm.tree = function (parent, pos, h = 0.7) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, new T.CylinderGeometry(0.02, 0.025, h * 0.5, 6), wm.mat(), [0, h * 0.25, 0]);
    TH.mesh(g, new T.IcosahedronGeometry(h * 0.32, 1), wm.mat(), [0, h * 0.68, 0]);
    g.position.set(...pos); parent.add(g);
    return g;
  };

  /** 太阳方向：按一天中的时刻 hour（6–18）算方位与高度角，返回主光位置。 */
  wm.sun = function (hour, { radius = 30, lat = 32 } = {}) {
    const h = ((hour - 12) / 12) * Math.PI, alt = Math.max(0.08, Math.cos(h) * (Math.PI / 2 - (lat * Math.PI) / 180) + 0.15), az = h;
    return [Math.sin(az) * Math.cos(alt) * radius, Math.sin(alt) * radius, -Math.cos(az) * Math.cos(alt) * radius * 0.6 + radius * 0.5];
  };

  /** 背景：冷灰渐变。 */
  wm.backdrop = function (ctx, s) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, wm.palette.bg); g.addColorStop(1, wm.palette.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 图注：一根细引线和两行小字（建筑图纸的标注）。 */
  wm.note = function (ctx, s, p, title, sub, { alpha = 1, dx = 120, dy = -90 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, x1 = p.x + dx * u, y1 = p.y + dy * u;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.strokeStyle = wm.palette.ink; ctx.lineWidth = 1.5 * u;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x1, y1); ctx.lineTo(x1 + Math.sign(dx) * 140 * u, y1); ctx.stroke();
    ctx.fillStyle = wm.palette.ink; ctx.beginPath(); ctx.arc(p.x, p.y, 4 * u, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = dx > 0 ? 'left' : 'right'; ctx.textBaseline = 'bottom';
    ctx.font = wk.font('Noto Sans SC', 26 * u, '700'); ctx.fillText(title, x1, y1 - 8 * u);
    ctx.textBaseline = 'top'; ctx.font = wk.font('Inter', 18 * u, '500'); ctx.letterSpacing = `${2 * u}px`; ctx.fillStyle = wm.palette.line; ctx.fillText(sub, x1, y1 + 8 * u);
    ctx.restore();
  };

  /** 标题：细黑体 + 一条点缀色短线。 */
  wm.title = function (ctx, s, str, sub, { x, y, alpha = 1, align = 'left' } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = wm.palette.ink;
    ctx.font = wk.font('Noto Sans SC', 84 * u, '300'); ctx.letterSpacing = `${10 * u}px`; ctx.fillText(str, x, y);
    ctx.fillStyle = wm.palette.accent; ctx.fillRect(align === 'left' ? x : x - 60 * u, y + 24 * u, 60 * u, 5 * u);
    ctx.fillStyle = wm.palette.line; ctx.font = wk.font('Inter', 22 * u, '500'); ctx.letterSpacing = `${6 * u}px`; ctx.fillText(sub, x, y + 74 * u);
    ctx.restore();
  };
})();
