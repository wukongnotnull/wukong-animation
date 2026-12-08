/* 城市交响曲 · 风格积木 —— 挂在 wk.citysym 下。依赖 wk.c2d、wk.post（film-post）。
 * 早期先锋纪录片式的节奏蒙太奇：黑白（略带褐色）胶片、颗粒与轻闪烁；城市的机械节律——
 * 齿轮、车轮与连杆、传送带与冲压、行人的脚步、百叶窗、钟面、烟囱、桥梁钢架与车流。
 * 画面内的重复运动按节拍走（拍点上动一下、停一下），多格分屏、对称、强透视、叠印。
 * 没有叙事和字幕卡；所有动态都是全片时间的纯函数。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = (wk.citysym = {});
  const TAU = Math.PI * 2;

  /** 灰阶（STYLE.md「2. 色彩」） */
  C.palette = { black: '#0D0D0C', coal: '#232321', iron: '#3C3C39', steel: '#6A6A66', concrete: '#9A9A94', haze: '#C4C4BC', paper: '#E6E4DA', light: '#F6F3E8' };
  const P = C.palette;
  const gray = (v, a = 1) => `rgba(${v},${v},${v - 4},${a})`;
  const noises = {}, skylines = {};
  const noise = (seed) => (noises[seed] = noises[seed] || wk.noise(seed));

  /**
   * 节拍步进：拍点上用 dur 拍的时间走完一步、其余时间停住。返回「已走的步数（含当前步的缓动小数）」。
   * @param {number} gt 全片时间（秒）
   * @param {{bpm:number, offset?:number, dur?:number, every?:number}} o offset 首拍时刻；dur 每步占一拍的比例；every 每几拍走一步
   * @returns {number}
   */
  C.step = function (gt, o) {
    const every = o.every ?? 1, b = ((gt - (o.offset ?? 0)) * o.bpm) / 60 / every;
    if (b <= 0) return 0;
    const n = Math.floor(b), f = b - n;
    return n + wk.ease.cubicInOut(wk.clamp(f / (o.dur ?? 0.35)));
  };

  /** 拍点脉冲：拍点处为 1、随后按 decay 拍衰减到 0（用于冲压、灯亮等瞬间动作的幅度）。 */
  C.pulse = function (gt, o) {
    const b = ((gt - (o.offset ?? 0)) * o.bpm) / 60 / (o.every ?? 1);
    if (b < 0) return 0;
    return Math.exp(-(b - Math.floor(b)) / (o.decay ?? 0.25));
  };

  /**
   * 齿轮：梯形齿、轮缘、镂空辐板、轮毂与螺栓；金属渐变受光在左上。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, teeth:number, angle:number, tone?:number, holes?:number}} o r 节圆半径；tone 灰度 0..255
   */
  C.gear = function (ctx, o) {
    const { x, y, r, teeth } = o, tone = o.tone ?? 120, td = r * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.arc(r * 0.05, r * 0.07, r + td, 0, TAU); ctx.fill();
    ctx.rotate(o.angle);
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * TAU, w = TAU / teeth;
      ctx.lineTo(Math.cos(a - w * 0.5) * (r - td), Math.sin(a - w * 0.5) * (r - td));
      ctx.lineTo(Math.cos(a - w * 0.22) * (r + td), Math.sin(a - w * 0.22) * (r + td));
      ctx.lineTo(Math.cos(a + w * 0.22) * (r + td), Math.sin(a + w * 0.22) * (r + td));
      ctx.lineTo(Math.cos(a + w * 0.5) * (r - td), Math.sin(a + w * 0.5) * (r - td));
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, gray(Math.min(240, tone + 70))); g.addColorStop(0.5, gray(tone)); g.addColorStop(1, gray(Math.max(10, tone - 60)));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = gray(Math.max(0, tone - 80), 0.8); ctx.lineWidth = r * 0.015; ctx.stroke();
    // 轮缘与辐板镂空
    ctx.strokeStyle = gray(Math.max(0, tone - 50), 0.9); ctx.lineWidth = r * 0.05;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, TAU); ctx.stroke();
    const holes = o.holes ?? 5;
    ctx.fillStyle = P.black;
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * TAU;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, a + 0.18, a + TAU / holes - 0.18);
      ctx.arc(0, 0, r * 0.3, a + TAU / holes - 0.38, a + 0.38, true);
      ctx.closePath(); ctx.fill();
    }
    // 轮毂与螺栓
    const hg = ctx.createRadialGradient(-r * 0.08, -r * 0.08, 0, 0, 0, r * 0.24);
    hg.addColorStop(0, gray(Math.min(250, tone + 90))); hg.addColorStop(1, gray(Math.max(0, tone - 40)));
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = P.coal;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, r * 0.025, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.05, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /**
   * 机车车轮与连杆：辐条轮、配重块、曲柄销、水平连杆与活塞，下方钢轨与枕木（枕木随 travel 后退）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, angle:number, travel?:number, w:number}} o (x, y) 轮心；w 画格宽（钢轨长度）
   */
  C.wheel = function (ctx, o) {
    const { x, y, r, angle } = o;
    ctx.save();
    // 钢轨与枕木
    const ry = y + r;
    ctx.fillStyle = P.coal;
    const sp = r * 0.7, off = (((o.travel ?? angle * r) % sp) + sp) % sp;
    for (let sx = -off - sp; sx < o.w + sp; sx += sp) ctx.fillRect(x - o.w / 2 + sx, ry + r * 0.06, r * 0.34, r * 0.16);
    ctx.fillStyle = P.concrete; ctx.fillRect(x - o.w, ry - r * 0.02, o.w * 2, r * 0.08);
    // 两个轮子
    for (const dx of [-1.15, 1.15]) {
      const cx = x + dx * r;
      ctx.save(); ctx.translate(cx, y); ctx.rotate(angle);
      ctx.fillStyle = P.iron; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.fillStyle = P.black; ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, TAU); ctx.fill();
      ctx.strokeStyle = P.steel; ctx.lineWidth = r * 0.07;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16); ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); ctx.stroke(); }
      ctx.fillStyle = P.iron; ctx.beginPath(); ctx.arc(0, 0, r * 0.86, -0.7, 0.7); ctx.arc(0, 0, r * 0.45, 0.7, -0.7, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.concrete; ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 连杆：两个曲柄销之间的水平杆，再连到左侧活塞
    const px = Math.cos(angle + Math.PI) * r * 0.55, py = Math.sin(angle + Math.PI) * r * 0.55;
    const a1 = [x - 1.15 * r + px, y + py], a2 = [x + 1.15 * r + px, y + py];
    ctx.strokeStyle = P.haze; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...a1); ctx.lineTo(...a2); ctx.stroke();
    const pist = [x - 2.9 * r, y - r * 0.1];
    ctx.strokeStyle = P.concrete; ctx.lineWidth = r * 0.09;
    ctx.beginPath(); ctx.moveTo(...a1); ctx.lineTo(pist[0] + r * 0.6 + px * 0.6, pist[1]); ctx.stroke();
    // 机车车架横梁与汽缸（带螺栓）
    ctx.fillStyle = P.coal; ctx.fillRect(pist[0] - r * 0.7, y - r * 1.25, o.w * 2, r * 0.28);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let k = 0; k < 16; k++) { ctx.beginPath(); ctx.arc(pist[0] - r * 0.5 + k * r * 0.45, y - r * 1.11, r * 0.035, 0, TAU); ctx.fill(); }
    ctx.fillStyle = P.coal; ctx.fillRect(pist[0] - r * 0.3, y - r * 1.0, r * 0.5, r * 0.6);
    ctx.fillStyle = P.iron; ctx.beginPath(); ctx.roundRect(pist[0] - r * 0.75, pist[1] - r * 0.42, r * 1.4, r * 0.84, r * 0.12); ctx.fill();
    ctx.fillStyle = P.steel; ctx.fillRect(pist[0] - r * 0.75, pist[1] - r * 0.42, r * 1.4, r * 0.1);
    ctx.fillStyle = P.concrete;
    for (const [bx, by] of [[-0.6, -0.25], [0.5, -0.25], [-0.6, 0.3], [0.5, 0.3]]) { ctx.beginPath(); ctx.arc(pist[0] + bx * r, pist[1] + by * r, r * 0.05, 0, TAU); ctx.fill(); }
    for (const p of [a1, a2]) { ctx.fillStyle = P.light; ctx.beginPath(); ctx.arc(p[0], p[1], r * 0.07, 0, TAU); ctx.fill(); }
    ctx.restore();
  };

  /**
   * 行人的脚步：低机位只拍到膝盖以下——裤腿与皮鞋在石板人行道上交错走过，影子落在脚下。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, t:number, n?:number, seed?:number}} o 画在矩形 (x,y,w,h) 内；t 全片时间
   */
  C.feet = function (ctx, o) {
    const { x, y, w, h, t } = o, ground = y + h * 0.82, r = wk.rng(o.seed ?? 4);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#585854'); g.addColorStop(0.75, '#8E8E88'); g.addColorStop(1, '#6A6A65');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    // 墙根与石板缝
    ctx.fillStyle = '#3A3A37'; ctx.fillRect(x, y, w, h * 0.12);
    ctx.strokeStyle = 'rgba(20,20,18,0.45)'; ctx.lineWidth = 2 * (h / 500);
    ctx.beginPath(); ctx.moveTo(x, ground + h * 0.05); ctx.lineTo(x + w, ground + h * 0.05); ctx.stroke();
    for (let k = 0; k < 9; k++) { const sx = x + (k * w) / 8; ctx.beginPath(); ctx.moveTo(sx, ground - h * 0.25); ctx.lineTo(sx - w * 0.04, y + h); ctx.stroke(); }
    const n = o.n ?? 5;
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? -1 : 1, sp = r.range(0.16, 0.24) * w, ph0 = r(), cad = sp / (h * 0.36);
      const span = w + h * 0.8, px = x - h * 0.4 + ((((ph0 * span + dir * t * sp) % span) + span) % span);
      const lane = ground - (i % 3) * h * 0.04, sc = 1 - (i % 3) * 0.08, tone = 30 + (i * 37) % 70;
      const gait = t * cad * TAU * 0.5 + ph0 * TAU;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(px, lane + h * 0.015, h * 0.2 * sc, h * 0.025, 0, 0, TAU); ctx.fill();
      for (const k of [0, Math.PI]) {
        const sw = Math.sin(gait + k), lift = Math.max(0, Math.cos(gait + k)) * h * 0.05;
        const fx = px + dir * sw * h * 0.14 * sc, hipx = px, hipy = y - h * 0.05;
        ctx.strokeStyle = gray(tone); ctx.lineWidth = h * 0.11 * sc; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(hipx + dir * sw * h * 0.02, hipy); ctx.quadraticCurveTo(hipx + dir * sw * h * 0.1, lane - h * 0.35, fx, lane - h * 0.06 - lift); ctx.stroke();
        // 鞋
        ctx.fillStyle = P.black;
        ctx.save(); ctx.translate(fx, lane - lift); ctx.scale(dir, 1); ctx.rotate(-Math.max(0, sw) * 0.25);
        ctx.beginPath(); ctx.moveTo(-h * 0.06, 0); ctx.lineTo(h * 0.13, 0); ctx.quadraticCurveTo(h * 0.15, -h * 0.05, h * 0.06, -h * 0.07); ctx.lineTo(-h * 0.06, -h * 0.08); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, -h * 0.065, h * 0.08, h * 0.012);
        ctx.restore();
      }
    }
    ctx.restore();
  };

  /**
   * 传送带与冲压机：滚筒带着货箱按拍向右走一格，冲压头在拍点落下。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, step:number, press:number}} o step 已走的格数（含缓动小数，用 C.step）；press 冲压头下落量 0..1
   */
  C.belt = function (ctx, o) {
    const { x, y, w, h } = o, by = y + h * 0.66, cell = w / 5;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#2E2E2C'); g.addColorStop(1, '#4A4A46');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    // 背景的厂房窗格
    ctx.fillStyle = 'rgba(220,218,205,0.12)';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) ctx.fillRect(x + w * (0.04 + i * 0.165), y + h * (0.06 + j * 0.14), w * 0.13, h * 0.11);
    // 传送带
    ctx.fillStyle = P.coal; ctx.fillRect(x, by, w, h * 0.06);
    ctx.fillStyle = P.iron; ctx.fillRect(x, by + h * 0.06, w, h * 0.12);
    const rr = h * 0.05, rot = o.step * (cell / rr);
    for (let i = 0; i < 10; i++) {
      const cx = x + (i + 0.5) * (w / 10), cy = by + h * 0.12;
      ctx.fillStyle = P.steel; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.fill();
      ctx.strokeStyle = P.coal; ctx.lineWidth = rr * 0.25;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(rot) * rr, cy + Math.sin(rot) * rr); ctx.lineTo(cx - Math.cos(rot) * rr, cy - Math.sin(rot) * rr); ctx.stroke();
    }
    // 带面上的刻痕随步进
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2;
    const off = (o.step * cell) % (cell / 2);
    for (let sx = x - cell + off; sx < x + w; sx += cell / 2) { ctx.beginPath(); ctx.moveTo(sx, by); ctx.lineTo(sx, by + h * 0.06); ctx.stroke(); }
    // 货箱：一格一个，按步进右移，冲压后带一道压痕
    const base = Math.floor(o.step), fr = o.step - base;
    for (let i = -1; i < 6; i++) {
      const bx = x + (i + fr) * cell + cell * 0.2, bw = cell * 0.6, bh = h * 0.2;
      const stamped = i + fr > 2.5;
      ctx.fillStyle = '#B2B0A6'; ctx.fillRect(bx, by - bh, bw, bh);
      ctx.fillStyle = '#7E7C74'; ctx.fillRect(bx + bw * 0.85, by - bh, bw * 0.15, bh);
      ctx.strokeStyle = '#4A4944'; ctx.lineWidth = 2; ctx.strokeRect(bx, by - bh, bw, bh);
      if (stamped) { ctx.fillStyle = P.coal; ctx.beginPath(); ctx.arc(bx + bw * 0.45, by - bh * 0.5, bh * 0.22, 0, TAU); ctx.fill(); ctx.fillStyle = '#B2B0A6'; ctx.beginPath(); ctx.arc(bx + bw * 0.45, by - bh * 0.5, bh * 0.12, 0, TAU); ctx.fill(); }
    }
    // 冲压机：机架、导柱、冲头
    const px = x + 2.5 * cell + cell * 0.5, top = y + h * 0.08, drop = o.press;
    ctx.fillStyle = P.iron; ctx.fillRect(px - cell * 0.75, top, cell * 1.5, h * 0.12);
    ctx.fillStyle = P.steel; ctx.fillRect(px - cell * 0.6, top + h * 0.12, cell * 0.08, h * 0.32); ctx.fillRect(px + cell * 0.52, top + h * 0.12, cell * 0.08, h * 0.32);
    const ram = top + h * 0.12 + drop * h * 0.2;
    ctx.fillStyle = P.concrete; ctx.fillRect(px - cell * 0.08, top + h * 0.12, cell * 0.16, ram - top - h * 0.12);
    ctx.fillStyle = P.haze; ctx.fillRect(px - cell * 0.4, ram, cell * 0.8, h * 0.12);
    ctx.fillStyle = P.coal; ctx.fillRect(px - cell * 0.4, ram + h * 0.1, cell * 0.8, h * 0.02);
    ctx.restore();
  };

  /**
   * 清晨的街：一点透视的长街，两侧楼面的窗格，窗里的卷帘按 open(i) 升起；电车轨道汇向灭点，街灯，晨光斜照。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{open:(i:number)=>number, light?:number, lamps?:number, zoom?:number}} o open 第 i 扇窗卷帘升起 0..1；light 天光 0..1；lamps 街灯亮度 0..1；zoom 沿街推进
   */
  C.street = function (ctx, s, o) {
    const W = s.W, H = s.H, u = s.u, vx = W / 2, vy = 0.44 * H, light = o.light ?? 1;
    ctx.save();
    ctx.translate(vx, vy); ctx.scale(o.zoom ?? 1, o.zoom ?? 1); ctx.translate(-vx, -vy);
    const sky = ctx.createLinearGradient(0, 0, 0, vy);
    sky.addColorStop(0, gray(Math.round(90 + 110 * light))); sky.addColorStop(1, gray(Math.round(120 + 120 * light)));
    ctx.fillStyle = sky; ctx.fillRect(-W, -H, 3 * W, vy + H);
    const road = ctx.createLinearGradient(0, vy, 0, H * 1.3);
    road.addColorStop(0, gray(Math.round(80 + 60 * light))); road.addColorStop(1, gray(Math.round(30 + 40 * light)));
    ctx.fillStyle = road; ctx.fillRect(-W, vy, 3 * W, H);
    // 远处的楼群剪影
    const far = wk.c2d.cached(`city-far:${W}x${H}`, W, H, (c) => {
      const r = wk.rng(9);
      c.fillStyle = 'rgba(40,40,38,0.55)';
      for (let i = 0; i < 18; i++) { const bw = r.range(0.01, 0.025) * W, bh = r.range(0.03, 0.12) * H, bx = vx + r.range(-0.12, 0.12) * W; c.fillRect(bx - bw / 2, vy - bh, bw, bh); }
    });
    ctx.drawImage(far, 0, 0);
    // 电车轨道
    ctx.strokeStyle = gray(Math.round(150 + 80 * light), 0.7); ctx.lineWidth = 3 * u;
    for (const k of [-0.16, -0.06, 0.06, 0.16]) { ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + k * 2.6 * W, H * 1.3); ctx.stroke(); }
    ctx.strokeStyle = gray(60, 0.4); ctx.lineWidth = 2 * u;
    for (let i = 1; i < 14; i++) { const q = Math.pow(i / 14, 2.2), yy = vy + (H * 1.3 - vy) * q, hw = 0.16 * 2.6 * W * q * 1.2; ctx.beginPath(); ctx.moveTo(vx - hw, yy); ctx.lineTo(vx + hw, yy); ctx.stroke(); }
    // 两侧楼面：每侧 5 层 × 9 列窗，透视插值
    let idx = 0;
    for (const side of [-1, 1]) {
      const near = side * 0.62 * W, top = -0.25 * H, bottom = 1.18 * H;
      const wallTone = side < 0 ? Math.round(70 + 70 * light) : Math.round(100 + 100 * light);
      ctx.fillStyle = gray(wallTone);
      ctx.beginPath(); ctx.moveTo(vx + near, top); ctx.lineTo(vx + side * 0.012 * W, vy - 0.11 * H); ctx.lineTo(vx + side * 0.012 * W, vy + 0.02 * H); ctx.lineTo(vx + near, bottom); ctx.lineTo(vx + side * 2 * W, bottom); ctx.lineTo(vx + side * 2 * W, top); ctx.closePath(); ctx.fill();
      const P2 = (q, v) => { // q 沿街深度 0 近 1 远（非线性），v 墙面高度 0 底 1 顶
        const d = Math.pow(q, 0.55), xx = vx + wk.lerp(near, side * 0.012 * W, d);
        const yt = wk.lerp(top, vy - 0.11 * H, d), yb = wk.lerp(bottom, vy + 0.02 * H, d);
        return [xx, wk.lerp(yb, yt, v)];
      };
      // 檐口与层线
      ctx.strokeStyle = gray(Math.max(0, wallTone - 40), 0.8); ctx.lineWidth = 2 * u;
      for (const v of [0.18, 0.35, 0.52, 0.69, 0.86]) { ctx.beginPath(); ctx.moveTo(...P2(0, v)); ctx.lineTo(...P2(1, v)); ctx.stroke(); }
      for (let c = 0; c < 9; c++) {
        const q0 = c / 9 + 0.02, q1 = (c + 0.55) / 9;
        for (let f = 0; f < 4; f++) {
          const v0 = 0.22 + f * 0.17, v1 = v0 + 0.1;
          const a = P2(q0, v0), b = P2(q1, v0), cc = P2(q1, v1), d = P2(q0, v1);
          const op = wk.clamp(o.open(idx++));
          ctx.fillStyle = P.black;
          ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...cc); ctx.lineTo(...d); ctx.closePath(); ctx.fill();
          // 卷帘：从窗顶垂到 (1-op) 处，带横条纹
          const lerp2 = (p, q, k) => [wk.lerp(p[0], q[0], k), wk.lerp(p[1], q[1], k)];
          const hb = 1 - op, e1 = lerp2(d, a, hb), e2 = lerp2(cc, b, hb);
          ctx.fillStyle = gray(Math.round(150 + 70 * light));
          ctx.beginPath(); ctx.moveTo(...d); ctx.lineTo(...cc); ctx.lineTo(...e2); ctx.lineTo(...e1); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = gray(90, 0.5); ctx.lineWidth = 1;
          for (let k = 1; k < 6; k++) { const kk = (k / 6) * hb; const p1 = lerp2(d, a, kk), p2 = lerp2(cc, b, kk); ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke(); }
        }
      }
    }
    // 街灯：两排灯杆，灯光随 lamps 熄灭
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const q = Math.pow(i / 6, 0.55) * 0.95 + 0.02, xx = vx + side * wk.lerp(0.42 * W, 0.02 * W, q), yb = wk.lerp(1.12 * H, vy + 0.012 * H, q), hh = wk.lerp(0.95 * H, 0.06 * H, q);
      ctx.strokeStyle = P.coal; ctx.lineWidth = Math.max(1.5, wk.lerp(10, 1.5, q) * u);
      ctx.beginPath(); ctx.moveTo(xx, yb); ctx.lineTo(xx, yb - hh); ctx.lineTo(xx - side * hh * 0.08, yb - hh); ctx.stroke();
      const lp = o.lamps ?? 0;
      if (lp > 0) {
        const lx = xx - side * hh * 0.08, ly = yb - hh, R = hh * 0.12;
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, R);
        g.addColorStop(0, `rgba(255,252,236,${0.9 * lp})`); g.addColorStop(1, 'rgba(255,252,236,0)');
        ctx.fillStyle = g; ctx.fillRect(lx - R, ly - R, 2 * R, 2 * R);
      }
    }
    ctx.restore();
    // 晨光：从右上斜照下来的几道光柱
    if (light > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const x0 = W * (0.55 + i * 0.12);
        const g = ctx.createLinearGradient(x0, 0, x0 - 0.35 * W, H);
        g.addColorStop(0, `rgba(255,250,230,${0.12 * (light - 0.2)})`); g.addColorStop(1, 'rgba(255,250,230,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 0.05 * W, 0); ctx.lineTo(x0 - 0.3 * W, H); ctx.lineTo(x0 - 0.4 * W, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  };

  /**
   * 钟面（大）：石框、奶白表盘、罗马式粗细刻度与数字位短线、时针分针与秒针。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, hours:number}} o hours 时刻（小时，可带小数，如 14.5）
   */
  C.clock = function (ctx, o) {
    const { x, y, r } = o;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = P.iron; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = P.steel; ctx.lineWidth = r * 0.03;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.06, 0, TAU); ctx.stroke();
    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 0, 0, 0, r);
    g.addColorStop(0, P.light); g.addColorStop(1, '#BDBAAE');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = P.black;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU, big = i % 5 === 0;
      ctx.lineWidth = big ? r * 0.035 : r * 0.008;
      ctx.beginPath(); ctx.moveTo(Math.sin(a) * r * (big ? 0.78 : 0.88), -Math.cos(a) * r * (big ? 0.78 : 0.88)); ctx.lineTo(Math.sin(a) * r * 0.95, -Math.cos(a) * r * 0.95); ctx.stroke();
    }
    ctx.lineWidth = r * 0.012;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, TAU); ctx.stroke();
    const h = o.hours, am = ((h % 1) * TAU), ah = (((h % 12) / 12) * TAU);
    const hand = (a, len, wd, col) => {
      ctx.save(); ctx.rotate(a); ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-wd, r * 0.12); ctx.lineTo(-wd * 0.6, -len); ctx.lineTo(0, -len - wd * 1.5); ctx.lineTo(wd * 0.6, -len); ctx.lineTo(wd, r * 0.12); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = r * 0.03; ctx.shadowOffsetX = r * 0.02; ctx.shadowOffsetY = r * 0.02;
    hand(ah, r * 0.5, r * 0.035, P.black);
    hand(am, r * 0.78, r * 0.022, P.black);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = P.black; ctx.beginPath(); ctx.arc(0, 0, r * 0.05, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /**
   * 烟囱与烟：一排高矮不同的砖砌烟囱，顶上冒出的烟团随时间升起、扩散、变淡。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{t:number, base?:number, light?:number}} o base 烟囱根部 y（默认画面底）；light 天光
   */
  C.chimneys = function (ctx, s, o) {
    const W = s.W, H = s.H, u = s.u, base = o.base ?? H, light = o.light ?? 0.7, n = noise(17);
    const stacks = [[0.14, 0.62, 0.045], [0.3, 0.8, 0.06], [0.52, 0.7, 0.05], [0.7, 0.9, 0.065], [0.86, 0.58, 0.04]];
    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, gray(Math.round(110 + 100 * light))); sky.addColorStop(1, gray(Math.round(150 + 80 * light)));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // 烟
    stacks.forEach(([fx, fh, fw], i) => {
      const x = fx * W, top = base - fh * H;
      for (let k = 0; k < 14; k++) {
        const q = ((o.t * 0.22 + k / 14 + i * 0.13) % 1), age = q;
        const px = x + n.n1(k * 3.1 + i * 10 + o.t * 0.4) * 30 * u + age * 0.12 * W, py = top - age * 0.55 * H;
        const R = (fw * W * 0.6) * (0.6 + age * 3);
        const g = ctx.createRadialGradient(px, py, 0, px, py, R);
        const a = 0.32 * (1 - age) * Math.min(1, age * 8);
        g.addColorStop(0, gray(40 + i * 12, a)); g.addColorStop(1, gray(60, 0));
        ctx.fillStyle = g; ctx.fillRect(px - R, py - R, 2 * R, 2 * R);
      }
    });
    // 烟囱体：砖缝、顶部箍
    stacks.forEach(([fx, fh, fw]) => {
      const x = fx * W, w = fw * W, top = base - fh * H;
      ctx.fillStyle = P.coal;
      ctx.beginPath(); ctx.moveTo(x - w * 0.62, base); ctx.lineTo(x - w * 0.5, top); ctx.lineTo(x + w * 0.5, top); ctx.lineTo(x + w * 0.62, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x - w * 0.5, top, w * 0.3, base - top);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1.5 * u;
      for (let yy = top + 20 * u; yy < base; yy += 26 * u) { ctx.beginPath(); ctx.moveTo(x - w * 0.55, yy); ctx.lineTo(x + w * 0.55, yy); ctx.stroke(); }
      ctx.fillStyle = P.black; ctx.fillRect(x - w * 0.6, top - 10 * u, w * 1.2, 18 * u);
    });
    // 厂房屋顶锯齿
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.moveTo(0, base);
    for (let i = 0; i <= 12; i++) { const x0 = (i / 12) * W; ctx.lineTo(x0, base - 0.12 * H); ctx.lineTo(x0 + W / 24, base - 0.2 * H); ctx.lineTo(x0 + W / 12, base - 0.12 * H); }
    ctx.lineTo(W, base); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /**
   * 傍晚的桥：侧面的钢桁架桥横贯画面，远处楼群的窗一扇扇亮起，桥上车灯往来，桥灯按顺序点亮，河面有倒影。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{t:number, lamp:(i:number)=>number, windows:number, traffic?:number, dusk?:number}} o t 车流走过的时间（可用减速后的积分）；lamp 第 i 盏桥灯（0..8，左到右）的亮度 0..1；windows 楼群窗灯亮起比例 0..1；traffic 车流量 0..1；dusk 天色 0（亮）..1（暗）
   */
  C.bridge = function (ctx, s, o) {
    const W = s.W, H = s.H, u = s.u, deck = 0.62 * H, dusk = o.dusk ?? 0.6;
    const sky = ctx.createLinearGradient(0, 0, 0, deck);
    sky.addColorStop(0, gray(Math.round(150 - 90 * dusk))); sky.addColorStop(1, gray(Math.round(210 - 70 * dusk)));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, deck + 2);
    // 远处楼群（缓存）与窗灯：窗只开在楼上，按固定的随机顺序一扇扇亮起
    const key = `${W}x${H}`;
    if (!skylines[key]) {
      const r = wk.rng(23), rects = [], wins = [];
      for (let x = 0; x < W;) { const bw = r.range(0.03, 0.07) * W, bh = r.range(0.06, 0.2) * H; rects.push([x, deck - bh, bw, bh]); x += bw + r.range(0, 0.01) * W; }
      for (const [bx, by, bw, bh] of rects) for (let yy = by + 0.015 * H; yy < deck - 0.04 * H; yy += 0.022 * H) for (let xx = bx + 0.006 * W; xx < bx + bw - 0.008 * W; xx += 0.009 * W) if (r() < 0.55) wins.push([xx, yy, r()]);
      wins.sort((a, b) => a[2] - b[2]);
      skylines[key] = { rects, wins };
    }
    const sk = skylines[key];
    const city = wk.c2d.cached(`city-skyline:${key}`, W, H, (c) => {
      c.fillStyle = '#5A5A55';
      for (const [bx, by, bw, bh] of sk.rects) { c.fillRect(bx, by, bw, bh); if (bw > 0.055 * W) c.fillRect(bx + bw * 0.4, by - 0.04 * H, bw * 0.2, 0.04 * H); }
    });
    ctx.drawImage(city, 0, 0);
    ctx.fillStyle = 'rgba(255,248,220,0.85)';
    const lit = Math.floor(sk.wins.length * wk.clamp(o.windows));
    for (let i = 0; i < lit; i++) ctx.fillRect(sk.wins[i][0], sk.wins[i][1], 0.004 * W, 0.009 * H);
    // 河面与倒影
    const river = ctx.createLinearGradient(0, deck, 0, H);
    river.addColorStop(0, gray(Math.round(120 - 70 * dusk))); river.addColorStop(1, gray(Math.round(60 - 40 * dusk)));
    ctx.fillStyle = river; ctx.fillRect(0, deck, W, H - deck);
    ctx.strokeStyle = gray(200, 0.12); ctx.lineWidth = 2 * u;
    for (let i = 0; i < 40; i++) { const yy = deck + 0.05 * H + (i / 40) * 0.35 * H, xx = ((i * 0.37 + o.t * 0.03 * (1 + i % 3)) % 1) * W; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 60 * u, yy); ctx.stroke(); }
    // 桁架：上弦拱、下弦桥面、竖杆与斜杆，桥墩
    const span = (x) => deck - 0.06 * H - 0.22 * H * Math.sin(Math.PI * wk.clamp(x / W));
    ctx.strokeStyle = P.black; ctx.lineCap = 'round';
    ctx.fillStyle = P.black; ctx.fillRect(0, deck - 0.012 * H, W, 0.03 * H);
    for (const px of [0.12, 0.5, 0.88]) ctx.fillRect(px * W - 0.02 * W, deck, 0.04 * W, H - deck);
    ctx.lineWidth = 14 * u;
    ctx.beginPath(); for (let x = 0; x <= W; x += W / 60) ctx.lineTo(x, span(x)); ctx.stroke();
    const panels = 16;
    ctx.lineWidth = 7 * u;
    for (let i = 0; i <= panels; i++) {
      const x = (i / panels) * W;
      ctx.beginPath(); ctx.moveTo(x, deck); ctx.lineTo(x, span(x)); ctx.stroke();
      if (i < panels) { const x2 = ((i + 1) / panels) * W; ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.moveTo(x, i % 2 ? span(x) : deck); ctx.lineTo(x2, i % 2 ? deck : span(x2)); ctx.stroke(); ctx.lineWidth = 7 * u; }
    }
    // 车流：桥面上往来的车（车身 + 车灯），两车道
    const traffic = o.traffic ?? 1;
    for (let lane = 0; lane < 2; lane++) {
      const dir = lane ? -1 : 1, ly = deck - 0.016 * H - lane * 0.004 * H;
      for (let i = 0; i < 7; i++) {
        if (i / 7 >= traffic) continue;
        const sp = 0.09 * W * (1 + (i % 3) * 0.15), x = ((((i / 7) * 1.3 * W + dir * o.t * sp) % (1.3 * W)) + 1.3 * W) % (1.3 * W) - 0.15 * W;
        const tram = (i + lane) % 4 === 0, cw = (tram ? 0.07 : 0.035) * W, ch = (tram ? 0.035 : 0.02) * H;
        ctx.fillStyle = P.coal; ctx.fillRect(x - cw / 2, ly - ch, cw, ch);
        if (tram) { ctx.fillStyle = 'rgba(255,245,210,0.6)'; for (let k = 0; k < 4; k++) ctx.fillRect(x - cw / 2 + cw * (0.08 + k * 0.23), ly - ch * 0.85, cw * 0.15, ch * 0.4); }
        const hx = x + dir * cw / 2, R = 26 * u;
        const g = ctx.createRadialGradient(hx, ly - ch * 0.35, 0, hx, ly - ch * 0.35, R);
        g.addColorStop(0, `rgba(255,250,225,${0.7 * dusk})`); g.addColorStop(1, 'rgba(255,250,225,0)');
        ctx.fillStyle = g; ctx.fillRect(hx - R, ly - ch * 0.35 - R, 2 * R, 2 * R);
      }
    }
    // 桥灯：等距灯杆，按顺序点亮（亮起时有一小圈光与水中倒影）
    const nL = 9;
    for (let i = 0; i < nL; i++) {
      const x = ((i + 0.5) / nL) * W, top = deck - 0.1 * H;
      ctx.strokeStyle = P.black; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(x, deck - 0.012 * H); ctx.lineTo(x, top); ctx.stroke();
      const k = wk.clamp(o.lamp(i));
      ctx.fillStyle = k > 0 ? `rgba(255,250,230,${0.4 + 0.6 * k})` : '#3A3A38';
      ctx.beginPath(); ctx.arc(x, top, 7 * u, 0, TAU); ctx.fill();
      if (k > 0) {
        const R = 70 * u * k;
        const g = ctx.createRadialGradient(x, top, 0, x, top, R);
        g.addColorStop(0, `rgba(255,250,230,${0.45 * k})`); g.addColorStop(1, 'rgba(255,250,230,0)');
        ctx.fillStyle = g; ctx.fillRect(x - R, top - R, 2 * R, 2 * R);
        const rg = ctx.createLinearGradient(0, deck + 0.02 * H, 0, deck + 0.3 * H);
        rg.addColorStop(0, `rgba(255,250,230,${0.3 * k})`); rg.addColorStop(1, 'rgba(255,250,230,0)');
        ctx.fillStyle = rg;
        for (let j = 0; j < 8; j++) { const yy = deck + 0.02 * H + j * 0.035 * H, ww = (10 + j * 3) * u * (1 + 0.3 * Math.sin(o.t * 3 + j + i)); ctx.fillRect(x - ww / 2, yy, ww, 6 * u); }
      }
    }
  };

  /**
   * 分屏：把画面分成 cols × rows 格，格间黑色缝；每格裁切后调用 draw(cell, i)。gutter 可为 0（分格转场时由 0 长到全宽）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{cols:number, rows:number, gutter:number}} o gutter 缝宽（像素）
   * @param {(cell:{x:number,y:number,w:number,h:number}, i:number) => void} draw
   */
  C.grid = function (ctx, s, o, draw) {
    const g = o.gutter, cw = (s.W - g * (o.cols + 1)) / o.cols, ch = (s.H - g * (o.rows + 1)) / o.rows;
    ctx.save();
    ctx.fillStyle = P.black; ctx.fillRect(0, 0, s.W, s.H);
    for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.cols; i++) {
      const cell = { x: g + i * (cw + g), y: g + j * (ch + g), w: cw, h: ch };
      ctx.save();
      ctx.beginPath(); ctx.rect(cell.x, cell.y, cell.w, cell.h); ctx.clip();
      draw(cell, j * o.cols + i);
      ctx.restore();
    }
    ctx.restore();
  };

  /**
   * 叠印：把另一层画进离屏层，以 screen（滤色）方式按 k 叠到当前画面上——两次曝光的效果。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {number} k 0..1
   * @param {(c: CanvasRenderingContext2D) => void} draw
   * @param {string} [mode] 合成方式，默认 'screen'；转场用 'source-over'（普通叠化）
   */
  C.superimpose = function (ctx, s, k, draw, mode = 'screen') {
    if (k <= 0) return;
    if (k >= 1 && mode === 'source-over') { draw(ctx); return; }
    const l = wk.c2d.offscreen(s.W, s.H);
    l.ctx.fillStyle = '#000'; l.ctx.fillRect(0, 0, s.W, s.H);
    draw(l.ctx);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = k;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 片名：叠印在画面上的几何感大字（细线框起），只在开头用一次。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number}} o
   */
  C.title = function (ctx, s, text, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = P.light;
    ctx.fillText(text, o.x, o.y);
    const tw = ctx.measureText(text).width;
    ctx.strokeStyle = P.light; ctx.lineWidth = 4 * s.u;
    ctx.strokeRect(o.x - tw / 2 - o.size * 0.35, o.y - o.size * 0.75, tw + o.size * 0.7, o.size * 1.5);
    ctx.restore();
  };

  /**
   * 片门抖动：在 render 开头调用，返回需要恢复的 save 层（画完后 ctx.restore()）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{u:number, gt:number}} s
   */
  C.weave = function (ctx, s) {
    const [dx, dy] = wk.post.weave(s, { amount: 1.6 });
    ctx.save();
    ctx.translate(dx, dy);
  };

  /** 城市交响曲后期：黑白略带褐色、提对比、颗粒、划痕尘点、轻微闪烁（≤ ±3%）、暗角、圆角片门。每帧最后调用。 */
  C.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'mono', contrast: 1.18 });
    wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.16 });
    wk.post.grain(ctx, s, { amount: 0.2, size: 1.7 });
    wk.post.damage(ctx, s, { scratches: 0.9, dust: 3, alpha: 0.4 });
    wk.post.flicker(ctx, s, { amount: 0.03, speed: 7 });
    wk.post.vignette(ctx, s, { amount: 0.55, inner: 0.32 });
    wk.post.matte(ctx, s, { round: 46 });
  };
})();
