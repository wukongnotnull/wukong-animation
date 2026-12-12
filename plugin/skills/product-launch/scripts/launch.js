/* 产品发布积木 —— 挂在 wk.pl 下。依赖 wk.three、wk.vg（svg-gsap）、wk.c2d。
 * 快节奏的发布片：黑场里大字踩着节拍砸进来，光洁的产品在聚光里转出来、打开，
 * 一道光扫过机身，参数数字滚动。节拍按配乐的 BPM 算（与 audio/music.mjs 的 grid 一致）。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const pl = (wk.pl = {});

  pl.palette = { black: '#050506', white: '#F5F6F8', mute: '#7D828C', accent: '#4F8CFF', accent2: '#B26BFF', body: '#F2F3F5', inner: '#1A1C20', led: '#7FE3FF' };

  /** 第 n 拍的时间（全片秒）。 */
  pl.beat = function (n, { bpm = 120, offset = 0.2 } = {}) { return offset + (n * 60) / bpm; };
  /** 节拍冲击：最近一拍之后的衰减脉冲 0..1（用于缩放、闪白）。 */
  pl.pulse = function (t, { bpm = 120, offset = 0.2, decay = 8 } = {}) { const b = 60 / bpm, x = (t - offset) % b; return t < offset ? 0 : Math.exp(-decay * x); };

  /** 黑场背景，可带一圈很淡的聚光。 */
  pl.stage = function (ctx, s, { glow = 0.5, color = pl.palette.accent } = {}) {
    ctx.fillStyle = pl.palette.black; ctx.fillRect(0, 0, s.W, s.H);
    if (glow > 0) {
      const g = ctx.createRadialGradient(s.W / 2, s.H * 0.55, 0, s.W / 2, s.H * 0.55, Math.max(s.W, s.H) * 0.55);
      g.addColorStop(0, wk.c2d.rgba(color, 0.22 * glow)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
    }
  };

  /** 砸字：k 0..1 从大到正常、从模糊到清楚（一拍之内完成），可带渐变色。 */
  pl.slam = function (ctx, s, text, k, { x, y, size = 220, color = pl.palette.white, gradient = false, family = 'Noto Sans SC', weight = '900', tracking = 0 } = {}) {
    if (k <= 0) return;
    const u = s.u, kk = Math.min(1, k), sc = 1 + 0.5 * Math.pow(1 - kk, 3), fs = size * u;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.globalAlpha = 0.4 + 0.6 * Math.min(1, kk * 2.5); ctx.font = wk.font(family, fs, weight); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${tracking * fs}px`;
    if (kk < 1) ctx.filter = `blur(${((1 - kk) * 6 * u).toFixed(1)}px)`;
    if (gradient) { const w = ctx.measureText(text).width, g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, pl.palette.accent); g.addColorStop(1, pl.palette.accent2); ctx.fillStyle = g; } else ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  /** 产品：圆角胶囊形的耳机盒（底座 + 盖子铰链 + 两只耳机 + 一颗指示灯）。返回 { group, lid, led }。 */
  pl.product = function (parent) {
    const T = TH.lib(), P = pl.palette, g = new T.Group();
    const gloss = new T.MeshPhysicalMaterial({ color: P.body, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
    const base = TH.mesh(g, TH.roundedBox(2.4, 1.1, 1.0, 0.45, 6), gloss, [0, 0.55, 0]);
    const inner = TH.mesh(g, TH.roundedBox(2.1, 0.08, 0.75, 0.3, 4), TH.matte(P.inner, { roughness: 0.6 }), [0, 1.08, 0]);
    const lid = new T.Group(); lid.position.set(0, 1.1, -0.5); g.add(lid);
    TH.mesh(lid, TH.roundedBox(2.4, 0.5, 1.0, 0.24, 6), gloss, [0, 0.25, 0.5]);
    for (const x of [-0.5, 0.5]) { const b = TH.mesh(g, new T.CapsuleGeometry(0.16, 0.4, 8, 16), gloss, [x, 1.15, 0]); b.rotation.z = x > 0 ? -0.3 : 0.3; }
    const led = new T.Mesh(new T.SphereGeometry(0.04, 12, 8), new T.MeshBasicMaterial({ color: P.led })); led.position.set(0, 0.5, 0.51); g.add(led);
    void base; void inner;
    parent.add(g);
    return { group: g, lid, led };
  };

  /** 光扫过：在 2D 层上沿对角线扫过一条亮带（k 0..1），只叠在 mask 区域（rect）里。 */
  pl.sweep = function (ctx, s, k, { x = 0, y = 0, w = s.W, h = s.H, alpha = 0.35 } = {}) {
    if (k <= 0 || k >= 1) return;
    const cx = x - w * 0.3 + (w * 1.6) * k, g = ctx.createLinearGradient(cx - 120 * s.u, 0, cx + 120 * s.u, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${alpha})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.setTransform(1, 0, -0.35, 1, s.H * 0.15, 0); ctx.fillStyle = g; ctx.fillRect(x - s.W, y, w + 2 * s.W, h); ctx.restore();
  };

  /** 参数：大数字（滚动）+ 单位 + 一行说明，k 0..1。 */
  pl.spec = function (ctx, s, value, unit, label, k, { x, y, decimals = 0, align = 'left' } = {}) {
    if (k <= 0) return;
    const u = s.u, v = (value * Math.min(1, wk.ease.expoOut(Math.min(1, k)))).toFixed(decimals);
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pl.palette.white; ctx.font = wk.font('Inter', 120 * u, '900'); ctx.fillText(v, x, y);
    const w = ctx.measureText(v).width;
    ctx.fillStyle = pl.palette.accent; ctx.font = wk.font('Noto Sans SC', 40 * u, '800'); ctx.textAlign = 'left'; ctx.fillText(unit, align === 'left' ? x + w + 12 * u : x + 12 * u, y);
    ctx.fillStyle = pl.palette.mute; ctx.font = wk.font('Noto Sans SC', 30 * u, '600'); ctx.textAlign = align; ctx.fillText(label, x, y + 52 * u);
    ctx.restore();
  };

  /** 角标：虚构产品的说明。 */
  pl.disclaimer = function (ctx, s, text = '虚构产品 · 参数为示意') {
    const u = s.u;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', 20 * u, '600'); ctx.fillStyle = pl.palette.mute; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(text, s.W / 2, s.H - 30 * u); ctx.restore();
  };
})();
