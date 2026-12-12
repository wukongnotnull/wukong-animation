/* 等距绘本积木 —— 挂在 wk.ibook 下。依赖 wk.three、wk.c2d。
 * 一间切开的小房间放在等距视角里：物件圆润、暖色卡通明暗、外轮廓一圈墨线（法线外扩的背面壳），
 * 最后整幅叠一层纸纹，像绘本里的一页。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const ib = (wk.ibook = {});

  ib.palette = {
    paper: '#F6EEDC', ink: '#3A2A22', floor: '#E7C79A', wallL: '#F3D9B5', wallR: '#EBCB9F', rug: '#D86F5A', rug2: '#F2B65A',
    wood: '#B97A4E', wood2: '#8E5A3A', shade: '#F6C453', bear: '#C8875A', bear2: '#F1D2AE', book1: '#5D8FC9', book2: '#7DB37A', book3: '#E08A6B',
    dusk: '#F4A779', night: '#2C3A66', star: '#FFF3C4', glow: '#FFD48A',
  };

  const inks = new Map();
  /** 墨线材质：背面渲染，顶点沿法线外扩 thick（世界单位）。 */
  ib.inkMaterial = function (thick = 0.035) {
    if (inks.has(thick)) return inks.get(thick);
    const T = TH.lib(), m = new T.MeshBasicMaterial({ color: ib.palette.ink, side: T.BackSide });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${thick.toFixed(4)};`); };
    m.customProgramCacheKey = () => `ibook-ink-${thick}`;
    inks.set(thick, m);
    return m;
  };

  /** 给网格加一圈墨线（几何体要有平滑法线：圆角盒、球、圆柱都可以）。 */
  ib.outline = function (mesh, thick) {
    const T = TH.lib(), o = new T.Mesh(mesh.geometry, ib.inkMaterial(thick));
    o.castShadow = false; o.receiveShadow = false;
    mesh.add(o);
    return mesh;
  };

  /** 建一个带墨线的物件：几何体 + 卡通色，放到 pos。 */
  ib.thing = function (parent, geometry, color, pos = [0, 0, 0], rot = [0, 0, 0], thick) {
    return ib.outline(TH.mesh(parent, geometry, TH.toon(color, { steps: 3 }), pos, rot), thick);
  };

  /** 圆角块（最常用）。 */
  ib.block = function (parent, w, h, d, color, pos, rot, r = 0.06) {
    return ib.thing(parent, TH.roundedBox(w, h, d, Math.min(r, w / 2, h / 2, d / 2), 3), color, pos, rot);
  };

  /** 切开的房间：地板 + 左右两面墙（厚度 0.3）。原点在地板中心。 */
  ib.room = function (parent, { w = 8, d = 8, h = 5 } = {}) {
    const P = ib.palette, T = TH.lib(), g = new T.Group();
    ib.block(g, w, 0.3, d, P.floor, [0, -0.15, 0]);
    const left = ib.block(g, 0.3, h, d, P.wallL, [-w / 2 + 0.15, h / 2, 0]);
    const right = ib.block(g, w, h, 0.3, P.wallR, [0, h / 2, -d / 2 + 0.15]);
    parent.add(g);
    return { group: g, left, right };
  };

  /** 小熊：圆身体、圆头、两只耳朵、浅色口鼻、两只手。坐姿，面向 +z。 */
  ib.bear = function (parent) {
    const P = ib.palette, T = TH.lib(), g = new T.Group(), sp = (r) => new T.SphereGeometry(r, 24, 16);
    const body = ib.thing(g, sp(0.62), P.bear, [0, 0.62, 0]); body.scale.set(1, 1.05, 0.9);
    ib.thing(g, sp(0.3), P.bear2, [0, 0.58, 0.42]).scale.set(1, 1.1, 0.4);
    const head = new T.Group(); head.position.set(0, 1.5, 0.05); g.add(head);
    ib.thing(head, sp(0.46), P.bear);
    for (const x of [-0.32, 0.32]) ib.thing(head, sp(0.15), P.bear, [x, 0.36, -0.02]);
    ib.thing(head, sp(0.17), P.bear2, [0, -0.08, 0.38]).scale.set(1.2, 0.9, 0.8);
    for (const x of [-0.16, 0.16]) TH.mesh(head, sp(0.045), new T.MeshBasicMaterial({ color: P.ink }), [x, 0.08, 0.42]);
    TH.mesh(head, sp(0.05), new T.MeshBasicMaterial({ color: P.ink }), [0, -0.02, 0.53]);
    const arms = [-1, 1].map((sd) => ib.thing(g, sp(0.18), P.bear, [sd * 0.46, 0.85, 0.42]));
    for (const x of [-0.32, 0.32]) ib.thing(g, sp(0.22), P.bear, [x, 0.18, 0.4]).scale.set(1, 0.8, 1.2);
    parent.add(g);
    return { group: g, head, arms };
  };

  /** 摊开的书：两页 + 一页可翻（page.rotation.z 从 0 到 π）。 */
  ib.book = function (parent, { w = 0.5, d = 0.62, color = ib.palette.book3 } = {}) {
    const T = TH.lib(), g = new T.Group();
    ib.block(g, w * 2 + 0.06, 0.05, d + 0.04, color, [0, 0, 0], [0, 0, 0], 0.02);
    for (const x of [-w / 2, w / 2]) TH.mesh(g, new T.BoxGeometry(w - 0.02, 0.03, d - 0.02), TH.toon('#FFFAF0'), [x, 0.04, 0]);
    const hinge = new T.Group(); hinge.position.set(0, 0.06, 0); g.add(hinge);
    TH.mesh(hinge, new T.BoxGeometry(w - 0.02, 0.01, d - 0.03), TH.toon('#FFF6E4'), [w / 2, 0, 0]);
    parent.add(g);
    return { group: g, hinge };
  };

  /** 纸纹：整幅以 multiply 叠一层纸张纹理，再把四角压一点暖色暗角。 */
  ib.paper = function (ctx, s, alpha = 0.55) {
    const tex = wk.c2d.paper(s.W, s.H, { color: ib.palette.paper, seed: 132, fibers: 260, grain: 0.07 });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = alpha;
    ctx.drawImage(tex, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const v = ctx.createRadialGradient(s.W / 2, s.H / 2, Math.min(s.W, s.H) * 0.35, s.W / 2, s.H / 2, Math.max(s.W, s.H) * 0.75);
    v.addColorStop(0, 'rgba(120,80,40,0)'); v.addColorStop(1, 'rgba(120,80,40,0.22)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, s.W, s.H);
    ctx.restore();
  };

  /** 背景：纸色底。 */
  ib.backdrop = function (ctx, s) { ctx.fillStyle = ib.palette.paper; ctx.fillRect(0, 0, s.W, s.H); };

  /** 手写感的字：墨色，略带一点倾斜。 */
  ib.text = function (ctx, str, { x, y, size, weight = '700', alpha = 1, family = 'ZCOOL XiaoWei', tilt = -0.02, color = ib.palette.ink, tracking = 0.08 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(tilt);
    ctx.font = wk.font(family, size, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${tracking * size}px`;
    ctx.fillStyle = color; ctx.fillText(str, 0, 0);
    ctx.restore();
  };
})();
