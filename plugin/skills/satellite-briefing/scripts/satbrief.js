/* 卫星简报积木 —— 挂在 wk.sat 下。依赖 wk.three。
 * 指挥室大屏上的地球：深色底、青色的陆地轮廓与经纬网、一条轨道环和沿着它走的卫星，
 * 星下点轨迹一路画在地面上；镜头推到目标区域，扫描框与读数跳动。所有数据与地形都是程序生成的示意。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const sat = (wk.sat = {});

  sat.palette = { bg: '#050B14', ocean: '#0A1A2C', land: '#1E5A6A', coast: '#5FE3E8', grid: '#2D6C86', orbit: '#7FD8FF', track: '#FFC24A', target: '#FF5A4A', hud: '#9FE8F2', dim: '#4C7C8C', panel: '#3A6EA8' };

  /** 地图贴图（等距柱状投影，示意）：海、陆地、海岸线高亮、经纬网。 */
  sat.mapArt = function ({ w = 2048, h = 1024, seed = 136 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), n = wk.noise(seed), P = sat.palette, img = g.createImageData(w, h);
    const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const O = hex(P.ocean), L = hex(P.land), C = hex(P.coast);
    const field = (x, y) => { const a = (x / w) * Math.PI * 2, b = (y / h) * Math.PI; const px = Math.cos(a) * Math.sin(b), py = Math.cos(b), pz = Math.sin(a) * Math.sin(b); return 0.55 * (n.fbm2(px * 1.5 + 3.1, py * 1.5, 5) + n.fbm2(pz * 1.5 + 7.7, py * 1.5 - 2.3, 5)) + 0.25 * n.fbm2(px * 1.2 - pz * 1.1, py * 2.2 + 5, 3); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = field(x, y), col = Math.abs(e - 0.06) < 0.012 ? C : e > 0.06 ? L : O;
      const i = (y * w + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.strokeStyle = 'rgba(45,108,134,0.55)'; g.lineWidth = 2;
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(0, (h * i) / 12); g.lineTo(w, (h * i) / 12); g.stroke(); }
    for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo((w * i) / 24, 0); g.lineTo((w * i) / 24, h); g.stroke(); }
    return c;
  };

  /** 地球：贴图球 + 一圈淡青色的大气边。返回 { group, globe }。 */
  sat.globe = function (parent, { r = 5, seed = 136 } = {}) {
    const T = TH.lib(), g = new T.Group();
    const tex = TH.texture(sat.mapArt({ seed })); tex.anisotropy = 8;
    const globe = new T.Mesh(new T.SphereGeometry(r, 96, 64), new T.MeshBasicMaterial({ map: tex })); g.add(globe);
    const rim = new T.Mesh(new T.SphereGeometry(r * 1.02, 64, 48), new T.ShaderMaterial({
      uniforms: { color: { value: new T.Color(sat.palette.coast) } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 color; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.5); gl_FragColor = vec4(color * f, f * 0.8); }',
      transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    }));
    g.add(rim);
    parent.add(g);
    return { group: g, globe, r };
  };

  /** 经纬度 → 球面上的点（世界坐标在地球组内）。 */
  sat.ll = function (lat, lon, r) { const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180; return [r * Math.cos(a) * Math.cos(b), r * Math.sin(a), -r * Math.cos(a) * Math.sin(b)]; };

  /** 轨道：倾角 inc 的圆轨道（半径 R），返回 { line, pos(phase) }，phase 0..1 一圈。 */
  sat.orbit = function (parent, { R = 6.4, inc = 52, raan = 20 } = {}) {
    const T = TH.lib(), pts = [];
    const at = (ph) => { const a = ph * Math.PI * 2, i = (inc * Math.PI) / 180, o = (raan * Math.PI) / 180; const x = R * Math.cos(a), y = R * Math.sin(a) * Math.sin(i), z = R * Math.sin(a) * Math.cos(i); return [x * Math.cos(o) - z * Math.sin(o), y, x * Math.sin(o) + z * Math.cos(o)]; };
    for (let k = 0; k <= 256; k++) pts.push(new T.Vector3(...at(k / 256)));
    const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: sat.palette.orbit, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.8 }));
    line.computeLineDistances();
    parent.add(line);
    return { line, pos: at };
  };

  /** 卫星：机身 + 两块太阳能板 + 一点闪光。 */
  sat.satellite = function (parent) {
    const T = TH.lib(), g = new T.Group(), P = sat.palette;
    TH.mesh(g, new T.BoxGeometry(0.22, 0.22, 0.32), new T.MeshBasicMaterial({ color: '#D8E2EA' }));
    for (const sd of [-1, 1]) TH.mesh(g, new T.BoxGeometry(0.5, 0.02, 0.2), new T.MeshBasicMaterial({ color: P.panel }), [sd * 0.38, 0, 0]);
    const blink = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ color: P.track })); blink.position.set(0, 0.14, 0); g.add(blink);
    parent.add(g);
    return { group: g, blink };
  };

  /** 星下点轨迹：把卫星位置投到球面上，画出从 ph0 到 ph1 的一段线（每帧重建）。 */
  sat.track = function (parent, r) {
    const T = TH.lib(), geo = new T.BufferGeometry(), line = new T.Line(geo, new T.LineBasicMaterial({ color: sat.palette.track, linewidth: 2 }));
    parent.add(line);
    return { line, update(orbit, ph0, ph1) { const pts = []; const n = Math.max(2, Math.ceil((ph1 - ph0) * 256)); for (let k = 0; k <= n; k++) { const p = orbit.pos(ph0 + ((ph1 - ph0) * k) / n), L = Math.hypot(...p); pts.push(new T.Vector3((p[0] / L) * r * 1.003, (p[1] / L) * r * 1.003, (p[2] / L) * r * 1.003)); } geo.setFromPoints(pts); } };
  };

  /** 目标区：球面上一个脉动的圆环（2D 画在投影点上）。 */
  sat.target = function (ctx, s, p, t, { label = '', alpha = 1 } = {}) {
    if (alpha <= 0 || !p.visible) return;
    const u = s.u, P = sat.palette;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = P.target; ctx.lineWidth = 2.5 * u;
    for (let k = 0; k < 2; k++) { const ph = (t * 0.8 + k * 0.5) % 1; ctx.globalAlpha = alpha * (1 - ph); ctx.beginPath(); ctx.arc(p.x, p.y, (14 + 60 * ph) * u, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = alpha; ctx.fillStyle = P.target; ctx.beginPath(); ctx.arc(p.x, p.y, 6 * u, 0, Math.PI * 2); ctx.fill();
    if (label) { ctx.font = wk.font('JetBrains Mono', 22 * u, '700'); ctx.textBaseline = 'middle'; ctx.fillText(label, p.x + 24 * u, p.y - 22 * u); }
    ctx.restore();
  };

  /** 扫描框：四角括号框住目标，一条扫描线来回移动。 */
  sat.scan = function (ctx, s, p, t, { size = 180, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, h = (size * u) / 2, L = 30 * u, P = sat.palette;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = P.hud; ctx.lineWidth = 3 * u;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(p.x + sx * h, p.y + sy * (h - L)); ctx.lineTo(p.x + sx * h, p.y + sy * h); ctx.lineTo(p.x + sx * (h - L), p.y + sy * h); ctx.stroke(); }
    const y = p.y - h + ((Math.sin(t * 2.2) + 1) / 2) * 2 * h;
    const g = ctx.createLinearGradient(0, y - 30 * u, 0, y); g.addColorStop(0, 'rgba(159,232,242,0)'); g.addColorStop(1, 'rgba(159,232,242,0.35)');
    ctx.fillStyle = g; ctx.fillRect(p.x - h, y - 30 * u, 2 * h, 30 * u);
    ctx.fillStyle = P.hud; ctx.fillRect(p.x - h, y, 2 * h, 1.5 * u);
    ctx.restore();
  };

  /** HUD：四角的读数面板（等宽字），rows 是 [[标签, 值], …]。 */
  sat.panel = function (ctx, s, x, y, title, rows, { alpha = 1, align = 'left' } = {}) {
    if (alpha <= 0) return;
    const u = s.u, P = sat.palette, w = 360 * u, lh = 34 * u, h = (rows.length + 1.4) * lh;
    const x0 = align === 'left' ? x : x - w;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(5,11,20,0.6)'; ctx.fillRect(x0, y, w, h);
    ctx.strokeStyle = P.dim; ctx.lineWidth = 1.5 * u; ctx.strokeRect(x0, y, w, h);
    ctx.fillStyle = P.hud; ctx.fillRect(x0, y, 6 * u, h);
    ctx.font = wk.font('JetBrains Mono', 22 * u, '800'); ctx.textBaseline = 'middle'; ctx.fillText(title, x0 + 22 * u, y + lh * 0.75);
    ctx.font = wk.font('JetBrains Mono', 20 * u, '500');
    rows.forEach(([k, v], i) => { const yy = y + lh * (1.7 + i); ctx.fillStyle = P.dim; ctx.textAlign = 'left'; ctx.fillText(k, x0 + 22 * u, yy); ctx.fillStyle = P.hud; ctx.textAlign = 'right'; ctx.fillText(v, x0 + w - 18 * u, yy); });
    ctx.restore();
  };

  /** 「示意」角标与标题。 */
  sat.title = function (ctx, s, str, sub, { x, y, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, P = sat.palette;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#E8F8FA';
    ctx.font = wk.font('Noto Sans SC', 88 * u, '900'); ctx.letterSpacing = `${12 * u}px`; ctx.fillText(str, x, y);
    ctx.font = wk.font('JetBrains Mono', 22 * u, '700'); ctx.letterSpacing = `${6 * u}px`; ctx.fillStyle = P.hud; ctx.fillText(sub, x + 4 * u, y + 48 * u);
    ctx.restore();
  };
  sat.sample = function (ctx, s) {
    const u = s.u;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', 22 * u, '700'); ctx.fillStyle = 'rgba(159,232,242,0.85)'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText('地形与轨道均为示意', s.W - 40 * u, 36 * u); ctx.restore();
  };
})();
