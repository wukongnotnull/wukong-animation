/* 积木积木 —— 挂在 wk.brick 下。依赖 wk.three。
 * 塑料拼插积木：每块有凸点，边角一点点圆，表面光亮（清漆）；尺寸按凸点格算（1 格 = 1，
 * 一块砖高 1.2，薄板高 0.4）；积木从上方落下、"咔"地扣上，带一下回弹。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const br = (wk.brick = {});

  br.palette = {
    bg: '#FDF3DC', bg2: '#F7D9A8', base: '#4CAF50', white: '#F7F7F2', red: '#E03A2F', yellow: '#FFC928', blue: '#2C6BD6', sky: '#7EC8F0', gray: '#A9B0B8', dark: '#2D3138',
    orange: '#FF8A1F', flame: '#FFD34D', ink: '#2D3138',
  };
  br.H = 1.2; br.PLATE = 0.4;

  const mats = new Map();
  /** 塑料材质（按颜色缓存）：清漆、略带光泽。透明的火焰块用 glow。 */
  br.mat = function (color, { glow = false } = {}) {
    const key = color + glow;
    if (!mats.has(key)) {
      const T = TH.lib();
      mats.set(key, glow
        ? new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, transparent: true, opacity: 0.85, roughness: 0.3 })
        : new T.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
    }
    return mats.get(key);
  };

  let studGeo = null;
  /**
   * 一块砖：w×d 格、高 h（br.H 或 br.PLATE），顶上 w×d 个凸点。原点在底面中心。
   * @returns THREE.Group
   */
  br.brick = function (parent, w, d, color, { h = br.H, studs = true, glow = false } = {}) {
    const T = TH.lib(), g = new T.Group(), m = br.mat(color, { glow });
    TH.mesh(g, TH.roundedBox(w - 0.02, h, d - 0.02, 0.05, 2), m, [0, h / 2, 0]);
    if (studs) {
      studGeo = studGeo || new T.CylinderGeometry(0.3, 0.3, 0.18, 20);
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) TH.mesh(g, studGeo, m, [i - (w - 1) / 2, h + 0.09, j - (d - 1) / 2]);
    }
    parent.add(g);
    return g;
  };

  /** 圆砖：直径 w 格的圆柱，顶上一个凸点。 */
  br.round = function (parent, w, color, { h = br.H } = {}) {
    const T = TH.lib(), g = new T.Group(), m = br.mat(color);
    TH.mesh(g, new T.CylinderGeometry(w / 2 - 0.02, w / 2 - 0.02, h, 32), m, [0, h / 2, 0]);
    studGeo = studGeo || new T.CylinderGeometry(0.3, 0.3, 0.18, 20);
    TH.mesh(g, studGeo, m, [0, h + 0.09, 0]);
    parent.add(g);
    return g;
  };

  /** 锥形顶。 */
  br.cone = function (parent, w, h, color) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, new T.ConeGeometry(w / 2, h, 32), br.mat(color), [0, h / 2, 0]);
    parent.add(g);
    return g;
  };

  /** 底板：n×n 格的绿色薄板，凸点用实例化网格。 */
  br.baseplate = function (parent, n = 16, color = br.palette.base) {
    const T = TH.lib(), g = new T.Group(), m = br.mat(color);
    TH.mesh(g, TH.roundedBox(n, 0.3, n, 0.08, 2), m, [0, -0.15, 0]);
    const inst = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.3, 0.18, 16), m, n * n), M = new T.Matrix4();
    let k = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) inst.setMatrixAt(k++, M.makeTranslation(i - (n - 1) / 2, 0.09, j - (n - 1) / 2));
    inst.castShadow = inst.receiveShadow = true;
    g.add(inst);
    parent.add(g);
    return g;
  };

  /**
   * 扣上：k 0..1。前 70% 从 drop 高处落下（加速），后 30% 落地回弹一下；同时从一点倾斜摆正。
   * 直接改 obj 的 y（相对 rest）和旋转。k ≤ 0 时隐藏。
   */
  br.snap = function (obj, rest, k, { drop = 6, tilt = 0.25, seed = 1 } = {}) {
    obj.visible = k > 0;
    if (k <= 0) return;
    k = Math.min(1, k);
    const r = wk.rng(seed), sx = (r() - 0.5) * 2, sz = (r() - 0.5) * 2;
    let y;
    if (k < 0.7) { const a = k / 0.7; y = drop * (1 - a * a); } else { const b = (k - 0.7) / 0.3; y = 0.25 * Math.sin(b * Math.PI) * (1 - b); }
    const tk = Math.max(0, 1 - k / 0.75);
    obj.position.set(rest[0], rest[1] + y, rest[2]);
    obj.rotation.set(sx * tilt * tk, 0, sz * tilt * tk);
  };

  /** 背景：暖色竖向渐变。 */
  br.backdrop = function (ctx, s) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, br.palette.bg); g.addColorStop(1, br.palette.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 积木字：圆胖的粗体，红底白字的砖形标签。 */
  br.label = function (ctx, str, { x, y, size, alpha = 1, color = br.palette.red, text = '#FFFFFF', family = 'Noto Sans SC', weight = '900', tracking = 0.12 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.letterSpacing = `${tracking * size}px`;
    const w = ctx.measureText(str).width + size * 1.1, h = size * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2 + size * 0.12, w, h, size * 0.18); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, size * 0.18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    const n = Math.max(2, Math.round(w / (size * 0.9)));
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.ellipse(x - w / 2 + (w / n) * (i + 0.5), y - h / 2 - size * 0.06, size * 0.26, size * 0.1, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y + size * 0.04);
    ctx.restore();
  };
})();
