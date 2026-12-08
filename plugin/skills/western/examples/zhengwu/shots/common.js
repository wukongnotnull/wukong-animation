// 《正午》四个场景：荒漠小镇大远景、空街、帽檐下的眼睛（分屏对峙）、钟楼下的两个剪影。
// 场景都按全片时间 gt 画，叠化时前一镜把下一场景以渐增的不透明度叠进来，跨镜连续。
(function () {
  const Wt = wk.western;
  const NOON = 13.3; // 钟楼敲响正午的全片时刻（与 film.json cues「正午」一致）

  function desert(c, s, gt) {
    const W = s.W, H = s.H, u = s.u, hz = 0.6 * H;
    const pan = 0.14 * W * wk.seg(gt, 0, 4.5, 'sineInOut');
    Wt.land(c, s, { pan, hz: 0.6, sun: [0.16 - pan / W * 0.25, 0.2] });
    const [rx, ry] = Wt.roadAt(s, wk.lerp(0.42, 0.3, wk.seg(gt, 0, 4.5)), hz);
    Wt.rider(c, rx - pan, ry, 15 * u, gt, 1);
    Wt.heat(c, s, { y0: hz - 26 * u, y1: hz + 34 * u, t: gt, amp: 2.5 });
    Wt.cactus(c, 0.07 * W - pan * 1.35, 0.93 * H, 0.52 * H, 3);
    Wt.cactus(c, 0.86 * W - pan * 1.2, 0.84 * H, 0.2 * H, 8);
    Wt.dust(c, s, { t: gt, ground: 0.86 * H, amount: 0.5 });
    Wt.title(c, s, '正　午', { x: W / 2, y: 0.36 * H, size: 150 * u, sub: '十一点五十八分', progress: wk.seg(gt, 0.6, 1.6) * (1 - wk.seg(gt, 2.6, 3.4)) });
  }

  function street(c, s, gt) {
    const u = s.u;
    const proj = Wt.street(c, s, { sign: 0.12 * Math.sin(gt * 2.4), clock: -2 + 0.2 * wk.seg(gt, 4.5, 8) });
    const X = wk.lerp(-9, 9, wk.seg(gt, 3.8, 8.4)), Z = 5.5, R = 0.6;
    const [x, gy] = proj(X, 0, Z), px = (R * 0.37 * s.W) / Z;
    Wt.tumbleweed(c, { x, ground: gy, r: px, lift: Math.abs(Math.sin(X * 1.3)) * px * 0.7, rot: X / R });
    Wt.heat(c, s, { y0: 0.5 * s.H - 22 * u, y1: 0.5 * s.H + 22 * u, x0: 0.36 * s.W, x1: 0.64 * s.W, t: gt, amp: 2.5 });
    Wt.dust(c, s, { t: gt, ground: gy + 6 * u, amount: 0.8, wind: 0.16 });
  }

  function eyes(c, s, gt) {
    const t = gt - 8, [y0, y1] = Wt.band(s), W = s.W;
    const zoom = 1 + 0.1 * wk.seg(gt, 7, 11, 'sineInOut');
    Wt.eyes(c, { x: 0, y: y0, w: W / 2, h: y1 - y0, squint: 0.25 + 0.65 * wk.seg(t, 0.9, 1.5, 'sineInOut'), look: 0.6 * wk.seg(t, 0.2, 0.8, 'sineInOut'), iris: '#7C8A86', scar: true, seed: 3, zoom });
    Wt.eyes(c, { x: W / 2, y: y0, w: W / 2, h: y1 - y0, mirror: true, squint: 0.2 + 0.6 * wk.seg(t, 1.4, 2.0, 'sineInOut'), look: 0.3 + 0.4 * wk.seg(t, 0.6, 1.2, 'sineInOut'), iris: '#5A3A24', sweat: wk.seg(t, -0.5, 3), seed: 9, zoom });
    c.fillStyle = Wt.palette.ink;
    c.fillRect(W / 2 - 4 * s.u, 0, 8 * s.u, s.H);
  }

  function duel(c, s, gt) {
    const W = s.W, H = s.H, u = s.u, hz = 0.6 * H, t = gt - 11, P = Wt.palette;
    Wt.sky(c, s, { hz, sun: [0.5, 0.06] });
    const g = c.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, '#DDB27C'); g.addColorStop(1, '#AE7140');
    c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
    // 车辙汇向钟楼
    c.strokeStyle = wk.c2d.rgba(P.earthNear, 0.45); c.lineWidth = 3 * u;
    for (const k of [-0.32, -0.14, 0.14, 0.32]) { c.beginPath(); c.moveTo(W / 2 + k * 0.05 * W, hz); c.lineTo(W / 2 + k * 2.6 * W, H); c.stroke(); }
    // 远处两排假门面剪影
    const r = wk.rng(41);
    for (const side of [-1, 1]) {
      let x = 0.06 * W;
      for (let i = 0; i < 6; i++) {
        const w = r.range(0.035, 0.06) * W, h = r.range(0.05, 0.1) * H;
        const cx = W / 2 + side * x, lx = side > 0 ? cx : cx - w;
        c.fillStyle = i % 2 ? '#6E4A30' : '#7C5636';
        c.fillRect(lx, hz - h, w, h + 2 * u);
        if (i % 3 === 0) c.fillRect(lx + w * 0.2, hz - h - h * 0.18, w * 0.6, h * 0.2);
        else if (i % 3 === 1) { c.beginPath(); c.moveTo(lx, hz - h); c.lineTo(lx + w / 2, hz - h * 1.22); c.lineTo(lx + w, hz - h); c.fill(); }
        c.fillStyle = 'rgba(42,25,16,0.55)';
        c.fillRect(lx - w * 0.04, hz - h * 0.42, w * 1.08, h * 0.06);
        c.fillRect(lx, hz - h * 0.36, w, h * 0.36);
        c.fillStyle = 'rgba(243,227,191,0.35)';
        c.fillRect(lx + w * 0.1, hz - h * 0.72, w * 0.8, h * 0.12);
        c.fillStyle = '#2A1910';
        for (let k = 0; k < 3; k++) c.fillRect(lx + w * (0.15 + k * 0.28), hz - h * 0.3, w * 0.14, h * 0.3);
        x += w + r.range(0.002, 0.01) * W;
      }
    }
    const minutes = -1 + wk.seg(gt, NOON - 0.15, NOON, 'quadOut');
    const ring = Math.max(0, gt - NOON);
    Wt.tower(c, { x: W / 2, base: hz + 2 * u, h: 0.42 * H, minutes, bell: 0.4 * Math.sin(ring * 7) * Math.exp(-ring * 1.1) * (gt > NOON ? 1 : 0) });
    // 钟响后惊起的鸟
    if (ring > 0.1) {
      c.strokeStyle = P.shadow; c.lineWidth = 2.5 * u; c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const q = ring - 0.1 - i * 0.08;
        if (q <= 0) continue;
        const bx = W / 2 + (i % 2 ? 1 : -1) * (40 + i * 30) * u * q * 1.4, by = 0.24 * H - q * (60 + i * 18) * u, f = Math.sin(gt * 18 + i) * 6 * u;
        c.beginPath(); c.moveTo(bx - 10 * u, by - f); c.lineTo(bx, by); c.lineTo(bx + 10 * u, by - f); c.stroke();
      }
    }
    Wt.heat(c, s, { y0: hz - 20 * u, y1: hz + 24 * u, t: gt, amp: 2 });
    // 影子随正午到来缩到脚下
    const len = wk.lerp(1.2, 0.1, wk.seg(gt, 10, NOON, 'sineInOut'));
    const fy = 0.74 * H, fh = 0.4 * H;
    Wt.longShadow(c, { x: 0.2 * W, y: fy, h: fh, face: 1, len, skew: -0.45, alpha: 0.6 });
    Wt.longShadow(c, { x: 0.8 * W, y: fy, h: fh, face: -1, len, skew: 0.45, alpha: 0.6 });
    const wind = Math.sin(gt * 1.7) * 0.6;
    Wt.gunman(c, { x: 0.2 * W, y: fy, h: fh, face: 1, wind, hand: wk.seg(gt, NOON - 0.8, NOON) * (1 - wk.seg(gt, NOON + 0.6, NOON + 1.2)), rim: '#E8C28A' });
    Wt.gunman(c, { x: 0.8 * W, y: fy, h: fh, face: -1, wind: -wind * 0.8, hand: wk.seg(gt, NOON - 0.4, NOON + 0.2), rim: '#E8C28A' });
    Wt.dust(c, s, { t: gt, ground: fy, amount: 0.7, wind: 0.14 });
  }

  wk.film = { desert, street, eyes, duel };
})();
