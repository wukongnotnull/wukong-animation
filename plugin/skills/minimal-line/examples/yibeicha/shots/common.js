// 全片一根线：桌面 → 左杯壁 → 半道杯沿 → 热气（升起又落回）→ 另半道杯沿 → 右杯壁与把手 → 桌面 → 一片叶 → 走出画面。
// 线分段平滑后拼接（段与段的接点是尖角）；把手处有一小段沿原线折返。线的进度用全片时间。
(function () {
  const M = wk.minimal;
  const memo = {};
  function line(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const W = s.W, H = s.H, u = s.u, cx = 0.4 * W, base = 0.72 * H, R = 175 * u, B = 122 * u, h = 235 * u;
    const wx = (d) => R - ((R - B) * d) / h; // 杯壁在距杯口 d 处的半宽
    const top = base - h;
    const segs = [
      // A：桌面走来，爬上左杯壁，杯沿走到中间
      M.smooth([[0, base], [cx - 560 * u, base], [cx - B - 60 * u, base], [cx - B - 8 * u, base - 6 * u], [cx - wx(150 * u), base - 80 * u], [cx - wx(40 * u), top + 40 * u], [cx - R, top + 4 * u], [cx - R + 16 * u, top], [cx - 100 * u, top + 3 * u], [cx - 20 * u, top]], 12),
      // B：热气——S 形升起，顶上打个弯，再 S 形落回杯沿
      M.smooth([[cx - 20 * u, top], [cx - 30 * u, top - 60 * u], [cx + 8 * u, top - 130 * u], [cx - 34 * u, top - 200 * u], [cx + 4 * u, top - 270 * u], [cx + 34 * u, top - 300 * u], [cx + 60 * u, top - 262 * u], [cx + 30 * u, top - 195 * u], [cx + 68 * u, top - 128 * u], [cx + 34 * u, top - 62 * u], [cx + 44 * u, top]], 12),
      // C1：杯沿走完，右杯壁下到把手上端
      M.smooth([[cx + 44 * u, top], [cx + 110 * u, top + 3 * u], [cx + R - 16 * u, top], [cx + R, top + 4 * u], [cx + wx(55 * u), top + 55 * u]], 12),
      // C2：把手上端到下端的一段杯壁
      [[cx + wx(55 * u), top + 55 * u], [cx + wx(150 * u), top + 150 * u]],
      // 把手：从下端绕出去，回到上端
      M.smooth([[cx + wx(150 * u), top + 150 * u], [cx + R + 28 * u, top + 168 * u], [cx + R + 84 * u, top + 124 * u], [cx + R + 80 * u, top + 62 * u], [cx + R + 30 * u, top + 44 * u], [cx + wx(55 * u), top + 55 * u]], 12),
      // 沿原线折返到把手下端
      [[cx + wx(55 * u), top + 55 * u], [cx + wx(150 * u), top + 150 * u]],
      // C3：右杯壁落回桌面，向右走到叶子根
      M.smooth([[cx + wx(150 * u), top + 150 * u], [cx + B + 8 * u, base - 6 * u], [cx + B + 60 * u, base], [0.6 * W, base], [0.655 * W, base]], 12),
      // 叶：上缘鼓起到叶尖
      M.smooth([[0.655 * W, base], [0.662 * W, base - 70 * u], [0.71 * W, base - 150 * u], [0.79 * W, base - 190 * u]], 14),
      // 叶：下缘回到桌面，走出画面
      M.smooth([[0.79 * W, base - 190 * u], [0.775 * W, base - 110 * u], [0.735 * W, base - 40 * u], [0.705 * W, base], [0.8 * W, base], [W, base]], 14),
    ];
    const pts = [], mark = [];
    let L = 0;
    segs.forEach((sg) => {
      sg.forEach((p, i) => { if (pts.length && i === 0) return; if (pts.length) L += Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]); pts.push(p); });
      mark.push(L);
    });
    const f = mark.map((m) => m / L);
    // 各拍画到哪：半道杯沿、热气落回、茶杯完成、叶子完成、走出画面
    const to = [[0, 0.03], [3.4, f[0], 'sineInOut'], [6.3, f[1], 'sineInOut'], [8.0, f[6] - 0.04, 'sineInOut'], [10.8, f[8] - 0.06, 'sineInOut'], [12.2, 1, 'sineInOut']];
    return (memo[key] = { pts, to, cx, base, top });
  }
  wk.film = {
    views(s) { const g = line(s); return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, steam: { cx: g.cx + 20 * s.u, cy: g.top - 60 * s.u, zoom: 1.6 }, leaf: { cx: 0.62 * s.W, cy: g.base - 110 * s.u, zoom: 1.35 } }; },
    scene(ctx, s, v, st) {
      const u = s.u, g = line(s);
      ctx.save();
      wk.vg.view(ctx, s, v);
      M.paper(ctx, s);
      M.stroke(ctx, g.pts, { to: wk.vg.track(g.to, s.gt), width: 4 * u });
      M.dot(ctx, 0.8 * s.W, 0.22 * s.H, 46 * u, st.sun ?? 0);
      ctx.restore();
      if ((st.cap ?? 0) > 0) M.caption(ctx, '慢 慢 喝', { x: 0.8 * s.W, y: 0.88 * s.H, size: 40 * u, align: 'center', rise: st.cap });
    },
  };
})();
