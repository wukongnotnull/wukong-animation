/* 等距视角积木 —— 挂在 wk.iso 下。依赖 wk.three。
 * 正交相机固定在等距角（方位 45°、仰角 35.264°），平行线永不汇聚；粉彩实色、
 * 三级卡通明暗、柔和投影；文字与引线画在 2D 层上，跟着 3D 点走。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const iso = (wk.iso = {});

  iso.palette = {
    bg: '#EEF1F6', bg2: '#DCE3EE', slab: '#F7F4EE', slabSide: '#C9D2E0', grass: '#A8D5A2', road: '#5E6A7E', line: '#F6F1E6',
    wall: '#FFF7EC', wall2: '#FFE3C9', roof: '#F26B5B', roof2: '#4F7CF7', roof3: '#F5B841', tree: '#55B37A', trunk: '#9B6B4E', water: '#7CC6F2',
    ink: '#24304A', accent: '#4F7CF7',
  };

  /** 背景：上浅下深的竖向渐变，加一圈很淡的地面光晕。 */
  iso.backdrop = function (ctx, s) {
    const P = iso.palette, g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
    const r = ctx.createRadialGradient(s.W / 2, s.H * 0.62, 0, s.W / 2, s.H * 0.62, Math.max(s.W, s.H) * 0.55);
    r.addColorStop(0, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 等距取景：zoom 越大越近（1 = 画面高度看到 viewHeight 个单位）；方位只在 45° 附近小幅摆动。 */
  iso.view = function (cam, s, { target = [0, 0, 0], viewHeight = 14, azimuth = 45 } = {}) {
    const vh = s.orientation === 'portrait' ? viewHeight * 1.9 : viewHeight;
    TH.orbit(cam, { target, radius: 60, azimuth, elevation: TH.ISO, viewHeight: vh });
  };

  /** 标准灯光：天光 + 左上主光投影。 */
  iso.lights = function (scene, area = 14) {
    return TH.lights(scene, { hemi: ['#FFFFFF', '#B9C4D8', 1.6], key: { color: '#FFF4E0', intensity: 2.2, pos: [-10, 22, 14], area, radius: 4, mapSize: 2048 } });
  };

  /** 底座：带厚度的圆角板，上面一层草地或地砖。 */
  iso.slab = function (parent, w, d, { top = iso.palette.slab, side = iso.palette.slabSide, h = 0.8 } = {}) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, TH.roundedBox(w, h, d, 0.18, 3), TH.toon(side), [0, -h / 2, 0]);
    TH.mesh(g, TH.roundedBox(w - 0.2, 0.12, d - 0.2, 0.05, 2), TH.toon(top), [0, 0.02, 0]);
    parent.add(g);
    return g;
  };

  /** 小房子：方盒墙体 + 两坡屋顶 + 门窗。原点在底面中心。 */
  iso.house = function (parent, { w = 2, d = 2, h = 1.6, wall = iso.palette.wall, roof = iso.palette.roof } = {}) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, TH.roundedBox(w, h, d, 0.06, 2), TH.toon(wall), [0, h / 2, 0]);
    const rh = w * 0.42, sh = new T.Shape();
    sh.moveTo(-w * 0.58, 0); sh.lineTo(w * 0.58, 0); sh.lineTo(0, rh); sh.closePath();
    const rg = new T.ExtrudeGeometry(sh, { depth: d * 1.1, bevelEnabled: false });
    rg.translate(0, 0, -d * 0.55);
    TH.mesh(g, rg, TH.toon(roof), [0, h, 0]);
    const win = TH.toon('#7FB2F0');
    for (const x of [-w * 0.25, w * 0.25]) TH.mesh(g, new T.BoxGeometry(w * 0.2, h * 0.24, 0.04), win, [x, h * 0.62, d / 2 + 0.02]);
    TH.mesh(g, new T.BoxGeometry(w * 0.22, h * 0.42, 0.04), TH.toon('#B06D4E'), [0, h * 0.21, d / 2 + 0.02]);
    parent.add(g);
    return g;
  };

  /** 树：树干 + 两层低多边形树冠。 */
  iso.tree = function (parent, { h = 1.4, color = iso.palette.tree, seed = 1 } = {}) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, new T.CylinderGeometry(0.08, 0.1, h * 0.4, 6), TH.toon(iso.palette.trunk), [0, h * 0.2, 0]);
    TH.mesh(g, TH.lowpoly(new T.IcosahedronGeometry(h * 0.38, 0), { seed, amount: 0.05 }), TH.toon(color), [0, h * 0.62, 0]);
    TH.mesh(g, TH.lowpoly(new T.IcosahedronGeometry(h * 0.26, 0), { seed: seed + 7, amount: 0.04 }), TH.toon(color), [0.05, h * 0.92, 0.03]);
    parent.add(g);
    return g;
  };

  /** 小车：车身、车顶、四个轮子。沿 +x 方向行驶。 */
  iso.car = function (parent, { color = iso.palette.roof2 } = {}) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, TH.roundedBox(1.2, 0.36, 0.62, 0.1, 2), TH.toon(color), [0, 0.3, 0]);
    TH.mesh(g, TH.roundedBox(0.66, 0.3, 0.56, 0.08, 2), TH.toon('#FFFFFF'), [-0.08, 0.6, 0]);
    const wheel = TH.toon('#2B3245'), wg = new T.CylinderGeometry(0.14, 0.14, 0.08, 10);
    for (const [x, z] of [[-0.36, 0.32], [0.36, 0.32], [-0.36, -0.32], [0.36, -0.32]]) TH.mesh(g, wg, wheel, [x, 0.14, z], [90, 0, 0]);
    parent.add(g);
    return g;
  };

  /** 弹出：0→1 带一点回弹，用于物件长出来。 */
  iso.pop = function (k) {
    if (k <= 0) return 0;
    if (k >= 1) return 1;
    const c = 1.70158, x = k - 1;
    return 1 + (c + 1) * x * x * x + c * x * x;
  };

  /** 文字。 */
  iso.text = function (ctx, str, { x, y, size, weight = '700', color = iso.palette.ink, align = 'center', family = 'Noto Sans SC', alpha = 1, tracking = 0 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.font = wk.font(family, size, weight);
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (tracking) ctx.letterSpacing = `${tracking * size}px`;
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  /** 标注：从 3D 点拉一根折线到白色圆角标签。side 为 1 向右、-1 向左。 */
  iso.callout = function (ctx, s, cam, p, label, { alpha = 1, side = 1, rise = 90, size = 34 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, a = TH.project(cam, p, s), P = iso.palette;
    const bx = a.x + side * 60 * u, by = a.y - rise * u;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5 * u;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bx, by); ctx.lineTo(bx + side * 30 * u, by); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(a.x, a.y, 6 * u, 0, Math.PI * 2); ctx.fill();
    ctx.font = wk.font('Noto Sans SC', size * u, '700');
    const tw = ctx.measureText(label).width, pw = tw + 36 * u, ph = size * 1.7 * u;
    const x0 = side > 0 ? bx + 30 * u : bx - 30 * u - pw;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(x0, by - ph / 2, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = P.ink; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(label, x0 + 18 * u, by + 1 * u);
    ctx.restore();
  };
})();
