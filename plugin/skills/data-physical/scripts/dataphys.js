/* 实体数据积木 —— 挂在 wk.dp 下。依赖 wk.three。
 * 把数据做成桌上的实物：木底板上印着刻度和标签，一根根亚克力或木块柱子按数值升起，
 * 柔和的窗光、清楚的投影；数值写在小纸签上。数据一律是示意，画面标「示意」。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const dp = (wk.dp = {});

  dp.palette = { bg: '#E8E2D8', bg2: '#CFC5B6', desk: '#C9B79C', wood: '#C99A62', wood2: '#A87440', acrylic: '#5FA8E0', acrylic2: '#2F7FC4', peak: '#F2A03D', paper: '#FFFDF6', ink: '#2B2A28', grid: '#8A7A66' };

  /** 木纹画布（可平铺）。 */
  dp.woodArt = function ({ w = 1024, h = 256, seed = 1, color = dp.palette.wood, dark = dp.palette.wood2 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = wk.rng(seed), n = wk.noise(seed);
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const a = 0.08 + 0.12 * Math.abs(n.fbm2(y * 0.02, 0.5, 3));
      g.strokeStyle = `rgba(90,50,20,${a})`; g.lineWidth = 1 + r() * 1.5;
      g.beginPath(); for (let x = 0; x <= w; x += 16) { const yy = y + 4 * n.fbm2(x * 0.004, y * 0.03, 2); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
    }
    void dark;
    return c;
  };

  /**
   * 底板：w×d 的木板，正面印刻度线与标签（labels 是每根柱子的名字）。返回网格。
   * 柱子中心的 x 坐标见 dp.slots(n, w)。
   */
  dp.board = function (parent, w, d, labels, { title = '' } = {}) {
    const T = TH.lib(), P = dp.palette;
    const top = document.createElement('canvas'); top.width = 2048; top.height = Math.round((2048 * d) / w);
    const g = top.getContext('2d');
    g.drawImage(dp.woodArt({ w: 2048, h: top.height, seed: 130 }), 0, 0);
    const xs = dp.slots(labels.length, w).map((x) => ((x + w / 2) / w) * top.width);
    g.fillStyle = 'rgba(43,42,40,0.85)'; g.font = wk.font('Noto Sans SC', top.height * 0.072, '700'); g.textAlign = 'center'; g.textBaseline = 'middle';
    labels.forEach((l, i) => g.fillText(l, xs[i], top.height * 0.82));
    g.strokeStyle = 'rgba(43,42,40,0.5)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(top.width * 0.03, top.height * 0.68); g.lineTo(top.width * 0.97, top.height * 0.68); g.stroke();
    if (title) { g.textAlign = 'left'; g.font = wk.font('Noto Sans SC', top.height * 0.07, '500'); g.fillStyle = 'rgba(43,42,40,0.7)'; g.fillText(title, top.width * 0.03, top.height * 0.12); }
    const side = TH.matte(P.wood2, { roughness: 0.8 }), topMat = new T.MeshStandardMaterial({ map: TH.texture(top), roughness: 0.75 });
    const m = TH.mesh(parent, TH.roundedBox(w, 0.4, d, 0.06, 2), [side, side, topMat, side, side, side], [0, 0.2, 0]);
    return m;
  };
  /** n 根柱子在宽 w 的底板上的中心 x。 */
  dp.slots = function (n, w) { const pad = w * 0.06, step = (w - 2 * pad) / n; return Array.from({ length: n }, (_, i) => -w / 2 + pad + step * (i + 0.5)); };

  /** 柱子：亚克力（半透明、清漆）或木块。原点在底面中心，用 scale.y 控制高度（几何高度 1）。 */
  dp.column = function (parent, w, d, { color = dp.palette.acrylic, kind = 'acrylic' } = {}) {
    const T = TH.lib(), geo = TH.roundedBox(w, 1, d, Math.min(0.06, w / 4), 2); geo.translate(0, 0.5, 0);
    const mat = kind === 'acrylic'
      ? new T.MeshPhysicalMaterial({ color, roughness: 0.15, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.82 })
      : new T.MeshStandardMaterial({ map: TH.texture(dp.woodArt({ w: 256, h: 512, seed: 7, color })), roughness: 0.7 });
    const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  /** 纸签：从 3D 点拉一根细线到一张带阴影的小纸签（2D）。 */
  dp.tag = function (ctx, s, p, value, unit, { alpha = 1, dx = 90, dy = -80, accent = dp.palette.peak } = {}) {
    if (alpha <= 0) return;
    const u = s.u, x = p.x + dx * u, y = p.y + dy * u;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = dp.palette.ink; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y); ctx.stroke();
    ctx.font = wk.font('Inter', 44 * u, '800');
    const tw = ctx.measureText(value).width, w = tw + 120 * u, h = 84 * u;
    ctx.shadowColor = 'rgba(60,40,20,0.3)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 6 * u;
    ctx.fillStyle = dp.palette.paper; ctx.fillRect(x, y - h / 2, w, h);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = accent; ctx.fillRect(x, y - h / 2, 8 * u, h);
    ctx.fillStyle = dp.palette.ink; ctx.textBaseline = 'middle'; ctx.fillText(value, x + 26 * u, y);
    ctx.font = wk.font('Noto Sans SC', 22 * u, '600'); ctx.fillStyle = dp.palette.grid; ctx.fillText(unit, x + 34 * u + tw, y + 6 * u);
    ctx.restore();
  };

  /** 背景：暖灰渐变。 */
  dp.backdrop = function (ctx, s) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, dp.palette.bg); g.addColorStop(1, dp.palette.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 标题与「示意」角标。 */
  dp.title = function (ctx, s, str, sub, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.fillStyle = dp.palette.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = wk.font('Noto Sans SC', 76 * u, '800'); ctx.fillText(str, x, y);
    ctx.font = wk.font('Inter', 24 * u, '600'); ctx.letterSpacing = `${4 * u}px`; ctx.fillStyle = dp.palette.grid; ctx.fillText(sub, x, y + 50 * u);
    ctx.restore();
  };
  dp.sample = function (ctx, s, { alpha = 1 } = {}) {
    const u = s.u;
    ctx.save(); ctx.globalAlpha = alpha * 0.85; ctx.font = wk.font('Noto Sans SC', 22 * u, '700');
    const x = s.W - 40 * u, y = 40 * u, w = ctx.measureText('数据为示意').width + 28 * u;
    ctx.fillStyle = 'rgba(255,253,246,0.8)'; ctx.fillRect(x - w, y, w, 40 * u);
    ctx.fillStyle = dp.palette.ink; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('数据为示意', x - 14 * u, y + 20 * u);
    ctx.restore();
  };
})();
