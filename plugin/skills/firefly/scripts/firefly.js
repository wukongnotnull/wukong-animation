/* 萤火光点 · 风格积木 —— 挂在 wk.firefly 下。依赖 wk.c2d。
 * 夏夜草丛里的萤火虫：深蓝绿的夜景（远山、树、草丛剪影、一点月光），几十到上百个柔和发光的黄绿光点。
 * 每个光点有自己的闪烁节律（缓慢亮起再熄灭），沿平滑随机路径漂浮；亮起时附近的草叶被照出轮廓；
 * 近处大而虚、远处小而清表示景深；一群光点可以同步闪烁，像波一样扫过。
 * 坐标：「舞台」是 1920 × 1080 的设计像素；每一层有视差系数 p（0 最远、1 是前景草、>1 更近）。
 * cam = { ox, oy, zoom }：镜头平移与推近，p 越大的层移动、放大越多（2.5D 视差）。
 * 纯函数：光点的路径、闪烁都是 t 的解析式（噪声 + 脉冲），种子在首帧生成并缓存。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const FF = (wk.firefly = {});
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

  /** 色板（STYLE.md「2. 色彩」） */
  FF.palette = {
    sky0: '#03090F', sky1: '#0A1F27', horizon: '#14383A', moon: '#E6EDD0', moonHalo: '#9FB7A8', star: '#C9D8D0',
    hillFar: '#0C252B', hillNear: '#081B1F', tree: '#040E10',
    grassFar: '#0B2022', grassMid: '#061517', grassNear: '#020A09',
    glow: '#D6F26A', core: '#F7FFD6', halo: '#8FD14A', rim: '#C3E66C', ink: '#E7EFD6',
  };
  const P = FF.palette;
  const SW = 1920, SH = 1080;

  /** 舞台到屏幕的基准比例：横版等于 s.u，竖版按舞台高度铺满（取中间一段）。 */
  FF.base = (s) => Math.max(s.W / SW, s.H / SH);

  /**
   * 视差层：p 为视差系数。返回 { S, map(x, y) → [sx, sy], apply(ctx) }。
   * @param {object} s @param {{ox:number, oy:number, zoom:number}} cam @param {number} p
   */
  FF.layer = function (s, cam, p) {
    const S = (1 + (cam.zoom - 1) * p) * FF.base(s), cx = SW / 2 + cam.ox * p, cy = SH / 2 + cam.oy * p;
    return {
      S, p,
      map: (x, y) => [s.W / 2 + (x - cx) * S, s.H / 2 + (y - cy) * S],
      apply: (ctx) => { ctx.translate(s.W / 2, s.H / 2); ctx.scale(S, S); ctx.translate(-cx, -cy); },
    };
  };
  /** 机位插值（平移线性、推近按对数）与关键帧。 */
  FF.blend = (a, b, k) => ({ ox: a.ox + (b.ox - a.ox) * k, oy: a.oy + (b.oy - a.oy) * k, zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * k) });
  FF.path = function (keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return FF.blend(keys[i - 1][1], keys[i][1], wk.ease.sineInOut((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return keys[keys.length - 1][1];
  };

  // ---------------- 远景（缓存） ----------------
  /** 天空、星、月（缓存成一张比舞台大的图，按 p = 0.05 视差移动）。 */
  function skyImg(s, o) {
    const k = FF.base(s) * 1.25, w = Math.ceil(2400 * k), h = Math.ceil(1900 * k);
    return C.cached(`ff-sky:${w}x${h}:${o.moon}`, w, h, (g) => {
      g.scale(k, k);
      // 舞台坐标 (-240, -820) 起
      g.translate(240, 820);
      const gr = g.createLinearGradient(0, -820, 0, 620);
      gr.addColorStop(0, P.sky0); gr.addColorStop(0.62, P.sky1); gr.addColorStop(1, P.horizon);
      g.fillStyle = gr; g.fillRect(-240, -820, 2400, 1900);
      const r = wk.rng(31);
      for (let i = 0; i < 260; i++) {
        const x = r.range(-240, 2160), y = r.range(-820, 420), a = r.range(0.15, 0.7) * (1 - clamp((y - 100) / 320));
        g.globalAlpha = a; g.fillStyle = P.star; g.beginPath(); g.arc(x, y, r.range(0.6, 1.6), 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
      const [mx, my, mr] = o.moon;
      const hg = g.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 7);
      hg.addColorStop(0, C.rgba(P.moonHalo, 0.28)); hg.addColorStop(1, C.rgba(P.moonHalo, 0));
      g.fillStyle = hg; g.fillRect(mx - mr * 7, my - mr * 7, mr * 14, mr * 14);
      g.fillStyle = P.moon; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
      // 月面淡斑
      g.globalAlpha = 0.12; g.fillStyle = '#7E8F7E';
      [[-0.3, -0.2, 0.28], [0.25, 0.15, 0.22], [-0.05, 0.4, 0.16]].forEach(([a, b, c]) => { g.beginPath(); g.arc(mx + a * mr, my + b * mr, c * mr, 0, TAU); g.fill(); });
      g.globalAlpha = 1;
    });
  }
  /** 一条山脊（舞台坐标多边形，下缘到 y1）。 */
  function ridge(seed, x0, x1, y, amp, peaks, y1) {
    const n = wk.noise(seed), pts = [];
    for (let x = x0; x <= x1; x += 12) {
      let yy = y + n.fbm1(x / 380, 3) * amp;
      for (const [px, ph, pw] of peaks) yy -= ph * Math.exp(-(((x - px) / pw) ** 2));
      pts.push([x, yy]);
    }
    pts.push([x1, y1], [x0, y1]);
    return pts;
  }
  function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
  /** 远山（p ≈ 0.15）与近山 + 树（p ≈ 0.35），各缓存一张。 */
  function hillsImg(s, which, o) {
    const k = FF.base(s) * (which === 'far' ? 1.3 : 1.6), w = Math.ceil(2600 * k), h = Math.ceil(1500 * k);
    return C.cached(`ff-hill:${which}:${w}x${h}:${o.tree.join(',')}`, w, h, (g) => {
      g.scale(k, k); g.translate(340, 300);
      if (which === 'far') {
        g.fillStyle = P.hillFar; poly(g, ridge(41, -340, 2260, 560, 40, [[300, 90, 260], [1500, 60, 300]], 1200)); g.fill();
        return;
      }
      g.fillStyle = P.hillNear; poly(g, ridge(43, -340, 2260, 640, 26, [[o.tree[0], 70, 420]], 1200)); g.fill();
      // 树：主干、几根枝、由许多圆叠出的树冠剪影
      const [tx, ty, ts] = o.tree, r = wk.rng(47), n = wk.noise(48);
      g.fillStyle = P.tree;
      g.beginPath(); g.moveTo(tx - 26 * ts, ty + 30); g.quadraticCurveTo(tx - 10 * ts, ty - 120 * ts, tx - 14 * ts, ty - 260 * ts); g.lineTo(tx + 14 * ts, ty - 260 * ts); g.quadraticCurveTo(tx + 12 * ts, ty - 110 * ts, tx + 30 * ts, ty + 30); g.closePath(); g.fill();
      g.strokeStyle = P.tree; g.lineCap = 'round';
      [[-1, 0.8], [1, 0.7], [-0.4, 1], [0.5, 1.05]].forEach(([d, l]) => { g.lineWidth = 12 * ts; g.beginPath(); g.moveTo(tx, ty - 200 * ts); g.quadraticCurveTo(tx + d * 90 * ts, ty - 260 * ts, tx + d * 190 * ts * l, ty - 330 * ts * l); g.stroke(); });
      // 树冠：外形是噪声起伏的椭圆，里面铺满大小不一的叶团；边缘的叶团更小更碎，剪影不会像一朵云
      const env = (a) => 1 + 0.22 * n.fbm1(a * 1.6 + 3, 3) + 0.1 * Math.sin(a * 5 + 1);
      for (let i = 0; i < 900; i++) {
        const a = r.range(0, TAU), rr = Math.sqrt(r()), e = env(a);
        const cx = tx + Math.cos(a) * rr * e * 320 * ts, cy = ty - 410 * ts + Math.sin(a) * rr * e * 165 * ts + Math.cos(a) ** 2 * 55 * ts;
        const rad = (rr > 0.85 ? r.range(4, 11) : r.range(12, 30)) * ts;
        g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill();
      }
      // 几簇向外探出的细枝叶
      for (let i = 0; i < 26; i++) {
        const a = r.range(-Math.PI, 0.25), e = env(a), x0 = tx + Math.cos(a) * 290 * e * ts, y0 = ty - 410 * ts + Math.sin(a) * 150 * e * ts;
        for (let j = 0; j < 14; j++) { const d = j / 14; g.beginPath(); g.arc(x0 + Math.cos(a) * d * 50 * ts + r.range(-6, 6) * ts, y0 + Math.sin(a) * d * 30 * ts + r.range(-6, 6) * ts, r.range(2.5, 6) * ts * (1 - d * 0.5), 0, TAU); g.fill(); }
      }
    });
  }

  /**
   * 远景：天空（月、星）、远山、近山与树。
   * @param {{moon?:number[], tree?:number[], blur?:number}} [o] moon = [x, y, 半径]、tree = [x, 根部 y, 大小]（舞台坐标）；blur 远景失焦（设计像素，对焦在近处时用）
   */
  FF.backdrop = function (ctx, s, cam, o = {}) {
    const moon = o.moon || [1580, -60, 34], tree = o.tree || [1330, 610, 1];
    const bl = (o.blur ?? 0) * FF.base(s);
    const draw = (img, p, ox, oy, k) => { const L = FF.layer(s, cam, p); ctx.save(); if (bl > 0.3) ctx.filter = `blur(${bl.toFixed(1)}px)`; L.apply(ctx); ctx.drawImage(img, -ox, -oy, img.width / k, img.height / k); ctx.restore(); };
    draw(skyImg(s, { moon }), 0.05, 240, 820, FF.base(s) * 1.25);
    draw(hillsImg(s, 'far', { tree }), 0.15, 340, 300, FF.base(s) * 1.3);
    draw(hillsImg(s, 'near', { tree }), 0.35, 340, 300, FF.base(s) * 1.6);
  };

  // ---------------- 草 ----------------
  const grassMemo = new Map();
  /** 草丛：一层草叶的参数（底部 x、高、宽、倾斜、弯曲、摆动相位），按种子缓存。 */
  function blades(layer) {
    const key = JSON.stringify(layer);
    if (grassMemo.has(key)) return grassMemo.get(key);
    const r = wk.rng(layer.seed), out = [];
    for (let i = 0; i < layer.n; i++) {
      const x = r.range(layer.x0 ?? -420, layer.x1 ?? 2340), clump = 0.5 + 0.5 * Math.sin(x / 70 + layer.seed);
      out.push({ x, y: layer.y + r.range(-6, 10), h: r.range(layer.h[0], layer.h[1]) * (0.7 + 0.5 * clump), w: r.range(layer.w[0], layer.w[1]), lean: r.range(-0.35, 0.35), bend: r.range(0.15, 0.5) * (r() < 0.5 ? -1 : 1), ph: r.range(0, TAU) });
    }
    out.sort((a, b) => a.y - b.y);
    grassMemo.set(key, out);
    return out;
  }
  /** 草叶的屏幕路径（三次曲线收尖），tip 返回叶尖位置。 */
  function bladePath(path, L, b, sway) {
    const a = b.lean + sway, h = b.h, w = b.w;
    const tipx = b.x + Math.sin(a) * h + b.bend * h * 0.25 * Math.sin(a + b.bend), tipy = b.y - Math.cos(a) * h;
    const mx = b.x + Math.sin(a * 0.5) * h * 0.5 + b.bend * h * 0.18, my = b.y - h * 0.55;
    const [x0, y0] = L.map(b.x - w / 2, b.y), [x1, y1] = L.map(b.x + w / 2, b.y), [cx, cy] = L.map(mx, my), [tx, ty] = L.map(tipx, tipy);
    path.moveTo(x0, y0); path.quadraticCurveTo(cx - (w * 0.25) * L.S, cy, tx, ty); path.quadraticCurveTo(cx + (w * 0.25) * L.S, cy, x1, y1);
    return [tx, ty, cx, cy];
  }

  /**
   * 一层草丛：地面 + 草叶（随风轻摆）；亮着的光点把附近草叶的轮廓照亮。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} cam
   * @param {number} t 全片时间
   * @param {{p:number, y:number, n:number, h:number[], w:number[], color:string, seed:number, ground?:string}} layer
   * @param {{x:number, y:number, b:number, r:number}[]} [lights] 屏幕坐标的光源（FF.lights 给出）
   * @param {{wind?:number}} [o]
   */
  FF.grass = function (ctx, s, cam, t, layer, lights = [], o = {}) {
    const L = FF.layer(s, cam, layer.p), bl = blades(layer), wind = o.wind ?? 1;
    const fill = new Path2D(), rims = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    // 地面
    const [gx0, gy0] = L.map(-500, layer.y + 4), [gx1] = L.map(2420, layer.y);
    ctx.fillStyle = layer.ground || layer.color;
    ctx.fillRect(Math.max(0, gx0), Math.max(-10, gy0), Math.min(s.W, gx1) - Math.max(0, gx0), s.H - gy0 + 10);
    const pad = 300 * L.S;
    for (const b of bl) {
      const [bx] = L.map(b.x, b.y);
      if (bx < -pad || bx > s.W + pad) continue;
      const sway = wind * (0.05 + 0.04 * Math.sin(t * 0.37 + b.x * 0.002)) * Math.sin(t * 1.1 + b.ph + b.x * 0.006);
      const p = new Path2D(), [tx, ty, mx, my] = bladePath(p, L, b, sway);
      fill.addPath(p);
      if (!lights.length) continue;
      let li = 0;
      for (const l of lights) {
        const dx = mx - l.x, dy = my - l.y, d2 = dx * dx + dy * dy, R = l.r;
        if (d2 < R * R) li += l.b * (1 - Math.sqrt(d2) / R) ** 2;
        const ex = tx - l.x, ey = ty - l.y, e2 = ex * ex + ey * ey;
        if (e2 < R * R) li += 0.6 * l.b * (1 - Math.sqrt(e2) / R) ** 2;
      }
      if (li > 0.05) rims[Math.min(3, Math.floor(li * 4))].addPath(p);
    }
    ctx.fillStyle = layer.color; ctx.fill(fill);
    ctx.save();
    ctx.strokeStyle = P.rim; ctx.lineWidth = Math.max(0.8, 1.3 * L.S);
    ctx.globalCompositeOperation = 'lighter';
    rims.forEach((p, i) => { ctx.globalAlpha = [0.09, 0.18, 0.28, 0.4][i]; ctx.stroke(p); });
    ctx.restore();
  };

  // ---------------- 光点 ----------------
  const swarmMemo = new Map();
  /**
   * 一群萤火虫（按参数缓存）。每只：舞台位置、视差 p、漂浮幅度、闪烁周期 / 相位 / 时长、醒来时刻、是否参与同步。
   * @param {{n:number, seed?:number, x:number[], y:number[], p:number[], wake?:number[], sync?:(f:object)=>boolean}} o
   *   x / y / p 为范围 [min, max]；wake = [最早, 最晚] 醒来时刻（全片时间）
   */
  FF.swarm = function (o) {
    const key = JSON.stringify({ ...o, sync: String(o.sync) });
    if (swarmMemo.has(key)) return swarmMemo.get(key);
    const r = wk.rng(o.seed ?? 3), list = [];
    for (let i = 0; i < o.n; i++) {
      const p = r.range(o.p[0], o.p[1]);
      const f = { i, x: r.range(o.x[0], o.x[1]), y: r.range(o.y[0], o.y[1]), p, ax: r.range(40, 110), ay: r.range(20, 55), sp: r.range(0.06, 0.13), per: r.range(2.4, 4.6), ph: r.range(0, 5), dur: r.range(0.7, 1.2), wake: o.wake ? r.range(o.wake[0], o.wake[1]) : -99, size: r.range(0.8, 1.25) };
      f.sync = o.sync ? !!o.sync(f) : false;
      list.push(f);
    }
    const out = { list, noise: wk.noise((o.seed ?? 3) + 9) };
    swarmMemo.set(key, out);
    return out;
  };

  /** 一次闪烁的亮度曲线：x∈[0,1] 缓慢亮起、稍停、慢慢熄灭。 */
  FF.pulse = (x) => (x <= 0 || x >= 1 ? 0 : x < 0.35 ? smooth(x / 0.35) : smooth((1 - x) / 0.65));

  /**
   * 某时刻每只萤火虫的位置与亮度（纯函数）。
   * @param {object} sw `FF.swarm(...)`
   * @param {number} t 全片时间
   * @param {{waves?:{at:number, x0:number, speed:number, dur?:number}[], syncMix?:number, gain?:number}} [o]
   *   waves：同步闪烁波（at 为波前经过 x0 的时刻，speed 舞台像素/秒）；syncMix 0..1 参与同步的虫按波闪烁的比例
   * @returns {{x:number, y:number, p:number, b:number, size:number, f:object}[]}
   */
  FF.state = function (sw, t, o = {}) {
    const n = sw.noise, waves = o.waves || [], mix = o.syncMix ?? 0, gain = o.gain ?? 1;
    return sw.list.map((f) => {
      const x = f.x + f.ax * n.fbm1(t * f.sp + f.i * 13.1, 2) + 14 * Math.sin(t * 0.5 + f.ph);
      const y = f.y + f.ay * n.fbm1(t * f.sp * 1.2 + f.i * 7.7 + 100, 2) + 6 * Math.sin(t * 1.3 + f.ph * 2);
      const awake = smooth((t - f.wake) / 0.8);
      let b = FF.pulse(((((t + f.ph) % f.per) + f.per) % f.per) / f.dur);
      if (f.sync && mix > 0) {
        let bs = 0;
        for (const w of waves) bs = Math.max(bs, FF.pulse((t - w.at - (f.x - w.x0) / w.speed) / (w.dur ?? 0.9) + 0.2));
        b = b * (1 - mix) + bs * mix;
      }
      return { x, y, p: f.p, b: b * awake * gain, size: f.size, f };
    });
  };

  const spriteMemo = new Map();
  /** 光点贴图：k = 0 清晰（亮核 + 光晕），k = 1 完全失焦（平的圆斑，边缘略亮）。 */
  function sprite(k) {
    const q = Math.round(k * 5), key = 'ff-sprite' + q;
    if (spriteMemo.has(key)) return spriteMemo.get(key);
    const S = 128, c = C.offscreen(S, S), g = c.ctx, kk = q / 5;
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    if (kk === 0) {
      gr.addColorStop(0, C.rgba(P.core, 1)); gr.addColorStop(0.07, C.rgba(P.core, 0.95)); gr.addColorStop(0.13, C.rgba(P.glow, 0.7)); gr.addColorStop(0.26, C.rgba(P.glow, 0.22)); gr.addColorStop(0.55, C.rgba(P.halo, 0.06)); gr.addColorStop(1, C.rgba(P.halo, 0));
    } else {
      const edge = 0.62 + 0.3 * kk;
      gr.addColorStop(0, C.rgba(P.glow, 0.7 - 0.3 * kk)); gr.addColorStop(edge * 0.85, C.rgba(P.glow, 0.55 - 0.22 * kk)); gr.addColorStop(edge, C.rgba(P.glow, 0.68 - 0.25 * kk)); gr.addColorStop(Math.min(1, edge + 0.08), C.rgba(P.halo, 0.05)); gr.addColorStop(1, C.rgba(P.halo, 0));
    }
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    spriteMemo.set(key, c.canvas);
    return c.canvas;
  }

  /** 大光斑外的淡光晕（没有亮核）。 */
  function haloSprite() {
    if (spriteMemo.has('ff-halo')) return spriteMemo.get('ff-halo');
    const S = 128, c = C.offscreen(S, S), g = c.ctx, gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, C.rgba(P.halo, 0.22)); gr.addColorStop(0.5, C.rgba(P.halo, 0.12)); gr.addColorStop(1, C.rgba(P.halo, 0));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    spriteMemo.set('ff-halo', c.canvas);
    return c.canvas;
  }

  /**
   * 把光点换到屏幕坐标：位置、半径、失焦程度。focus 为对焦的视差（离它越远越虚、越大）。
   * @returns {{x:number, y:number, b:number, r:number, blur:number, p:number}[]}
   */
  FF.project = function (s, cam, st, o = {}) {
    const focus = o.focus ?? 0.8, dof = o.dof ?? 1.6;
    return st.filter((f) => f.b > 0.004).map((f) => {
      const L = FF.layer(s, cam, f.p), [x, y] = L.map(f.x, f.y), blur = clamp(Math.abs(f.p - focus) * dof);
      // 比前景草更近的（p > 1）按透视放大得更快：飞到镜头前会变成一大片光斑
      const near = f.p > 1 ? 1 + (f.p - 1) ** 2 : 1;
      const r = (5 + 6 * f.p) * f.size * L.S * (1 + 2.6 * blur) * near;
      return { x, y, b: f.b, r, blur, p: f.p };
    });
  };
  /** 草叶照明用的光源（屏幕坐标、照亮半径）。 */
  FF.lights = (pts, s) => pts.filter((l) => l.b > 0.08 && l.blur < 0.6).map((l) => ({ x: l.x, y: l.y, b: l.b, p: l.p, r: l.r * 5 + 36 * FF.base(s) }));

  /**
   * 画光点（lighter 叠加）：清晰的用亮核贴图，失焦的叠上圆斑贴图。只画视差在 [pMin, pMax) 的，用来与草层穿插。
   * @param {{pMin?:number, pMax?:number, alpha?:number}} [o]
   */
  FF.draw = function (ctx, s, pts, o = {}) {
    const p0 = o.pMin ?? -1, p1 = o.pMax ?? 99, al = o.alpha ?? 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of pts) {
      if (l.p < p0 || l.p >= p1) continue;
      const img = sprite(l.blur), R = l.r * (l.blur > 0 ? 1.15 : 4.2);
      ctx.globalAlpha = clamp(l.b * al * (1 - 0.35 * l.blur));
      ctx.drawImage(img, l.x - R, l.y - R, R * 2, R * 2);
      // 很虚的大光斑外面再罩一层淡光晕
      if (l.blur > 0.5) { const H = R * 1.9; ctx.globalAlpha = clamp(l.b * al * 0.5 * (l.blur - 0.5) * 2); ctx.drawImage(haloSprite(), l.x - H, l.y - H, H * 2, H * 2); }
    }
    ctx.restore();
  };

  /** 光群的环境光：一片很淡的大光晕，强度跟着这群光点的平均亮度。 */
  FF.ambient = function (ctx, s, pts, o = {}) {
    let sx = 0, sy = 0, sb = 0;
    for (const l of pts) { if (o.filter && !o.filter(l)) continue; sx += l.x * l.b; sy += l.y * l.b; sb += l.b; }
    if (sb < 0.05) return;
    const x = sx / sb, y = sy / sb, R = (o.r ?? 520) * FF.base(s), a = clamp(sb * (o.gain ?? 0.012));
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, C.rgba(P.halo, 0.22 * a)); g.addColorStop(1, C.rgba(P.halo, 0));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); ctx.restore();
  };

  /** 题字：小薇体，淡入时上浮几像素、由虚到实。 */
  FF.title = function (ctx, s, o) {
    const k = clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = wk.ease.sineOut(k), base = FF.base(s);
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(o.size));
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(o.size * 0.4)}px`;
    const ox = 'letterSpacing' in ctx ? Math.round(o.size * 0.4) / 2 : 0;
    ctx.globalAlpha = e * 0.92;
    ctx.filter = k < 1 ? `blur(${((1 - e) * 5 * base).toFixed(2)}px)` : 'none';
    ctx.shadowColor = C.rgba(P.glow, 0.35); ctx.shadowBlur = 18 * base;
    ctx.fillStyle = P.ink; ctx.fillText(o.text, o.x + ox, o.y + (1 - e) * 10 * base);
    ctx.restore();
  };

  /** 收边：暗角 + 很淡的青绿色调。 */
  FF.finish = function (ctx, s) {
    const img = C.cached(`ff-vig:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      gr.addColorStop(0, 'rgba(2,8,10,0)'); gr.addColorStop(1, 'rgba(2,8,10,0.7)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };
})();
