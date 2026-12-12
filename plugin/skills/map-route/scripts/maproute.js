/* 地图路线积木 —— 挂在 wk.mr 下。依赖 wk.d3、wk.vg（svg-gsap）、wk.c2d。
 * 深蓝底上的极简地图：陆地平涂、海岸一道细亮线、淡淡的经纬网；路线沿大圆弧一笔画出，
 * 笔头带一个小飞机，城市圆点弹出并挂上名字，里程跟着滚动。地形是示意，不对应真实地点。
 */
(function () {
  'use strict';
  const D = wk.d3;
  const mr = (wk.mr = {});

  mr.palette = { sea: '#0E1B2C', sea2: '#14263C', land: '#1F3A52', coast: '#4F86A8', grid: 'rgba(120,170,210,0.12)', route: '#FF8A3D', city: '#FFFFFF', label: '#E8F1F8', mute: '#7FA0B8' };

  /** 投影：墨卡托，按 view（中心经纬度 + 缩放）设置。scale 1 时宽度约看到 60 度经度。 */
  mr.projection = function (s, view) {
    const d3 = D.lib(), base = s.W / ((60 / 360) * Math.PI * 2);
    return d3.geoMercator().center(view.center).scale(base * view.zoom).translate([s.W / 2, s.H / 2]);
  };

  /** 地图底：海面渐变、经纬网、陆地（k 控制淡入）。 */
  mr.map = function (ctx, s, proj, land, { k = 1 } = {}) {
    const d3 = D.lib(), P = mr.palette, u = s.u;
    const g = ctx.createRadialGradient(s.W / 2, s.H / 2, 0, s.W / 2, s.H / 2, Math.max(s.W, s.H) * 0.7);
    g.addColorStop(0, P.sea2); g.addColorStop(1, P.sea); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
    const grat = D.record((c) => d3.geoPath(proj, c)(d3.geoGraticule().step([5, 5])()));
    ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = P.grid; ctx.lineWidth = 1 * u; ctx.beginPath(); grat.forEach((p) => p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))); ctx.stroke(); ctx.restore();
    const shapes = D.record((c) => d3.geoPath(proj, c)(land));
    // 先描一圈粗海岸线，再把陆地填在上面：几块陆地重叠处不会留下内部的线
    D.fill(ctx, shapes, { stroke: P.coast, width: 3.2 * u, alpha: k * 0.9 });
    D.fill(ctx, shapes, { fill: P.land, alpha: k });
  };

  /** 城市：白点 + 外圈脉冲 + 名字（k 0..1 弹出）。 */
  mr.city = function (ctx, s, p, name, { k = 1, t = 0, side = 1, sub = '' } = {}) {
    if (k <= 0) return;
    const u = s.u, P = mr.palette, sc = k < 1 ? wk.vg.backOut(k) : 1;
    ctx.save();
    const ph = (t * 0.7) % 1; ctx.globalAlpha = (1 - ph) * 0.6 * Math.min(1, k); ctx.strokeStyle = P.city; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(p[0], p[1], (10 + 26 * ph) * u, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = Math.min(1, k); ctx.fillStyle = P.city; ctx.beginPath(); ctx.arc(p[0], p[1], 8 * u * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.route; ctx.beginPath(); ctx.arc(p[0], p[1], 3.5 * u * sc, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = side > 0 ? 'left' : 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = P.label; ctx.font = wk.font('Noto Sans SC', 34 * u, '800');
    ctx.fillText(name, p[0] + side * 24 * u, p[1] - 6 * u);
    if (sub) { ctx.fillStyle = P.mute; ctx.font = wk.font('Inter', 20 * u, '600'); ctx.fillText(sub, p[0] + side * 24 * u, p[1] + 24 * u); }
    ctx.restore();
  };

  /** 大圆弧路线的折线（画面坐标）：从 a 到 b（[经度, 纬度]）。 */
  mr.arc = function (proj, a, b, n = 64) {
    const d3 = D.lib(), f = d3.geoInterpolate(a, b), pts = [];
    for (let i = 0; i <= n; i++) pts.push(proj(f(i / n)));
    return pts;
  };

  /** 画路线：已走过的部分实线、未走的虚线淡显；笔头画一架小飞机（朝前进方向）。返回笔头。 */
  mr.route = function (ctx, s, pts, k, { ghost = true, plane = true } = {}) {
    const u = s.u, P = mr.palette;
    if (ghost) D.stroke(ctx, pts, 1, { color: 'rgba(255,138,61,0.25)', width: 2 * u, dash: [8 * u, 10 * u] });
    const h = D.stroke(ctx, pts, k, { color: P.route, width: 4 * u });
    if (plane && k > 0 && k < 1) {
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.angle); ctx.fillStyle = '#FFFFFF';
      const z = 14 * u; ctx.beginPath(); ctx.moveTo(z, 0); ctx.lineTo(-z * 0.6, -z * 0.18); ctx.lineTo(-z * 0.2, -z * 0.9); ctx.lineTo(-z * 0.45, -z * 0.9); ctx.lineTo(-z * 0.85, -z * 0.18); ctx.lineTo(-z, -z * 0.3); ctx.lineTo(-z, z * 0.3); ctx.lineTo(-z * 0.85, z * 0.18); ctx.lineTo(-z * 0.45, z * 0.9); ctx.lineTo(-z * 0.2, z * 0.9); ctx.lineTo(-z * 0.6, z * 0.18); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    return h;
  };

  /** 两点间的大圆距离（公里）。 */
  mr.km = function (a, b) { return D.lib().geoDistance(a, b) * 6371; };

  /** 里程牌：左下角的面板，滚动的公里数与本段名。 */
  mr.odometer = function (ctx, s, km, label, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, P = mr.palette;
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = 'rgba(14,27,44,0.75)'; ctx.fillRect(x, y, 420 * u, 130 * u);
    ctx.fillStyle = P.route; ctx.fillRect(x, y, 6 * u, 130 * u);
    ctx.fillStyle = P.mute; ctx.font = wk.font('Noto Sans SC', 22 * u, '600'); ctx.textBaseline = 'top'; ctx.fillText(label, x + 26 * u, y + 18 * u);
    ctx.fillStyle = P.label; ctx.font = wk.font('Inter', 60 * u, '900'); ctx.fillText(D.lib().format(',.0f')(km), x + 26 * u, y + 50 * u);
    const w = ctx.measureText(D.lib().format(',.0f')(km)).width; ctx.fillStyle = P.route; ctx.font = wk.font('Inter', 26 * u, '800'); ctx.fillText('km', x + 36 * u + w, y + 80 * u);
    ctx.restore();
  };

  /** 片名与「示意」。 */
  mr.title = function (ctx, s, str, sub, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, P = mr.palette;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = P.label;
    ctx.font = wk.font('Noto Sans SC', 92 * u, '900'); ctx.letterSpacing = `${8 * u}px`; ctx.fillText(str, x, y);
    ctx.font = wk.font('Inter', 24 * u, '700'); ctx.letterSpacing = `${6 * u}px`; ctx.fillStyle = P.route; ctx.fillText(sub, x + 4 * u, y + 50 * u);
    ctx.restore();
  };
  mr.sample = function (ctx, s) {
    const u = s.u;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', 22 * u, '600'); ctx.fillStyle = mr.palette.mute; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText('地图为示意', s.W - 40 * u, 36 * u); ctx.restore();
  };
})();
