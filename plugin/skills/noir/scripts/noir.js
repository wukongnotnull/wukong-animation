/* 黑色电影积木 —— 挂在 wk.noir 下。依赖 wk.three、wk.c2d、wk.post。
 * 雨夜、硬光、大块的黑：路灯一束光锥、百叶窗把光切成一条条影子、湿地面反着光；
 * 人物多半是剪影，帽檐压低；最后整幅转黑白、提对比、加颗粒和暗角。
 */
(function () {
  'use strict';
  const TH = wk.three, C = wk.c2d;
  const noir = (wk.noir = {});

  noir.palette = { black: '#050505', wall: '#5A5550', brick: '#6E625A', mortar: '#3A3632', ground: '#1E1E20', lamp: '#FFF2D0', window: '#FFE9B8', coat: '#161616', white: '#F2F0EA', gray: '#8A8680' };

  /** 砖墙贴图（灰度，作颜色和凹凸用）。 */
  noir.brickArt = function ({ w = 1024, h = 1024, seed = 48 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = wk.rng(seed), bw = 128, bh = 48;
    g.fillStyle = noir.palette.mortar; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < w; x += bw) {
      const v = 90 + Math.floor(r() * 50);
      g.fillStyle = `rgb(${v},${v - 8},${v - 14})`; g.fillRect(x + 4, y + 4, bw - 8, bh - 8);
    }
    return c;
  };

  /** 雨：2D 斜线，每帧随帧号重新撒（同一帧结果固定），近处的雨亮一点。 */
  noir.rain = function (ctx, s, { count = 260, angle = 0.18, alpha = 0.35, seed = 48 } = {}) {
    const r = wk.rng((seed * 7919 + s.frame * 2654435761) >>> 0), u = s.u;
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const x = r() * s.W * 1.2 - s.W * 0.1, y = r() * s.H, near = r(), len = (30 + near * 70) * u;
      ctx.strokeStyle = `rgba(230,230,235,${alpha * (0.35 + near * 0.65)})`; ctx.lineWidth = (0.8 + near * 1.6) * u;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(angle) * len, y + Math.cos(angle) * len); ctx.stroke();
    }
    ctx.restore();
  };

  /** 路灯：灯杆 + 灯罩 + 向下的聚光灯 + 半透明光锥。返回 { group, light, cone }。 */
  noir.lamp = function (parent, pos, { height = 5.5, intensity = 300 } = {}) {
    const T = TH.lib(), g = new T.Group(), P = noir.palette;
    g.position.set(...pos); parent.add(g);
    const metal = TH.matte('#2A2A2A', { roughness: 0.5, metalness: 0.6 });
    TH.mesh(g, new T.CylinderGeometry(0.07, 0.1, height, 10), metal, [0, height / 2, 0]);
    TH.mesh(g, new T.CylinderGeometry(0.04, 0.04, 0.9, 8), metal, [0.4, height - 0.1, 0], [0, 0, 90]);
    TH.mesh(g, new T.ConeGeometry(0.42, 0.36, 16, 1, true), metal, [0.85, height - 0.2, 0]);
    TH.mesh(g, new T.SphereGeometry(0.14, 12, 8), new T.MeshBasicMaterial({ color: P.lamp }), [0.85, height - 0.32, 0]);
    const light = new T.SpotLight(P.lamp, intensity, 22, 0.55, 0.4, 1.2);
    light.position.set(0.85, height - 0.35, 0); light.target.position.set(0.85, 0, 0);
    light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.0008;
    g.add(light, light.target);
    const cg = new T.ConeGeometry(Math.tan(0.55) * (height - 0.35), height - 0.35, 32, 1, true); cg.translate(0, -(height - 0.35) / 2, 0);
    const cone = new T.Mesh(cg, new T.MeshBasicMaterial({ color: P.lamp, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    cone.position.set(0.85, height - 0.35, 0); g.add(cone);
    return { group: g, light, cone };
  };

  /** 百叶窗：窗框 + n 片叶片（叶片角度可调）+ 窗后的聚光灯，把光切成条纹投到外面。 */
  noir.blinds = function (parent, pos, { w = 2.2, h = 2.4, n = 12, dir = [0, -0.6, 1], intensity = 160 } = {}) {
    const T = TH.lib(), g = new T.Group(), P = noir.palette;
    g.position.set(...pos); parent.add(g);
    const slatMat = TH.matte('#9A958C', { roughness: 0.6 }), slats = [];
    for (let i = 0; i < n; i++) { const sl = TH.mesh(g, new T.BoxGeometry(w, 0.02, 0.16), slatMat, [0, h / 2 - (i + 0.5) * (h / n), 0]); slats.push(sl); }
    const glow = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: P.window })); glow.position.set(0, 0, -0.04); g.add(glow);
    const light = new T.SpotLight(P.window, intensity, 30, 0.5, 0.15, 1.2);
    light.position.set(0, 0, -1.6); light.target.position.set(dir[0] * 8, dir[1] * 8, dir[2] * 8);
    light.castShadow = true; light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -0.0005;
    g.add(light, light.target);
    return { group: g, slats, light, setOpen(k) { slats.forEach((sl) => { sl.rotation.x = (1 - k) * 1.35 + 0.1; }); } };
  };

  /** 人物剪影：风衣、肩、头、礼帽。原点在脚下，面向 +z。 */
  noir.figure = function (parent) {
    const T = TH.lib(), g = new T.Group(), m = TH.matte(noir.palette.coat, { roughness: 0.7 });
    for (const x of [-0.12, 0.12]) TH.mesh(g, new T.CylinderGeometry(0.07, 0.08, 0.8, 10), m, [x, 0.4, 0]);
    TH.mesh(g, new T.CylinderGeometry(0.26, 0.42, 1.1, 18), m, [0, 1.25, 0]);
    TH.mesh(g, new T.SphereGeometry(0.3, 18, 12), m, [0, 1.8, 0]).scale.set(1.25, 0.5, 0.9);
    TH.mesh(g, new T.SphereGeometry(0.15, 16, 12), m, [0, 2.05, 0.02]);
    const hat = new T.Group(); hat.position.set(0, 2.16, 0); g.add(hat);
    TH.mesh(hat, new T.CylinderGeometry(0.34, 0.34, 0.025, 28), m, [0, 0, 0]);
    TH.mesh(hat, new T.CylinderGeometry(0.15, 0.17, 0.2, 20), m, [0, 0.1, 0]);
    hat.rotation.x = 0.12;
    parent.add(g);
    return { group: g, hat };
  };

  /** 逆光雾：在巷子尽头画一团亮雾（3D 之前画在底上，从没有遮挡的远处透出来）。 */
  noir.haze = function (ctx, s, p, { r = 0.45, alpha = 0.55 } = {}) {
    const R = Math.max(s.W, s.H) * r, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
    g.addColorStop(0, `rgba(235,235,240,${alpha})`); g.addColorStop(0.35, `rgba(150,150,160,${alpha * 0.35})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 黑白后期：转黑白、提对比、颗粒、暗角。 */
  noir.grade = function (ctx, s, { contrast = 1.35, grain = 0.32, vignette = 0.6 } = {}) {
    wk.post.tone(ctx, s, { mode: 'mono', contrast });
    wk.post.grain(ctx, s, { amount: grain, size: 1.4 });
    wk.post.vignette(ctx, s, { amount: vignette });
  };

  /** 片名：白色宽字距粗体，上下两道细线。 */
  noir.title = function (ctx, s, str, sub, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.fillStyle = noir.palette.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = wk.font('Noto Sans SC', 120 * u, '900'); ctx.letterSpacing = `${40 * u}px`; ctx.fillText(str, x + 20 * u, y);
    ctx.fillRect(x - 220 * u, y - 100 * u, 440 * u, 2 * u); ctx.fillRect(x - 220 * u, y + 90 * u, 440 * u, 2 * u);
    ctx.font = wk.font('Inter', 24 * u, '700'); ctx.letterSpacing = `${14 * u}px`; ctx.fillText(sub, x + 7 * u, y + 130 * u);
    ctx.restore();
  };
  void C;
})();
