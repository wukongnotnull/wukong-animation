/* d3 工具包 —— 挂在 wk.d3 下。依赖 d3（引擎依赖，UMD 构建在工具包之前加载，脚本顶层就能用）。
 * 在 2D 画布上用 d3：比例尺、曲线、地图投影直接用 d3 本身（wk.d3.lib()）；这里补上逐帧动画需要的东西——
 * 把 d3 生成的路径记录成折线、按长度画出一部分（线条生长）、画布坐标轴、程序生成的示意陆地、数字滚动。
 * 规则：所有函数是 t 的纯函数；随机性只来自 seed；尺寸为实际像素（参数里另收 s.u 的地方会注明）。
 */
(function () {
  'use strict';
  const d3k = (wk.d3 = {});

  /**
   * d3 命名空间（等同 import * as d3 from 'd3'）。
   * @returns {object}
   */
  d3k.lib = function () {
    const d = window.wkLib && window.wkLib.d3;
    if (!d) throw new Error('d3 未加载：检查 d3 工具包的 libs 与引擎依赖（wka setup）');
    return d;
  };

  /**
   * 记录路径：把 d3 生成器（line、area、geoPath 等，接受 context 的那种）画出的路径记录成折线段列表。
   * 贝塞尔曲线按 steps 段拆成折线。返回 [[x, y], …] 的数组（每次 moveTo 开始一段）。
   * @param {(ctx:object)=>void} draw 用传入的 context 画路径，如 (c) => d3.line().context(c)(data)
   * @param {number} [steps] 每段曲线拆成几段
   * @returns {number[][][]}
   */
  d3k.record = function (draw, steps = 12) {
    const subs = [];
    let cur = null, x0 = 0, y0 = 0;
    const push = (x, y) => { if (!cur) { cur = [[x0, y0]]; subs.push(cur); } cur.push([x, y]); x0 = x; y0 = y; };
    const rec = {
      moveTo(x, y) { cur = [[x, y]]; subs.push(cur); x0 = x; y0 = y; },
      lineTo(x, y) { push(x, y); },
      closePath() { if (cur && cur.length) push(cur[0][0], cur[0][1]); },
      bezierCurveTo(a, b, c, d, x, y) { const sx = x0, sy = y0; for (let i = 1; i <= steps; i++) { const t = i / steps, m = 1 - t; push(m * m * m * sx + 3 * m * m * t * a + 3 * m * t * t * c + t * t * t * x, m * m * m * sy + 3 * m * m * t * b + 3 * m * t * t * d + t * t * t * y); } },
      quadraticCurveTo(a, b, x, y) { const sx = x0, sy = y0; for (let i = 1; i <= steps; i++) { const t = i / steps, m = 1 - t; push(m * m * sx + 2 * m * t * a + t * t * x, m * m * sy + 2 * m * t * b + t * t * y); } },
      arc(cx, cy, r, a0, a1, ccw) { let da = a1 - a0; if (ccw && da > 0) da -= Math.PI * 2; if (!ccw && da < 0) da += Math.PI * 2; const n = Math.max(4, Math.ceil(Math.abs(da) / 0.15)); for (let i = 0; i <= n; i++) { const a = a0 + (da * i) / n, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); i === 0 && !cur ? rec.moveTo(x, y) : push(x, y); } },
      rect(x, y, w, h) { rec.moveTo(x, y); push(x + w, y); push(x + w, y + h); push(x, y + h); push(x, y); },
    };
    draw(rec);
    return subs;
  };

  /**
   * 折线总长。
   * @param {number[][]} pts
   * @returns {number}
   */
  d3k.length = function (pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };

  /**
   * 沿折线走到 k（0..1）处的点与方向角。
   * @param {number[][]} pts
   * @param {number} k
   * @returns {{x:number, y:number, angle:number}}
   */
  d3k.at = function (pts, k) {
    const L = d3k.length(pts) * Math.max(0, Math.min(1, k));
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay);
      if (acc + d >= L || i === pts.length - 1) { const f = d ? Math.min(1, (L - acc) / d) : 0; return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, angle: Math.atan2(by - ay, bx - ax) }; }
      acc += d;
    }
    return { x: pts[0][0], y: pts[0][1], angle: 0 };
  };

  /**
   * 画出折线的前 k（0..1）部分（线条生长）。返回笔头所在点。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {number} k
   * @param {{color?:string, width?:number, dash?:number[], cap?:string, alpha?:number}} [o]
   * @returns {{x:number, y:number, angle:number}}
   */
  d3k.stroke = function (ctx, pts, k, o = {}) {
    const head = d3k.at(pts, k);
    if (k <= 0 || pts.length < 2) return head;
    const L = d3k.length(pts) * Math.min(1, k);
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1; ctx.strokeStyle = o.color || '#fff'; ctx.lineWidth = o.width ?? 2; ctx.lineCap = o.cap || 'round'; ctx.lineJoin = 'round';
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay);
      if (acc + d >= L) { const f = d ? (L - acc) / d : 0; ctx.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); break; }
      ctx.lineTo(bx, by); acc += d;
    }
    ctx.stroke();
    ctx.restore();
    return head;
  };

  /**
   * 用记录下来的折线段填充（面积图、陆地）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][][]} subs
   * @param {{fill?:string, stroke?:string, width?:number, alpha?:number, rule?:'nonzero'|'evenodd'}} [o] rule 填充规则（带洞的形状用 evenodd）
   */
  d3k.fill = function (ctx, subs, o = {}) {
    ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.beginPath();
    subs.forEach((p) => p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))));
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(o.rule || 'nonzero'); }
    if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.width ?? 1; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  };

  /**
   * 画布坐标轴：沿 bottom（横轴，画在 y 处）或 left（竖轴，画在 x 处）画轴线、刻度与标签，可带网格线。
   * k（0..1）控制刻度依次出现。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} scale d3 比例尺
   * @param {{orient?:'bottom'|'left', at:number, ticks?:number|Array, format?:(v:any)=>string, color?:string, grid?:number, size?:number, font?:string, k?:number, tick?:number}} o grid 网格线长度（像素，0 不画）；size 字号（像素）
   */
  d3k.axis = function (ctx, scale, o) {
    const orient = o.orient || 'bottom', vals = Array.isArray(o.ticks) ? o.ticks : scale.ticks ? scale.ticks(o.ticks ?? 5) : scale.domain();
    const fmt = o.format || (scale.tickFormat ? scale.tickFormat(o.ticks ?? 5) : String), k = o.k ?? 1, size = o.size ?? 20, tick = o.tick ?? 6;
    const pos = (v) => scale(v) + (scale.bandwidth ? scale.bandwidth() / 2 : 0);
    const range = scale.range();
    ctx.save();
    ctx.strokeStyle = o.color || 'rgba(255,255,255,0.6)'; ctx.fillStyle = o.color || 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
    ctx.font = o.font || wk.font('Inter', size, '500');
    ctx.globalAlpha = Math.min(1, k * 3);
    ctx.beginPath();
    if (orient === 'bottom') { ctx.moveTo(range[0], o.at); ctx.lineTo(range[range.length - 1], o.at); } else { ctx.moveTo(o.at, range[0]); ctx.lineTo(o.at, range[range.length - 1]); }
    ctx.stroke();
    vals.forEach((v, i) => {
      const a = Math.max(0, Math.min(1, k * vals.length - i));
      if (a <= 0) return;
      ctx.globalAlpha = a;
      const p = pos(v);
      ctx.beginPath();
      if (orient === 'bottom') { ctx.moveTo(p, o.at); ctx.lineTo(p, o.at + tick); if (o.grid) { ctx.moveTo(p, o.at); ctx.lineTo(p, o.at - o.grid); } }
      else { ctx.moveTo(o.at, p); ctx.lineTo(o.at - tick, p); if (o.grid) { ctx.moveTo(o.at, p); ctx.lineTo(o.at + o.grid, p); } }
      ctx.globalAlpha = a * (o.grid ? 0.35 : 1); ctx.stroke(); ctx.globalAlpha = a;
      if (orient === 'bottom') { ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(fmt(v), p, o.at + tick + 4); }
      else { ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(fmt(v), o.at - tick - 6, p); }
    });
    ctx.restore();
  };

  /**
   * 数字滚动：从 from 滚到 to，k 0..1，按 d3.format 的格式说明输出字符串（如 ',.0f'、'.1%'）。
   * @param {number} to
   * @param {number} k
   * @param {{from?:number, format?:string}} [o]
   * @returns {string}
   */
  d3k.count = function (to, k, o = {}) {
    const v = (o.from ?? 0) + (to - (o.from ?? 0)) * Math.max(0, Math.min(1, k));
    return d3k.lib().format(o.format || ',.0f')(v);
  };

  /**
   * 示意陆地：在经纬度范围内按噪声生成几块不规则陆地，返回 GeoJSON FeatureCollection（可直接交给 d3.geoPath）。
   * 地形是程序生成的示意，不对应任何真实地点。
   * @param {{seed?:number, lon?:number[], lat?:number[], n?:number, size?:number}} [o] lon / lat 范围；n 块数；size 平均半径（度）
   * @returns {object}
   */
  d3k.land = function (o = {}) {
    const rng = wk.rng(o.seed ?? 1), nz = wk.noise(o.seed ?? 1), [lo0, lo1] = o.lon || [-30, 30], [la0, la1] = o.lat || [-20, 20], n = o.n ?? 5, size = o.size ?? 8;
    const features = [];
    for (let i = 0; i < n; i++) {
      const cx = lo0 + (lo1 - lo0) * (0.1 + 0.8 * rng()), cy = la0 + (la1 - la0) * (0.1 + 0.8 * rng()), r = size * (0.6 + 0.8 * rng()), ring = [];
      for (let k = 0; k < 72; k++) { const a = (k / 72) * Math.PI * 2, q = r * (1 + 0.45 * nz.fbm2(Math.cos(a) * 1.3 + i * 7.1, Math.sin(a) * 1.3, 4)); ring.push([cx + Math.cos(a) * q * 1.3, cy + Math.sin(a) * q * 0.8]); }
      ring.push(ring[0]); ring.reverse();
      features.push({ type: 'Feature', properties: { id: i }, geometry: { type: 'Polygon', coordinates: [ring] } });
    }
    return { type: 'FeatureCollection', features };
  };
})();
