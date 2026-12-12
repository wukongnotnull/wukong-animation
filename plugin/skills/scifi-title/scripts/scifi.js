/* 科幻片头积木 —— 挂在 wk.sf 下。依赖 wk.three、wk.c2d、wk.post。
 * 深空、行星的弧形边缘、从行星背后升起的恒星（横向的蓝色镜头光）、大气一圈辉光；
 * 宽银幕遮幅、细颗粒；片名是宽字距的金属字，一道光从左扫到右。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const sf = (wk.sf = {});

  sf.palette = { space: '#02040A', star: '#DDE6FF', ocean: '#1B3B5A', land: '#C9A877', land2: '#8A6E4E', cloud: '#F2F5FA', atmo: '#5FB8FF', sun: '#FFF6E0', flare: '#6FB7FF', metal: '#D8DEE8', hull: '#7E8794', engine: '#7FD4FF' };

  /** 行星表面贴图（等距柱状投影）：海、陆地、云带。 */
  sf.planetArt = function ({ w = 1024, h = 512, seed = 53 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), n = wk.noise(seed), P = sf.palette;
    const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const O = hex(P.ocean), L1 = hex(P.land), L2 = hex(P.land2), Cl = hex(P.cloud);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = (x / w) * Math.PI * 2, b = (y / h) * Math.PI, px = Math.cos(a) * Math.sin(b), py = Math.cos(b), pz = Math.sin(a) * Math.sin(b);
      const e = n.fbm2(px * 1.8 + pz * 0.7, py * 1.8 + pz * 1.3, 5), cl = n.fbm2(px * 3 + 9, py * 6 + pz, 4);
      let col = e > 0.08 ? (e > 0.3 ? L2 : L1) : O;
      const k = Math.max(0, cl - 0.15) * 1.6;
      col = col.map((v, i) => v + (Cl[i] - v) * Math.min(0.85, k));
      const i = (y * w + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  };

  /** 行星：表面 + 大气辉光壳（菲涅耳：边缘亮、中间透明）。返回 { group, surface, atmo }。 */
  sf.planet = function (parent, { r = 10, seed = 53 } = {}) {
    const T = TH.lib(), g = new T.Group();
    const surface = TH.mesh(g, new T.SphereGeometry(r, 96, 64), new T.MeshStandardMaterial({ map: TH.texture(sf.planetArt({ seed })), roughness: 0.9 }));
    surface.castShadow = surface.receiveShadow = false;
    const atmo = new T.Mesh(new T.SphereGeometry(r * 1.035, 96, 64), new T.ShaderMaterial({
      uniforms: { color: { value: new T.Color(sf.palette.atmo) }, sunDir: { value: new T.Vector3(0, 0, -1) } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); vW = normalize((modelMatrix * vec4(normal,0.0)).xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 color; uniform vec3 sunDir; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); float lit = 0.35 + 0.65 * smoothstep(-0.4, 0.6, dot(vW, sunDir)); gl_FragColor = vec4(color * f * lit * 1.6, f * lit); }',
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.FrontSide,
    }));
    g.add(atmo);
    parent.add(g);
    return { group: g, surface, atmo };
  };

  /** 星空：n 颗星，固定种子；大小、亮度随机。 */
  sf.stars = function (parent, { n = 2500, r = 400, seed = 53 } = {}) {
    const T = TH.lib(), rng = wk.rng(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rng() * 2 - 1, a = rng() * Math.PI * 2, q = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * q * r, u * r, Math.sin(a) * q * r], i * 3);
      const b = 0.35 + rng() * rng() * 0.9; col.set([b * (0.85 + rng() * 0.15), b * 0.92, b], i * 3);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true }));
    parent.add(pts);
    return pts;
  };

  /** 飞船：细长船身、两翼、尾部发光的引擎。朝 -z 飞。 */
  sf.ship = function (parent) {
    const T = TH.lib(), P = sf.palette, g = new T.Group(), hull = TH.matte(P.hull, { roughness: 0.45, metalness: 0.7 });
    TH.mesh(g, new T.CylinderGeometry(0.18, 0.32, 3.2, 8), hull, [0, 0, 0], [90, 0, 0]);
    TH.mesh(g, new T.ConeGeometry(0.18, 0.9, 8), hull, [0, 0, -2.05], [-90, 0, 0]);
    for (const sd of [-1, 1]) TH.mesh(g, new T.BoxGeometry(1.6, 0.06, 0.9), hull, [sd * 0.9, -0.05, 0.6], [0, sd * 12, sd * -6]);
    TH.mesh(g, new T.BoxGeometry(0.5, 0.5, 1.2), hull, [0, 0.25, 0.9]);
    const eng = new T.Mesh(new T.CircleGeometry(0.16, 16), new T.MeshBasicMaterial({ color: P.engine })); eng.position.set(0, 0, 1.62); g.add(eng);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128;
    const gg = gc.getContext('2d'), rg = gg.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(160,225,255,1)'); rg.addColorStop(0.3, 'rgba(110,190,255,0.5)'); rg.addColorStop(1, 'rgba(110,190,255,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 128, 128);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: TH.texture(gc), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); glow.scale.set(0.8, 0.8, 1); glow.position.set(0, 0, 1.75); g.add(glow);
    parent.add(g);
    return g;
  };

  /** 恒星与横向镜头光（2D，画在 3D 之后）：p 是恒星的画面坐标，k 0..1 亮度。 */
  sf.flare = function (ctx, s, p, k = 1) {
    if (k <= 0) return;
    const u = s.u, P = sf.palette;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const core = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 150 * u * k);
    core.addColorStop(0, `rgba(255,250,235,${k})`); core.addColorStop(0.15, `rgba(255,236,200,${0.6 * k})`); core.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = core; ctx.fillRect(0, 0, s.W, s.H);
    const sh = ctx.createLinearGradient(0, 0, s.W, 0);
    sh.addColorStop(0, 'rgba(111,183,255,0)'); sh.addColorStop(Math.max(0, Math.min(1, p.x / s.W)), `rgba(150,205,255,${0.75 * k})`); sh.addColorStop(1, 'rgba(111,183,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, p.y - 2.5 * u, s.W, 5 * u);
    ctx.globalAlpha = 0.35 * k; ctx.fillRect(0, p.y - 9 * u, s.W, 18 * u);
    [[-0.35, 22, 0.25], [-0.62, 38, 0.18], [0.4, 14, 0.3]].forEach(([d, r, a]) => {
      const x = p.x + (s.W / 2 - p.x) * (1 - d) * 2 * 0.5 + (s.W / 2 - p.x) * d, y = p.y + (s.H / 2 - p.y) * (1 + d);
      ctx.globalAlpha = a * k; ctx.fillStyle = P.flare; ctx.beginPath(); ctx.arc(x, y, r * u, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  };

  /** 金属片名：宽字距，竖向金属渐变，一道光从左扫到右（sweep 0..1）。 */
  sf.title = function (ctx, s, str, sub, { x, y, alpha = 1, sweep = 0, size = 150 } = {}) {
    if (alpha <= 0) return;
    const u = s.u, fs = size * u;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = wk.font('Inter', fs, '900'); ctx.letterSpacing = `${fs * 0.42}px`;
    const g = ctx.createLinearGradient(0, y - fs / 2, 0, y + fs / 2);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, '#AEB8C8'); g.addColorStop(0.5, '#5A6474'); g.addColorStop(0.62, '#C9D2DE'); g.addColorStop(1, '#7C8696');
    ctx.fillStyle = g; ctx.fillText(str, x + fs * 0.21, y);
    if (sweep > 0 && sweep < 1) {
      const w = ctx.measureText(str).width, sx = x - w / 2 + w * sweep;
      const sg = ctx.createLinearGradient(sx - fs, 0, sx + fs, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = sg; ctx.fillText(str, x + fs * 0.21, y);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = wk.font('Noto Sans SC', 30 * u, '500'); ctx.letterSpacing = `${18 * u}px`; ctx.fillStyle = 'rgba(200,215,235,0.85)'; ctx.fillText(sub, x + 9 * u, y + fs * 0.75);
    ctx.restore();
  };

  /** 宽银幕与颗粒。 */
  sf.grade = function (ctx, s) {
    wk.post.grain(ctx, s, { amount: 0.18, size: 1.2 });
    wk.post.vignette(ctx, s, { amount: 0.45 });
    if (s.orientation !== 'portrait') wk.post.matte(ctx, s, { ratio: 2.39 });
  };
})();
