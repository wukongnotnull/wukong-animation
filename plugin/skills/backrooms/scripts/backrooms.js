/* 后室录像带积木 —— 挂在 wk.br 下。依赖 wk.three、wk.c2d、wk.post。
 * 一模一样、走不完的黄色房间：发黄的墙纸、潮湿的地毯、一格格嗡嗡响的日光灯；
 * 画面是一盘旧录像带——手持摇晃、REC 红点、时间码、扫描线、色偏、偶尔的跟踪噪声带。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const br = (wk.br = {});

  br.palette = { wall: '#C9B25E', wall2: '#B9A04E', carpet: '#8E7A44', ceiling: '#D8CFA8', light: '#FFFBE6', fog: '#BFAE6A', rec: '#FF3030', osd: '#F4F4F0' };

  /** 墙纸：发黄的底、细竖条纹与小菱形花纹、下沿一点潮痕。 */
  br.wallArt = function ({ w = 512, h = 512, seed = 108 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = wk.rng(seed), P = br.palette;
    g.fillStyle = P.wall; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(120,95,30,0.12)'; g.fillRect(x, 0, 3, h); }
    g.fillStyle = 'rgba(110,90,30,0.16)';
    for (let y = 16; y < h; y += 48) for (let x = 16; x < w; x += 32) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill(); }
    const stain = g.createLinearGradient(0, h * 0.75, 0, h); stain.addColorStop(0, 'rgba(90,70,20,0)'); stain.addColorStop(1, 'rgba(90,70,20,0.3)');
    g.fillStyle = stain; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,70,20,${0.03 + r() * 0.05})`; g.beginPath(); g.arc(r() * w, r() * h, 10 + r() * 40, 0, Math.PI * 2); g.fill(); }
    return c;
  };
  /** 天花板：一格格吊顶板，固定间隔有一块发光的灯板。 */
  br.ceilingArt = function ({ cells = 4 } = {}) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'), s = 512 / cells, P = br.palette;
    g.fillStyle = P.ceiling; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(80,70,40,0.5)'; g.lineWidth = 4;
    for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
    return c;
  };

  /**
   * 迷宫：map 是字符串数组，'#' 是墙、'.' 是空地；cell 是一格的边长。墙用一种墙纸，地毯、吊顶各一块大平面。
   * 返回 { group, lights }，lights 是每个灯板网格（材质 color 可调亮度）。
   */
  br.maze = function (parent, map, { cell = 4, height = 3 } = {}) {
    const T = TH.lib(), P = br.palette, g = new T.Group(), rows = map.length, cols = map[0].length;
    const wallMat = new T.MeshStandardMaterial({ map: TH.texture(br.wallArt(), { repeat: [cell / 2.5, height / 2.5] }), roughness: 0.95 });
    const box = new T.BoxGeometry(cell, height, cell);
    const ox = (-cols * cell) / 2 + cell / 2, oz = (-rows * cell) / 2 + cell / 2;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (map[r][c] === '#') { const m = new T.Mesh(box, wallMat); m.position.set(ox + c * cell, height / 2, oz + r * cell); g.add(m); }
    const W = cols * cell, D = rows * cell;
    TH.mesh(g, new T.PlaneGeometry(W, D), TH.matte(P.carpet, { roughness: 1, bump: TH.noise({ seed: 109, scale: 64, octaves: 2, fibers: 400 }), bumpScale: 1.2 }), [0, 0, 0], [-90, 0, 0]);
    const ceil = TH.mesh(g, new T.PlaneGeometry(W, D), new T.MeshStandardMaterial({ map: TH.texture(br.ceilingArt(), { repeat: [W / cell, D / cell] }), roughness: 1 }), [0, height, 0], [90, 0, 0]);
    void ceil;
    const lights = [], lightGeo = new T.PlaneGeometry(cell * 0.45, cell * 0.22);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (map[r][c] !== '#' && (r + c) % 2 === 0) {
      const m = new T.Mesh(lightGeo, new T.MeshBasicMaterial({ color: P.light })); m.position.set(ox + c * cell, height - 0.01, oz + r * cell); m.rotation.x = Math.PI / 2; g.add(m); lights.push(m);
    }
    parent.add(g);
    return { group: g, lights, at: (c, r) => [ox + c * cell, oz + r * cell] };
  };

  /** 手持摇晃：返回 [dx, dy, droll]（平滑噪声，按时间确定）。 */
  br.handheld = function (t, amt = 1) {
    const n = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.3 + p * 1.7) * 0.3 + Math.sin(t * f * 5.1 + p * 0.3) * 0.1;
    return [0.03 * amt * n(1.3, 0.2), 0.025 * amt * n(1.7, 1.1), 0.012 * amt * n(0.9, 2.3)];
  };

  /** 录像带：色偏、扫描线、颗粒、偶尔的跟踪噪声带、REC 与时间码。stamp 是时间码字符串。 */
  br.vhs = function (ctx, s, { stamp = 'SEP 03 1996  02:14:07', rec = true, tracking = 0 } = {}) {
    const u = s.u, W = s.W, H = s.H;
    wk.post.misregister(ctx, s, { dx: 3, dy: 0, alpha: 0.35 });
    wk.post.tone(ctx, s, { saturate: 0.85, contrast: 1.05, brightness: 1.02 });
    wk.post.crt(ctx, s, { lines: 0.35, glow: 0.15, spacing: 3 });
    wk.post.grain(ctx, s, { amount: 0.3, size: 1.8 });
    if (tracking > 0) {
      const r = wk.rng((s.frame * 2654435761) >>> 0), y = (0.65 + 0.25 * r()) * H, h = (18 + 30 * r()) * u * tracking;
      ctx.save(); ctx.globalAlpha = 0.6 * tracking;
      for (let i = 0; i < 40; i++) { ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.5)'; ctx.fillRect(r() * W, y + r() * h, (20 + r() * 160) * u, 2 * u); }
      ctx.drawImage(ctx.canvas, 0, y, W, h, 14 * u * tracking, y, W, h);
      ctx.restore();
    }
    ctx.save();
    ctx.font = wk.font('JetBrains Mono', 34 * u, '700'); ctx.fillStyle = br.palette.osd; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4 * u; ctx.textBaseline = 'top';
    if (rec && Math.floor(s.gt * 1.4) % 2 === 0) { ctx.fillStyle = br.palette.rec; ctx.beginPath(); ctx.arc(80 * u, 82 * u, 14 * u, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = br.palette.osd; ctx.fillText('REC', 104 * u, 64 * u);
    ctx.textAlign = 'right'; ctx.fillText('SP', W - 70 * u, 64 * u);
    ctx.strokeStyle = br.palette.osd; ctx.lineWidth = 3 * u; ctx.strokeRect(W - 200 * u, 66 * u, 70 * u, 32 * u); ctx.fillRect(W - 194 * u, 72 * u, 40 * u, 20 * u); ctx.fillRect(W - 130 * u, 74 * u, 6 * u, 16 * u);
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(stamp, 70 * u, H - 60 * u);
    ctx.restore();
  };

  /** 录像带风格的片名：等宽字，白字黑影，可以一个字一个字打出来（k 0..1）。 */
  br.title = function (ctx, s, str, sub, { x, y, k = 1 } = {}) {
    if (k <= 0) return;
    const u = s.u, n = Math.ceil([...str].length * k);
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = br.palette.osd; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6 * u;
    ctx.font = wk.font('JetBrains Mono', 84 * u, '800'); ctx.fillText([...str].slice(0, n).join('') + (k < 1 && Math.floor(s.gt * 6) % 2 ? '_' : ''), x, y);
    if (k >= 1) { ctx.font = wk.font('Noto Sans SC', 32 * u, '700'); ctx.letterSpacing = `${10 * u}px`; ctx.fillText(sub, x + 4 * u, y + 76 * u); }
    ctx.restore();
  };
})();
