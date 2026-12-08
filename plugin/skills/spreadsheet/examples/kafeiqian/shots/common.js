// 《一个月的咖啡钱》：一张表从空白到图表，全片是同一张表上的连续操作。
// world(gt) 按全片时间画出整张表此刻的样子（1920×1080 设计坐标）；四个镜头只是取景不同，
// 镜头之间用「推拉」：取景从上一镜的位置连续推近或拉远，表格里的操作不停。
(function () {
  const S = wk.sheet, K = S.palette;

  // ───────────── 版面 ─────────────
  const WIN = { x: 80, y: 40, w: 1760, h: 1000 };
  const TB = { x: WIN.x, y: WIN.y, w: WIN.w, h: 40 }; // 标题栏
  const TL = { x: WIN.x, y: 80, w: WIN.w, h: 50 }; // 工具栏
  const FB = { x: WIN.x, y: 130, w: WIN.w, h: 44 }; // 编辑栏
  const TABS = { x: WIN.x, y: WIN.y + WIN.h - 34, w: WIN.w, h: 34 };
  const L = S.layout({ x: WIN.x, y: 174, head: 46, colHead: 26, rowH: 24, cols: [130, 110, 130, ...Array(12).fill(112)], rows: 34 });
  const center = (c, r) => { const R = L.cell(c, r); return [R.x + R.w / 2, R.y + R.h / 2]; };
  const corner = (c, r) => [L.xs[c + 1], L.gy + (r + 1) * L.rowH]; // 填充柄
  const OK = [FB.x + FB.h * 0.25 + FB.h * 2.5 + FB.h * 0.8 + FB.h * 0.75, FB.y + FB.h / 2]; // 编辑栏的「确认」勾

  // ───────────── 数据（示意） ─────────────
  const PRICE = 18;
  const CUPS = [2, 3, 1, 2, 4, 1, 1, 2, 3, 2, 3, 5, 2, 1, 2, 2, 3, 2, 4, 1, 2, 3, 2, 4, 2, 5, 2, 1, 3, 4];
  const COST = CUPS.map((c) => c * PRICE);
  const TOTAL = COST.reduce((a, b) => a + b, 0); // 1332
  const MAXC = Math.max(...COST), MINC = Math.min(...COST);
  const AVG = Math.round(TOTAL / 30);

  // ───────────── 时间表（全片秒） ─────────────
  // 敲字：{ c, r, text, t0, cps, commit }。commit 之前在单元格里编辑，之后显示结果。
  const TYPE = [
    { c: 0, r: 0, text: '日期', t0: 0.75, cps: 6, commit: 1.15 },
    { c: 1, r: 0, text: '杯数', t0: 1.25, cps: 6, commit: 1.65 },
    { c: 2, r: 0, text: '花费', t0: 1.75, cps: 6, commit: 2.2 },
    { c: 0, r: 1, text: '1日', t0: 2.35, cps: 8, commit: 2.75 },
    { c: 2, r: 1, text: '=B2*$G$2', t0: 6.15, cps: 8, commit: 7.2, value: String(COST[0]) },
    { c: 0, r: 31, text: '合计', t0: 13.42, cps: 8, commit: 13.8 },
    { c: 2, r: 31, text: '=SUM(C2:C31)', t0: 13.9, cps: 16, commit: 14.7, value: S.fmt(TOTAL), count: [14.7, 15.15] },
  ];
  const DRAG = [3.05, 4.3]; // 拖动 A2 的填充柄到 A31
  const dragK = (gt) => wk.seg(gt, DRAG[0], DRAG[1], 'sineInOut');
  const dragRow = (gt) => 1 + dragK(gt) * 30; // 填充柄此刻在第几行（小数，行底）
  const fillAt = (r) => DRAG[0] + (DRAG[1] - DRAG[0]) * Math.acos(1 - 2 * wk.clamp((r - 1.5) / 30)) / Math.PI; // 第 r 行被拖过的时刻（反解 sineInOut）
  const PASTE = 5.2; // B2:B31 粘贴
  const pasteAt = (r) => PASTE + (r - 1) * 0.013;
  const CASCADE = 7.9; // 双击填充柄：C3:C31
  const cascadeAt = (r) => CASCADE + (r - 2) * 0.024;
  const HEAT = 10.9; // 条件格式色阶
  const heatAt = (r) => HEAT + (r - 1) * 0.04;
  const BAND = [2.2, 2.5]; // 表头行加粗、铺底

  // 选区（时间 → 选区）。act 为活动单元格。
  const SEL = [
    [0, { c0: 0, r0: 0, c1: 0, r1: 0 }],
    [1.15, { c0: 1, r0: 0, c1: 1, r1: 0 }],
    [1.65, { c0: 2, r0: 0, c1: 2, r1: 0 }],
    [2.2, { c0: 0, r0: 1, c1: 0, r1: 1 }],
    [DRAG[1], { c0: 0, r0: 1, c1: 0, r1: 30 }],
    [5.0, { c0: 1, r0: 1, c1: 1, r1: 1 }],
    [PASTE, { c0: 1, r0: 1, c1: 1, r1: 30 }],
    [6.0, { c0: 2, r0: 1, c1: 2, r1: 1 }],
    [CASCADE + 0.72, { c0: 2, r0: 1, c1: 2, r1: 30 }],
    [9.6, { c0: 2, r0: 0, c1: 2, r1: 33, col: true }],
    [13.3, { c0: 0, r0: 31, c1: 0, r1: 31 }],
    [13.8, { c0: 2, r0: 31, c1: 2, r1: 31 }],
  ];
  const selAt = (gt) => { let v = SEL[0][1]; for (const [t, s] of SEL) if (gt >= t) v = s; return v; };

  const CLICKS = [0.6, 3.0, 5.0, 6.0, 7.15, 7.7, 7.86, 9.6, 9.9, 10.72, 13.3, 13.8];
  // 光标轨迹：[时刻, [x, y], 缓动]
  const MENU = { x: 437, y: 192, w: 220, ih: 34 };
  const SUB = { x: MENU.x + MENU.w - 6, w: 240 };
  const CUR = [
    [0, [760, 560]],
    [0.55, center(0, 0), 'cubicInOut'],
    [2.55, center(0, 0)],
    [2.95, corner(0, 1), 'cubicInOut'],
    [DRAG[0], corner(0, 1)],
    [DRAG[1], corner(0, 30), 'sineInOut'],
    [4.6, corner(0, 30)],
    [5.0, center(1, 1), 'cubicInOut'],
    [5.75, center(1, 1)],
    [6.0, center(2, 1), 'cubicInOut'],
    [6.9, [center(2, 1)[0] + 10, center(2, 1)[1] + 8], 'sineInOut'],
    [7.12, OK, 'cubicInOut'],
    [7.3, OK],
    [7.62, corner(2, 1), 'cubicInOut'],
    [8.9, corner(2, 1)],
    [9.55, [431, 187], 'cubicInOut'],
    [9.95, [437, 190], 'sineInOut'],
    [10.3, [520, MENU.y + 6 + 5 * MENU.ih + 15], 'cubicInOut'],
    [10.6, [SUB.x + 110, MENU.y + 6 + 5 * MENU.ih + 15], 'cubicInOut'],
    [12.2, [SUB.x + 110, MENU.y + 6 + 5 * MENU.ih + 15]],
    [12.8, [640, 560], 'cubicInOut'],
    [13.0, [640, 560]],
    [13.3, center(0, 31), 'cubicInOut'],
    [13.62, center(0, 31)],
    [13.8, center(2, 31), 'cubicInOut'],
    [14.75, center(2, 31)],
    [15.4, [1010, 880], 'cubicInOut'],
  ];
  function track(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1], k = wk.seg(t, t0, t1, e);
        return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * k) : v0 + (v1 - v0) * k;
      }
    }
    return keys[keys.length - 1][1];
  }

  // 取景：[cx, cy, zoom]。镜头之间连续推拉。
  const MID1 = [600, 340, 1.8], MID1B = [600, 700, 1.8], NEAR = [520, 300, 2.2], NEAR2 = [540, 340, 2.1], MID2 = [640, 470, 1.75], MID2B = [640, 680, 1.75], FULL = [960, 540, 1];
  const CAM = [[0, MID1], [3.1, MID1], [4.4, MID1B, 'sineInOut'], [4.5, MID1B], [5.3, NEAR, 'cubicInOut'], [7.8, NEAR], [8.8, NEAR2, 'sineInOut'], [9.0, NEAR2], [9.8, MID2, 'cubicInOut'], [11.0, MID2], [12.2, MID2B, 'sineInOut'], [13.0, MID2B], [13.8, FULL, 'cubicInOut']];
  function cam(gt) {
    // 缩放按对数插值，推拉的速度感才均匀
    const v = track(CAM.map(([t, c, e]) => [t, [c[0], c[1], Math.log(c[2])], e]), gt);
    return { cx: v[0], cy: v[1], zoom: Math.exp(v[2]) };
  }
  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.H / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  }

  // ───────────── 单元格内容 ─────────────
  // 返回 { raw, show, edit }：raw 为原始内容（编辑栏显示），show 为格里显示的值，edit 为正在敲的文字（未提交）。
  function content(c, r, gt) {
    for (const e of TYPE) {
      if (e.c !== c || e.r !== r || gt < e.t0) continue;
      if (gt < e.commit) return { raw: S.typed(e.text, gt, e.t0, e.cps), edit: true };
      let show = e.value ?? e.text;
      if (e.count) show = S.fmt(TOTAL * wk.seg(gt, e.count[0], e.count[1], 'cubicOut'));
      return { raw: e.text, show, at: e.commit };
    }
    if (r === 1 && c === 5) return { raw: '单价', show: '单价' };
    if (r === 1 && c === 6) return { raw: String(PRICE), show: String(PRICE) };
    if (c === 0 && r >= 2 && r <= 30 && gt >= fillAt(r)) return { raw: `${r}日`, show: `${r}日`, at: fillAt(r) };
    if (c === 1 && r >= 1 && r <= 30 && gt >= pasteAt(r)) return { raw: String(CUPS[r - 1]), show: String(CUPS[r - 1]), at: pasteAt(r) };
    if (c === 2 && r >= 2 && r <= 30 && gt >= cascadeAt(r)) return { raw: `=B${r + 1}*$G$2`, show: String(COST[r - 1]), at: cascadeAt(r) };
    return null;
  }

  function press(gt) {
    let p = 0;
    for (const t of CLICKS) if (gt >= t && gt < t + 0.35) p = (gt - t) / 0.35;
    return p;
  }

  // 色阶图例：「少 ▮▮▮▮ 多」
  function legend(ctx, x, y, pop) {
    S.card(ctx, { x, y, w: 150, h: 30, pop, ax: x, ay: y + 15, r: 6, shadow: 10 }, (g) => {
      g.textBaseline = 'middle';
      g.font = S.font('少', 14, '500');
      g.fillStyle = K.headText;
      g.fillText('少', x + 10, y + 16);
      g.fillText('多', x + 124, y + 16);
      K.heat.forEach((col, i) => { g.fillStyle = col; g.fillRect(x + 32 + i * 22, y + 8, 22, 14); });
      g.strokeStyle = K.line; g.lineWidth = 1; g.strokeRect(x + 32, y + 8, 88, 14);
    });
  }

  // ───────────── 整张表 ─────────────
  function world(ctx, gt) {
    const sel = selAt(gt);
    ctx.fillStyle = K.desk;
    ctx.fillRect(-1600, -1000, 5120, 3080);
    S.window(ctx, { ...WIN, r: 12 });
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, 12);
    ctx.clip();

    // 编辑栏：活动单元格的原始内容；正在编辑时带插入点
    const act = { c: sel.c0, r: sel.r0 };
    let editing = null;
    for (const e of TYPE) if (gt >= e.t0 && gt < e.commit) editing = e;
    const ac = editing ? content(editing.c, editing.r, gt) : content(act.c, act.r, gt);
    S.titleBar(ctx, { ...TB, title: '咖啡账 · 一月', status: '已自动保存' });
    S.toolbar(ctx, { ...TL, font: '默认字体', hot: gt >= HEAT - 0.2 && gt < HEAT + 0.6 ? 'scale' : null });
    S.formulaBar(ctx, { ...FB, name: editing ? L.name(editing.c, editing.r) : L.name(act.c, act.r), text: ac ? ac.raw : '', caret: !!editing && S.caret(gt - editing.t0), editing: !!editing });

    // 网格（拖动时列标、行号随预览框走）
    const dragging = gt >= DRAG[0] && gt < DRAG[1];
    const hdrSel = dragging ? { c0: 0, r0: 1, c1: 0, r1: Math.min(30, Math.floor(dragRow(gt))) } : sel.col ? null : sel;
    S.grid(ctx, L, { sel: hdrSel, cols: sel.col ? [sel.c0] : null });

    // 底色：表头行、色阶、合计行
    const band = wk.seg(gt, BAND[0], BAND[1], 'cubicOut');
    if (band > 0) S.fill(ctx, { x: L.gx, y: L.gy, w: (L.xs[3] - L.gx) * band, h: L.rowH }, K.band);
    for (let r = 1; r <= 30; r++) {
      const k = wk.seg(gt, heatAt(r), heatAt(r) + 0.25, 'sineOut');
      if (k > 0) S.fill(ctx, L.cell(2, r), S.mix('#FFFFFF', S.heat((COST[r - 1] - MINC) / (MAXC - MINC)), k));
    }
    S.fill(ctx, L.cell(5, 1), K.band);
    const totalOn = gt >= 13.3;
    if (totalOn) S.fill(ctx, L.range(0, 31, 2, 31), '#F7F8FA');

    // 选区底色
    if (dragging) S.tint(ctx, L, { c0: 0, r0: 1, c1: 0, r1: Math.min(30, Math.floor(dragRow(gt))) }, { c: 0, r: 1 });
    else if (!sel.col) S.tint(ctx, L, sel, act);
    else S.fill(ctx, L.range(sel.c0, 1, sel.c0, 33), 'rgba(59,91,219,0.06)');

    // 引用框：正在编辑的公式里出现的引用
    if (editing && ac.raw.startsWith('=')) {
      S.refs(ac.raw).forEach((ref, i) => {
        const m = ref.replace(/\$/g, '').match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);
        if (!m || m[1].length !== 1) return;
        const c0 = m[1].charCodeAt(0) - 65, r0 = +m[2] - 1, c1 = m[3] ? m[3].charCodeAt(0) - 65 : c0, r1 = m[4] ? +m[4] - 1 : r0;
        S.refBox(ctx, L.range(c0, r0, c1, r1), i ? K.ref2 : K.ref);
      });
    }

    // 文字
    for (let r = 0; r < 32; r++) {
      for (let c = 0; c < 7; c++) {
        const v = content(c, r, gt);
        if (!v || v.edit) continue;
        const bold = (r === 0 && band > 0.5) || r === 31 || (r === 1 && c === 5);
        const pop = v.at !== undefined ? wk.seg(gt, v.at, v.at + 0.22) : 1;
        S.text(ctx, L, c, r, v.show, { bold, pop, color: r === 0 && band > 0.5 ? '#2A3550' : K.ink });
      }
    }
    if (editing) S.editCell(ctx, L, editing.c, editing.r, ac.raw, { caret: S.caret(gt - editing.t0) });
    { const R = L.range(5, 1, 6, 1); ctx.strokeStyle = '#9AA3B2'; ctx.lineWidth = 1.2; ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1); }
    if (totalOn) { ctx.fillStyle = K.ink; ctx.fillRect(L.gx, L.gy + 31 * L.rowH - 1, L.xs[3] - L.gx, 1.6); }

    // 选中框 / 拖动预览
    if (dragging) {
      S.select(ctx, L, { c0: 0, r0: 1, c1: 0, r1: 1 }, { handle: false });
      const R = L.range(0, 1, 0, 1);
      S.ants(ctx, { x: R.x, y: R.y, w: R.w, h: dragRow(gt) * L.rowH }, gt);
    } else if (sel.col) S.select(ctx, L, null, { rect: L.range(sel.c0, 0, sel.c0, 33), handle: false });
    else S.select(ctx, L, sel);

    // 底栏：选中多格数字时显示求和
    let status = '';
    if (!dragging && !editing) {
      const rows = sel.col ? [1, 30] : [sel.r0, sel.r1];
      if (rows[1] > rows[0] && sel.c0 === sel.c1 && sel.c0 > 0) {
        let sum = 0, n = 0;
        for (let r = rows[0]; r <= rows[1]; r++) { const v = content(sel.c0, r, gt); if (v && /^[\d,]+$/.test(v.show)) { sum += +v.show.replace(/,/g, ''); n++; } }
        if (n) status = `求和 ${S.fmt(sum)}  ·  计数 ${n}`;
      } else if (sel.c0 === 2 && sel.r0 === 31 && gt >= 14.7) status = `求和 ${content(2, 31, gt).show}`;
    }
    S.tabs(ctx, { ...TABS, tabs: ['一月', '二月'], active: 0, status });
    ctx.restore();

    // 浮层：提示条、菜单、图例、放大镜、图表
    const [mx, my] = track(CUR, gt);
    if (dragging) S.tip(ctx, { x: mx + 22, y: my + 6, text: `${Math.max(1, Math.min(30, Math.round(dragRow(gt))))}日`, size: 15, pop: wk.seg(gt, DRAG[0], DRAG[0] + 0.2) });
    const pasteTip = wk.seg(gt, PASTE + 0.1, PASTE + 0.35) * (1 - wk.seg(gt, 5.85, 6.0));
    if (pasteTip > 0) S.tip(ctx, { x: L.xs[2] + 8, y: L.gy + 2 * L.rowH + 4, text: '已粘贴 30 行', size: 13, pop: pasteTip });
    const cascTip = wk.seg(gt, CASCADE + 0.75, CASCADE + 1.0) * (1 - wk.seg(gt, 9.5, 9.7));
    if (cascTip > 0) S.tip(ctx, { x: L.xs[3] + 8, y: L.gy + 2 * L.rowH + 4, text: '公式已填到第 31 行', size: 13, pop: cascTip });

    const menuK = wk.seg(gt, 9.95, 10.2) * (gt < 10.8 ? 1 : 0);
    if (menuK > 0) {
      const hot = gt >= 10.25;
      const subK = wk.seg(gt, 10.3, 10.5);
      S.menu(ctx, {
        ...MENU, pop: menuK,
        items: [{ label: '剪切', key: 'Ctrl+X' }, { label: '复制', key: 'Ctrl+C' }, { label: '粘贴', key: 'Ctrl+V' }, { sep: true }, { label: '排序', more: true }, { label: '条件格式', more: true, hot }, { label: '插入图表' }],
        sub: hot ? { w: SUB.w, pop: subK, items: [{ label: '色阶', swatch: K.heat, hot: gt >= 10.55 }, { label: '色阶', swatch: ['#EAF4FF', '#B9D5F7', '#7FAEEA', '#3B78C9'] }, { label: '色阶', swatch: ['#F1F8EC', '#C9E6B5', '#93C97A', '#4E9B45'] }] } : null,
      });
    }
    legend(ctx, L.xs[3] + 10, L.gy + 1, wk.seg(gt, HEAT + 0.05, HEAT + 0.35));

    const cell = L.cell(2, 31);
    S.callout(ctx, { from: cell, x: 560, y: 812, w: 300, h: 118, label: '一个月的咖啡钱', value: S.fmt(TOTAL), unit: '元', pop: wk.seg(gt, 14.95, 15.4) });
    S.chart(ctx, {
      x: 760, y: 296, w: 1000, h: 500, ax: 760, ay: 796, pop: wk.seg(gt, 15.15, 15.6),
      title: '每天的咖啡钱（元）', note: '示意', values: COST, max: 100, ticks: [0, 30, 60, 90],
      grow: wk.seg(gt, 15.35, 16.4), color: (i) => S.heat((COST[i] - MINC) / (MAXC - MINC)), hi: COST.indexOf(MAXC),
      labels: (i) => (i === 0 || (i + 1) % 5 === 0 ? `${i + 1}日` : null), avg: AVG, avgLabel: `日均 ${AVG} 元`,
    });

    // 光标
    const crossOn = (gt >= 2.95 && gt < DRAG[1] + 0.05) || (gt >= 7.55 && gt < 8.0);
    S.cursor(ctx, mx, my, { kind: crossOn ? 'cross' : 'arrow', press: press(gt), size: 26 });
  }

  wk.film = {
    render(ctx, s) {
      S.desk(ctx, s);
      stage(ctx, s, cam(s.gt), () => world(ctx, s.gt));
    },
  };
})();
