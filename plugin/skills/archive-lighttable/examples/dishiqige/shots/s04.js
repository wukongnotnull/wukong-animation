// s04 —— 灯箱、胶片条、红色油性笔圈、手写编号、对勾、放大正片
wk.shot({
  render(ctx, t, s) {
    const f = wk.film.frame17(s), L = wk.lighttable, u = s.u, v = wk.film.camera(s, s.gt);
    const st = { circle: wk.seg(t, 0.6, 1.4, 'sineInOut'), note: wk.seg(t, 1.35, 1.7), tick: wk.seg(t, 1.7, 1.95), note2: wk.seg(t, 1.85, 2.15), flip17: 1, ...(wk.film.loupeAway(s, s.gt) || {}) };
    wk.film.scene(ctx, s, v, st);
    // 一张放大的正片从第 17 格的位置被拿起来，放大到铺满画面
    const t0 = s.cueIn('拿起'), q = wk.seg(t, t0, t0 + 3.0), k = (1 - Math.exp(-3 * q)) / (1 - Math.exp(-3));
    if (q > 0) {
      const sx = (f.x - v.cx) * v.zoom + s.W / 2, sy = (f.y - v.cy) * v.zoom + s.H / 2, w0 = f.w * v.zoom;
      const w1 = s.W * 1.12, w = Math.exp(wk.lerp(Math.log(w0), Math.log(w1), k)), drift = wk.seg(t, t0 + 3.0, 6.2, 'sineOut');
      L.print(ctx, { x: wk.lerp(sx, s.W / 2, wk.ease.sineInOut(k)), y: wk.lerp(sy, s.H / 2 + 0.03 * s.H, wk.ease.sineInOut(k)), w: w * (1 + 0.02 * drift), angle: 0.05 * Math.sin(k * Math.PI), img: wk.film.hero(), lift: Math.sin(k * Math.PI) * 0.9 + 0.1 * k, u });
      // 片尾字：写在照片右下的暗处
      const kt = wk.seg(t, t0 + 2.2, t0 + 2.8);
      ctx.save();
      ctx.globalAlpha = kt;
      const band = ctx.createLinearGradient(0, 0.7 * s.H, 0, s.H);
      band.addColorStop(0, 'rgba(20,18,16,0)'); band.addColorStop(1, 'rgba(20,18,16,0.55)');
      ctx.fillStyle = band;
      ctx.fillRect(0, 0.7 * s.H, s.W, 0.3 * s.H);
      ctx.fillStyle = L.palette.print;
      ctx.font = wk.font('Noto Sans SC', Math.round(88 * u), '700');
      ctx.textAlign = 'right';
      ctx.fillText('第十七格', 0.93 * s.W, 0.85 * s.H);
      ctx.font = wk.font('Noto Sans SC', Math.round(30 * u), '400');
      ctx.fillText('老街 · 卷三 · 第 17 格放大（示意）', 0.93 * s.W, 0.91 * s.H);
      ctx.restore();
    }
    L.finish(ctx, s);
  },
});
