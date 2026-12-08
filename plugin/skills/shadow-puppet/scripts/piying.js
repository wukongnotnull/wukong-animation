/* 皮影戏 · 风格积木 —— 挂在 wk.piying 下。依赖 wk.c2d（canvas2d）、wk.rig（rig2d）、wk.post（film-post）。
 * 灯光透过白布的皮影戏：暖黄的幕布中心亮、四周暗；影人和景片是半透明的镂空皮件，
 * 以 multiply 叠到幕布上（光从镂空处透过来，皮件染着朱红、靛青、墨绿）；关节有铆钉，细黑操纵杆连到颈部和双手。
 * 片子离幕越远越虚、越大、越淡（press 的 d）。所有皮件按 s.u 缓存成高分辨率贴图，推近时仍清楚。
 * 规则：render 是 t 的纯函数；随机只用 wk.rng / wk.noise；长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d, R = wk.rig, TAU = Math.PI * 2;
  const Y = (wk.piying = {});

  /** 色板（STYLE.md「2. 色彩」） */
  Y.palette = {
    hot: '#FFE6A8', lamp: '#EDB560', edge: '#8A4F22', night: '#0E0805', frame: '#26160D', carve: '#5B301B', gold: '#C9A15A',
    red: '#D4533A', indigo: '#3F6DA6', green: '#4E8A57', hide: '#C58C4B', ink: '#2A1A10',
  };
  const P = Y.palette;
  const Q = 2.4; // 贴图超采样：推近到 2.2 倍仍清楚

  // ───────────────────────── 版式 ─────────────────────────

  /** 幕布位置、地面线、灯心与影人身高（横竖版不同）。 */
  Y.layout = function (s) {
    const W = s.W, H = s.H;
    if (s.orientation === 'portrait') return { x: 0.06 * W, y: 0.08 * H, w: 0.88 * W, h: 0.82 * H, ground: 0.835 * H, lamp: [0.5 * W, 0.42 * H], S: 0.24 * H };
    return { x: 0.045 * W, y: 0.085 * H, w: 0.91 * W, h: 0.78 * H, ground: 0.805 * H, lamp: [0.5 * W, 0.42 * H], S: 0.4 * H };
  };

  // ───────────────────────── 路径与镂刻 ─────────────────────────

  /** 平滑闭合路径：点为 [x, y] 或 [x, y, 'c']（'c' 是尖角）。 */
  function shape(pts, closed = true) {
    const p = new Path2D(), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const first = pts[0][2] === 'c' ? pts[0] : mid(pts[n - 1], pts[0]);
    p.moveTo(first[0], first[1]);
    const c0 = pts[0][2] === 'c';
    for (let i = c0 ? 1 : 0; i <= (c0 ? n : n - 1); i++) {
      const a = pts[i % n], b = pts[(i + 1) % n];
      if (a[2] === 'c') p.lineTo(a[0], a[1]);
      else { const m = b[2] === 'c' ? b : mid(a, b); p.quadraticCurveTo(a[0], a[1], m[0], m[1]); }
    }
    if (closed) p.closePath();
    return p;
  }
  Y.shape = shape;

  /** 锯齿边：从 a 到 b 生成 n 个齿（齿尖朝法线 dir 侧）。 */
  function teeth(a, b, n, depth) {
    const out = [], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L;
    for (let i = 0; i <= 2 * n; i++) { const k = i / (2 * n), d = i % 2 ? depth : 0; out.push([a[0] + dx * k + nx * d, a[1] + dy * k + ny * d, 'c']); }
    return out;
  }
  const ellipse = (p, x, y, rx, ry, rot = 0) => { p.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
  const dot = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); return p; };
  /** 云纹卷：一条向内卷的螺旋（作刻线）。 */
  function curl(p, x, y, r, turns = 1.6, dir = 1, a0 = 0) {
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const k = i / n, a = a0 + dir * k * turns * TAU, rr = r * (1 - 0.85 * k);
      i ? p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : p.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    return p;
  }
  /** 回纹带：沿 x 重复的方折钩（作刻线）。 */
  function meander(p, x, y, w, h, n) {
    const st = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = x + i * st;
      p.moveTo(x0, y + h); p.lineTo(x0, y); p.lineTo(x0 + st * 0.8, y); p.lineTo(x0 + st * 0.8, y + h * 0.7); p.lineTo(x0 + st * 0.35, y + h * 0.7); p.lineTo(x0 + st * 0.35, y + h * 0.35);
    }
    return p;
  }
  Y.cut = { ellipse, dot, curl, meander, teeth };

  /** 镂空纹样：在 box=[x0,y0,x1,y1] 内铺满（调用前已裁到面板、已设为挖空）。 */
  function pattern(g, kind, box, st) {
    const [x0, y0, x1, y1] = box, p = new Path2D();
    if (kind === 'lattice') {
      for (let y = y0, r = 0; y <= y1 + st; y += st * 0.5, r++) for (let x = x0 + (r % 2) * st * 0.5; x <= x1 + st; x += st) { p.moveTo(x, y - st * 0.2); p.lineTo(x + st * 0.36, y); p.lineTo(x, y + st * 0.2); p.lineTo(x - st * 0.36, y); p.closePath(); }
      g.fill(p);
    } else if (kind === 'dots') {
      for (let y = y0, r = 0; y <= y1 + st; y += st * 0.87, r++) for (let x = x0 + (r % 2) * st * 0.5; x <= x1 + st; x += st) dot(p, x, y, st * 0.24);
      g.fill(p);
    } else if (kind === 'scales') {
      for (let y = y0, r = 0; y <= y1 + st; y += st * 0.55, r++) for (let x = x0 + (r % 2) * st * 0.5; x <= x1 + st; x += st) { p.moveTo(x + st * 0.42, y); p.arc(x, y, st * 0.42, 0, Math.PI); }
      g.lineWidth = st * 0.13; g.lineCap = 'round'; g.stroke(p);
    } else if (kind === 'coins') {
      for (let y = y0, r = 0; y <= y1 + st; y += st, r++) for (let x = x0 + (r % 2) * st * 0.5; x <= x1 + st; x += st) { dot(p, x, y, st * 0.36); }
      g.lineWidth = st * 0.1; g.stroke(p);
      const q = new Path2D();
      for (let y = y0, r = 0; y <= y1 + st; y += st, r++) for (let x = x0 + (r % 2) * st * 0.5; x <= x1 + st; x += st) q.rect(x - st * 0.08, y - st * 0.08, st * 0.16, st * 0.16);
      g.fill(q);
    } else if (kind === 'stripes') {
      for (let y = y0 + st * 0.5; y <= y1; y += st) { p.moveTo(x0, y); p.lineTo(x1, y); }
      g.lineWidth = st * 0.28; g.lineCap = 'round'; g.stroke(p);
    }
  }

  /**
   * 一块皮件（在贴图里画，单位已归一到身高 1）：半透明着色、皮纹斑驳、面板镂空、孔洞、刻线、深色轮廓。
   * @param {CanvasRenderingContext2D} g
   * @param {Path2D} path 外形
   * @param {string} color 皮色
   * @param {{box:number[], alpha?:number, seed?:number, lw?:number, panels?:{path:Path2D, kind:string, box:number[], st:number}[], holes?:Path2D, slits?:Path2D, slitW?:number, hollow?:boolean}} o
   */
  function hide(g, path, color, o) {
    const lw = o.lw ?? 0.0055, [bx0, by0, bx1, by1] = o.box;
    g.save();
    g.globalAlpha = o.hollow ? 0.2 : (o.alpha ?? 0.9);
    g.fillStyle = color; g.fill(path);
    g.globalAlpha = 1;
    if (!o.hollow) {
      g.clip(path);
      const r = wk.rng(o.seed ?? 1);
      for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(70,35,12,${r.range(0.04, 0.12).toFixed(3)})`; g.beginPath(); g.ellipse(r.range(bx0, bx1), r.range(by0, by1), r.range(0.01, 0.05), r.range(0.006, 0.03), r.range(0, 3), 0, TAU); g.fill(); }
    }
    g.restore();
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const pn of o.panels || []) {
      g.save(); g.clip(pn.path); g.globalCompositeOperation = 'destination-out'; pattern(g, pn.kind, pn.box, pn.st); g.restore();
      g.strokeStyle = P.ink; g.lineWidth = lw * 0.7; g.stroke(pn.path);
    }
    if (o.holes) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(o.holes); g.restore(); g.strokeStyle = P.ink; g.lineWidth = lw * 0.55; g.stroke(o.holes); }
    if (o.slits) { g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = o.slitW ?? 0.004; g.stroke(o.slits); g.restore(); }
    g.strokeStyle = P.ink; g.lineWidth = lw; g.stroke(path);
  }
  Y.hide = hide;

  /** 按尺寸缓存一张皮件贴图。box 为归一坐标的范围；返回 { img, ox, oy }（贴图里原点的位置）。 */
  function sprite(key, S, box, draw) {
    const k = S * Q, w = (box[2] - box[0]) * k, h = (box[3] - box[1]) * k;
    const img = C.cached(`py:${key}:${Math.round(S * 10)}`, w, h, (g) => { g.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k); draw(g); });
    return { img, ox: -box[0] * k, oy: -box[1] * k };
  }
  /** 把贴图画在 (x, y)，旋转 rot，水平缩放 sx（翻面用）。 */
  function put(ctx, sp, x, y, rot = 0, sx = 1, sc = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale((sx * sc) / Q, sc / Q); ctx.drawImage(sp.img, -sp.ox, -sp.oy); ctx.restore();
  }
  Y.sprite = sprite; Y.put = put;

  // ───────────────────────── 幕布 ─────────────────────────

  /** 戏台：暗处、木框（回纹边、匾额题字）、幕布（灯心亮、四周暗、布纹）。缓存。返回 layout。 */
  Y.stage = function (ctx, s, o = {}) {
    const L = Y.layout(s), u = s.u;
    const img = C.cached(`py-stage:${s.W}x${s.H}:${o.title || ''}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.night; g.fillRect(0, 0, w, h);
      const fx = L.x - 22 * u, fy = L.y - 40 * u, fw = L.w + 44 * u, fh = L.h + 40 * u + 60 * u;
      g.fillStyle = P.frame; g.fillRect(fx, fy, fw, fh);
      const n = wk.noise(5);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5 * u;
      for (let y = fy; y < fy + fh; y += 5 * u) { g.beginPath(); for (let x = fx; x <= fx + fw; x += 24 * u) g.lineTo(x, y + n.n2(x / 300, y / 40) * 3 * u); g.stroke(); }
      g.strokeStyle = P.carve; g.lineWidth = 3 * u;
      const band = (y, hh) => { const p = new Path2D(); meander(p, fx + 30 * u, y, fw - 60 * u, hh, Math.round((fw - 60 * u) / (34 * u))); g.stroke(p); };
      band(fy + 10 * u, 18 * u);
      band(L.y + L.h + 26 * u, 22 * u);
      // 幕布
      const gr = g.createRadialGradient(L.lamp[0], L.lamp[1], 0, L.lamp[0], L.lamp[1], 0.62 * Math.max(L.w, L.h));
      gr.addColorStop(0, P.hot); gr.addColorStop(0.42, P.lamp); gr.addColorStop(1, P.edge);
      g.fillStyle = gr; g.fillRect(L.x, L.y, L.w, L.h);
      // 布纹：经纬细线与低频斑驳
      g.save(); g.beginPath(); g.rect(L.x, L.y, L.w, L.h); g.clip();
      const r = wk.rng(21);
      g.globalAlpha = 0.07; g.strokeStyle = '#6B4320'; g.lineWidth = 1 * u;
      for (let x = L.x; x < L.x + L.w; x += 3.2 * u) { g.beginPath(); g.moveTo(x + r.range(-0.6, 0.6) * u, L.y); g.lineTo(x, L.y + L.h); g.stroke(); }
      for (let y = L.y; y < L.y + L.h; y += 3.2 * u) { g.beginPath(); g.moveTo(L.x, y); g.lineTo(L.x + L.w, y + r.range(-0.6, 0.6) * u); g.stroke(); }
      g.globalAlpha = 1;
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,70,30,${r.range(0.015, 0.05).toFixed(3)})`; g.beginPath(); g.ellipse(L.x + r() * L.w, L.y + r() * L.h, r.range(40, 160) * u, r.range(20, 80) * u, r.range(0, 3), 0, TAU); g.fill(); }
      // 灯心光斑
      const hs = g.createRadialGradient(L.lamp[0], L.lamp[1] - 20 * u, 0, L.lamp[0], L.lamp[1] - 20 * u, 0.2 * L.w);
      hs.addColorStop(0, 'rgba(255,240,190,0.5)'); hs.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = hs; g.fillRect(L.x, L.y, L.w, L.h);
      g.restore();
      g.strokeStyle = '#120A06'; g.lineWidth = 6 * u; g.strokeRect(L.x - 3 * u, L.y - 3 * u, L.w + 6 * u, L.h + 6 * u);
      if (o.title) {
        const pw = 170 * u, ph = 50 * u, px = s.W / 2 - pw / 2, py = fy - 18 * u;
        g.fillStyle = '#5E1F14'; g.fillRect(px, py, pw, ph);
        g.strokeStyle = P.gold; g.lineWidth = 2.5 * u; g.strokeRect(px + 5 * u, py + 5 * u, pw - 10 * u, ph - 10 * u);
        g.fillStyle = P.gold; g.font = wk.font('Ma Shan Zheng', Math.round(36 * u)); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(o.title, s.W / 2, py + ph / 2 + 2 * u);
      }
    });
    ctx.drawImage(img, 0, 0);
    return L;
  };

  /**
   * 贴幕：片子离幕距离 d（0 贴幕清楚 … 1 离幕虚、大、淡），以灯心为中心放大，multiply 叠到幕布上，只出现在幕布范围内。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} L layout
   * @param {{d?:number, fade?:number, zoom?:number}} o fade 0..1 额外淡出；zoom 当前取景倍数（换算模糊半径）
   * @param {(ctx:CanvasRenderingContext2D)=>void} draw
   */
  Y.press = function (ctx, s, L, o, draw) {
    const d = wk.clamp(o.d ?? 0), a = (1 - 0.55 * d) * (1 - wk.clamp(o.fade ?? 0));
    if (a <= 0.01) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip();
    const k = 1 + 0.32 * d;
    ctx.translate(L.lamp[0], L.lamp[1]); ctx.scale(k, k); ctx.translate(-L.lamp[0], -L.lamp[1]);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = a;
    const b = d * 16 * s.u * (o.zoom ?? 1);
    if (b > 0.4) ctx.filter = `blur(${b.toFixed(1)}px)`;
    draw(ctx);
    ctx.restore();
  };

  /** 灯光：k 0 熄 … 1 全亮；油灯有轻微明暗起伏。画在所有片子之后。 */
  Y.light = function (ctx, s, L, k, t) {
    const n = wk.noise(11).n1(t * 1.1);
    const a = (1 - wk.clamp(k)) * 0.93 + 0.035 + 0.03 * n;
    ctx.save();
    ctx.fillStyle = `rgba(22,10,3,${wk.clamp(a).toFixed(3)})`;
    ctx.fillRect(L.x, L.y, L.w, L.h);
    ctx.restore();
  };

  /** 收尾：细颗粒、暗角。 */
  Y.finish = function (ctx, s) {
    wk.post.grain(ctx, s, { amount: 0.07, size: 1.4 });
    wk.post.vignette(ctx, s, { amount: 0.35 });
  };

  // ───────────────────────── 景片 ─────────────────────────

  /** 地台：幕布底边一条镂空回纹的皮条，上沿有草叶齿。 */
  Y.floor = function (ctx, s, L) {
    const w = L.w / L.S, top = (L.ground - L.y) / L.S, hh = (L.y + L.h - L.ground) / L.S + 0.02;
    const sp = sprite(`floor:${s.orientation}`, L.S, [-0.02, -0.06, w + 0.02, hh], (g) => {
      const pts = [[0, hh, 'c'], ...teeth([0, 0.012], [w, 0.012], Math.round(w * 22), 0.03).map((p, i) => [p[0], i % 2 ? 0.012 - 0.022 - 0.012 * Math.sin(i * 1.7) ** 2 : 0.012, 'c']), [w, hh, 'c']];
      const path = shape(pts);
      const sl = new Path2D(); meander(sl, 0.02, 0.03, w - 0.04, 0.035, Math.round(w * 14));
      hide(g, path, P.hide, { box: [0, 0, w, hh], seed: 4, slits: sl, slitW: 0.007 });
    });
    put(ctx, sp, L.x, L.ground);
    return top;
  };

  /** 山石：太湖石式的外形、大小镂孔、云纹卷与刻线；底边站在地面。 */
  Y.rock = function (ctx, o) {
    const sp = sprite(`rock:${o.seed ?? 1}:${o.color || 'g'}`, o.S, [-0.66, -1.06, 0.66, 0.04], (g) => {
      const r = wk.rng(o.seed ?? 1), j = (v) => v + r.range(-0.03, 0.03);
      const pts = [[-0.58, 0, 'c'], [j(-0.5), -0.25], [j(-0.6), -0.45], [j(-0.42), -0.63], [j(-0.32), -0.9], [-0.08, -1.0], [j(0.1), -0.86], [0.24, -0.96], [j(0.42), -0.78], [j(0.36), -0.55], [j(0.54), -0.4], [j(0.48), -0.15], [0.58, 0, 'c']];
      const holes = new Path2D();
      ellipse(holes, -0.24, -0.62, 0.085, 0.13, 0.4); ellipse(holes, 0.2, -0.47, 0.055, 0.09, -0.5); ellipse(holes, -0.06, -0.3, 0.11, 0.065, 0.1);
      ellipse(holes, 0.3, -0.32, 0.045, 0.07, 0.2); dot(holes, -0.4, -0.26, 0.035); dot(holes, 0.05, -0.85, 0.03); dot(holes, 0.38, -0.6, 0.025);
      const sl = new Path2D();
      curl(sl, -0.35, -0.8, 0.07, 1.5, 1); curl(sl, 0.25, -0.45, 0.06, 1.5, -1); curl(sl, -0.2, -0.15, 0.06, 1.4, 1); curl(sl, 0.2, -0.82, 0.05, 1.4, -1);
      sl.moveTo(-0.5, -0.4); sl.quadraticCurveTo(-0.38, -0.45, -0.34, -0.36); sl.moveTo(0.42, -0.12); sl.quadraticCurveTo(0.3, -0.18, 0.18, -0.12); sl.moveTo(0.02, -0.72); sl.quadraticCurveTo(0.12, -0.7, 0.16, -0.6);
      hide(g, shape(pts), o.color || P.green, { box: [-0.6, -1, 0.6, 0], seed: (o.seed ?? 1) + 3, holes, slits: sl, slitW: 0.012, lw: 0.012 });
      // 草丛
      const grass = [[-0.62, 0, 'c']];
      for (let i = 0; i < 9; i++) grass.push([-0.6 + i * 0.03 + 0.015, -0.1 - (i % 3) * 0.04, 'c'], [-0.6 + (i + 1) * 0.03, 0, 'c']);
      hide(g, shape(grass), P.green, { box: [-0.6, -0.2, -0.3, 0], seed: 9, lw: 0.008 });
    });
    put(ctx, sp, o.x, o.ground, 0, o.flip ? -1 : 1);
  };

  /** 树：弯曲的树干与枝、五团扇贝边的树冠（鳞纹与铜钱纹镂空）。 */
  Y.tree = function (ctx, o) {
    const sp = sprite('tree', o.S, [-0.5, -1.04, 0.5, 0.03], (g) => {
      const trunk = [[-0.06, 0, 'c'], [-0.05, -0.2], [-0.07, -0.42], [-0.02, -0.6, 'c'], [-0.2, -0.72], [-0.22, -0.7, 'c'], [-0.04, -0.56], [0.0, -0.66, 'c'], [0.03, -0.7, 'c'], [0.03, -0.58], [0.2, -0.74, 'c'], [0.22, -0.72, 'c'], [0.05, -0.5], [0.04, -0.3], [0.07, 0, 'c']];
      const bark = new Path2D();
      for (let i = 0; i < 6; i++) { const y = -0.06 - i * 0.075; bark.moveTo(-0.03, y); bark.quadraticCurveTo(0, y - 0.02, 0.03, y + 0.005); }
      hide(g, shape(trunk), P.hide, { box: [-0.2, -0.75, 0.2, 0], seed: 2, slits: bark, slitW: 0.008, lw: 0.009 });
      const crowns = [[-0.22, -0.72, 0.17, 0.13, P.green], [0.22, -0.74, 0.17, 0.13, P.green], [0, -0.86, 0.2, 0.15, P.indigo], [-0.3, -0.52, 0.12, 0.09, P.indigo], [0.3, -0.54, 0.12, 0.09, P.green]];
      crowns.forEach(([cx, cy, rx, ry, col], i) => {
        const pts = [];
        for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU, m = 1 + 0.1 * Math.abs(Math.sin(a * 4.5)); pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m, 'c']); }
        const panel = new Path2D(); ellipse(panel, cx, cy, rx * 0.68, ry * 0.62);
        const holes = new Path2D(); dot(holes, cx, cy, Math.min(rx, ry) * 0.16);
        hide(g, shape(pts), col, { box: [cx - rx, cy - ry, cx + rx, cy + ry], seed: 30 + i, lw: 0.008, panels: [{ path: panel, kind: i % 2 ? 'coins' : 'scales', box: [cx - rx, cy - ry, cx + rx, cy + ry], st: 0.045 }], holes });
      });
    });
    put(ctx, sp, o.x, o.ground, o.rot ?? 0);
  };

  /** 祥云：三团云头与一条云尾，内刻云卷。 */
  Y.cloud = function (ctx, o) {
    const sp = sprite('cloud', o.S, [-0.75, -0.42, 0.75, 0.32], (g) => {
      const p = new Path2D();
      [[-0.32, -0.02, 0.2], [0.02, -0.14, 0.25], [0.36, 0.0, 0.18]].forEach(([x, y, r]) => dot(p, x, y, r));
      p.moveTo(-0.5, 0.12); p.quadraticCurveTo(0, 0.3, 0.55, 0.12); p.quadraticCurveTo(0.7, 0.2, 0.7, 0.05); p.quadraticCurveTo(0.72, 0.26, 0.4, 0.24); p.lineTo(-0.4, 0.24); p.quadraticCurveTo(-0.7, 0.24, -0.66, 0.06); p.closePath();
      const sl = new Path2D(); curl(sl, -0.32, -0.02, 0.15, 1.7, 1); curl(sl, 0.02, -0.14, 0.19, 1.8, -1); curl(sl, 0.36, 0.0, 0.13, 1.6, 1);
      hide(g, p, P.red, { box: [-0.6, -0.4, 0.7, 0.3], seed: 5, slits: sl, slitW: 0.02, lw: 0.012, alpha: 0.8 });
    });
    put(ctx, sp, o.x, o.y);
  };

  /** 亭子：翘角屋顶（鳞瓦镂空）、额枋、两根朱柱、回纹栏杆、两盏灯笼、镂空字招牌；底边站在地面。 */
  Y.pavilion = function (ctx, o) {
    const sign = o.sign || '集';
    const sp = sprite(`pav:${sign}`, o.S, [-0.68, -1.04, 0.68, 0.03], (g) => {
      // 台基
      const base = new Path2D(); base.rect(-0.5, -0.07, 1.0, 0.07);
      const bm = new Path2D(); meander(bm, -0.47, -0.055, 0.94, 0.04, 16);
      hide(g, base, P.hide, { box: [-0.5, -0.07, 0.5, 0], seed: 11, slits: bm, slitW: 0.007, lw: 0.007 });
      // 柱
      for (const x of [-0.38, 0.38]) {
        const pl = new Path2D(); pl.rect(x - 0.03, -0.64, 0.06, 0.57);
        const st = new Path2D(); for (let y = -0.6; y < -0.12; y += 0.06) { st.moveTo(x - 0.012, y); st.lineTo(x + 0.012, y); }
        hide(g, pl, P.red, { box: [x - 0.03, -0.64, x + 0.03, -0.07], seed: 12, slits: st, slitW: 0.008, lw: 0.007 });
      }
      // 栏杆
      const rail = new Path2D(); rail.rect(-0.48, -0.27, 0.96, 0.17);
      const rp = new Path2D(); rp.rect(-0.45, -0.24, 0.9, 0.11);
      hide(g, rail, P.red, { box: [-0.48, -0.27, 0.48, -0.1], seed: 13, lw: 0.007, panels: [{ path: rp, kind: 'lattice', box: [-0.45, -0.24, 0.45, -0.13], st: 0.05 }] });
      // 额枋
      const beam = new Path2D(); beam.rect(-0.5, -0.71, 1.0, 0.08);
      const bd = new Path2D(); for (let x = -0.45; x <= 0.45; x += 0.06) dot(bd, x, -0.67, 0.014);
      hide(g, beam, P.indigo, { box: [-0.5, -0.71, 0.5, -0.63], seed: 14, holes: bd, lw: 0.007 });
      // 屋顶
      const roof = [[-0.66, -0.8, 'c'], [-0.52, -0.71], [-0.3, -0.73], [0, -0.74], [0.3, -0.73], [0.52, -0.71], [0.66, -0.8, 'c'], [0.55, -0.8], [0.34, -0.87], [0.17, -0.95], [0.03, -0.98, 'c'], [-0.03, -0.98, 'c'], [-0.17, -0.95], [-0.34, -0.87], [-0.55, -0.8]];
      const tile = shape([[-0.48, -0.765], [-0.3, -0.84], [0, -0.92], [0.3, -0.84], [0.48, -0.765], [0.3, -0.77], [0, -0.775], [-0.3, -0.77]]);
      const fin = new Path2D(); curl(fin, -0.56, -0.79, 0.035, 1.3, 1); curl(fin, 0.56, -0.79, 0.035, 1.3, -1);
      hide(g, shape(roof), P.indigo, { box: [-0.66, -0.98, 0.66, -0.7], seed: 15, lw: 0.008, panels: [{ path: tile, kind: 'scales', box: [-0.5, -0.95, 0.5, -0.74], st: 0.045 }], slits: fin, slitW: 0.008 });
      const top = new Path2D(); dot(top, 0, -1.0, 0.025);
      hide(g, top, P.red, { box: [-0.03, -1.03, 0.03, -0.97], seed: 16, lw: 0.006 });
      // 灯笼
      for (const x of [-0.27, 0.27]) {
        g.strokeStyle = P.ink; g.lineWidth = 0.004; g.beginPath(); g.moveTo(x, -0.63); g.lineTo(x, -0.58); g.stroke();
        const ln = new Path2D(); ellipse(ln, x, -0.53, 0.045, 0.055);
        const rib = new Path2D(); for (const dx of [-0.022, 0, 0.022]) { rib.moveTo(x + dx, -0.57); rib.quadraticCurveTo(x + dx * 1.5, -0.53, x + dx, -0.49); }
        hide(g, ln, P.red, { box: [x - 0.05, -0.59, x + 0.05, -0.47], seed: 17, slits: rib, slitW: 0.006, lw: 0.006 });
        g.beginPath(); g.moveTo(x, -0.475); g.lineTo(x, -0.43); g.lineWidth = 0.008; g.stroke();
      }
      // 招牌：镂空字
      const pl = new Path2D(); pl.rect(-0.07, -0.63, 0.14, 0.17);
      hide(g, pl, P.red, { box: [-0.07, -0.63, 0.07, -0.46], seed: 18, lw: 0.007 });
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      const m = g.getTransform(), c = m.transformPoint(new DOMPoint(0, -0.543));
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.font = wk.font('Ma Shan Zheng', Math.round(0.115 * m.a)); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(sign, c.x, c.y); g.restore();
    });
    put(ctx, sp, o.x, o.ground);
  };

  // ───────────────────────── 影人 ─────────────────────────

  const FACE = [[-0.022, 0.015, 'c'], [-0.03, -0.03], [-0.055, -0.07], [-0.05, -0.115], [-0.02, -0.15], [0.02, -0.155], [0.045, -0.135], [0.05, -0.115, 'c'], [0.052, -0.1], [0.073, -0.08, 'c'], [0.055, -0.073, 'c'], [0.058, -0.063], [0.051, -0.057, 'c'], [0.056, -0.049], [0.05, -0.035], [0.038, -0.025], [0.02, -0.02], [0.02, 0.015, 'c']];

  /** 头茬：空脸侧影（细皮条勾出额、鼻、唇、下巴），眼眉耳为墨线；porter 戴头巾，elder 戴软帽留须。 */
  function head(kind) {
    return (g) => {
      hide(g, shape(FACE), P.hide, { box: [-0.06, -0.16, 0.08, 0.02], hollow: true, lw: 0.0055 });
      g.strokeStyle = P.ink; g.lineCap = 'round'; g.lineJoin = 'round';
      g.lineWidth = 0.0035; g.beginPath(); g.ellipse(0.032, -0.097, 0.013, 0.0042, -0.08, 0, TAU); g.stroke();
      g.fillStyle = P.ink; g.beginPath(); g.arc(0.036, -0.097, 0.0035, 0, TAU); g.fill();
      g.lineWidth = 0.004; g.beginPath(); g.moveTo(0.014, -0.11); g.quadraticCurveTo(0.03, kind === 'elder' ? -0.118 : -0.115, 0.047, kind === 'elder' ? -0.106 : -0.113); g.stroke();
      g.lineWidth = 0.003; g.beginPath(); g.moveTo(0.04, -0.06); g.lineTo(0.053, -0.059); g.stroke();
      g.lineWidth = 0.0035; g.beginPath(); g.arc(-0.012, -0.083, 0.011, -1.2, 1.9); g.stroke();
      if (kind === 'elder') {
        const cap = [[0.049, -0.125, 'c'], [0.04, -0.162], [0.0, -0.186], [-0.045, -0.172], [-0.063, -0.12], [-0.056, -0.098, 'c'], [-0.02, -0.11], [0.02, -0.122]];
        const cp = new Path2D(); ellipse(cp, -0.005, -0.15, 0.035, 0.02);
        hide(g, shape(cap), P.indigo, { box: [-0.065, -0.19, 0.05, -0.1], seed: 41, panels: [{ path: cp, kind: 'lattice', box: [-0.04, -0.17, 0.03, -0.13], st: 0.013 }] });
        const tas = new Path2D(); dot(tas, 0.0, -0.197, 0.012);
        hide(g, tas, P.red, { box: [-0.012, -0.21, 0.012, -0.185], seed: 42, lw: 0.004 });
        g.strokeStyle = P.ink; g.lineWidth = 0.0028;
        for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0.046 - i * 0.004, -0.04 + i * 0.002); g.quadraticCurveTo(0.05 - i * 0.006, 0.0, 0.03 - i * 0.008, 0.045 + (i % 2) * 0.01); g.stroke(); }
      } else {
        const scarf = [[0.046, -0.13, 'c'], [0.03, -0.158], [-0.01, -0.168], [-0.05, -0.146], [-0.064, -0.1], [-0.058, -0.068, 'c'], [-0.032, -0.078], [-0.022, -0.115], [0.02, -0.126]];
        const hd = new Path2D(); dot(hd, -0.03, -0.14, 0.006); dot(hd, -0.045, -0.115, 0.006); dot(hd, -0.012, -0.152, 0.006); dot(hd, -0.048, -0.09, 0.005);
        hide(g, shape(scarf), P.indigo, { box: [-0.065, -0.17, 0.05, -0.07], seed: 43, holes: hd });
        const tail = [[-0.058, -0.084, 'c'], [-0.086, -0.066], [-0.092, -0.045, 'c'], [-0.078, -0.056], [-0.054, -0.07, 'c']];
        hide(g, shape(tail), P.indigo, { box: [-0.11, -0.09, -0.05, -0.03], seed: 44, lw: 0.004 });
      }
    };
  }

  /** 上身：porter 短褂（锯齿下摆、胸前菱格、腰带铜钱纹），elder 长袍盖到脚踝（胸前菱格、下摆铜钱、回纹边）。原点在髋，向上为 -y。 */
  function torso(kind) {
    return (g) => {
      const col = kind === 'elder' ? P.red : P.indigo;
      const hemY = kind === 'elder' ? 0.44 : 0.035, front = kind === 'elder' ? 0.125 : 0.095, back = kind === 'elder' ? -0.095 : -0.085;
      const body = kind === 'elder'
        ? [[back, hemY, 'c'], [-0.088, 0.2], [-0.08, -0.05], [-0.072, -0.2], [-0.058, -0.285], [-0.028, -0.305], [-0.012, -0.3, 'c'], [0.024, -0.3, 'c'], [0.05, -0.287], [0.072, -0.24], [0.086, -0.12], [0.1, 0.1], [front, hemY, 'c']]
        : [[back, hemY, 'c'], [-0.079, -0.05], [-0.073, -0.2], [-0.06, -0.285], [-0.03, -0.305], [-0.012, -0.3, 'c'], [0.022, -0.3, 'c'], [0.05, -0.285], [0.07, -0.24], [0.08, -0.15], [0.088, -0.05], [front, hemY, 'c']];
      const pts = [...body, ...teeth([front, hemY], [back, hemY], kind === 'elder' ? 12 : 9, -0.012).slice(1, -1)];
      const chest = new Path2D(); ellipse(chest, 0.012, -0.175, 0.045, 0.072);
      const panels = [{ path: chest, kind: 'lattice', box: [-0.04, -0.25, 0.06, -0.1], st: 0.018 }];
      const sl = new Path2D();
      sl.moveTo(0.022, -0.296); sl.quadraticCurveTo(0.05, -0.25, 0.066, -0.2);
      curl(sl, -0.04, -0.25, 0.02, 1.5, 1);
      if (kind === 'elder') {
        const low = new Path2D(); low.rect(-0.06, 0.1, 0.14, 0.24);
        panels.push({ path: low, kind: 'coins', box: [-0.06, 0.1, 0.08, 0.34], st: 0.032 });
        meander(sl, back + 0.015, hemY - 0.06, front - back - 0.03, 0.03, 6);
      }
      const holes = new Path2D();
      for (let y = -0.17; y < -0.05; y += 0.03) dot(holes, -0.058, y, 0.0055);
      hide(g, shape(pts), col, { box: [back, -0.3, front, hemY], seed: kind === 'elder' ? 51 : 52, panels, slits: sl, slitW: 0.0045, holes });
      // 腰带
      const belt = new Path2D(); belt.rect(-0.082, -0.04, 0.172, 0.026);
      const bh = new Path2D(); for (let x = -0.065; x < 0.08; x += 0.022) dot(bh, x, -0.027, 0.006);
      hide(g, belt, kind === 'elder' ? P.indigo : P.hide, { box: [-0.08, -0.04, 0.09, -0.014], seed: 53, holes: bh, lw: 0.004 });
    };
  }

  /** 大腿（裤腿，横刻线）。原点在髋关节，沿 +y。 */
  function thigh(kind) {
    return (g) => {
      const sl = new Path2D(); for (let y = 0.05; y < 0.22; y += 0.045) { sl.moveTo(-0.018, y); sl.lineTo(0.018, y); }
      hide(g, shape([[-0.04, -0.012], [0.04, -0.012], [0.037, 0.12], [0.032, 0.248, 'c'], [-0.03, 0.248, 'c'], [-0.036, 0.12]]), kind === 'elder' ? P.indigo : P.green, { box: [-0.04, 0, 0.04, 0.25], seed: 61, slits: sl, slitW: 0.006 });
    };
  }
  /** 小腿（绑腿菱格）与布鞋。原点在膝，沿 +y。 */
  function shin(kind) {
    return (g) => {
      const band = new Path2D(); band.rect(-0.021, 0.03, 0.04, 0.16);
      hide(g, shape([[-0.03, -0.008], [0.03, -0.008], [0.026, 0.2], [0.024, 0.218, 'c'], [-0.03, 0.218, 'c']]), kind === 'elder' ? P.indigo : P.hide, { box: [-0.03, 0, 0.03, 0.22], seed: 62, panels: [{ path: band, kind: 'lattice', box: [-0.021, 0.03, 0.02, 0.19], st: 0.014 }] });
      const shoe = shape([[-0.034, 0.212, 'c'], [0.03, 0.208], [0.07, 0.226], [0.082, 0.244, 'c'], [-0.036, 0.244, 'c']]);
      const sh = new Path2D(); dot(sh, 0.04, 0.228, 0.006);
      hide(g, shoe, P.ink, { box: [-0.036, 0.21, 0.08, 0.245], seed: 63, holes: sh, alpha: 0.85, lw: 0.004 });
    };
  }
  /** 上臂（袖）。原点在肩，沿 +y，长 0.13。 */
  function upper(kind) {
    return (g) => {
      const wide = kind === 'elder' ? 0.012 : 0;
      const sl = new Path2D(); for (let y = 0.03; y < 0.12; y += 0.035) { sl.moveTo(-0.014, y); sl.lineTo(0.014, y); }
      hide(g, shape([[-0.03 - wide, -0.014], [0.03, -0.014], [0.026, 0.132, 'c'], [-0.026 - wide, 0.132, 'c']]), kind === 'elder' ? P.red : P.indigo, { box: [-0.04, 0, 0.03, 0.13], seed: 64, slits: sl, slitW: 0.005 });
    };
  }
  /** 前臂与手：袖口回纹，空心手掌。原点在肘，沿 +y，手心在 0.12。 */
  function fore(kind) {
    return (g) => {
      const sleeve = kind === 'elder'
        ? [[-0.028, -0.012], [0.028, -0.012], [0.034, 0.07], [0.03, 0.094, 'c'], [-0.05, 0.102, 'c'], [-0.044, 0.06]]
        : [[-0.025, -0.012], [0.025, -0.012], [0.022, 0.088, 'c'], [-0.022, 0.088, 'c']];
      const cuff = new Path2D(); meander(cuff, -0.02, 0.066, 0.04, 0.014, 3);
      hide(g, shape([[-0.016, 0.082], [0.018, 0.082], [0.023, 0.108], [0.013, 0.13], [-0.008, 0.128], [-0.019, 0.106]]), P.hide, { box: [-0.02, 0.08, 0.025, 0.13], hollow: true, lw: 0.0045 });
      g.strokeStyle = P.ink; g.lineWidth = 0.0035; g.beginPath(); g.moveTo(0.018, 0.096); g.quadraticCurveTo(0.03, 0.1, 0.026, 0.112); g.stroke();
      hide(g, shape(sleeve), kind === 'elder' ? P.red : P.indigo, { box: [-0.05, 0, 0.034, 0.1], seed: 65, slits: cuff, slitW: 0.004 });
    };
  }

  const KIND_PIECES = {};
  function pieces(kind, S) {
    const k = `${kind}:${Math.round(S * 10)}`;
    if (!KIND_PIECES[k]) {
      KIND_PIECES[k] = {
        head: sprite(`head:${kind}`, S, [-0.12, -0.21, 0.08, 0.06], head(kind)),
        torso: sprite(`torso:${kind}`, S, [-0.11, -0.32, 0.14, kind === 'elder' ? 0.47 : 0.06], torso(kind)),
        thigh: sprite(`thigh:${kind}`, S, [-0.045, -0.02, 0.045, 0.26], thigh(kind)),
        shin: sprite(`shin:${kind}`, S, [-0.04, -0.015, 0.09, 0.25], shin(kind)),
        upper: sprite(`upper:${kind}`, S, [-0.045, -0.02, 0.035, 0.14], upper(kind)),
        fore: sprite(`fore:${kind}`, S, [-0.055, -0.02, 0.04, 0.135], fore(kind)),
      };
    }
    return KIND_PIECES[k];
  }

  const DEF = (S) => [
    { name: 'spine', len: 0.3 * S, rest: Math.PI },
    { name: 'head', parent: 'spine', len: 0.15 * S },
    { name: 'thighL', len: 0.24 * S }, { name: 'shinL', parent: 'thighL', len: 0.24 * S },
    { name: 'thighR', len: 0.24 * S }, { name: 'shinR', parent: 'thighR', len: 0.24 * S },
  ];

  /** 双手的常用位置（相对肩，单位身高；x 向前、y 向下）。 */
  Y.hands = {
    hang: { near: [0.03, 0.235], far: [-0.01, 0.235] },
    pole: { near: [0.17, -0.025], far: [-0.13, -0.02] },
    bow: { near: [0.13, 0.085], far: [0.115, 0.095] },
    swing: (ph) => ({ near: [0.03 + 0.09 * Math.sin(ph * TAU), 0.225], far: [-0.01 - 0.09 * Math.sin(ph * TAU), 0.225] }),
  };
  Y.mixHands = (a, b, k) => ({ near: [wk.lerp(a.near[0], b.near[0], k), wk.lerp(a.near[1], b.near[1], k)], far: [wk.lerp(a.far[0], b.far[0], k), wk.lerp(a.far[1], b.far[1], k)] });

  /**
   * 影人：侧身剪影、身子僵直；走路是上下颠步，手由杆带动，头茬可翻面（turn 1 → -1 回头）；关节铆钉、颈部主杆与两根手杆。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{kind:'porter'|'elder', x:number, ground:number, S:number, flip?:boolean, walk?:number|null, walkK?:number, bow?:number, turn?:number,
   *   hands?:{near:number[], far:number[]}, rodY?:number, hop?:number}} o walk 步态相位（null 为站立）；walkK 走路权重；bow 作揖弯腰 0..1；rodY 杆尾的画面 y
   * @returns {{neck:number[], shoulder:number[], top:number[], hands:number[][]}} 画面坐标
   */
  Y.figure = function (ctx, o) {
    const S = o.S, pc = pieces(o.kind, S), dir = o.flip ? -1 : 1, wk_ = o.walkK ?? (o.walk == null ? 0 : 1);
    const stand = { thighL: -0.04, thighR: 0.05, shinL: 0, shinR: 0 };
    const w = o.walk == null ? stand : R.walk(o.walk, { stride: 0.3, knee: 0.35, arm: 0, lean: 0 });
    const pose = R.mix(stand, w, wk_);
    pose.spine = -0.42 * (o.bow ?? 0) - 0.02 * wk_;
    pose.head = 0.12 * (o.bow ?? 0);
    let b = R.solve(DEF(S), pose, { x: 0, y: 0 });
    const lift = Math.max(b.shinL.y1, b.shinR.y1) + 0.24 * S;
    const bob = (o.walk == null ? 0 : -0.024 * S * (0.5 - 0.5 * Math.cos(o.walk * 2 * TAU)) * wk_) - (o.hop ?? 0) * S;
    b = R.solve(DEF(S), pose, { x: 0, y: -lift + bob });
    ctx.save();
    ctx.translate(o.x, o.ground); ctx.scale(dir, 1);
    const ang = (bn) => -bn.a, up = (bn) => -(bn.a - Math.PI);
    const sp = b.spine, rot = up(sp), cs = Math.cos(rot), sn = Math.sin(rot);
    const loc = (lx, ly) => [sp.x0 + lx * cs - ly * sn, sp.y0 + lx * sn + ly * cs];
    const sh = loc(-0.012 * S, -0.265 * S), neck = [sp.x1, sp.y1];
    const H = o.hands || Y.hands.hang, l1 = 0.13 * S, l2 = 0.12 * S;
    const arm = (t) => {
      const tx = sh[0] + t[0] * S, ty = sh[1] + t[1] * S, e = R.ik2(sh[0], sh[1], tx, ty, l1, l2, 1);
      const a2 = Math.atan2(tx - e[0], ty - e[1]);
      return { e, a1: Math.atan2(e[0] - sh[0], e[1] - sh[1]), a2, hand: [e[0] + Math.sin(a2) * 0.118 * S, e[1] + Math.cos(a2) * 0.118 * S] };
    };
    const far = arm(H.far), near = arm(H.near);
    const rivet = (p) => { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(p[0], p[1], 0.0085 * S, 0, TAU); ctx.fill(); ctx.fillStyle = '#E9C88E'; ctx.beginPath(); ctx.arc(p[0], p[1], 0.0038 * S, 0, TAU); ctx.fill(); };
    // 远侧手、远侧腿 → 近侧腿 → 身子 → 头 → 近侧手（multiply 下顺序不改变颜色，只决定铆钉在上）
    put(ctx, pc.upper, sh[0], sh[1], -far.a1); put(ctx, pc.fore, far.e[0], far.e[1], -far.a2);
    put(ctx, pc.thigh, b.thighL.x0, b.thighL.y0, ang(b.thighL)); put(ctx, pc.shin, b.shinL.x0, b.shinL.y0, ang(b.shinL));
    put(ctx, pc.thigh, b.thighR.x0, b.thighR.y0, ang(b.thighR)); put(ctx, pc.shin, b.shinR.x0, b.shinR.y0, ang(b.shinR));
    put(ctx, pc.torso, sp.x0, sp.y0, rot);
    put(ctx, pc.head, neck[0], neck[1], up(b.head), o.turn ?? 1);
    put(ctx, pc.upper, sh[0], sh[1], -near.a1); put(ctx, pc.fore, near.e[0], near.e[1], -near.a2);
    [[b.thighR.x0, b.thighR.y0], [b.shinR.x0, b.shinR.y0], [b.shinL.x0, b.shinL.y0], far.e, near.e, sh, neck].forEach(rivet);
    // 操纵杆：颈部主杆、两根手杆，从下方伸出幕布
    if (o.rodY != null) {
      const ry = o.rodY - o.ground;
      ctx.save();
      ctx.strokeStyle = P.ink; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.85;
      const rod = (p, dx, w) => { ctx.lineWidth = 0.0035 * S; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 0.012 * S, p[1] + 0.03 * S); ctx.stroke(); ctx.lineWidth = w * S; ctx.beginPath(); ctx.moveTo(p[0] - 0.012 * S, p[1] + 0.03 * S); ctx.lineTo(p[0] + dx * S, ry); ctx.stroke(); };
      rod(loc(0.01 * S, -0.27 * S), -0.2, 0.009);
      rod(near.hand, -0.08, 0.006);
      rod(far.hand, -0.16, 0.006);
      ctx.restore();
    }
    ctx.restore();
    const W = (p) => [o.x + dir * p[0], o.ground + p[1]];
    return { neck: W(neck), shoulder: W(sh), top: W(loc(0.005 * S, -0.305 * S)), hands: [W(near.hand), W(far.hand)] };
  };

  // ───────────────────────── 担子与鸡 ─────────────────────────

  /** 竹筐：菱格编织镂空、口沿铜钱孔、底箍。原点在口沿中心，向下 +y。 */
  function basket(g) {
    const body = shape([[-0.5, 0, 'c'], [0.5, 0, 'c'], [0.4, 0.72, 'c'], [-0.4, 0.72, 'c']]);
    const pn = shape([[-0.44, 0.1, 'c'], [0.44, 0.1, 'c'], [0.38, 0.6, 'c'], [-0.38, 0.6, 'c']]);
    const holes = new Path2D(); for (let x = -0.4; x <= 0.41; x += 0.1) dot(holes, x, 0.05, 0.018);
    hide(g, body, P.hide, { box: [-0.5, 0, 0.5, 0.72], seed: 71, lw: 0.025, panels: [{ path: pn, kind: 'lattice', box: [-0.44, 0.1, 0.44, 0.6], st: 0.13 }], holes });
  }
  /** 青菜：几片叶子（叶脉刻线）。原点在筐口。 */
  function greens(g) {
    [[-0.2, -0.05, -0.5], [0.05, -0.12, 0.05], [0.25, -0.04, 0.55], [-0.05, 0, -0.15]].forEach(([x, y, r], i) => {
      g.save(); g.translate(x, y); g.rotate(r);
      const leaf = shape([[0, 0.1, 'c'], [-0.12, -0.12], [0, -0.42, 'c'], [0.12, -0.12]]);
      const vein = new Path2D(); vein.moveTo(0, 0.05); vein.lineTo(0, -0.34); for (let k = 0; k < 4; k++) { vein.moveTo(0, -0.05 - k * 0.08); vein.lineTo(-0.06, -0.1 - k * 0.08); vein.moveTo(0, -0.05 - k * 0.08); vein.lineTo(0.06, -0.1 - k * 0.08); }
      hide(g, leaf, i % 2 ? P.green : '#6FA05E', { box: [-0.12, -0.42, 0.12, 0.1], seed: 80 + i, slits: vein, slitW: 0.018, lw: 0.02 });
      g.restore();
    });
  }

  /**
   * 扁担与两只筐：扁担压在肩头（tilt 倾角），两头用绳吊筐，筐随步子轻摆；前筐装青菜，后筐给鸡留位置。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{at:number[], S:number, flip?:boolean, tilt?:number, swing?:number}} o at 为肩头画面坐标
   * @returns {{rear:number[], front:number[]}} 两只筐口中心的画面坐标
   */
  Y.carry = function (ctx, o) {
    const S = o.S, dir = o.flip ? -1 : 1, B = 0.2 * S, tilt = o.tilt ?? 0;
    const bsp = sprite('basket', B, [-0.55, -0.05, 0.55, 0.78], basket), gsp = sprite('greens', B, [-0.45, -0.5, 0.45, 0.12], greens);
    ctx.save();
    ctx.translate(o.at[0], o.at[1]); ctx.scale(dir, 1); ctx.rotate(tilt);
    const ends = [[-0.46 * S, 0.015 * S], [0.5 * S, 0.015 * S]];
    ctx.strokeStyle = P.ink; ctx.lineCap = 'round';
    ctx.lineWidth = 0.02 * S; ctx.beginPath(); ctx.moveTo(ends[0][0], ends[0][1]); ctx.quadraticCurveTo(0, -0.012 * S, ends[1][0], ends[1][1]); ctx.stroke();
    ctx.strokeStyle = P.hide; ctx.lineWidth = 0.009 * S; ctx.beginPath(); ctx.moveTo(ends[0][0], ends[0][1]); ctx.quadraticCurveTo(0, -0.012 * S, ends[1][0], ends[1][1]); ctx.stroke();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 0.004 * S;
    for (let x = -0.4; x < 0.5; x += 0.13) { ctx.beginPath(); ctx.moveTo(x * S, -0.002 * S); ctx.lineTo(x * S, 0.022 * S); ctx.stroke(); }
    ends.forEach((e, i) => {
      ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(-tilt + (o.swing ?? 0) * (i ? 1 : -0.8));
      const drop = 0.26 * S;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 0.0035 * S;
      for (const dx of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * B, drop); ctx.stroke(); }
      if (i === 1) put(ctx, gsp, 0, drop);
      put(ctx, bsp, 0, drop);
      ctx.restore();
    });
    ctx.restore();
    // 筐口中心的画面坐标
    const pt = (i) => {
      const e = ends[i], c = Math.cos(tilt), sN = Math.sin(tilt), ex = e[0] * c - e[1] * sN, ey = e[0] * sN + e[1] * c;
      const a = (o.swing ?? 0) * (i ? 1 : -0.8), drop = 0.26 * S;
      return [o.at[0] + dir * (ex - Math.sin(a) * drop), o.at[1] + ey + Math.cos(a) * drop];
    };
    return { rear: pt(0), front: pt(1) };
  };

  /** 鸡身（含头、冠、尾羽）与翅膀两张贴图。单位为鸡高。 */
  function chickenBody(g) {
    const tail = shape([[-0.2, -0.35], [-0.5, -0.95], [-0.36, -0.9], [-0.42, -1.12], [-0.25, -0.95], [-0.22, -1.1], [-0.08, -0.6]]);
    const ts = new Path2D(); ts.moveTo(-0.22, -0.45); ts.quadraticCurveTo(-0.38, -0.7, -0.42, -0.95); ts.moveTo(-0.18, -0.5); ts.quadraticCurveTo(-0.26, -0.8, -0.25, -0.98);
    hide(g, tail, P.green, { box: [-0.5, -1.12, -0.08, -0.35], seed: 91, slits: ts, slitW: 0.025, lw: 0.022 });
    const body = shape([[-0.32, -0.4], [-0.1, -0.68], [0.18, -0.7], [0.26, -0.95], [0.38, -1.02], [0.47, -0.92, 'c'], [0.6, -0.88, 'c'], [0.47, -0.84], [0.44, -0.72], [0.42, -0.5], [0.26, -0.22], [-0.05, -0.12], [-0.28, -0.22]]);
    const pn = shape([[-0.22, -0.4], [0.0, -0.6], [0.3, -0.55], [0.3, -0.3], [0.05, -0.2], [-0.18, -0.26]]);
    const holes = new Path2D(); ellipse(holes, 0.4, -0.92, 0.028, 0.022);
    hide(g, body, P.hide, { box: [-0.32, -1.02, 0.6, -0.12], seed: 92, lw: 0.022, holes, panels: [{ path: pn, kind: 'scales', box: [-0.22, -0.6, 0.3, -0.2], st: 0.1 }] });
    const comb = shape([[0.28, -0.98, 'c'], [0.28, -1.08], [0.33, -1.03], [0.37, -1.12], [0.41, -1.04], [0.46, -1.08], [0.45, -0.97, 'c']]);
    hide(g, comb, P.red, { box: [0.28, -1.12, 0.46, -0.97], seed: 93, lw: 0.018 });
    const wat = new Path2D(); ellipse(wat, 0.46, -0.79, 0.03, 0.05);
    hide(g, wat, P.red, { box: [0.43, -0.84, 0.49, -0.74], seed: 94, lw: 0.016 });
  }
  function chickenWing(g) {
    const wing = shape([[0, 0, 'c'], [0.22, -0.04], [0.2, 0.16], [0.04, 0.3, 'c'], [0.0, 0.22, 'c'], [-0.05, 0.28, 'c'], [-0.08, 0.16, 'c'], [-0.12, 0.2, 'c'], [-0.1, 0.05]]);
    const sl = new Path2D(); for (let k = 0; k < 3; k++) { sl.moveTo(0.12 - k * 0.06, 0.02); sl.quadraticCurveTo(0.1 - k * 0.07, 0.12, 0.04 - k * 0.06, 0.2); }
    hide(g, wing, P.indigo, { box: [-0.12, -0.04, 0.22, 0.3], seed: 95, slits: sl, slitW: 0.02, lw: 0.02 });
  }

  /**
   * 鸡：蹲在筐里，flap 0..1 扑腾（身子抬起、翅膀快速上下、头一点一点）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, S:number, flip?:boolean, flap?:number, t:number}} o (x, y) 为筐口中心
   */
  Y.chicken = function (ctx, o) {
    const S = o.S, f = wk.clamp(o.flap ?? 0), dir = o.flip ? -1 : 1;
    const bsp = sprite('chick-body', S, [-0.55, -1.15, 0.65, -0.08], chickenBody), wsp = sprite('chick-wing', S, [-0.15, -0.08, 0.25, 0.33], chickenWing);
    const t = R.stepped(o.t, 15);
    const rise = f * (0.32 + 0.06 * Math.sin(t * 9)) * S, bob = 0.03 * S * Math.sin(t * 5);
    ctx.save();
    ctx.translate(o.x, o.y + 0.3 * S - rise + bob * (1 - f)); ctx.scale(dir, 1); ctx.rotate(-0.12 * f);
    put(ctx, bsp, 0, 0);
    const wa = -0.25 - f * (0.5 + 0.7 * (0.5 + 0.5 * Math.sin(t * 26)));
    put(ctx, wsp, 0.02 * S, -0.58 * S, wa);
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(0.02 * S, -0.58 * S, 0.025 * S, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /** 羽毛：扑腾时飘出几片小羽，左右摆着落下。k 出现进度，t 全片时间。 */
  Y.feathers = function (ctx, o) {
    if ((o.k ?? 0) <= 0) return;
    const sp = sprite('feather', o.S, [-0.2, -0.6, 0.2, 0.1], (g) => {
      const p = shape([[0, 0.06, 'c'], [-0.12, -0.2], [0, -0.55, 'c'], [0.12, -0.2]]);
      const sl = new Path2D(); sl.moveTo(0, 0.02); sl.lineTo(0, -0.45);
      hide(g, p, P.indigo, { box: [-0.12, -0.55, 0.12, 0.06], seed: 96, slits: sl, slitW: 0.03, lw: 0.03 });
    });
    const r = wk.rng(97);
    for (let i = 0; i < 5; i++) {
      const t0 = r.range(0, 0.6), vx = r.range(-1, 1), q = wk.clamp((o.k - t0 * 0.3) / 1);
      if (q <= 0) continue;
      const x = o.x + vx * 0.5 * o.S * q * 4 + Math.sin(q * 9 + i) * 0.15 * o.S, y = o.y - Math.sin(Math.min(1, q * 3) * Math.PI * 0.5) * 0.6 * o.S + q * q * 1.8 * o.S;
      ctx.save(); ctx.globalAlpha *= 1 - wk.clamp((q - 0.75) / 0.25); put(ctx, sp, x, y, Math.sin(q * 7 + i) * 0.8 + vx); ctx.restore();
    }
  };
})();
