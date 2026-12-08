// 全片同一画面：城市夜景（近处一栋高楼，目标是第 4 列第 6 行那扇亮灯的窗）前悬浮的 HUD。
// 城市与界面各有一套取景（视差）；镜头只给全片时间 gt，取景与动画都是 gt 的纯函数（转场「连续」）。
(function () {
  const H = wk.hud, P = H.palette;
  const tower = (s) => ({ x: 0.42 * s.W, y: 0.3 * s.H, w: 0.17 * s.W, cols: 6, rows: 16, target: [3, 5] });
  const CITY = (tx, ty) => [
    [0, [0.5, 0.5, 1]], [2.9, [0.5, 0.5, 1.03]], [4.4, [0.46, 0.56, 1.14]], [7.0, [0.47, 0.55, 1.18]],
    [8.6, [tx, ty, 3.3]], [10.8, [tx, ty, 3.45]], [12.4, [0.5, 0.5, 1]], [15, [0.5, 0.5, 1]],
  ];
  // 扫描面板占画高一半；推到 1.8 倍时，上方标题和下方「示意」各留约 5% 边距。
  const HUDCAM = [[0, [0.5, 0.5, 1]], [2.9, [0.5, 0.5, 1]], [4.4, [0.14, 0.63, 1.76]], [7.0, [0.145, 0.63, 1.8]], [8.6, [0.5, 0.5, 1]], [15, [0.5, 0.5, 1]]];
  // 展开 / 收起：收起从 13.3 起逐块倒放
  const openAt = (gt, a, b, i) => wk.seg(gt, a, b) * (1 - wk.seg(gt, 13.3 + i * 0.12, 13.9 + i * 0.12));
  function tape(c, s, gt) {
    const u = s.u, x0 = 0.38 * s.W, x1 = 0.62 * s.W, y = 0.07 * s.H, hd = 128 + Math.sin(gt * 0.3) * 6, px = (x1 - x0) / 40;
    c.save();
    c.beginPath(); c.rect(x0, y - 30 * u, x1 - x0, 60 * u); c.clip();
    c.strokeStyle = C(P.cyan, 0.8); c.fillStyle = C(P.cyan, 0.85); c.lineWidth = 1.4 * u;
    c.font = wk.font('JetBrains Mono', Math.round(15 * u), '600'); c.textAlign = 'center';
    for (let d = Math.floor(hd - 22); d <= hd + 22; d++) {
      const x = (x0 + x1) / 2 + (d - hd) * px * 2, big = d % 5 === 0;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + (big ? 14 : 7) * u); c.stroke();
      if (d % 15 === 0) c.fillText(String((d + 360) % 360).padStart(3, '0'), x, y - 8 * u);
    }
    c.restore();
    c.fillStyle = P.magenta; c.beginPath(); c.moveTo(0.5 * s.W, y + 18 * u); c.lineTo(0.5 * s.W - 8 * u, y + 30 * u); c.lineTo(0.5 * s.W + 8 * u, y + 30 * u); c.closePath(); c.fill();
  }
  const C = (h, a) => wk.c2d.rgba(h, a);
  wk.film = {
    scene(ctx, s, gt) {
      const W = s.W, Hh = s.H, u = s.u, T = tower(s);
      const tw = H.towerWindow(T, 3, 5);
      const cv = H.camera(s, CITY(tw[0] / W, tw[1] / Hh), gt);
      H.city(ctx, s, cv, { t: gt, tower: T });
      const L = H.layer(s), c = L.ctx, hv = H.camera(s, HUDCAM, gt);
      H.apply(c, s, hv);
      H.frame(c, s, { k: wk.seg(gt, 0.2, 0.7) });
      if (gt > 0.3 && gt < 14.2) { c.save(); c.globalAlpha = wk.seg(gt, 0.3, 0.9) * (1 - wk.seg(gt, 13.5, 14.0)); tape(c, s, gt); c.restore(); }
      // 系统状态
      H.panel(c, {
        x: 0.04 * W, y: 0.1 * Hh, w: 0.24 * W, h: 0.22 * Hh, open: openAt(gt, 0.4, 1.2, 0), title: '系统状态', u,
        draw(g, r) {
          H.readout(g, { x: r.x, y: r.y + 62 * u, label: '信号强度', value: H.jumpNum(12, 98, wk.seg(gt, 1.0, 2.6), gt, { digits: 2 }) + '%', size: 32 * u, u });
          H.readout(g, { x: r.x + r.w * 0.52, y: r.y + 62 * u, label: '链路延迟', value: H.jumpNum(240, 18, wk.seg(gt, 1.0, 2.6), gt, { digits: 3, seed: 4 }) + 'ms', size: 32 * u, u });
          H.bars(g, { x: r.x, y: r.y + r.h * 0.6, w: r.w, h: r.h * 0.36, n: 18, t: gt, rate: 5, seed: 2, u });
        },
      });
      // 数据流
      H.panel(c, {
        x: 0.76 * W, y: 0.1 * Hh, w: 0.2 * W, h: 0.5 * Hh, open: openAt(gt, 0.8, 1.6, 1), title: '数据流', color: P.cyan, u,
        draw(g, r) { H.hex(g, { x: r.x, y: r.y, w: r.w, h: r.h, t: gt, speed: 3.2, size: 16 * u, seed: 7, u }); },
      });
      // 扫描（雷达）
      H.panel(c, {
        x: 0.04 * W, y: 0.38 * Hh, w: 0.24 * W, h: 0.5 * Hh, open: openAt(gt, 1.2, 2.0, 2), title: '扫描', u,
        draw(g, r) {
          const rr = Math.min(r.w, r.h - 30 * u) * 0.46;
          H.radar(g, { x: r.x + r.w / 2, y: r.y + rr + 10 * u, r: rr, t: gt, blips: [[0.6, 0.7], [2.2, 0.45], [3.9, 0.8], [5.1, 0.3], [-0.9, 0.55]], target: 4, lockAt: 6.0, u });
          g.fillStyle = C(P.cyan, 0.75); g.font = wk.font('Noto Sans SC', Math.round(15 * u), '500'); g.textBaseline = 'alphabetic';
          g.fillText('半径 2 公里 · 示意', r.x, r.y + r.h - 4 * u);
          if (gt >= 6.0) { g.fillStyle = P.magenta; g.textAlign = 'right'; g.fillText('发现目标 07', r.x + r.w, r.y + r.h - 4 * u); g.textAlign = 'left'; }
        },
      });
      // 波形
      H.panel(c, {
        x: 0.66 * W, y: 0.66 * Hh, w: 0.3 * W, h: 0.22 * Hh, open: openAt(gt, 1.6, 2.4, 3), title: '波形', u,
        draw(g, r) { H.wave(g, { x: r.x, y: r.y, w: r.w, h: r.h * 0.6, t: gt, u }); H.bars(g, { x: r.x, y: r.y + r.h * 0.68, w: r.w, h: r.h * 0.3, n: 28, t: gt, rate: 7, seed: 9, color: P.magenta, u }); },
      });
      // 中心准星
      const ringK = openAt(gt, 2.0, 2.8, 4) * (1 - wk.seg(gt, 7.2, 8.0) * 0.6);
      H.ring(c, { x: 0.5 * W, y: 0.47 * Hh, r: 0.12 * Hh, t: gt, open: ringK, u });
      // 锁定框（屏幕坐标，跟着目标窗走）
      c.setTransform(1, 0, 0, 1, 0, 0);
      const lk = wk.seg(gt, 8.6, 9.8);
      if (gt >= 8.6) {
        const [sx, sy] = H.toScreen(s, cv, tw[0], tw[1]), half = Math.max(tw[2], tw[3]) * 0.62 * cv.zoom;
        H.lock(c, { x: sx, y: sy, size: half, k: lk, t: gt, lockedAt: 9.8, label: '已锁定', u });
        const tagK = wk.seg(gt, 8.8, 9.2) * (1 - wk.seg(gt, 11.0, 11.4));
        if (tagK > 0) {
          c.save(); c.globalAlpha = tagK;
          const lx = sx - half * 1.0 - 280 * u, ly = sy + half * 0.2;
          H.readout(c, { x: lx, y: ly, label: '距离', value: H.jumpNum(1840, 420, lk, gt, { digits: 4, seed: 11 }) + 'm', size: 40 * u, color: lk >= 1 ? P.magenta : P.white, u });
          H.readout(c, { x: lx, y: ly + 92 * u, label: '高度', value: H.jumpNum(10, 63, lk, gt, { digits: 3, seed: 12 }) + 'm', size: 30 * u, u });
          c.strokeStyle = C(P.cyan, 0.7); c.lineWidth = 1.4 * u;
          c.beginPath(); c.moveTo(lx + 200 * u, ly - 20 * u); c.lineTo(sx - half * 1.15, sy); c.stroke();
          c.restore();
        }
      }
      // 状态栏
      H.statusbar(c, { x: 0.2 * W, y: 0.885 * Hh, w: 0.6 * W, h: 0.065 * Hh, k: wk.seg(gt, 13.8, 14.5), items: ['目标已锁定', '信号 98%', '城区 07 · 示意'], t: gt, u });
      // 故障：12.7–13.05，界面层在 12.82–12.9 闪断一下
      const gk = wk.seg(gt, 12.7, 12.78) * (1 - wk.seg(gt, 12.97, 13.05));
      const alpha = gt > 12.82 && gt < 12.9 ? 0.3 : 1;
      H.compose(ctx, s, L, { t: gt, alpha, glitch: gk, sweep: 5 });
    },
  };
})();
