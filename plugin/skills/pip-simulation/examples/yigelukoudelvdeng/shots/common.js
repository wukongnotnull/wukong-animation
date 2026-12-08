// 《一个路口的绿灯》：四个镜头是同一场路网车流模拟；主画面、小窗、换位都按全片时间 s.gt 写在这里。
// 路网与车流全部虚构（3 条横路 × 4 条竖路，12 个路口，信号周期 24 秒）；模拟在首帧按参数预先算好，之后只查表。
(function () {
  const P = wk.pip, C = P.palette;
  const ROWS = 'ABC';
  // 东西向绿灯开始时刻：中间一排同时放行（上游放出的车队正好在 B3 红灯时到达），上下两排错开
  const off = (i, j) => (((8.3 + (i - 1) * 7 + (j - 2) * (i === 1 ? 0 : 4)) % 24) + 24) % 24;
  const SIM = {
    xs: [0, 150, 300, 450], ys: [0, 120, 240], ext: [-90, -80, 540, 320], cycle: 24, amber: 1.5,
    offsets: [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => off(i, j))),
    cars: { x: [[14, 12], [30, 14], [12, 14]], y: [[8, 8], [9, 8], [8, 9], [8, 8]] },
    t0: -24, t1: 17.5, warmup: 60, fps: 30, seed: 7,
  };
  const FI = 1, FJ = 2, GREEN = 8.3; // 主角：路口 B3 的东行进口，8.3 秒变绿

  // ---------- 时间表（全片秒） ----------
  const T = {
    title: [0.3, 1.0], legend: [0.8, 1.4], clock: [0.5, 1.1], ring: [2.4, 3.2], titleOut: [6.8, 7.3],
    pip1: [4.4, 5.1], lead1: [4.9, 5.4], pip2: [5.5, 6.2], lead2: [6.0, 6.5], noteRed: [6.4, 6.9],
    swap: [7.3, 8.1], netIn: [8.0, 8.6], toST: [8.1, 8.6], count: [7.9, 8.3], noteWave: [9.6, 10.1],
    stOut: [11.7, 12.1], swapBack: [11.9, 12.8], sparks: [13.0, 14.6], caption: [14.8, 15.4],
  };
  const NET = { cx: 225, cy: 120, span: 600 };
  const ZOOM = { cx: 279, cy: 122, span: 72 };

  wk.film = {
    play(ctx, s) {
      const t = s.gt, u = s.u, W = s.W, H = s.H, seg = (k, e) => wk.seg(t, k[0], k[1], e);
      const sim = P.traffic(SIM), plan = P.cityPlan(sim, { seed: 3, parks: [[0, 0], [2, 3], [1, 4]] });
      const ln = sim.lane('x', FI, 1), FX = [SIM.xs[FJ], SIM.ys[FI]];
      const wave = wk.film._wave || (wk.film._wave = sim.wave(ln, FJ, GREEN));
      const full = { x: 0, y: 0, w: W, h: H, r: 0 };
      const portrait = s.orientation === 'portrait';
      const pip1R = portrait ? { x: 36 * u, y: H - 36 * u - 420 * u, w: W - 72 * u, h: 420 * u, r: 16 * u } : { x: W - 48 * u - 680 * u, y: H - 48 * u - 380 * u, w: 680 * u, h: 380 * u, r: 16 * u };
      const pip2R = portrait ? { x: 36 * u, y: 140 * u, w: W - 72 * u, h: 300 * u, r: 16 * u } : { x: W - 48 * u - 540 * u, y: 110 * u, w: 540 * u, h: 310 * u, r: 16 * u };
      const netR = portrait ? { x: 36 * u, y: H - 36 * u - 330 * u, w: W - 72 * u, h: 330 * u, r: 16 * u } : { x: 48 * u, y: H - 48 * u - 330 * u, w: 560 * u, h: 330 * u, r: 16 * u };

      // 画一个视图：底图、信号、车
      const view = (g, rect, v, detail) => {
        const cam = P.cam(rect, v);
        g.save(); cam.apply(g);
        P.city(g, sim, plan, { detail });
        P.signals(g, sim, t, { width: detail > 0.5 ? 0.9 : 1.6 });
        P.cars(g, sim, t, { big: detail });
        g.restore();
        return cam;
      };
      const netView = P.path([[0, 0, NET], [4.8, 3.3, { cx: 330, cy: 145, span: 420 }], [7.5, 4.8, { cx: 326, cy: 144, span: 408 }]], Math.min(t, 7.5));
      const zoomView = P.path([[0, 0, ZOOM], [12, 8.2, { cx: 276, cy: 122, span: 76 }]], t);

      // 换位：B3 放大窗变成主画面（7.3–8.1），路网缩成左下小窗（8.0–8.6）；11.9–12.8 路网小窗再放大回主画面
      const kSwap = seg(T.swap, 'cubicInOut'), kBack = seg(T.swapBack, 'cubicInOut');
      if (t < T.swap[1] || kBack >= 1) {
        // 主画面：路网
        const nv = kBack >= 1 ? P.blend(NET, { cx: 228, cy: 124, span: 588 }, wk.ease.sineInOut(wk.seg(t, 12.8, 17))) : netView;
        P.clip(ctx, full, (g) => view(g, full, nv, 0));
      } else {
        // 主画面：B3 东行进口放大
        P.clip(ctx, full, (g) => view(g, full, zoomView, 1));
      }
      const camNet = P.cam(full, t < T.swap[1] ? netView : NET);
      const fx = camNet.map(FX);

      // ----- 开场：标题、图例、时钟、主角路口高亮 -----
      if (t < T.swap[0] || kBack >= 1) {
        P.title(ctx, s, { x: 48 * u, y: 40 * u, title: '路网车流模拟', sub: '3 × 4 路网 · 12 个路口 · 信号周期 24 秒 · 数据示意', k: seg(T.title) * (1 - seg(T.titleOut)) });
        P.legend(ctx, s, { x: 48 * u, y: H - 88 * u, k: seg(T.legend) * (1 - seg([12.9, 13.3])) * (1 - kSwap) });
        if (t < T.swap[0]) {
          const kr = seg(T.ring) * (1 - seg(T.pip1));
          if (kr > 0) { ctx.save(); ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5 * u; ctx.globalAlpha = kr; ctx.beginPath(); ctx.arc(fx[0], fx[1], (28 + 10 * Math.sin(t * 6)) * u, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); P.note(ctx, s, { x: fx[0] + 40 * u, y: fx[1] - 70 * u, text: '路口 B3', k: kr, color: C.accent }); }
        }
      }
      // 路口编号（全景时）
      const kLab = (1 - seg([3.3, 3.8])) * seg([1.0, 1.6]) + (kBack >= 1 ? seg([12.8, 13.2]) * (1 - seg([12.95, 13.4])) : 0);
      if (kLab > 0 && t < T.swap[0]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const p = camNet.map([SIM.xs[j], SIM.ys[i]]); P.text(ctx, ROWS[i] + (j + 1), p[0] + 12 * u, p[1] - 14 * u, { size: 14 * u, weight: '700', color: C.sub, alpha: kLab }); }

      // ----- 小窗 1：B3 放大（s02），换位成主画面（s03） -----
      if (t < T.swap[1]) {
        const R = kSwap > 0 ? P.lerpRect(pip1R, full, kSwap) : pip1R;
        const body = P.window(ctx, s, { rect: R, title: '路口 B3 · 东行进口', sub: '放大 ×2', k: seg(T.pip1), bar: 1 - kSwap }, (g, b) => view(g, { x: R.x, y: R.y, w: R.w, h: R.h }, zoomView, 1));
        if (kSwap === 0 && body) P.leader(ctx, s, pip1R, fx, { k: seg(T.lead1) });
      }
      // ----- 小窗 2：排队长度曲线（s02），换成时空图（s03） -----
      const kST = seg(T.toST);
      const kP2 = seg(T.pip2) * (1 - seg(T.stOut));
      if (kP2 > 0) {
        const qData = []; for (let tt = -20; tt <= 17.5; tt += 0.25) qData.push([tt, sim.queueLane(ln, FJ, tt)]);
        const bands = []; for (let tt = -20; tt < 17.5; tt += 0.5) { const st = sim.signal(FI, FJ, 'x', tt); bands.push([tt, tt + 0.5, st === 'g' ? C.go : st === 'a' ? C.amber : C.stop]); }
        const body = P.window(ctx, s, { rect: pip2R, title: kST < 0.5 ? '排队长度 · B3 东行' : '时空图 · B3 东行车道', sub: kST < 0.5 ? '实时' : '每条线是一辆车', k: kP2 }, (g, b) => {
          if (kST < 1) { g.save(); g.globalAlpha = 1 - kST; P.chart(g, s, b, { series: [{ data: qData, color: C.accent, fill: 'rgba(37,99,235,0.10)', unit: '辆' }], t0: -20, t1: 17.5, y1: 10, now: t, yLabel: '排队（辆）', xLabel: '时间 →', bands, k: 1 }); g.restore(); }
          if (kST > 0) { g.save(); g.globalAlpha = kST; const started = wave.filter((w) => w[0] <= t).length; P.spacetime(g, s, b, sim, ln, FJ, { t0: 4, t1: 15, d0: -60, d1: 20, now: t, k: 1, wave, waveK: started / wave.length }); g.restore(); }
        });
        if (t < T.swap[0] && body) P.leader(ctx, s, pip2R, camNet.map([SIM.xs[FJ] - 30, SIM.ys[FI] + 2]), { k: seg(T.lead2) });
      }
      if (t < T.swap[0]) P.note(ctx, s, { x: fx[0] - 260 * u, y: fx[1] + 60 * u, text: '红灯 · 排队越来越长', k: seg(T.noteRed) * (1 - seg([7.0, 7.3])), color: C.stop, point: camNet.map([SIM.xs[FJ] - 26, SIM.ys[FI] + 2]) });

      // ----- s03：放大画面上的标注 -----
      if (t >= T.swap[0] && kBack < 1) {
        const cz = P.cam(full, zoomView), ka = seg([8.0, 8.4]) * (1 - kBack);
        // 信号牌
        const st = sim.signal(FI, FJ, 'x', t), sp = cz.map(sim.world(ln, ln.stops[FJ] + 1.2));
        const left = GREEN - t;
        P.note(ctx, s, { x: sp[0] + 30 * u, y: sp[1] + 70 * u, text: st === 'g' ? '绿灯' : `红灯 · 还有 ${Math.max(0, left).toFixed(1)} 秒`, k: ka, color: st === 'g' ? C.go : C.stop, point: [sp[0], sp[1] + 12 * u] });
        // 排队顺序：编号圆点，起步后变蓝并写出起步时刻
        wave.forEach(([ts, , k], n) => {
          const { s: ss } = sim.car(ln, k, t), p = cz.map(sim.world(ln, ss - sim.LEN / 2)), on = t >= ts;
          if (p[0] < -40 * u || p[0] > W + 40 * u) return;
          const y = p[1] - 46 * u, a = ka * wk.seg(t, 8.0 + n * 0.08, 8.3 + n * 0.08);
          if (a <= 0) return;
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = on ? C.accent : C.sub; ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.moveTo(p[0], y + 14 * u); ctx.lineTo(p[0], p[1] - 16 * u); ctx.stroke();
          ctx.fillStyle = on ? C.accent : '#FFFFFF'; ctx.beginPath(); ctx.arc(p[0], y, 14 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
          P.text(ctx, String(n + 1), p[0], y + 1 * u, { size: 15 * u, family: 'Inter', weight: '700', color: on ? '#FFFFFF' : C.ink, align: 'center', alpha: a });
          if (on) P.text(ctx, `+${(ts - GREEN).toFixed(1)} s`, p[0], y - 26 * u, { size: 14 * u, family: 'Inter', weight: '700', color: C.accent, align: 'center', alpha: a * wk.seg(t, ts, ts + 0.3) });
        });
        // 起步波：最近一辆起步的车的位置，一道往后移的竖带
        const started = wave.filter((w) => w[0] <= t);
        if (started.length) {
          const [ts, d] = started[started.length - 1], nxt = wave[started.length], dd = nxt ? wk.lerp(d, nxt[1], wk.seg(t, ts, nxt[0])) : d;
          const wx = cz.map(sim.world(ln, ln.stops[FJ] - dd))[0], y0 = cz.map([0, SIM.ys[FI] - 6])[1], y1 = cz.map([0, SIM.ys[FI] + 6])[1];
          ctx.save(); ctx.globalAlpha = ka * 0.9; const gr = ctx.createLinearGradient(wx - 60 * u, 0, wx + 20 * u, 0); gr.addColorStop(0, 'rgba(37,99,235,0)'); gr.addColorStop(1, 'rgba(37,99,235,0.28)');
          ctx.fillStyle = gr; ctx.fillRect(wx - 60 * u, y0, 80 * u, y1 - y0); ctx.fillStyle = C.accent; ctx.fillRect(wx + 18 * u, y0 - 10 * u, 3 * u, y1 - y0 + 20 * u); ctx.restore();
          P.note(ctx, s, { x: wx - 20 * u, y: y0 - 120 * u, text: '← 起步波往后传，约 6 m/s', k: seg(T.noteWave) * ka, color: C.accent, align: 'center' });
        }
        P.title(ctx, s, { x: 48 * u, y: 40 * u, title: '路口 B3 · 东行进口', sub: '放大 ×6 · 颜色是车速 · 数据示意', k: ka });
      }
      // ----- 小窗 3：路网（s03 左下），换位放大回主画面（s04） -----
      if (t >= T.netIn[0] && kBack < 1) {
        const R = kBack > 0 ? P.lerpRect(netR, full, kBack) : netR;
        P.window(ctx, s, { rect: R, title: '全路网', sub: '12 个路口', k: seg(T.netIn), bar: 1 - kBack, from: { x: netR.x - netR.w * 0.3, y: netR.y, w: netR.w, h: netR.h, r: netR.r } }, (g) => {
          const cam = view(g, { x: R.x, y: R.y, w: R.w, h: R.h }, { ...NET, span: wk.lerp(640, 600, kBack) }, 0);
          // 当前放大区域
          const a = cam.map([zoomView.cx - zoomView.span / 2, zoomView.cy - zoomView.span * H / W / 2]), b = cam.map([zoomView.cx + zoomView.span / 2, zoomView.cy + zoomView.span * H / W / 2]);
          g.save(); g.strokeStyle = C.accent; g.lineWidth = 2 * u; g.globalAlpha = 1 - kBack; g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.restore();
        });
      }

      // ----- s04：每个路口旁的小曲线 -----
      if (kBack >= 1) {
        for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
          const p = camNet.map([SIM.xs[j], SIM.ys[i]]), n = i * 4 + j, kk = wk.stagger(t, n, 12, T.sparks[0], T.sparks[1], 0.6);
          if (kk <= 0) continue;
          const data = []; for (let tt = -20; tt <= 17.5; tt += 0.5) data.push([tt, sim.queue(i, j, tt)]);
          P.spark(ctx, s, { x: p[0] + 14 * u, y: p[1] + 14 * u, title: `${ROWS[i]}${j + 1}`, data, t0: -20, t1: 17.5, y1: 16, now: t, k: kk, hot: i === FI && j === FJ ? 1 : 0, color: i === FI && j === FJ ? C.accent : C.sub });
        }
        P.note(ctx, s, { x: W / 2, y: H - 92 * u, text: '同一个绿灯，排队要过好几秒才散开 · 数据示意', k: seg(T.caption), align: 'center', size: 22 });
      }
      P.clock(ctx, s, { x: W - 124 * u, y: 25 * u, t: 480 + t, k: seg(T.clock) });
      P.sample(ctx, s);
    },
  };
})();
