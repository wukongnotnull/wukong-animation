// 全片的示意数据与通用画法：一座虚构城市十年的人口、五个区的新增人口、新居民来源。
(function () {
  wk.film = {
    YEARS: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    POP: [86, 89, 93, 99, 104, 106, 108, 113, 119, 124, 128],
    DISTRICTS: [['东湖区', 14.2], ['南岸区', 9.8], ['新城区', 18.6], ['北山区', 4.1], ['老城区', 2.3]],
    FROM: [['省内其他城市', 46], ['周边县镇', 28], ['外省', 19], ['海外', 7]],
    // 四张图的画法；play 在每镜开头 0.6 秒把上一张图推出、这一张推入
    scenes: [
      (ctx, t, s) => {
  const V = wk.dv, seg = wk.seg, u = s.u, p = s.orientation === 'portrait';
  V.paper(ctx, s);
  V.heading(ctx, s, '2025 年常住人口', '一座虚构城市 · 单位：人', { x: 0.1 * s.W, y: (p ? 0.3 : 0.28) * s.H, k: seg(t, 0.1, 0.6) });
  V.bigNumber(ctx, s, 1280000, seg(t, 0.4, 2.6, 'expoOut'), { x: 0.1 * s.W - 8 * u, y: (p ? 0.5 : 0.62) * s.H, unit: '人', label: '十年增加 42 万', size: p ? 150 : 220 });
  V.source(ctx, s);
},
      (ctx, t, s) => {
  const V = wk.dv, D = wk.d3, d3 = D.lib(), F = wk.film, seg = wk.seg, u = s.u, A = F.area(s), P = V.palette;
  V.paper(ctx, s);
  V.heading(ctx, s, '十年人口（万人）', '2015—2025，数据为示意', { x: A.x0, y: A.y0 - 70 * u, k: seg(t, 0, 0.5) });
  const x = d3.scaleLinear([2015, 2025], [A.x0, A.x1]), y = d3.scaleLinear([80, 130], [A.y1, A.y0 + 40 * u]);
  D.axis(ctx, x, { at: A.y1, ticks: [2015, 2017, 2019, 2021, 2023, 2025], format: String, size: 22 * u, color: P.mute, k: seg(t, 0.2, 1.0) });
  D.axis(ctx, y, { orient: 'left', at: A.x0, ticks: 5, size: 22 * u, color: P.mute, grid: A.x1 - A.x0, k: seg(t, 0.2, 1.0) });
  const pts = D.record((c) => d3.line().x((d, i) => x(F.YEARS[i])).y((d) => y(d)).curve(d3.curveMonotoneX).context(c)(F.POP))[0];
  const area = D.record((c) => d3.area().x((d, i) => x(F.YEARS[i])).y0(A.y1).y1((d) => y(d)).curve(d3.curveMonotoneX).context(c)(F.POP));
  const k = seg(t, 0.6, 3.0, 'sineInOut');
  ctx.save(); ctx.beginPath(); ctx.rect(A.x0, 0, (A.x1 - A.x0) * k, s.H); ctx.clip(); D.fill(ctx, area, { fill: 'rgba(228,87,46,0.08)' }); ctx.restore();
  const head = D.stroke(ctx, pts, k, { color: P.accent, width: 5 * u });
  if (k > 0 && k < 1) { ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(head.x, head.y, 8 * u, 0, Math.PI * 2); ctx.fill(); }
  V.note(ctx, s, { x: x(2020), y: y(106) }, '2020 年增长放缓', '十年里唯一一次低于 2%', { k: seg(t, 2.0, 2.5), dx: 60, dy: -110 });
  V.note(ctx, s, { x: x(2025), y: y(128) }, '128 万', '比 2015 年多 49%', { k: seg(t, 3.0, 3.5), dx: -70, dy: 90 });
  V.source(ctx, s);
},
      (ctx, t, s) => {
  const V = wk.dv, D = wk.d3, d3 = D.lib(), F = wk.film, seg = wk.seg, lerp = wk.lerp, u = s.u, A = F.area(s), P = V.palette;
  V.paper(ctx, s);
  V.heading(ctx, s, '十年新增人口（万人）', '按区，数据为示意', { x: A.x0, y: A.y0 - 70 * u, k: seg(t, 0, 0.5) });
  const names = F.DISTRICTS.map((d) => d[0]), sorted = [...F.DISTRICTS].sort((a, b) => b[1] - a[1]).map((d) => d[0]);
  const band = d3.scaleBand(names, [A.y0 + 20 * u, A.y1]).padding(0.28), band2 = d3.scaleBand(sorted, [A.y0 + 20 * u, A.y1]).padding(0.28);
  const x = d3.scaleLinear([0, 20], [A.x0 + 140 * u, A.x1]);
  const ks = seg(t, 2.0, 3.0, 'cubicInOut');
  F.DISTRICTS.forEach(([n, v], i) => {
    const grow = wk.ease.cubicOut(seg(t, 0.4 + i * 0.15, 1.4 + i * 0.15)), yy = lerp(band(n), band2(n), ks), h = band.bandwidth(), top = sorted[0] === n;
    ctx.fillStyle = top && ks > 0.5 ? P.accent : P.soft; ctx.fillRect(x(0), yy, (x(v) - x(0)) * grow, h);
    ctx.fillStyle = P.ink; ctx.font = wk.font('Noto Sans SC', 28 * u, '700'); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(n, x(0) - 20 * u, yy + h / 2);
    ctx.textAlign = 'left'; ctx.font = wk.font('Inter', 28 * u, '800'); ctx.globalAlpha = seg(t, 1.0 + i * 0.15, 1.5 + i * 0.15); ctx.fillText(D.count(v, grow, { format: '.1f' }), x(0) + (x(v) - x(0)) * grow + 14 * u, yy + h / 2); ctx.globalAlpha = 1;
  });
  V.source(ctx, s);
},
      (ctx, t, s) => {
  const V = wk.dv, F = wk.film, seg = wk.seg, u = s.u, P = V.palette, p = s.orientation === 'portrait';
  V.paper(ctx, s);
  const cx = (p ? 0.5 : 0.32) * s.W, cy = (p ? 0.42 : 0.55) * s.H, r = p ? 260 : 300;
  V.donut(ctx, s, F.FROM.map((d) => d[1]), seg(t, 0.2, 1.8, 'cubicInOut'), { cx, cy, r, w: 90, hi: 0 });
  ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = wk.font('Inter', 84 * u, '900'); ctx.fillText(`${Math.round(46 * seg(t, 0.6, 1.8))}%`, cx, cy - 10 * u);
  ctx.fillStyle = P.mute; ctx.font = wk.font('Noto Sans SC', 24 * u, '600'); ctx.fillText('来自省内其他城市', cx, cy + 50 * u);
  const lx = p ? 0.14 * s.W : 0.58 * s.W, ly = p ? 0.7 * s.H : 0.36 * s.H, cols = [P.accent, P.blue, P.teal, P.gold];
  F.FROM.forEach(([n, v], i) => { const a = seg(t, 0.8 + i * 0.2, 1.2 + i * 0.2); ctx.globalAlpha = a; ctx.fillStyle = cols[i]; ctx.fillRect(lx, ly + i * 56 * u - 12 * u, 24 * u, 24 * u); ctx.fillStyle = P.ink; ctx.textAlign = 'left'; ctx.font = wk.font('Noto Sans SC', 30 * u, '700'); ctx.fillText(`${n}  ${v}%`, lx + 40 * u, ly + i * 56 * u); ctx.globalAlpha = 1; });
  V.heading(ctx, s, '一座城的十年', 'DATA VISUALIZATION · 数据可视化', { x: lx, y: p ? 0.16 * s.H : 0.74 * s.H, k: seg(t, 1.8, 2.4) });
  V.source(ctx, s);
},
    ],
    DUR: [3.5, 4, 4, 3.5],
    play(i, ctx, t, s) {
      const k = i > 0 ? wk.ease.cubicInOut(wk.seg(t, 0, 0.6)) : 1;
      if (k >= 1) return this.scenes[i](ctx, t, s);
      ctx.save(); ctx.translate(-k * s.W, 0); this.scenes[i - 1](ctx, this.DUR[i - 1], s); ctx.restore();
      ctx.save(); ctx.translate((1 - k) * s.W, 0); this.scenes[i](ctx, t, s); ctx.restore();
    },
    // 横竖版共用的绘图区：返回 { x0, x1, y0, y1 }
    area(s) {
      const p = s.orientation === 'portrait';
      return p ? { x0: 0.12 * s.W, x1: 0.9 * s.W, y0: 0.3 * s.H, y1: 0.78 * s.H } : { x0: 0.1 * s.W, x1: 0.88 * s.W, y0: 0.28 * s.H, y1: 0.82 * s.H };
    },
  };
})();
