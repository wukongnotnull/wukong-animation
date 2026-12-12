/* 数据可视化积木 —— 挂在 wk.dv 下。依赖 wk.d3、wk.vg（svg-gsap）、wk.c2d。
 * 编辑部式的数据图：暖白纸面、一镜只讲一张图、一个强调色；线条生长、柱子排序、环形图扫开、
 * 大数字滚动，关键点用细线注释。数据一律是示意，角上标「示意」。
 */
(function () {
  'use strict';
  const D = wk.d3;
  const dv = (wk.dv = {});

  dv.palette = { paper: '#F6F3EC', ink: '#1E2329', mute: '#8C8F94', grid: '#D9D4CA', accent: '#E4572E', blue: '#2E6FBF', teal: '#2A9D8F', gold: '#E9B44C', soft: '#C9C3B6' };

  /** 纸面背景：暖白底 + 极淡的网格。 */
  dv.paper = function (ctx, s) {
    const P = dv.palette, u = s.u;
    ctx.fillStyle = P.paper; ctx.fillRect(0, 0, s.W, s.H);
    ctx.strokeStyle = 'rgba(30,35,41,0.04)'; ctx.lineWidth = 1;
    for (let x = 0; x < s.W; x += 60 * u) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s.H); ctx.stroke(); }
    for (let y = 0; y < s.H; y += 60 * u) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s.W, y); ctx.stroke(); }
  };

  /** 图表标题：左上一行粗标题 + 一行灰色说明，k 控制淡入上移。 */
  dv.heading = function (ctx, s, title, note, { x, y, k = 1 } = {}) {
    if (k <= 0) return;
    const u = s.u, P = dv.palette, dy = (1 - wk.ease.cubicOut(Math.min(1, k))) * 20 * u;
    ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = P.ink; ctx.font = wk.font('Noto Sans SC', 54 * u, '900'); ctx.fillText(title, x, y + dy);
    if (note) { ctx.fillStyle = P.mute; ctx.font = wk.font('Noto Sans SC', 26 * u, '500'); ctx.fillText(note, x, y + 46 * u + dy); }
    ctx.restore();
  };

  /** 注释：从数据点拉一根细折线到一段两行的注释文字。 */
  dv.note = function (ctx, s, p, title, sub, { k = 1, dx = 80, dy = -90, color } = {}) {
    if (k <= 0) return;
    const u = s.u, P = dv.palette, x = p.x + dx * u, y = p.y + dy * u, a = Math.min(1, k);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5 * u;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y); ctx.lineTo(x + Math.sign(dx || 1) * 20 * u, y); ctx.stroke();
    ctx.fillStyle = color || P.accent; ctx.beginPath(); ctx.arc(p.x, p.y, 7 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * u, 0, Math.PI * 2); ctx.fill();
    const tx = x + Math.sign(dx || 1) * 28 * u; ctx.textAlign = dx >= 0 ? 'left' : 'right'; ctx.textBaseline = 'middle';
    ctx.fillStyle = P.ink; ctx.font = wk.font('Noto Sans SC', 28 * u, '800'); ctx.fillText(title, tx, y - 14 * u);
    ctx.fillStyle = P.mute; ctx.font = wk.font('Noto Sans SC', 22 * u, '500'); ctx.fillText(sub, tx, y + 18 * u);
    ctx.restore();
  };

  /** 大数字：滚动的数字 + 单位 + 一行说明。 */
  dv.bigNumber = function (ctx, s, value, k, { x, y, unit = '', label = '', format = ',.0f', size = 220, color } = {}) {
    const u = s.u, P = dv.palette;
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color || P.ink; ctx.font = wk.font('Inter', size * u, '900');
    const str = D.count(value, k, { format }); ctx.fillText(str, x, y);
    const w = ctx.measureText(str).width;
    ctx.fillStyle = P.accent; ctx.font = wk.font('Noto Sans SC', size * 0.28 * u, '800'); ctx.fillText(unit, x + w + 16 * u, y);
    if (label) { ctx.fillStyle = P.mute; ctx.font = wk.font('Noto Sans SC', 34 * u, '600'); ctx.fillText(label, x + 8 * u, y + 96 * u); }
    ctx.restore();
  };

  /** 环形图：values 依次扫开（k 0..1），hi 号扇区用强调色并略微外移。返回各扇区中心角。 */
  dv.donut = function (ctx, s, values, k, { cx, cy, r, w = 60, hi = 0, colors } = {}) {
    const d3 = D.lib(), u = s.u, P = dv.palette, pie = d3.pie().sort(null)(values), total = Math.PI * 2 * k;
    const cols = colors || [P.accent, P.blue, P.teal, P.gold, P.soft];
    const mids = [];
    pie.forEach((p, i) => {
      const a0 = Math.min(p.startAngle, total), a1 = Math.min(p.endAngle, total);
      mids.push((p.startAngle + p.endAngle) / 2);
      if (a1 <= a0) return;
      const off = i === hi ? 14 * u * k : 0, m = (p.startAngle + p.endAngle) / 2 - Math.PI / 2;
      ctx.save(); ctx.translate(cx + Math.cos(m) * off, cy + Math.sin(m) * off);
      ctx.fillStyle = i === hi ? P.accent : cols[i % cols.length];
      if (i !== hi && i === 0) ctx.fillStyle = cols[1];
      ctx.beginPath(); ctx.arc(0, 0, r * u, a0 - Math.PI / 2, a1 - Math.PI / 2); ctx.arc(0, 0, (r - w) * u, a1 - Math.PI / 2, a0 - Math.PI / 2, true); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    return mids;
  };

  /** 「示意」角标与出处行。 */
  dv.source = function (ctx, s, text = '数据为示意') {
    const u = s.u;
    ctx.save(); ctx.fillStyle = dv.palette.mute; ctx.font = wk.font('Noto Sans SC', 22 * u, '600'); ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText(text, s.W - 50 * u, s.H - 40 * u); ctx.restore();
  };
})();
