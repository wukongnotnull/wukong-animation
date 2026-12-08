/* 表格动画 · 风格积木 —— 挂在 wk.sheet 下。依赖 wk.c2d（canvas2d）。
 * 一张原创的电子表格界面：标题栏、工具栏、编辑栏（名称框 + fx + 公式）、列标 A/B/C、行号、浅灰网格、
 * 选中框与右下角填充柄、引用框、蚂蚁线、右键菜单、条件格式色阶、浮出的图表卡与迷你折线、鼠标光标。
 * 用法：
 *   const S = wk.sheet, K = S.palette;
 *   const L = S.layout({ x: 80, y: 174, head: 46, colHead: 26, rowH: 24, cols: [120, 100, 120], rows: 33 });
 *   S.grid(ctx, L, { sel: { c0: 2, r0: 1, c1: 2, r1: 1 } });
 *   S.text(ctx, L, 0, 0, '日期', { bold: true });
 *   S.select(ctx, L, { c0: 2, r0: 1, c1: 2, r1: 1 });
 *   S.formulaBar(ctx, { x, y, w, h, name: 'C2', text: '=B2*18', caret: S.caret(t) });
 *   S.cursor(ctx, x, y, { kind: 'arrow', press: k });
 * 坐标都是画布像素（示范片在 1920×1080 的设计坐标里画，由取景统一缩放）。
 * 随机只来自 seed；每帧结果只取决于传入的进度。
 */
(function () {
  'use strict';
  const S = (wk.sheet = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = {
    desk: '#E6E3DC', // 桌面底
    chrome: '#F5F6F8', // 窗口栏
    line: '#D3D7DD', // 栏与栏之间的分隔线
    grid: '#E2E5E9', // 单元格网格
    head: '#F0F2F5', // 列标 / 行号底
    headOn: '#DCE3FA', // 选中的列标 / 行号
    headText: '#6A717C',
    cell: '#FFFFFF',
    ink: '#1F242B',
    sub: '#8B929C',
    accent: '#3B5BDB', // 选中框、填充柄、图表
    tint: '#EAF0FF', // 选区底、菜单悬停
    band: '#EEF2FB', // 表头行底
    ref: '#E2703A', // 公式里的第一个引用
    ref2: '#2E9E74', // 第二个引用
    heat: ['#FFF6DD', '#FCD690', '#F39B5B', '#D6533A'], // 条件格式色阶：少 → 多
  };
  const K = S.palette;

  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (c) => '#' + c.map((v) => Math.round(wk.clamp(v / 255) * 255).toString(16).padStart(2, '0')).join('');
  /** 两色（#rrggbb）按 k 混合，返回 #rrggbb。 */
  S.mix = function (a, b, k) {
    const A = hex(a), B = hex(b), x = wk.clamp(k);
    return toHex(A.map((v, i) => v + (B[i] - v) * x));
  };
  /** 色阶：k 0..1 → 从浅到深的四段色。 */
  S.heat = function (k) {
    const st = K.heat, x = wk.clamp(k) * (st.length - 1), i = Math.min(st.length - 2, Math.floor(x));
    return S.mix(st[i], st[i + 1], x - i);
  };
  const alpha = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
  S.rgba = alpha;

  /** 回弹进度（弹出用）。 */
  S.pop = function (k) {
    const x = wk.clamp(k);
    if (x <= 0) return 0;
    const c1 = 1.6, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  const CJK = /[\u3000-\u9fff\uff00-\uffef]/;
  /** 字体：含中文用思源黑体，纯数字与字母用 Inter，公式用 JetBrains Mono。 */
  S.font = function (text, size, weight = '', mono = false) {
    const fam = mono ? 'JetBrains Mono' : CJK.test(text) ? 'Noto Sans SC' : 'Inter';
    return wk.font(fam, Math.round(size * 100) / 100, weight);
  };
  /** 千分位。 */
  S.fmt = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  /** 逐字敲入：从 t0 起每秒 cps 个字。 */
  S.typed = (text, t, t0, cps = 8) => [...text].slice(0, Math.max(0, Math.floor((t - t0) * cps + 1e-6))).join('');
  /** 插入点闪烁（周期 1 秒，亮 0.6 秒）。 */
  S.caret = (t) => ((t % 1) + 1) % 1 < 0.6;
  /** 列标：0 → A，25 → Z，26 → AA。 */
  S.letter = function (c) {
    let s = '';
    for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  };

  /**
   * 表格版面：行号栏宽 head、列标栏高 colHead、行高 rowH、各列宽 cols、行数 rows。
   * 返回 { cell(c, r), range(c0, r0, c1, r1), name(c, r), gx, gy, right, bottom, xs, … }；r 从 0 起（第 0 行即行号 1）。
   * @param {{x:number, y:number, head:number, colHead:number, rowH:number, cols:number[], rows:number}} o
   */
  S.layout = function (o) {
    const xs = [o.x + o.head];
    for (const w of o.cols) xs.push(xs[xs.length - 1] + w);
    const gy = o.y + o.colHead;
    const L = { ...o, xs, gx: xs[0], gy, right: xs[xs.length - 1], bottom: gy + o.rows * o.rowH };
    L.cell = (c, r) => ({ x: xs[c], y: gy + r * o.rowH, w: o.cols[c], h: o.rowH });
    L.range = (c0, r0, c1, r1) => ({ x: xs[Math.min(c0, c1)], y: gy + Math.min(r0, r1) * o.rowH, w: xs[Math.max(c0, c1) + 1] - xs[Math.min(c0, c1)], h: (Math.abs(r1 - r0) + 1) * o.rowH });
    L.name = (c, r) => S.letter(c) + (r + 1);
    return L;
  };

  /** 窗口：圆角、柔和投影，返回内容区。 */
  S.window = function (ctx, o) {
    ctx.save();
    ctx.shadowColor = 'rgba(40,36,30,0.22)';
    ctx.shadowBlur = o.shadow ?? 46;
    ctx.shadowOffsetY = (o.shadow ?? 46) * 0.35;
    ctx.fillStyle = K.cell;
    ctx.beginPath();
    ctx.roundRect(o.x, o.y, o.w, o.h, o.r ?? 12);
    ctx.fill();
    ctx.restore();
  };

  /** 桌面底：暖灰，带极淡的纸纹（缓存）。 */
  S.desk = function (ctx, s) {
    ctx.drawImage(wk.c2d.paper(s.W, s.H, { color: K.desk, seed: 113, mottle: 0.012, fibers: 0, grain: 0.012 }), 0, 0);
  };

  /** 标题栏：文档图标、文档名、保存状态，右侧三个窗口按钮（中性灰）。 */
  S.titleBar = function (ctx, o) {
    const { x, y, w, h } = o;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [o.r ?? 12, o.r ?? 12, 0, 0]);
    ctx.fillStyle = K.chrome;
    ctx.fill();
    ctx.fillStyle = K.line;
    ctx.fillRect(x, y + h - 1, w, 1);
    // 文档图标：圆角方块里一个 3×3 小网格
    const ix = x + h * 0.45, iy = y + h * 0.22, is = h * 0.56;
    ctx.fillStyle = K.accent;
    ctx.beginPath();
    ctx.roundRect(ix, iy, is, is, is * 0.18);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, is * 0.07);
    ctx.beginPath();
    for (let i = 1; i < 3; i++) {
      ctx.moveTo(ix + is * 0.2, iy + (is * (i + 0.5)) / 3.5 + is * 0.05);
      ctx.lineTo(ix + is * 0.8, iy + (is * (i + 0.5)) / 3.5 + is * 0.05);
      ctx.moveTo(ix + is * 0.2 + (is * 0.6 * i) / 3, iy + is * 0.22);
      ctx.lineTo(ix + is * 0.2 + (is * 0.6 * i) / 3, iy + is * 0.8);
    }
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = S.font(o.title, h * 0.4, '500');
    ctx.fillStyle = K.ink;
    ctx.fillText(o.title, ix + is + h * 0.35, y + h / 2);
    const tw = ctx.measureText(o.title).width;
    if (o.status) {
      ctx.font = S.font(o.status, h * 0.32);
      ctx.fillStyle = K.sub;
      ctx.fillText(o.status, ix + is + h * 0.35 + tw + h * 0.5, y + h / 2 + 1);
    }
    // 窗口按钮：一横、一方、一叉
    ctx.strokeStyle = K.headText;
    ctx.lineWidth = Math.max(1, h * 0.04);
    const bx = x + w - h * 2.6, by = y + h / 2, bs = h * 0.18;
    ctx.beginPath();
    ctx.moveTo(bx - bs, by); ctx.lineTo(bx + bs, by);
    ctx.rect(bx + h * 0.8 - bs, by - bs, bs * 2, bs * 2);
    ctx.moveTo(bx + h * 1.6 - bs, by - bs); ctx.lineTo(bx + h * 1.6 + bs, by + bs);
    ctx.moveTo(bx + h * 1.6 + bs, by - bs); ctx.lineTo(bx + h * 1.6 - bs, by + bs);
    ctx.stroke();
    ctx.restore();
  };

  // 工具栏图标：每个是 (ctx, 中心 x, 中心 y, 尺寸 r) 的线描小图形
  const ICON = {
    undo(g, x, y, r) { g.beginPath(); g.arc(x + r * 0.1, y + r * 0.15, r * 0.55, Math.PI * 1.05, Math.PI * 2.2); g.stroke(); g.beginPath(); g.moveTo(x - r * 0.65, y - r * 0.35); g.lineTo(x - r * 0.45, y + r * 0.2); g.lineTo(x + 0.05 * r, y - r * 0.05); g.stroke(); },
    redo(g, x, y, r) { g.save(); g.translate(x * 2, 0); g.scale(-1, 1); ICON.undo(g, x, y, r); g.restore(); },
    brush(g, x, y, r) { g.strokeRect(x - r * 0.6, y - r * 0.7, r * 1.1, r * 0.5); g.beginPath(); g.moveTo(x + r * 0.5, y - r * 0.45); g.lineTo(x + r * 0.7, y - r * 0.45); g.lineTo(x + r * 0.7, y - r * 0.05); g.lineTo(x, y - r * 0.05); g.lineTo(x, y + r * 0.75); g.stroke(); },
    bold(g, x, y, r) { g.font = wk.font('Inter', Math.round(r * 1.5), '800'); g.fillText('B', x, y + r * 0.05); },
    italic(g, x, y, r) { g.font = wk.font('Inter', Math.round(r * 1.5), 'italic 500'); g.fillText('I', x, y + r * 0.05); },
    strike(g, x, y, r) { g.font = wk.font('Inter', Math.round(r * 1.4), '500'); g.fillText('S', x, y + r * 0.05); g.beginPath(); g.moveTo(x - r * 0.6, y); g.lineTo(x + r * 0.6, y); g.stroke(); },
    bucket(g, x, y, r) { g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.1); g.lineTo(x - r * 0.05, y - r * 0.75); g.lineTo(x + r * 0.6, y - r * 0.1); g.lineTo(x - r * 0.05, y + r * 0.55); g.closePath(); g.stroke(); g.fillStyle = K.heat[2]; g.fillRect(x - r * 0.8, y + r * 0.72, r * 1.6, r * 0.22); g.fillStyle = K.headText; },
    borders(g, x, y, r) { g.strokeRect(x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4); g.beginPath(); g.moveTo(x, y - r * 0.7); g.lineTo(x, y + r * 0.7); g.moveTo(x - r * 0.7, y); g.lineTo(x + r * 0.7, y); g.stroke(); },
    align(g, x, y, r) { g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(x - r * 0.7, y - r * 0.6 + i * r * 0.4); g.lineTo(x + (i % 2 ? r * 0.2 : r * 0.7), y - r * 0.6 + i * r * 0.4); } g.stroke(); },
    pct(g, x, y, r) { g.font = wk.font('Inter', Math.round(r * 1.4), '600'); g.fillText('%', x, y + r * 0.05); },
    dec(g, x, y, r) { g.font = wk.font('Inter', Math.round(r * 1.05), '600'); g.fillText('.0', x - r * 0.2, y + r * 0.05); g.beginPath(); g.moveTo(x + r * 0.35, y + r * 0.55); g.lineTo(x + r * 0.85, y + r * 0.55); g.stroke(); },
    sort(g, x, y, r) { g.beginPath(); g.moveTo(x - r * 0.45, y - r * 0.75); g.lineTo(x - r * 0.45, y + r * 0.75); g.moveTo(x - r * 0.8, y + r * 0.4); g.lineTo(x - r * 0.45, y + r * 0.75); g.lineTo(x - r * 0.1, y + r * 0.4); for (let i = 0; i < 3; i++) { g.moveTo(x + r * 0.15, y - r * 0.55 + i * r * 0.5); g.lineTo(x + r * (0.45 + i * 0.2), y - r * 0.55 + i * r * 0.5); } g.stroke(); },
    filter(g, x, y, r) { g.beginPath(); g.moveTo(x - r * 0.75, y - r * 0.65); g.lineTo(x + r * 0.75, y - r * 0.65); g.lineTo(x + r * 0.15, y + r * 0.05); g.lineTo(x + r * 0.15, y + r * 0.7); g.lineTo(x - r * 0.15, y + r * 0.55); g.lineTo(x - r * 0.15, y + r * 0.05); g.closePath(); g.stroke(); },
    sum(g, x, y, r) { g.beginPath(); g.moveTo(x + r * 0.6, y - r * 0.7); g.lineTo(x - r * 0.6, y - r * 0.7); g.lineTo(x + r * 0.05, y); g.lineTo(x - r * 0.6, y + r * 0.7); g.lineTo(x + r * 0.6, y + r * 0.7); g.stroke(); },
    chart(g, x, y, r) { g.beginPath(); g.moveTo(x - r * 0.8, y - r * 0.8); g.lineTo(x - r * 0.8, y + r * 0.8); g.lineTo(x + r * 0.8, y + r * 0.8); g.stroke(); g.fillStyle = K.accent; [0.5, 1.1, 0.8].forEach((hh, i) => g.fillRect(x - r * 0.5 + i * r * 0.45, y + r * 0.65 - hh * r, r * 0.3, hh * r)); g.fillStyle = K.headText; },
    scale(g, x, y, r) { K.heat.forEach((c, i) => { g.fillStyle = c; g.fillRect(x - r * 0.8, y - r * 0.8 + i * r * 0.4, r * 1.6, r * 0.4); }); g.strokeRect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6); g.fillStyle = K.headText; },
  };
  S.icons = Object.keys(ICON);

  /**
   * 工具栏：一排线描图标按钮，分组之间有竖线；hot 为高亮的图标名，press 0..1 为按下的进度。
   * @param {{x:number, y:number, w:number, h:number, items?:(string|'|')[], hot?:string, press?:number, font?:string}} o
   */
  S.toolbar = function (ctx, o) {
    const { x, y, w, h } = o;
    const items = o.items || ['undo', 'redo', 'brush', '|', 'font', '|', 'bold', 'italic', 'strike', '|', 'bucket', 'borders', 'align', '|', 'pct', 'dec', '|', 'sort', 'filter', '|', 'sum', 'chart', 'scale'];
    ctx.save();
    ctx.fillStyle = K.chrome;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = K.line;
    ctx.fillRect(x, y + h - 1, w, 1);
    const r = h * 0.2, step = h * 0.86;
    let cx = x + h * 0.6;
    ctx.lineWidth = Math.max(1, h * 0.035);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const it of items) {
      if (it === '|') {
        ctx.fillStyle = K.line;
        ctx.fillRect(cx - step * 0.15, y + h * 0.25, 1, h * 0.5);
        cx += step * 0.3;
        continue;
      }
      if (it === 'font') {
        // 字体与字号下拉框
        const fw = h * 2.6;
        ctx.strokeStyle = K.line;
        ctx.beginPath(); ctx.roundRect(cx - step * 0.35, y + h * 0.2, fw, h * 0.6, h * 0.12); ctx.stroke();
        ctx.fillStyle = K.ink;
        ctx.font = S.font(o.font || '默认字体', h * 0.27);
        ctx.textAlign = 'left';
        ctx.fillText(o.font || '默认字体', cx - step * 0.35 + h * 0.2, y + h / 2 + 1);
        ctx.textAlign = 'center';
        ctx.strokeStyle = K.headText;
        const ax = cx - step * 0.35 + fw - h * 0.3;
        ctx.beginPath(); ctx.moveTo(ax - r * 0.4, y + h / 2 - r * 0.2); ctx.lineTo(ax, y + h / 2 + r * 0.2); ctx.lineTo(ax + r * 0.4, y + h / 2 - r * 0.2); ctx.stroke();
        cx += fw + step * 0.2;
        continue;
      }
      if (o.hot === it) {
        ctx.fillStyle = S.mix(K.headOn, K.accent, (o.press ?? 0) * 0.35);
        ctx.beginPath(); ctx.roundRect(cx - step * 0.4, y + h * 0.16, step * 0.8, h * 0.68, h * 0.14); ctx.fill();
      }
      ctx.strokeStyle = o.hot === it ? K.accent : K.headText;
      ctx.fillStyle = o.hot === it ? K.accent : K.headText;
      ICON[it](ctx, cx, y + h / 2, r);
      cx += step;
    }
    ctx.restore();
  };

  /** 把公式拆成片段：引用（A1、B2:B31）按出现顺序配色。 */
  function tokens(text, colors) {
    const out = [], re = /\$?[A-Z]{1,2}\$?\d+(?::\$?[A-Z]{1,2}\$?\d+)?/g;
    let last = 0, n = 0, m;
    if (!text.startsWith('=')) return [{ text, color: K.ink }];
    while ((m = re.exec(text))) {
      if (m.index > last) out.push({ text: text.slice(last, m.index), color: K.ink });
      out.push({ text: m[0], color: colors[n++ % colors.length] });
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push({ text: text.slice(last), color: K.ink });
    return out;
  }
  S.refs = function (text) {
    return (text.match(/\$?[A-Z]{1,2}\$?\d+(?::\$?[A-Z]{1,2}\$?\d+)?/g) || []);
  };

  /**
   * 编辑栏：名称框（当前单元格名）、取消 / 确认（编辑中）、fx、公式。公式里的引用按出现顺序上色。
   * @param {{x:number, y:number, w:number, h:number, name:string, text:string, caret?:boolean, editing?:boolean, colors?:string[]}} o
   */
  S.formulaBar = function (ctx, o) {
    const { x, y, w, h } = o;
    ctx.save();
    ctx.fillStyle = K.cell;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = K.line;
    ctx.fillRect(x, y + h - 1, w, 1);
    const nb = h * 2.5;
    ctx.strokeStyle = K.line;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x + h * 0.25, y + h * 0.17, nb, h * 0.66, h * 0.1); ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = S.font(o.name, h * 0.36, '500');
    ctx.fillStyle = K.ink;
    ctx.fillText(o.name, x + h * 0.5, y + h / 2 + 1);
    // 下拉箭头
    ctx.strokeStyle = K.headText;
    ctx.lineWidth = Math.max(1, h * 0.035);
    const ax = x + h * 0.25 + nb - h * 0.35;
    ctx.beginPath(); ctx.moveTo(ax - h * 0.08, y + h * 0.45); ctx.lineTo(ax, y + h * 0.55); ctx.lineTo(ax + h * 0.08, y + h * 0.45); ctx.stroke();
    let fx = x + h * 0.25 + nb + h * 0.4;
    ctx.fillStyle = K.line;
    ctx.fillRect(fx, y + h * 0.2, 1, h * 0.6);
    fx += h * 0.4;
    if (o.editing) {
      // 取消（叉）与确认（勾）
      ctx.strokeStyle = K.headText;
      ctx.lineWidth = Math.max(1, h * 0.045);
      const q = h * 0.13;
      ctx.beginPath(); ctx.moveTo(fx + h * 0.2 - q, y + h / 2 - q); ctx.lineTo(fx + h * 0.2 + q, y + h / 2 + q); ctx.moveTo(fx + h * 0.2 + q, y + h / 2 - q); ctx.lineTo(fx + h * 0.2 - q, y + h / 2 + q); ctx.stroke();
      ctx.strokeStyle = K.accent;
      ctx.beginPath(); ctx.moveTo(fx + h * 0.75 - q, y + h / 2); ctx.lineTo(fx + h * 0.75 - q * 0.2, y + h / 2 + q * 0.8); ctx.lineTo(fx + h * 0.75 + q * 1.1, y + h / 2 - q); ctx.stroke();
    }
    fx += h * 1.1;
    ctx.font = wk.font('Inter', Math.round(h * 0.4), 'italic 500');
    ctx.fillStyle = K.sub;
    ctx.fillText('fx', fx, y + h / 2 + 1);
    fx += h * 0.85;
    ctx.fillStyle = K.line;
    ctx.fillRect(fx - h * 0.2, y + h * 0.2, 1, h * 0.6);
    fx += h * 0.15;
    const isF = o.text.startsWith('=');
    let tx = fx;
    for (const tk of o.editing ? tokens(o.text, o.colors || [K.ref, K.ref2]) : [{ text: o.text, color: K.ink }]) {
      ctx.font = S.font(tk.text, h * 0.4, isF ? '500' : '', isF);
      ctx.fillStyle = tk.color;
      ctx.fillText(tk.text, tx, y + h / 2 + 1);
      tx += ctx.measureText(tk.text).width;
    }
    if (o.caret) {
      ctx.fillStyle = K.ink;
      ctx.fillRect(tx + 1, y + h * 0.24, Math.max(1, h * 0.04), h * 0.52);
    }
    ctx.restore();
    return { textX: fx, endX: tx };
  };

  /**
   * 网格：白底单元格、浅灰网格线、列标与行号。sel 为选区（列标、行号随之染色）；cols 为整列选中的列号数组。
   * @param {object} L S.layout 的结果
   * @param {{sel?:{c0:number,r0:number,c1:number,r1:number}, cols?:number[], fromRow?:number, toRow?:number}} [o]
   */
  S.grid = function (ctx, L, o = {}) {
    const sel = o.sel, r0 = o.fromRow ?? 0, r1 = Math.min(L.rows, o.toRow ?? L.rows);
    const y0 = L.gy + r0 * L.rowH, y1 = L.gy + r1 * L.rowH;
    ctx.save();
    ctx.fillStyle = K.cell;
    ctx.fillRect(L.gx, y0, L.right - L.gx, y1 - y0);
    // 列标栏与行号栏
    ctx.fillStyle = K.head;
    ctx.fillRect(L.x, L.y, L.right - L.x, L.colHead);
    ctx.fillRect(L.x, y0, L.head, y1 - y0);
    const inC = (c) => (sel && c >= Math.min(sel.c0, sel.c1) && c <= Math.max(sel.c0, sel.c1)) || (o.cols && o.cols.includes(c));
    const inR = (r) => (sel && r >= Math.min(sel.r0, sel.r1) && r <= Math.max(sel.r0, sel.r1)) || (o.cols && o.cols.length > 0);
    ctx.fillStyle = K.headOn;
    for (let c = 0; c < L.cols.length; c++) if (inC(c)) ctx.fillRect(L.xs[c], L.y, L.cols[c], L.colHead);
    for (let r = r0; r < r1; r++) if (inR(r)) ctx.fillRect(L.x, L.gy + r * L.rowH, L.head, L.rowH);
    // 网格线
    ctx.fillStyle = K.grid;
    for (let r = r0; r <= r1; r++) ctx.fillRect(L.gx, L.gy + r * L.rowH - 0.5, L.right - L.gx, 1);
    for (let c = 0; c <= L.cols.length; c++) ctx.fillRect(L.xs[c] - 0.5, y0, 1, y1 - y0);
    // 列标、行号的分隔
    ctx.fillStyle = K.line;
    for (let c = 0; c <= L.cols.length; c++) ctx.fillRect(L.xs[c] - 0.5, L.y, 1, L.colHead);
    for (let r = r0; r <= r1; r++) ctx.fillRect(L.x, L.gy + r * L.rowH - 0.5, L.head, 1);
    ctx.fillRect(L.x, L.gy - 1, L.right - L.x, 1);
    ctx.fillRect(L.gx - 1, L.y, 1, y1 - L.y);
    // 选中列标、行号下的一道强调线
    ctx.fillStyle = K.accent;
    for (let c = 0; c < L.cols.length; c++) if (inC(c)) ctx.fillRect(L.xs[c], L.gy - 2.5, L.cols[c], 2.5);
    for (let r = r0; r < r1; r++) if (inR(r)) ctx.fillRect(L.gx - 2.5, L.gy + r * L.rowH, 2.5, L.rowH);
    // 左上角小三角
    ctx.fillStyle = '#C3C8D0';
    ctx.beginPath(); ctx.moveTo(L.gx - 5, L.gy - 5 - L.colHead * 0.4); ctx.lineTo(L.gx - 5, L.gy - 5); ctx.lineTo(L.gx - 5 - L.colHead * 0.4, L.gy - 5); ctx.closePath(); ctx.fill();
    // 字
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = L.rowH * 0.5;
    for (let c = 0; c < L.cols.length; c++) {
      ctx.font = wk.font('Inter', Math.round(fs * 100) / 100, inC(c) ? '600' : '');
      ctx.fillStyle = inC(c) ? K.accent : K.headText;
      ctx.fillText(S.letter(c), L.xs[c] + L.cols[c] / 2, L.y + L.colHead / 2 + 1);
    }
    for (let r = r0; r < r1; r++) {
      ctx.font = wk.font('Inter', Math.round(fs * 0.94 * 100) / 100, inR(r) ? '600' : '');
      ctx.fillStyle = inR(r) ? K.accent : K.headText;
      ctx.fillText(String(r + 1), L.x + L.head / 2, L.gy + (r + 0.5) * L.rowH + 1);
    }
    ctx.restore();
  };

  /** 给单元格（或选区）铺底色。 */
  S.fill = function (ctx, rect, color) {
    ctx.fillStyle = color;
    ctx.fillRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
  };

  /**
   * 单元格文字：数字右对齐、文字左对齐；pop 0..1 让字刚敲进去时轻微放大回落。
   * @param {{align?:'left'|'right'|'center', bold?:boolean, color?:string, size?:number, fill?:string, pop?:number, mono?:boolean}} [o]
   */
  S.text = function (ctx, L, c, r, str, o = {}) {
    const R = L.cell(c, r);
    if (o.fill) S.fill(ctx, R, o.fill);
    if (!str) return;
    const num = /^[-+¥\d.,%]+$/.test(str) && !str.startsWith('=');
    const al = o.align || (num ? 'right' : 'left');
    const size = o.size ?? L.rowH * 0.56, pad = L.rowH * 0.3;
    ctx.save();
    ctx.font = S.font(str, size, o.bold ? '700' : '', o.mono);
    ctx.fillStyle = o.color || K.ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = al;
    const x = al === 'left' ? R.x + pad : al === 'right' ? R.x + R.w - pad : R.x + R.w / 2, y = R.y + R.h / 2 + 1;
    if (o.pop !== undefined && o.pop < 1) {
      const sc = 1 + 0.18 * Math.sin(wk.clamp(o.pop) * Math.PI);
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillText(str, 0, 0);
    } else ctx.fillText(str, x, y);
    ctx.restore();
  };

  /** 选区底色（活动单元格保持白色）。画在文字之前。 */
  S.tint = function (ctx, L, rg, active) {
    const R = L.range(rg.c0, rg.r0, rg.c1, rg.r1);
    if (rg.c0 === rg.c1 && rg.r0 === rg.r1) return;
    ctx.save();
    ctx.fillStyle = S.rgba(K.accent, 0.1);
    ctx.beginPath();
    ctx.rect(R.x, R.y, R.w, R.h);
    if (active) { const A = L.cell(active.c, active.r); ctx.rect(A.x + A.w, A.y, -A.w, A.h); }
    ctx.fill('evenodd');
    ctx.restore();
  };

  /**
   * 选中框：粗边框 + 右下角填充柄。可直接给矩形 rect（拖动中的选区）。
   * @param {{c0:number,r0:number,c1:number,r1:number}|null} rg
   * @param {{rect?:{x:number,y:number,w:number,h:number}, handle?:boolean, color?:string, width?:number}} [o]
   */
  S.select = function (ctx, L, rg, o = {}) {
    const R = o.rect || L.range(rg.c0, rg.r0, rg.c1, rg.r1);
    const lw = o.width ?? 2.4, col = o.color || K.accent;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.strokeRect(R.x, R.y, R.w, R.h);
    if (o.handle !== false) {
      const q = lw * 3;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(R.x + R.w - q / 2 - 1.5, R.y + R.h - q / 2 - 1.5, q + 3, q + 3);
      ctx.fillStyle = col;
      ctx.fillRect(R.x + R.w - q / 2, R.y + R.h - q / 2, q, q);
    }
    ctx.restore();
    return R;
  };

  /** 蚂蚁线：虚线框，虚线随 t 缓缓流动（复制、拖动填充的预览框）。 */
  S.ants = function (ctx, R, t, o = {}) {
    ctx.save();
    ctx.strokeStyle = o.color || K.accent;
    ctx.lineWidth = o.width ?? 1.8;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -t * 24;
    ctx.strokeRect(R.x, R.y, R.w, R.h);
    ctx.restore();
  };

  /** 引用框：编辑公式时被引用的单元格，细彩框 + 淡底 + 四角小方块。 */
  S.refBox = function (ctx, R, color, k = 1) {
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha = wk.clamp(k);
    ctx.fillStyle = S.rgba(color, 0.12);
    ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(R.x + 1, R.y + 1, R.w - 2, R.h - 2);
    ctx.fillStyle = color;
    const q = 4.5;
    for (const [x, y] of [[R.x, R.y], [R.x + R.w, R.y], [R.x, R.y + R.h], [R.x + R.w, R.y + R.h]]) ctx.fillRect(x - q / 2, y - q / 2, q, q);
    ctx.restore();
  };

  /** 单元格里正在编辑：白底、文字后跟插入点（公式引用上色）。 */
  S.editCell = function (ctx, L, c, r, text, o = {}) {
    const R = L.cell(c, r), size = L.rowH * 0.56, pad = L.rowH * 0.3, isF = text.startsWith('=');
    ctx.save();
    ctx.fillStyle = K.cell;
    ctx.fillRect(R.x + 1, R.y + 1, R.w - 2, R.h - 2);
    ctx.textBaseline = 'middle';
    let x = R.x + pad;
    for (const tk of tokens(text, o.colors || [K.ref, K.ref2])) {
      ctx.font = S.font(tk.text, size, isF ? '500' : '', isF);
      ctx.fillStyle = tk.color;
      ctx.fillText(tk.text, x, R.y + R.h / 2 + 1);
      x += ctx.measureText(tk.text).width;
    }
    if (o.caret) { ctx.fillStyle = K.ink; ctx.fillRect(x + 1, R.y + R.h * 0.2, 1.4, R.h * 0.6); }
    ctx.restore();
  };

  /**
   * 鼠标光标：arrow 箭头、cross 填充柄十字、plus 选格空心十字；press 0..1 为点击时外扩的一圈。
   * @param {{kind?:'arrow'|'cross'|'plus', press?:number, size?:number}} [o]
   */
  S.cursor = function (ctx, x, y, o = {}) {
    const sz = o.size ?? 26, kind = o.kind || 'arrow', pr = o.press ?? 0;
    ctx.save();
    if (pr > 0 && pr < 1) {
      ctx.strokeStyle = S.rgba(K.accent, 0.55 * (1 - pr));
      ctx.lineWidth = sz * 0.12;
      ctx.beginPath(); ctx.arc(x, y, sz * (0.25 + pr * 0.75), 0, TAU); ctx.stroke();
    }
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    if (kind === 'arrow') {
      const k = sz / 22;
      ctx.scale(k, k);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, 17.5); ctx.lineTo(4.2, 13.6); ctx.lineTo(7.2, 20.4); ctx.lineTo(10.2, 19.1); ctx.lineTo(7.3, 12.5); ctx.lineTo(12.8, 12.3); ctx.closePath();
      ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1.4; ctx.strokeStyle = K.ink; ctx.stroke();
    } else if (kind === 'cross') {
      const a = sz * 0.36, b = sz * 0.05;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-a - 1.5, -b - 1.5, 2 * a + 3, 2 * b + 3); ctx.fillRect(-b - 1.5, -a - 1.5, 2 * b + 3, 2 * a + 3);
      ctx.fillStyle = K.ink;
      ctx.fillRect(-a, -b, 2 * a, 2 * b); ctx.fillRect(-b, -a, 2 * b, 2 * a);
    } else {
      const a = sz * 0.42, b = sz * 0.13;
      ctx.beginPath();
      ctx.moveTo(-b, -a); ctx.lineTo(b, -a); ctx.lineTo(b, -b); ctx.lineTo(a, -b); ctx.lineTo(a, b); ctx.lineTo(b, b); ctx.lineTo(b, a); ctx.lineTo(-b, a); ctx.lineTo(-b, b); ctx.lineTo(-a, b); ctx.lineTo(-a, -b); ctx.lineTo(-b, -b); ctx.closePath();
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.lineWidth = 1.3; ctx.strokeStyle = K.ink; ctx.stroke();
    }
    ctx.restore();
  };

  /** 白色卡片：圆角、投影；pop 0..1 从锚点 (ax, ay) 弹出。draw() 在卡片坐标里画内容。 */
  S.card = function (ctx, o, draw) {
    const p = o.pop ?? 1;
    if (p <= 0) return;
    const sc = S.pop(p), ax = o.ax ?? o.x, ay = o.ay ?? o.y;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(0.6 + 0.4 * sc, 0.6 + 0.4 * sc);
    ctx.translate(-ax, -ay);
    ctx.globalAlpha *= wk.clamp(p * 3);
    ctx.save();
    ctx.shadowColor = 'rgba(30,34,44,0.20)';
    ctx.shadowBlur = o.shadow ?? 28;
    ctx.shadowOffsetY = (o.shadow ?? 28) * 0.3;
    ctx.fillStyle = K.cell;
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, o.r ?? 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = o.border || K.line;
    ctx.lineWidth = o.borderWidth ?? 1;
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, o.r ?? 10); ctx.stroke();
    if (draw) draw(ctx);
    ctx.restore();
  };

  /**
   * 右键菜单：items = [{ label, hot, more, swatch, key }]；sub 为挂在 hot 项右侧的子菜单（同样结构）。
   * @param {{x:number, y:number, w:number, ih:number, items:object[], pop?:number, sub?:{w:number, items:object[], pop?:number}}} o
   */
  S.menu = function (ctx, o) {
    const ih = o.ih, h = ih * o.items.length + ih * 0.4;
    S.card(ctx, { x: o.x, y: o.y, w: o.w, h, pop: o.pop, ax: o.x, ay: o.y, r: 8, shadow: 22 }, (g) => {
      o.items.forEach((it, i) => {
        const y = o.y + ih * 0.2 + i * ih;
        if (it.sep) { g.fillStyle = K.line; g.fillRect(o.x + ih * 0.3, y + ih / 2, o.w - ih * 0.6, 1); return; }
        if (it.hot) { g.fillStyle = K.tint; g.beginPath(); g.roundRect(o.x + 4, y + 2, o.w - 8, ih - 4, 5); g.fill(); }
        g.textBaseline = 'middle';
        g.font = S.font(it.label, ih * 0.42, it.hot ? '500' : '');
        g.fillStyle = it.hot ? K.accent : K.ink;
        g.fillText(it.label, o.x + ih * 0.5, y + ih / 2 + 1);
        if (it.swatch) {
          const sw = o.w - ih * 1.0 - (it.label ? g.measureText(it.label).width + ih * 0.4 : 0), sx = o.x + o.w - ih * 0.5 - sw;
          const stops = it.swatch;
          stops.forEach((c, j) => { g.fillStyle = c; g.fillRect(sx + (sw * j) / stops.length, y + ih * 0.28, sw / stops.length + 0.5, ih * 0.44); });
          g.strokeStyle = it.hot ? K.accent : K.line; g.lineWidth = it.hot ? 1.6 : 1; g.strokeRect(sx, y + ih * 0.28, sw, ih * 0.44);
        }
        if (it.more) {
          g.strokeStyle = K.headText; g.lineWidth = 1.4;
          const ax = o.x + o.w - ih * 0.45;
          g.beginPath(); g.moveTo(ax - 3, y + ih / 2 - 5); g.lineTo(ax + 2, y + ih / 2); g.lineTo(ax - 3, y + ih / 2 + 5); g.stroke();
        }
        if (it.key) { g.font = S.font(it.key, ih * 0.36); g.fillStyle = K.sub; g.textAlign = 'right'; g.fillText(it.key, o.x + o.w - ih * 0.5, y + ih / 2 + 1); g.textAlign = 'left'; }
      });
    });
    if (o.sub) {
      const hi = o.items.findIndex((it) => it.hot);
      S.menu(ctx, { x: o.x + o.w - 6, y: o.y + ih * 0.2 + Math.max(0, hi) * ih - ih * 0.2, w: o.sub.w, ih, items: o.sub.items, pop: o.sub.pop });
    }
    return { h };
  };

  /** 深色小提示条（填充时的「第 N 天」、完成后的「已填充 30 行」）。 */
  S.tip = function (ctx, o) {
    const p = o.pop ?? 1;
    if (p <= 0) return;
    ctx.save();
    ctx.font = S.font(o.text, o.size, '500');
    const w = ctx.measureText(o.text).width + o.size * 1.1, h = o.size * 1.8;
    const x = o.align === 'right' ? o.x - w : o.x;
    ctx.globalAlpha *= wk.clamp(p * 2);
    ctx.translate(x + w / 2, o.y + h / 2);
    const sc = 0.85 + 0.15 * S.pop(p);
    ctx.scale(sc, sc);
    ctx.fillStyle = o.fill || '#2A2F38';
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.3); ctx.fill();
    ctx.fillStyle = o.color || '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.text, 0, 1);
    ctx.restore();
  };

  /**
   * 底栏：新建按钮、工作表标签（当前的白底加强调线）、右侧状态（如「求和 1,566」）。
   * @param {{x:number, y:number, w:number, h:number, tabs:string[], active?:number, status?:string, r?:number}} o
   */
  S.tabs = function (ctx, o) {
    const { x, y, w, h } = o;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [0, 0, o.r ?? 12, o.r ?? 12]);
    ctx.fillStyle = K.chrome;
    ctx.fill();
    ctx.fillStyle = K.line;
    ctx.fillRect(x, y, w, 1);
    ctx.strokeStyle = K.headText;
    ctx.lineWidth = 1.5;
    const px = x + h * 0.7;
    ctx.beginPath(); ctx.moveTo(px - h * 0.2, y + h / 2); ctx.lineTo(px + h * 0.2, y + h / 2); ctx.moveTo(px, y + h * 0.3); ctx.lineTo(px, y + h * 0.7); ctx.stroke();
    let tx = x + h * 1.5;
    ctx.textBaseline = 'middle';
    o.tabs.forEach((name, i) => {
      ctx.font = S.font(name, h * 0.42, i === (o.active ?? 0) ? '600' : '');
      const tw = ctx.measureText(name).width + h * 1.2;
      if (i === (o.active ?? 0)) {
        ctx.fillStyle = K.cell;
        ctx.fillRect(tx, y + 1, tw, h - 1);
        ctx.fillStyle = K.accent;
        ctx.fillRect(tx, y + h - 3, tw, 3);
      }
      ctx.fillStyle = i === (o.active ?? 0) ? K.accent : K.headText;
      ctx.fillText(name, tx + h * 0.6, y + h / 2 + 1);
      tx += tw + 2;
    });
    if (o.status) {
      ctx.font = S.font(o.status, h * 0.42, '500');
      ctx.fillStyle = K.ink;
      ctx.textAlign = 'right';
      ctx.fillText(o.status, x + w - h * 0.8, y + h / 2 + 1);
    }
    ctx.restore();
  };

  /**
   * 柱状图卡片：bars 逐根长高（grow 0..1，先后错开），color(i) 给每根的颜色；note 为右上角的「示意」标签。
   * @param {{x:number, y:number, w:number, h:number, title:string, note?:string, values:number[], max:number, grow:number, pop?:number, color?:(i:number)=>string, ticks?:number[], labels?:(i:number)=>string|null, avg?:number, hi?:number, ax?:number, ay?:number}} o
   */
  S.chart = function (ctx, o) {
    S.card(ctx, { x: o.x, y: o.y, w: o.w, h: o.h, pop: o.pop ?? 1, ax: o.ax, ay: o.ay }, (g) => {
      const pad = o.h * 0.07, ts = o.h * 0.055;
      g.textBaseline = 'middle';
      g.font = S.font(o.title, ts, '700');
      g.fillStyle = K.ink;
      g.fillText(o.title, o.x + pad, o.y + pad + ts * 0.5);
      if (o.note) {
        g.font = S.font(o.note, ts * 0.72, '500');
        const nw = g.measureText(o.note).width + ts * 0.9;
        g.strokeStyle = K.sub; g.lineWidth = 1.2;
        g.beginPath(); g.roundRect(o.x + o.w - pad - nw, o.y + pad - ts * 0.2, nw, ts * 1.4, ts * 0.3); g.stroke();
        g.fillStyle = K.sub;
        g.fillText(o.note, o.x + o.w - pad - nw + ts * 0.45, o.y + pad + ts * 0.5);
      }
      const px = o.x + pad + ts * 1.8, py = o.y + pad + ts * 2.2, pw = o.w - pad * 2 - ts * 1.8, ph = o.h - pad * 2 - ts * 3.6;
      // 横向刻度线
      g.font = wk.font('Inter', Math.round(ts * 0.66), '');
      g.textAlign = 'right';
      for (const v of o.ticks || []) {
        const y = py + ph - (v / o.max) * ph;
        g.fillStyle = K.grid; g.fillRect(px, y, pw, 1);
        g.fillStyle = K.sub; g.fillText(String(v), px - ts * 0.35, y);
      }
      g.fillStyle = K.line; g.fillRect(px, py + ph, pw, 1.5);
      const n = o.values.length, bw = pw / n;
      g.textAlign = 'center';
      o.values.forEach((v, i) => {
        const k = wk.ease.cubicOut(wk.clamp(o.grow * 1.35 - (i / n) * 0.35));
        const bh = (v / o.max) * ph * k;
        g.fillStyle = o.color ? o.color(i) : K.accent;
        g.beginPath(); g.roundRect(px + i * bw + bw * 0.16, py + ph - bh, bw * 0.68, bh, [Math.min(3, bw * 0.15), Math.min(3, bw * 0.15), 0, 0]); g.fill();
        if (o.hi === i && k > 0.98) {
          g.font = wk.font('Inter', Math.round(ts * 0.72), '700');
          g.fillStyle = K.ink;
          g.fillText(String(v), px + (i + 0.5) * bw, py + ph - bh - ts * 0.6);
        }
        const lb = o.labels && o.labels(i);
        if (lb) { g.font = S.font(lb, ts * 0.66); g.fillStyle = K.sub; g.fillText(lb, px + (i + 0.5) * bw, py + ph + ts * 0.8); }
      });
      if (o.avg) {
        const y = py + ph - (o.avg / o.max) * ph, k = wk.clamp((o.grow - 0.75) / 0.25);
        if (k > 0) {
          g.save();
          g.strokeStyle = K.accent; g.lineWidth = 1.6; g.setLineDash([6, 4]);
          g.beginPath(); g.moveTo(px, y); g.lineTo(px + pw * k, y); g.stroke();
          g.restore();
          g.globalAlpha *= k;
          g.font = S.font(o.avgLabel || '', ts * 0.7, '600');
          const lw = g.measureText(o.avgLabel || '').width + ts * 0.8;
          g.fillStyle = K.cell; g.strokeStyle = K.accent; g.lineWidth = 1.2;
          g.beginPath(); g.roundRect(px + pw - lw, y - ts * 1.55, lw, ts * 1.2, ts * 0.25); g.fill(); g.stroke();
          g.fillStyle = K.accent; g.textAlign = 'center';
          g.fillText(o.avgLabel || '', px + pw - lw / 2, y - ts * 0.95);
        }
      }
    });
  };

  /** 迷你折线：在矩形 R 里按 k 0..1 画出折线与末端圆点。 */
  S.spark = function (ctx, R, values, k, o = {}) {
    if (k <= 0) return;
    const n = values.length, mx = Math.max(...values), mn = Math.min(...values);
    const pt = (i) => [R.x + (i / (n - 1)) * R.w, R.y + R.h - ((values[i] - mn) / (mx - mn || 1)) * R.h];
    const end = k * (n - 1), last = Math.floor(end);
    ctx.save();
    ctx.strokeStyle = o.color || K.accent;
    ctx.lineWidth = o.width ?? 1.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...pt(0));
    for (let i = 1; i <= last; i++) ctx.lineTo(...pt(i));
    let ex, ey;
    if (last < n - 1) { const a = pt(last), b = pt(last + 1), f = end - last; ex = a[0] + (b[0] - a[0]) * f; ey = a[1] + (b[1] - a[1]) * f; } else [ex, ey] = pt(n - 1);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = o.dot || K.ref;
    ctx.beginPath(); ctx.arc(ex, ey, (o.width ?? 1.8) * 1.6, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /**
   * 放大镜：把一个单元格放大成浮在旁边的卡片，两条细线连回原格。
   * @param {{from:{x:number,y:number,w:number,h:number}, x:number, y:number, w:number, h:number, label:string, value:string, unit?:string, pop:number}} o
   */
  S.callout = function (ctx, o) {
    const p = o.pop;
    if (p <= 0) return;
    const F = o.from;
    ctx.save();
    ctx.globalAlpha = wk.clamp(p * 3);
    ctx.strokeStyle = K.accent;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    const k = wk.clamp(p * 1.6);
    ctx.beginPath();
    ctx.moveTo(F.x + F.w, F.y); ctx.lineTo(wk.lerp(F.x + F.w, o.x, k), wk.lerp(F.y, o.y + o.h, k));
    ctx.moveTo(F.x + F.w, F.y + F.h); ctx.lineTo(wk.lerp(F.x + F.w, o.x + o.w * 0.25, k), wk.lerp(F.y + F.h, o.y + o.h, k));
    ctx.stroke();
    ctx.restore();
    S.card(ctx, { x: o.x, y: o.y, w: o.w, h: o.h, pop: p, ax: F.x + F.w, ay: F.y, border: K.accent, borderWidth: 2.4, r: 10 }, (g) => {
      g.textBaseline = 'middle';
      g.font = S.font(o.label, o.h * 0.16, '500');
      g.fillStyle = K.sub;
      g.fillText(o.label, o.x + o.h * 0.18, o.y + o.h * 0.24);
      g.font = wk.font('Inter', Math.round(o.h * 0.42), '700');
      g.fillStyle = K.ink;
      g.fillText(o.value, o.x + o.h * 0.16, o.y + o.h * 0.62);
      if (o.unit) {
        const vw = g.measureText(o.value).width;
        g.font = S.font(o.unit, o.h * 0.2, '500');
        g.fillStyle = K.headText;
        g.fillText(o.unit, o.x + o.h * 0.2 + vw + o.h * 0.06, o.y + o.h * 0.68);
      }
    });
  };

  /**
   * 排序换位：n 行从 from 顺序换到 to 顺序（都是行号数组），返回每个原始行此刻所在的行位置（小数）。
   * 先后错开一点，像一行行滑过去。
   */
  S.sortPos = function (from, to, k) {
    const n = from.length, pos = new Array(n);
    from.forEach((row, i) => {
      const j = to.indexOf(row), d = (i / n) * 0.3;
      pos[row] = wk.lerp(i, j, wk.ease.cubicInOut(wk.clamp((k - d) / 0.7)));
    });
    return pos;
  };

  /** 取景：以 (cx, cy) 为中心放大 zoom 倍后执行 draw()。 */
  S.view = function (ctx, s, v, draw) {
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  };
})();
