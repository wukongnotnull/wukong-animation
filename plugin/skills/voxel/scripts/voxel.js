/* 体素积木 —— 挂在 wk.vx 下。依赖 wk.three。
 * 世界由同样大小的立方体拼成：每格一种颜色、平面明暗、轻微的缝；
 * 东西一格一格落下来搭成，文字也能栅格化成体素。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const vx = (wk.vx = {});

  vx.palette = {
    sky0: '#8FD3FF', sky1: '#DFF4FF', sea: '#3BA7D9', sea2: '#2A86C2', sand: '#F2D98B', grass: '#6CC04A', grass2: '#58A83C', dirt: '#9C6B43', stone: '#9AA3AD',
    trunk: '#7B5434', leaf: '#3F9E3A', leaf2: '#55B848', wall: '#F4EEE2', roof: '#D9523E', light: '#FFE27A', cloud: '#FFFFFF', ink: '#1F3A5A', title: '#FFC93C',
  };
  // 序号：0 沙 1 草 2 深草 3 土 4 石 5 树干 6 叶 7 嫩叶 8 墙 9 屋顶 10 灯 11 云 12 片名
  vx.colors = (() => { const P = vx.palette; return [P.sand, P.grass, P.grass2, P.dirt, P.stone, P.trunk, P.leaf, P.leaf2, P.wall, P.roof, P.light, P.cloud, P.title]; })();

  /** 天空：竖向渐变。 */
  vx.sky = function (ctx, s) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, vx.palette.sky0); g.addColorStop(1, vx.palette.sky1);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 圆形小岛：半径 r 格，中间高、边缘是沙滩，底下几层土和石。返回格子 [x, y, z, 颜色]。 */
  vx.island = function ({ r = 9, seed = 1, height = 3 } = {}) {
    const n = wk.noise(seed), rng = wk.rng(seed), cells = [];
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
      const d = Math.hypot(x, z) / r + 0.18 * n.fbm2(x * 0.2, z * 0.2, 2);
      if (d > 1) continue;
      const top = Math.round((1 - d) * height + 0.6 * n.fbm2(x * 0.15 + 5, z * 0.15, 2));
      const depth = Math.round(2 + (1 - d) * 3);
      for (let y = -depth; y <= top; y++) {
        let c = y < -1 ? 4 : y < top ? 3 : (d > 0.82 || top <= 0 ? 0 : (rng() < 0.3 ? 2 : 1));
        cells.push([x, y, z, c]);
      }
    }
    return cells;
  };

  /** 方块树：一根树干 + 一团叶子。返回格子（以 (x, y, z) 为树根）。 */
  vx.tree = function (x, y, z, { h = 3, seed = 1 } = {}) {
    const rng = wk.rng(seed), out = [];
    for (let k = 0; k < h; k++) out.push([x, y + k, z, 5]);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 0; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + (dy === 2 ? 1 : 0) > 2) continue;
      out.push([x + dx, y + h + dy - 1, z + dz, rng() < 0.4 ? 7 : 6]);
    }
    return out;
  };

  /** 小灯塔：圆柱形塔身红白相间，顶上一格灯。 */
  vx.lighthouse = function (x, y, z, h = 6) {
    const out = [];
    for (let k = 0; k < h; k++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push([x + dx, y + k, z + dz, Math.floor(k / 2) % 2 ? 9 : 8]);
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push([x + dx, y + h, z + dz, 10]);
    out.push([x, y + h + 1, z, 9], [x + 1, y + h + 1, z, 9], [x, y + h + 1, z + 1, 9], [x + 1, y + h + 1, z + 1, 9]);
    return out;
  };

  /** 文字栅格化成体素：在小画布上写字，按像素取格（竖排在 xy 平面上，z 固定）。 */
  vx.textCells = function (str, { px = 14, family = 'Noto Sans SC', weight = '900', color = 12, threshold = 110 } = {}) {
    const c = document.createElement('canvas'), w = px * str.length + 4, h = px + 4;
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.font = wk.font(family, px, weight); g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillText(str, w / 2, h / 2 + 1);
    const d = g.getImageData(0, 0, w, h).data, out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4] > threshold) out.push([x - w / 2, h / 2 - y, 0, color]);
    return out;
  };

  /** 落下：格子从 drop 格高处落到原位，k 0..1（落地时带一下回弹）。返回 y 偏移。 */
  vx.fall = function (k, drop = 10) {
    if (k <= 0) return null;
    if (k >= 1) return 0;
    const b = 1 - Math.abs(Math.cos(k * Math.PI * 1.25)) * (1 - k);
    return (1 - b) * drop * (k < 0.8 ? 1 : 0.2);
  };

  /** 海：一块大平面，竖向两色渐变的细波纹（每帧轻轻移动）。 */
  vx.sea = function (parent, size = 900) {
    const T = TH.lib(), m = TH.mesh(parent, new T.PlaneGeometry(size, size), TH.matte(vx.palette.sea, { roughness: 0.6 }), [0, -0.45, 0], [-90, 0, 0]);
    m.castShadow = false;
    return m;
  };

  /** 文字（2D）。 */
  vx.text = function (ctx, str, { x, y, size, weight = '800', alpha = 1, family = 'Inter', tracking = 0.2, color = vx.palette.ink } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = `${tracking * size}px`; ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore();
  };
})();
