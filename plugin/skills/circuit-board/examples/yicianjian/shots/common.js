// 《一次按键》四幅：走线逐条布出 → 按下按键、亮点出发 → 亮点跑进芯片、引脚依次亮起 → 整块板点亮、指示灯亮起。
// 每幅是一个画面函数（按全片时间 gt 画），坐标是 1920×1080 的设计像素；板子 x 110–1810、y 80–1000。
// 板上的电路、元件标号与型号（U1、R12、WK-7208……）都是虚构的示意，不对应任何真实产品。镜头之间用「扫描线」。
(function () {
  const P = wk.pcb, K = P.palette;
  const BOARD = { x: 110, y: 80, w: 1700, h: 920, r: 28 };
  const U1 = { x: 1000, y: 560, w: 200, h: 230, n: 12, pitch: 18 }, U2 = { x: 1380, y: 720, w: 90, h: 90, n: 4, pitch: 18 }, U3 = { x: 560, y: 500, w: 90, h: 90, n: 4, pitch: 18 };
  const SW = { x: 380, y: 760, size: 110 };
  const LEDX = Array.from({ length: 8 }, (_, i) => 1240 + i * 58);

  // —— 布局（只算一次）：各网络按布线先后排好，lit 为点亮的起止（全片时间） ——
  let L = null;
  function layout() {
    if (L) return L;
    const p1 = P.chipPins(U1), p2 = P.chipPins(U2), p3 = P.chipPins(U3);
    const nets = [], vias = [];
    const add = (pts, o = {}) => { const n = P.net(pts, o); Object.assign(n, o); nets.push(n); return n; };
    const r = wk.rng(115);
    // 按键 → U1 左 10 脚（从按键出发，亮点沿它跑）
    const legs = [[SW.x - SW.size * 0.58, SW.y - SW.size * 0.36], [SW.x + SW.size * 0.58, SW.y - SW.size * 0.36], [SW.x - SW.size * 0.58, SW.y + SW.size * 0.36], [SW.x + SW.size * 0.58, SW.y + SW.size * 0.36]];
    const key = add(P.route(legs[1], p1.left[10]), { w: 8, id: 'key' });
    // U1 左 2..5 → U3 右
    for (let i = 0; i < 4; i++) add(P.route(p1.left[2 + i], p3.right[i]), { lit: [10.2 + i * 0.08, 11.0 + i * 0.08] });
    // U1 左 0、1 → 晶振；晶振两端 → 电容 → 过孔
    const yx = [781.2, 838.8];
    add(P.route(p1.left[0], [yx[1], 380], { first: 'h' }), { lit: [10.1, 10.5] });
    add(P.route(p1.left[1], [yx[0], 380], { first: 'h' }), { lit: [10.15, 10.55] });
    for (const x of yx) { add([[x, 362], [x, 327]], { lit: [10.5, 10.7] }); add([[x, 293], [x, 262]], { lit: [10.7, 10.85] }); vias.push([x, 262]); }
    // U1 左 7、8、9 → 去耦电容 → 过孔；左 6 → 过孔
    const caps = [[830, 587], [770, 605], [830, 623]];
    caps.forEach(([cx, cy], i) => { add([p1.left[7 + i], [cx + 12.6, cy]], { lit: [10.2, 10.45] }); add([[cx - 12.6, cy], [cx - 34, cy]], { lit: [10.45, 10.6] }); vias.push([cx - 34, cy]); });
    add([p1.left[6], [852, 569]], { lit: [10.2, 10.3] }); vias.push([852, 569]);
    // 电源（宽线）：U1 左 11 → 下方 → 排针 2 脚；地：排针 1 脚 → 按键左下脚
    add([p1.left[11], [862, 659], [850, 671], [850, 848], [862, 860], [1388, 860], [1400, 872], [1400, 930]], { w: 14, lit: [11.6, 12.8] });
    add([[1360, 930], [1360, 912], [1348, 900], [330, 900], [318 - 1.8, 888], [318 - 1.8, legs[2][1]]], { w: 14, lit: [11.8, 13.0] });
    add([legs[0], [legs[0][0], 680]], { w: 10, lit: [12.0, 12.3] }); vias.push([legs[0][0], 680]);
    // U1 右 0..7 → 电阻 R1..R8 → 指示灯 D1..D8 → 上方的公共线
    const ledNets = [];
    for (let i = 0; i < 8; i++) {
      const x = LEDX[i], a = 10.0 + i * 0.16;
      const n1 = add([p1.right[i], [x - 26, p1.right[i][1]], [x, p1.right[i][1] - 26], [x, 346.8]], { lit: [a, a + 0.8] });
      const n2 = add([[x, 313.2], [x, 224.3]], { lit: [a + 0.8, a + 1.0] });
      add([[x, 195.7], [x, 150]], { lit: [a + 1.0, a + 1.1] });
      ledNets.push({ n1, n2, on: a + 1.0 });
    }
    add([[LEDX[0], 150], [LEDX[7], 150], [1700, 150]], { w: 10, lit: [11.4, 12.4] }); vias.push([1700, 150]);
    // U1 右 8..11 → U2 左；U2 右 → 排针 8..5 脚；排针 3、4 脚 → 过孔；U3 左 → 过孔
    for (let i = 0; i < 4; i++) add(P.route(p1.right[8 + i], p2.left[i]), { lit: [10.4 + i * 0.08, 11.2 + i * 0.08] });
    for (let k = 0; k < 4; k++) { const x = 1640 - k * 40, y = p2.right[k][1]; add([p2.right[k], [x - 26, y], [x, y + 26], [x, 930]], { lit: [11.5 + k * 0.08, 12.4 + k * 0.08] }); }
    for (const x of [1440, 1480]) { add([[x, 930], [x, 822]], { lit: [12.3, 12.6] }); vias.push([x, 822]); }
    p3.left.forEach(([x, y], i) => { const vx = i % 2 ? 392 : 420; add([[x, y], [vx, y]], { lit: [11.1, 11.4] }); vias.push([vx, y]); });
    // 去耦电容 C6（U2 下方）
    add([[1363, 800], [1363, 830]], { lit: [12.1, 12.3] }); vias.push([1363, 830]);
    add([[1397, 800], [1397, 772]], { lit: [12.1, 12.3] }); vias.push([1397, 772]);
    // 空处的总线（装饰网络，两端是过孔）
    const busses = [[[230, 140], [690, 250], 5, 22], [[205, 330], [360, 400], 5, 18], [[520, 770], [810, 800], 4, 20], [[1180, 760], [1290, 830], 3, 20], [[1700, 300], [1760, 520], 5, -18]];
    busses.forEach(([a, b, n, gap], j) => {
      for (let i = 0; i < n; i++) {
        const dy = j === 4 ? 0 : i * gap, dx = j === 4 ? i * gap : 0;
        const A = [a[0] + dx, a[1] + dy], B = [b[0] + dx, b[1] + dy];
        add(P.route(A, B, { first: j === 4 ? 'v' : 'h' }), { w: 6, lit: [12.2 + j * 0.15, 13.0 + j * 0.15], dim: true });
        vias.push(A, B);
      }
    });
    // 底层（透过板子看到的更暗的线）：随机的 45° 走线
    const bottom = [];
    for (let i = 0; i < 46; i++) {
      const A = [150 + r() * 1620, 110 + r() * 860], B = [A[0] + (r() - 0.5) * 700, A[1] + (r() - 0.5) * 400];
      B[0] = Math.max(140, Math.min(1780, B[0])); B[1] = Math.max(110, Math.min(970, B[1]));
      bottom.push(P.net(P.route(A, B, { split: r() }), { w: 6, layer: 'bottom' }));
    }
    // 布线的先后：按离板心的远近与随机略打乱（由内向外像自动布线）
    nets.forEach((n, i) => { n.order = Math.hypot(n.pts[0][0] - 1000, n.pts[0][1] - 560) / 1000 + r() * 0.25; });
    const sorted = nets.slice().sort((a, b) => a.order - b.order);
    sorted.forEach((n, i) => { n.r0 = 0.4 + (i / sorted.length) * 2.6; });
    L = { nets, vias, bottom, key, ledNets, p1, p2, p3, caps, yx };
    return L;
  }

  // —— 时间 ——
  const press = (gt) => wk.keys(gt, [[5.0, 0], [5.12, 1], [5.55, 1], [5.85, 0]], 'sineInOut');
  const keyD = (gt, n) => wk.seg(gt, 5.2, 8.6) * n.L; // 亮点在按键线上的位置
  const pinOrder = (side, i) => (side === 'left' ? Math.abs(10 - i) : 12 + (11 - i)); // 从左 10 脚起，沿左列，再右列
  const pinLit = (gt, side, i) => wk.seg(gt, 8.65 + pinOrder(side, i) * 0.055, 8.85 + pinOrder(side, i) * 0.055);

  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.H / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw(tall);
    ctx.restore();
  }

  /** 整块板在时刻 gt 的样子。route 为 true 时走线按布线进度描出（第一幅）。 */
  function boardAt(ctx, s, gt, o = {}) {
    const lay = layout();
    P.bench(ctx, s);
    P.board(ctx, s, BOARD);
    for (const n of lay.bottom) P.trace(ctx, n, { progress: o.route ? wk.seg(gt, 0.1, 1.0) : 1 });
    for (const n of lay.nets) P.trace(ctx, n, { progress: o.route ? wk.seg(gt, n.r0, n.r0 + 0.55, 'sineInOut') : 1, head: o.route });
    const kv = o.route ? wk.seg(gt, 2.2, 3.4) : 1;
    lay.vias.forEach(([x, y], i) => { if (i / lay.vias.length <= kv) P.via(ctx, x, y, 7); });
    for (const [x, y] of [[160, 130], [1760, 130], [160, 950], [1760, 950]]) P.hole(ctx, x, y, 22);
    // 丝印（在元件下面）
    P.silkBox(ctx, U1.x, U1.y, U1.w + 70, U1.h + 18, { dot: [U1.x - U1.w / 2 - 46, U1.y - U1.h / 2 - 2] });
    P.silk(ctx, 'U1', U1.x, U1.y - U1.h / 2 - 22, { size: 18 });
    P.silk(ctx, 'U2', U2.x, U2.y - U2.h / 2 - 22, { size: 16 });
    P.silk(ctx, 'U3', U3.x, U3.y - U3.h / 2 - 22, { size: 16 });
    P.silk(ctx, 'SW1', SW.x, SW.y - SW.size / 2 - 22, { size: 16 });
    P.silk(ctx, 'Y1', 900, 380, { size: 15 });
    P.silk(ctx, 'J1', 1300, 930, { size: 16 });
    P.silk(ctx, 'C1-3', 700, 585, { size: 11 });
    LEDX.forEach((x, i) => { P.silk(ctx, `R${i + 5}`, x + 24, 330, { size: 11, rot: -Math.PI / 2 }); P.silk(ctx, `D${i + 1}`, x + 24, 210, { size: 11, rot: -Math.PI / 2 }); });
    P.silk(ctx, 'C6', 1380, 846, { size: 11 });
    P.silk(ctx, '+', 1400, 968, { size: 16 });
    P.silk(ctx, '−', 1360, 968, { size: 16 });
    // 元件
    const g = P.glowBegin(ctx, s);
    P.chip(ctx, { ...U1, mark: ['WK-7208', 'A2417'], glow: g, lit: (side, i) => (o.pins ? pinLit(gt, side, i) : 0), markGlow: o.pins ? wk.seg(gt, 9.0, 10.0) : 0 });
    P.chip(ctx, { ...U2, mark: ['K24'], glow: g, lit: () => wk.seg(gt, 11.2, 11.5) });
    P.chip(ctx, { ...U3, mark: ['F08'], glow: g, lit: () => wk.seg(gt, 11.0, 11.3) });
    P.crystal(ctx, { x: 810, y: 380 });
    lay.yx.forEach((x) => P.passive(ctx, { x, y: 310, rot: Math.PI / 2, len: 34, wid: 16, kind: 'C' }));
    lay.caps.forEach(([cx, cy]) => P.passive(ctx, { x: cx, y: cy, len: 30, wid: 14, kind: 'C' }));
    P.passive(ctx, { x: 1380, y: 800, len: 40, wid: 18, kind: 'C' });
    LEDX.forEach((x, i) => {
      P.passive(ctx, { x, y: 330, rot: Math.PI / 2, len: 40, wid: 20, code: ['102', '472', '102', '331'][i % 4] });
      const on = gt >= lay.ledNets[i].on ? wk.seg(gt, lay.ledNets[i].on, lay.ledNets[i].on + 0.25) : 0;
      P.led(ctx, { x, y: 210, rot: Math.PI / 2, on, glow: g });
    });
    P.header(ctx, { x: 1360, y: 930, n: 8, pitch: 40 });
    P.button(ctx, { ...SW, press: o.press ?? 0 });
    // 片名（丝印，第四幅自左向右印出）
    if ((o.title ?? 0) > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(200, 920, 700 * o.title, 70); ctx.clip();
      P.silk(ctx, '一次按键', 214, 956, { size: 40, family: 'Noto Sans SC', weight: '700', align: 'left' });
      P.silk(ctx, 'KEY-01  REV.A  示意', 400, 960, { size: 16, align: 'left', alpha: 0.8 });
      ctx.restore();
    }
    // 电：点亮的走线、亮点
    const lit = o.lit ?? true;
    if (lit) {
      const d = keyD(gt, lay.key);
      if (d > 0) { P.lit(g, lay.key, 0, d, { alpha: 0.5 }); P.pulse(g, lay.key, d, { len: 90 }); }
      for (const n of lay.nets) {
        if (!n.lit || n === lay.key) continue;
        const k = wk.seg(gt, n.lit[0], n.lit[1]);
        if (k <= 0) continue;
        P.lit(g, n, 0, k * n.L, { alpha: n.dim ? 0.45 : 0.75 });
        if (k < 1) P.pulse(g, n, k * n.L, { len: 50, alpha: n.dim ? 0.5 : 0.9 });
        else if (o.flow) { const ph = (n.order * 997) % 1, per = n.L + 120, d2 = ((gt * 160 + ph * per) % per); P.pulse(g, n, d2, { len: 40, alpha: (n.dim ? 0.3 : 0.55) * (o.flow ?? 1) }); }
      }
    }
    P.glowEnd(ctx, s, g, { blur: o.blur ?? 8 });
    P.sheen(ctx, { ...BOARD, pos: 0.3, amount: 0.05 });
  }

  wk.film = {
    /** 第一幅：俯视全板，走线逐条布出（全景）。 */
    routing(ctx, s, gt) {
      stage(ctx, s, { cx: 960, cy: 540, zoom: wk.lerp(1.0, 1.025, wk.seg(gt, 0, 4, 'sineInOut')) }, () => boardAt(ctx, s, gt, { route: true, lit: false }));
    },
    /** 第二幅：推近按键，按下后亮点出发（近景）。 */
    keypress(ctx, s, gt) {
      const t = gt - 4;
      stage(ctx, s, { cx: wk.lerp(440, 600, wk.seg(t, 0.9, 3.5, 'sineInOut')), cy: wk.lerp(735, 700, wk.seg(t, 0.9, 3.5, 'sineInOut')), zoom: wk.lerp(2.5, 2.7, wk.seg(t, 0, 3.5, 'sineInOut')) }, () => boardAt(ctx, s, gt, { press: press(gt), blur: 6 }));
    },
    /** 第三幅：芯片特写，亮点跑进来，引脚依次亮起（特写）。 */
    chip(ctx, s, gt) {
      const t = gt - 7.5;
      stage(ctx, s, { cx: wk.lerp(960, 1000, wk.seg(t, 0, 4, 'sineInOut')), cy: 590, zoom: wk.lerp(3.5, 3.7, wk.seg(t, 0, 4, 'sineInOut')) }, () => boardAt(ctx, s, gt, { pins: true, blur: 5 }));
    },
    /** 第四幅：拉回全板，走线一片片点亮，指示灯亮起，片名印出（全景）。 */
    alive(ctx, s, gt) {
      const t = gt - 11.5;
      stage(ctx, s, { cx: 960, cy: 540, zoom: wk.lerp(1.05, 1.0, wk.seg(t, 0, 3.0, 'sineInOut')) }, () => boardAt(ctx, s, gt, { pins: true, flow: wk.seg(t, 1.2, 2.2), title: wk.seg(t, 1.6, 2.6) }));
    },
  };
})();
