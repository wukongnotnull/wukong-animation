/* 激光点云 · 风格积木 —— 挂在 wk.lidar 下。依赖 wk.c2d（canvas2d）。
 * 激光点云的画面：黑底上，整个场景由几万个小点组成，按高度着色（蓝→青→绿→黄→红）；
 * 扫描仪从一点向外一圈圈"扫"出场景，扫描前沿的点闪白；镜头在三维里缓缓绕转；尺寸线和读数标出测量结果。
 * 做法：点在 JS 里按种子生成一次（地形、建筑表面、树冠），每帧做透视投影，按颜色分桶批量画小方块。长度都已乘 s.u；场景单位是米。
 */
(function () {
  'use strict';
  const L = (wk.lidar = {});

  /** 色板（STYLE.md「2. 色彩」） */
  L.palette = { bg: '#030407', hud: '#E8EEF5', hudDim: '#7D8A99', scanner: '#FFD24A', front: '#FFFFFF', measure: '#FF4FA3' };
  L.ramp = ['#2B3BD6', '#1E88E5', '#18C6C0', '#4CD964', '#C6E83A', '#FFC93C', '#FF7A2F', '#E8334A'];
  const P = L.palette;

  /**
   * 点云：一个可以往里加点的容器。add(x, y, z, kind) —— kind 0 普通、1 水面（暗、稀）、2 植被。
   * done() 之后得到 { n, x, y, z, k } 的 Float32Array。
   */
  L.cloud = function () {
    const xs = [], ys = [], zs = [], ks = [];
    return {
      add(x, y, z, k = 0) { xs.push(x); ys.push(y); zs.push(z); ks.push(k); },
      done() { return { n: xs.length, x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs), k: Float32Array.from(ks) }; },
    };
  };

  /** 在一个面上撒点：f(a, b) 把 [0,1]² 映到三维点（返回 [x,y,z] 或 null 跳过），n 个点，按 rng。 */
  L.surface = function (C, rng, n, f, kind = 0) { for (let i = 0; i < n; i++) { const p = f(rng(), rng()); if (p) C.add(p[0], p[1], p[2], kind); } };

  /** 一棵树：树干是竖直圆柱，树冠是有起伏的球面。 */
  L.tree = function (C, rng, x, z, y0, h, r) {
    L.surface(C, rng, 120, (a, b) => { const ang = a * Math.PI * 2; return [x + Math.cos(ang) * 0.25, y0 + b * h * 0.55, z + Math.sin(ang) * 0.25]; });
    L.surface(C, rng, 700, (a, b) => {
      const th = a * Math.PI * 2, ph = Math.acos(1 - 2 * b), rr = r * (0.85 + 0.25 * Math.sin(th * 3 + ph * 4));
      return [x + rr * Math.sin(ph) * Math.cos(th), y0 + h * 0.62 + rr * 0.8 * Math.cos(ph), z + rr * Math.sin(ph) * Math.sin(th)];
    }, 2);
  };

  /** 相机：绕 look 点转（angle 水平角、elev 仰角、dist 距离），返回投影函数所需的参数。 */
  L.camera = function (look, angle, elev, dist) {
    const ce = Math.cos(elev), pos = [look[0] + Math.sin(angle) * ce * dist, look[1] + Math.sin(elev) * dist, look[2] + Math.cos(angle) * ce * dist];
    const f = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]], fl = Math.hypot(...f); f[0] /= fl; f[1] /= fl; f[2] /= fl;
    const r = [-f[2], 0, f[0]], rl = Math.hypot(...r); r[0] /= rl; r[2] /= rl;
    const up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { pos, f, r, up };
  };

  /** 投影一个三维点到画面：返回 [x, y, 深度] 或 null（在相机后面）。fov 为焦距倍数（乘画高）。 */
  L.project = function (s, cam, p, fov = 1.1) {
    const d = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]];
    const z = d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2];
    if (z < 0.3) return null;
    const x = d[0] * cam.r[0] + d[1] * cam.r[1] + d[2] * cam.r[2], y = d[0] * cam.up[0] + d[1] * cam.up[1] + d[2] * cam.up[2], k = (fov * s.H) / z;
    return [s.W / 2 + x * k, s.H / 2 - y * k, z];
  };

  /**
   * 画点云：按高度着色，只画离扫描仪不超过 reach 米的点；前沿 front 米以内的点闪白。
   * @param {{cam:object, fov?:number, hmin:number, hmax:number, origin?:number[], reach?:number, front?:number, size?:number}} o
   * @returns {number} 画出的点数
   */
  L.draw = function (ctx, s, C, o) {
    const nb = L.ramp.length, buckets = Array.from({ length: nb + 2 }, () => []), cam = o.cam, fov = o.fov ?? 1.1, F = (fov * s.H);
    const org = o.origin || [0, 0, 0], reach = o.reach ?? Infinity, front = o.front ?? 1.5, base = (o.size ?? 2.2) * s.u;
    const { pos, f, r, up } = cam;
    let shown = 0;
    for (let i = 0; i < C.n; i++) {
      const px = C.x[i], py = C.y[i], pz = C.z[i];
      const dd = Math.hypot(px - org[0], py - org[1], pz - org[2]);
      if (dd > reach) continue;
      const dx = px - pos[0], dy = py - pos[1], dz = pz - pos[2];
      const z = dx * f[0] + dy * f[1] + dz * f[2];
      if (z < 0.5) continue;
      const k = F / z, sx = s.W / 2 + (dx * r[0] + dy * r[1] + dz * r[2]) * k, sy = s.H / 2 - (dx * up[0] + dy * up[1] + dz * up[2]) * k;
      if (sx < -4 || sy < -4 || sx > s.W + 4 || sy > s.H + 4) continue;
      const sz = Math.max(1, Math.min(base * 3, base * 40 / z));
      let b = C.k[i] === 1 ? nb + 1 : Math.max(0, Math.min(nb - 1, Math.floor(((py - o.hmin) / (o.hmax - o.hmin)) * nb)));
      if (reach - dd < front) b = nb;
      buckets[b].push(sx - sz / 2, sy - sz / 2, sz);
      shown++;
    }
    ctx.save();
    buckets.forEach((arr, b) => {
      if (!arr.length) return;
      ctx.fillStyle = b === nb ? P.front : b === nb + 1 ? 'rgba(80,140,220,0.35)' : L.ramp[b];
      ctx.beginPath();
      for (let j = 0; j < arr.length; j += 3) ctx.rect(arr[j], arr[j + 1], arr[j + 2], arr[j + 2]);
      ctx.fill();
    });
    ctx.restore();
    return shown;
  };

  /** 扫描仪：地面上的小三角加向外扩散的圆环（投影到画面）。 */
  L.scanner = function (ctx, s, cam, at, t, fov = 1.1) {
    const u = s.u, p = L.project(s, cam, at, fov);
    if (!p) return;
    ctx.save(); ctx.strokeStyle = P.scanner; ctx.fillStyle = P.scanner; ctx.lineWidth = 2 * u;
    for (let i = 0; i < 3; i++) { const q = ((t * 0.8 + i / 3) % 1); ctx.globalAlpha = 1 - q; ctx.beginPath(); ctx.arc(p[0], p[1], (8 + q * 40) * u, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 14 * u); ctx.lineTo(p[0] - 9 * u, p[1] + 4 * u); ctx.lineTo(p[0] + 9 * u, p[1] + 4 * u); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /** 尺寸线：三维中两点之间的测量线（两端短竖线），中间写读数，k 画出进度。 */
  L.measure = function (ctx, s, cam, a, b, label, k, fov = 1.1) {
    k = wk.clamp(k);
    if (k <= 0) return;
    const u = s.u, pa = L.project(s, cam, a, fov), pb = L.project(s, cam, b, fov);
    if (!pa || !pb) return;
    const ex = pa[0] + (pb[0] - pa[0]) * k, ey = pa[1] + (pb[1] - pa[1]) * k;
    ctx.save(); ctx.strokeStyle = P.measure; ctx.fillStyle = P.measure; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(ex, ey); ctx.stroke();
    for (const [x, y] of [[pa[0], pa[1]], ...(k >= 1 ? [[pb[0], pb[1]]] : [])]) { ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, Math.PI * 2); ctx.fill(); }
    if (k >= 1) {
      const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2;
      ctx.font = wk.font('JetBrains Mono', Math.round(30 * u), '700'); const w = ctx.measureText(label).width + 24 * u;
      ctx.fillStyle = 'rgba(3,4,7,0.8)'; ctx.fillRect(mx - w / 2, my - 52 * u, w, 40 * u);
      ctx.fillStyle = P.measure; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, mx, my - 32 * u);
    }
    ctx.restore();
  };

  /** 读数：左上标题与点数，右侧高度色标。 */
  L.hud = function (ctx, s, o) {
    const u = s.u, a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = P.hud; ctx.font = wk.font('JetBrains Mono', Math.round(26 * u), '700'); ctx.fillText(o.title, 70 * u, 70 * u);
    ctx.fillStyle = P.hudDim; ctx.font = wk.font('JetBrains Mono', Math.round(22 * u), '500');
    ctx.fillText(`POINTS  ${o.points.toLocaleString('en-US')}`, 70 * u, 110 * u);
    if (o.mode) ctx.fillText(o.mode, 70 * u, 146 * u);
    const x = s.W - 96 * u, y0 = 170 * u, h = s.H - 340 * u, w = 18 * u, g = ctx.createLinearGradient(0, y0 + h, 0, y0);
    L.ramp.forEach((c, i) => g.addColorStop(i / (L.ramp.length - 1), c));
    ctx.fillStyle = g; ctx.fillRect(x, y0, w, h);
    ctx.fillStyle = P.hud; ctx.textAlign = 'right'; ctx.fillText(`${o.hmax} m`, x + w, y0 - 26 * u); ctx.fillText(`${o.hmin} m`, x + w, y0 + h + 26 * u);
    ctx.restore();
  };

  /** 片名：浅色细体字。 */
  L.title = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = o.color || P.hud;
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '300'); ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.fillText(text, o.x, o.y); ctx.restore();
  };
})();
