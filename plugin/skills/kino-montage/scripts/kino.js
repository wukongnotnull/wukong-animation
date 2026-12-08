/* 构成主义蒙太奇 · 风格积木 —— 挂在 wk.kino 下。依赖 wk.c2d（canvas2d）、wk.post（film-post）。
 * 二十年代先锋电影的冲突蒙太奇：黑白高反差胶片加一个红色；强对角线、仰拍的巨大剪影与工业物件
 * （高压线塔、烟囱、锤、扳手、齿轮），几何化的人脸侧影，粗体大字的字幕卡，局部叠印与重复。
 * 镜头之间靠方向与形状的冲突硬切衔接（见 STYLE.md「6. 运动语言 · 转场」）。
 * 约定：长度参数都是已乘 s.u 的像素；角度为弧度，屏幕坐标（y 向下，正角顺时针）。
 */
(function () {
  'use strict';
  const K = (wk.kino = {});
  const TAU = Math.PI * 2;

  /** 黑白胶片的灰阶加一个红（STYLE.md「2. 色彩」） */
  K.palette = { black: '#0E0D0C', shadow: '#34312D', grey: '#77736B', silver: '#B9B4A9', white: '#ECE8DE', red: '#C8281C' };
  const P = K.palette;

  // 局部坐标 → 世界坐标
  const toWorld = (x, y, a, lx, ly) => [x + Math.cos(a) * lx - Math.sin(a) * ly, y + Math.sin(a) * lx + Math.cos(a) * ly];

  /**
   * 天空 / 底：按对角线方向曝光衰减的灰阶（一角亮、对角暗），叠一层低频的显影不匀。结果缓存。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{x?:number, y?:number, light?:string, dark?:string, reach?:number, seed?:number}} [o] (x, y) 亮处（画幅比例）；reach 亮区半径（画面对角线的倍数）
   */
  K.sky = function (ctx, s, o = {}) {
    const x = o.x ?? 0.2, y = o.y ?? 0.1, light = o.light || P.white, dark = o.dark || P.grey, reach = o.reach ?? 1, seed = o.seed ?? 1;
    const img = wk.c2d.cached(`kino-sky:${s.W}x${s.H}:${x}:${y}:${light}:${dark}:${reach}:${seed}`, s.W, s.H, (g, w, h) => {
      const R = Math.hypot(w, h) * reach;
      const gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
      gr.addColorStop(0, light);
      gr.addColorStop(0.55, mix(light, dark, 0.55));
      gr.addColorStop(1, dark);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // 显影不匀：低分辨率噪声放大后轻轻叠上
      const n = wk.noise(seed), lw = 48, lh = Math.max(8, Math.round((48 * h) / w));
      const low = wk.c2d.offscreen(lw, lh), id = low.ctx.createImageData(lw, lh);
      for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
        const v = 128 + 127 * n.fbm2(i / 9, j / 9, 3), k = (j * lw + i) * 4;
        id.data[k] = id.data[k + 1] = id.data[k + 2] = v;
        id.data[k + 3] = 255;
      }
      low.ctx.putImageData(id, 0, 0);
      g.globalCompositeOperation = 'overlay';
      g.globalAlpha = 0.22;
      g.imageSmoothingEnabled = true;
      g.drawImage(low.canvas, 0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  function mix(a, b, k) {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
  }
  K.mix = mix;

  /**
   * 光束：从一点放射出的几道硬边亮楔（探照灯 / 天光），可随 rot 缓慢转动。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, angle:number, spread:number, n?:number, len:number, rot?:number, color?:string, alpha?:number, seed?:number}} o
   */
  K.rays = function (ctx, o) {
    const r = wk.rng(o.seed ?? 3), n = o.n ?? 5;
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 0.22;
    ctx.fillStyle = o.color || P.white;
    for (let i = 0; i < n; i++) {
      const c = o.angle + (o.rot ?? 0) + o.spread * ((i + 0.5) / n - 0.5) + r.range(-0.04, 0.04);
      const w = o.spread / n * r.range(0.25, 0.55);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + Math.cos(c - w / 2) * o.len, o.y + Math.sin(c - w / 2) * o.len);
      ctx.lineTo(o.x + Math.cos(c + w / 2) * o.len, o.y + Math.sin(c + w / 2) * o.len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 高压线塔（仰拍）：塔脚宽、塔顶窄，格构的 X 撑向上越来越密，上部两层横担挂绝缘子串。
   * (x, y) 是塔脚中点，angle 是塔身相对竖直的倾斜（正值向右倒）。返回横担端点的世界坐标（接电线用）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, w:number, top?:number, angle?:number, panels?:number, color?:string, lw?:number, arms?:number[]}} o
   * @returns {number[][]}
   */
  K.pylon = function (ctx, o) {
    const h = o.h, w = o.w, top = o.top ?? w * 0.12, a = o.angle ?? 0, n = o.panels ?? 11, lw = o.lw ?? w * 0.018;
    const q = 0.84, unit = h * (1 - q) / (1 - Math.pow(q, n));
    const lv = [0];
    for (let i = 0; i < n; i++) lv.push(lv[i] + unit * Math.pow(q, i));
    const half = (y) => wk.lerp(w / 2, top / 2, Math.pow(y / h, 0.8));
    const tips = [];
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(a);
    ctx.strokeStyle = o.color || P.black;
    ctx.fillStyle = o.color || P.black;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    // 主材：两条腿
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sg * (w / 2 + lw * 1.5), lw);
      ctx.lineTo(sg * half(h), -h);
      ctx.lineTo(sg * (half(h) - lw * 1.2), -h);
      ctx.lineTo(sg * (w / 2 - lw * 1.5), lw);
      ctx.fill();
    }
    // 斜材与横材：每格一对 X
    for (let i = 0; i < n; i++) {
      const y0 = lv[i], y1 = lv[i + 1], h0 = half(y0), h1 = half(y1);
      ctx.lineWidth = lw * (0.45 + 0.55 * (h0 / (w / 2)));
      ctx.beginPath();
      ctx.moveTo(-h0, -y0); ctx.lineTo(h1, -y1);
      ctx.moveTo(h0, -y0); ctx.lineTo(-h1, -y1);
      ctx.moveTo(-h1, -y1); ctx.lineTo(h1, -y1);
      ctx.stroke();
    }
    // 横担：桁架 + 绝缘子串
    for (const f of o.arms ?? [0.78, 0.9]) {
      const y = h * f, hw = half(y), ext = hw * 2.6 + w * 0.12, th = Math.max(lw * 3, (h - y) * 0.06);
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(-hw - ext, -y); ctx.lineTo(hw + ext, -y);
      ctx.moveTo(-hw - ext, -y); ctx.lineTo(-hw, -y - th);
      ctx.moveTo(hw + ext, -y); ctx.lineTo(hw, -y - th);
      ctx.moveTo(-hw, -y - th); ctx.lineTo(hw, -y - th);
      ctx.stroke();
      ctx.lineWidth = lw * 0.5;
      ctx.beginPath();
      const segs = 6;
      for (let k = 0; k < segs; k++) {
        const xa = -hw - ext + ((ext) * k) / segs, xb = -hw - ext + ((ext) * (k + 1)) / segs;
        ctx.moveTo(xa, -y); ctx.lineTo(xb, -y - th * ((k + 1) / segs));
        ctx.moveTo(-xa, -y); ctx.lineTo(-xb, -y - th * ((k + 1) / segs));
      }
      ctx.stroke();
      for (const sg of [-1, 1]) {
        const tx = sg * (hw + ext * 0.92), len = th * 2.4;
        ctx.lineWidth = lw * 0.6;
        ctx.beginPath(); ctx.moveTo(tx, -y); ctx.lineTo(tx, -y + len); ctx.stroke();
        for (let k = 1; k <= 5; k++) { ctx.beginPath(); ctx.ellipse(tx, -y + (len * k) / 6, lw * 1.9, lw * 0.7, 0, 0, TAU); ctx.fill(); }
        tips.push(toWorld(o.x, o.y, a, tx, -y + len));
      }
    }
    // 塔尖
    ctx.beginPath();
    ctx.moveTo(-half(h), -h); ctx.lineTo(0, -h - top * 1.6); ctx.lineTo(half(h), -h);
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
    return tips;
  };

  /**
   * 烟囱（仰拍）：下粗上细，顶部几道亮箍，侧面一列爬梯。返回烟囱口中点的世界坐标。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, w:number, top?:number, angle?:number, color?:string, band?:string, lit?:string}} o lit 迎光一侧的亮边颜色
   * @returns {number[]}
   */
  K.chimney = function (ctx, o) {
    const h = o.h, w = o.w, top = o.top ?? w * 0.45, a = o.angle ?? 0;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(a);
    ctx.fillStyle = o.color || P.shadow;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0); ctx.lineTo(-top / 2, -h); ctx.lineTo(top / 2, -h); ctx.lineTo(w / 2, 0);
    ctx.fill();
    if (o.lit) {
      ctx.fillStyle = o.lit;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0); ctx.lineTo(top / 2, -h); ctx.lineTo(top * 0.28, -h); ctx.lineTo(w * 0.3, 0);
      ctx.fill();
    }
    ctx.fillStyle = o.band || P.silver;
    for (const f of [0.9, 0.94, 0.62]) {
      const hw = wk.lerp(w / 2, top / 2, f), bh = h * 0.012;
      ctx.fillRect(-hw, -h * f - bh, hw * 2, bh);
    }
    ctx.fillStyle = o.color || P.shadow;
    ctx.fillRect(-top / 2 - w * 0.04, -h, top + w * 0.08, h * 0.02);
    // 爬梯
    ctx.strokeStyle = o.band || P.silver;
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.beginPath();
    for (let f = 0.05; f < 0.95; f += 0.035) {
      const hx = wk.lerp(w / 2, top / 2, f) * -0.55;
      ctx.moveTo(hx - w * 0.04, -h * f); ctx.lineTo(hx + w * 0.04, -h * f);
    }
    ctx.stroke();
    ctx.restore();
    return toWorld(o.x, o.y, a, 0, -h);
  };

  /**
   * 烟：一串沿 dir 方向漂走的烟团，越远越大越淡。按 t 循环（纯函数）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, t:number, dir:number, len:number, size:number, n?:number, rate?:number, color?:string, alpha?:number, seed?:number}} o
   */
  K.smoke = function (ctx, o) {
    const n = o.n ?? 9, r = wk.rng(o.seed ?? 5), noise = wk.noise(o.seed ?? 5);
    const col = o.color || P.silver;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const off = r(), wob = r.range(-1, 1);
      const age = (((o.t * (o.rate ?? 0.18) + i / n + off * 0.05) % 1) + 1) % 1;
      const d = age * o.len, side = (wob * 0.25 + noise.n1(age * 3 + i) * 0.2) * d * 0.5;
      const x = o.x + Math.cos(o.dir) * d - Math.sin(o.dir) * side, y = o.y + Math.sin(o.dir) * d + Math.cos(o.dir) * side;
      ctx.globalAlpha = (o.alpha ?? 0.7) * Math.sin(Math.PI * Math.min(1, age * 1.15)) * (1 - age * 0.5);
      const rad = o.size * (0.35 + age * 1.6);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      gr.addColorStop(0, col); gr.addColorStop(0.6, col); gr.addColorStop(1, wk.c2d.rgba(col, 0));
      ctx.save();
      ctx.translate(x, y); ctx.rotate(o.dir); ctx.scale(1.3, 1);
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  /** 电线：每对端点之间一条下垂的弧。pairs = [[[x0,y0],[x1,y1]], …] */
  K.wires = function (ctx, pairs, o = {}) {
    ctx.save();
    ctx.strokeStyle = o.color || P.black;
    ctx.lineWidth = o.lw ?? 2;
    for (const [[x0, y0], [x1, y1]] of pairs) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + (o.sag ?? 0.06) * Math.hypot(x1 - x0, y1 - y0), x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * 锤：(x, y) 是握把末端，angle 指向锤头，len 为握把末端到锤头中心的距离；side = ±1 选锤面朝向
   * （+1 朝 angle 顺时针转 90° 的一侧）。rim 给一道迎光的亮边。返回锤面中心的世界坐标。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, angle:number, len:number, side?:number, color?:string, rim?:string, alpha?:number}} o
   * @returns {number[]}
   */
  K.hammer = function (ctx, o) {
    const L = o.len, sd = o.side ?? 1, hw = L * 0.055, headT = L * 0.17, face = L * 0.22, peen = L * 0.26;
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);
    ctx.scale(1, sd);
    ctx.fillStyle = o.color || P.black;
    // 握把：略收腰，末端加粗
    ctx.beginPath();
    ctx.moveTo(-L * 0.02, -hw * 1.25); ctx.lineTo(L * 0.3, -hw * 0.85); ctx.lineTo(L - headT / 2, -hw * 1.05);
    ctx.lineTo(L - headT / 2, hw * 1.05); ctx.lineTo(L * 0.3, hw * 0.85); ctx.lineTo(-L * 0.02, hw * 1.25);
    ctx.closePath();
    ctx.fill();
    // 锤头：锤面一侧方整，另一侧收成楔
    ctx.beginPath();
    ctx.moveTo(L - headT / 2, face); ctx.lineTo(L + headT / 2, face);
    ctx.lineTo(L + headT / 2, -peen * 0.55); ctx.lineTo(L + headT * 0.12, -peen);
    ctx.lineTo(L - headT * 0.12, -peen); ctx.lineTo(L - headT / 2, -peen * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(L - headT * 0.62, face - L * 0.03, headT * 1.24, L * 0.03);
    if (o.rim) {
      ctx.strokeStyle = o.rim;
      ctx.lineWidth = Math.max(1.5, L * 0.006);
      ctx.beginPath();
      ctx.moveTo(L * 0.3, -hw * 0.85 + ctx.lineWidth); ctx.lineTo(L - headT / 2 - ctx.lineWidth, -hw * 1.05 + ctx.lineWidth);
      ctx.moveTo(L + headT / 2 - ctx.lineWidth, face - L * 0.03); ctx.lineTo(L + headT / 2 - ctx.lineWidth, -peen * 0.55);
      ctx.stroke();
      ctx.fillStyle = o.rim;
      for (let i = 0; i < 4; i++) ctx.fillRect(L * (0.03 + i * 0.04), -hw * 1.2, L * 0.012, hw * 2.4);
    }
    ctx.restore();
    return toWorld(o.x, o.y, o.angle, L, face * sd);
  };

  /**
   * 铁砧：平顶、尖角、收腰的底座（剪影）。(x, y) 为砧面中点。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, color?:string, rim?:string}} o
   */
  K.anvil = function (ctx, o) {
    const w = o.w, x = o.x, y = o.y;
    ctx.save();
    ctx.fillStyle = o.color || P.black;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y); ctx.lineTo(x + w * 0.34, y);
    ctx.lineTo(x + w * 0.62, y + w * 0.02); ctx.lineTo(x + w * 0.36, y + w * 0.13);
    ctx.lineTo(x + w * 0.22, y + w * 0.16); ctx.lineTo(x + w * 0.16, y + w * 0.32);
    ctx.lineTo(x + w * 0.34, y + w * 0.44); ctx.lineTo(x + w * 0.34, y + w * 0.9);
    ctx.lineTo(x - w * 0.42, y + w * 0.9); ctx.lineTo(x - w * 0.42, y + w * 0.44);
    ctx.lineTo(x - w * 0.24, y + w * 0.32); ctx.lineTo(x - w * 0.3, y + w * 0.16);
    ctx.lineTo(x - w * 0.5, y + w * 0.13);
    ctx.closePath();
    ctx.fill();
    if (o.rim) { ctx.fillStyle = o.rim; ctx.fillRect(x - w * 0.5, y, w * 0.84, Math.max(2, w * 0.008)); }
    ctx.restore();
  };

  /**
   * 扳手（开口扳手剪影）：中心 (x, y)，沿 angle 方向全长 len。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, len:number, angle?:number, color?:string, hole?:string}} o hole 开口与梅花孔里露出的底色
   */
  K.wrench = function (ctx, o) {
    const L = o.len, w = L * 0.085;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.fillStyle = o.color || P.black;
    ctx.beginPath();
    ctx.roundRect(-L * 0.38, -w / 2, L * 0.76, w, w * 0.3);
    ctx.fill();
    ctx.beginPath(); ctx.arc(-L * 0.4, 0, w * 1.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(L * 0.4, 0, w * 1.45, 0, TAU); ctx.fill();
    ctx.fillStyle = o.hole || P.white;
    // 开口
    ctx.beginPath();
    ctx.moveTo(L * 0.4, -w * 0.55); ctx.lineTo(L * 0.6, -w * 0.9); ctx.lineTo(L * 0.6, w * 0.9); ctx.lineTo(L * 0.4, w * 0.55);
    ctx.closePath();
    ctx.fill();
    // 梅花孔
    ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = i % 2 ? w * 0.62 : w * 0.8; ctx.lineTo(-L * 0.4 + Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /**
   * 火花：撞击后 dt 秒的一束飞溅火星（白色短划，抛物线下落、逐渐熄灭）。dt < 0 时不画。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, dt:number, dir:number, spread:number, n?:number, speed:number, g?:number, life?:number, color?:string, seed?:number, lw?:number}} o
   */
  K.sparks = function (ctx, o) {
    if (o.dt < 0) return;
    const r = wk.rng(o.seed ?? 11), n = o.n ?? 60, g = o.g ?? o.speed * 1.6, life = o.life ?? 0.9;
    ctx.save();
    ctx.strokeStyle = o.color || P.white;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = o.dir + r.range(-0.5, 0.5) * o.spread, v = o.speed * r.range(0.35, 1.1), L = life * r.range(0.45, 1);
      const k = o.dt / L;
      if (k >= 1) continue;
      const p = (t) => [o.x + Math.cos(a) * v * t, o.y + Math.sin(a) * v * t + 0.5 * g * t * t];
      const [x1, y1] = p(o.dt), [x0, y0] = p(Math.max(0, o.dt - 0.045));
      ctx.globalAlpha = 1 - k * k;
      ctx.lineWidth = (o.lw ?? 3) * r.range(0.6, 1.3) * (1 - 0.6 * k);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.restore();
  };

  // 齿轮外形（单位半径，缓存）
  const gearCache = {};
  function gearPath(teeth, spokes) {
    const key = `${teeth}:${spokes}`;
    if (gearCache[key]) return gearCache[key];
    const p = new Path2D();
    const ro = 1, ri = 0.86, step = TAU / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const pts = [[ri, a - step * 0.5], [ri, a - step * 0.26], [ro, a - step * 0.17], [ro, a + step * 0.17], [ri, a + step * 0.26]];
      pts.forEach(([r, b], j) => (i === 0 && j === 0 ? p.moveTo(Math.cos(b) * r, Math.sin(b) * r) : p.lineTo(Math.cos(b) * r, Math.sin(b) * r)));
    }
    p.closePath();
    // 轮辐之间的镂空（偶奇填充挖掉）
    const n = spokes, rim = 0.72, hub = 0.26, sw = 0.13;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + sw / rim, a1 = ((i + 1) / n) * TAU - sw / rim;
      p.moveTo(Math.cos(a0) * rim, Math.sin(a0) * rim);
      p.arc(0, 0, rim, a0, a1);
      p.lineTo(Math.cos(a1 - sw / hub + sw / rim) * hub, Math.sin(a1 - sw / hub + sw / rim) * hub);
      p.arc(0, 0, hub, a1 - sw / hub + sw / rim, a0 + sw / hub - sw / rim, true);
      p.closePath();
    }
    p.moveTo(0.09, 0);
    p.arc(0, 0, 0.09, 0, TAU);
    return (gearCache[key] = p);
  }

  /**
   * 齿轮：中心 (x, y)，外半径 r，rot 为转角。镂空处透出下面的画面。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, rot?:number, teeth?:number, spokes?:number, color?:string, alpha?:number}} o
   */
  K.gear = function (ctx, o) {
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? 0);
    ctx.scale(o.r, o.r);
    ctx.fillStyle = o.color || P.black;
    ctx.fill(gearPath(o.teeth ?? 18, o.spokes ?? 5), 'evenodd');
    ctx.restore();
  };

  // 侧脸轮廓（朝右，单位高度：头顶 0 → 领口 1）
  const FACE = [[0.34, 0.06], [0.52, 0.02], [0.66, 0.06], [0.75, 0.16], [0.79, 0.28], [0.775, 0.34], [0.83, 0.41], [0.905, 0.475], [0.85, 0.5], [0.84, 0.545], [0.865, 0.575], [0.835, 0.6], [0.855, 0.63], [0.81, 0.665], [0.845, 0.735], [0.8, 0.775], [0.68, 0.8], [0.69, 0.88], [0.66, 1], [0.3, 1], [0.29, 0.8], [0.2, 0.62], [0.18, 0.42], [0.22, 0.2]];
  const CAP = [[0.17, 0.32], [0.16, 0.18], [0.26, 0.04], [0.44, -0.03], [0.62, -0.01], [0.74, 0.08], [0.78, 0.2], [0.96, 0.24], [0.95, 0.27], [0.74, 0.27], [0.4, 0.27]];
    const CHEEK = [[0.6, 0.41], [0.76, 0.4], [0.72, 0.58], [0.62, 0.6]];
  const poly = (c, pts, x, y, h) => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(x + px * h, y + py * h) : c.moveTo(x + px * h, y + py * h))); c.closePath(); };

  /**
   * 几何化的人脸侧影（朝右，戴工帽）：暗的剪影，侧光在脸的前沿留一道亮边，颧骨、额头、下巴切成几块灰面与亮面，眼是一道暗楔。
   * (x, y) 为头像外框左上角，h 为头顶到领口的高度，tilt 为抬头角度（负值仰头）。flip 朝左。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, tilt?:number, flip?:boolean, dark?:string, mid?:string, lit?:string, cap?:boolean, alpha?:number}} o
   */
  K.profile = function (ctx, o) {
    const h = o.h, dark = o.dark || P.black, mid = o.mid || P.grey, lit = o.lit || P.silver;
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.translate(o.x + h * 0.5, o.y + h * 0.5);
    if (o.flip) ctx.scale(-1, 1);
    ctx.rotate(o.tilt ?? 0);
    ctx.translate(-h * 0.5, -h * 0.5);
    poly(ctx, FACE, 0, 0, h);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.save();
    poly(ctx, FACE, 0, 0, h);
    ctx.clip();
    // 侧光：脸的前沿留一道亮边（整张脸向后错开一点再涂暗），颧骨、额头是两块几何的灰面与亮面
    ctx.fillStyle = lit;
    ctx.fillRect(0, 0, h, h);
    ctx.save();
    ctx.translate(-0.03 * h, 0.012 * h);
    poly(ctx, FACE, 0, 0, h);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.restore();
    poly(ctx, CHEEK, 0, 0, h); ctx.fillStyle = mid; ctx.fill();
    poly(ctx, [[0.62, 0.3], [0.755, 0.3], [0.74, 0.37], [0.66, 0.38]], 0, 0, h); ctx.fillStyle = lit; ctx.fill();
    poly(ctx, [[0.66, 0.66], [0.8, 0.68], [0.76, 0.76], [0.64, 0.78]], 0, 0, h); ctx.fillStyle = mid; ctx.fill();
    // 眼：一道暗楔；嘴角：一道暗缝
    ctx.fillStyle = dark;
    poly(ctx, [[0.68, 0.335], [0.765, 0.345], [0.69, 0.37]], 0, 0, h); ctx.fill();
    poly(ctx, [[0.76, 0.6], [0.85, 0.597], [0.77, 0.612]], 0, 0, h); ctx.fill();
    // 耳：灰色的半环
    ctx.strokeStyle = mid;
    ctx.lineWidth = h * 0.022;
    ctx.beginPath(); ctx.arc(0.42 * h, 0.46 * h, 0.05 * h, -1.3, 1.6); ctx.stroke();
    ctx.restore();
    if (o.cap !== false) {
      poly(ctx, CAP, 0, 0, h);
      ctx.fillStyle = dark;
      ctx.fill();
      ctx.fillStyle = mid;
      poly(ctx, [[0.62, -0.01], [0.74, 0.08], [0.78, 0.2], [0.68, 0.2], [0.6, 0.06]], 0, 0, h);
      ctx.fill();
      ctx.fillStyle = lit;
      poly(ctx, [[0.78, 0.2], [0.96, 0.24], [0.95, 0.255], [0.76, 0.225]], 0, 0, h);
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 人群剪影：沿 dir 方向前倾涌动的一群人（举臂、扛旗杆），后排小而高、前排大而低。
   * 纯函数：位置 = 起点 + 速度 × t，步伐起伏按 t 计算。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x0:number, y0:number, x1:number, y1:number, t:number, n?:number, h:number, depth?:number, speed?:number, color?:string, flag?:string, seed?:number}} o
   *   (x0,y0)→(x1,y1) 是人群脚下的斜线（前排）；depth 后排相对前排的上移比例；h 前排身高
   */
  K.crowd = function (ctx, o) {
    const r = wk.rng(o.seed ?? 9), n = o.n ?? 40, dx = o.x1 - o.x0, dy = o.y1 - o.y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const people = [];
    for (let i = 0; i < n; i++) people.push({ f: r(), row: r(), ph: r() * TAU, arm: r(), pole: r() < 0.16, sz: r.range(0.85, 1.12) });
    people.sort((a, b) => b.row - a.row);
    const lean = Math.atan2(uy, ux) * 0.35 + 0.2;
    ctx.save();
    ctx.fillStyle = o.color || P.black;
    ctx.strokeStyle = o.color || P.black;
    ctx.lineCap = 'round';
    for (const p of people) {
      const sc = (1 - p.row * (o.depth ?? 0.45) * 0.8) * p.sz, hh = o.h * sc;
      const along = ((p.f * 1.3 - 0.15) * L + (o.speed ?? 0) * o.t * sc);
      const bob = Math.abs(Math.sin(o.t * 7 + p.ph)) * hh * 0.035;
      const fx = o.x0 + ux * along - uy * 0, fy = o.y0 + uy * along - p.row * (o.depth ?? 0.45) * o.h * 2.2 - bob;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(lean);
      // 腿：一前一后的步伐
      const st = Math.sin(o.t * 7 + p.ph) * 0.45;
      ctx.lineWidth = hh * 0.1;
      ctx.beginPath();
      ctx.moveTo(0, -hh * 0.48); ctx.lineTo(Math.sin(st) * hh * 0.5, 0);
      ctx.moveTo(0, -hh * 0.48); ctx.lineTo(-Math.sin(st) * hh * 0.5, 0);
      ctx.stroke();
      // 躯干与头
      ctx.beginPath();
      ctx.moveTo(-hh * 0.11, -hh * 0.45); ctx.lineTo(-hh * 0.13, -hh * 0.8); ctx.lineTo(hh * 0.14, -hh * 0.82); ctx.lineTo(hh * 0.1, -hh * 0.45);
      ctx.fill();
      ctx.beginPath(); ctx.arc(hh * 0.03, -hh * 0.91, hh * 0.085, 0, TAU); ctx.fill();
      // 举起的手臂（或扛着旗杆）
      ctx.lineWidth = hh * 0.075;
      const ra = -1.25 - p.arm * 0.5 + Math.sin(o.t * 5 + p.ph) * 0.12;
      ctx.beginPath();
      ctx.moveTo(hh * 0.08, -hh * 0.78); ctx.lineTo(hh * 0.08 + Math.cos(ra) * hh * 0.42, -hh * 0.78 + Math.sin(ra) * hh * 0.42);
      ctx.moveTo(-hh * 0.08, -hh * 0.76); ctx.lineTo(-hh * 0.26, -hh * 0.5);
      ctx.stroke();
      if (p.pole) {
        const tx = hh * 0.08 + Math.cos(ra) * hh * 1.0, ty = -hh * 0.78 + Math.sin(ra) * hh * 1.0;
        ctx.lineWidth = hh * 0.035;
        ctx.beginPath(); ctx.moveTo(hh * 0.08, -hh * 0.6); ctx.lineTo(tx, ty); ctx.stroke();
        if (o.flag) {
          ctx.fillStyle = o.flag;
          const wv = Math.sin(o.t * 6 + p.ph) * hh * 0.06;
          ctx.beginPath();
          ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + hh * 0.25, ty + wv, tx + hh * 0.5, ty + hh * 0.04);
          ctx.lineTo(tx + hh * 0.46, ty + hh * 0.3); ctx.quadraticCurveTo(tx + hh * 0.22, ty + hh * 0.26 + wv, tx - Math.cos(ra) * hh * 0.28, ty - Math.sin(ra) * hh * 0.28);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = o.color || P.black;
        }
      }
      ctx.restore();
    }
    ctx.restore();
  };

  /**
   * 斜置的色块（字幕卡的底、横幅、楔形）：长 len、宽 w 的平行四边形，中心 (x, y)，沿 angle 方向放置，
   * skew 为两端的斜切量（相对 w）。k 0→1 时从 from 端（-1 尾端 / 1 头端）沿自身方向推出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, len:number, w:number, angle?:number, skew?:number, k?:number, from?:number, color?:string}} o
   */
  K.slab = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const L = o.len, w = o.w, sk = (o.skew ?? 0.4) * w, fr = o.from ?? -1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.beginPath();
    ctx.rect(fr < 0 ? -L / 2 - sk : L / 2 + sk - (L + 2 * sk) * k, -w, (L + 2 * sk) * k, w * 2);
    ctx.clip();
    ctx.fillStyle = o.color || P.red;
    ctx.beginPath();
    ctx.moveTo(-L / 2, -w / 2); ctx.lineTo(L / 2 + sk, -w / 2); ctx.lineTo(L / 2, w / 2); ctx.lineTo(-L / 2 - sk, w / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /**
   * 标语大字：思源黑体特粗，沿 angle 斜置；k 0→1 时由大砸到原大（1.45 → 1 倍，前 40% 内显出）。
   * 返回字宽（未缩放）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, angle?:number, k?:number, color?:string, align?:CanvasTextAlign, tracking?:number, stretch?:number}} o
   * @returns {number}
   */
  K.slogan = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    const tr = (o.tracking ?? 0.02) * o.size, chars = [...text];
    const widths = chars.map((c) => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    if (k <= 0) { ctx.restore(); return total; }
    const sc = 1 + 0.45 * (1 - wk.ease.cubicOut(k));
    ctx.globalAlpha = wk.clamp(k / 0.4);
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.scale(sc * (o.stretch ?? 1), sc);
    ctx.fillStyle = o.color || P.white;
    ctx.textBaseline = 'middle';
    let x = o.align === 'center' ? -total / 2 : o.align === 'right' ? -total : 0;
    chars.forEach((c, i) => { ctx.fillText(c, x, 0); x += widths[i] + tr; });
    ctx.restore();
    return total;
  };

  /**
   * 叠印：把 draw(g) 画到离屏层，再以 screen（亮部叠加）或 multiply（暗部叠加）合到画面上——二次曝光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   * @param {{mode?:'screen'|'multiply'|'lighten'|'darken', alpha?:number, base?:string}} [o] base 离屏层的底色（screen 用黑、multiply 用白）
   */
  const layers = {};
  K.expose = function (ctx, s, draw, o = {}) {
    const key = `${s.W}x${s.H}`;
    const l = layers[key] || (layers[key] = wk.c2d.offscreen(s.W, s.H));
    const g = l.ctx, mode = o.mode || 'screen';
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.filter = 'none';
    g.fillStyle = o.base || (mode === 'multiply' || mode === 'darken' ? '#FFFFFF' : '#000000');
    g.fillRect(0, 0, s.W, s.H);
    g.save();
    draw(g);
    g.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = o.alpha ?? 0.5;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /** 片门抖动：镜头开头调用，返回 [dx, dy]（已 translate）。 */
  K.begin = function (ctx, s, amount = 1.6) {
    const [dx, dy] = wk.post.weave(s, { amount });
    ctx.translate(dx, dy);
    return [dx, dy];
  };

  /** 胶片后期（每帧最后一句）：提对比、颗粒、划痕尘点、轻闪烁、暗角。 */
  K.finish = function (ctx, s, o = {}) {
    wk.post.tone(ctx, s, { mode: 'none', contrast: o.contrast ?? 1.12 });
    wk.post.grain(ctx, s, { amount: o.grain ?? 0.26, size: 1.8 });
    wk.post.damage(ctx, s, { scratches: 1.2, dust: 3, alpha: 0.4 });
    wk.post.damage(ctx, s, { scratches: 0, dust: 3, alpha: 0.5, color: '#0E0D0C', seed: 17 });
    wk.post.flicker(ctx, s, { amount: o.flicker ?? 0.035 });
    wk.post.vignette(ctx, s, { amount: o.vignette ?? 0.55, inner: 0.3 });
  };
})();
