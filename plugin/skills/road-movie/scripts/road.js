/* 公路片积木 —— 挂在 wk.road 下。依赖 wk.three、wk.c2d、wk.post。
 * 一条笔直的沙漠公路伸向地平线：黄昏的低太阳、远处的台地剪影、一根根掠过的电线杆，
 * 老式汽车沿路开、扬起尘土；画面暖、略褪色、宽银幕、颗粒。车不动、世界往后走。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const road = (wk.road = {});

  road.palette = { sky0: '#2E3A6B', sky1: '#E8835A', sky2: '#FFD39A', sun: '#FFE7B0', sand: '#C98E5C', sand2: '#A86E44', mesa: '#6E3E3A', asphalt: '#3A3436', line: '#F4D06F', pole: '#3B2A22', car: '#5DA8A0', chrome: '#D8D2C8', dust: '#E8C49A', ink: '#FFF2DC' };

  /** 天空：三段渐变 + 低太阳与光晕（2D，3D 之前画）。sun 是太阳的画面坐标。 */
  road.sky = function (ctx, s, sun) {
    const P = road.palette, g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, P.sky0); g.addColorStop(0.5, P.sky1); g.addColorStop(0.62, P.sky2); g.addColorStop(1, P.sky2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
    const r = 70 * s.u, halo = ctx.createRadialGradient(sun.x, sun.y, r * 0.6, sun.x, sun.y, r * 7);
    halo.addColorStop(0, 'rgba(255,230,170,0.75)'); halo.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, s.W, s.H);
    ctx.fillStyle = P.sun; ctx.beginPath(); ctx.arc(sun.x, sun.y, r, 0, Math.PI * 2); ctx.fill();
  };

  /** 地面与公路：沙地大平面 + 柏油路面 + 中线（中线贴图随 offset 滚动）。返回 { lineTex }。 */
  road.ground = function (parent, { width = 7, length = 600 } = {}) {
    const T = TH.lib(), P = road.palette;
    TH.mesh(parent, new T.PlaneGeometry(2000, 2000), TH.matte(P.sand, { roughness: 1, bump: TH.noise({ seed: 54, scale: 40, octaves: 3 }), bumpScale: 0.6 }), [0, -0.01, 0], [-90, 0, 0]);
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = P.asphalt; g.fillRect(0, 0, 64, 256); g.fillStyle = P.line; g.fillRect(28, 0, 8, 128);
    g.fillStyle = 'rgba(240,230,210,0.8)'; g.fillRect(2, 0, 3, 256); g.fillRect(59, 0, 3, 256);
    const tex = TH.texture(c, { repeat: [1, length / 8] });
    TH.mesh(parent, new T.PlaneGeometry(width, length), new T.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), [0, 0.02, -length / 2 + 40], [-90, 0, 0]);
    return { lineTex: tex, length };
  };

  /** 台地剪影：远处一排平顶山（低多边形挤出）。 */
  road.mesas = function (parent, { seed = 54, z = -320, n = 7 } = {}) {
    const T = TH.lib(), rng = wk.rng(seed), mat = TH.matte(road.palette.mesa, { roughness: 1, flat: true });
    for (let i = 0; i < n; i++) {
      const w = 30 + rng() * 60, h = 12 + rng() * 26, x = -260 + i * 85 + (rng() - 0.5) * 30, top = w * (0.4 + rng() * 0.3);
      const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-top / 2, h); sh.lineTo(top / 2, h * (0.95 + rng() * 0.1)); sh.lineTo(w / 2, 0); sh.closePath();
      const m = TH.mesh(parent, new T.ExtrudeGeometry(sh, { depth: 20, bevelEnabled: false }), mat, [x, 0, z - rng() * 60]);
      m.castShadow = false;
    }
  };

  /** 电线杆一排（每根带横担和三根线），返回组；用 road.scroll 让它们往后走。 */
  road.poles = function (parent, { n = 14, gap = 22, x = -5.5 } = {}) {
    const T = TH.lib(), P = road.palette, g = new T.Group(), m = TH.matte(P.pole, { roughness: 0.9 });
    for (let i = 0; i < n; i++) {
      const p = new T.Group(); p.position.set(x, 0, -i * gap); g.add(p);
      TH.mesh(p, new T.CylinderGeometry(0.12, 0.16, 8, 8), m, [0, 4, 0]);
      TH.mesh(p, new T.BoxGeometry(2.4, 0.14, 0.14), m, [0, 7.4, 0]);
    }
    g.userData = { n, gap };
    parent.add(g);
    return g;
  };
  /** 往后走：offset 是已走过的距离；杆子按间距循环。电线画在 2D 层里会更便宜，这里每帧重建三根线。 */
  road.scroll = function (poles, offset) {
    const { n, gap } = poles.userData, span = n * gap;
    poles.children.forEach((p, i) => { p.position.z = ((((-i * gap + offset) % span) + span) % span) - span + 30; });
  };
  /** 电线（2D）：把相邻电线杆横担端点投影到画面上，用下垂的曲线连起来。 */
  road.wires = function (ctx, s, cam, poles) {
    const pts = poles.children.map((p) => p.position.z).sort((a, b) => b - a), x = poles.children[0].position.x;
    ctx.save(); ctx.strokeStyle = 'rgba(40,25,20,0.7)'; ctx.lineWidth = 1.4 * s.u;
    for (const dx of [-1.1, 0, 1.1]) {
      ctx.beginPath();
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i] > 25) continue;
        const a = TH.project(cam, [x + dx, 7.5, pts[i]], s), b = TH.project(cam, [x + dx, 7.5, pts[i + 1]], s), m = TH.project(cam, [x + dx, 6.9, (pts[i] + pts[i + 1]) / 2], s);
        if (!a.visible || !b.visible) continue;
        ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(2 * m.x - (a.x + b.x) / 2, 2 * m.y - (a.y + b.y) / 2, b.x, b.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  /** 老式汽车：长车身、圆角车顶、镀铬保险杠、四个轮子（wheels 可转）。车头朝 -z。 */
  road.car = function (parent) {
    const T = TH.lib(), P = road.palette, g = new T.Group(), paint = TH.matte(P.car, { roughness: 0.35, metalness: 0.3 }), chrome = TH.matte(P.chrome, { roughness: 0.2, metalness: 0.9 });
    TH.mesh(g, TH.roundedBox(1.9, 0.6, 4.6, 0.18, 3), paint, [0, 0.62, 0]);
    TH.mesh(g, TH.roundedBox(1.6, 0.55, 2.2, 0.25, 3), paint, [0, 1.15, 0.3]);
    TH.mesh(g, TH.roundedBox(1.62, 0.4, 2.0, 0.2, 3), TH.matte('#2A2E36', { roughness: 0.1 }), [0, 1.18, 0.3]);
    for (const z of [-2.35, 2.35]) TH.mesh(g, TH.roundedBox(1.95, 0.16, 0.14, 0.06, 2), chrome, [0, 0.42, z]);
    for (const x of [-0.65, 0.65]) TH.mesh(g, new T.CircleGeometry(0.13, 16), new T.MeshBasicMaterial({ color: '#FFF2CC' }), [x, 0.68, -2.31], [0, 180, 0]);
    for (const x of [-0.7, 0.7]) TH.mesh(g, new T.BoxGeometry(0.3, 0.12, 0.05), new T.MeshBasicMaterial({ color: '#FF4A30' }), [x, 0.7, 2.31]);
    const wheels = [];
    for (const [x, z] of [[-0.95, -1.5], [0.95, -1.5], [-0.95, 1.5], [0.95, 1.5]]) { const w = TH.mesh(g, new T.CylinderGeometry(0.36, 0.36, 0.26, 14), TH.matte('#1C1A1A'), [x, 0.36, z], [0, 0, 90]); wheels.push(w); }
    parent.add(g);
    return { group: g, wheels };
  };

  /** 尘土：车后一串扩散的半透明圆（2D，按时间确定）。p 是车尾画面坐标。 */
  road.dust = function (ctx, s, p, t, { n = 16, alpha = 0.35 } = {}) {
    ctx.save();
    for (let i = 0; i < n; i++) {
      const k = (t * 1.6 + i / n) % 1, r = wk.rng(i * 31 + 7), dx = (r() - 0.5) * 140 * s.u * k, dy = -40 * s.u * k;
      ctx.globalAlpha = alpha * (1 - k) * (0.5 + 0.5 * r());
      ctx.fillStyle = road.palette.dust; ctx.beginPath(); ctx.arc(p.x + dx, p.y + dy, (10 + 60 * k) * s.u, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /** 公路片调色：暖、褪色、颗粒、暗角、宽银幕。 */
  road.grade = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'faded', amount: 0.55, contrast: 1.06 });
    wk.post.grain(ctx, s, { amount: 0.28, size: 1.5 });
    wk.post.vignette(ctx, s, { amount: 0.5 });
    if (s.orientation !== 'portrait') wk.post.matte(ctx, s, { ratio: 2.39 });
  };

  /** 片名：粗斜体的英文 + 中文，奶油色，带一点阴影。 */
  road.title = function (ctx, s, str, sub, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = road.palette.ink;
    ctx.shadowColor = 'rgba(60,20,10,0.5)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 4 * u;
    ctx.font = `italic ${wk.font('Inter', 120 * u, '900')}`; ctx.letterSpacing = `${4 * u}px`; ctx.fillText(str, x, y);
    ctx.font = wk.font('Noto Sans SC', 34 * u, '700'); ctx.letterSpacing = `${14 * u}px`; ctx.fillText(sub, x + 8 * u, y + 64 * u);
    ctx.restore();
  };
})();
