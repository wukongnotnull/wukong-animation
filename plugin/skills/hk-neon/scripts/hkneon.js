/* 90 年代港片霓虹积木 —— 挂在 wk.hk 下。依赖 wk.three、wk.c2d、wk.post。
 * 夜里的窄街：两侧楼上横竖挂满霓虹招牌，湿地面映着倒影；画面偏青绿、亮部偏品红，
 * 光会晕开，动的东西拖着残影（抽帧叠印），颗粒粗。招牌文字一律是通用词，不出现真实店名。
 */
(function () {
  'use strict';
  const TH = wk.three, C = wk.c2d;
  const hk = (wk.hk = {});

  hk.palette = { sky: '#061417', wall: '#1C2626', wall2: '#2A2A30', ground: '#0B1112', pink: '#FF3D8B', cyan: '#3DF2FF', green: '#5BFF7A', orange: '#FF9A3D', red: '#FF3B30', yellow: '#FFE45C', white: '#FFF4F8', taxi: '#D6262E' };

  /**
   * 霓虹招牌画布：深色底板 + 发光的字（先画一层宽的模糊光，再画灯管本身和白色芯）。
   * vertical 为 true 时竖排。
   */
  hk.signArt = function (text, { color = hk.palette.pink, vertical = false, size = 160, board = '#140A10', frame = true } = {}) {
    const n = [...text].length, pad = size * 0.35;
    const w = vertical ? size + pad * 2 : n * size + pad * 2, h = vertical ? n * size + pad * 2 : size + pad * 2;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = board; g.fillRect(0, 0, w, h);
    if (frame) { g.strokeStyle = color; g.lineWidth = size * 0.05; g.shadowColor = color; g.shadowBlur = size * 0.25; g.strokeRect(pad * 0.4, pad * 0.4, w - pad * 0.8, h - pad * 0.8); }
    g.font = wk.font('Noto Sans SC', size * 0.82, '900'); g.textAlign = 'center'; g.textBaseline = 'middle';
    const at = (i) => (vertical ? [w / 2, pad + size * (i + 0.5)] : [pad + size * (i + 0.5), h / 2]);
    [...text].forEach((ch, i) => {
      const [x, y] = at(i);
      g.shadowColor = color; g.shadowBlur = size * 0.35; g.fillStyle = color; g.fillText(ch, x, y);
      g.shadowBlur = size * 0.1; g.fillText(ch, x, y);
      g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = wk.font('Noto Sans SC', size * 0.8, '900'); g.fillText(ch, x, y);
      g.font = wk.font('Noto Sans SC', size * 0.82, '900');
    });
    return c;
  };

  /** 招牌网格：不受光照（自发光），带一个更大的叠加光晕面。返回 { group, mat, halo } 以便逐帧调亮度。 */
  hk.sign = function (parent, canvas, height, pos, { rotY = 0, color = hk.palette.pink } = {}) {
    const T = TH.lib(), w = (height * canvas.width) / canvas.height, g = new T.Group();
    const mat = new T.MeshBasicMaterial({ map: TH.texture(canvas), transparent: true });
    g.add(new T.Mesh(new T.PlaneGeometry(w, height), mat));
    const halo = new T.Mesh(new T.PlaneGeometry(w * 1.6, height * 1.6), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.z = -0.02; g.add(halo);
    g.position.set(...pos); g.rotation.y = rotY;
    parent.add(g);
    return { group: g, mat, halo };
  };

  /** 楼面：一面墙，带一格格昏暗的窗（画布贴图）。 */
  hk.facadeArt = function ({ w = 512, h = 1024, seed = 1 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = wk.rng(seed);
    g.fillStyle = hk.palette.wall; g.fillRect(0, 0, w, h);
    for (let y = 20; y < h - 20; y += 64) for (let x = 16; x < w - 16; x += 56) {
      const lit = r(), col = lit > 0.86 ? `rgba(255,${180 + Math.floor(r() * 60)},140,0.8)` : lit > 0.7 ? 'rgba(120,200,190,0.45)' : 'rgba(10,14,16,0.9)';
      g.fillStyle = col; g.fillRect(x, y, 40, 44);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y + 40, 40, 4);
    }
    return c;
  };

  /** 抽帧叠印：draw(t') 画一帧；按 n 个更早的时刻依次叠上，越新越实。 */
  hk.smear = function (ctx, s, t, draw, { n = 3, dt = 0.05 } = {}) {
    const W = s.W, H = s.H, L = (hk._smear ||= {})[`${W}x${H}`] ||= C.offscreen(W, H);
    for (let i = n; i >= 0; i--) {
      draw(L.ctx, t - i * dt);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = i === n ? 1 : 0.55; ctx.drawImage(L.canvas, 0, 0); ctx.restore();
    }
  };

  /** 港片调色：暗部偏青绿、亮部偏品红，光晕，颗粒，暗角。 */
  hk.grade = function (ctx, s, { bloom = 0.55, grain = 0.35 } = {}) {
    const W = s.W, H = s.H;
    const L = hk._bloom || (hk._bloom = {});
    const key = `${W}x${H}`;
    L[key] ||= C.offscreen(W, H);
    const b = L[key];
    b.ctx.setTransform(1, 0, 0, 1, 0, 0); b.ctx.globalCompositeOperation = 'copy'; b.ctx.filter = `blur(${(16 * s.u).toFixed(1)}px) brightness(1.2)`; b.ctx.drawImage(ctx.canvas, 0, 0); b.ctx.filter = 'none'; b.ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = bloom; ctx.drawImage(b.canvas, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(20,120,100,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(60,0,40,0.18)'; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    wk.post.tone(ctx, s, { contrast: 1.12, saturate: 1.15 });
    wk.post.grain(ctx, s, { amount: grain, size: 1.6 });
    wk.post.vignette(ctx, s, { amount: 0.55 });
  };

  /** 手写感的霓虹片名：粗描边发光的字。 */
  hk.title = function (ctx, s, str, sub, { x, y, alpha = 1, color = hk.palette.pink } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = wk.font('Noto Sans SC', 132 * u, '900'); ctx.letterSpacing = `${16 * u}px`;
    ctx.shadowColor = color; ctx.shadowBlur = 40 * u; ctx.lineWidth = 6 * u; ctx.strokeStyle = color; ctx.strokeText(str, x, y);
    ctx.shadowBlur = 12 * u; ctx.strokeText(str, x, y);
    ctx.shadowBlur = 0; ctx.lineWidth = 2 * u; ctx.strokeStyle = hk.palette.white; ctx.strokeText(str, x, y);
    ctx.font = wk.font('Inter', 26 * u, '800'); ctx.letterSpacing = `${10 * u}px`; ctx.fillStyle = hk.palette.cyan; ctx.shadowColor = hk.palette.cyan; ctx.shadowBlur = 14 * u;
    ctx.fillText(sub, x, y + 110 * u);
    ctx.restore();
  };
})();
