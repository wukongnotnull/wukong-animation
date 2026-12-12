/* 毛毡积木 —— 挂在 wk.felt 下。依赖 wk.three。
 * 一层层剪出来的毛毡片：边缘圆钝、表面绒绒的（sheen 光泽 + 纤维凹凸），沿边一圈白色缝线；
 * 片与片前后错开，相机一动就有视差。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const felt = (wk.felt = {});

  felt.palette = {
    sky: '#9ED3E6', sky2: '#C7E8EF', sun: '#FFC44D', cloud: '#FFFFFF', hill1: '#8CC46A', hill2: '#5FA35A', hill3: '#3F7F4E', tree: '#2F6B45', trunk: '#8A5A3C',
    flower: '#F27C8E', flower2: '#FFD966', rain: '#5BA6D6', thread: '#FFF8EC', banner: '#E8664F', ink: '#3A2E2A',
  };

  /** 毛毡材质：完全哑光、绒面光泽（sheen）、纤维凹凸。 */
  felt.mat = function (color, { seed = 57 } = {}) {
    const T = TH.lib(), tex = TH.noise({ size: 256, seed, scale: 16, octaves: 3, fibers: 900, contrast: 1.1 });
    const c = new T.Color(color);
    return new T.MeshPhysicalMaterial({ color: c, roughness: 1, metalness: 0, sheen: 1, sheenRoughness: 0.6, sheenColor: c.clone().lerp(new T.Color('#FFFFFF'), 0.45), bumpMap: tex, bumpScale: 1.2 });
  };

  /** 剪出一片：二维形状拉成薄片，边缘倒圆。原点是形状自己的坐标原点。 */
  felt.piece = function (parent, shape, color, { depth = 0.12, z = 0, seed = 57 } = {}) {
    const T = TH.lib();
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 32 });
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.35, uv.getY(i) * 0.35);
    const m = TH.mesh(parent, geo, felt.mat(color, { seed }), [0, 0, z]);
    m.userData.shape = shape; m.userData.depth = depth;
    return m;
  };

  /** 缝线：沿形状外轮廓每隔 gap 放一小段线（压在毛毡片正面）。 */
  felt.stitches = function (piece, { color = felt.palette.thread, inset = 0.16, gap = 0.22, len = 0.11 } = {}) {
    const T = TH.lib(), shape = piece.userData.shape, pts = shape.getSpacedPoints(Math.max(8, Math.round(shape.getLength() / gap)));
    let cx = 0, cy = 0; pts.forEach((p) => { cx += p.x; cy += p.y; }); cx /= pts.length; cy /= pts.length;
    const geo = new T.CylinderGeometry(0.022, 0.022, len, 6), mat = TH.matte(color, { roughness: 0.9 }), g = new T.Group();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = cx - a.x, dy = cy - a.y, d = Math.hypot(dx, dy) || 1;
      const x = a.x + (dx / d) * inset, y = a.y + (dy / d) * inset, ang = Math.atan2(b.y - a.y, b.x - a.x);
      const m = new T.Mesh(geo, mat); m.position.set(x, y, piece.userData.depth + 0.08); m.rotation.z = ang - Math.PI / 2; g.add(m);
    }
    piece.add(g);
    return g;
  };

  /** 山丘形状：底边宽 w，顶高 h，peak 是顶点的横向位置比例。 */
  felt.hill = function (w, h, { peak = 0.5, base = -1 } = {}) {
    const T = TH.lib(), s = new T.Shape(), x0 = -w / 2, x1 = w / 2, px = x0 + w * peak;
    s.moveTo(x0, base); s.lineTo(x0, 0); s.bezierCurveTo(x0 + w * 0.15, h * 0.6, px - w * 0.2, h, px, h); s.bezierCurveTo(px + w * 0.2, h, x1 - w * 0.15, h * 0.6, x1, 0); s.lineTo(x1, base); s.closePath();
    return s;
  };
  /** 圆。 */
  felt.circle = function (r) { const T = TH.lib(), s = new T.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; };
  /** 云：底边平直、上面三个鼓包。 */
  felt.cloud = function (w = 3, h = 1.2) {
    const T = TH.lib(), s = new T.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0);
    s.bezierCurveTo(w / 2 + h * 0.4, 0, w / 2 + h * 0.3, h * 0.65, w * 0.3, h * 0.6);
    s.bezierCurveTo(w * 0.28, h * 1.05, w * 0.02, h * 1.15, -w * 0.02, h * 0.85);
    s.bezierCurveTo(-w * 0.12, h * 1.2, -w * 0.42, h * 1.0, -w * 0.36, h * 0.55);
    s.bezierCurveTo(-w / 2 - h * 0.3, h * 0.6, -w / 2 - h * 0.35, 0, -w / 2, 0);
    return s;
  };
  /** 花：五瓣。 */
  felt.flowerShape = function (r = 0.35) {
    const T = TH.lib(), s = new T.Shape();
    for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, rr = r * (0.62 + 0.38 * Math.abs(Math.cos(a * 2.5))); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    return s;
  };
  /** 雨滴形。 */
  felt.drop = function (r = 0.16) {
    const T = TH.lib(), s = new T.Shape();
    s.moveTo(0, r * 2.2); s.bezierCurveTo(r * 0.4, r * 1.2, r, r * 0.6, r, 0); s.absarc(0, 0, r, 0, Math.PI, true); s.bezierCurveTo(-r, r * 0.6, -r * 0.4, r * 1.2, 0, r * 2.2);
    return s;
  };

  /** 缝出来的字：白色填字 + 一圈虚线缝边。 */
  felt.text = function (ctx, str, { x, y, size, alpha = 1, color = felt.palette.thread, family = 'Noto Sans SC', weight = '900', tracking = 0.08 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${tracking * size}px`;
    ctx.shadowColor = 'rgba(40,20,10,0.35)'; ctx.shadowBlur = size * 0.1; ctx.shadowOffsetY = size * 0.05;
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.shadowColor = 'transparent'; ctx.setLineDash([size * 0.07, size * 0.06]); ctx.lineWidth = size * 0.025; ctx.strokeStyle = felt.palette.ink; ctx.globalAlpha = alpha * 0.5;
    ctx.strokeText(str, x, y);
    ctx.restore();
  };
})();
