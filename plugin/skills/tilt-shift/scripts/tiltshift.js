/* 移轴微缩积木 —— 挂在 wk.tilt 下。依赖 wk.three、wk.c2d、wk.post。
 * 高角度俯拍一座小城，只有中间一条带是清楚的，上下越来越虚（移轴镜头的浅景深），
 * 色彩加饱和、对比稍高，车和人动得比平时快——整座城像桌上的模型。
 */
(function () {
  'use strict';
  const TH = wk.three, C = wk.c2d;
  const tilt = (wk.tilt = {});

  tilt.palette = {
    sky: '#CFE6F2', grass: '#7FBF5A', grass2: '#5FA548', road: '#4A4F58', line: '#F4F1E6', walk: '#D9D4C8', water: '#4BA3D6',
    house: ['#F2E6D0', '#F6C9A5', '#E8A27C', '#C9DDEB', '#F3D9E3', '#FFF4C8'], roof: ['#D2553F', '#3E6FB0', '#6B5B4E', '#E0A83E', '#4F8F6A'],
    car: ['#E8433A', '#F5C342', '#2F74D0', '#FFFFFF', '#3FAE6A', '#F08A2C'], train: '#E8433A', train2: '#F4F1E6', tree: '#3F8F45', tree2: '#5BAE4E', window: '#FFE1A0', ink: '#FFFFFF',
  };

  const layers = {};
  function layer(key, w, h) { const k = `${key}:${w}x${h}`; return (layers[k] ||= C.offscreen(w, h)); }

  /**
   * 移轴虚化：focus 是清楚带中心的高度比例，band 是清楚带半高（比例），max 是最远处的模糊半径（1080p 像素）。
   * 做法：把当前画面按几个模糊级别各复制一份，用竖向渐变遮罩一层层叠回去。
   */
  tilt.blur = function (ctx, s, { focus = 0.52, band = 0.1, max = 14, angle = 0 } = {}) {
    const W = s.W, H = s.H, levels = [0.25, 0.5, 0.75, 1];
    const src = layer('src', W, H);
    src.ctx.setTransform(1, 0, 0, 1, 0, 0); src.ctx.globalCompositeOperation = 'copy'; src.ctx.drawImage(ctx.canvas, 0, 0); src.ctx.globalCompositeOperation = 'source-over';
    levels.forEach((lv, i) => {
      const L = layer(`lv${i}`, W, H), g = L.ctx;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.filter = `blur(${(max * lv * s.u).toFixed(2)}px)`;
      g.drawImage(src.canvas, 0, 0); g.filter = 'none';
      // 遮罩：离焦带越远越不透明；每一级只在它的距离以外出现
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createLinearGradient(0, 0, Math.sin(angle) * H, H), a0 = band + (lv - 0.25) * 0.42, a1 = band + lv * 0.42;
      const stop = (d) => Math.min(1, Math.max(0, d));
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(stop(focus - a1), 'rgba(0,0,0,1)'); gr.addColorStop(stop(focus - a0), 'rgba(0,0,0,0)');
      gr.addColorStop(stop(focus + a0), 'rgba(0,0,0,0)'); gr.addColorStop(stop(focus + a1), 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(L.canvas, 0, 0); ctx.restore();
    });
  };

  /** 微缩调色：加饱和、加一点对比，四角轻微压暗。 */
  tilt.grade = function (ctx, s, { saturate = 1.35, contrast = 1.08 } = {}) {
    wk.post.tone(ctx, s, { saturate, contrast });
    wk.post.vignette(ctx, s, { amount: 0.28 });
  };

  /** 城市：n×n 个街区，街区之间是路；每个街区里放几栋房子或一块草地。返回 { group, roads, houses, windows }。 */
  tilt.city = function (parent, { n = 5, block = 6, road = 1.6, seed = 1 } = {}) {
    const T = TH.lib(), P = tilt.palette, rng = wk.rng(seed), g = new T.Group(), pitch = block + road, span = n * pitch;
    TH.mesh(g, new T.BoxGeometry(span + 40, 0.2, span + 40), TH.matte(P.road, { roughness: 0.9 }), [0, -0.1, 0]);
    const houses = [], windows = [];
    const winMat = new T.MeshStandardMaterial({ color: '#5A6470', emissive: P.window, emissiveIntensity: 0, roughness: 0.4 });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cx = -span / 2 + pitch * (i + 0.5), cz = -span / 2 + pitch * (j + 0.5);
      TH.mesh(g, new T.BoxGeometry(block + 0.5, 0.12, block + 0.5), TH.matte(P.walk), [cx, 0.06, cz]);
      if (rng() < 0.18) { TH.mesh(g, new T.BoxGeometry(block, 0.16, block), TH.matte(P.grass2), [cx, 0.1, cz]); for (let k = 0; k < 6; k++) tilt.tree(g, [cx + (rng() - 0.5) * block * 0.8, 0.18, cz + (rng() - 0.5) * block * 0.8], 0.8 + rng() * 0.5); continue; }
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        if (rng() < 0.15) continue;
        const w = block / 2 - 0.5 - rng() * 0.6, d = block / 2 - 0.5 - rng() * 0.6, h = 0.8 + rng() * (rng() < 0.2 ? 3.5 : 1.4);
        const x = cx + (a - 0.5) * block / 2, z = cz + (b - 0.5) * block / 2;
        const hm = TH.mesh(g, new T.BoxGeometry(w, h, d), TH.matte(P.house[Math.floor(rng() * P.house.length)], { roughness: 0.7 }), [x, 0.12 + h / 2, z]);
        TH.mesh(g, new T.BoxGeometry(w + 0.1, 0.14, d + 0.1), TH.matte(P.roof[Math.floor(rng() * P.roof.length)], { roughness: 0.6 }), [x, 0.12 + h + 0.07, z]);
        houses.push(hm);
        for (let f = 0; f < Math.max(1, Math.floor(h / 0.7)); f++) { const wm = TH.mesh(g, new T.BoxGeometry(w * 0.7, 0.18, 0.03), winMat, [x, 0.5 + f * 0.7, z + d / 2 + 0.01]); wm.castShadow = false; windows.push(wm); }
      }
    }
    // 路面中线
    const lineMat = TH.matte(P.line);
    for (let i = 1; i < n; i++) for (let k = 0; k < n * 4; k++) {
      const c = -span / 2 + pitch * i - road / 2, p = -span / 2 + (k + 0.5) * (span / (n * 4));
      TH.mesh(g, new T.BoxGeometry(0.06, 0.02, 0.6), lineMat, [c, 0.01, p]).castShadow = false;
      TH.mesh(g, new T.BoxGeometry(0.6, 0.02, 0.06), lineMat, [p, 0.01, c]).castShadow = false;
    }
    parent.add(g);
    return { group: g, houses, windows, winMat, span, pitch, road };
  };

  /** 树：棕色细杆 + 绿球。 */
  tilt.tree = function (parent, pos, h = 1) {
    const T = TH.lib(), P = tilt.palette;
    TH.mesh(parent, new T.CylinderGeometry(0.05, 0.06, h * 0.4, 6), TH.matte('#7A5A3C'), [pos[0], pos[1] + h * 0.2, pos[2]]);
    TH.mesh(parent, new T.IcosahedronGeometry(h * 0.35, 1), TH.matte(h > 1.1 ? P.tree : P.tree2, { roughness: 0.8 }), [pos[0], pos[1] + h * 0.62, pos[2]]);
  };

  /** 小车：圆角车身 + 车顶。 */
  tilt.car = function (parent, color) {
    const T = TH.lib(), g = new T.Group();
    TH.mesh(g, TH.roundedBox(0.9, 0.3, 0.45, 0.08, 2), TH.matte(color, { roughness: 0.35 }), [0, 0.22, 0]);
    TH.mesh(g, TH.roundedBox(0.5, 0.22, 0.4, 0.06, 2), TH.matte('#26303A', { roughness: 0.2 }), [-0.05, 0.45, 0]);
    parent.add(g);
    return g;
  };

  /** 沿一条直路循环行驶：返回 0..1 循环进度对应的位置。 */
  tilt.loop = function (t, speed, offset, length) { return ((((t * speed + offset) % length) + length) % length) - length / 2; };

  /** 白色片名（带柔影）。 */
  tilt.text = function (ctx, str, { x, y, size, alpha = 1, family = 'Noto Sans SC', weight = '800', tracking = 0.25 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${tracking * size}px`;
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = size * 0.3; ctx.fillStyle = tilt.palette.ink; ctx.fillText(str, x, y);
    ctx.restore();
  };
})();
