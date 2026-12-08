/* 搞笑历史卡通 · 风格积木 —— 挂在 wk.histoon 下。依赖 wk.c2d（canvas2d）、wk.rig（rig2d）。
 * 用 Q 版小人讲历史小知识的轻松科普卡通：羊皮纸底的「历史书」页面、页眉一条时间轴、年代标签（都标「示意」）、
 * 旁白字幕框、对着镜头吐槽的气泡；两三头身的圆头小人穿着概括化的时代服饰；道具夸张（堆成山的竹简）。
 * 长度都已乘 s.u；位置按 s.W / s.H 比例由镜头给出。
 */
(function () {
  'use strict';
  const C = wk.c2d, R = wk.rig, TAU = Math.PI * 2;
  const H = (wk.histoon = {});

  /** 色板（STYLE.md「2. 色彩」） */
  H.palette = {
    paper: '#EFE0BE', paperDeep: '#E2CC9E', edge: '#C9AE7A', ink: '#2A1F1A', inkSoft: '#6B5844',
    red: '#C8452F', redDeep: '#94301F', indigo: '#3E5A8C', indigoDeep: '#2C4168', ochre: '#D69A3A', ochreDeep: '#A8742A',
    green: '#5E9A7C', greenDeep: '#3F7259', sky: '#A9C6C0', white: '#FBF6EA',
    skin: '#F7D2B0', skinDeep: '#E3AE88', blush: '#EE8C7A', bamboo: '#CDAA5E', bambooDeep: '#9C7A35', straw: '#E5C277', strawDeep: '#B8913F',
    pulp: '#F4EEDD', wood: '#9A6A3E', woodDeep: '#6E4627', stone: '#A9A08E', stoneDeep: '#7D7465', sun: '#F6C34A',
  };
  const P = H.palette;

  // ---------- 小工具 ----------

  /** 填色 + 墨线描边（可带右下一层浅阴影）。 */
  H.fill = function (ctx, path, color, o = {}) {
    ctx.save();
    if (o.shade) { ctx.save(); ctx.clip(path); ctx.fillStyle = o.shade; ctx.fill(path); ctx.translate(-(o.ox ?? 0), -(o.oy ?? 0)); ctx.fillStyle = color; ctx.fill(path); ctx.restore(); }
    else { ctx.fillStyle = color; ctx.fill(path); }
    if (o.line !== 0) { ctx.lineWidth = o.line; ctx.strokeStyle = P.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(path); }
    ctx.restore();
  };
  const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, Math.max(0.01, r), 0, TAU); return p; };
  const ell = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); return p; };
  const rrect = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const poly = (pts) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p; };
  H.circ = circ; H.ell = ell; H.rrect = rrect; H.poly = poly;
  /** 墨线（手绘感：两端收细由 lineCap 圆头代替）。 */
  H.stroke = function (ctx, pts, w, color = P.ink) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.restore();
  };
  /** 带墨边的粗管（袖子、手臂、杵）。 */
  H.tube = function (ctx, pts, w, color, line) { H.stroke(ctx, pts, w + 2 * line); H.stroke(ctx, pts, w, color); };
  /** 墨线描边宽（1080p 4px）。 */
  H.line = (s) => 4 * s.u;
  /** 一拍二：小人表演按 12 帧/秒取帧。 */
  H.twos = (t) => R.stepped(t, 12);

  // ---------- 书页（缓存） ----------

  /** 历史书页面：羊皮纸纹理、左侧书脊阴影、双线页框与四角回纹、页码。每帧第一句。 */
  H.page = function (ctx, s, o = {}) {
    const img = C.cached(`histoon-page:${s.W}x${s.H}:${o.folio || ''}`, s.W, s.H, (g, w, h) => {
      const u = s.u;
      g.drawImage(C.paper(w, h, { color: P.paper, seed: 23, mottle: 0.05, fibers: 160, grain: 0.05 }), 0, 0);
      // 书脊：左边一道暗
      const sp = g.createLinearGradient(0, 0, 0.06 * w, 0);
      sp.addColorStop(0, 'rgba(120,85,40,0.35)'); sp.addColorStop(1, 'rgba(120,85,40,0)');
      g.fillStyle = sp; g.fillRect(0, 0, 0.06 * w, h);
      // 边缘泛黄
      const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.58);
      vg.addColorStop(0, 'rgba(160,120,60,0)'); vg.addColorStop(1, 'rgba(160,120,60,0.28)');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
      // 双线页框
      const m = 0.025 * Math.min(w, h) + 10 * u;
      g.strokeStyle = P.inkSoft; g.lineWidth = 3 * u; g.strokeRect(m, m, w - 2 * m, h - 2 * m);
      g.lineWidth = 1.5 * u; g.strokeRect(m + 9 * u, m + 9 * u, w - 2 * m - 18 * u, h - 2 * m - 18 * u);
      // 四角回纹
      const corner = (cx, cy, sx, sy) => { g.save(); g.translate(cx, cy); g.scale(sx, sy); g.strokeStyle = P.red; g.lineWidth = 3 * u; g.beginPath(); const k = 9 * u; g.moveTo(0, 4 * k); g.lineTo(0, 0); g.lineTo(4 * k, 0); g.moveTo(k, 3 * k); g.lineTo(k, k); g.lineTo(3 * k, k); g.lineTo(3 * k, 2 * k); g.lineTo(2 * k, 2 * k); g.stroke(); g.restore(); };
      corner(m + 16 * u, m + 16 * u, 1, 1); corner(w - m - 16 * u, m + 16 * u, -1, 1); corner(m + 16 * u, h - m - 16 * u, 1, -1); corner(w - m - 16 * u, h - m - 16 * u, -1, -1);
      if (o.folio) { g.fillStyle = P.inkSoft; g.font = wk.font('ZCOOL XiaoWei', Math.round(24 * u)); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(o.folio, w - m - 70 * u, h - m - 26 * u); }
    });
    ctx.drawImage(img, 0, 0);
  };

  // ---------- 时间轴、年代标签、字幕框、吐槽气泡 ----------

  /**
   * 页眉时间轴：一条带刻度的墨线、几个年代点；红色游标停在 at（0..1 的位置，可小数），
   * zip 0..1 为「嗖」的过程：游标后拖速度线。
   * @param {{x0:number, x1:number, y:number, stops:{p:number, label:string}[], at:number, zip?:number, u:number}} o
   */
  H.timeline = function (ctx, o) {
    const u = o.u, y = o.y, X = (p) => wk.lerp(o.x0, o.x1, p);
    ctx.save();
    H.stroke(ctx, [[o.x0 - 20 * u, y], [o.x1 + 20 * u, y]], 5 * u, P.ink);
    const arrow = poly([[o.x1 + 40 * u, y], [o.x1 + 14 * u, y - 13 * u], [o.x1 + 14 * u, y + 13 * u]]); H.fill(ctx, arrow, P.ink, { line: 0 });
    for (let i = 0; i <= 40; i++) { const x = X(i / 40); H.stroke(ctx, [[x, y - (i % 5 ? 6 : 12) * u], [x, y + (i % 5 ? 6 : 12) * u]], 2.5 * u, P.inkSoft); }
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(30 * u)); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const st of o.stops) {
      const x = X(st.p), near = Math.abs(o.at - st.p) < 0.02;
      H.fill(ctx, circ(x, y, 10 * u), near ? P.red : P.white, { line: 3 * u });
      ctx.fillStyle = near ? P.red : P.inkSoft; ctx.fillText(st.label, x, y + 20 * u);
    }
    // 游标：红色小旗
    const mx = X(o.at), z = wk.clamp(o.zip ?? 0);
    if (z > 0 && z < 1) {
      const len = 260 * u * Math.sin(z * Math.PI);
      for (let i = 0; i < 4; i++) H.stroke(ctx, [[mx - 30 * u - len * (0.6 + 0.4 * ((i * 7) % 3) / 2), y - 46 * u + i * 13 * u], [mx - 30 * u, y - 46 * u + i * 13 * u]], 3 * u, P.inkSoft);
    }
    H.stroke(ctx, [[mx, y - 8 * u], [mx, y - 70 * u]], 4 * u, P.ink);
    H.fill(ctx, poly([[mx, y - 70 * u], [mx + 46 * u, y - 58 * u], [mx, y - 44 * u]]), P.red, { line: 3 * u });
    ctx.restore();
  };

  /**
   * 年代标签：挂签形状（左端剪角、穿一个孔），朱红边、白底、深墨字；一律带「示意」。k 0→1 翻出来。
   * @param {{x:number, y:number, text:string, size?:number, k?:number, u:number, rot?:number}} o
   */
  H.tag = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, sz = o.size ?? 32 * u;
    ctx.save(); ctx.font = wk.font('ZCOOL XiaoWei', Math.round(sz));
    const w = ctx.measureText(o.text).width + sz * 2.0, h = sz * 1.7;
    ctx.translate(o.x, o.y); ctx.rotate((o.rot ?? -0.04) - (1 - wk.ease.cubicOut(k)) * 0.5); ctx.globalAlpha = wk.clamp(k * 2);
    const p = poly([[0, h * 0.5], [h * 0.45, 0], [w, 0], [w, h], [h * 0.45, h]]);
    ctx.save(); ctx.translate(5 * u, 5 * u); ctx.fillStyle = 'rgba(42,31,26,0.25)'; ctx.fill(p); ctx.restore();
    H.fill(ctx, p, P.white, { line: 3 * u });
    ctx.strokeStyle = P.red; ctx.lineWidth = 2 * u; ctx.setLineDash([6 * u, 5 * u]);
    ctx.stroke(poly([[9 * u, h * 0.5], [h * 0.45 + 4 * u, 7 * u], [w - 7 * u, 7 * u], [w - 7 * u, h - 7 * u], [h * 0.45 + 4 * u, h - 7 * u]])); ctx.setLineDash([]);
    H.fill(ctx, circ(h * 0.42, h * 0.5, 6 * u), P.paper, { line: 2.5 * u });
    ctx.fillStyle = P.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(o.text, h * 0.75, h * 0.53);
    ctx.restore();
  };

  /**
   * 旁白字幕框：深墨边的矩形框、纸色略深的底、左上一块朱红小角；文字按 progress 逐字出现。
   * @param {{x:number, y:number, w:number, text:string, size?:number, progress?:number, k?:number, u:number}} o
   */
  H.caption = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, sz = o.size ?? 38 * u, pad = sz * 0.6;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', Math.round(sz), '700');
    // 按宽度断行
    const lines = [], maxW = o.w - 2 * pad; let cur = '';
    for (const ch of String(o.text)) { if (ch === '\n' || ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch === '\n' ? '' : ch; } else cur += ch; }
    if (cur) lines.push(cur);
    const hh = lines.length * sz * 1.45 + pad * 1.4;
    ctx.globalAlpha = wk.clamp(k * 2.5); ctx.translate(0, (1 - wk.ease.cubicOut(k)) * -14 * u);
    ctx.fillStyle = 'rgba(42,31,26,0.9)'; ctx.fillRect(o.x + 7 * u, o.y + 7 * u, o.w, hh);
    H.fill(ctx, rrect(o.x, o.y, o.w, hh, 4 * u), P.paperDeep, { line: 3.5 * u });
    H.fill(ctx, poly([[o.x, o.y], [o.x + 34 * u, o.y], [o.x, o.y + 34 * u]]), P.red, { line: 0 });
    let left = Math.floor([...String(o.text).replace(/\n/g, '')].length * wk.clamp(o.progress ?? 1));
    ctx.fillStyle = P.ink; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => { const vis = [...l].slice(0, Math.max(0, left)).join(''); left -= [...l].length; ctx.fillText(vis, o.x + pad, o.y + pad * 0.7 + sz * 1.45 * (i + 0.5)); });
    ctx.restore();
    return hh;
  };

  /**
   * 吐槽气泡：手绘感的白色椭圆泡（边缘略有起伏）+ 尖尾，k 弹出（不回弹）。
   * @param {{x:number, y:number, text:string, size?:number, side?:number, k?:number, u:number, lift?:number}} o (x, y) 为尾尖
   */
  H.bubble = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, sz = o.size ?? 44 * u, side = o.side ?? 1;
    ctx.save(); ctx.font = wk.font('Noto Sans SC', Math.round(sz), '900');
    const lines = String(o.text).split('\n'), tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const rx = tw / 2 + sz * 1.0, ry = (lines.length * sz * 1.3) / 2 + sz * 0.6, lift = o.lift ?? 50 * u;
    const cx = o.x + side * (rx * 0.55), cy = o.y - lift - ry;
    const e = 0.65 + 0.35 * wk.ease.expoOut(k);
    ctx.translate(o.x, o.y); ctx.scale(e, e); ctx.translate(-o.x, -o.y); ctx.globalAlpha = wk.clamp(k * 3);
    const p = new Path2D(), n = wk.noise(17), N = 48;
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, q = 1 + 0.035 * n.n1(i * 0.35 + 3); const px = cx + Math.cos(a) * rx * q, py = cy + Math.sin(a) * ry * q; i ? p.lineTo(px, py) : p.moveTo(px, py); }
    p.closePath();
    const bx = cx - side * rx * 0.35, tail = poly([[bx - 20 * u, cy + ry * 0.8], [o.x, o.y], [bx + 22 * u, cy + ry * 0.75]]);
    ctx.lineWidth = 4 * u; ctx.strokeStyle = P.ink; ctx.lineJoin = 'round'; ctx.stroke(tail); ctx.stroke(p);
    ctx.fillStyle = P.white; ctx.fill(tail); ctx.fill(p);
    ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * sz * 1.3 + sz * 0.04));
    ctx.restore();
  };

  /** 拟声字（嗖、咚、叮）：毛笔字、墨色粗描边，斜着弹出。 */
  H.sfx = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.12); const e = 0.6 + 0.4 * wk.ease.expoOut(k); ctx.scale(e, e); ctx.globalAlpha = wk.clamp(k * 3);
    ctx.font = wk.font('Ma Shan Zheng', Math.round(o.size)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = o.size * 0.14; ctx.strokeStyle = P.white; ctx.strokeText(o.text, 0, 0);
    ctx.fillStyle = o.color || P.red; ctx.fillText(o.text, 0, 0);
    ctx.restore();
  };

  /** 速度线：一组水平墨线（「嗖」地划过），k 0..1 先伸后收。 */
  H.speed = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0 || k >= 1) return;
    const u = o.u, r = wk.rng(o.seed ?? 4), grow = Math.sin(k * Math.PI);
    for (let i = 0; i < (o.n ?? 9); i++) {
      const y = o.y + r.range(-0.5, 0.5) * o.h, len = r.range(0.4, 1) * o.w * grow, x1 = o.x + r.range(-0.1, 0.1) * o.w;
      H.stroke(ctx, [[x1 - len, y], [x1, y]], r.range(2.5, 6) * u, P.inkSoft);
    }
  };

  /** 闪光（叮）：四角星 + 小圈。 */
  H.sparkle = function (ctx, x, y, r, k, u) {
    if (k <= 0 || k >= 1) return;
    const e = Math.sin(k * Math.PI), q = r * e;
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * 0.8);
    const p = new Path2D(); p.moveTo(0, -q); p.quadraticCurveTo(0, 0, q, 0); p.quadraticCurveTo(0, 0, 0, q); p.quadraticCurveTo(0, 0, -q, 0); p.quadraticCurveTo(0, 0, 0, -q);
    H.fill(ctx, p, P.sun, { line: 3 * u });
    ctx.restore();
  };

  // ---------- Q 版小人 ----------

  /**
   * Q 版小人（两头半身）：圆头、点眼睛、腮红、概括化的时代服饰。原点在两脚之间的地面，身高 h，面朝 +x（dir = -1 朝左）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, dir?:number, line:number, outfit:'scholar'|'craftsman', eyes?:'dot'|'happy'|'tired'|'wow'|'closed', mouth?:'smile'|'open'|'pant'|'flat'|'grin'|'o', handF?:number[], handB?:number[], fistF?:'fist'|'thumb', bob?:number, lean?:number, sweat?:number, look?:number, brow?:number, step?:number}} o
   *   handF / handB 为近侧 / 远侧手的位置（单位身高，y 向上为负）；step 0..1 走路相位（两只脚交替抬起）
   */
  H.kid = function (ctx, o) {
    const h = o.h, ln = o.line, X = (v) => v * h, dir = o.dir ?? 1, sch = o.outfit === 'scholar';
    const robe = sch ? P.indigo : P.ochre, robeD = sch ? P.indigoDeep : P.ochreDeep;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(dir, 1); ctx.rotate(o.lean ?? 0); ctx.translate(0, -(o.bob ?? 0) * h);
    const hf = o.handF || [0.16, -0.32], hb = o.handB || [-0.16, -0.32];
    const arm = (sh, hd, front) => {
      const s0 = [X(sh[0]), X(sh[1])], e = [X(hd[0]), X(hd[1])];
      const el = R.ik2(s0[0], s0[1], e[0], e[1], X(0.12), X(0.11), front ? -1 : 1);
      H.tube(ctx, [s0, el, e], X(sch ? 0.085 : 0.07), front ? robe : robeD, ln);
      if (!sch) H.tube(ctx, [el, e], X(0.055), P.skin, ln);
    };
    const hand = (hd, kind) => {
      const x = X(hd[0]), y = X(hd[1]);
      H.fill(ctx, circ(x, y, X(0.042)), P.skin, { line: ln });
      if (kind === 'thumb') { H.fill(ctx, rrect(x - X(0.016), y - X(0.1), X(0.032), X(0.07), X(0.016)), P.skin, { line: ln }); H.fill(ctx, circ(x, y, X(0.038)), P.skin, { line: 0 }); H.stroke(ctx, [[x - X(0.01), y - X(0.005)], [x + X(0.03), y - X(0.005)]], ln * 0.7); }
    };
    // 远侧手臂
    arm([-0.1, -0.5], hb, false); hand(hb, 'fist');
    // 脚
    const st = o.step ?? -1;
    for (const sx of [-1, 1]) {
      const lift = st >= 0 ? Math.max(0, Math.sin((st + (sx > 0 ? 0 : 0.5)) * TAU)) * 0.05 : 0;
      H.fill(ctx, ell(X(sx * 0.08 + 0.02), X(-0.03 - lift), X(0.07), X(0.035)), sch ? P.ink : P.woodDeep, { line: ln });
    }
    // 身体
    if (sch) {
      const body = poly([[X(-0.12), X(-0.58)], [X(0.12), X(-0.58)], [X(0.2), X(-0.04)], [X(-0.2), X(-0.04)]]);
      H.fill(ctx, body, robe, { line: ln, shade: robeD, ox: X(0.05), oy: 0 });
      // 交领
      H.stroke(ctx, [[X(-0.08), X(-0.58)], [X(0.07), X(-0.38)]], X(0.035), P.white); H.stroke(ctx, [[X(0.08), X(-0.58)], [X(0.01), X(-0.47)]], X(0.035), P.white);
      H.stroke(ctx, [[X(-0.08), X(-0.58)], [X(0.07), X(-0.38)]], ln * 0.6);
      // 腰带
      ctx.save(); ctx.clip(body); ctx.fillStyle = P.red; ctx.fillRect(X(-0.3), X(-0.36), X(0.6), X(0.045)); ctx.restore();
      H.stroke(ctx, [[X(0.02), X(-0.33)], [X(0.0), X(-0.2)]], X(0.02), P.red);
      ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.stroke(body); ctx.restore();
    } else {
      const body = poly([[X(-0.12), X(-0.58)], [X(0.12), X(-0.58)], [X(0.17), X(-0.2)], [X(-0.17), X(-0.2)]]);
      H.fill(ctx, body, robe, { line: ln, shade: robeD, ox: X(0.04) });
      for (const sx of [-1, 1]) H.tube(ctx, [[X(sx * 0.07), X(-0.2)], [X(sx * 0.08), X(-0.06)]], X(0.07), P.woodDeep, ln);
      H.fill(ctx, rrect(X(-0.1), X(-0.45), X(0.2), X(0.26), X(0.03)), P.white, { line: ln });
      H.stroke(ctx, [[X(-0.12), X(-0.44)], [X(0.12), X(-0.44)]], ln * 0.6);
      H.fill(ctx, rrect(X(-0.17), X(-0.3), X(0.34), X(0.035), X(0.01)), P.woodDeep, { line: ln * 0.8 });
    }
    // 头
    const hy = -0.79, hr = 0.2, look = (o.look ?? 0) * 0.03;
    H.fill(ctx, rrect(X(-0.035), X(-0.62), X(0.07), X(0.05), X(0.01)), P.skin, { line: ln });
    const head = circ(0, X(hy), X(hr));
    H.fill(ctx, head, P.skin, { line: ln, shade: P.skinDeep, ox: X(0.04), oy: X(0.03) });
    // 帽 / 发
    if (sch) {
      // 书生：黑色软帽、后面两根短带
      H.tube(ctx, [[X(-0.12), X(-0.92)], [X(-0.26), X(-0.84)]], X(0.03), P.ink, ln * 0.5);
      H.tube(ctx, [[X(-0.1), X(-0.95)], [X(-0.24), X(-0.95)]], X(0.03), P.ink, ln * 0.5);
      const cap = new Path2D(); cap.moveTo(X(-0.2), X(-0.82)); cap.quadraticCurveTo(X(-0.21), X(-1.02), X(0), X(-1.03)); cap.quadraticCurveTo(X(0.2), X(-1.02), X(0.2), X(-0.84)); cap.quadraticCurveTo(X(0), X(-0.9), X(-0.2), X(-0.82)); cap.closePath();
      H.fill(ctx, cap, P.ink, { line: ln });
      H.fill(ctx, ell(X(-0.02), X(-1.04), X(0.07), X(0.06)), P.ink, { line: ln });
    } else {
      // 工匠：宽檐草帽
      H.fill(ctx, ell(X(0), X(-0.95), X(0.32), X(0.06)), P.straw, { line: ln, shade: P.strawDeep, oy: -X(0.02) });
      const crown = new Path2D(); crown.moveTo(X(-0.15), X(-0.96)); crown.quadraticCurveTo(X(0), X(-1.16), X(0.15), X(-0.96)); crown.closePath();
      H.fill(ctx, crown, P.straw, { line: ln, shade: P.strawDeep, ox: X(0.03) });
      ctx.save(); ctx.clip(crown); for (let i = -3; i <= 3; i++) H.stroke(ctx, [[X(i * 0.05), X(-0.95)], [X(i * 0.02), X(-1.12)]], ln * 0.4, P.strawDeep); ctx.restore();
      H.stroke(ctx, [[X(-0.15), X(-0.965)], [X(0.15), X(-0.965)]], X(0.02), P.red);
      for (let i = -5; i <= 5; i++) H.stroke(ctx, [[X(i * 0.055), X(-0.93)], [X(i * 0.06), X(-0.96)]], ln * 0.35, P.strawDeep);
    }
    // 脸
    const ex = [X(0.02 + look), X(0.12 + look)], ey = X(-0.79), eyes = o.eyes || 'dot';
    for (const x of ex) {
      if (eyes === 'happy') H.stroke(ctx, [[x - X(0.022), ey + X(0.008)], [x, ey - X(0.014)], [x + X(0.022), ey + X(0.008)]], ln * 1.1);
      else if (eyes === 'closed') H.stroke(ctx, [[x - X(0.022), ey], [x + X(0.022), ey]], ln * 1.1);
      else if (eyes === 'tired') { H.stroke(ctx, [[x - X(0.024), ey - X(0.012)], [x + X(0.02), ey + X(0.004)]], ln); H.fill(ctx, ell(x, ey + X(0.012), X(0.01), X(0.012)), P.ink, { line: 0 }); }
      else if (eyes === 'wow') { H.fill(ctx, circ(x, ey, X(0.028)), P.white, { line: ln * 0.8 }); H.fill(ctx, circ(x + X(0.006), ey, X(0.01)), P.ink, { line: 0 }); }
      else H.fill(ctx, ell(x, ey, X(0.013), X(0.018)), P.ink, { line: 0 });
      if ((o.brow ?? 0) !== 0) H.stroke(ctx, [[x - X(0.02), ey - X(0.045) - o.brow * X(0.012)], [x + X(0.02), ey - X(0.05) + o.brow * X(0.005)]], ln * 0.8);
    }
    ctx.save(); ctx.globalAlpha = 0.6; for (const x of [X(-0.04), X(0.17)]) { ctx.fillStyle = P.blush; ctx.beginPath(); ctx.ellipse(x + X(look), X(-0.74), X(0.03), X(0.017), 0, 0, TAU); ctx.fill(); } ctx.restore();
    const mx = X(0.07 + look), my = X(-0.715), m = o.mouth || 'smile';
    if (m === 'open' || m === 'pant' || m === 'o') { const r = m === 'pant' ? X(0.024) : m === 'o' ? X(0.018) : X(0.03); const p = new Path2D(); p.ellipse(mx, my + X(0.005), r * 1.1, r * (m === 'open' ? 0.9 : 1), 0, 0, TAU); H.fill(ctx, p, P.redDeep, { line: ln * 0.8 }); }
    else if (m === 'grin') { const p = new Path2D(); p.moveTo(mx - X(0.045), my - X(0.01)); p.lineTo(mx + X(0.045), my - X(0.01)); p.quadraticCurveTo(mx, my + X(0.05), mx - X(0.045), my - X(0.01)); p.closePath(); H.fill(ctx, p, P.redDeep, { line: ln * 0.8 }); }
    else if (m === 'flat') H.stroke(ctx, [[mx - X(0.025), my], [mx + X(0.025), my]], ln * 0.9);
    else { ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(mx, my - X(0.02), X(0.03), 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); ctx.restore(); }
    if ((o.sweat ?? 0) > 0) H.drop(ctx, X(-0.17), X(-0.9) + o.sweat * X(0.06), X(0.028), ln);
    // 近侧手臂
    arm([0.1, -0.5], hf, true); hand(hf, o.fistF || 'fist');
    ctx.restore();
  };

  /** 汗滴。 */
  H.drop = function (ctx, x, y, r, ln) { const p = new Path2D(); p.moveTo(x, y - r * 2); p.quadraticCurveTo(x + r * 1.2, y, x, y + r); p.quadraticCurveTo(x - r * 1.2, y, x, y - r * 2); H.fill(ctx, p, P.sky, { line: ln * 0.8 }); };

  // ---------- 道具 ----------

  /** 一卷竹简（侧放的筒）：一根根竹片的竖线、两道编绳。w × h 的外框，左上角 (x, y)。 */
  H.slips = function (ctx, x, y, w, h, ln, seed = 1) {
    const body = rrect(x, y, w, h, h * 0.18);
    H.fill(ctx, body, P.bamboo, { line: ln, shade: P.bambooDeep, oy: h * 0.18 });
    ctx.save(); ctx.clip(body);
    const n = Math.max(4, Math.round(w / (h * 0.32)));
    for (let i = 1; i < n; i++) H.stroke(ctx, [[x + (i * w) / n, y], [x + (i * w) / n, y + h]], ln * 0.4, P.bambooDeep);
    const r = wk.rng(seed);
    ctx.globalAlpha = 0.6; for (let i = 0; i < n; i++) if (r() < 0.6) H.stroke(ctx, [[x + ((i + 0.5) * w) / n, y + h * 0.2], [x + ((i + 0.5) * w) / n, y + h * r.range(0.5, 0.8)]], ln * 0.5, P.inkSoft);
    ctx.restore();
    for (const k of [0.25, 0.75]) H.stroke(ctx, [[x + w * k, y - 2], [x + w * k, y + h + 2]], ln * 0.9, P.redDeep);
  };

  /** 一摞竹简（从下往上叠，略有左右错位；sway 让整摞晃）。返回顶端中点。 */
  H.slipStack = function (ctx, x, base, w, n, ln, sway = 0, seed = 3) {
    const r = wk.rng(seed), hh = w * 0.3;
    let y = base;
    for (let i = 0; i < n; i++) {
      const off = r.range(-0.08, 0.08) * w + sway * i * i * 0.6, ww = w * r.range(0.9, 1.05);
      y -= hh * 0.95;
      H.slips(ctx, x - ww / 2 + off, y, ww, hh, ln, seed * 31 + i);
    }
    return [x + sway * n * n * 0.6, y];
  };

  /** 石臼：石碗 + 里面一团树皮纤维；杵由 pestle(0..1 高度) 控制，返回杵顶端（让手握住）。 */
  H.mortar = function (ctx, x, base, w, ln, pestle) {
    const hh = w * 0.55;
    const bowl = new Path2D(); bowl.moveTo(x - w / 2, base - hh); bowl.lineTo(x + w / 2, base - hh); bowl.quadraticCurveTo(x + w * 0.45, base, x, base); bowl.quadraticCurveTo(x - w * 0.45, base, x - w / 2, base - hh); bowl.closePath();
    // 杵（先画，臼口盖住它的下端）
    const py = base - hh * 0.6 - pestle * w * 0.3, top = [x + w * 0.05, py - w * 0.6];
    H.tube(ctx, [[x, py], top], w * 0.13, P.wood, ln);
    H.fill(ctx, ell(x, py, w * 0.12, w * 0.09), P.woodDeep, { line: ln });
    H.fill(ctx, bowl, P.stone, { line: ln, shade: P.stoneDeep, ox: w * 0.12 });
    H.fill(ctx, ell(x, base - hh, w / 2, w * 0.12), P.stoneDeep, { line: ln });
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, base - hh, w / 2 - ln, w * 0.12 - ln, 0, 0, TAU); ctx.clip();
    for (let i = 0; i < 9; i++) { const a = i * 0.7; H.stroke(ctx, [[x - w * 0.35 + i * w * 0.08, base - hh + Math.sin(a) * w * 0.04], [x - w * 0.3 + i * w * 0.08, base - hh - w * 0.03]], ln * 0.7, P.ochreDeep); }
    ctx.restore();
    return top;
  };

  /** 木桶纸浆槽：木箍、乳白纸浆、浮着的纤维与水纹（t 让水纹动）。 */
  H.vat = function (ctx, x, base, w, ln, t, ripple = 0) {
    const hh = w * 0.5, top = base - hh;
    const tub = poly([[x - w / 2, top], [x + w / 2, top], [x + w * 0.45, base], [x - w * 0.45, base]]);
    H.fill(ctx, tub, P.wood, { line: ln, shade: P.woodDeep, ox: w * 0.1 });
    ctx.save(); ctx.clip(tub); for (let i = 1; i < 7; i++) H.stroke(ctx, [[x - w / 2 + (i * w) / 7, top], [x - w * 0.45 + (i * w * 0.9) / 7, base]], ln * 0.5, P.woodDeep); ctx.restore();
    for (const k of [0.3, 0.75]) H.stroke(ctx, [[x - w / 2 + w * 0.05 * k, top + hh * k], [x + w / 2 - w * 0.05 * k, top + hh * k]], ln * 1.4, P.ink);
    H.fill(ctx, ell(x, top, w / 2, w * 0.1), P.pulp, { line: ln });
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, top, w / 2 - ln, w * 0.1 - ln, 0, 0, TAU); ctx.clip();
    const r = wk.rng(8);
    for (let i = 0; i < 14; i++) { const fx = x + r.range(-0.4, 0.4) * w, fy = top + r.range(-0.06, 0.06) * w; H.stroke(ctx, [[fx, fy], [fx + r.range(-14, 14), fy + r.range(-4, 4)]], ln * 0.4, P.edge); }
    if (ripple > 0) for (let i = 0; i < 3; i++) { const q = ((t * 0.8 + i / 3) % 1); ctx.globalAlpha = (1 - q) * ripple; ctx.strokeStyle = P.sky; ctx.lineWidth = ln * 0.7; ctx.beginPath(); ctx.ellipse(x, top, w * 0.1 + q * w * 0.35, w * 0.02 + q * w * 0.07, 0, 0, TAU); ctx.stroke(); }
    ctx.restore();
  };

  /** 竹帘（抄纸的框）：木框 + 细密竹丝；sheet 0..1 为上面那层纸浆的厚度；drip 让水往下滴。 */
  H.mold = function (ctx, cx, cy, w, h, ln, sheet = 0, t = 0, drip = 0) {
    const fr = rrect(cx - w / 2, cy - h / 2, w, h, 4);
    H.fill(ctx, fr, P.bamboo, { line: ln });
    ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2 + w * 0.06, cy - h / 2 + h * 0.15, w * 0.88, h * 0.7); ctx.clip();
    ctx.fillStyle = P.bambooDeep; ctx.fillRect(cx - w, cy - h, 2 * w, 2 * h);
    for (let i = 0; i < 40; i++) H.stroke(ctx, [[cx - w / 2 + (i * w) / 40, cy - h], [cx - w / 2 + (i * w) / 40, cy + h]], 1.2, P.bamboo);
    if (sheet > 0) { ctx.globalAlpha = 0.25 + 0.7 * sheet; ctx.fillStyle = P.pulp; ctx.fillRect(cx - w, cy - h, 2 * w, 2 * h); }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.stroke(fr); ctx.restore();
    if (drip > 0) for (let i = 0; i < 5; i++) { const r = wk.rng(60 + i), q = ((t * 1.6 + r()) % 1), dx = cx + r.range(-0.4, 0.4) * w; ctx.save(); ctx.globalAlpha = drip * (1 - q); H.drop(ctx, dx, cy + h / 2 + q * h * 1.4, 5 * (ln / 4), ln * 0.6); ctx.restore(); }
  };

  /** 晾纸架：两根竹竿撑一根横竿，挂着几张纸（轻轻摆），n 张。 */
  H.rack = function (ctx, x0, x1, top, base, ln, t, n = 3) {
    for (const x of [x0, x1]) H.tube(ctx, [[x, base], [x, top - 20]], ln * 3, P.bamboo, ln);
    H.tube(ctx, [[x0 - 20, top], [x1 + 20, top]], ln * 2.6, P.bamboo, ln);
    const sw = ((x1 - x0) / n) * 0.78, sh = (base - top) * 0.55;
    for (let i = 0; i < n; i++) {
      const cx = x0 + ((i + 0.5) * (x1 - x0)) / n, a = Math.sin(t * 1.4 + i * 1.3) * 0.03;
      ctx.save(); ctx.translate(cx, top); ctx.rotate(a);
      H.fill(ctx, H.poly([[-sw / 2, 0], [sw / 2, 0], [sw / 2 + 4, sh], [-sw / 2 - 2, sh - 4]]), P.white, { line: ln, shade: P.paperDeep, ox: sw * 0.18 });
      for (const k of [-0.3, 0.3]) H.fill(ctx, H.rrect(k * sw - 5, -8, 10, 22, 3), P.woodDeep, { line: ln * 0.6 });
      ctx.restore();
    }
  };

  /** 一堆剥下来的树皮（几条弯弯的褐色长条，交叉堆着）。 */
  H.bark = function (ctx, x, base, w, ln) {
    const r = wk.rng(29);
    for (let i = 0; i < 6; i++) {
      const y = base - i * w * 0.05 - w * 0.03, a = r.range(-0.25, 0.25), l = w * r.range(0.7, 1);
      ctx.save(); ctx.translate(x + r.range(-0.1, 0.1) * w, y); ctx.rotate(a);
      const p = new Path2D(); p.moveTo(-l / 2, 0); p.quadraticCurveTo(0, -w * 0.08, l / 2, 0); p.lineTo(l / 2, w * 0.06); p.quadraticCurveTo(0, -w * 0.02, -l / 2, w * 0.06); p.closePath();
      H.fill(ctx, p, i % 2 ? P.wood : P.ochreDeep, { line: ln * 0.8 });
      ctx.restore();
    }
  };

  /**
   * 迎光的一张纸（特写）：纸面半透、纤维纹、背后阳光透过来（glow 0..1）、纸边略不齐。
   * 纸纹理缓存；光与纤维的显影随 glow。
   * @param {{x:number, y:number, w:number, h:number, glow:number, u:number, line:number, rot?:number}} o 中心与尺寸
   */
  H.sheet = function (ctx, o) {
    const { x, y, w, h, u } = o, g = wk.clamp(o.glow);
    const W0 = Math.round(w), H0 = Math.round(h);
    const base = C.cached(`histoon-sheet:${W0}x${H0}`, W0, H0, (c, cw, ch) => {
      c.fillStyle = P.white; c.fillRect(0, 0, cw, ch);
      const n = wk.noise(5);
      for (let yy = 0; yy < ch; yy += 6 * u) for (let xx = 0; xx < cw; xx += 6 * u) { const v = n.fbm2(xx / (90 * u), yy / (90 * u), 3); c.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.5})` : `rgba(200,170,120,${-v * 0.3})`; c.fillRect(xx, yy, 6 * u, 6 * u); }
    });
    const fib = C.cached(`histoon-fibers:${W0}x${H0}`, W0, H0, (c, cw, ch) => {
      const r = wk.rng(44); c.lineCap = 'round';
      for (let i = 0; i < 520; i++) { const fx = r() * cw, fy = r() * ch, a = r() * TAU, l = r.range(8, 40) * u; c.strokeStyle = `rgba(150,115,60,${r.range(0.25, 0.6)})`; c.lineWidth = r.range(0.8, 2.2) * u; c.beginPath(); c.moveTo(fx, fy); c.quadraticCurveTo(fx + Math.cos(a + 0.6) * l * 0.5, fy + Math.sin(a + 0.6) * l * 0.5, fx + Math.cos(a) * l, fy + Math.sin(a) * l); c.stroke(); }
    });
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? 0);
    // 纸边略不齐
    const edge = new Path2D(), nz = wk.noise(9), N = 60;
    const pt = (q) => { const k = q * 4, side = Math.floor(k) % 4, f = k - Math.floor(k), j = nz.n1(q * 40) * 5 * u; if (side === 0) return [-w / 2 + f * w, -h / 2 + j]; if (side === 1) return [w / 2 + j, -h / 2 + f * h]; if (side === 2) return [w / 2 - f * w, h / 2 + j]; return [-w / 2 + j, h / 2 - f * h]; };
    for (let i = 0; i <= N * 4; i++) { const p = pt(i / (N * 4)); i ? edge.lineTo(p[0], p[1]) : edge.moveTo(p[0], p[1]); }
    edge.closePath();
    ctx.save(); ctx.clip(edge);
    ctx.drawImage(base, -w / 2, -h / 2);
    // 迎光：纸后的太阳透出一团暖光，纤维随之显出来
    const [lx, ly] = o.light || [w * 0.25, -h * 0.3], lr = o.lightR ?? h * 0.2;
    const lg = ctx.createRadialGradient(lx, ly, lr * 0.6, lx, ly, Math.max(w, h) * 0.75);
    lg.addColorStop(0, `rgba(255,214,110,${0.75 * g})`); lg.addColorStop(0.35, `rgba(255,226,150,${0.35 * g})`); lg.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = lg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.globalAlpha = 0.25 + 0.75 * g; ctx.drawImage(fib, -w / 2, -h / 2); ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = P.ink; ctx.lineWidth = o.line; ctx.lineJoin = 'round'; ctx.stroke(edge);
    ctx.restore();
  };

  /** 卡通太阳：圆脸 + 一圈三角光芒（慢慢转），可带笑脸。 */
  H.sun = function (ctx, x, y, r, t, ln, k = 1) {
    if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = wk.clamp(k);
    ctx.save(); ctx.rotate(t * 0.25);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; H.fill(ctx, poly([[Math.cos(a - 0.12) * r * 1.15, Math.sin(a - 0.12) * r * 1.15], [Math.cos(a) * r * (i % 2 ? 1.5 : 1.7), Math.sin(a) * r * (i % 2 ? 1.5 : 1.7)], [Math.cos(a + 0.12) * r * 1.15, Math.sin(a + 0.12) * r * 1.15]]), P.sun, { line: ln }); }
    ctx.restore();
    H.fill(ctx, circ(0, 0, r), P.sun, { line: ln, shade: P.ochre, ox: r * 0.12, oy: r * 0.12 });
    ctx.restore();
  };

  /**
   * 示意地图（虚构的大陆）：海水纹、海岸线、河、山的符号、城点；路线虚线按 route 0..1 画出，末端箭头。
   * 底图缓存；路线与城点随 route。所有地名都是「甲地」这类代称。
   * @param {{x:number, y:number, w:number, h:number, route:number, u:number, line:number, title?:string}} o
   */
  H.map = function (ctx, s, o) {
    const { x, y, w, h, u } = o, ln = o.line;
    const img = C.cached(`histoon-map:${Math.round(w)}x${Math.round(h)}`, Math.round(w), Math.round(h), (g, cw, ch) => {
      g.fillStyle = 'rgba(169,198,192,0.55)'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(80,120,115,0.5)'; g.lineWidth = 2 * u;
      for (let yy = 30 * u; yy < ch; yy += 46 * u) for (let xx = ((yy / (46 * u)) % 2) * 40 * u; xx < cw; xx += 90 * u) { g.beginPath(); g.arc(xx, yy, 10 * u, Math.PI * 1.1, Math.PI * 1.9); g.arc(xx + 20 * u, yy, 10 * u, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      // 大陆：噪声扰动的椭圆
      const n = wk.noise(13), land = new Path2D(), N = 90;
      for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, q = 1 + 0.22 * n.fbm1(a * 1.3 + 2, 3); const px = cw * 0.5 + Math.cos(a) * cw * 0.42 * q, py = ch * 0.52 + Math.sin(a) * ch * 0.36 * q; i ? land.lineTo(px, py) : land.moveTo(px, py); }
      land.closePath();
      g.fillStyle = P.paperDeep; g.fill(land);
      g.strokeStyle = P.inkSoft; g.lineWidth = 3 * u; g.stroke(land);
      g.save(); g.clip(land);
      g.strokeStyle = 'rgba(94,154,124,0.8)'; g.lineWidth = 4 * u; g.beginPath(); for (let i = 0; i <= 30; i++) { const q = i / 30; g.lineTo(cw * (0.15 + 0.6 * q), ch * (0.3 + 0.35 * q + 0.06 * Math.sin(q * 9))); } g.stroke();
      // 山的符号
      g.strokeStyle = P.inkSoft; g.lineWidth = 2.5 * u; g.fillStyle = 'rgba(94,154,124,0.35)';
      [[0.3, 0.42], [0.36, 0.38], [0.62, 0.32], [0.68, 0.36], [0.55, 0.72]].forEach(([a, b]) => { const mx = a * cw, my = b * ch, r = 22 * u; g.beginPath(); g.moveTo(mx - r, my + r * 0.6); g.lineTo(mx, my - r * 0.7); g.lineTo(mx + r, my + r * 0.6); g.fill(); g.stroke(); });
      g.restore();
      // 罗盘
      const cx = cw * 0.9, cy = ch * 0.15, r = 30 * u;
      g.strokeStyle = P.inkSoft; g.lineWidth = 2 * u; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
      g.fillStyle = P.red; g.beginPath(); g.moveTo(cx, cy - r * 1.2); g.lineTo(cx + r * 0.25, cy); g.lineTo(cx - r * 0.25, cy); g.fill();
      g.fillStyle = P.inkSoft; g.beginPath(); g.moveTo(cx, cy + r * 1.2); g.lineTo(cx + r * 0.25, cy); g.lineTo(cx - r * 0.25, cy); g.fill();
      g.font = wk.font('ZCOOL XiaoWei', Math.round(22 * u)); g.textAlign = 'center'; g.fillText('北', cx, cy - r * 1.55);
    });
    ctx.save();
    ctx.translate(x, y);
    ctx.save(); ctx.translate(8 * u, 8 * u); ctx.fillStyle = 'rgba(42,31,26,0.25)'; ctx.fillRect(0, 0, w, h); ctx.restore();
    ctx.drawImage(img, 0, 0);
    ctx.strokeStyle = P.ink; ctx.lineWidth = ln; ctx.strokeRect(0, 0, w, h);
    // 路线
    const pts = [[0.78, 0.38], [0.62, 0.5], [0.46, 0.46], [0.3, 0.6], [0.16, 0.5]].map(([a, b]) => [a * w, b * h]);
    const path = C.smoothPath(pts, 4 * u), k = wk.clamp(o.route), n = Math.floor(path.pts.length * k);
    ctx.save(); ctx.strokeStyle = P.red; ctx.lineWidth = 6 * u; ctx.setLineDash([14 * u, 10 * u]); ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(path.pts[i][0], path.pts[i][1]) : ctx.moveTo(path.pts[i][0], path.pts[i][1]); ctx.stroke(); ctx.restore();
    if (n > 2) { const a = path.pts[n - 1], b = path.pts[Math.max(0, n - 6)], ang = Math.atan2(a[1] - b[1], a[0] - b[0]); ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang); H.fill(ctx, poly([[14 * u, 0], [-10 * u, -11 * u], [-10 * u, 11 * u]]), P.red, { line: 2.5 * u }); ctx.restore(); }
    const names = ['甲地', '乙地', '丙地', '丁地', '戊地'];
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(26 * u)); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    pts.forEach((p, i) => { const on = k >= i / (pts.length - 1) - 0.02; H.fill(ctx, circ(p[0], p[1], 9 * u), on ? P.red : P.white, { line: 2.5 * u }); if (on) { ctx.fillStyle = P.ink; ctx.fillText(names[i], p[0], p[1] + 14 * u); } });
    if (o.title) { ctx.font = wk.font('ZCOOL XiaoWei', Math.round(30 * u)); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = P.ink; ctx.fillText(o.title, 18 * u, 14 * u); }
    ctx.restore();
  };

  /** 标注：一条细墨引线 + 圆圈编号 + 标签字（教科书插图的标注），k 0→1 从引线起点画出。 */
  H.label = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, e = wk.ease.cubicOut(k), ex = wk.lerp(o.x0, o.x1, e), ey = wk.lerp(o.y0, o.y1, e);
    ctx.save();
    H.stroke(ctx, [[o.x0, o.y0], [ex, ey]], 2.5 * u, P.inkSoft);
    H.fill(ctx, circ(o.x0, o.y0, 5 * u), P.inkSoft, { line: 0 });
    if (k > 0.6) {
      ctx.globalAlpha = wk.clamp((k - 0.6) / 0.4);
      ctx.font = wk.font('Noto Sans SC', Math.round(o.size ?? 34 * u), '700'); ctx.textBaseline = 'middle'; ctx.textAlign = o.x1 < o.x0 ? 'right' : 'left';
      const tw = ctx.measureText(o.text).width, pad = 10 * u, bx = o.x1 < o.x0 ? o.x1 - tw - 2 * pad : o.x1;
      H.fill(ctx, rrect(bx, o.y1 - (o.size ?? 34 * u) * 0.75, tw + 2 * pad, (o.size ?? 34 * u) * 1.5, 6 * u), P.white, { line: 2.5 * u });
      ctx.fillStyle = P.ink; ctx.fillText(o.text, o.x1 < o.x0 ? o.x1 - pad : o.x1 + pad, o.y1 + 1 * u);
    }
    ctx.restore();
  };

  /** 片尾题签：竖长条白签、朱红边，题字用站酷小薇；右侧一枚小红印「完」。 */
  H.title = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = o.u, sz = o.size ?? 64 * u;
    ctx.save(); ctx.font = wk.font('ZCOOL XiaoWei', Math.round(sz));
    const w = ctx.measureText(o.text).width + sz * 1.2, h = sz * 1.7, e = 0.7 + 0.3 * wk.ease.expoOut(k);
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0.03); ctx.scale(e, e); ctx.globalAlpha = wk.clamp(k * 3);
    ctx.fillStyle = 'rgba(42,31,26,0.3)'; ctx.fillRect(-w / 2 + 8 * u, -h / 2 + 8 * u, w, h);
    H.fill(ctx, rrect(-w / 2, -h / 2, w, h, 6 * u), P.white, { line: 4 * u });
    ctx.strokeStyle = P.red; ctx.lineWidth = 2.5 * u; ctx.strokeRect(-w / 2 + 9 * u, -h / 2 + 9 * u, w - 18 * u, h - 18 * u);
    ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.text, 0, sz * 0.05);
    // 小红印
    const sx = w / 2 + sz * 0.15, sy = h / 2 - sz * 0.2, ss = sz * 0.85;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.08);
    ctx.fillStyle = P.red; ctx.fillRect(-ss / 2, -ss / 2, ss, ss);
    ctx.fillStyle = P.white; ctx.font = wk.font('Ma Shan Zheng', Math.round(ss * 0.72)); ctx.fillText('完', 0, ss * 0.04);
    ctx.globalCompositeOperation = 'destination-out'; const r = wk.rng(12); for (let i = 0; i < 30; i++) { ctx.globalAlpha = r.range(0.2, 0.6); ctx.fillRect(r.range(-ss / 2, ss / 2), r.range(-ss / 2, ss / 2), r.range(2, 6) * u, r.range(1, 3) * u); }
    ctx.restore();
    ctx.restore();
  };
})();
