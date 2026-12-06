// 全片同一桌面：档案夹、纸页、网点照片、打字记录、涂黑与印章。
(function () {
  const D = wk.dossier;
  const LINES = ['编号：0451    地点：北岭气象站', '1987 年 11 月 3 日，站内两名观测员', '于　　　　　　之后失去联系。', '最后一份记录写着：风向突变，', '仪器读数　　　　　　　　，原因不明。'];
  // 照片内容：山坡、方形站房、天线塔、天空（返回深浅 0..1）
  function photoDark(px, py, x0, y0, w, h) {
    const x = (px - x0) / w, y = (py - y0) / h;
    let d = 0.12 + 0.25 * y;
    const hill = 0.62 + 0.12 * Math.sin(x * 3.2) - 0.18 * Math.exp(-((x - 0.55) ** 2) / 0.05);
    if (y > hill) d = 0.55 + 0.25 * (y - hill) / (1 - hill);
    if (x > 0.45 && x < 0.65 && y > hill - 0.16 && y < hill + 0.02) d = x > 0.58 ? 0.85 : 0.6;
    if (x > 0.5 && x < 0.53 && y > hill - 0.16 && y < hill - 0.08) d = 0.1;
    if (Math.abs(x - 0.7) < 0.008 && y > hill - 0.45 && y < hill) d = 0.95;
    if (Math.abs(y - (hill - 0.45) - (x - 0.7) * 1.2) < 0.01 && x > 0.62 && x < 0.78) d = 0.9;
    return d;
  }
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, photo: { cx: 0.36 * s.W, cy: 0.42 * s.H, zoom: 1.7 }, text: { cx: 0.58 * s.W, cy: 0.56 * s.H, zoom: 1.3 } }; },
    blend(a, b, k) { return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    /** st: { slide, develop, type, redact, stamp } */
    scene(ctx, s, v, st) {
      const u = s.u, W = s.W, H = s.H;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      D.desk(ctx, s);
      D.folder(ctx, s, { x: 0.12 * W, y: 0.16 * H, w: 0.76 * W, h: 0.76 * H, label: 'CASE 0451' });
      const sl = wk.ease.cubicOut(wk.clamp(st.slide ?? 0));
      const px = 0.16 * W, py = 0.2 * H + (1 - sl) * 0.6 * H, pw = 0.68 * W, ph = 0.68 * H;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, 0.16 * H + 0.76 * H); ctx.clip();
      D.page(ctx, s, { x: px, y: py, w: pw, h: ph });
      const fx = px + 0.04 * W, fy = py + 0.07 * H, fw = 0.3 * W, fh = 0.4 * H;
      D.photo(ctx, { x: fx, y: fy, w: fw, h: fh, step: 9 * u, dark: (x, y) => photoDark(x, y, fx, fy, fw, fh), develop: st.develop ?? 0, u });
      ctx.fillStyle = '#211E1B';
      ctx.font = wk.font('JetBrains Mono', Math.round(18 * u));
      ctx.fillText('图 1  北岭气象站（摄于 1986）', fx, fy + fh + 30 * u);
      const tx = px + 0.38 * W, ty = py + 0.12 * H;
      const head = D.type(ctx, LINES, { x: tx, y: ty, size: 27 * u, progress: st.type ?? 0, u });
      const kr = st.redact ?? 0;
      D.redact(ctx, tx + 27 * u * 1.1, ty + 2 * 27 * u * 1.6 - 26 * u, 27 * u * 5.8, 34 * u, wk.seg(kr, 0, 0.5));
      D.redact(ctx, tx + 27 * u * 4.1, ty + 4 * 27 * u * 1.6 - 26 * u, 27 * u * 7.8, 34 * u, wk.seg(kr, 0.4, 1));
      if (head && (st.type ?? 0) < 1) { ctx.fillStyle = '#211E1B'; ctx.fillRect(head[0] + 2 * u, head[1] + 6 * u, 16 * u, 3 * u); }
      D.stamp(ctx, s, { x: px + 0.52 * W, y: py + 0.56 * H, text: '未结案', size: 64 * u, progress: st.stamp ?? 0 });
      ctx.restore();
      ctx.restore();
      D.finish(ctx, s);
    },
  };
})();
