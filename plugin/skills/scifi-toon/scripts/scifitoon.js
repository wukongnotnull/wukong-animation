/* 科幻情景卡通 · 风格积木 —— 挂在 wk.scifitoon 下。依赖 wk.c2d（canvas2d）、wk.rig（rig2d）。
 * 成人向科幻情景喜剧动画的通用画面语言：粗细一致的黑描边、平涂加一层硬边阴影、偏冷的饱和色（青、紫、橙、酸绿）；
 * 大头角色、大白圆眼加小黑点；太空站情景剧布景（圆舷窗外的行星与星环、管道、仪表台、外星植物、发光液体）；
 * 机位固定、正反打、反应镜头、笑点后的停顿。角色「工程师」与「球球」是原创造型。
 * 坐标：布景与角色画在"世界坐标"（= 16:9 主版的画面像素）里，镜头用 view 取景；描边按 1/zoom 换算，屏幕上粗细一致。
 */
(function () {
  'use strict';
  const C = wk.c2d, R = wk.rig, TAU = Math.PI * 2;
  const T = (wk.scifitoon = {});

  /** 色板（STYLE.md「2. 色彩」） */
  T.palette = {
    ink: '#15111F', white: '#FFFFFF',
    space: '#1A1442', spaceDeep: '#0D0A26', spaceBand: '#251C5A',
    wall: '#2C6378', wallShade: '#1D4558', panel: '#33758A',
    rail: '#5B4B92', railShade: '#3E3170',
    floor: '#4A3A78', floorShade: '#2F2552',
    metal: '#97A3BE', metalShade: '#5F6A88',
    orange: '#F5892F', orangeShade: '#C25A1A',
    green: '#A8F03C', greenShade: '#6BB021', glow: '#E2FF8A',
    cyan: '#4FE6E0', cyanShade: '#22A3AD',
    purple: '#8B5FD6', purpleShade: '#5E3BA3',
    lilac: '#C6A2FF', lilacShade: '#9068D8', belly: '#E6D6FF',
    pink: '#FF6FB5', pinkShade: '#D1478E',
    skin: '#F6C9A3', skinShade: '#D9967A', hair: '#3D2463', boot: '#3A2E5E', mouth: '#4A1638',
  };
  const P = T.palette;

  // ---------- 基础：硬边阴影平涂 ----------

  /**
   * 平涂 + 硬边阴影 + 黑描边：整块先涂阴影色，再把同一形状向光源方向（左上）错开 (ox, oy) 涂亮色，
   * 露出来的右下一弯就是明暗交界清楚的阴影。
   * @param {CanvasRenderingContext2D} ctx @param {Path2D} path @param {string} base @param {string} shade
   * @param {{ox?:number, oy?:number, line?:number}} o
   */
  T.toon = function (ctx, path, base, shade, o = {}) {
    ctx.save();
    ctx.fillStyle = shade || base; ctx.fill(path);
    if (shade && (o.ox || o.oy)) { ctx.save(); ctx.clip(path); ctx.translate(-(o.ox || 0), -(o.oy || 0)); ctx.fillStyle = base; ctx.fill(path); ctx.restore(); }
    if (o.line) { ctx.lineWidth = o.line; ctx.strokeStyle = P.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(path); }
    ctx.restore();
  };
  const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, Math.max(0.01, r), 0, TAU); return p; };
  const ell = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); return p; };
  const rrect = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  T.circ = circ; T.ell = ell; T.rrect = rrect;

  /** 粗描边线（先画黑边再画芯）：管子、手臂、天线。pts 为折线点。 */
  T.tube = function (ctx, pts, w, color, line) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const run = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); };
    ctx.strokeStyle = P.ink; ctx.lineWidth = w + 2 * line; run();
    ctx.strokeStyle = color; ctx.lineWidth = w; run();
    ctx.restore();
  };

  // ---------- 机位 ----------

  /** 屏幕上的描边粗细（1080p 4.5px），在取景变换里要除以 zoom。 */
  T.line = (s, v) => (4.5 * s.u) / v.zoom;
  /** 套上取景变换（机位固定：一镜一个 view，不推拉）。返回世界坐标里的描边宽度。 */
  T.view = function (ctx, s, v) { ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy); return T.line(s, v); };
  /** 世界坐标 → 屏幕坐标（对白气泡、片尾卡等画在屏幕空间里用）。 */
  T.toScreen = (s, v, x, y) => [(x - v.cx) * v.zoom + s.W / 2, (y - v.cy) * v.zoom + s.H / 2];
  /** 一拍二：角色表演按 15 帧/秒取帧（有限动画的顿挫），t 为全片时间。 */
  T.twos = (t) => R.stepped(t, 15);

  /**
   * 布景位置（世界坐标）。横版左右排开；竖版舷窗在上、角色在下（STYLE.md「画幅重排规则」）。
   * @returns {{W:number,H:number,u:number,floor:number,port:{x:number,y:number,r:number},console:{x0:number,x1:number,top:number},pipe:{x:number,w:number,jy:number},tank:{x:number,top:number,w:number}|null,plant:{x:number},eng:{x:number,h:number},bud:{x:number,y:number,r:number}}}
   */
  T.layout = function (s) {
    const W = s.W, H = s.H, u = s.u;
    if (s.orientation === 'portrait') return {
      W, H, u, floor: 0.8 * H, port: { x: 0.5 * W, y: 0.27 * H, r: 0.34 * W },
      console: { x0: 0.02 * W, x1: 0.3 * W, top: 0.6 * H }, pipe: { x: 0.88 * W, w: 50 * u, jy: 0.52 * H }, tank: null, plant: { x: 0.36 * W },
      eng: { x: 0.66 * W, h: 330 * u }, bud: { x: 0.26 * W, y: 0.55 * H, r: 54 * u },
    };
    return {
      W, H, u, floor: 0.86 * H, port: { x: 0.5 * W, y: 0.38 * H, r: 0.21 * H },
      console: { x0: 0.02 * W, x1: 0.27 * W, top: 0.56 * H }, pipe: { x: 0.79 * W, w: 58 * u, jy: 0.5 * H }, tank: { x: 0.9 * W, top: 0.3 * H, w: 0.07 * W }, plant: { x: 0.315 * W },
      eng: { x: 0.68 * W, h: 540 * u }, bud: { x: 0.405 * W, y: 0.54 * H, r: 88 * u },
    };
  };

  /** 缓存某个机位下的一层（机位固定，所以布景可以按 view 缓存）。 */
  function cachedLayer(ctx, name, s, v, draw) {
    const key = `scifitoon-${name}:${s.W}x${s.H}:${s.orientation}:${v.cx.toFixed(1)},${v.cy.toFixed(1)},${v.zoom.toFixed(3)}`;
    const img = C.cached(key, s.W, s.H, (g) => { g.save(); const line = T.view(g, s, v); draw(g, line); g.restore(); });
    // 缓存图已经按机位取过景：贴回画布时去掉当前的取景变换
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, 0, 0); ctx.restore();
  }

  // ---------- 舷窗外的太空（缓存） ----------

  /** 太空层：分级的深靛色光圈、星星、带星环的橙色行星、酸绿小卫星。画满整幅，房间层盖在上面只露出舷窗。 */
  T.space = function (ctx, s, v, L) {
    cachedLayer(ctx, 'space', s, v, (g, line) => {
      const { x, y, r } = L.port;
      g.fillStyle = P.spaceDeep; g.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
      // 卡通式分级渐变：三圈同心色块
      [[1.15, P.space], [0.75, P.spaceBand], [0.42, '#30236B']].forEach(([k, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x + 0.35 * r, y - 0.3 * r, r * k, 0, TAU); g.fill(); });
      const rr = wk.rng(31);
      for (let i = 0; i < 150; i++) {
        const sx = x + rr.range(-1.25, 1.25) * r, sy = y + rr.range(-1.25, 1.25) * r, big = rr() < 0.18;
        g.fillStyle = rr() < 0.3 ? P.cyan : P.white;
        if (big) { const q = rr.range(5, 9) * L.u; g.beginPath(); g.moveTo(sx, sy - q); g.quadraticCurveTo(sx, sy, sx + q, sy); g.quadraticCurveTo(sx, sy, sx, sy + q); g.quadraticCurveTo(sx, sy, sx - q, sy); g.quadraticCurveTo(sx, sy, sx, sy - q); g.fill(); }
        else { g.beginPath(); g.arc(sx, sy, rr.range(1.2, 2.6) * L.u, 0, TAU); g.fill(); }
      }
      // 行星 + 星环
      const px = x + 0.2 * r, py = y - 0.08 * r, pr = 0.4 * r, tilt = -0.32;
      const ring = (half) => {
        g.save(); g.translate(px, py); g.rotate(tilt);
        g.beginPath(); g.rect(-2 * r, half < 0 ? -2 * r : 0, 4 * r, 2 * r); g.clip();
        g.lineWidth = 0.13 * r + 2 * line; g.strokeStyle = P.ink; g.beginPath(); g.ellipse(0, 0, 0.92 * r, 0.24 * r, 0, 0, TAU); g.stroke();
        g.lineWidth = 0.13 * r; g.strokeStyle = P.cyan; g.stroke();
        g.lineWidth = 0.03 * r; g.strokeStyle = P.cyanShade; g.beginPath(); g.ellipse(0, 0, 0.92 * r, 0.24 * r, 0, 0, TAU); g.stroke();
        g.restore();
      };
      ring(-1);
      const planet = circ(px, py, pr);
      T.toon(g, planet, P.orange, P.orangeShade, { ox: 0.22 * pr, oy: 0.16 * pr });
      g.save(); g.clip(planet);
      g.fillStyle = 'rgba(194,90,26,0.55)';
      [[-0.35, 0.12], [0.05, 0.08], [0.42, 0.1]].forEach(([dy, hh]) => { g.beginPath(); g.ellipse(px, py + dy * pr, pr * 1.2, hh * pr, 0.15, 0, TAU); g.fill(); });
      g.restore();
      g.lineWidth = line; g.strokeStyle = P.ink; g.stroke(planet);
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(px - 0.45 * pr, py - 0.5 * pr, 0.12 * pr, 0.06 * pr, -0.7, 0, TAU); g.fill();
      ring(1);
      // 小卫星
      const mx = x - 0.55 * r, my = y - 0.42 * r, mr = 0.12 * r;
      T.toon(g, circ(mx, my, mr), P.green, P.greenShade, { ox: 0.25 * mr, oy: 0.2 * mr, line });
      g.fillStyle = P.greenShade; [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16]].forEach(([a, b, c]) => { g.beginPath(); g.arc(mx + a * mr, my + b * mr, c * mr, 0, TAU); g.fill(); });
    });
  };

  // ---------- 控制室（缓存） ----------

  /** 房间层：墙板、扶手条、顶部管线、地板、带螺栓的圆舷窗（挖空露出太空层）、控制台机身、舱号牌。 */
  T.room = function (ctx, s, v, L) {
    cachedLayer(ctx, 'room', s, v, (g, line) => {
      const W = L.W, H = L.H, u = L.u, { x, y, r } = L.port, fl = L.floor;
      g.fillStyle = P.wall; g.fillRect(-W, -H, W * 3, H * 3);
      // 墙板：圆角矩形，右下一条硬阴影
      const pw = 0.125 * W, ph = (fl - 0.12 * H) / 3;
      for (let i = -1; i < 9; i++) for (let j = 0; j < 3; j++) {
        const px = i * pw + 0.02 * W, py = 0.12 * H + j * ph;
        T.toon(g, rrect(px + 6 * u, py + 6 * u, pw - 12 * u, ph - 12 * u, 10 * u), P.panel, P.wallShade, { ox: 7 * u, oy: 7 * u, line: line * 0.6 });
        g.fillStyle = P.wallShade;
        for (const [a, b] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) { g.beginPath(); g.arc(px + a * pw, py + b * ph, 4 * u, 0, TAU); g.fill(); }
      }
      // 扶手条（腰线）与顶线
      T.toon(g, rrect(-W, 0.66 * H, W * 3, 0.035 * H, 0), P.rail, P.railShade, { oy: 0.012 * H, line });
      T.toon(g, rrect(-W, 0.075 * H, W * 3, 0.045 * H, 0), P.rail, P.railShade, { oy: 0.015 * H, line });
      // 顶部两根横管 + 法兰
      for (const [yy, ww] of [[0.025 * H, 30 * u], [0.06 * H, 22 * u]]) {
        T.toon(g, rrect(-W, yy - ww / 2, W * 3, ww, ww / 2), P.metal, P.metalShade, { oy: ww * 0.3, line });
        for (let i = 0; i < 12; i++) T.toon(g, rrect(i * 0.17 * W + (yy > 0.05 * H ? 0.08 * W : 0), yy - ww * 0.8, 18 * u, ww * 1.6, 4 * u), P.metal, P.metalShade, { ox: 5 * u, line });
      }
      // 地板
      T.toon(g, rrect(-W, fl, W * 3, H * 2, 0), P.floor, P.floorShade, { oy: -0.02 * H, line });
      g.strokeStyle = P.floorShade; g.lineWidth = 3 * u;
      for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(i * 0.09 * W, fl + 0.03 * H); g.lineTo(i * 0.09 * W + (i * 0.09 * W - W / 2) * 0.35, H * 1.2); g.stroke(); }
      for (const yy of [0.04, 0.09]) { g.beginPath(); g.moveTo(-W, fl + yy * H); g.lineTo(2 * W, fl + yy * H); g.stroke(); }
      // 踢脚线：橙黑警示条（只在管子一侧）
      g.save(); g.beginPath(); g.rect(0.7 * W, fl - 0.03 * H, 0.32 * W, 0.03 * H); g.clip();
      g.fillStyle = P.orange; g.fillRect(0.7 * W, fl - 0.03 * H, 0.32 * W, 0.03 * H);
      g.fillStyle = P.ink; for (let i = 0; i < 30; i++) { const bx = 0.7 * W + i * 30 * u; g.beginPath(); g.moveTo(bx, fl); g.lineTo(bx + 14 * u, fl); g.lineTo(bx + 14 * u + 0.03 * H, fl - 0.03 * H); g.lineTo(bx + 0.03 * H, fl - 0.03 * H); g.fill(); }
      g.restore();
      g.lineWidth = line; g.strokeStyle = P.ink; g.strokeRect(0.7 * W, fl - 0.03 * H, 0.32 * W, 0.03 * H);
      // 舷窗：挖空 + 粗金属框 + 螺栓 + 玻璃反光
      g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
      const frame = new Path2D(); frame.arc(x, y, r * 1.2, 0, TAU); frame.arc(x, y, r, 0, TAU, true);
      T.toon(g, frame, P.metal, P.metalShade, { ox: 0.06 * r, oy: 0.06 * r, line });
      g.lineWidth = line; g.strokeStyle = P.ink; g.beginPath(); g.arc(x, y, r * 1.04, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; T.toon(g, circ(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12, 0.028 * r), P.metal, P.metalShade, { ox: 0.012 * r, oy: 0.012 * r, line: line * 0.7 }); }
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
      g.fillStyle = 'rgba(255,255,255,0.13)';
      for (const [d, w] of [[-0.5, 0.22], [-0.12, 0.08]]) { g.beginPath(); g.moveTo(x + (d - 1) * r, y + r); g.lineTo(x + (d - 1 + w) * r, y + r); g.lineTo(x + (d + 1 + w) * r, y - r); g.lineTo(x + (d + 1) * r, y - r); g.fill(); }
      g.restore();
      // 舱号牌
      const tx = x + 1.38 * r, ty = 0.16 * H;
      T.toon(g, rrect(tx, ty, 170 * u, 52 * u, 8 * u), P.orange, P.orangeShade, { ox: 5 * u, oy: 5 * u, line });
      g.fillStyle = P.ink; g.font = wk.font('JetBrains Mono', Math.round(28 * u), '800'); g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText('MOD-7', tx + 85 * u, ty + 27 * u);
      // 控制台机身：后屏 + 斜面台
      const c = L.console, cw = c.x1 - c.x0;
      T.toon(g, rrect(c.x0, c.top - 0.25 * H, cw, 0.27 * H, 16 * u), P.purple, P.purpleShade, { ox: 12 * u, oy: 10 * u, line });
      T.toon(g, rrect(c.x0 + 0.07 * cw, c.top - 0.22 * H, 0.86 * cw, 0.17 * H, 12 * u), '#0F2A38', '#0B1E29', { ox: 6 * u, oy: 6 * u, line });
      const desk = new Path2D(); desk.moveTo(c.x0 - 0.04 * cw, c.top + 0.02 * H); desk.lineTo(c.x1 + 0.04 * cw, c.top + 0.02 * H); desk.lineTo(c.x1, fl); desk.lineTo(c.x0, fl); desk.closePath();
      T.toon(g, desk, P.rail, P.railShade, { ox: 14 * u, oy: 0, line });
      const top = new Path2D(); top.moveTo(c.x0 - 0.06 * cw, c.top + 0.035 * H); top.lineTo(c.x0 + 0.02 * cw, c.top - 0.02 * H); top.lineTo(c.x1 - 0.02 * cw, c.top - 0.02 * H); top.lineTo(c.x1 + 0.06 * cw, c.top + 0.035 * H); top.closePath();
      T.toon(g, top, P.metal, P.metalShade, { oy: -0.012 * H, line });
      for (let i = 0; i < 3; i++) T.toon(g, rrect(c.x0 + (0.12 + i * 0.28) * cw, c.top + 0.08 * H, 0.2 * cw, 0.1 * H, 8 * u), P.railShade, P.ink, { ox: 4 * u, oy: 4 * u, line: line * 0.7 });
    });
  };

  // ---------- 会动的布景小件 ----------

  /** 控制台屏幕与指示灯、仪表指针（t 全片时间；alarm 0..1 时指针打到红区、灯变橙红）。 */
  T.console = function (ctx, L, t, o = {}) {
    const c = L.console, cw = c.x1 - c.x0, u = L.u, H = L.H, line = o.line, alarm = wk.clamp(o.alarm ?? 0);
    const sx = c.x0 + 0.07 * cw, sy = c.top - 0.22 * H, sw = 0.86 * cw, sh = 0.17 * H;
    ctx.save(); ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 12 * u); ctx.clip();
    // 网格 + 波形
    ctx.strokeStyle = 'rgba(79,230,224,0.22)'; ctx.lineWidth = 2 * u;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(sx + (i * sw) / 6, sy); ctx.lineTo(sx + (i * sw) / 6, sy + sh); ctx.stroke(); }
    for (let j = 1; j < 3; j++) { ctx.beginPath(); ctx.moveTo(sx, sy + (j * sh) / 3); ctx.lineTo(sx + sw, sy + (j * sh) / 3); ctx.stroke(); }
    ctx.strokeStyle = alarm > 0.5 ? P.orange : P.cyan; ctx.lineWidth = 5 * u; ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const q = i / 60, px = sx + q * sw; ctx.lineTo(px, sy + sh * 0.5 + Math.sin(q * 14 - t * 5) * sh * (0.18 + 0.2 * alarm) * Math.sin(q * 3 + 1)); }
    ctx.stroke();
    ctx.restore();
    // 指示灯：确定性的闪烁（每 1/4 秒换一次）
    const tick = Math.floor(t * 4);
    for (let i = 0; i < 9; i++) {
      const r = wk.rng(i * 97 + tick * 13 + 5), on = r() < 0.55, col = alarm > 0.5 && i % 2 ? P.orange : [P.green, P.cyan, P.orange][i % 3];
      const bx = c.x0 + (0.14 + (i % 3) * 0.28) * cw + (Math.floor(i / 3) * 0.06 + 0.03) * cw, by = c.top + 0.11 * H + (i % 2) * 0.04 * H;
      T.toon(ctx, circ(bx, by, 9 * u), on ? col : P.ink, null, { line: line * 0.6 });
      if (on) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(bx - 3 * u, by - 3 * u, 2.5 * u, 0, TAU); ctx.fill(); }
    }
    // 半圆仪表（机身侧面）
    const gx = c.x1 - 0.02 * cw, gy = c.top + 0.26 * H, gr = 0.06 * H;
    T.toon(ctx, circ(gx, gy, gr), P.white, '#CFD6E6', { ox: 0.15 * gr, oy: 0.15 * gr, line });
    ctx.save(); ctx.lineWidth = 0.16 * gr; ctx.strokeStyle = P.orange; ctx.beginPath(); ctx.arc(gx, gy, gr * 0.72, -0.5, -0.05); ctx.stroke(); ctx.restore();
    const na = -Math.PI * 0.85 + (0.25 + 0.08 * Math.sin(t * 2.3) + 0.6 * alarm) * Math.PI * 0.8;
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = line; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * gr * 0.8, gy + Math.sin(na) * gr * 0.8); ctx.stroke(); ctx.restore();
    T.toon(ctx, circ(gx, gy, 0.12 * gr), P.ink, null, {});
  };

  /** 发光液体罐：玻璃圆筒、酸绿液体（轻晃）、往上冒的小气泡、金属上下盖。 */
  T.tank = function (ctx, L, t, o = {}) {
    if (!L.tank) return;
    const { x, top, w } = L.tank, u = L.u, line = o.line, bot = L.floor - 0.02 * L.H, h = bot - top;
    const glass = rrect(x - w / 2, top, w, h, w * 0.35);
    ctx.save(); ctx.fillStyle = 'rgba(79,230,224,0.18)'; ctx.fill(glass); ctx.clip(glass);
    const lv = top + h * 0.28;
    ctx.fillStyle = P.green; ctx.beginPath(); ctx.moveTo(x - w, bot);
    for (let i = 0; i <= 16; i++) { const q = i / 16; ctx.lineTo(x - w / 2 + q * w, lv + Math.sin(q * 6 + t * 2.2) * 6 * u); }
    ctx.lineTo(x + w, bot); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.greenShade; ctx.fillRect(x + w * 0.18, lv, w * 0.32, h);
    for (let i = 0; i < 9; i++) {
      const r = wk.rng(i + 400), ph = (t * r.range(0.25, 0.45) + r()) % 1, bx = x + r.range(-0.3, 0.3) * w + Math.sin(ph * 9 + i) * 4 * u, by = bot - ph * (bot - lv);
      ctx.strokeStyle = P.glow; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(bx, by, r.range(5, 11) * u, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - w * 0.36, top, w * 0.1, h);
    ctx.restore();
    ctx.save(); ctx.lineWidth = line; ctx.strokeStyle = P.ink; ctx.stroke(glass); ctx.restore();
    T.toon(ctx, rrect(x - w * 0.62, top - 0.04 * L.H, w * 1.24, 0.06 * L.H, 10 * u), P.metal, P.metalShade, { ox: 8 * u, oy: 6 * u, line });
    T.toon(ctx, rrect(x - w * 0.62, bot - 0.02 * L.H, w * 1.24, 0.045 * L.H, 10 * u), P.metal, P.metalShade, { ox: 8 * u, oy: 6 * u, line });
    // 罐子与天花板之间的软管
    T.tube(ctx, [[x, top - 0.04 * L.H], [x - 0.02 * L.W, 0.1 * L.H], [x - 0.02 * L.W, -0.1 * L.H]], 16 * u, P.purple, line);
  };

  /** 外星植物：橙色花盆、三根打卷的紫茎、顶端一呼一吸发光的酸绿球。 */
  T.plant = function (ctx, L, t, o = {}) {
    const u = L.u, x = L.plant.x, base = L.floor, line = o.line, S = L.eng.h / (540 * u);
    const stems = [[-0.6, 1.0, -0.4], [0.1, 1.25, 0.2], [0.7, 0.9, 0.55]];
    stems.forEach(([dx, hh, curl], i) => {
      const sw = Math.sin(t * 1.6 + i * 1.7) * 10 * u * S, x0 = x + dx * 20 * u * S, y0 = base - 70 * u * S;
      const tx = x0 + curl * 60 * u * S + sw, ty = y0 - hh * 150 * u * S;
      const pts = []; for (let k = 0; k <= 10; k++) { const q = k / 10; pts.push([wk.lerp(x0, tx, q) + Math.sin(q * Math.PI) * curl * 40 * u * S, wk.lerp(y0, ty, q)]); }
      T.tube(ctx, pts, 12 * u * S, P.purple, line);
      // 叶子
      const lp = pts[5], la = curl > 0 ? 0.5 : -0.5;
      T.toon(ctx, ell(lp[0] + Math.sign(curl || 1) * 22 * u * S, lp[1], 26 * u * S, 11 * u * S, la), P.purple, P.purpleShade, { oy: 5 * u * S, line });
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + i * 2);
      ctx.save(); ctx.globalAlpha = 0.35 * pulse; ctx.fillStyle = P.glow; ctx.beginPath(); ctx.arc(tx, ty, 34 * u * S, 0, TAU); ctx.fill(); ctx.restore();
      T.toon(ctx, circ(tx, ty, (18 + 3 * pulse) * u * S), P.green, P.greenShade, { ox: 5 * u * S, oy: 5 * u * S, line });
      ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(tx - 6 * u * S, ty - 6 * u * S, 4 * u * S, 0, TAU); ctx.fill();
    });
    const pot = new Path2D(); pot.moveTo(x - 62 * u * S, base - 80 * u * S); pot.lineTo(x + 62 * u * S, base - 80 * u * S); pot.lineTo(x + 46 * u * S, base); pot.lineTo(x - 46 * u * S, base); pot.closePath();
    T.toon(ctx, pot, P.orange, P.orangeShade, { ox: 14 * u * S, line });
    T.toon(ctx, rrect(x - 70 * u * S, base - 92 * u * S, 140 * u * S, 22 * u * S, 8 * u * S), P.orange, P.orangeShade, { oy: 6 * u * S, line });
  };

  // ---------- 漏液的管子 ----------

  /**
   * 竖管（从天花板到地面）中段一个接头：法兰 + 螺栓 + 阀门轮 + 小压力表。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} L layout
   * @param {{t:number, line:number, wobble?:number, bulge?:number, burst?:number, drip?:number}} o
   *   wobble 被拍后的晃动（像素位移）；bulge 0..1 接头鼓起；burst 0..1 接头崩开；drip 0/1 是否滴液
   */
  T.pipe = function (ctx, L, o) {
    const { x, w, jy } = L.pipe, u = L.u, line = o.line, fl = L.floor, bulge = wk.clamp(o.bulge ?? 0), burst = wk.clamp(o.burst ?? 0), dx = o.wobble ?? 0;
    // 地面的发光积液
    const pud = wk.clamp(o.puddle ?? 1);
    if (pud > 0) T.toon(ctx, ell(x + 0.4 * w, fl + 0.02 * L.H, w * (0.5 + 0.8 * pud), 0.012 * L.H * (0.5 + pud), 0), P.green, P.greenShade, { oy: -3 * u, line: line * 0.7 });
    // 上段（固定）与下段（被拍时晃）
    const seg = (y0, y1, ox) => { const p = new Path2D(); p.rect(x - w / 2 + ox, y0, w, y1 - y0); T.toon(ctx, p, P.metal, P.metalShade, { ox: w * 0.28, line }); ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x - w * 0.36 + ox, y0, w * 0.1, y1 - y0); ctx.restore(); };
    seg(-0.2 * L.H, jy, dx * 0.3);
    seg(jy, fl + 4 * u, dx);
    T.toon(ctx, rrect(x - w * 0.8, fl - 0.025 * L.H, w * 1.6, 0.03 * L.H, 6 * u), P.metal, P.metalShade, { ox: 8 * u, line });
    // 接头：法兰会鼓起
    const fx = x + dx * 0.6, sc = 1 + 0.45 * bulge, fw = w * 1.7 * sc, fh = w * 0.85 * sc;
    T.toon(ctx, rrect(fx - fw / 2, jy - fh / 2, fw, fh, fh * (0.2 + 0.3 * bulge)), bulge > 0.6 ? '#C7B3E8' : P.metal, P.metalShade, { ox: fw * 0.18, oy: fh * 0.15, line });
    for (const k of [-0.36, 0, 0.36]) T.toon(ctx, circ(fx + k * fw, jy - fh * 0.28, 5 * u * sc), P.metalShade, null, { line: line * 0.5 });
    if (burst > 0) {
      // 崩开的裂口：锯齿黑洞
      const rr = wk.rng(77); const hole = new Path2D(); const n = 14, hr = fh * 0.42 * wk.clamp(burst * 2);
      for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = hr * (i % 2 ? 0.55 : 1) * rr.range(0.8, 1.1); i ? hole.lineTo(fx + fw * 0.12 + Math.cos(a) * q * 1.3, jy + Math.sin(a) * q) : hole.moveTo(fx + fw * 0.12 + Math.cos(a) * q * 1.3, jy + Math.sin(a) * q); }
      hole.closePath();
      T.toon(ctx, hole, P.ink, null, { line });
    }
    // 阀门轮（右侧）
    const vx = fx + fw / 2 + w * 0.55, vr = w * 0.5;
    T.tube(ctx, [[fx + fw / 2, jy], [vx, jy]], 10 * u, P.metalShade, line * 0.7);
    ctx.save(); ctx.translate(vx, jy); ctx.rotate(0.3);
    const wheel = new Path2D(); wheel.arc(0, 0, vr, 0, TAU); wheel.arc(0, 0, vr * 0.7, 0, TAU, true);
    T.toon(ctx, wheel, P.orange, P.orangeShade, { ox: vr * 0.15, oy: vr * 0.15, line });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; T.tube(ctx, [[0, 0], [Math.cos(a) * vr * 0.72, Math.sin(a) * vr * 0.72]], 6 * u, P.orange, line * 0.5); }
    T.toon(ctx, circ(0, 0, vr * 0.2), P.orangeShade, null, { line: line * 0.6 });
    ctx.restore();
    // 小压力表（接头上方）：鼓起时指针打进红区
    const gx = x + dx * 0.4 + w * 0.95, gy = jy - w * 2.2, gr = w * 0.42;
    T.tube(ctx, [[x + w * 0.5 + dx * 0.4, gy + gr * 0.4], [gx, gy]], 8 * u, P.metalShade, line * 0.6);
    T.toon(ctx, circ(gx, gy, gr), P.white, '#CFD6E6', { ox: gr * 0.15, oy: gr * 0.15, line });
    ctx.save(); ctx.lineWidth = gr * 0.2; ctx.strokeStyle = P.pink; ctx.beginPath(); ctx.arc(gx, gy, gr * 0.65, -0.6, 0.2); ctx.stroke(); ctx.restore();
    const na = -2.4 + 2.4 * bulge + Math.sin((o.t ?? 0) * 40) * 0.08 * bulge;
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = line * 0.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * gr * 0.75, gy + Math.sin(na) * gr * 0.75); ctx.stroke(); ctx.restore();
    // 滴液：每 0.8 秒一滴，自由落体
    if ((o.drip ?? 0) > 0 && burst <= 0) {
      const t = o.t ?? 0, ph = (((t - (o.dripFrom ?? 0)) % 0.8) + 0.8) % 0.8, y0 = jy + fh * 0.45, g = (fl - y0) / (0.5 * 0.5);
      const dxp = fx + fw * 0.3;
      if (ph < 0.5) { const yy = y0 + g * ph * ph, rr = 9 * u; const d = new Path2D(); d.moveTo(dxp, yy - rr * 2.2); d.quadraticCurveTo(dxp + rr * 1.1, yy - rr * 0.2, dxp, yy + rr); d.quadraticCurveTo(dxp - rr * 1.1, yy - rr * 0.2, dxp, yy - rr * 2.2); T.toon(ctx, d, P.green, P.greenShade, { ox: rr * 0.4, line: line * 0.7 }); }
      else { const q = (ph - 0.5) / 0.3; ctx.save(); ctx.strokeStyle = P.green; ctx.lineWidth = 4 * u; ctx.globalAlpha = 1 - q; for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.arc(dxp + sgn * q * 22 * u, fl - q * 18 * u + q * q * 22 * u, 4 * u, 0, TAU); ctx.stroke(); } ctx.restore(); }
      const hang = wk.clamp(ph / 0.15) * (ph < 0.5 ? 0 : 1);
      T.toon(ctx, circ(dxp, y0 + 4 * u, (4 + 4 * hang) * u), P.green, null, { line: line * 0.6 });
    }
    return { joint: [fx + fw * 0.12, jy], top: [x, jy - fh / 2] };
  };

  // ---------- 角色 ----------

  /**
   * 工程师（原创）：大头、乱蓬蓬的紫发、额上一副护目镜、两只并在一起的大白圆眼加小黑点、橙色连体工装、工具腰带。
   * 局部坐标以两脚之间的地面为原点、身高 h；画面朝 +x（dir = -1 镜像朝左）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, dir?:number, line:number, look?:number[], blink?:number, wide?:number, mouth?:'smile'|'grin'|'talk'|'o'|'flat'|'wobble', talk?:number, brow?:number, handF?:number[], handB?:number[], fistF?:'open'|'thumb'|'fist', lean?:number, sweat?:number, wrench?:boolean}} o
   *   handF / handB：近侧（+x）/ 远侧手的位置，单位是身高（相对原点，y 向上为负）
   */
  T.engineer = function (ctx, o) {
    const h = o.h, dir = o.dir ?? 1, ln = o.line, wide = wk.clamp(o.wide ?? 0);
    const look = o.look || [0, 0], lx = look[0] * dir, ly = look[1];
    const X = (v) => v * h;
    ctx.save();
    ctx.translate(o.x, o.y); ctx.scale(dir, 1); ctx.rotate(o.lean ?? 0);
    const handF = o.handF || [0.15, -0.26], handB = o.handB || [-0.15, -0.26];
    const arm = (sh, hand, bend, front) => {
      const s0 = [X(sh[0]), X(sh[1])], hd = [X(hand[0]), X(hand[1])];
      const el = R.ik2(s0[0], s0[1], hd[0], hd[1], X(0.15), X(0.14), bend);
      T.tube(ctx, [s0, el, hd], X(0.068), front ? P.orange : P.orangeShade, ln);
      // 袖口
      const a = Math.atan2(hd[1] - el[1], hd[0] - el[0]), cx = hd[0] - Math.cos(a) * X(0.045), cy = hd[1] - Math.sin(a) * X(0.045);
      T.toon(ctx, circ(cx, cy, X(0.04)), P.orangeShade, null, { line: ln });
      return { el, hd };
    };
    const hand = (p, kind) => {
      const [hx, hy] = [X(p[0]), X(p[1])];
      if (kind === 'thumb') {
        T.toon(ctx, rrect(hx - X(0.045), hy - X(0.035), X(0.09), X(0.075), X(0.03)), P.skin, P.skinShade, { ox: X(0.012), oy: X(0.01), line: ln });
        T.toon(ctx, rrect(hx - X(0.03), hy - X(0.1), X(0.034), X(0.08), X(0.017)), P.skin, P.skinShade, { ox: X(0.008), line: ln });
        ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln * 0.6; for (const k of [0.005, 0.025]) { ctx.beginPath(); ctx.moveTo(hx + X(0.005), hy + X(k)); ctx.lineTo(hx + X(0.04), hy + X(k)); ctx.stroke(); } ctx.restore();
      } else if (kind === 'open') {
        T.toon(ctx, ell(hx, hy, X(0.05), X(0.04), 0), P.skin, P.skinShade, { ox: X(0.012), oy: X(0.01), line: ln });
        T.toon(ctx, ell(hx - X(0.03), hy - X(0.03), X(0.018), X(0.028), -0.5), P.skin, null, { line: ln });
      } else T.toon(ctx, circ(hx, hy, X(0.045)), P.skin, P.skinShade, { ox: X(0.012), oy: X(0.01), line: ln });
    };
    // 远侧手臂（在身体后）
    const b = arm([-0.1, -0.45], handB, 1, false);
    hand(handB, o.fistB || 'fist');
    // 腿与靴子
    for (const sx of [-1, 1]) {
      T.tube(ctx, [[X(sx * 0.065), X(-0.22)], [X(sx * 0.075), X(-0.05)]], X(0.08), sx < 0 ? P.orangeShade : P.orange, ln);
      T.toon(ctx, rrect(X(sx * 0.075 - 0.06), X(-0.065), X(0.15), X(0.07), X(0.03)), P.boot, P.ink, { ox: X(0.02), oy: X(0.012), line: ln });
    }
    // 身体
    const torso = new Path2D();
    torso.moveTo(X(-0.1), X(-0.48)); torso.quadraticCurveTo(X(-0.14), X(-0.46), X(-0.145), X(-0.36));
    torso.lineTo(X(-0.15), X(-0.24)); torso.quadraticCurveTo(X(-0.15), X(-0.17), X(0), X(-0.17)); torso.quadraticCurveTo(X(0.15), X(-0.17), X(0.15), X(-0.24));
    torso.lineTo(X(0.145), X(-0.36)); torso.quadraticCurveTo(X(0.14), X(-0.46), X(0.1), X(-0.48)); torso.closePath();
    T.toon(ctx, torso, P.orange, P.orangeShade, { ox: X(0.04), oy: X(0.02), line: ln });
    ctx.save(); ctx.clip(torso);
    ctx.fillStyle = P.boot; ctx.fillRect(X(-0.2), X(-0.3), X(0.4), X(0.045));
    ctx.restore();
    ctx.save(); ctx.lineWidth = ln; ctx.strokeStyle = P.ink; ctx.strokeRect(X(-0.15), X(-0.3), X(0.3), X(0.045));
    ctx.lineWidth = ln * 0.6; ctx.beginPath(); ctx.moveTo(X(0.02), X(-0.47)); ctx.lineTo(X(0.02), X(-0.3)); ctx.stroke(); ctx.restore();
    T.toon(ctx, rrect(X(0.0), X(-0.296), X(0.045), X(0.038), X(0.008)), P.cyan, P.cyanShade, { ox: X(0.01), line: ln * 0.7 });
    T.toon(ctx, rrect(X(-0.12), X(-0.29), X(0.05), X(0.06), X(0.01)), P.metal, P.metalShade, { ox: X(0.01), line: ln * 0.7 });
    T.toon(ctx, circ(X(0.08), X(-0.41), X(0.024)), P.cyan, P.cyanShade, { ox: X(0.008), oy: X(0.006), line: ln * 0.7 });
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln * 0.6; ctx.beginPath(); ctx.ellipse(X(0.08), X(-0.41), X(0.04), X(0.01), -0.3, 0, TAU); ctx.stroke(); ctx.restore();
    // 脖子、耳朵、头
    T.toon(ctx, rrect(X(-0.035), X(-0.53), X(0.07), X(0.07), X(0.02)), P.skin, P.skinShade, { ox: X(0.02), line: ln });
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.beginPath(); ctx.moveTo(X(-0.06), X(-0.48)); ctx.lineTo(X(0.02), X(-0.43)); ctx.lineTo(X(0.08), X(-0.485)); ctx.stroke(); ctx.restore();
    T.toon(ctx, circ(X(-0.155), X(-0.68), X(0.042)), P.skin, P.skinShade, { ox: X(0.01), oy: X(0.01), line: ln });
    const head = ell(X(0.01), X(-0.69), X(0.19), X(0.2));
    T.toon(ctx, head, P.skin, P.skinShade, { ox: X(0.045), oy: X(0.035), line: ln });
    // 鼻子
    T.toon(ctx, ell(X(0.19), X(-0.655), X(0.032), X(0.028)), P.skin, P.skinShade, { ox: X(0.008), oy: X(0.008), line: ln });
    // 头发：后脑一团、头顶几撮（受惊时竖起）
    const up = wide * 0.05, hair = new Path2D();
    hair.moveTo(X(-0.2), X(-0.62));
    hair.quadraticCurveTo(X(-0.24), X(-0.8), X(-0.17), X(-0.86));
    hair.lineTo(X(-0.21), X(-0.94 - up)); hair.lineTo(X(-0.11), X(-0.9));
    hair.lineTo(X(-0.1), X(-0.99 - up)); hair.lineTo(X(-0.02), X(-0.91));
    hair.lineTo(X(0.03), X(-1.0 - up)); hair.lineTo(X(0.08), X(-0.9));
    hair.lineTo(X(0.16), X(-0.95 - up)); hair.lineTo(X(0.15), X(-0.85));
    hair.quadraticCurveTo(X(0.05), X(-0.84), X(-0.06), X(-0.8));
    hair.quadraticCurveTo(X(-0.13), X(-0.76), X(-0.12), X(-0.66));
    hair.closePath();
    T.toon(ctx, hair, '#5A3790', P.hair, { ox: X(0.03), oy: X(0.025), line: ln });
    // 护目镜：头带 + 两片镜
    ctx.save(); ctx.clip(head); ctx.strokeStyle = P.boot; ctx.lineWidth = X(0.03); ctx.beginPath(); ctx.moveTo(X(-0.22), X(-0.78)); ctx.quadraticCurveTo(X(0.02), X(-0.86), X(0.22), X(-0.8)); ctx.stroke(); ctx.restore();
    for (const gx of [0.02, 0.12]) {
      T.toon(ctx, circ(X(gx), X(-0.835), X(0.043)), P.metal, P.metalShade, { ox: X(0.01), oy: X(0.01), line: ln });
      T.toon(ctx, circ(X(gx), X(-0.835), X(0.028)), P.cyan, P.cyanShade, { ox: X(0.008), oy: X(0.008), line: ln * 0.6 });
      ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(X(gx - 0.01), X(-0.845), X(0.008), 0, TAU); ctx.fill();
    }
    // 眼：两只并排大白圆 + 小黑点
    const er = X(0.062) * (1 + 0.28 * wide), eyes = [[0.035, -0.705], [0.14, -0.705]], bl = wk.clamp(o.blink ?? 0);
    eyes.forEach(([ex, ey]) => {
      const cx = X(ex), cy = X(ey) - wide * X(0.01);
      T.toon(ctx, circ(cx, cy, er), P.white, null, { line: ln });
      if (bl < 0.6) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(cx + lx * er * 0.45, cy + ly * er * 0.4, X(0.014) * (1 - 0.35 * wide), 0, TAU); ctx.fill(); }
      if (bl > 0) {
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, er, 0, TAU); ctx.clip();
        ctx.fillStyle = P.skin; ctx.fillRect(cx - er, cy - er, 2 * er, 2 * er * bl);
        ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.beginPath(); ctx.moveTo(cx - er, cy - er + 2 * er * bl); ctx.lineTo(cx + er, cy - er + 2 * er * bl); ctx.stroke();
        ctx.restore();
        ctx.save(); ctx.lineWidth = ln; ctx.strokeStyle = P.ink; ctx.beginPath(); ctx.arc(cx, cy, er, 0, TAU); ctx.stroke(); ctx.restore();
      }
    });
    // 眉毛
    const br = (o.brow ?? 0) * X(0.03) + wide * X(0.03);
    ctx.save(); ctx.strokeStyle = P.hair; ctx.lineWidth = X(0.018); ctx.lineCap = 'round';
    for (const [ex] of eyes) { ctx.beginPath(); ctx.moveTo(X(ex - 0.04), X(-0.785) - br); ctx.lineTo(X(ex + 0.035), X(-0.792) - br); ctx.stroke(); }
    ctx.restore();
    // 嘴
    const mx = X(0.105), my = X(-0.585), m = o.mouth || 'smile';
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (m === 'grin') {
      const p = new Path2D(); p.moveTo(mx - X(0.085), my - X(0.02)); p.lineTo(mx + X(0.085), my - X(0.03)); p.quadraticCurveTo(mx + X(0.06), my + X(0.07), mx - X(0.01), my + X(0.06)); p.quadraticCurveTo(mx - X(0.07), my + X(0.04), mx - X(0.085), my - X(0.02)); p.closePath();
      T.toon(ctx, p, P.white, null, { line: ln });
      ctx.beginPath(); ctx.moveTo(mx - X(0.08), my + X(0.005)); ctx.lineTo(mx + X(0.075), my - X(0.002)); ctx.stroke();
    } else if (m === 'talk' || m === 'o') {
      const k = m === 'o' ? 0.8 : wk.clamp(o.talk ?? 0.5), rx = m === 'o' ? X(0.028) : X(0.055), ry = X(0.012) + X(0.04) * k;
      const p = ell(mx, my + X(0.01), rx, ry);
      T.toon(ctx, p, P.mouth, null, { line: ln });
      if (k > 0.3 && m === 'talk') { ctx.save(); ctx.clip(p); ctx.fillStyle = P.pink; ctx.beginPath(); ctx.ellipse(mx + X(0.01), my + X(0.01) + ry, rx * 0.7, ry * 0.6, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    } else if (m === 'flat') { ctx.beginPath(); ctx.moveTo(mx - X(0.06), my); ctx.lineTo(mx + X(0.06), my - X(0.005)); ctx.stroke(); }
    else if (m === 'wobble') { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(mx - X(0.07) + i * X(0.023), my + (i % 2 ? X(0.012) : -X(0.008))); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(mx - X(0.07), my - X(0.01)); ctx.quadraticCurveTo(mx, my + X(0.05), mx + X(0.075), my - X(0.02)); ctx.stroke(); }
    ctx.restore();
    // 汗滴
    if ((o.sweat ?? 0) > 0) T.sweat(ctx, X(-0.13), X(-0.8) + (o.sweat) * X(0.08), X(0.03), ln);
    // 近侧手臂（在身体前）
    arm([0.1, -0.45], handF, -1, true);
    if (o.wrench) T.wrench(ctx, X(handF[0]), X(handF[1]), X(0.2), o.wrenchRot ?? -2.2, ln);
    hand(handF, o.fistF || 'fist');
    ctx.restore();
  };

  /** 扳手（道具）。 */
  T.wrench = function (ctx, x, y, len, rot, ln) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    T.toon(ctx, rrect(-len * 0.06, -len * 0.1, len * 0.12, len * 0.95, len * 0.05), P.metal, P.metalShade, { ox: len * 0.03, line: ln });
    const jaw = new Path2D(); jaw.arc(0, len * 0.92, len * 0.17, 0, TAU); jaw.rect(-len * 0.06, len * 0.92, len * 0.12, len * 0.3);
    ctx.save(); ctx.fillStyle = P.metal; ctx.beginPath(); ctx.arc(0, len * 0.92, len * 0.17, 0, TAU); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.stroke();
    ctx.fillStyle = P.wall; ctx.fillRect(-len * 0.06, len * 0.9, len * 0.12, len * 0.22); ctx.restore();
    ctx.restore();
  };

  /** 汗滴（青色水滴，带描边与高光）。 */
  T.sweat = function (ctx, x, y, r, ln) {
    const p = new Path2D(); p.moveTo(x, y - r * 2); p.quadraticCurveTo(x + r * 1.2, y, x, y + r); p.quadraticCurveTo(x - r * 1.2, y, x, y - r * 2);
    T.toon(ctx, p, P.cyan, P.cyanShade, { ox: r * 0.3, line: ln });
    ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, TAU); ctx.fill();
  };

  /**
   * 球球（原创外星小助手）：圆滚滚的淡紫身体、背上几块深紫斑、肚皮浅色、一根顶着橙色灯泡的天线、
   * 两只大白圆眼（wide 越大眼越大、瞳孔越小）、小短手、脚下一圈青色悬浮光。原点在身体中心。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, line:number, t:number, dir?:number, wide?:number, look?:number[], blink?:number, mouth?:'smile'|'o'|'wobble', point?:number, arms?:number, sweat?:number, squash?:number, flicker?:number}} o
   */
  T.buddy = function (ctx, o) {
    const r = o.r, ln = o.line, t = o.t, dir = o.dir ?? 1, wide = Math.max(0, o.wide ?? 0), sq = o.squash ?? 0;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(dir, 1);
    // 悬浮光
    const fl = 0.6 + 0.4 * Math.sin(Math.floor(t * 15) * 1.7);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = P.cyan; ctx.beginPath(); ctx.ellipse(0, r * 1.3, r * 0.7, r * 0.14, 0, 0, TAU); ctx.fill(); ctx.restore();
    for (const k of [-0.35, 0, 0.35]) { const p = new Path2D(); p.moveTo(k * r - r * 0.1, r * 0.95); p.lineTo(k * r, r * (1.15 + 0.12 * fl)); p.lineTo(k * r + r * 0.1, r * 0.95); p.closePath(); T.toon(ctx, p, P.cyan, null, { line: ln * 0.7 }); }
    // 天线
    const tip = [r * 0.38, -r * 1.55];
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r * 0.05, -r * 0.8); ctx.quadraticCurveTo(r * 0.05, -r * 1.35, tip[0], tip[1]); ctx.stroke(); ctx.restore();
    const glow = o.flicker !== undefined ? o.flicker : 0.6 + 0.4 * Math.sin(t * 3);
    ctx.save(); ctx.globalAlpha = 0.35 * glow; ctx.fillStyle = P.orange; ctx.beginPath(); ctx.arc(tip[0], tip[1], r * 0.32, 0, TAU); ctx.fill(); ctx.restore();
    T.toon(ctx, circ(tip[0], tip[1], r * 0.15), glow > 0.4 ? P.orange : P.orangeShade, P.orangeShade, { ox: r * 0.04, oy: r * 0.04, line: ln });
    // 小脚、小手
    for (const sx of [-1, 1]) T.toon(ctx, ell(sx * 0.42 * r, 0.92 * r, 0.2 * r, 0.12 * r), P.lilacShade, null, { line: ln });
    const armK = o.arms ?? 0;
    T.tube(ctx, [[-0.92 * r, 0.05 * r], [-1.18 * r, wk.lerp(0.35, -0.55, armK) * r]], 0.2 * r, P.lilacShade, ln);
    const pk = Math.max(o.point ?? 0, armK);
    T.tube(ctx, [[0.92 * r, 0.05 * r], [wk.lerp(1.15, 1.42, pk) * r, wk.lerp(0.35, -0.4, pk) * r]], 0.2 * r, P.lilac, ln);
    // 身体
    const body = ell(0, 0, r * (1 + 0.05 * sq), r * (1 - 0.05 * sq));
    T.toon(ctx, body, P.lilac, P.lilacShade, { ox: r * 0.22, oy: r * 0.18, line: 0 });
    ctx.save(); ctx.clip(body);
    ctx.fillStyle = P.belly; ctx.beginPath(); ctx.ellipse(-0.05 * r, 0.48 * r, 0.6 * r, 0.42 * r, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.purple; [[-0.6, -0.55, 0.14], [-0.35, -0.78, 0.09], [-0.82, -0.2, 0.08]].forEach(([a, b, c]) => { ctx.beginPath(); ctx.arc(a * r, b * r, c * r, 0, TAU); ctx.fill(); });
    ctx.restore();
    ctx.save(); ctx.lineWidth = ln; ctx.strokeStyle = P.ink; ctx.stroke(body); ctx.restore();
    // 腮红
    ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = P.pink; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 0.62 * r, 0.22 * r, 0.14 * r, 0.08 * r, 0, 0, TAU); ctx.fill(); } ctx.restore();
    // 眼
    const er = 0.29 * r * (1 + 0.95 * wide), ey = -0.14 * r - 0.12 * r * wide, gap = 0.33 * r * (1 + 0.45 * wide), look = o.look || [0.4, 0], bl = wk.clamp(o.blink ?? 0);
    for (const sx of [-1, 1]) {
      const cx = sx * gap + 0.06 * r, cy = ey;
      T.toon(ctx, circ(cx, cy, er), P.white, null, { line: ln });
      if (bl < 0.6) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(cx + look[0] * er * 0.4 / (1 + wide), cy + look[1] * er * 0.35 / (1 + wide), 0.07 * r * Math.max(0.35, 1 - 0.35 * wide), 0, TAU); ctx.fill(); }
      if (bl > 0) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, er, 0, TAU); ctx.clip(); ctx.fillStyle = P.lilac; ctx.fillRect(cx - er, cy - er, 2 * er, 2 * er * bl); ctx.restore(); ctx.save(); ctx.lineWidth = ln; ctx.strokeStyle = P.ink; ctx.beginPath(); ctx.arc(cx, cy, er, 0, TAU); ctx.stroke(); ctx.restore(); }
    }
    // 嘴
    const m = o.mouth || 'smile', my = 0.42 * r + 0.05 * r * wide;
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.lineCap = 'round';
    if (m === 'o') T.toon(ctx, ell(0.06 * r, my, 0.09 * r, 0.12 * r), P.mouth, null, { line: ln });
    else if (m === 'wobble') { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(-0.16 * r + i * 0.063 * r, my + (i % 2 ? 0.04 : -0.03) * r); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(0.06 * r, my - 0.12 * r, 0.14 * r, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
    ctx.restore();
    if ((o.sweat ?? 0) > 0) T.sweat(ctx, -0.95 * r, -0.65 * r + o.sweat * 0.25 * r, 0.11 * r, ln);
    ctx.restore();
  };

  // ---------- 泡泡 ----------

  const BUB = [P.cyan, P.pink, P.orange, P.green, P.lilac];
  const BUBS = { [P.cyan]: P.cyanShade, [P.pink]: P.pinkShade, [P.orange]: P.orangeShade, [P.green]: P.greenShade, [P.lilac]: P.lilacShade };
  /** 一组彩色泡泡：平涂 + 硬阴影 + 黑描边 + 白高光。list: [{x, y, r, c}] */
  T.bubbles = function (ctx, list, line) {
    for (const b of list) {
      if (b.r <= 0.5) continue;
      T.toon(ctx, circ(b.x, b.y, b.r), b.c, BUBS[b.c], { ox: b.r * 0.22, oy: b.r * 0.22, line });
      ctx.fillStyle = P.white; ctx.beginPath(); ctx.ellipse(b.x - b.r * 0.38, b.y - b.r * 0.4, b.r * 0.2, b.r * 0.12, -0.7, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.08, b.y - b.r * 0.6, b.r * 0.06, 0, TAU); ctx.fill();
    }
  };

  /**
   * 喷泡泡：从接头喷进屋里的一股（屋内），和从舷窗下方涌上来、把窗外填满的一大片（窗外）。
   * τ 为喷发后的秒数（定格时传定格时刻的 τ），纯函数。
   * @returns {{inside: object[], outside: object[]}}
   */
  T.burst = function (L, tau) {
    const u = L.u, S = L.eng.h / (540 * u), inside = [], outside = [];
    if (tau <= 0) return { inside, outside };
    const [jx, jy] = [L.pipe.x + L.pipe.w * 0.2, L.pipe.jy];
    for (let i = 0; i < 34; i++) {
      const r = wk.rng(900 + i), born = i * 0.045, a = r.range(-Math.PI * 0.95, -Math.PI * 0.35), sp = r.range(500, 1100) * u * S, q = tau - born;
      if (q <= 0) continue;
      const d = (1 - Math.exp(-q / 0.35)) * 0.35;
      inside.push({ x: jx + Math.cos(a) * sp * d + Math.sin(q * 2 + i) * 14 * u * S, y: jy + Math.sin(a) * sp * d - q * 55 * u * S, r: r.range(14, 40) * u * S * wk.clamp(q / 0.18), c: BUB[i % 5] });
    }
    // 窗外：圆内的抖动网格，按从下到上的顺序涌上来
    const { x, y, r } = L.port, rr = wk.rng(321), cell = r * 0.25, pts = [];
    for (let gy = -5; gy <= 5; gy++) for (let gx = -5; gx <= 5; gx++) {
      const px = x + (gx + (gy % 2 ? 0.5 : 0)) * cell + rr.range(-0.2, 0.2) * cell, py = y + gy * cell * 0.88 + rr.range(-0.2, 0.2) * cell;
      if (Math.hypot(px - x, py - y) < r * 1.05) pts.push({ px, py, br: rr.range(0.55, 0.85) * cell, c: BUB[(gx * 3 + gy * 7 + 50) % 5] });
    }
    pts.sort((a, b) => b.py - a.py);
    pts.forEach((p, i) => {
      const at = 0.15 + (i / pts.length) * 1.3, k = wk.ease.cubicOut(wk.clamp((tau - at) / 0.55));
      if (k <= 0) return;
      outside.push({ x: p.px + Math.sin(tau * 1.5 + i) * 3 * u * k, y: wk.lerp(y + r * 1.4, p.py, k), r: p.br * (0.4 + 0.6 * k), c: p.c });
    });
    return { inside, outside };
  };

  // ---------- 屏幕空间：对白气泡、惊叹号、片尾卡 ----------

  /**
   * 漫画对白气泡（屏幕坐标）：白底黑边圆角框 + 尖尾，k 0→1 快速弹出（不回弹）。
   * @param {{x:number, y:number, text:string, size:number, side?:number, k?:number, u:number, lift?:number}} o
   *   (x, y) 是尾尖；side 1 框在尾尖右上、-1 左上；lift 框底离尾尖的高度
   */
  T.balloon = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, side = o.side ?? 1, sz = o.size;
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(sz), '900');
    const lines = String(o.text).split('\n'), tw = Math.max(...lines.map((l) => ctx.measureText(l).width)), bw = tw + sz * 1.3, bh = lines.length * sz * 1.25 + sz * 0.9;
    const lift = o.lift ?? 60 * u, bx = o.x + side * 30 * u - (side < 0 ? bw : 0), by = o.y - lift - bh;
    const e = 0.7 + 0.3 * wk.ease.expoOut(k);
    ctx.translate(o.x, o.y); ctx.scale(e, e); ctx.translate(-o.x, -o.y);
    ctx.globalAlpha = wk.clamp(k * 3);
    const p = new Path2D(); p.roundRect(bx, by, bw, bh, Math.min(bh / 2, 40 * u));
    const tail = new Path2D(); const tx = bx + (side > 0 ? bw * 0.18 : bw * 0.82);
    tail.moveTo(tx - 22 * u, by + bh - 4 * u); tail.lineTo(o.x, o.y); tail.lineTo(tx + 22 * u, by + bh - 4 * u); tail.closePath();
    ctx.fillStyle = P.ink; ctx.translate(7 * u, 7 * u); ctx.fill(p); ctx.fill(tail); ctx.translate(-7 * u, -7 * u);
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink; ctx.lineWidth = 4.5 * u; ctx.lineJoin = 'round';
    ctx.stroke(p); ctx.stroke(tail); ctx.fill(p); ctx.fill(tail);
    ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + sz * 0.45 + sz * 1.25 * (i + 0.5) + sz * 0.04));
    ctx.restore();
  };

  /** 惊叹号 / 问号小标（反应镜头里在头顶一闪）：橙色粗字黑描边。 */
  T.mark = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0.12); const e = 0.6 + 0.4 * wk.ease.expoOut(k); ctx.scale(e, e);
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = o.size * 0.16; ctx.strokeStyle = P.ink; ctx.strokeText(o.text, 0, 0);
    ctx.fillStyle = o.color || P.orange; ctx.fillText(o.text, 0, 0);
    ctx.restore();
  };

  /** 片尾卡（屏幕坐标）：橙色圆角牌子、黑色实心投影、白色粗字，k 弹出。 */
  T.card = function (ctx, s, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = s.u, sz = o.size ?? 64 * u;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', Math.round(sz), '900');
    const w = ctx.measureText(o.text).width + sz * 1.2, h = sz * 1.7, e = 0.6 + 0.4 * wk.ease.expoOut(k);
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.05); ctx.scale(e, e); ctx.globalAlpha = wk.clamp(k * 3);
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.roundRect(-w / 2 + 10 * u, -h / 2 + 10 * u, w, h, 22 * u); ctx.fill();
    ctx.fillStyle = P.orange; ctx.strokeStyle = P.ink; ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 22 * u); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.14; ctx.strokeStyle = P.ink; ctx.strokeText(o.text, 0, sz * 0.04);
    ctx.fillStyle = P.white; ctx.fillText(o.text, 0, sz * 0.04);
    if (o.sub) { ctx.font = wk.font('JetBrains Mono', Math.round(sz * 0.34), '700'); ctx.fillStyle = P.ink; ctx.fillText(o.sub, 0, h / 2 + sz * 0.45); }
    ctx.restore();
  };

  /** 收尾：四角轻压暗（冷紫），让画面中心更亮。 */
  T.finish = function (ctx, s) {
    const g = ctx.createRadialGradient(s.W / 2, s.H / 2, Math.min(s.W, s.H) * 0.45, s.W / 2, s.H / 2, Math.hypot(s.W, s.H) * 0.6);
    g.addColorStop(0, 'rgba(13,10,38,0)'); g.addColorStop(1, 'rgba(13,10,38,0.32)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };
})();
