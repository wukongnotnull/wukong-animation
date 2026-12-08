// 《谁吃了蛋糕》：四个镜头是同一块板、同一条机位轨道；板上每样东西何时钉上、红线何时拉出，都按全片时间 s.gt 写在这里。
(function () {
  const B = wk.board, P = B.palette, TAU = Math.PI * 2;

  // ---------- 照片里的内容（在照片区 0..w × 0..h 里画） ----------
  const ell = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  /** 现场：厨房桌上的奶油蛋糕少了一块，切口露出夹层，桌面上一串奶油爪印往右走。 */
  function cake(g, w, h) {
    const wall = g.createLinearGradient(0, 0, 0, h * 0.55); wall.addColorStop(0, '#E9D7B4'); wall.addColorStop(1, '#D8C29A');
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,120,80,0.35)'; g.lineWidth = w * 0.006;
    for (let x = 0; x < w; x += w / 7) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.52); g.stroke(); }
    for (let y = 0; y < h * 0.52; y += w / 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // 窗与窗外的光
    g.fillStyle = '#F7EED8'; g.fillRect(w * 0.62, h * 0.06, w * 0.3, h * 0.3);
    g.fillStyle = '#BFDDEA'; g.fillRect(w * 0.645, h * 0.085, w * 0.25, h * 0.25);
    g.fillStyle = '#F7EED8'; g.fillRect(w * 0.765, h * 0.085, w * 0.012, h * 0.25); g.fillRect(w * 0.645, h * 0.2, w * 0.25, h * 0.012);
    // 桌面
    const tb = g.createLinearGradient(0, h * 0.52, 0, h); tb.addColorStop(0, '#A66A3A'); tb.addColorStop(1, '#7E4A24');
    g.fillStyle = tb; g.fillRect(0, h * 0.52, w, h);
    g.strokeStyle = 'rgba(60,30,10,0.3)'; g.lineWidth = w * 0.005;
    for (let i = 0; i < 6; i++) { const y = h * (0.58 + i * 0.075); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - h * 0.02, w * 0.6, y + h * 0.02, w, y - h * 0.01); g.stroke(); }
    // 盘子
    ell(g, w * 0.45, h * 0.73, w * 0.36, h * 0.11, 'rgba(50,25,5,0.3)');
    ell(g, w * 0.44, h * 0.7, w * 0.36, h * 0.11, '#F4F4F0');
    ell(g, w * 0.44, h * 0.695, w * 0.28, h * 0.08, '#E4E4DE');
    // 蛋糕：圆柱，右前方切走一块
    const cx = w * 0.44, top = h * 0.46, bot = h * 0.66, rx = w * 0.24, ry = h * 0.07;
    g.fillStyle = '#F2B9C4';
    const ax = cx + Math.cos(Math.PI * 0.38) * rx, ay = top + Math.sin(Math.PI * 0.38) * ry;
    g.beginPath(); g.moveTo(cx - rx, top); g.lineTo(cx - rx, bot); g.ellipse(cx, bot, rx, ry, 0, Math.PI, Math.PI * 0.38, true); g.lineTo(ax, ay); g.closePath(); g.fill();
    g.strokeStyle = '#FFF3E4'; g.lineWidth = h * 0.016;
    g.beginPath(); g.ellipse(cx, (top + bot) / 2, rx, ry, 0, Math.PI, Math.PI * 0.38, true); g.stroke();
    // 切口：两个切面，海绵与奶油夹层
    const cut = (x1, y1, dark) => {
      g.fillStyle = dark ? '#E6BF73' : '#F1D08A';
      g.beginPath(); g.moveTo(cx, top); g.lineTo(x1, y1); g.lineTo(x1, y1 + (bot - top)); g.lineTo(cx, bot); g.closePath(); g.fill();
      g.strokeStyle = '#FFF6E8'; g.lineWidth = h * 0.014;
      for (const f of [0.33, 0.66]) { g.beginPath(); g.moveTo(cx, top + (bot - top) * f); g.lineTo(x1, y1 + (bot - top) * f); g.stroke(); }
    };
    cut(cx + rx, top, false);
    cut(ax, ay, true);
    // 顶面（缺一块）
    g.fillStyle = '#FFF6EA';
    g.beginPath(); g.moveTo(cx, top); g.ellipse(cx, top, rx, ry, 0, Math.PI * 0.38, TAU); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(200,150,140,0.5)'; g.lineWidth = w * 0.006; g.stroke();
    // 奶油花边与草莓
    for (let i = 0; i < 9; i++) { const a = Math.PI * 0.5 + i * 0.6; if (a > TAU + 0.3) break; const x = cx + Math.cos(a) * rx * 0.86, y = top + Math.sin(a) * ry * 0.86; ell(g, x, y, w * 0.025, h * 0.016, '#FFFFFF'); }
    for (const [a, rr] of [[3.4, 0.5], [4.4, 0.45], [5.4, 0.55], [2.4, 0.4]]) { const x = cx + Math.cos(a) * rx * rr, y = top + Math.sin(a) * ry * rr - h * 0.012; ell(g, x, y, w * 0.03, h * 0.026, '#D7263A'); ell(g, x - w * 0.008, y - h * 0.008, w * 0.008, h * 0.006, '#FF9AA6'); }
    // 碎屑与爪印
    for (const [x, y] of [[0.68, 0.72], [0.72, 0.69], [0.7, 0.75], [0.62, 0.77]]) ell(g, w * x, h * y, w * 0.01, h * 0.007, '#E6BF73');
    for (const [i, [x, y]] of [[0.78, 0.8], [0.86, 0.86], [0.95, 0.83]].entries()) paw(g, w * x, h * y, w * 0.032, 0.4 + i * 0.2, 'rgba(255,250,240,0.92)');
  }
  /** 一个爪印：掌垫加四个趾垫。 */
  function paw(g, x, y, r, rot, c) {
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c;
    g.beginPath(); g.ellipse(0, r * 0.3, r * 0.75, r * 0.6, 0, 0, TAU); g.fill();
    for (const [dx, dy] of [[-0.85, -0.45], [-0.32, -0.95], [0.32, -0.95], [0.85, -0.45]]) { g.beginPath(); g.ellipse(dx * r, dy * r, r * 0.27, r * 0.33, dx * 0.4, 0, TAU); g.fill(); }
    g.restore();
  }
  /** 嫌疑人 A：沙发上的橘猫，眯着眼舔爪子，胡子上沾着奶油。 */
  function cat(g, w, h) {
    g.fillStyle = '#7F95A8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6A8195'; g.beginPath(); g.roundRect(-w * 0.1, h * 0.55, w * 1.2, h * 0.6, w * 0.08); g.fill();
    g.fillStyle = '#8EA4B6'; g.beginPath(); g.roundRect(w * 0.02, h * 0.08, w * 0.96, h * 0.52, w * 0.1); g.fill();
    g.strokeStyle = 'rgba(40,55,70,0.25)'; g.lineWidth = w * 0.01; g.beginPath(); g.moveTo(w * 0.5, h * 0.1); g.lineTo(w * 0.5, h * 0.58); g.stroke();
    const O = '#E8913A', D = '#B9621E';
    // 尾巴
    g.strokeStyle = O; g.lineWidth = w * 0.07; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w * 0.66, h * 0.86); g.bezierCurveTo(w * 0.92, h * 0.86, w * 0.94, h * 0.62, w * 0.8, h * 0.58); g.stroke();
    // 身体与头
    ell(g, w * 0.5, h * 0.74, w * 0.25, h * 0.2, O);
    ell(g, w * 0.5, h * 0.82, w * 0.14, h * 0.1, '#F6D7B0');
    const hx = w * 0.48, hy = h * 0.42, hr = w * 0.19;
    g.fillStyle = O;
    for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(hx + sg * hr * 0.95, hy - hr * 0.2); g.lineTo(hx + sg * hr * 0.75, hy - hr * 1.15); g.lineTo(hx + sg * hr * 0.15, hy - hr * 0.78); g.closePath(); g.fill(); }
    g.fillStyle = '#F2A9A0';
    for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(hx + sg * hr * 0.78, hy - hr * 0.45); g.lineTo(hx + sg * hr * 0.7, hy - hr * 0.95); g.lineTo(hx + sg * hr * 0.32, hy - hr * 0.72); g.closePath(); g.fill(); }
    ell(g, hx, hy, hr, hr * 0.86, O);
    g.strokeStyle = D; g.lineWidth = w * 0.022;
    for (const dx of [-0.25, 0, 0.25]) { g.beginPath(); g.moveTo(hx + dx * hr, hy - hr * 0.82); g.lineTo(hx + dx * hr * 0.8, hy - hr * 0.45); g.stroke(); }
    for (const [y, s0] of [[0.66, -1], [0.74, -1], [0.66, 1], [0.74, 1]]) { g.beginPath(); g.moveTo(w * 0.5 + s0 * w * 0.24, h * y); g.lineTo(w * 0.5 + s0 * w * 0.14, h * (y + 0.03)); g.stroke(); }
    ell(g, hx, hy + hr * 0.38, hr * 0.5, hr * 0.32, '#F6D7B0');
    // 眯眼、鼻子、舌头
    g.strokeStyle = '#3A2414'; g.lineWidth = w * 0.016;
    for (const sg of [-1, 1]) { g.beginPath(); g.arc(hx + sg * hr * 0.42, hy - hr * 0.02, hr * 0.17, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    ell(g, hx, hy + hr * 0.22, hr * 0.09, hr * 0.06, '#C9606A');
    ell(g, hx + hr * 0.08, hy + hr * 0.5, hr * 0.1, hr * 0.12, '#E46B78');
    // 胡子与奶油
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = w * 0.006;
    for (const sg of [-1, 1]) for (const dy of [-0.05, 0.06]) { g.beginPath(); g.moveTo(hx + sg * hr * 0.35, hy + hr * (0.32 + dy)); g.lineTo(hx + sg * hr * 1.15, hy + hr * (0.25 + dy * 2)); g.stroke(); }
    ell(g, hx - hr * 0.42, hy + hr * 0.42, hr * 0.17, hr * 0.12, '#FFFBF2');
    ell(g, hx - hr * 0.3, hy + hr * 0.5, hr * 0.1, hr * 0.08, '#FFFBF2');
    // 抬起来舔的前爪，爪尖白白的
    ell(g, hx + hr * 0.5, hy + hr * 0.78, hr * 0.26, hr * 0.2, O);
    ell(g, hx + hr * 0.55, hy + hr * 0.7, hr * 0.17, hr * 0.12, '#FFFBF2');
  }
  /** 嫌疑人 B：被窝里的小孩，睁大眼睛，一脸无辜。 */
  function kid(g, w, h) {
    g.fillStyle = '#BFD9EC'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F4D36B'; for (let i = 0; i < 6; i++) { const x = w * (0.1 + i * 0.17), y = h * (0.12 + (i % 2) * 0.1); g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? w * 0.012 : w * 0.03; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(w * 0.08, h * 0.32, w * 0.84, h * 0.3, w * 0.1); g.fill();
    // 头
    const hx = w * 0.5, hy = h * 0.45, hr = w * 0.17;
    ell(g, hx, hy, hr, hr * 1.02, '#F3C9A2');
    g.fillStyle = '#3C2A1E'; g.beginPath(); g.ellipse(hx, hy - hr * 0.35, hr * 1.05, hr * 0.75, 0, Math.PI, TAU); g.fill();
    g.beginPath(); g.moveTo(hx - hr, hy - hr * 0.3); g.quadraticCurveTo(hx - hr * 0.2, hy - hr * 0.05, hx + hr * 0.3, hy - hr * 0.55); g.quadraticCurveTo(hx + hr * 0.7, hy - hr * 0.2, hx + hr, hy - hr * 0.3); g.lineTo(hx + hr, hy - hr * 0.6); g.lineTo(hx - hr, hy - hr * 0.6); g.fill();
    for (const sg of [-1, 1]) { ell(g, hx + sg * hr * 0.4, hy + hr * 0.12, hr * 0.17, hr * 0.2, '#FFFFFF'); ell(g, hx + sg * hr * 0.4, hy + hr * 0.15, hr * 0.1, hr * 0.12, '#2A1E16'); ell(g, hx + sg * hr * 0.37, hy + hr * 0.1, hr * 0.035, hr * 0.035, '#FFFFFF'); }
    ell(g, hx - hr * 0.62, hy + hr * 0.45, hr * 0.14, hr * 0.08, 'rgba(240,120,120,0.45)'); ell(g, hx + hr * 0.62, hy + hr * 0.45, hr * 0.14, hr * 0.08, 'rgba(240,120,120,0.45)');
    g.strokeStyle = '#7A3E2E'; g.lineWidth = w * 0.012; g.beginPath(); g.arc(hx, hy + hr * 0.55, hr * 0.12, 0.2, Math.PI - 0.2); g.stroke();
    // 被子（条纹）
    g.fillStyle = '#5C86C8'; g.beginPath(); g.moveTo(0, h * 0.62); g.quadraticCurveTo(w * 0.5, h * 0.55, w, h * 0.62); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.strokeStyle = '#86A9DD'; g.lineWidth = w * 0.03;
    for (let i = 0; i < 4; i++) { const y = h * (0.7 + i * 0.09); g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w * 0.5, y - h * 0.05, w, y); g.stroke(); }
    ell(g, w * 0.28, h * 0.63, w * 0.06, h * 0.035, '#F3C9A2'); ell(g, w * 0.72, h * 0.63, w * 0.06, h * 0.035, '#F3C9A2');
  }
  /** 嫌疑人 C：书房里戴耳机开会的爸爸，眼镜、胡子、手边一杯茶。 */
  function dad(g, w, h) {
    g.fillStyle = '#D9C8A8'; g.fillRect(0, 0, w, h);
    // 书架
    g.fillStyle = '#8A5D3A'; g.fillRect(w * 0.02, h * 0.04, w * 0.34, h * 0.6);
    const books = ['#B84A3A', '#3D6E9E', '#D9A441', '#5B8F5A', '#7B4E8E', '#C76E3A'];
    for (let r = 0; r < 3; r++) { let x = w * 0.04; for (let i = 0; x < w * 0.33; i++) { const bw = w * (0.03 + ((i * 7 + r * 3) % 4) * 0.008); g.fillStyle = books[(i + r * 2) % books.length]; g.fillRect(x, h * (0.08 + r * 0.19), bw, h * 0.15); x += bw + w * 0.004; } g.fillStyle = '#6E4628'; g.fillRect(w * 0.02, h * (0.23 + r * 0.19), w * 0.34, h * 0.02); }
    // 人
    const hx = w * 0.6, hy = h * 0.38, hr = w * 0.15;
    g.fillStyle = '#4E6A8A'; g.beginPath(); g.moveTo(hx - hr * 2, h); g.quadraticCurveTo(hx - hr * 1.9, hy + hr * 1.3, hx, hy + hr * 1.2); g.quadraticCurveTo(hx + hr * 1.9, hy + hr * 1.3, hx + hr * 2, h); g.fill();
    ell(g, hx, hy + hr * 1.1, hr * 0.35, hr * 0.25, '#E8B98F');
    ell(g, hx, hy, hr, hr * 1.1, '#E8B98F');
    g.fillStyle = '#2E2620'; g.beginPath(); g.ellipse(hx, hy - hr * 0.5, hr * 1.02, hr * 0.62, 0, Math.PI * 1.05, TAU - 0.05 * Math.PI); g.fill();
    // 眼镜
    g.strokeStyle = '#1E1E1E'; g.lineWidth = w * 0.012;
    for (const sg of [-1, 1]) { g.beginPath(); g.arc(hx + sg * hr * 0.42, hy + hr * 0.02, hr * 0.27, 0, TAU); g.stroke(); ell(g, hx + sg * hr * 0.42, hy + hr * 0.06, hr * 0.07, hr * 0.08, '#2A1E16'); }
    g.beginPath(); g.moveTo(hx - hr * 0.15, hy); g.lineTo(hx + hr * 0.15, hy); g.stroke();
    // 胡子与嘴
    g.fillStyle = '#3A2C22'; g.beginPath(); g.ellipse(hx - hr * 0.2, hy + hr * 0.55, hr * 0.26, hr * 0.1, 0.15, 0, TAU); g.ellipse(hx + hr * 0.2, hy + hr * 0.55, hr * 0.26, hr * 0.1, -0.15, 0, TAU); g.fill();
    g.strokeStyle = '#8A4A3A'; g.lineWidth = w * 0.01; g.beginPath(); g.moveTo(hx - hr * 0.15, hy + hr * 0.78); g.lineTo(hx + hr * 0.15, hy + hr * 0.76); g.stroke();
    // 耳机
    g.strokeStyle = '#222'; g.lineWidth = w * 0.025; g.beginPath(); g.arc(hx, hy - hr * 0.1, hr * 1.12, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    for (const sg of [-1, 1]) { g.fillStyle = '#222'; g.beginPath(); g.roundRect(hx + sg * hr * 1.08 - hr * 0.14, hy - hr * 0.1, hr * 0.28, hr * 0.42, hr * 0.1); g.fill(); }
    g.beginPath(); g.moveTo(hx - hr * 1.0, hy + hr * 0.25); g.quadraticCurveTo(hx - hr * 0.8, hy + hr * 0.75, hx - hr * 0.3, hy + hr * 0.7); g.lineWidth = w * 0.01; g.stroke();
    // 桌面、电脑、茶杯
    g.fillStyle = '#9A6B42'; g.fillRect(0, h * 0.84, w, h * 0.16);
    g.fillStyle = '#C9CED6'; g.beginPath(); g.moveTo(w * 0.08, h * 0.84); g.lineTo(w * 0.42, h * 0.84); g.lineTo(w * 0.38, h * 0.6); g.lineTo(w * 0.12, h * 0.6); g.closePath(); g.fill();
    ell(g, w * 0.25, h * 0.72, w * 0.035, w * 0.035, '#9DA4AE');
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(w * 0.8, h * 0.72, w * 0.12, h * 0.13, w * 0.02); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = w * 0.014; g.beginPath(); g.arc(w * 0.93, h * 0.78, w * 0.03, -1.2, 1.2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = w * 0.008; g.beginPath(); g.moveTo(w * 0.84, h * 0.69); g.quadraticCurveTo(w * 0.82, h * 0.64, w * 0.86, h * 0.6); g.stroke();
  }
  /** 证物：木桌上的特写，一串奶油爪印从左上的奶油渍走向右下。 */
  function prints(g, w, h) {
    const tb = g.createLinearGradient(0, 0, w, h); tb.addColorStop(0, '#9C6234'); tb.addColorStop(1, '#6E3F1E');
    g.fillStyle = tb; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(50,22,6,0.35)'; g.lineWidth = w * 0.006;
    for (let i = 0; i < 12; i++) { const y = h * (i / 11); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.35, y + h * 0.04 * Math.sin(i), w * 0.65, y - h * 0.03, w, y + h * 0.02); g.stroke(); }
    g.strokeStyle = 'rgba(255,220,170,0.12)'; g.lineWidth = w * 0.02;
    g.beginPath(); g.moveTo(0, h * 0.3); g.bezierCurveTo(w * 0.4, h * 0.25, w * 0.6, h * 0.35, w, h * 0.3); g.stroke();
    ell(g, w * 0.16, h * 0.16, w * 0.13, h * 0.08, '#FFF6EA'); ell(g, w * 0.24, h * 0.21, w * 0.08, h * 0.05, '#FFF6EA');
    ell(g, w * 0.12, h * 0.13, w * 0.035, h * 0.025, '#E0303F');
    const steps = [[0.32, 0.3, 0.65], [0.44, 0.42, 0.8], [0.6, 0.48, 0.75], [0.7, 0.64, 0.95], [0.86, 0.72, 0.85]];
    steps.forEach(([x, y, rot], i) => paw(g, w * x, h * y, w * 0.06, rot + 1.0, `rgba(255,248,236,${0.95 - i * 0.12})`));
    // 比例尺
    g.fillStyle = '#F4F0E6'; g.fillRect(w * 0.06, h * 0.86, w * 0.34, h * 0.06);
    g.fillStyle = '#1F2433';
    for (let i = 0; i <= 10; i++) g.fillRect(w * (0.07 + i * 0.03), h * 0.86, w * 0.004, h * (i % 5 ? 0.02 : 0.035));
  }
  /** 小地图片段：家里的平面图——厨房、客厅、阳台，爪印虚线从餐桌走到猫窝，猫窝打红叉。 */
  function plan(g, w, h) {
    const u = w / 330;
    g.strokeStyle = '#2E3A4E'; g.lineWidth = 4 * u; g.lineJoin = 'round';
    g.strokeRect(w * 0.06, h * 0.1, w * 0.86, h * 0.8);
    g.beginPath(); g.moveTo(w * 0.46, h * 0.1); g.lineTo(w * 0.46, h * 0.45); g.moveTo(w * 0.46, h * 0.62); g.lineTo(w * 0.46, h * 0.9); g.moveTo(w * 0.46, h * 0.62); g.lineTo(w * 0.92, h * 0.62); g.stroke();
    g.fillStyle = '#EFE8D4'; g.fillRect(w * 0.6, h * 0.6, w * 0.14, h * 0.04);
    g.fillStyle = '#2E3A4E'; g.font = wk.font('Noto Sans SC', Math.round(15 * u), '700'); g.textBaseline = 'alphabetic';
    g.fillText('厨房', w * 0.1, h * 0.2); g.fillText('客厅', w * 0.52, h * 0.2); g.fillText('阳台', w * 0.52, h * 0.85);
    // 餐桌与蛋糕、沙发、猫窝
    g.fillStyle = 'rgba(46,58,78,0.15)'; g.strokeStyle = '#2E3A4E'; g.lineWidth = 2 * u;
    g.beginPath(); g.rect(w * 0.14, h * 0.4, w * 0.2, h * 0.24); g.fill(); g.stroke();
    ell(g, w * 0.24, h * 0.52, 9 * u, 9 * u, '#E27C8E');
    g.beginPath(); g.roundRect(w * 0.62, h * 0.3, w * 0.24, h * 0.13, 4 * u); g.fill(); g.stroke();
    g.fillText('沙发', w * 0.68, h * 0.4);
    g.beginPath(); g.arc(w * 0.8, h * 0.76, 14 * u, 0, TAU); g.fill(); g.stroke();
    // 爪印路线
    const route = [[0.34, 0.55], [0.46, 0.53], [0.58, 0.5], [0.66, 0.54], [0.72, 0.66], [0.78, 0.71]];
    route.forEach(([x, y], i) => paw(g, w * x, h * y, 4.2 * u, 1.4 + i * 0.1, '#C9222C'));
    g.strokeStyle = '#C9222C'; g.lineWidth = 4 * u; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w * 0.8 - 11 * u, h * 0.76 - 11 * u); g.lineTo(w * 0.8 + 11 * u, h * 0.76 + 11 * u); g.moveTo(w * 0.8 + 11 * u, h * 0.76 - 11 * u); g.lineTo(w * 0.8 - 11 * u, h * 0.76 + 11 * u); g.stroke();
    g.fillStyle = '#C9222C'; g.font = wk.font('Long Cang', Math.round(20 * u)); g.fillText('猫窝', w * 0.62, h * 0.86);
  }

  // ---------- 板面布局（板面坐标：画宽 W、画高 H 的比例；长度乘 u） ----------
  function layout(s) {
    const W = s.W, H = s.H, u = s.u;
    return {
      scene: { x: 0.5 * W, y: 0.235 * H, w: 330 * u, rot: -0.035, pin: 'red', seed: 1 },
      hub: [0.5 * W, 0.235 * H + 330 * u * 1.2 - 34 * u],
      clue: { x: 0.2 * W, y: 0.19 * H, w: 260 * u, rot: 0.05, pin: 'yellow', seed: 2 },
      cluePin: [0.2 * W + 116 * u, 0.19 * H + 276 * u],
      cat: { x: 0.165 * W, y: 0.625 * H, w: 270 * u, rot: -0.06, pin: 'blue', seed: 3 },
      kid: { x: 0.4 * W, y: 0.645 * H, w: 250 * u, rot: 0.045, pin: 'green', seed: 4 },
      dad: { x: 0.72 * W, y: 0.6 * H, w: 270 * u, rot: -0.03, pin: 'yellow', seed: 5 },
    };
  }

  // 时间表（全片秒）
  const T0 = {
    scene: [0.3, 1.4], sceneCap: [1.35, 2.0], miss: [1.9, 3.0], q: [2.6, 3.1],
    title: [4.1, 5.0], cat: [4.6, 5.7], kid: [5.0, 6.1], dad: [5.4, 6.5],
    nCat: [5.8, 6.8], nKid: [6.1, 7.1], nDad: [6.4, 7.4], map: [6.7, 7.5], times: [5.9, 6.9],
    hub: [6.35, 6.6], sCat: [6.6, 7.3], sKid: [6.9, 7.5], sDad: [7.2, 7.8],
    clue: [8.8, 9.9], cluePin: [9.95, 10.2], sClue: [10.1, 10.85], clueNote: [10.7, 11.2], clueNote2: [11.0, 11.45],
    sCulprit: [12.8, 13.5], ring: [13.4, 14.2], gotcha: [14.1, 14.7],
  };

  function views(s) {
    const W = s.W, H = s.H;
    return {
      open: { cx: 0.5 * W, cy: 0.42 * H, zoom: 1.55 }, open2: { cx: 0.5 * W, cy: 0.41 * H, zoom: 1.62 },
      full: { cx: 0.5 * W, cy: 0.5 * H, zoom: 1.0 },
      clue: { cx: 0.225 * W, cy: 0.35 * H, zoom: 2.1 }, clue2: { cx: 0.23 * W, cy: 0.35 * H, zoom: 2.16 },
      end: { cx: 0.47 * W, cy: 0.52 * H, zoom: 1.05 },
    };
  }

  wk.film = {
    /** 画一帧：只依赖全片时间 s.gt。 */
    play(ctx, s) {
      const t = s.gt, u = s.u, L = layout(s), V = views(s), seg = (k) => wk.seg(t, k[0], k[1]);
      const v = B.path([[0, 0, V.open], [3.3, 0, V.open2], [4.8, 3.5, V.full], [9.6, 7.8, V.clue], [11.3, 9.6, V.clue2], [13.1, 11.3, V.full], [15.5, 13.1, V.end]], t);
      B.view(ctx, s, v);
      B.board(ctx, s, { seed: 11 });
      // 标题纸条（胶带贴）
      B.scrap(ctx, s, { x: 0.5 * s.W, y: 0.105 * s.H, w: 430 * u, h: 84 * u, rot: -0.015, k: seg(T0.title), tape: true, lines: ['谁吃了蛋糕？'], size: 56 * u, seed: 9, torn: 'rl' });
      // 现场
      B.photo(ctx, s, { ...L.scene, k: seg(T0.scene), caption: '现场 · 下午 3:10', captionK: seg(T0.sceneCap) }, cake);
      B.note(ctx, s, { x: 0.655 * s.W, y: 0.27 * s.H, w: 200 * u, color: 'yellow', rot: 0.07, k: seg(T0.miss), lines: ['蛋糕', '少了一块！'], size: 40 * u, pin: 'red' });
      B.scrawl(ctx, '?', { x: 0.37 * s.W, y: 0.5 * s.H, size: 110 * u, color: P.marker, k: seg(T0.q), rot: -0.12 });
      // 嫌疑人
      B.photo(ctx, s, { ...L.cat, k: seg(T0.cat), caption: '嫌疑人 A · 咪咪' }, cat);
      B.photo(ctx, s, { ...L.kid, k: seg(T0.kid), caption: '嫌疑人 B · 小宇' }, kid);
      B.photo(ctx, s, { ...L.dad, k: seg(T0.dad), caption: '嫌疑人 C · 爸爸' }, dad);
      B.note(ctx, s, { x: 0.29 * s.W, y: 0.73 * s.H, w: 180 * u, color: 'green', rot: 0.08, k: seg(T0.nCat), lines: ['下午没人', '见过它'], size: 32 * u, pin: 'white' });
      B.note(ctx, s, { x: 0.515 * s.W, y: 0.75 * s.H, w: 180 * u, color: 'blue', rot: -0.07, k: seg(T0.nKid), lines: ['说自己', '在午睡'], size: 32 * u, pin: 'white' });
      B.note(ctx, s, { x: 0.865 * s.W, y: 0.68 * s.H, w: 180 * u, color: 'pink', rot: 0.06, k: seg(T0.nDad), lines: ['一直', '在开会'], size: 32 * u, pin: 'white' });
      B.map(ctx, s, { x: 0.83 * s.W, y: 0.3 * s.H, w: 330 * u, h: 250 * u, rot: 0.045, k: seg(T0.map), seed: 8 }, plan);
      B.scrap(ctx, s, { x: 0.705 * s.W, y: 0.49 * s.H, w: 290 * u, h: 96 * u, rot: 0.03, k: seg(T0.times), lines: ['15:00 蛋糕还在', '15:10 少了一块'], size: 30 * u, seed: 12, torn: 'rlb', tape: true });
      // 证物
      B.photo(ctx, s, { ...L.clue, k: seg(T0.clue), caption: '证物 · 桌上的爪印' }, prints);
      B.pin(ctx, s, { x: L.cluePin[0], y: L.cluePin[1], color: 'red', k: seg(T0.cluePin) });
      B.scrawl(ctx, '奶油爪印！', { x: 0.29 * s.W, y: 0.3 * s.H, size: 46 * u, color: P.marker, k: seg(T0.clueNote), rot: -0.06, maxW: 230 * u });
      B.scrawl(ctx, '一共五个', { x: 0.295 * s.W, y: 0.36 * s.H, size: 34 * u, color: P.ink, k: seg(T0.clueNote2), rot: -0.05, maxW: 210 * u });
      // 红线
      B.pin(ctx, s, { x: L.hub[0], y: L.hub[1], color: 'red', k: seg(T0.hub) });
      B.string(ctx, s, L.hub, [L.cat.x, L.cat.y], { k: seg(T0.sCat), sag: 0.1 });
      B.string(ctx, s, L.hub, [L.kid.x, L.kid.y], { k: seg(T0.sKid), sag: 0.13 });
      B.string(ctx, s, L.hub, [L.dad.x, L.dad.y], { k: seg(T0.sDad), sag: 0.1 });
      B.string(ctx, s, L.hub, L.cluePin, { k: seg(T0.sClue), sag: 0.09 });
      B.string(ctx, s, L.cluePin, [L.cat.x, L.cat.y], { k: seg(T0.sCulprit), sag: 0.07 });
      // 结论：红笔圈出猫
      const ch = 270 * u * 1.2, cy = L.cat.y - 0.07 * ch + ch / 2 - 14 * u;
      B.circle(ctx, s, { x: L.cat.x, y: cy, rx: 182 * u, ry: 196 * u, k: seg(T0.ring), seed: 7, rot: -0.06 });
      B.scrawl(ctx, '就是它！', { x: 0.07 * s.W, y: 0.548 * s.H, size: 54 * u, color: P.marker, k: seg(T0.gotcha), rot: -0.1 });
      B.lamp(ctx, s);
      B.end(ctx);
      B.finish(ctx, s);
      B.sample(ctx, s);
    },
  };
})();
