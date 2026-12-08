// 全片一个冬夜的小屋：漏热的窗与门、冒热气的烟囱、窗台上的猫、端着咖啡走过的人和雪地上的脚印。
(function () {
  const T = wk.thermal, H = T.heat, seg = wk.seg, lerp = wk.lerp;
  const walkX = (s, t) => lerp(-0.08 * s.W, 1.08 * s.W, seg(t, 6.6, 13.2));
  function draw(g, s, t) {
    const W = s.W, Hh = s.H, u = s.u, gy = 0.78 * Hh;
    // 夜空与雪地
    const sky = g.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, H(-10)); sky.addColorStop(1, H(-4));
    g.fillStyle = sky; g.fillRect(-W, -Hh, W * 3, gy + Hh);
    g.fillStyle = H(-2); g.fillRect(-W, gy, W * 3, Hh * 2);
    // 树
    g.fillStyle = H(-5);
    for (const [x, h] of [[0.12, 0.42], [0.86, 0.36], [0.93, 0.28]]) { g.beginPath(); g.moveTo(x * W, gy - h * Hh); g.lineTo(x * W + 0.07 * W, gy); g.lineTo(x * W - 0.07 * W, gy); g.closePath(); g.fill(); }
    // 房子
    const hx = 0.32 * W, hw = 0.36 * W, hy = 0.4 * Hh;
    g.fillStyle = H(4); g.fillRect(hx, hy, hw, gy - hy);
    g.fillStyle = H(2); g.beginPath(); g.moveTo(hx - 30 * u, hy); g.lineTo(hx + hw / 2, hy - 0.2 * Hh); g.lineTo(hx + hw + 30 * u, hy); g.closePath(); g.fill();
    g.strokeStyle = H(12); g.lineWidth = 8 * u; g.beginPath(); g.moveTo(hx - 20 * u, hy + 2 * u); g.lineTo(hx + hw / 2, hy - 0.19 * Hh); g.lineTo(hx + hw + 20 * u, hy + 2 * u); g.stroke();
    // 烟囱与热气
    g.fillStyle = H(18); g.fillRect(hx + 0.7 * hw, hy - 0.2 * Hh, 54 * u, 0.13 * Hh);
    g.fillStyle = H(45); g.fillRect(hx + 0.7 * hw, hy - 0.2 * Hh, 54 * u, 14 * u);
    T.plume(g, hx + 0.7 * hw + 27 * u, hy - 0.21 * Hh, 0.26 * Hh, 40 * u, 40, t, 1);
    // 窗与门
    const win = (x, y, w, h, c) => { T.glow(g, x + w / 2, y + h / 2, Math.max(w, h) * 0.95, c - 8, 0.8); g.fillStyle = H(c); g.fillRect(x, y, w, h); g.fillStyle = H(c - 6); g.fillRect(x + w / 2 - 4 * u, y, 8 * u, h); g.fillRect(x, y + h / 2 - 4 * u, w, 8 * u); };
    win(hx + 0.12 * hw, hy + 0.14 * Hh, 0.22 * hw, 0.14 * Hh, 26);
    win(hx + 0.62 * hw, hy + 0.14 * Hh, 0.22 * hw, 0.14 * Hh, 22);
    g.fillStyle = H(14); g.fillRect(hx + 0.4 * hw, gy - 0.22 * Hh, 0.16 * hw, 0.22 * Hh);
    g.strokeStyle = H(30); g.lineWidth = 5 * u; g.strokeRect(hx + 0.4 * hw, gy - 0.22 * Hh, 0.16 * hw, 0.22 * Hh);
    T.glow(g, hx + 0.48 * hw, gy, 70 * u, 14, 0.6);
    // 窗台上的猫（左窗）
    const cx = hx + 0.2 * hw, cy = hy + 0.28 * Hh, breathe = 1 + 0.02 * Math.sin(t * 2.2), tail = Math.sin(t * 1.4) * 0.3;
    g.fillStyle = H(34);
    g.beginPath(); g.ellipse(cx, cy - 24 * u, 34 * u * breathe, 26 * u, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + 26 * u, cy - 56 * u, 18 * u, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx + 12 * u, cy - 66 * u); g.lineTo(cx + 16 * u, cy - 86 * u); g.lineTo(cx + 26 * u, cy - 70 * u); g.moveTo(cx + 30 * u, cy - 70 * u); g.lineTo(cx + 40 * u, cy - 86 * u); g.lineTo(cx + 42 * u, cy - 64 * u); g.fill();
    g.strokeStyle = H(31); g.lineWidth = 9 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 30 * u, cy - 14 * u); g.quadraticCurveTo(cx - 62 * u, cy - 6 * u, cx - 56 * u + tail * 30 * u, cy - 40 * u); g.stroke();
    g.fillStyle = H(37); g.beginPath(); g.arc(cx + 22 * u, cy - 58 * u, 3.5 * u, 0, 7); g.arc(cx + 34 * u, cy - 58 * u, 3.5 * u, 0, 7); g.fill();
    // 脚印：每一步落下时 30 度，随后变凉
    const step = 0.42;
    for (let k = 0; k < 40; k++) {
      const ts = 6.6 + k * step; if (ts > t) break;
      const x = walkX(s, ts) + (k % 2 ? 10 : -10) * u, c = -2 + 26 * Math.exp(-(t - ts) * 0.55);
      g.fillStyle = H(c); g.beginPath(); g.ellipse(x, gy + 46 * u + (k % 2 ? 14 : 0) * u, 18 * u, 8 * u, 0, 0, Math.PI * 2); g.fill();
    }
    // 走过的人与咖啡
    if (t > 6.5 && t < 13.4) {
      const px = walkX(s, t), py = gy + 50 * u, ph = t / step * Math.PI, bob = Math.abs(Math.sin(ph)) * 6 * u;
      g.strokeStyle = H(24); g.lineWidth = 26 * u; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px, py - 150 * u - bob); g.lineTo(px + Math.sin(ph) * 30 * u, py - 8 * u); g.moveTo(px, py - 150 * u - bob); g.lineTo(px - Math.sin(ph) * 30 * u, py - 8 * u); g.stroke();
      g.fillStyle = H(22); g.beginPath(); g.roundRect(px - 42 * u, py - 330 * u - bob, 84 * u, 190 * u, 30 * u); g.fill();
      g.fillStyle = H(35); g.beginPath(); g.arc(px + 4 * u, py - 370 * u - bob, 34 * u, 0, Math.PI * 2); g.fill();
      g.fillStyle = H(18); g.beginPath(); g.arc(px + 4 * u, py - 380 * u - bob, 36 * u, Math.PI, 0); g.fill();
      g.strokeStyle = H(30); g.lineWidth = 20 * u; g.beginPath(); g.moveTo(px + 20 * u, py - 300 * u - bob); g.lineTo(px + 60 * u, py - 240 * u - bob); g.lineTo(px + 74 * u, py - 270 * u - bob); g.stroke();
      g.fillStyle = H(64); g.beginPath(); g.roundRect(px + 66 * u, py - 316 * u - bob, 36 * u, 46 * u, 6 * u); g.fill();
      T.plume(g, px + 84 * u, py - 318 * u - bob, 120 * u, 14 * u, 55, t, 3);
    }
    return { cat: [cx + 4 * u, cy - 30 * u], cup: () => (t > 6.5 && t < 13.4 ? [walkX(s, t) + 84 * u, 0.78 * s.H + 50 * u - 293 * u - Math.abs(Math.sin(t / step * Math.PI)) * 6 * u] : null) };
  }
  wk.film = {
    walkX,
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, win: { cx: 0.4 * s.W, cy: 0.62 * s.H, zoom: 2.2 }, mid: { cx: 0.5 * s.W, cy: 0.55 * s.H, zoom: 1.35 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    /** st: { aim: 'cat'|'cup'|null, white } */
    scene(ctx, s, v, st = {}) {
      const t = s.gt, u = s.u, map = T.map(s), g = map.ctx;
      g.save(); g.translate(s.W / 2, s.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy);
      const pts = draw(g, s, t);
      g.restore();
      T.render(ctx, s, map, { t, white: st.white ?? 0 });
      const toS = (p) => [(p[0] - v.cx) * v.zoom + s.W / 2, (p[1] - v.cy) * v.zoom + s.H / 2];
      let aim = [s.W / 2, s.H / 2], hot = false;
      if (st.aim === 'cat') aim = toS(pts.cat);
      if (st.aim === 'cup' && pts.cup()) { aim = toS(pts.cup()); hot = true; }
      const ax = lerp(s.W / 2, aim[0], st.aimK ?? 0), ay = lerp(s.H / 2, aim[1], st.aimK ?? 0);
      T.crosshair(ctx, s, ax, ay, T.read(map, ax, ay), { hot: hot && (st.aimK ?? 0) > 0.9, alpha: seg(t, 0.6, 1.2) });
      T.scale(ctx, s, st.white ?? 0);
      T.hud(ctx, s, { mode: (st.white ?? 0) > 0.5 ? 'WHITE HOT' : 'IRONBOW', time: `2026-12-24  21:${String(14 + Math.floor(t / 60)).padStart(2, '0')}:${String(8 + Math.floor(t)).padStart(2, '0')}`, alpha: seg(t, 0.2, 0.8) });
    },
  };
})();
