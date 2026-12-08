// 全片同一间暗屋：窗、桌、旧收音机、信与一杯凉掉的茶。四个「场景」各自缓存，按全片时间走推轨与焦点。
(function () {
  const D = wk.darkdoc, P = D.palette;
  const C = (s, key, draw) => wk.c2d.cached(`nd-${key}:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => draw(g, w, h, s.u));
  const WIN = (W, H) => ({ x: 0.12 * W, y: 0.12 * H, w: 0.24 * W, h: 0.5 * H });

  // ---------- 全景：暗屋 ----------
  function roomBase(s) {
    return C(s, 'room', (g, W, H, u) => {
      const win = WIN(W, H);
      D.wall(g, { x: 0, y: 0, w: W, h: H, lx: win.x + win.w / 2, ly: win.y + win.h * 0.7, reach: 0.75, u });
      // 地面
      const fl = g.createLinearGradient(0, 0.8 * H, 0, H);
      fl.addColorStop(0, '#0E1214'); fl.addColorStop(1, '#07090A');
      g.fillStyle = fl; g.fillRect(0, 0.8 * H, W, 0.2 * H);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0.795 * H, W, 4 * u);
      // 窗台与窗帘
      g.fillStyle = '#0B0E10'; g.fillRect(win.x - 20 * u, win.y + win.h + 6 * u, win.w + 40 * u, 14 * u);
      for (let i = 0; i < 6; i++) { const cx = win.x - 70 * u + i * 13 * u, gr = g.createLinearGradient(cx, 0, cx + 14 * u, 0); gr.addColorStop(0, '#0B0E10'); gr.addColorStop(0.5, '#1A2023'); gr.addColorStop(1, '#0B0E10'); g.fillStyle = gr; g.fillRect(cx, win.y - 30 * u, 14 * u, win.h + 110 * u); }
      // 桌子：桌面、裙板、四条腿
      const tx0 = 0.5 * W, tx1 = 0.96 * W, ty = 0.64 * H;
      g.fillStyle = '#16120F';
      g.beginPath(); g.moveTo(tx0 + 30 * u, 0.605 * H); g.lineTo(tx1 - 20 * u, 0.605 * H); g.lineTo(tx1, ty); g.lineTo(tx0, ty); g.fill();
      g.fillStyle = '#0C0A09'; g.fillRect(tx0, ty, tx1 - tx0, 0.045 * H);
      for (const lx of [tx0 + 14 * u, tx1 - 34 * u]) g.fillRect(lx, ty, 20 * u, 0.93 * H - ty);
      for (const lx of [tx0 + 60 * u, tx1 - 70 * u]) { g.fillStyle = '#090807'; g.fillRect(lx, ty, 14 * u, 0.86 * H - ty); }
      // 椅背
      g.fillStyle = '#0A0C0D';
      g.fillRect(0.44 * W, 0.5 * H, 14 * u, 0.44 * H); g.fillRect(0.53 * W, 0.5 * H, 14 * u, 0.44 * H);
      g.fillRect(0.44 * W, 0.5 * H, 0.09 * W + 14 * u, 16 * u); g.fillRect(0.44 * W, 0.57 * H, 0.09 * W + 14 * u, 10 * u);
      // 桌上的东西（远看只是暗的形）
      D.radio(g, { x: 0.57 * W, y: 0.605 * H - 128 * u, w: 200 * u, u, light: 0.35 });
      D.cup(g, { x: 0.88 * W, y: 0.62 * H, w: 46 * u, u, light: 0.5 });
      g.fillStyle = '#6E6A60';
      g.beginPath(); g.moveTo(0.73 * W, 0.616 * H); g.lineTo(0.83 * W, 0.612 * H); g.lineTo(0.84 * W, 0.626 * H); g.lineTo(0.72 * W, 0.63 * H); g.fill();
    });
  }
  function roomLit(s) {
    return C(s, 'room-lit', (g, W, H, u) => {
      const win = WIN(W, H);
      D.window(g, { ...win, u, seed: 5 });
      // 窗光落在桌面与地上
      const at = (p00, p10, p01, p11) => (a, b) => [wk.lerp(wk.lerp(p00[0], p10[0], a), wk.lerp(p01[0], p11[0], a), b), wk.lerp(wk.lerp(p00[1], p10[1], a), wk.lerp(p01[1], p11[1], a), b)];
      D.patch(g, { map: at([0.62 * W, 0.607 * H], [0.8 * W, 0.607 * H], [0.66 * W, 0.638 * H], [0.86 * W, 0.638 * H]), alpha: 0.42, blur: 3, u });
      D.patch(g, { map: at([0.36 * W, 0.84 * H], [0.58 * W, 0.83 * H], [0.42 * W, 0.97 * H], [0.7 * W, 0.95 * H]), alpha: 0.12, blur: 10, u });
    });
  }
  const BEAM = (W, H) => [[0.14 * W, 0.13 * H], [0.36 * W, 0.12 * H], [0.88 * W, 0.66 * H], [0.6 * W, 0.92 * H]];
  /** o: { zoom, cx, cy, light, dust } */
  function room(ctx, s, gt, o) {
    const W = s.W, H = s.H;
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(o.zoom, o.zoom); ctx.translate(-o.cx, -o.cy);
    ctx.drawImage(roomBase(s), 0, 0);
    ctx.globalAlpha = o.light;
    ctx.drawImage(roomLit(s), 0, 0);
    ctx.globalAlpha = 1;
    D.beam(ctx, s, { key: 'room', quad: BEAM(W, H), alpha: o.light, blur: 30 });
    D.dust(ctx, { quad: BEAM(W, H), t: gt, n: 110, size: 2.2 * s.u, alpha: o.light, seed: 4 });
    ctx.restore();
  }

  // ---------- 近景：桌上的收音机与信 ----------
  function tableBg(s) {
    return C(s, 'table-bg', (g, W, H, u) => {
      D.wall(g, { x: 0, y: 0, w: W, h: 0.56 * H, lx: 0.1 * W, ly: 0.2 * H, reach: 0.8, u, seed: 3 });
      // 远处虚掉的窗
      g.save(); g.filter = `blur(${18 * u}px)`; D.window(g, { x: -0.05 * W, y: -0.1 * H, w: 0.3 * W, h: 0.55 * H, u, bar: 30 }); g.restore();
      D.wood(g, { x: 0, y: 0.55 * H, w: W, h: 0.45 * H, u, seed: 7 });
      const sh = g.createLinearGradient(0, 0.55 * H, 0, H);
      sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(1, 'rgba(0,0,0,0.7)');
      g.fillStyle = sh; g.fillRect(0, 0.55 * H, W, 0.45 * H);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0.55 * H, W, 3 * u);
      // 窗光斜落在桌面上（四块）
      const at = (a, b) => [wk.lerp(0.42 * W, 1.02 * W, a) - b * 0.18 * W, wk.lerp(0.57 * H, 0.6 * H, a) + b * 0.33 * H];
      D.patch(g, { map: at, alpha: 0.3, blur: 12, u, bar: 0.07 });
    });
  }
  function letterLayer(s) {
    return C(s, 'letter', (g, W, H, u) => {
      const ew = 0.44 * W, eh = ew * 0.55;
      g.save();
      g.translate(0.7 * W, 0.67 * H); g.scale(1, 0.42); g.rotate(-0.12);
      D.envelope(g, { x: -ew / 2, y: -eh / 2, w: ew, h: eh, u, lines: ['旧城东街 十七号', '林宅 收'], mark: { text: '北岭邮政', date: '87.12.07' }, light: 1 });
      g.restore();
      D.cup(g, { x: 0.93 * W, y: 0.62 * H, w: 86 * u, u, light: 0.7 });
    });
  }
  function radioLayer(s) {
    return C(s, 'radio', (g, W, H, u) => {
      D.radio(g, { x: 0.03 * W, y: 0.2 * H, w: 0.47 * W, u, light: 0.9 });
      D.keys(g, { x: 0.47 * W, y: 0.86 * H, s: 1.3 * u, u, light: 0.8 });
    });
  }
  /** o: { zoom, focus（0 收音机清楚 → 1 信清楚）} */
  function table(ctx, s, gt, o) {
    const W = s.W, H = s.H, u = s.u, f = o.focus;
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(o.zoom, o.zoom); ctx.translate(-W / 2, -H / 2);
    D.focus(ctx, tableBg(s), 2.5 * u + 3 * u * (1 - f));
    ctx.save(); ctx.translate(-8 * u * o.p, 0); D.focus(ctx, letterLayer(s), 9 * u * (1 - f)); ctx.restore();
    ctx.save(); ctx.translate(-34 * u * o.p, 4 * u * o.p); D.focus(ctx, radioLayer(s), 12 * u * f); ctx.restore();
    const BQ = [[-0.05 * W, -0.05 * H], [0.22 * W, -0.05 * H], [1.05 * W, 0.62 * H], [0.6 * W, 0.95 * H]];
    D.beam(ctx, s, { key: 'table', quad: BQ, alpha: 0.6, blur: 40 });
    D.dust(ctx, { quad: BQ, t: gt, n: 60, size: 3.2 * u, alpha: 0.5 + 0.3 * f, seed: 8 });
    ctx.restore();
  }

  // ---------- 特写：信封上的邮戳 ----------
  function envelopeShot(s) {
    return C(s, 'env', (g, W, H, u) => {
      D.wood(g, { x: 0, y: 0, w: W, h: H, u, seed: 12 });
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, W, H);
      const ew = 1.55 * W, eh = ew * 0.55;
      g.save();
      g.translate(0.36 * W, 0.52 * H); g.rotate(-0.07);
      D.envelope(g, { x: -ew * 0.62, y: -eh * 0.3, w: ew, h: eh, u, lines: ['旧城东街 十七号', '林宅 收'], mark: { text: '北岭邮政', date: '87.12.07' }, light: 0.8, seed: 11 });
      g.restore();
      // 窗光在信封上留下的一块斜光
      const at = (a, b) => [wk.lerp(0.3 * W, 1.2 * W, a) - b * 0.35 * W, wk.lerp(-0.1 * H, 0.2 * H, a) + b * 0.75 * H];
      D.patch(g, { map: at, alpha: 0.18, blur: 30, u, bar: 0.05 });
      // 低调布光：只有一道斜的窗光扫过邮票与邮戳，其余沉进暗里
      const lb = g.createLinearGradient(0.45 * W, 0, 0.75 * W, 0.95 * H);
      [[0, 0.88], [0.3, 0.55], [0.45, 0.05], [0.6, 0.5], [1, 0.92]].forEach(([k, a]) => lb.addColorStop(k, `rgba(6,8,9,${a})`));
      g.fillStyle = lb; g.fillRect(0, 0, W, H);
      // 左下沉进暗里（字幕放在这里）
      const dk = g.createRadialGradient(0.05 * W, 1.05 * H, 0, 0.05 * W, 1.05 * H, 0.75 * W);
      dk.addColorStop(0, 'rgba(6,8,9,0.92)'); dk.addColorStop(1, 'rgba(6,8,9,0)');
      g.fillStyle = dk; g.fillRect(0, 0, W, H);
    });
  }
  function envelopeSoft(s) {
    return C(s, 'env-soft', (g, W, H, u) => { g.filter = `blur(${10 * u}px)`; g.drawImage(envelopeShot(s), 0, 0); });
  }
  /** o: { zoom, x（平移）, focus（0 虚 → 1 实）} */
  function envelope(ctx, s, gt, o) {
    const W = s.W, H = s.H;
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(o.zoom, o.zoom); ctx.translate(-W / 2 + o.x, -H / 2);
    ctx.drawImage(envelopeShot(s), 0, 0);
    // 景深：画面边缘仍然虚，焦点在邮戳
    ctx.globalAlpha = 1 - 0.65 * o.focus;
    ctx.drawImage(envelopeSoft(s), 0, 0);
    ctx.restore();
  }

  // ---------- 全片时间轴 ----------
  const shots = [
    ['room', 0, 4.5], ['table', 4.5, 9.5], ['env', 9.5, 14], ['end', 14, 19],
  ];
  function scene(name, ctx, s, gt) {
    if (name === 'room') return room(ctx, s, gt, { zoom: 1 + 0.06 * wk.seg(gt, 0, 5.7, 'sineInOut'), cx: s.W * (0.5 + 0.03 * wk.seg(gt, 0, 5.7, 'sineInOut')), cy: s.H * 0.5, light: 1 });
    if (name === 'table') return table(ctx, s, gt, { zoom: 1 + 0.05 * wk.seg(gt, 3.3, 10.7, 'sineInOut'), p: wk.seg(gt, 3.3, 10.7, 'sineInOut'), focus: wk.seg(gt, 5.9, 8.0, 'sineInOut') });
    if (name === 'env') return envelope(ctx, s, gt, { zoom: 1.02 + 0.03 * wk.seg(gt, 8.3, 15.2, 'sineInOut'), x: -60 * s.u * wk.seg(gt, 8.3, 15.2), focus: wk.seg(gt, 9.6, 10.8, 'sineInOut') });
    const back = wk.seg(gt, 12.8, 18.5, 'sineOut');
    return room(ctx, s, gt, { zoom: 1.16 - 0.16 * back, cx: s.W * (0.62 - 0.12 * back), cy: s.H * (0.58 - 0.08 * back), light: 1 - 0.72 * wk.seg(gt, 15.0, 18.2, 'sineInOut') });
  }
  wk.film = {
    /** 画第 i 镜在全片时间 gt 的画面；结尾 1.2 秒与下一镜叠化（暗场叠化）。 */
    render(ctx, s, i) {
      const gt = s.gt, [name, , end] = shots[i];
      scene(name, ctx, s, gt);
      const k = wk.seg(gt, end - 1.2, end, 'sineInOut');
      if (i + 1 < shots.length && k > 0) {
        ctx.save(); ctx.globalAlpha = k; layerOf(s, (c) => scene(shots[i + 1][0], c, s, gt)); ctx.drawImage(tmp.canvas, 0, 0); ctx.restore();
      }
    },
  };
  let tmp = null;
  function layerOf(s, draw) {
    if (!tmp || tmp.canvas.width !== s.W || tmp.canvas.height !== s.H) tmp = wk.c2d.offscreen(s.W, s.H);
    const c = tmp.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
    c.fillStyle = P.black; c.fillRect(0, 0, s.W, s.H);
    draw(c);
  }
})();
