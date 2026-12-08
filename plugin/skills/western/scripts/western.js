/* 西部宽银幕 · 风格积木 —— 挂在 wk.western 下。依赖 wk.c2d、wk.post（film-post）。
 * 宽银幕西部片的画面：2.39 遮幅、晒褪的天空、赭石荒漠与平顶山、木板假门面的小镇、
 * 正午的硬阴影、逆光剪影、极端构图（大远景里的人是一个点 / 帽檐下的眼睛特写）、热浪与尘土。
 * 长度参数都已乘 s.u；随机只来自固定种子；所有动态都是 t 的纯函数。
 */
(function () {
  'use strict';
  const S = (wk.western = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = {
    skyTop: '#8FA6A8', skyLow: '#F1DEB4', sun: '#FFF7E2', haze: '#E6CFA2',
    mesaFar: '#CBA680', mesa: '#B06A3C', mesaShade: '#71391F',
    earth: '#CF9455', earthNear: '#A9682F', scrub: '#6E6B3A', cactus: '#5E6238',
    wood: '#8A5A33', woodLight: '#B98A57', woodDark: '#4B2E1A',
    shadow: '#2A1910', skin: '#C0805A', skinShade: '#6E3C24', cream: '#F3E3BF', ink: '#1C120C',
  };
  const P = S.palette;
  const rgba = (hex, a) => wk.c2d.rgba(hex, a);
  const noises = {};
  const noise = (seed) => (noises[seed] = noises[seed] || wk.noise(seed));

  /**
   * 画面可见带（遮幅之内）的上下边：横版 2.39，竖版上下各 8%。
   * @param {{W:number,H:number,orientation?:string}} s
   * @returns {number[]} [y0, y1]
   */
  S.band = function (s) {
    const bar = s.orientation === 'portrait' ? 0.08 * s.H : Math.max(0, (s.H - s.W / 2.39) / 2);
    return [bar, s.H - bar];
  };

  // —— 平顶山：平顶、陡崖、崖脚的碎石坡；岩层横纹、背光面与冲沟 ——
  function butte(c, x, base, w, h, col, shade, r, u, strata = true) {
    const top = base - h;
    c.save();
    c.beginPath();
    c.moveTo(x - w * 0.28, base);
    c.quadraticCurveTo(x - w * 0.05, base - h * 0.12, x + w * 0.02, base - h * 0.5);
    c.lineTo(x + w * 0.04, top + h * 0.08);
    c.lineTo(x + w * 0.07, top);
    for (let k = 1; k < 8; k++) c.lineTo(x + w * (0.07 + k * 0.11), top + (r() - 0.5) * h * 0.03);
    c.lineTo(x + w * 0.93, top + h * 0.05);
    c.lineTo(x + w * 0.97, base - h * 0.5);
    c.quadraticCurveTo(x + w * 1.05, base - h * 0.12, x + w * 1.3, base);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.clip();
    if (strata) {
      for (let y = top + h * 0.12; y < base; y += h * r.range(0.06, 0.12)) {
        c.fillStyle = rgba(shade, r.range(0.08, 0.22));
        c.fillRect(x - w * 0.3, y, w * 1.7, h * r.range(0.015, 0.04));
      }
    }
    // 背光面（太阳在左上）：右侧三分之一压暗，冲沟竖纹
    const g = c.createLinearGradient(x + w * 0.55, 0, x + w * 1.0, 0);
    g.addColorStop(0, rgba(shade, 0));
    g.addColorStop(0.35, rgba(shade, 0.75));
    g.addColorStop(1, rgba(shade, 0.85));
    c.fillStyle = g;
    c.fillRect(x + w * 0.5, top, w * 0.85, h);
    c.strokeStyle = rgba(shade, 0.45);
    for (let k = 0; k < 14; k++) {
      const gx = x + w * r.range(0.05, 0.92);
      c.lineWidth = r.range(0.8, 2.4) * u;
      c.beginPath(); c.moveTo(gx, top + h * r.range(0.05, 0.2)); c.lineTo(gx + r.range(-3, 3) * u, top + h * r.range(0.4, 0.6)); c.stroke();
    }
    c.restore();
  }

  // —— 远处的小镇剪影：一排假门面、水塔、钟楼 ——
  function tinyTown(c, x, base, size, col) {
    c.fillStyle = col;
    const r = wk.rng(31);
    let cx = x;
    for (let i = 0; i < 9; i++) {
      const w = size * r.range(0.5, 0.9), h = size * r.range(0.45, 0.8);
      c.fillRect(cx, base - h, w, h);
      if (r() < 0.5) c.fillRect(cx + w * 0.2, base - h - size * 0.12, w * 0.6, size * 0.12);
      cx += w + size * r.range(0.04, 0.2);
      if (i === 4) {
        c.fillRect(cx, base - size * 1.9, size * 0.42, size * 1.9);
        c.beginPath(); c.moveTo(cx - size * 0.08, base - size * 1.9); c.lineTo(cx + size * 0.21, base - size * 2.3); c.lineTo(cx + size * 0.5, base - size * 1.9); c.fill();
        cx += size * 0.6;
      }
    }
    // 水塔
    c.fillRect(cx + size * 0.3, base - size * 1.5, size * 0.7, size * 0.55);
    c.fillRect(cx + size * 0.38, base - size * 0.95, size * 0.06, size * 0.95);
    c.fillRect(cx + size * 0.86, base - size * 0.95, size * 0.06, size * 0.95);
  }

  /**
   * 荒漠大远景：晒褪的天空与太阳眩光、远近两层平顶山、赭石地面（灌丛、碎石、土路）、地平线上的小镇。
   * 远中近三层按视差平移。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{pan?:number, hz?:number, sun?:number[]}} [o] pan 横摇距离（像素，正值向右看）；hz 地平线高度（画高比例）；sun 太阳位置（画面比例）
   */
  S.land = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, hz = (o.hz ?? 0.6) * H, pan = o.pan ?? 0;
    const LW = Math.ceil(W * 1.5);
    S.sky(ctx, s, { hz, sun: o.sun });
    const far = wk.c2d.cached(`west-far:${W}x${H}:${hz}`, LW, H, (c) => {
      const r = wk.rng(11);
      const xs = [0.02, 0.3, 0.55, 0.9, 1.15];
      xs.forEach((fx, i) => butte(c, fx * W, hz + 2 * u, W * r.range(0.1, 0.2), H * r.range(0.07, 0.13), P.mesaFar, '#9E7A5A', r, u, i % 2 === 0));
      c.fillStyle = rgba(P.haze, 0.45);
      c.fillRect(0, hz - 0.2 * H, LW, 0.2 * H + 4 * u);
    });
    ctx.drawImage(far, -pan * 0.25, 0);
    const near = wk.c2d.cached(`west-near:${W}x${H}:${hz}`, LW, H, (c) => {
      const r = wk.rng(12);
      butte(c, 0.12 * W, hz + 4 * u, 0.24 * W, 0.24 * H, P.mesa, P.mesaShade, r, u);
      butte(c, 0.68 * W, hz + 4 * u, 0.13 * W, 0.15 * H, P.mesa, P.mesaShade, r, u);
      butte(c, 1.22 * W, hz + 4 * u, 0.2 * W, 0.2 * H, P.mesa, P.mesaShade, r, u);
    });
    ctx.drawImage(near, -pan * 0.5, 0);
    const ground = wk.c2d.cached(`west-ground:${W}x${H}:${hz}`, LW, H, (c) => {
      const r = wk.rng(13);
      const g = c.createLinearGradient(0, hz, 0, H);
      g.addColorStop(0, '#DDB07A');
      g.addColorStop(0.25, P.earth);
      g.addColorStop(1, P.earthNear);
      c.fillStyle = g;
      c.fillRect(0, hz, LW, H - hz);
      // 低丘起伏的暗带
      for (let i = 0; i < 6; i++) {
        const y = hz + (H - hz) * Math.pow((i + 0.5) / 6, 1.6);
        c.fillStyle = rgba(P.mesaShade, 0.08);
        c.beginPath(); c.moveTo(0, y);
        for (let x = 0; x <= LW; x += 60 * u) c.lineTo(x, y + Math.sin(x * 0.004 + i) * 8 * u);
        c.lineTo(LW, y + 14 * u); c.lineTo(0, y + 14 * u); c.fill();
      }
      // 土路：从左下画外蜿蜒到地平线上的小镇
      const tx = 1.02 * W;
      c.fillStyle = '#E2BC88';
      c.beginPath();
      const road = (q, side) => S.roadAt(s, q, hz, side);
      for (let k = 0; k <= 40; k++) c.lineTo(...road(k / 40, -1));
      for (let k = 40; k >= 0; k--) c.lineTo(...road(k / 40, 1));
      c.fill();
      c.strokeStyle = rgba(P.earthNear, 0.35);
      c.lineWidth = 2 * u;
      for (const side of [-0.4, 0.4]) { c.beginPath(); for (let k = 0; k <= 40; k++) c.lineTo(...road(k / 40, side)); c.stroke(); }
      tinyTown(c, tx - 70 * u, hz + 1 * u, 16 * u, '#7A5038');
      // 灌丛与碎石：越近越大，硬影子落在右下
      for (let i = 0; i < 520; i++) {
        const q = Math.pow(r(), 1.7), y = hz + 6 * u + (H - hz) * q, x = r() * LW, sz = (2 + 26 * q) * u;
        if (r() < 0.75) {
          c.fillStyle = rgba(P.shadow, 0.35);
          c.beginPath(); c.ellipse(x + sz * 0.5, y + sz * 0.15, sz * 0.9, sz * 0.25, 0, 0, TAU); c.fill();
          c.fillStyle = r() < 0.5 ? P.scrub : '#857A44';
          c.beginPath(); c.ellipse(x, y - sz * 0.25, sz, sz * 0.55, 0, 0, TAU); c.fill();
          c.fillStyle = rgba(P.cream, 0.18);
          c.beginPath(); c.ellipse(x - sz * 0.3, y - sz * 0.45, sz * 0.4, sz * 0.2, 0, 0, TAU); c.fill();
        } else {
          c.fillStyle = rgba(P.shadow, 0.4);
          c.fillRect(x, y, sz * 0.9, sz * 0.25);
          c.fillStyle = '#B98E62';
          c.fillRect(x - sz * 0.4, y - sz * 0.35, sz * 0.8, sz * 0.4);
        }
      }
      // 近处龟裂的地面
      c.strokeStyle = rgba(P.mesaShade, 0.25);
      c.lineWidth = 1.4 * u;
      for (let i = 0; i < 90; i++) {
        let x = r() * LW, y = hz + (H - hz) * r.range(0.65, 1);
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += r.range(-30, 30) * u; y += r.range(-8, 8) * u; c.lineTo(x, y); }
        c.stroke();
      }
    });
    ctx.drawImage(ground, -pan, 0);
  };

  /**
   * 大远景土路上的一点（未平移的图层坐标）：q 0 为地平线上的小镇，1 为左下画外。
   * @param {{W:number,H:number,u:number}} s
   * @param {number} q 0..1
   * @param {number} hz 地平线 y（像素）
   * @param {number} [side] 路面横向位置（-1 左沿 … 1 右沿）
   * @returns {number[]} [x, y]
   */
  S.roadAt = function (s, q, hz, side = 0) {
    const W = s.W, y = hz + (s.H - hz) * q * q, x = wk.lerp(1.02 * W, 0.18 * W, q) + Math.sin(q * 5.5) * 0.09 * W * q;
    return [x + side * (2 + 150 * q * q) * s.u, y];
  };

  /**
   * 晒褪的天空：上灰青、下奶白的渐变，太阳是一团白热的眩光（无轮廓）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{hz:number, sun?:number[]}} o hz 地平线 y（像素）；sun 太阳位置（画面比例），省略则不画
   */
  S.sky = function (ctx, s, o) {
    const g = ctx.createLinearGradient(0, 0, 0, o.hz);
    g.addColorStop(0, P.skyTop);
    g.addColorStop(0.55, '#C9C7AE');
    g.addColorStop(1, P.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s.W, o.hz + 4 * s.u);
    if (o.sun) {
      const x = o.sun[0] * s.W, y = o.sun[1] * s.H, R = 0.45 * s.H;
      const sg = ctx.createRadialGradient(x, y, 0, x, y, R);
      sg.addColorStop(0, 'rgba(255,250,235,1)');
      sg.addColorStop(0.08, 'rgba(255,246,222,0.95)');
      sg.addColorStop(0.3, 'rgba(255,236,196,0.35)');
      sg.addColorStop(1, 'rgba(255,230,190,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
  };

  /**
   * 仙人掌（柱状，带两三条手臂）：受光面、背光面、竖棱与正午的短影子。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x 根部 x
   * @param {number} y 根部 y
   * @param {number} h 高度（像素）
   * @param {number} [seed]
   */
  S.cactus = function (ctx, x, y, h, seed = 1) {
    const r = wk.rng(seed), w = h * 0.13;
    ctx.save();
    ctx.fillStyle = rgba(P.shadow, 0.4);
    ctx.beginPath(); ctx.ellipse(x + w * 0.6, y, w * 1.4, w * 0.3, 0, 0, TAU); ctx.fill();
    const limb = (x0, y0, x1, y1, ww) => {
      ctx.lineWidth = ww; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.stroke();
    };
    const arms = [[-1, r.range(0.4, 0.55), r.range(0.62, 0.8)], [1, r.range(0.3, 0.45), r.range(0.55, 0.7)]];
    if (r() < 0.5) arms.push([1, r.range(0.6, 0.7), r.range(0.82, 0.92)]);
    for (const [pass, col, dx] of [[0, P.cactus, 0], [1, rgba('#2E3A1E', 0.6), w * 0.18]]) {
      ctx.strokeStyle = col;
      ctx.save();
      if (pass) { ctx.beginPath(); ctx.rect(x + dx, y - h * 1.1, h, h * 1.2); ctx.clip(); }
      limb(x, y, x, y - h, w);
      for (const [d, a, b] of arms) limb(x, y - h * a, x + d * w * 1.7, y - h * b, w * 0.72);
      ctx.restore();
    }
    // 竖棱
    ctx.strokeStyle = rgba(P.cream, 0.22);
    ctx.lineWidth = Math.max(1, w * 0.06);
    for (const k of [-0.25, 0.05]) { ctx.beginPath(); ctx.moveTo(x + k * w, y - w * 0.3); ctx.lineTo(x + k * w, y - h + w * 0.2); ctx.stroke(); }
    ctx.restore();
  };

  // —— 风滚草：一团缠绕的枯枝（缓存成一张贴图，按滚动角旋转） ——
  function weedSprite(R) {
    return wk.c2d.cached(`west-weed:${R}`, R * 2, R * 2, (c) => {
      const r = wk.rng(77);
      c.translate(R, R);
      for (let i = 0; i < 90; i++) {
        const a0 = r() * TAU, a1 = a0 + r.range(1.2, 3), r0 = R * r.range(0.55, 0.95), r1 = R * r.range(0.55, 0.95);
        c.strokeStyle = r() < 0.5 ? '#6E5232' : '#9B7A4C';
        c.lineWidth = r.range(0.8, 2.2) * R / 60;
        c.beginPath();
        c.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
        c.quadraticCurveTo(Math.cos((a0 + a1) / 2) * R * r.range(-0.2, 0.5), Math.sin((a0 + a1) / 2) * R * r.range(-0.2, 0.5), Math.cos(a1) * r1, Math.sin(a1) * r1);
        c.stroke();
      }
    });
  }

  /**
   * 风滚草：滚动的枯草团，落地处有影子与扬起的尘。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, ground:number, r:number, lift?:number, rot?:number}} o x 中心横坐标；ground 地面 y；r 半径；lift 离地高度；rot 滚动角
   */
  S.tumbleweed = function (ctx, o) {
    const R = Math.max(8, Math.round(o.r)), lift = o.lift ?? 0;
    ctx.save();
    ctx.fillStyle = rgba(P.shadow, 0.45 * (1 - Math.min(0.7, lift / (R * 2))));
    ctx.beginPath(); ctx.ellipse(o.x + R * 0.15, o.ground, R * 0.9, R * 0.18, 0, 0, TAU); ctx.fill();
    ctx.translate(o.x, o.ground - R - lift);
    ctx.rotate(o.rot ?? 0);
    ctx.drawImage(weedSprite(R), -R, -R);
    ctx.restore();
  };

  /**
   * 街道：一点透视的木板假门面小镇主街。左侧背光、右侧受光；门廊雨棚、木板走廊、正午落在街面的硬影子；
   * 街尽头是带钟楼的镇公所。静态部分缓存，招牌摆动单独画。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{sign?:number, clock?:number}} [o] sign 招牌摆角（弧度）；clock 街尽头钟面的分钟数（0 = 十二点整，负数为差几分）
   * @returns {(X:number,Y:number,Z:number)=>number[]} 街道的透视投影（世界米 → 画面像素），镜头里用它放风滚草等
   */
  S.street = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, hz = 0.5 * H, f = 0.37 * W, camH = 1.7;
    const proj = (X, Y, Z) => [W / 2 + (X * f) / Z, hz + ((camH - Y) * f) / Z];
    const img = wk.c2d.cached(`west-street:${W}x${H}`, W, H, (c) => {
      const r = wk.rng(21);
      S.sky(c, s, { hz, sun: null });
      const fr = wk.rng(22);
      butte(c, 0.3 * W, hz + 2 * u, 0.16 * W, 0.08 * H, P.mesaFar, '#9E7A5A', fr, u);
      butte(c, 0.62 * W, hz + 2 * u, 0.12 * W, 0.06 * H, P.mesaFar, '#9E7A5A', fr, u, false);
      // 街面
      const g = c.createLinearGradient(0, hz, 0, H);
      g.addColorStop(0, '#E0B886');
      g.addColorStop(1, '#B67A44');
      c.fillStyle = g;
      c.fillRect(0, hz, W, H - hz);
      const quad = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); };
      // 车辙与蹄印
      c.strokeStyle = rgba(P.earthNear, 0.4);
      c.lineWidth = 3 * u;
      for (const X of [-1.6, -0.9, 0.8, 1.5]) { c.beginPath(); c.moveTo(...proj(X, 0, 2.2)); c.lineTo(...proj(X, 0, 80)); c.stroke(); }
      for (let i = 0; i < 260; i++) {
        const Z = 2.5 + Math.pow(r(), 2) * 50, X = r.range(-4, 4), [x, y] = proj(X, 0, Z), sz = (30 / Z) * u * r.range(0.5, 1.4);
        c.fillStyle = rgba(r() < 0.5 ? P.mesaShade : P.cream, 0.25);
        c.beginPath(); c.ellipse(x, y, sz * 1.6, sz * 0.5, 0, 0, TAU); c.fill();
      }
      // 街尽头的镇公所与钟楼（钟面另画）
      const hall = (Y0, Y1, X0, X1, Z, col) => { const a = proj(X0, Y1, Z), b = proj(X1, Y0, Z); c.fillStyle = col; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); };
      hall(0, 5.5, -5.5, 5.5, 58, '#9C6B43');
      hall(0, 12.5, -1.4, 1.4, 57.5, '#8E5F3B');
      const pk = [proj(-1.7, 12.5, 57.5), proj(0, 14.6, 57.5), proj(1.7, 12.5, 57.5)];
      quad(pk, P.woodDark);
      for (let k = 0; k < 4; k++) { const a = proj(-4.6 + k * 2.6, 3.6, 58), b = proj(-3.6 + k * 2.6, 1.6, 58); c.fillStyle = P.woodDark; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      // 两侧建筑：从远到近
      const blocks = [];
      for (const side of [-1, 1]) {
        let z = 3.2;
        while (z < 52) {
          const len = r.range(5, 9), h = r.range(4.6, 8), gap = r() < 0.18 ? r.range(1.5, 3) : 0.2;
          blocks.push({ side, z0: z, z1: z + len, h, type: r.int(0, 2), porch: r() < 0.8, tint: r.range(-0.12, 0.12), seed: r.int(1, 9999) });
          z += len + gap;
        }
      }
      blocks.sort((a, b) => b.z0 - a.z0);
      // 巷子里露出的后排房屋（背光的木墙），免得缝里透出天空
      for (const side of [-1, 1]) quad([proj(side * 9, 0, 3), proj(side * 9, 0, 52), proj(side * 9, 5.2, 52), proj(side * 9, 5.2, 3)], side > 0 ? '#7A4E2D' : '#4E301B');
      for (const b of blocks) {
        const X = b.side * 6, lit = b.side > 0, br = wk.rng(b.seed);
        const base = lit ? P.woodLight : P.wood;
        // 落在街面上的影子：左侧建筑把影子投向街心（太阳在左上），右侧只在走廊下
        const sw = lit ? 2.7 : 4.4;
        quad([proj(X, 0, b.z0), proj(X - b.side * sw, 0, b.z0 + 0.6), proj(X - b.side * sw, 0, b.z1 + 0.6), proj(X, 0, b.z1)], rgba(P.shadow, 0.42));
        // 门面轮廓（假门面的顶）
        const prof = [];
        const steps = b.type === 0 ? [[0, b.h], [1, b.h]] : b.type === 1 ? [[0, b.h - 1], [0.18, b.h - 1], [0.18, b.h], [0.82, b.h], [0.82, b.h - 1], [1, b.h - 1]] : [[0, b.h - 0.8], [0.5, b.h + 0.6], [1, b.h - 0.8]];
        for (const [q, y] of steps) prof.push(proj(X, y, wk.lerp(b.z0, b.z1, q)));
        c.fillStyle = base;
        c.beginPath(); c.moveTo(...proj(X, 0, b.z0)); prof.forEach((p) => c.lineTo(...p)); c.lineTo(...proj(X, 0, b.z1)); c.closePath(); c.fill();
        c.save(); c.clip();
        c.fillStyle = b.tint > 0 ? rgba(P.cream, b.tint) : rgba(P.shadow, -b.tint);
        c.fillRect(0, 0, W, H);
        // 横向木板缝，汇向灭点
        c.strokeStyle = rgba(P.woodDark, 0.45);
        c.lineWidth = Math.max(1, (14 / b.z0) * u);
        for (let y = 0.3; y < b.h + 0.6; y += 0.32) { c.beginPath(); c.moveTo(...proj(X, y, b.z0)); c.lineTo(...proj(X, y, b.z1)); c.stroke(); }
        // 招牌横板
        quad([proj(X, b.h - 1.9, b.z0 + 0.6), proj(X, b.h - 1.9, b.z1 - 0.6), proj(X, b.h - 0.8, b.z1 - 0.6), proj(X, b.h - 0.8, b.z0 + 0.6)], rgba(lit ? '#E9D3A4' : '#C7A273', 0.85));
        // 门窗
        const wins = Math.max(1, Math.floor((b.z1 - b.z0) / 2.6));
        for (let k = 0; k < wins; k++) {
          const z0 = wk.lerp(b.z0, b.z1, (k + 0.3) / wins), z1 = wk.lerp(b.z0, b.z1, (k + 0.75) / wins);
          const door = k === Math.floor(wins / 2);
          quad([proj(X, 0.4, z0), proj(X, 0.4, z1), proj(X, door ? 2.6 : 2.3, z1), proj(X, door ? 2.6 : 2.3, z0)].map((p, i) => (door || i > 1 ? p : [p[0], proj(X, 1.1, i ? z1 : z0)[1]])), '#2B1A10');
          if (b.h > 6.2) quad([proj(X, 3.9, z0), proj(X, 3.9, z1), proj(X, 5.0, z1), proj(X, 5.0, z0)], rgba('#2B1A10', 0.85));
        }
        // 背光面整体再压暗一层
        if (!lit) { c.fillStyle = rgba(P.shadow, 0.28); c.fillRect(0, 0, W, H); }
        c.restore();
        if (b.porch) {
          const d = 2.5, X2 = X - b.side * d;
          // 木板走廊
          quad([proj(X, 0.45, b.z0), proj(X2, 0.45, b.z0), proj(X2, 0.45, b.z1), proj(X, 0.45, b.z1)], lit ? '#8E6038' : '#5E3C22');
          quad([proj(X2, 0.45, b.z0), proj(X2, 0, b.z0), proj(X2, 0, b.z1), proj(X2, 0.45, b.z1)], '#3A2414');
          // 雨棚下的墙面阴影
          quad([proj(X, 0.45, b.z0), proj(X, 3.1, b.z0), proj(X, 3.1, b.z1), proj(X, 0.45, b.z1)], rgba(P.shadow, lit ? 0.45 : 0.3));
          // 立柱
          c.strokeStyle = lit ? '#6A4426' : '#3E2716';
          for (let k = 0; k <= 2; k++) {
            const z = wk.lerp(b.z0 + 0.3, b.z1 - 0.3, k / 2), a = proj(X2, 0.45, z), t2 = proj(X2, 3.1, z);
            c.lineWidth = Math.max(1, (0.2 * f) / z);
            c.beginPath(); c.moveTo(...a); c.lineTo(...t2); c.stroke();
          }
          // 雨棚（下沿受光、底面暗）
          quad([proj(X, 3.1, b.z0), proj(X2 - b.side * 0.2, 3.0, b.z0), proj(X2 - b.side * 0.2, 3.0, b.z1), proj(X, 3.1, b.z1)], lit ? '#5A3820' : '#3A2414');
          quad([proj(X2 - b.side * 0.2, 3.0, b.z0), proj(X2 - b.side * 0.2, 3.25, b.z0), proj(X2 - b.side * 0.2, 3.25, b.z1), proj(X2 - b.side * 0.2, 3.0, b.z1)], lit ? '#C89A64' : '#7A5232');
        }
        void br;
      }
      // 热浪中的地平线薄雾
      const hg = c.createRadialGradient(W / 2, hz, 0, W / 2, hz, 0.12 * W);
      hg.addColorStop(0, rgba(P.haze, 0.5));
      hg.addColorStop(1, rgba(P.haze, 0));
      c.save(); c.translate(W / 2, hz); c.scale(1, 0.25); c.translate(-W / 2, -hz);
      c.fillStyle = hg;
      c.fillRect(W / 2 - 0.12 * W, hz - 0.12 * W, 0.24 * W, 0.24 * W);
      c.restore();
    });
    ctx.drawImage(img, 0, 0);
    if (o.clock !== undefined) {
      const [cx, cy] = proj(0, 10.6, 57.4);
      S.clockFace(ctx, cx, cy, (0.8 * f) / 57.4, o.clock);
    }
    // 摆动的招牌：挂在左侧近处雨棚下（背光一侧）
    const [hx, hy] = proj(-3.9, 3.0, 5.2);
    const sw = (1.0 * f) / 5.2;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(o.sign ?? 0);
    ctx.strokeStyle = P.woodDark;
    ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(-sw * 0.3, 0); ctx.lineTo(-sw * 0.3, sw * 0.18); ctx.moveTo(sw * 0.3, 0); ctx.lineTo(sw * 0.3, sw * 0.18); ctx.stroke();
    ctx.fillStyle = '#6A4426';
    ctx.fillRect(-sw * 0.42, sw * 0.18, sw * 0.84, sw * 0.32);
    ctx.fillStyle = rgba(P.cream, 0.7);
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(sw * 0.22));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('客 栈', 0, sw * 0.345);
    ctx.restore();
    return proj;
  };

  /**
   * 钟面：奶白表盘、刻度与时针分针。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y @param {number} R 半径（像素）
   * @param {number} minutes 距十二点整的分钟数（-2 = 11:58，0 = 12:00）
   */
  S.clockFace = function (ctx, x, y, R, minutes) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = P.woodDark;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.18, 0, TAU); ctx.fill();
    ctx.fillStyle = '#EADBB8';
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = P.ink;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.lineWidth = Math.max(1, R * (i % 3 ? 0.04 : 0.09));
      ctx.beginPath(); ctx.moveTo(Math.sin(a) * R * 0.8, -Math.cos(a) * R * 0.8); ctx.lineTo(Math.sin(a) * R * 0.95, -Math.cos(a) * R * 0.95); ctx.stroke();
    }
    const m = minutes, am = (m / 60) * TAU, ah = ((12 * 60 + m) / 720) * TAU;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, R * 0.1);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ah) * R * 0.5, -Math.cos(ah) * R * 0.5); ctx.stroke();
    ctx.lineWidth = Math.max(1, R * 0.06);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(am) * R * 0.82, -Math.cos(am) * R * 0.82); ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.08, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /**
   * 钟楼（正面、大）：木塔身、钟面、钟亭里的铜钟（可摆）、尖顶与风向标。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, base:number, h:number, minutes:number, bell?:number, color?:string}} o x 中线；base 塔底 y；h 塔高；bell 铜钟摆角
   */
  S.tower = function (ctx, o) {
    const x = o.x, b = o.base, h = o.h, w = h * 0.2, col = o.color || '#5E3A22';
    ctx.save();
    ctx.fillStyle = col;
    ctx.fillRect(x - w / 2, b - h * 0.72, w, h * 0.72);
    ctx.strokeStyle = rgba(P.ink, 0.35);
    ctx.lineWidth = Math.max(1, h * 0.004);
    for (let y = b - h * 0.72; y < b; y += h * 0.02) { ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke(); }
    // 钟亭
    ctx.fillStyle = col;
    ctx.fillRect(x - w * 0.6, b - h * 0.74, w * 1.2, h * 0.03);
    ctx.fillRect(x - w * 0.5, b - h * 0.88, w * 0.12, h * 0.14);
    ctx.fillRect(x + w * 0.38, b - h * 0.88, w * 0.12, h * 0.14);
    ctx.fillStyle = rgba(P.skyLow, 0.0);
    ctx.save();
    ctx.translate(x, b - h * 0.86);
    ctx.rotate(o.bell ?? 0);
    ctx.fillStyle = '#7A5A2A';
    ctx.beginPath(); ctx.moveTo(-w * 0.07, 0); ctx.quadraticCurveTo(-w * 0.12, h * 0.07, -w * 0.2, h * 0.095); ctx.lineTo(w * 0.2, h * 0.095); ctx.quadraticCurveTo(w * 0.12, h * 0.07, w * 0.07, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    // 尖顶与风向标
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - w * 0.68, b - h * 0.87); ctx.lineTo(x, b - h * 0.98); ctx.lineTo(x + w * 0.68, b - h * 0.87); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1, h * 0.006);
    ctx.beginPath(); ctx.moveTo(x, b - h * 0.98); ctx.lineTo(x, b - h * 1.04); ctx.moveTo(x - w * 0.15, b - h * 1.02); ctx.lineTo(x + w * 0.2, b - h * 1.02); ctx.stroke();
    S.clockFace(ctx, x, b - h * 0.6, w * 0.34, o.minutes);
    ctx.restore();
  };

  /**
   * 枪手：宽檐帽、长风衣、分腿站姿、垂在枪套旁的手。默认画成逆光剪影，可加一道轮廓光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, face?:number, wind?:number, hand?:number, color?:string, rim?:string}} o (x, y) 为两脚中点；h 身高；face 1 朝右 / -1 朝左；wind 风衣下摆飘动 -1..1；hand 手指抽动 0..1
   */
  S.gunman = function (ctx, o) {
    const draw = (col, dx) => {
      ctx.save();
      ctx.translate(o.x + dx, o.y);
      ctx.scale(o.face ?? 1, 1);
      const h = o.h, wnd = o.wind ?? 0, hd = o.hand ?? 0;
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      // 腿与靴
      ctx.beginPath();
      ctx.moveTo(-h * 0.05, -h * 0.47); ctx.lineTo(-h * 0.13, -h * 0.02); ctx.lineTo(-h * 0.2, 0); ctx.lineTo(-h * 0.08, 0); ctx.lineTo(-h * 0.01, -h * 0.3);
      ctx.lineTo(h * 0.03, -h * 0.3); ctx.lineTo(h * 0.1, 0); ctx.lineTo(h * 0.2, 0); ctx.lineTo(h * 0.13, -h * 0.03); ctx.lineTo(h * 0.07, -h * 0.47); ctx.closePath(); ctx.fill();
      // 风衣：肩到小腿，下摆随风
      ctx.beginPath();
      ctx.moveTo(-h * 0.1, -h * 0.8);
      ctx.lineTo(h * 0.1, -h * 0.8);
      ctx.lineTo(h * 0.15 + wnd * h * 0.04, -h * 0.4);
      ctx.quadraticCurveTo(h * 0.2 + wnd * h * 0.08, -h * 0.25, h * 0.17 + wnd * h * 0.12, -h * 0.2);
      ctx.lineTo(h * 0.05, -h * 0.24);
      ctx.lineTo(h * 0.02, -h * 0.4);
      ctx.lineTo(-h * 0.02, -h * 0.4);
      ctx.lineTo(-h * 0.07, -h * 0.23);
      ctx.lineTo(-h * 0.19 + wnd * h * 0.1, -h * 0.21);
      ctx.quadraticCurveTo(-h * 0.18 + wnd * h * 0.06, -h * 0.3, -h * 0.15 + wnd * h * 0.03, -h * 0.42);
      ctx.closePath(); ctx.fill();
      // 双臂：近枪手一侧垂下、略张开，手悬在枪套上方
      ctx.lineCap = 'round';
      ctx.lineWidth = h * 0.045;
      ctx.beginPath(); ctx.moveTo(h * 0.08, -h * 0.76); ctx.lineTo(h * 0.15, -h * 0.58); ctx.lineTo(h * 0.16 + hd * h * 0.01, -h * 0.46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-h * 0.08, -h * 0.76); ctx.lineTo(-h * 0.13, -h * 0.58); ctx.lineTo(-h * 0.12, -h * 0.47); ctx.stroke();
      // 枪套与枪柄
      ctx.fillRect(h * 0.1, -h * 0.47, h * 0.05, h * 0.11);
      ctx.fillRect(h * 0.1, -h * 0.5, h * 0.035, h * 0.04);
      // 手指
      ctx.lineWidth = h * 0.012;
      for (let k = 0; k < 3; k++) { const a = 0.3 + k * 0.2 + Math.sin(hd * 9 + k) * 0.25 * hd; ctx.beginPath(); ctx.moveTo(h * 0.16, -h * 0.45); ctx.lineTo(h * 0.16 + Math.sin(a) * h * 0.035, -h * 0.45 + Math.cos(a) * h * 0.035); ctx.stroke(); }
      // 颈、头、帽（宽檐、中间凹的帽顶）
      ctx.fillRect(-h * 0.025, -h * 0.85, h * 0.05, h * 0.06);
      ctx.beginPath(); ctx.ellipse(h * 0.005, -h * 0.885, h * 0.045, h * 0.055, 0, 0, TAU); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-h * 0.13, -h * 0.925); ctx.quadraticCurveTo(0, -h * 0.955, h * 0.14, -h * 0.93);
      ctx.quadraticCurveTo(h * 0.15, -h * 0.915, h * 0.12, -h * 0.912); ctx.quadraticCurveTo(0, -h * 0.93, -h * 0.12, -h * 0.91); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-h * 0.055, -h * 0.94); ctx.lineTo(-h * 0.05, -h * 0.99); ctx.quadraticCurveTo(0, -h * 0.975, h * 0.05, -h * 0.995); ctx.lineTo(h * 0.06, -h * 0.94); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    if (o.rim) draw(o.rim, -(o.face ?? 1) * Math.max(1.5, o.h * 0.006));
    draw(o.color || P.shadow, 0);
  };

  /**
   * 拉长的影子：把枪手剪影压扁、斜投到地面上（长度与方向由参数决定，正午时缩到脚下）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, face?:number, len:number, skew:number, alpha?:number}} o len 影长与身高之比；skew 每单位影长的横向偏移
   */
  S.longShadow = function (ctx, o) {
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 0.55;
    ctx.translate(o.x, o.y);
    ctx.transform(1, 0, -o.skew * o.len, -o.len * 0.6, 0, 0);
    S.gunman(ctx, { x: 0, y: 0, h: o.h, face: o.face, color: P.shadow });
    ctx.restore();
  };

  /**
   * 帽檐下的眼睛（大特写）：在矩形区域内画一张脸的眼部——皮肤、眉毛、眼睛、眼角皱纹、胡茬，
   * 上方压着帽檐与帽檐投下的阴影。mirror 为真时水平翻转（对峙的另一方）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, mirror?:boolean, squint?:number, look?:number, iris?:string, scar?:boolean, sweat?:number, seed?:number, zoom?:number}} o squint 眯眼 0..1；look 眼珠偏向（-1..1，正值看向画面中线）；sweat 汗珠下滑进度 0..1（省略不画）
   */
  S.eyes = function (ctx, o) {
    const { x, y, w, h } = o, L = h, seed = o.seed ?? 1;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    if (o.mirror) ctx.scale(-1, 1);
    const z = o.zoom ?? 1;
    ctx.scale(z, z);
    // 皮肤：受光的颧骨、背光的鼻梁侧
    const skin = wk.c2d.cached(`west-skin:${Math.round(w)}x${Math.round(h)}:${seed}`, Math.ceil(w * 1.3), Math.ceil(h * 1.3), (c, cw, ch) => {
      const r = wk.rng(seed * 101);
      const g = c.createLinearGradient(0, 0, cw, 0);
      g.addColorStop(0, '#B06E48'); g.addColorStop(0.45, P.skin); g.addColorStop(0.62, '#A9653F'); g.addColorStop(1, '#8A4E30');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 2600; i++) { c.fillStyle = rgba(r() < 0.6 ? P.skinShade : '#E3B08A', r.range(0.05, 0.16)); c.fillRect(r() * cw, r() * ch, r.range(1, 3), r.range(1, 3)); }
      // 胡茬（下部）
      for (let i = 0; i < 1400; i++) { const yy = ch * (0.78 + 0.22 * Math.pow(r(), 0.7)); c.fillStyle = rgba('#3A2216', r.range(0.25, 0.55)); c.fillRect(r() * cw, yy, 1.4, r.range(2, 4)); }
    });
    ctx.drawImage(skin, -w * 0.65, -h * 0.65);
    // 鼻梁（画面中线一侧）与眼窝阴影
    const ng = ctx.createLinearGradient(-w * 0.09, 0, w * 0.09, 0);
    ng.addColorStop(0, rgba('#E8B48C', 0.3)); ng.addColorStop(0.45, rgba('#E8B48C', 0.12)); ng.addColorStop(0.7, rgba(P.skinShade, 0.45)); ng.addColorStop(1, rgba(P.skinShade, 0));
    ctx.fillStyle = ng; ctx.beginPath(); ctx.moveTo(-w * 0.06, -h * 0.1); ctx.lineTo(w * 0.06, -h * 0.1); ctx.lineTo(w * 0.1, h); ctx.lineTo(-w * 0.1, h); ctx.closePath(); ctx.fill();
    // 眉间竖纹、颧骨受光
    ctx.strokeStyle = rgba(P.skinShade, 0.5); ctx.lineWidth = L * 0.004;
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * w * 0.025, -L * 0.13); ctx.quadraticCurveTo(k * w * 0.035, -L * 0.07, k * w * 0.02, -L * 0.03); ctx.stroke(); }
    for (const k of [-1, 1]) { const cg = ctx.createRadialGradient(k * w * 0.3, L * 0.36, 0, k * w * 0.3, L * 0.36, L * 0.25); cg.addColorStop(0, rgba('#E2A97E', 0.35)); cg.addColorStop(1, rgba('#E2A97E', 0)); ctx.fillStyle = cg; ctx.fillRect(k * w * 0.3 - L * 0.25, L * 0.11, L * 0.5, L * 0.5); }
    // 一张脸的两只眼，鼻梁在本格中线
    const eyesAt = [[-w * 0.24, 0.1 * L], [w * 0.24, 0.1 * L]];
    const sq = wk.clamp(o.squint ?? 0), look = o.look ?? 0;
    eyesAt.forEach(([ex, ey], i) => {
      const ew = L * 0.27, eh = L * 0.08 * (1 - 0.6 * sq);
      // 眼窝
      const sg = ctx.createRadialGradient(ex, ey - L * 0.02, ew * 0.2, ex, ey, ew * 1.3);
      sg.addColorStop(0, rgba(P.skinShade, 0.55)); sg.addColorStop(1, rgba(P.skinShade, 0));
      ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(ex, ey, ew * 1.4, ew * 0.8, 0, 0, TAU); ctx.fill();
      // 眼白（杏仁形，略暗）
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex - ew / 2, ey + L * 0.005);
      ctx.bezierCurveTo(ex - ew * 0.2, ey - eh * 1.1, ex + ew * 0.25, ey - eh * 1.15, ex + ew / 2, ey - L * 0.01);
      ctx.bezierCurveTo(ex + ew * 0.2, ey + eh * 0.8, ex - ew * 0.2, ey + eh * 0.85, ex - ew / 2, ey + L * 0.005);
      ctx.closePath();
      ctx.fillStyle = '#DCC8A6'; ctx.fill();
      ctx.clip();
      const ir = L * 0.058, ix = ex + look * ew * 0.2, iy = ey - eh * 0.05;
      ctx.fillStyle = o.iris || '#6F7F80';
      ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(P.ink, 0.5); ctx.lineWidth = ir * 0.18; ctx.stroke();
      ctx.strokeStyle = rgba(P.ink, 0.3); ctx.lineWidth = Math.max(1, ir * 0.05);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * ir * 0.4, iy + Math.sin(a) * ir * 0.4); ctx.lineTo(ix + Math.cos(a) * ir * 0.9, iy + Math.sin(a) * ir * 0.9); ctx.stroke(); }
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(ix, iy, ir * 0.38, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,230,0.9)'; ctx.beginPath(); ctx.arc(ix - ir * 0.35, iy - ir * 0.35, ir * 0.14, 0, TAU); ctx.fill();
      // 上眼睑投在眼球上的阴影
      ctx.fillStyle = rgba(P.skinShade, 0.55); ctx.fillRect(ex - ew, ey - eh * 1.3, ew * 2, eh * 0.75);
      ctx.restore();
      // 眼睑线、睫毛、双眼皮褶、下眼袋
      ctx.strokeStyle = '#3A1E12'; ctx.lineCap = 'round';
      ctx.lineWidth = L * 0.008;
      ctx.beginPath(); ctx.moveTo(ex - ew / 2, ey + L * 0.005); ctx.bezierCurveTo(ex - ew * 0.2, ey - eh * 1.1, ex + ew * 0.25, ey - eh * 1.15, ex + ew / 2, ey - L * 0.01); ctx.stroke();
      ctx.lineWidth = L * 0.003;
      ctx.strokeStyle = rgba('#3A1E12', 0.6);
      ctx.beginPath(); ctx.moveTo(ex - ew * 0.45, ey - eh * 0.6 - L * 0.025); ctx.quadraticCurveTo(ex, ey - eh * 1.2 - L * 0.04, ex + ew * 0.5, ey - L * 0.035); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex - ew * 0.4, ey + eh * 0.9 + L * 0.02); ctx.quadraticCurveTo(ex, ey + eh * 1.1 + L * 0.035, ex + ew * 0.45, ey + eh * 0.5 + L * 0.02); ctx.stroke();
      // 眼角皱纹（外眼角）
      const outer = i === 0 ? -1 : 1;
      const cr = wk.rng(seed * 7 + i);
      for (let k = 0; k < 5; k++) {
        const a = -0.5 + k * 0.25 + cr.range(-0.05, 0.05);
        const x0 = ex + outer * ew * 0.55, y0 = ey;
        ctx.beginPath(); ctx.moveTo(x0, y0 + a * L * 0.03); ctx.quadraticCurveTo(x0 + outer * L * 0.04, y0 + a * L * 0.05, x0 + outer * L * 0.08, y0 + a * L * 0.09); ctx.stroke();
      }
      // 眉毛：一簇簇短毛
      const br = wk.rng(seed * 13 + i);
      ctx.strokeStyle = '#2E1A10';
      for (let k = 0; k < 70; k++) {
        const q = br(), bx = ex - ew * 0.65 + q * ew * 1.4, by = ey - L * 0.15 - Math.sin(q * Math.PI) * L * 0.035 + sq * L * 0.025 + br.range(-1, 1) * L * 0.012;
        ctx.lineWidth = L * br.range(0.003, 0.006);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + L * 0.025 * outer * 0.8, by - L * 0.01); ctx.stroke();
      }
    });
    if (o.scar) {
      ctx.strokeStyle = rgba('#E4B696', 0.75); ctx.lineWidth = L * 0.006;
      ctx.beginPath(); ctx.moveTo(-w * 0.34, -L * 0.2); ctx.lineTo(-w * 0.18, -L * 0.04); ctx.stroke();
    }
    if (o.sweat !== undefined) {
      const k = wk.clamp(o.sweat), sx = -w * 0.44, sy = -L * 0.1 + k * L * 0.45;
      ctx.fillStyle = rgba(P.cream, 0.6);
      ctx.beginPath(); ctx.moveTo(sx, sy - L * 0.02); ctx.quadraticCurveTo(sx + L * 0.012, sy, sx, sy + L * 0.012); ctx.quadraticCurveTo(sx - L * 0.012, sy, sx, sy - L * 0.02); ctx.fill();
      ctx.strokeStyle = rgba(P.cream, 0.2); ctx.lineWidth = L * 0.004;
      ctx.beginPath(); ctx.moveTo(sx, -L * 0.1); ctx.lineTo(sx, sy - L * 0.02); ctx.stroke();
    }
    // 帽檐与帽檐下的阴影
    const by = -L * 0.25;
    const sh = ctx.createLinearGradient(0, by, 0, by + L * 0.38);
    sh.addColorStop(0, rgba(P.ink, 0.85)); sh.addColorStop(0.45, rgba(P.ink, 0.45)); sh.addColorStop(1, rgba(P.ink, 0));
    ctx.fillStyle = sh; ctx.fillRect(-w, by, 2 * w, L * 0.4);
    ctx.fillStyle = '#2A1A10';
    ctx.beginPath(); ctx.moveTo(-w, -L); ctx.lineTo(w, -L); ctx.lineTo(w, by - L * 0.04); ctx.quadraticCurveTo(0, by + L * 0.03, -w, by - L * 0.06); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba('#B08860', 0.55); ctx.lineWidth = L * 0.004; ctx.setLineDash([L * 0.012, L * 0.01]);
    ctx.beginPath(); ctx.moveTo(-w, by - L * 0.09); ctx.quadraticCurveTo(0, by - L * 0.015, w, by - L * 0.07); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  };

  /**
   * 热浪：把画面里 [y0, y1] 这条带按正弦横向错开几像素（离带中心越近越强），t 驱动。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{y0:number, y1:number, x0?:number, x1?:number, t:number, amp?:number}} o amp 最大错位（像素）；x0/x1 只扭曲这一段横向范围
   */
  S.heat = function (ctx, s, o) {
    const y0 = Math.max(0, Math.floor(o.y0)), y1 = Math.min(s.H, Math.ceil(o.y1)), hh = y1 - y0;
    if (hh <= 2) return;
    const x0 = Math.max(0, Math.floor(o.x0 ?? 0)), x1 = Math.min(s.W, Math.ceil(o.x1 ?? s.W)), ww = x1 - x0;
    const sc = wk.c2d.offscreen(ww, hh);
    sc.ctx.drawImage(ctx.canvas, x0, y0, ww, hh, 0, 0, ww, hh);
    const amp = (o.amp ?? 3) * s.u, step = Math.max(2, Math.round(3 * s.u));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath(); ctx.rect(x0, y0, ww, hh); ctx.clip();
    for (let y = 0; y < hh; y += step) {
      const q = y / hh, k = Math.sin(q * Math.PI);
      const dx = amp * k * (Math.sin(y * 0.09 / s.u + o.t * 7) * 0.6 + Math.sin(y * 0.031 / s.u - o.t * 4.3) * 0.4);
      ctx.drawImage(sc.canvas, 0, y, ww, step, x0 + dx, y0 + y, ww, step);
    }
    ctx.restore();
  };

  /**
   * 尘土：贴地卷过的几缕沙尘与空中漂浮的亮尘粒（t 的纯函数，循环）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{t:number, ground:number, amount?:number, wind?:number}} o ground 地面 y；amount 0..1；wind 风速（画宽/秒）
   */
  S.dust = function (ctx, s, o) {
    const r = wk.rng(55), a = o.amount ?? 0.6, wind = (o.wind ?? 0.12) * s.W, u = s.u;
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const x0 = r() * s.W * 1.6, y = o.ground - r.range(0, 40) * u, len = r.range(160, 420) * u;
      const x = ((x0 + o.t * wind * r.range(0.7, 1.3)) % (s.W * 1.6)) - 0.3 * s.W;
      const g = ctx.createRadialGradient(x, y, 0, x, y, len);
      g.addColorStop(0, rgba('#E7C493', 0.22 * a)); g.addColorStop(1, rgba('#E7C493', 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, len, len * 0.16, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = rgba(P.cream, 0.55 * a);
    for (let i = 0; i < 40; i++) {
      const x = ((r() * s.W + o.t * wind * r.range(0.4, 1)) % s.W), y = r.range(0.2, 0.85) * s.H + Math.sin(o.t * 1.3 + i) * 10 * u;
      ctx.fillRect(x, y, 2.2 * u, 2.2 * u);
    }
    ctx.restore();
  };

  /**
   * 远处的骑手：大远景里的一个小点——马与人的剪影，身后拖一缕扬尘。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y 马蹄落地处
   * @param {number} size 骑手总高（像素）
   * @param {number} t 时间（秒），驱动步态与扬尘
   * @param {number} [dir] 1 向右 / -1 向左
   */
  S.rider = function (ctx, x, y, size, t, dir = 1) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const q = (t * 1.2 + i / 6) % 1;
      ctx.fillStyle = rgba('#E9C899', 0.4 * (1 - q));
      ctx.beginPath(); ctx.ellipse(x - dir * size * (0.5 + q * 2.2), y - size * (0.1 + q * 0.3), size * (0.25 + q * 0.6), size * (0.15 + q * 0.3), 0, 0, TAU); ctx.fill();
    }
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = P.shadow;
    const b = Math.sin(t * 14) * size * 0.04;
    ctx.fillRect(-size * 0.35, -size * 0.55 + b, size * 0.7, size * 0.25);
    ctx.fillRect(size * 0.3, -size * 0.72 + b, size * 0.14, size * 0.28);
    for (let k = 0; k < 4; k++) { const a = Math.sin(t * 14 + k * 1.6) * 0.4; ctx.save(); ctx.translate(-size * 0.3 + k * size * 0.2, -size * 0.32 + b); ctx.rotate(a); ctx.fillRect(-size * 0.03, 0, size * 0.06, size * 0.32); ctx.restore(); }
    ctx.fillRect(-size * 0.08, -size * 0.95 + b, size * 0.14, size * 0.42);
    ctx.fillRect(-size * 0.17, -size * 0.98 + b, size * 0.34, size * 0.05);
    ctx.restore();
  };

  /**
   * 片名：疏朗的大字、奶油色、压一道深褐投影，上下各一条细线。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, sub?:string}} o
   */
  S.title = function (ctx, s, text, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(o.size));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(P.cream, 0.8);
    ctx.fillText(text, o.x - 3 * s.u, o.y - 3 * s.u);
    ctx.fillStyle = '#5C2C16';
    ctx.fillText(text, o.x, o.y);
    const lw = o.size * 1.6 * wk.ease.sineOut(k);
    ctx.fillRect(o.x - lw, o.y - o.size * 0.78, lw * 2, 2 * s.u);
    ctx.fillRect(o.x - lw, o.y + o.size * 0.72, lw * 2, 2 * s.u);
    if (o.sub) {
      ctx.font = wk.font('ZCOOL XiaoWei', Math.round(o.size * 0.24));
      ctx.fillText(o.sub, o.x, o.y + o.size * 1.05);
    }
    ctx.restore();
  };

  /**
   * 叠化：把另一场景画进离屏层，再以 k 的不透明度叠到当前画面上（k ≥ 1 时直接画）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {number} k 0..1
   * @param {(c: CanvasRenderingContext2D) => void} draw
   */
  S.dissolve = function (ctx, s, k, draw) {
    if (k <= 0) return;
    if (k >= 1) { draw(ctx); return; }
    const l = wk.c2d.offscreen(s.W, s.H);
    l.ctx.fillStyle = '#000';
    l.ctx.fillRect(0, 0, s.W, s.H);
    draw(l.ctx);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = k;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /** 西部后期：暖褐褪色、提对比、颗粒、细划痕、轻微闪烁、暗角、2.39 遮幅（竖版上下各 8%）。每帧最后调用。 */
  S.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.32, contrast: 1.12, saturate: 1.05 });
    wk.post.grain(ctx, s, { amount: 0.2, size: 1.8 });
    wk.post.damage(ctx, s, { scratches: 0.5, dust: 2, alpha: 0.28 });
    wk.post.flicker(ctx, s, { amount: 0.02, speed: 6 });
    wk.post.vignette(ctx, s, { amount: 0.42, inner: 0.32 });
    if (s.orientation !== 'portrait') { wk.post.matte(ctx, s, { ratio: 2.39 }); return; }
    const [y0] = S.band(s);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, s.W, y0);
    ctx.fillRect(0, s.H - y0, s.W, y0);
    ctx.restore();
  };
})();
