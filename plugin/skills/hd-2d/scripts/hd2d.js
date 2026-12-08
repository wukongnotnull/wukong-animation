/* 2.5D 像素 · 风格积木 —— 挂在 wk.hd2d 下。依赖 wk.c2d、wk.px（pixel）、wk.post（film-post）。
 * 2.5D 像素（像素角色放进有景深的立体布景）的画面：几层像素画按远近分开，远景和近景按距离虚化（移轴景深），
 * 中景清晰；镜头移动时各层视差不同；暖色光束、发光的灯与漂浮的光尘，整体有泛光。
 * 每层画在一张低分辨率缓冲（像素格坐标）上，合成时按亚像素偏移放大、按深度模糊。
 */
(function () {
  'use strict';
  const X = wk.px;
  const H = (wk.hd2d = {});
  const TAU = Math.PI * 2;

  /** 调色板（STYLE.md「2. 色彩」） */
  H.palette = {
    skyTop: '#2E3A6E', skyMid: '#B4588A', skyLow: '#F2A65A', sun: '#FFE3A1', cloud: '#E88A7A', far: '#5A4A7A', farLit: '#8A6A9A', hill: '#6E4E82',
    back: '#4A3A5E', backRoof: '#3A2C4C',
    wall: '#D9B48A', wallLit: '#EBCDA2', wallShade: '#B58E68', wall2: '#B98C6C', wall2Lit: '#D2A684', wall2Shade: '#94694E',
    timber: '#4A2E26', timberLit: '#6A4636', stone: '#8E8078', stone2: '#7A6C66', stoneLit: '#A89A90', stoneDark: '#5A4E4C',
    roof: '#8A4038', roof2: '#6E3030', roofLit: '#B05A48', roofDark: '#4E2428', brick: '#9A5A48',
    window: '#FFD27A', windowCore: '#FFF1B8', windowDark: '#2E2438', glass: '#4A4266', door: '#5A3526', doorDark: '#3E2218',
    awning: '#B84A3E', cream: '#F2E2C2', flower: '#E86A7A', road: '#8A7A6A', road2: '#76685C', roadLit: '#A29080', roadDark: '#5A4E46',
    leaf: '#2E4A3A', leaf2: '#3E6248', lamp: '#FFC870', skin: '#F2C9A0', cloak: '#3E5FA8', cloak2: '#2A4078', scarf: '#C8463E', hair: '#5A3A2A', boot: '#3A2A22', white: '#FFF6E0',
  };
  const P = H.palette;
  H.W = 320; H.H = 180;
  /** 房屋墙脚的 y（中景地面线）；角色脚底站在 FLOOR + 6 的石板路上。 */
  H.FLOOR = 140;

  /** 取一层缓冲（透明），key 区分层。 */
  H.layer = (key) => X.buffer(H.W, H.H, null, `hd2d-${key}`);

  /**
   * 合成一层：按亚像素偏移 offset（像素格，可带小数）最近邻放大到成片画布，blur 为模糊半径（成片像素），可选整体推近。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{canvas:HTMLCanvasElement,w:number,h:number}} buf
   * @param {{offset?:number, blur?:number, alpha?:number, zoom?:number, cy?:number, cx?:number}} [o]
   */
  H.compose = function (ctx, s, buf, o = {}) {
    const k = Math.max(s.W / buf.w, s.H / buf.h) * (o.zoom ?? 1);
    const cx = o.cx ?? buf.w / 2, cy = o.cy ?? buf.h / 2;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (o.blur) ctx.filter = `blur(${o.blur}px)`;
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.drawImage(buf.canvas, s.W / 2 - (cx + (o.offset ?? 0)) * k, s.H / 2 - cy * k, buf.w * k, buf.h * k);
    ctx.restore();
  };

  /** 天空、太阳与几道晚霞（远景层）。 */
  H.sky = function (g, sunY) {
    const gr = g.createLinearGradient(0, 0, 0, 124);
    gr.addColorStop(0, P.skyTop); gr.addColorStop(0.6, P.skyMid); gr.addColorStop(1, P.skyLow);
    g.fillStyle = gr;
    g.fillRect(0, 0, H.W, H.H);
    X.disc(g, 220, sunY, 16, P.sun);
    for (const [x, y, w] of [[30, 46, 70], [110, 58, 44], [236, 40, 60], [180, 70, 90], [10, 78, 50]]) { X.rect(g, x, y, w, 2, P.cloud); X.rect(g, x + 8, y - 2, w - 24, 2, P.cloud); }
  };

  /** 远处山丘上的古城剪影：山丘、城墙、塔楼、尖顶（远景层，像素）。 */
  H.castle = function (g, x0) {
    const y = 112;
    for (let x = -40; x < H.W + 40; x++) X.rect(g, x, y - 6 - Math.round(10 * Math.sin((x + x0 * 0.5) * 0.02) + 6 * Math.sin((x + x0 * 0.5) * 0.047)), 1, 60, P.hill);
    X.rect(g, x0 - 200, y - 18, 640, 40, P.far);
    for (let i = 0; i < 12; i++) X.rect(g, x0 - 200 + i * 54, y - 24, 10, 6, P.far);
    for (const [x, h] of [[30, 52], [96, 70], [160, 44], [250, 64], [330, 50]]) {
      X.rect(g, x0 + x - 8, y - h, 16, h, P.far);
      for (let r = 0; r < 12; r++) X.rect(g, x0 + x - 9 + r * 0.75, y - h - r, 18 - r * 1.5, 1, P.far);
      X.rect(g, x0 + x + 5, y - h, 3, h, P.farLit);
      X.rect(g, x0 + x - 2, y - h + 10, 3, 4, P.farLit);
    }
  };

  /** 后排屋顶（中远景层，略虚）：比中景暗一档的屋顶剪影与零星亮窗，垫在中景房子后面。 */
  H.backRow = function (g, x0, lit = 0.3) {
    for (let i = -2; i < 12; i++) {
      const r = wk.rng(900 + i * 13), x = x0 + i * 38, w = 30 + Math.floor(r() * 3) * 4, h = 52 + Math.floor(r() * 5) * 7;
      X.rect(g, x, H.FLOOR - h, w, h, P.back);
      for (let k = 0; k < 10; k++) X.rect(g, x - 2 + k, H.FLOOR - h - 10 + k, w + 4 - k * 2, 1, P.backRoof);
      if (r() < 0.5) X.rect(g, x + w - 9, H.FLOOR - h - 16, 4, 10, P.backRoof);
      for (const wx of [6, w - 11]) if (r() < lit) X.rect(g, x + wx, H.FLOOR - h + 6, 4, 6, P.window);
    }
  };

  /** 一栋房子：灰泥墙、木梁、石墙脚、瓦屋顶（平檐或山墙）、门、窗、雨篷与花箱。返回亮着的窗。 */
  function house(g, x, i, lit, out) {
    const r = wk.rng(300 + i * 7), F = H.FLOOR;
    const w = 46 + Math.floor(r() * 3) * 4, floors = r() < 0.45 ? 3 : 2, gable = r() < 0.4, shop = r() < 0.5, doorLeft = r() < 0.5;
    const top = F - 24 - (floors - 1) * 20 - 2;
    const [c, cl, cs] = i % 2 ? [P.wall, P.wallLit, P.wallShade] : [P.wall2, P.wall2Lit, P.wall2Shade];
    X.rect(g, x, top, w, F - top, c);
    for (let k = 0; k < 16; k++) X.rect(g, x + 3 + Math.floor(r() * (w - 8)), top + 3 + Math.floor(r() * (F - top - 14)), 2, 1, r() < 0.5 ? cl : cs);
    // 山墙或平檐屋顶
    if (gable) {
      const hh = Math.floor(w / 2) - 2;
      for (let k = 0; k <= hh; k++) { X.rect(g, x + k, top - k, w - k * 2, 1, c); X.rect(g, x - 3 + k, top - k, 4, 1, k % 3 ? P.roof : P.roofDark); X.rect(g, x + w - 1 - k, top - k, 4, 1, k % 3 ? P.roofLit : P.roof); }
      X.rect(g, x + w / 2 - 3, top - hh - 1, 6, 2, P.roofDark);
      X.rect(g, x + 2, top - 1, w - 4, 2, P.timber);
      X.line(g, x + w / 2, top - hh + 4, x + w / 2, top - 2, P.timber);
      const on = r() < lit;
      X.rect(g, x + w / 2 - 3, top - 12, 6, 7, P.timber); X.rect(g, x + w / 2 - 2, top - 11, 4, 5, on ? P.window : P.windowDark);
      if (on) out.push({ x: x + w / 2, y: top - 9, r: 5 });
    } else {
      const rh = 13;
      for (let k = 0; k < rh; k++) {
        const inset = Math.round((rh - 1 - k) * 0.7), y = top - rh + k, rw = w + 6 - inset * 2;
        X.rect(g, x - 3 + inset, y, rw, 1, k % 3 === 2 ? P.roofDark : P.roof);
        if (k % 3 !== 2) for (let tx = (Math.floor(k / 3) % 2) * 2; tx < rw; tx += 4) X.rect(g, x - 3 + inset + tx, y, 1, 1, P.roof2);
        X.rect(g, x - 3 + inset + rw - 3, y, 3, 1, P.roofLit);
      }
      X.rect(g, x - 3 + 8, top - rh, w - 10, 1, P.roofLit);
      if (r() < 0.6) { const cx = x + (r() < 0.5 ? 8 : w - 14); X.rect(g, cx, top - rh - 8, 6, 12, P.brick); X.rect(g, cx - 1, top - rh - 9, 8, 2, P.stoneDark); X.rect(g, cx + 4, top - rh - 7, 2, 10, P.roofLit); }
    }
    X.rect(g, x, top, w, 2, cs);
    // 受光边、背光边、木梁、石墙脚
    X.rect(g, x, top, 2, F - top, P.timber); X.rect(g, x + w - 2, top, 2, F - top, P.timberLit);
    for (let f = 1; f < floors; f++) X.rect(g, x, F - 24 - (f - 1) * 20 - 2, w, 2, P.timber);
    for (let k = 0; k * 6 < w; k++) { X.rect(g, x + k * 6, F - 7, Math.min(6, w - k * 6), 7, k % 2 ? P.stone : P.stone2); X.rect(g, x + k * 6, F - 7, 1, 7, P.stoneDark); }
    X.rect(g, x, F - 7, w, 1, P.stoneLit);
    // 楼上的窗
    for (let f = 1; f < floors; f++) {
      const fy = F - 24 - f * 20 + 3;
      if (f === floors - 1 && !gable) { X.line(g, x + 2, fy + 14, x + 7, fy - 2, P.timber); X.line(g, x + w - 3, fy + 14, x + w - 8, fy - 2, P.timber); }
      for (const wx of [Math.round(w * 0.27) - 5, Math.round(w * 0.73) - 5]) {
        const on = r() < lit, bx = x + wx;
        X.rect(g, bx - 1, fy - 1, 12, 13, P.timber);
        X.rect(g, bx, fy, 10, 11, on ? P.window : P.windowDark);
        if (on) { X.rect(g, bx + 1, fy + 5, 8, 5, P.windowCore); out.push({ x: bx + 5, y: fy + 5, r: 9 }); } else { X.rect(g, bx + 1, fy + 1, 3, 1, P.glass); X.rect(g, bx + 1, fy + 2, 1, 2, P.glass); X.rect(g, bx + 6, fy + 7, 3, 3, P.glass); }
        X.rect(g, bx + 5, fy, 1, 11, P.timber); X.rect(g, bx, fy + 5, 10, 1, P.timber);
        X.rect(g, bx - 2, fy + 12, 14, 1, cl);
        if (r() < 0.4) { X.rect(g, bx - 1, fy + 13, 12, 2, P.doorDark); for (let k = 0; k < 5; k++) X.rect(g, bx + k * 2 + (k % 2), fy + 11 + (k % 2), 2, 2, k % 2 ? P.flower : P.leaf2); }
      }
    }
    // 底层：门、橱窗或小窗
    const dx = x + (doorLeft ? 6 : w - 18), sx = x + (doorLeft ? w - 24 : 6);
    X.rect(g, dx - 1, F - 21, 13, 21, P.timber); X.rect(g, dx, F - 20, 11, 20, P.door);
    X.rect(g, dx - 1, F - 21, 1, 1, c); X.rect(g, dx + 11, F - 21, 1, 1, c);
    for (const px of [3, 7]) X.rect(g, dx + px, F - 19, 1, 19, P.doorDark);
    X.rect(g, dx + 2, F - 17, 7, 4, on2(r, lit, out, dx + 5, F - 15) ? P.window : P.windowDark);
    X.rect(g, dx + 8, F - 9, 1, 2, P.lamp);
    X.rect(g, dx - 2, F - 1, 15, 2, P.stoneLit);
    if (shop) {
      const on = r() < Math.max(lit, 0.5);
      X.rect(g, sx - 1, F - 19, 20, 13, P.timber); X.rect(g, sx, F - 18, 18, 11, on ? P.window : P.windowDark);
      if (on) { X.rect(g, sx + 1, F - 13, 16, 5, P.windowCore); out.push({ x: sx + 9, y: F - 13, r: 12 }); } else X.rect(g, sx + 2, F - 16, 4, 1, P.glass);
      X.rect(g, sx + 6, F - 18, 1, 11, P.timber); X.rect(g, sx + 12, F - 18, 1, 11, P.timber);
      for (let k = 0; k < 4; k++) for (let ax = -2; ax < 22; ax++) X.rect(g, sx + ax - (ax < 0 || ax > 19 ? 0 : 0), F - 24 + k, 1, 1, Math.floor((ax + 2) / 3) % 2 ? P.awning : P.cream);
      X.rect(g, sx - 2, F - 20, 24, 1, P.roofDark);
    } else {
      const on = r() < lit, bx = sx + 4;
      X.rect(g, bx - 1, F - 19, 12, 12, P.timber); X.rect(g, bx, F - 18, 10, 10, on ? P.window : P.windowDark);
      if (on) { X.rect(g, bx + 1, F - 13, 8, 4, P.windowCore); out.push({ x: bx + 5, y: F - 13, r: 9 }); } else X.rect(g, bx + 1, F - 17, 3, 1, P.glass);
      X.rect(g, bx + 5, F - 18, 1, 10, P.timber);
      X.rect(g, bx - 2, F - 8, 14, 1, cl);
    }
    // 挂牌
    if (r() < 0.5) { const hx = dx + (doorLeft ? 13 : -8); X.rect(g, hx, F - 30, 7, 1, P.timber); X.rect(g, hx + 1, F - 29, 5, 5, P.doorDark); X.rect(g, hx + 2, F - 28, 3, 3, P.lamp); }
  }
  /** 门上的小窗：亮则记一处光。 */
  function on2(r, lit, out, x, y) { const on = r() < lit; if (on) out.push({ x, y, r: 5 }); return on; }

  /**
   * 中景街道：一排房子与石板路；lit 0..1 窗户亮起比例。
   * @returns {{x:number,y:number,r:number}[]} 亮着的窗（缓冲坐标的中心与光晕半径），合成时用来叠光晕
   */
  H.street = function (g, x0, lit) {
    const F = H.FLOOR, out = [];
    X.rect(g, 0, F, H.W, H.H - F, P.road);
    X.rect(g, 0, F, H.W, 3, P.stone); X.rect(g, 0, F, H.W, 1, P.stoneLit); X.rect(g, 0, F + 3, H.W, 1, P.roadDark);
    for (let row = 0; row < 7; row++) {
      const y = F + 4 + row * 5, off = ((x0 + (row % 2) * 5) % 10 + 10) % 10;
      for (let x = -10 + off; x < H.W + 10; x += 10) {
        const n = Math.round((x - x0) / 10) * 7 + row * 13, k = ((n % 5) + 5) % 5;
        X.rect(g, x, y, 9, 4, k === 0 ? P.road2 : k === 3 ? P.roadLit : P.road);
        if (k !== 3) X.rect(g, x, y, 9, 1, P.roadLit);
        X.rect(g, x + 9, y, 1, 5, P.roadDark); X.rect(g, x, y + 4, 10, 1, P.roadDark);
      }
    }
    for (let i = -1; i < 9; i++) house(g, x0 + i * 58, i, lit, out);
    return out;
  };

  const HERO = [
    ['....hhh....', '...hhhhh...', '...hhsss...', '...hsses...', '....sss....', '...rrrrr...', '..cccccc...', '.cccCcccc..', '.cccCcccs..', '.cccCccc...', '..ccCccc...', '..ccccccc..', '...pp.pp...', '...pp.pp...', '..bb...bb..', '..bb...bbb.'],
    ['....hhh....', '...hhhhh...', '...hhsss...', '...hsses...', '....sss....', '...rrrrr...', '..cccccc...', '.cccCcccc..', '.cccCccsc..', '.cccCccc...', '..ccCccc...', '..cccccc...', '....ppp....', '....ppp....', '....bbb....', '....bbbb...'],
  ];
  /** 主角（11×16 像素格，两帧行走，面朝右）：披斗篷、围红围巾的旅人；(x, y) 为脚底中点。 */
  H.hero = (g, x, y, t, walking) => X.sprite(g, walking ? X.frame(HERO, t, 6) : HERO[0], { h: P.hair, s: P.skin, e: P.boot, r: P.scarf, c: P.cloak, C: P.cloak2, p: P.boot, b: P.hair }, Math.round(x) - 5, Math.round(y) - 16);

  /** 路灯：底座、灯柱、弯臂与灯笼（中景层）。on 0..1 点亮程度。灯芯在 (x + 1, 103)。 */
  H.lamp = function (g, x, on) {
    const F = H.FLOOR;
    X.rect(g, x - 1, F + 2, 4, 4, P.doorDark); X.rect(g, x, 108, 2, F - 106, P.doorDark); X.rect(g, x + 1, 108, 1, F - 106, P.stoneDark);
    X.rect(g, x - 3, 98, 8, 1, P.doorDark); X.rect(g, x - 2, 97, 6, 1, P.doorDark); X.rect(g, x, 95, 2, 2, P.doorDark);
    X.rect(g, x - 3, 99, 8, 8, P.doorDark);
    X.rect(g, x - 2, 100, 6, 6, on > 0.5 ? P.lamp : P.windowDark);
    if (on > 0.5) X.rect(g, x - 1, 101, 4, 4, P.windowCore); else X.rect(g, x - 1, 101, 2, 1, P.glass);
    X.rect(g, x - 2, 107, 6, 1, P.doorDark);
  };

  /** 近景：前景的枝叶、栅栏与木桶剪影（近景层，会被虚化）。 */
  H.foreground = function (g, x0) {
    for (let i = -1; i < 6; i++) {
      const x = x0 + i * 90;
      X.disc(g, x + 10, 6, 22, P.leaf); X.disc(g, x + 40, -2, 18, P.leaf2); X.disc(g, x + 62, 2, 10, P.leaf);
      X.rect(g, x + 50, 150, 4, 30, P.leaf);
      for (let k = 0; k < 4; k++) { X.rect(g, x + 56 + k * 8, 156, 3, 24, P.leaf); X.rect(g, x + 56 + k * 8, 154, 3, 2, P.leaf2); }
      X.rect(g, x + 50, 160, 40, 3, P.leaf);
      X.rect(g, x + 14, 158, 18, 22, P.leaf); X.rect(g, x + 12, 162, 22, 14, P.leaf); X.rect(g, x + 12, 164, 22, 2, P.leaf2); X.rect(g, x + 12, 172, 22, 2, P.leaf2);
    }
  };

  /** 光束：从太阳方向斜射下来的几道暖色光（成片画布上，加亮合成）。 */
  H.rays = function (ctx, s, k = 1, t = 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = s.W * (0.55 + i * 0.09) + Math.sin(t * 0.3 + i) * 20 * s.u;
      const gr = ctx.createLinearGradient(x, 0, x - 0.3 * s.W, s.H);
      gr.addColorStop(0, `rgba(255,200,130,${0.1 * k})`);
      gr.addColorStop(1, 'rgba(255,200,130,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 40 * s.u, 0); ctx.lineTo(x - 0.3 * s.W + 120 * s.u, s.H); ctx.lineTo(x - 0.3 * s.W, s.H);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  /** 光尘：漂浮的发光小点（成片画布，加亮），按时间上下漂。 */
  H.dust = function (ctx, s, t, n = 40, alpha = 1) {
    const r = wk.rng(21);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = r() * s.W + Math.sin(t * 0.5 + i) * 30 * s.u, y = ((r() * s.H - t * 12 * s.u * r.range(0.5, 1.5)) % s.H + s.H) % s.H, rr = r.range(2, 6) * s.u;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 3);
      g.addColorStop(0, `rgba(255,220,160,${0.6 * alpha})`);
      g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rr * 3, y - rr * 3, rr * 6, rr * 6);
    }
    ctx.restore();
  };

  /** 灯光晕：在成片坐标的一点画暖色大光晕（加亮）。 */
  H.glow = function (ctx, x, y, r, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,200,120,${0.55 * k})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  };

  /** 亮窗的光晕：把 street 返回的亮窗逐个叠一团暖光（成片坐标由 toX / toY 换算）。 */
  H.windowGlow = function (ctx, lights, toX, toY, k, alpha = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const x = toX(l.x), y = toY(l.y), r = l.r * k * 2.2, g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,190,110,${0.38 * alpha})`);
      g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  };

  let bloomBuf = null;
  /** 2.5D 后期：只让高光（太阳、亮窗、灯）泛光，中景的像素保持清晰；再压一圈暗角。 */
  H.finish = function (ctx, s, o = {}) {
    if (!bloomBuf || bloomBuf.canvas.width !== s.W || bloomBuf.canvas.height !== s.H) bloomBuf = wk.c2d.offscreen(s.W, s.H);
    const b = bloomBuf.ctx;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.filter = 'brightness(0.62) contrast(3.2)';
    b.drawImage(ctx.canvas, 0, 0);
    b.filter = 'none';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = o.bloom ?? 0.5;
    ctx.filter = `blur(${14 * s.u}px)`;
    ctx.drawImage(bloomBuf.canvas, 0, 0);
    ctx.restore();
    wk.post.vignette(ctx, s, { amount: o.vignette ?? 0.5, inner: 0.35 });
  };
})();
