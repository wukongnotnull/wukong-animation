/* 桌面卡片穿梭积木 —— 挂在 wk.tt 下。依赖 wk.three。
 * 一张木桌上散放着纸卡：每张卡是一页信息（标题、要点、小图表），画在 2D 画布上贴到卡面；
 * 相机贴着桌面低飞，经过哪张卡，哪张卡就抬起来、转向镜头；窗光柔和、投影清楚。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const tt = (wk.tt = {});

  tt.palette = { desk: '#B98A5E', desk2: '#9C6F48', bg: '#2B2420', card: '#FFFDF7', ink: '#25211D', mute: '#8A8178', accent: '#E8553D', blue: '#3F7AE0', green: '#3FAE7A', yellow: '#F2C14E', note: '#FFE58A' };

  /** 木桌贴图。 */
  tt.deskArt = function ({ w = 1024, h = 1024, seed = 112 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), n = wk.noise(seed), P = tt.palette;
    g.fillStyle = P.desk; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.strokeStyle = `rgba(80,45,20,${0.06 + 0.1 * Math.abs(n.fbm2(y * 0.01, 1, 3))})`; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= w; x += 16) { const yy = y + 5 * n.fbm2(x * 0.003, y * 0.02, 2); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
    for (let x = 0; x < w; x += 256) { g.fillStyle = 'rgba(60,35,15,0.35)'; g.fillRect(x, 0, 3, h); }
    return c;
  };

  /**
   * 卡面画布：标题、副题、要点列表，可带小柱状图（bars）或进度条（progress）。tag 是左上角的彩色标签。
   */
  tt.cardArt = function ({ title, sub = '', items = [], bars = null, progress = null, tag = '', color = tt.palette.accent, w = 768, h = 1024 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), P = tt.palette, m = 64;
    g.fillStyle = P.card; g.fillRect(0, 0, w, h);
    g.fillStyle = color; g.fillRect(0, 0, w, 18);
    if (tag) { g.font = wk.font('Noto Sans SC', 30, '800'); const tw = g.measureText(tag).width; g.fillStyle = color; g.beginPath(); g.roundRect(m, 64, tw + 36, 52, 26); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(tag, m + 18, 91); }
    g.fillStyle = P.ink; g.textBaseline = 'alphabetic'; g.font = wk.font('Noto Sans SC', 86, '900'); g.fillText(title, m, 230);
    if (sub) { g.fillStyle = P.mute; g.font = wk.font('Noto Sans SC', 36, '500'); g.fillText(sub, m, 290); }
    let y = 380;
    items.forEach((it) => { g.fillStyle = color; g.beginPath(); g.arc(m + 12, y - 12, 10, 0, Math.PI * 2); g.fill(); g.fillStyle = P.ink; g.font = wk.font('Noto Sans SC', 40, '600'); g.fillText(it, m + 44, y); y += 76; });
    if (bars) {
      const bx = m, by = h - m - 40, bw = w - 2 * m, bh = 300, max = Math.max(...bars.values);
      bars.values.forEach((v, i) => { const x = bx + (bw / bars.values.length) * i + 14, ww = bw / bars.values.length - 28, hh = (v / max) * bh; g.fillStyle = i === bars.hi ? color : '#D9D2C7'; g.beginPath(); g.roundRect(x, by - hh, ww, hh, 10); g.fill(); g.fillStyle = P.mute; g.font = wk.font('Noto Sans SC', 28, '600'); g.textAlign = 'center'; g.fillText(bars.labels[i], x + ww / 2, by + 36); g.textAlign = 'left'; });
    }
    if (progress !== null) {
      g.fillStyle = '#EAE4DA'; g.beginPath(); g.roundRect(m, h - 150, w - 2 * m, 30, 15); g.fill();
      g.fillStyle = color; g.beginPath(); g.roundRect(m, h - 150, (w - 2 * m) * progress, 30, 15); g.fill();
      g.fillStyle = P.ink; g.font = wk.font('Inter', 40, '800'); g.fillText(`${Math.round(progress * 100)}%`, m, h - 170);
    }
    return c;
  };

  /** 卡片：薄圆角板，正面贴卡面画布。原点在卡片中心，平放在桌上（正面朝上）。返回 { pivot, mesh }。 */
  tt.card = function (parent, canvas, { w = 3, h = 4, pos = [0, 0, 0], yaw = 0 } = {}) {
    const T = TH.lib(), paper = TH.matte(tt.palette.card, { roughness: 0.9 }), face = new T.MeshStandardMaterial({ map: TH.texture(canvas), roughness: 0.85 });
    const pivot = new T.Group(); pivot.position.set(pos[0], 0.03, pos[2]); pivot.rotation.y = (yaw * Math.PI) / 180; parent.add(pivot);
    const lift = new T.Group(); pivot.add(lift);
    const mesh = TH.mesh(lift, TH.roundedBox(w, 0.05, h, 0.06, 2), [paper, paper, face, paper, paper, paper], [0, 0, 0]);
    return { pivot, lift, mesh, w, h };
  };
  /** 抬起：k 0..1，卡片离开桌面、远边抬起，正面转向 +z 方向的镜头（tilt 度）。 */
  tt.raise = function (card, k, { tilt = 62, gap = 0.12 } = {}) {
    const a = (tilt * Math.PI / 180) * k;
    card.lift.position.set(0, (card.h / 2) * Math.sin(a) + gap * k, 0);
    card.lift.rotation.x = a;
  };

  /** 便利贴：黄色小方块，略带卷边感的倾斜。 */
  tt.note = function (parent, text, { pos = [0, 0, 0], yaw = 0 } = {}) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = tt.palette.note; g.fillRect(0, 0, 256, 256);
    g.fillStyle = tt.palette.ink; g.font = wk.font('Noto Sans SC', 44, '800'); g.textAlign = 'center'; g.textBaseline = 'middle';
    String(text).split('\n').forEach((l, i, a) => g.fillText(l, 128, 128 + (i - (a.length - 1) / 2) * 56));
    return tt.card(parent, c, { w: 1.3, h: 1.3, pos, yaw });
  };

  /** 背景：深色暖调渐晕（桌子以外）。 */
  tt.backdrop = function (ctx, s) {
    const g = ctx.createRadialGradient(s.W / 2, s.H / 2, 0, s.W / 2, s.H / 2, Math.max(s.W, s.H) * 0.7);
    g.addColorStop(0, '#4A3C32'); g.addColorStop(1, tt.palette.bg);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 片名：白底卡片式的大字（2D）。 */
  tt.title = function (ctx, s, str, sub, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24 * u; ctx.fillStyle = '#FFFFFF';
    ctx.font = wk.font('Noto Sans SC', 96 * u, '900'); ctx.fillText(str, x, y);
    ctx.shadowBlur = 10 * u; ctx.font = wk.font('Inter', 26 * u, '700'); ctx.letterSpacing = `${8 * u}px`; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(sub, x + 4 * u, y + 56 * u);
    ctx.restore();
  };
})();
