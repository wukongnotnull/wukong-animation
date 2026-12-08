// 《李萨如》全片同一台示波器：信号按全片时间 τ 写成纯函数，四个阶段交叠淡入淡出；
// 取景在四个机位之间连续推拉（连续转场）。
(function () {
  const O = wk.osc, TAU = Math.PI * 2;
  const F = 0.8; // 李萨如的基准频率（Hz，画面上的光点速度）

  // 分段线性函数 v(τ) 从 0 到 τ 的积分：频率随时间变化时，相位 = 2π·∫f，形变才平滑
  function integ(keys, tau) {
    let acc = 0, t0 = 0, v0 = keys[0][1];
    for (const [t1, v1] of keys) {
      if (tau <= t0) break;
      const te = Math.min(tau, t1);
      if (te > t0) { const ve = t1 > t0 ? v0 + (v1 - v0) * (te - t0) / (t1 - t0) : v1; acc += (v0 + ve) / 2 * (te - t0); }
      t0 = t1; v0 = v1;
    }
    if (tau > t0) acc += v0 * (tau - t0);
    return acc;
  }
  const FX = [[0, 1], [6.4, 1], [7.0, 2]];
  const FY = [[0, 1], [4.6, 1], [5.2, 2], [6.4, 2], [7.0, 3]];
  const val = (keys, t) => wk.keys(t, keys, 'sineInOut');
  const phase = (t) => Math.PI / 2 + 0.55 * t;
  const HARM = Array.from({ length: 12 }, (_, i) => 8.3 + i * 0.26);
  const harmW = (i, t) => wk.seg(t, HARM[i], HARM[i] + 0.3, 'sineInOut');
  const rose = (t) => (t < 12.9 ? [2, 3, wk.seg(t, 12.3, 12.9, 'sineInOut')] : [3, 5, wk.seg(t, 13.5, 14.1, 'sineInOut')]);

  const stage = {
    sweep: (gt) => 1 - wk.seg(gt, 3.4, 4.2),
    liss: (gt) => wk.seg(gt, 3.5, 4.3) * (1 - wk.seg(gt, 8.0, 8.6)),
    square: (gt) => wk.seg(gt, 8.1, 8.7) * (1 - wk.seg(gt, 11.3, 11.9)),
    rose: (gt) => wk.seg(gt, 11.5, 12.1),
  };
  const sig = {
    sweep(tau) {
      const ph = (((tau - 0.3) / 1.5) % 1 + 1) % 1;
      return [-5 + 10 * ph, 2.5 * wk.seg(tau, 0.2, 1.6, 'sineOut') * Math.sin(TAU * 2 * ph)];
    },
    liss(tau) {
      return [3 * Math.sin(TAU * F * integ(FX, tau) + phase(tau)), 3 * Math.sin(TAU * F * integ(FY, tau))];
    },
    square(tau) {
      const ph = ((tau / 0.1) % 1 + 1) % 1, x = -5 + 10 * ph, th = (TAU * x) / 4;
      let y = 0;
      for (let i = 0; i < 12; i++) { const k = 2 * i + 1; y += harmW(i, tau) * Math.sin(k * th) / k; }
      return [x, 2.2 * (4 / Math.PI) * y];
    },
    rose(tau) {
      const [k1, k2, m] = rose(tau), th = TAU * 0.9 * tau, r = 3.3 * ((1 - m) * Math.cos(k1 * th) + m * Math.cos(k2 * th));
      return [r * Math.cos(th), r * Math.sin(th)];
    },
  };

  function views(s) {
    const L = O.layout(s), [x, y, w, h] = L.screen, d = w / 10, cx = x + w / 2, cy = y + h / 2;
    return {
      full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
      mid: { cx, cy: 0.5 * s.H, zoom: 1.1 },
      close: { cx, cy, zoom: 1.62 },
      edge: { cx: cx + 0.35 * d, cy: cy - 1.55 * d, zoom: 3.4 },
    };
  }

  function camera(s, gt) {
    const V = views(s);
    if (gt < 4.6) return O.blend(V.mid, { ...V.mid, zoom: 1.16 }, wk.seg(gt, 0, 4.6));
    if (gt < 8) return O.blend({ ...V.mid, zoom: 1.16 }, V.close, wk.seg(gt, 5.2, 6.4, 'sineInOut'));
    if (gt < 11.5) return O.blend(V.close, V.edge, wk.seg(gt, 9.4, 10.9, 'sineInOut'));
    return O.blend(V.edge, V.full, wk.seg(gt, 11.5, 13.9, 'sineInOut'));
  }

  function readouts(gt) {
    const fx = Math.round(val(FX, gt)), fy = Math.round(val(FY, gt));
    const n = HARM.filter((h) => gt >= h + 0.15).length;
    if (stage.rose(gt) > 0.5) { const [k1, k2, m] = rose(gt); return ['极坐标', `r = cos ${m < 0.5 ? k1 : k2}θ`, `瓣 ${(m < 0.5 ? k1 : k2) % 2 ? (m < 0.5 ? k1 : k2) : 2 * (m < 0.5 ? k1 : k2)}`, '0.9 Hz']; }
    if (stage.square(gt) > 0.5) return ['Y-T', '方波逼近', `谐波 N ${Math.max(1, n)}`, `最高 ${2 * Math.max(1, n) - 1}f`];
    if (stage.liss(gt) > 0.5) return ['X-Y', `X:Y ${fx}:${fy}`, `φ ${Math.round(((phase(gt) * 180) / Math.PI) % 360)}°`, `${(F * fx).toFixed(1)} / ${(F * fy).toFixed(1)} Hz`];
    return ['Y-T', '正弦', '2.5 格', '1.5 s / 屏'];
  }

  function knobs(gt) {
    const r = rose(gt), k = stage.rose(gt) > 0 ? (1 - r[2]) * r[0] + r[2] * r[1] : 0;
    return [0.12 + 0.2 * val(FX, gt), 0.12 + 0.2 * val(FY, gt), ((phase(gt) % TAU) + TAU) % TAU / TAU, Math.max(0.1 + 0.7 * wk.seg(gt, HARM[0], HARM[11] + 0.3), k / 6)];
  }

  wk.film = {
    render(ctx, s) {
      const gt = s.gt, v = camera(s, gt), L = O.layout(s);
      O.camera(ctx, s, v, () => {
        O.chassis(ctx, s, { labels: ['频率 X', '频率 Y', '相位', '谐波 / 瓣'], plate: 'XY-2' });
        O.lamp(ctx, s, 1);
        const mode = stage.rose(gt) > 0.5 ? '极坐标' : stage.square(gt) > 0.5 ? 'Y-T' : stage.liss(gt) > 0.5 ? 'X-Y' : 'Y-T';
        O.screen(ctx, s, { label: ['CH1 1 V/格', mode] });
        const g = stage;
        O.trace(ctx, s, { fn: sig.sweep, t: gt, span: 1.4, decay: 0.45, gain: g.sweep(gt) });
        O.trace(ctx, s, { fn: sig.liss, t: gt, span: 1.3, decay: 0.4, floor: 0.22, gain: g.liss(gt), steps: 1100 });
        O.trace(ctx, s, { fn: sig.square, t: gt, span: 0.1, floor: 1, gain: 0.85 * g.square(gt), steps: 1400, dot: false });
        O.trace(ctx, s, { fn: sig.rose, t: gt, span: 1.12, decay: 0.4, floor: 0.25, gain: g.rose(gt), steps: 1100 });
        O.glyphs(ctx, s, '李 萨 如', { x: 0, y: 3.0, size: 56 * s.u, alpha: wk.seg(gt, 0.4, 1.2) * (1 - wk.seg(gt, 2.6, 3.4)) });
        O.readout(ctx, s, readouts(gt));
        knobs(gt).forEach((kv, i) => O.knob(ctx, { ...L.knobs[i], value: kv }));
      });
      O.finish(ctx, s, v);
    },
  };
})();
