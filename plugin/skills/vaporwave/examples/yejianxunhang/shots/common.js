// 全片同一片数字原野：渐变天空、切缝落日、线框远山、滚动的网格地面、棕榈、石膏柱 / 立方体 / 球、
// 弹出的老式电脑窗口与任务栏。镜头只给全片时间 gt，取景与动画都是 gt 的纯函数（转场「连续」）。
(function () {
  const V = wk.vapor, P = V.palette;
  const CAM = [
    [0, [0.5, 0.5, 1]], [2.6, [0.5, 0.515, 1.04]], [4.5, [0.63, 0.545, 1.8]], [7.0, [0.61, 0.54, 1.86]],
    [8.8, [0.5, 0.415, 1.5]], [10.9, [0.5, 0.42, 1.55]], [12.6, [0.5, 0.5, 1]], [15, [0.5, 0.5, 1]],
  ];
  wk.film = {
    scene(ctx, s, gt) {
      const W = s.W, H = s.H, u = s.u, hz = 0.6 * H;
      const v = V.camera(s, CAM, gt);
      V.view(ctx, s, v);
      V.sky(ctx, s, { horizon: hz });
      V.sun(ctx, s, { x: 0.5 * W, y: hz - 0.16 * H, r: 0.21 * H, t: gt, speed: 0.3 });
      V.mountains(ctx, s, { horizon: hz, x0: -0.05 * W, x1: 0.42 * W, height: 0.17 * H, seed: 3 });
      V.mountains(ctx, s, { horizon: hz, x0: 0.6 * W, x1: 1.05 * W, height: 0.13 * H, seed: 8 });
      V.grid(ctx, s, { horizon: hz, t: gt, speed: 0.9 });
      // 棕榈剪影（远的小、近的大）
      V.palm(ctx, { x: 0.79 * W, y: 0.7 * H, h: 0.42 * H, lean: -0.32, t: gt, seed: 4, u });
      V.palm(ctx, { x: 0.71 * W, y: 0.66 * H, h: 0.26 * H, lean: 0.22, t: gt, seed: 9, u });
      V.palm(ctx, { x: 0.12 * W, y: 0.74 * H, h: 0.5 * H, lean: 0.28, t: gt, seed: 2, u });
      V.palm(ctx, { x: 0.22 * W, y: 0.67 * H, h: 0.28 * H, lean: -0.12, t: gt, seed: 6, u });
      // 漂浮的石膏几何体
      V.cube(ctx, { x: 0.3 * W, y: 0.36 * H + Math.sin(gt * 0.9) * 8 * u, size: 0.045 * H, ax: gt * 0.35 + 0.5, ay: gt * 0.5, u });
      V.sphere(ctx, { x: 0.84 * W, y: 0.3 * H + Math.sin(gt * 0.8 + 1) * 7 * u, r: 0.04 * H });
      // 石膏柱
      V.column(ctx, { x: 0.63 * W, y: 0.9 * H, h: 0.62 * H, r: 0.042 * H, angle: gt * 0.32, step: 1.2 * u / v.zoom, u });
      // 片名
      const tIn = wk.seg(gt, 0.6, 1.6, 'cubicOut'), tOut = 1 - wk.seg(gt, 2.8, 3.4), tEnd = wk.seg(gt, 13.6, 14.4, 'cubicOut');
      if (tIn * tOut > 0 || tEnd > 0) {
        ctx.save(); ctx.globalAlpha = Math.max(tOut, tEnd);
        V.chrome(ctx, '夜间巡航', { x: 0.5 * W, y: 0.2 * H, size: 0.15 * H, reveal: Math.max(tIn * (tOut > 0 ? 1 : 0), tEnd), u });
        V.wide(ctx, 'ＮＩＧＨＴ　ＣＲＵＩＳＥ', { x: 0.5 * W, y: 0.32 * H, size: 0.036 * H, color: P.cyan, tracking: 0.45, reveal: Math.max(wk.seg(gt, 1.0, 1.9) * (tOut > 0 ? 1 : 0), wk.seg(gt, 13.9, 14.6)) });
        ctx.restore();
      }
      // 任务栏（拉回时从底部升起）
      const tbK = wk.seg(gt, 11.8, 12.3, 'cubicOut'), tbh = 0.055 * H, tby = H - tbh * tbK;
      const minK = wk.seg(gt, 12.4, 13.5);
      if (tbK > 0) V.taskbar(ctx, { x: 0, y: tby, w: W, h: tbh, tasks: [{ label: '巡航 · 欢迎', k: wk.seg(gt, 13.2, 13.6) }], clock: '03:00', u });
      // 窗口
      const wx = 0.27 * W, wy = 0.22 * H, ww = 0.46 * W, wh = 0.38 * H;
      const openK = wk.seg(gt, 8.3, 8.9);
      if (openK > 0) {
        const clickK = wk.hold(gt, 10.35, 10.55);
        V.window(ctx, {
          x: wx, y: wy, w: ww, h: wh, title: '巡航 · 欢迎', open: openK, min: minK, target: [140 * u, tby + 5 * u, 240 * u, tbh - 10 * u], u,
          draw(c, r) {
            const k = wk.seg(gt, 8.9, 9.3);
            c.save(); c.globalAlpha *= k;
            // 图标：小显示器，屏里一轮切缝落日
            const ix = r.x + 0.08 * r.w, iy = r.y + 0.12 * r.h, iw = 0.2 * r.w, ih = 0.36 * r.h;
            V.bevel(c, ix, iy, iw, ih, { u });
            const sg = c.createLinearGradient(0, iy, 0, iy + ih * 0.8);
            sg.addColorStop(0, P.violet); sg.addColorStop(1, P.pink);
            c.fillStyle = sg; c.fillRect(ix + 8 * u, iy + 8 * u, iw - 16 * u, ih * 0.8 - 8 * u);
            c.save(); c.beginPath(); c.rect(ix + 8 * u, iy + 8 * u, iw - 16 * u, ih * 0.8 - 8 * u); c.clip();
            V.sun(c, s, { x: ix + iw / 2, y: iy + ih * 0.62, r: iw * 0.26, t: gt, speed: 0.5, slits: 4 });
            c.restore();
            c.fillStyle = P.uiDark; c.fillRect(ix + iw * 0.3, iy + ih, iw * 0.4, 10 * u);
            c.fillStyle = P.text; c.textBaseline = 'middle';
            c.font = wk.font('Noto Sans SC', Math.round(0.11 * r.h), '900');
            c.fillText('欢迎回来', r.x + 0.34 * r.w, r.y + 0.24 * r.h);
            c.font = wk.font('Noto Sans SC', Math.round(0.058 * r.h), '500');
            c.fillStyle = '#333333';
            c.fillText('夜航系统已就绪。', r.x + 0.34 * r.w, r.y + 0.42 * r.h);
            c.fillText('目的地：午夜海岸（示意）', r.x + 0.34 * r.w, r.y + 0.53 * r.h);
            // 进度条
            const pk = wk.seg(gt, 9.1, 10.1);
            V.bevel(c, r.x + 0.34 * r.w, r.y + 0.63 * r.h, 0.58 * r.w, 0.08 * r.h, { u, pressed: true, fill: '#FFFFFF' });
            const cells = Math.floor(pk * 16);
            c.fillStyle = P.title0;
            for (let i = 0; i < cells; i++) c.fillRect(r.x + 0.345 * r.w + 4 * u + i * (0.57 * r.w / 16), r.y + 0.645 * r.h, 0.57 * r.w / 16 - 6 * u, 0.05 * r.h);
            V.button(c, { x: r.x + 0.72 * r.w, y: r.y + 0.8 * r.h, w: 0.2 * r.w, h: 0.14 * r.h, label: '确定', pressed: clickK, u });
            c.restore();
          },
        });
        // 鼠标：从右下移到「确定」上，按下
        const ck = wk.seg(gt, 9.4, 10.3, 'cubicInOut');
        if (gt > 9.2 && minK <= 0) {
          const bx = wx + 0.735 * ww + 0.15 * ww * 0.6, by = wy + 0.85 * wh;
          V.cursor(ctx, wk.lerp(wx + ww * 1.08, bx, ck), wk.lerp(wy + wh * 1.1, by, ck), 34 * u, u);
        }
      }
      ctx.restore();
      V.finish(ctx, s, { t: gt, chroma: 3, band: 1 });
      V.osd(ctx, s, { t: gt });
    },
  };
})();
