// 全片是同一本「历史书」的一页：页眉时间轴一直在，游标在三个年代之间「嗖」地跳。
// 各镜的场景函数都吃全片时间 gt（表演一拍二取帧）；镜头文件只传同步点。
(function () {
  const H = wk.histoon, seg = wk.seg, lerp = wk.lerp;
  const STOPS = [{ p: 0.08, label: '很久以前' }, { p: 0.5, label: '约公元 2 世纪' }, { p: 0.9, label: '再后来' }];
  const loc = (kx, ky, wx, wy, h, dir) => [((wx - kx) / h) * dir, (wy - ky) / h]; // 世界坐标 → 小人局部（单位身高）

  /** 页面 + 时间轴（每镜第一句）。at 游标位置，zip 「嗖」的进度。 */
  function frame(ctx, s, at, zip) {
    const u = s.u, W = s.W, Hh = s.H;
    H.page(ctx, s, { folio: '— 纸的故事 —' });
    H.timeline(ctx, { x0: 0.14 * W, x1: 0.84 * W, y: 0.1 * Hh, stops: STOPS, at, zip, u });
    if (zip > 0 && zip < 1.4) H.sfx(ctx, { x: lerp(0.14, 0.84, at) * W - 120 * u, y: 0.1 * Hh + 10 * u, text: '嗖', size: 84 * u, k: seg(zip, 0, 0.25) * (1 - seg(zip, 1.1, 1.4)) });
  }
  function ground(ctx, s, y, x0, x1) {
    const u = s.u;
    ctx.save(); ctx.strokeStyle = H.palette.inkSoft; ctx.lineWidth = 3 * u; ctx.lineCap = 'round';
    ctx.beginPath(); for (let x = x0; x <= x1; x += 20 * u) ctx.lineTo(x, y + Math.sin(x / (60 * u)) * 3 * u); ctx.stroke();
    const r = wk.rng(71); for (let i = 0; i < 14; i++) { const gx = lerp(x0, x1, r()), gy = y + r.range(12, 40) * u; ctx.beginPath(); ctx.moveTo(gx - 10 * u, gy); ctx.lineTo(gx + 10 * u, gy); ctx.stroke(); }
    ctx.restore();
  }
  function shadow(ctx, x, y, w) { ctx.save(); ctx.fillStyle = 'rgba(42,31,26,0.16)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.16, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }

  wk.film = {
    STOPS,
    /** P01 竹简：书生抱着一摞竹简摇摇晃晃，旁边是一座竹简山。 */
    slips(ctx, s, gt) {
      const u = s.u, W = s.W, Hh = s.H, ln = H.line(s), t = H.twos(gt), por = s.orientation === 'portrait';
      frame(ctx, s, STOPS[0].p, 0);
      const gy = 0.88 * Hh;
      ground(ctx, s, gy, 0.06 * W, 0.94 * W);
      // 竹简山（夸张）
      const mx = por ? 0.7 * W : 0.78 * W, mw = (por ? 0.5 : 0.3) * W, r = wk.rng(5), bw = 120 * u;
      for (let row = 0; row < 9; row++) { const n = 8 - row; for (let i = 0; i < n; i++) { const x = mx - (n * bw * 0.82) / 2 + i * bw * 0.82 + r.range(-10, 10) * u; if (Math.abs(x - mx) > mw / 2 + bw) continue; H.slips(ctx, x - bw / 2, gy - (row + 1) * bw * 0.3, bw, bw * 0.3, ln, row * 10 + i); } }
      H.label(ctx, { x0: mx + 60 * u, y0: gy - 230 * u, x1: mx + 30 * u, y1: gy - 330 * u, text: '一部书 ≈ 一座竹简山（夸张）', size: 30 * u, u, k: seg(gt, 1.2, 1.7) });
      // 书生
      const h = (por ? 0.42 : 0.55) * Hh, walk = seg(gt, 0, 2.2, 'sineOut'), x = lerp(0.2 * W, 0.36 * W, walk) - (por ? 0.05 * W : 0);
      const moving = gt < 2.2, ph = t * 1.8;
      const bob = moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.03 : 0.004 * Math.sin(t * 9);
      const sway = (moving ? Math.sin(ph * Math.PI) * 6 : Math.sin(t * 5) * 2.5) * u;
      shadow(ctx, x + 0.08 * h, gy, 0.3 * h);
      const lookCam = gt > 2.2;
      H.kid(ctx, { x, y: gy, h, dir: 1, line: ln, outfit: 'scholar', eyes: lookCam ? 'tired' : 'tired', mouth: lookCam ? 'open' : 'pant', handF: [0.24, -0.34], handB: [0.26, -0.58], bob, lean: -0.07, sweat: seg(gt, 0.4, 1.6) + 0.01, look: lookCam ? -0.5 : 0.4, step: moving ? ph : -1, brow: 1 });
      const top = H.slipStack(ctx, x + 0.42 * h, gy - 0.26 * h - bob * h, 0.3 * h, 6, ln, sway * 0.12, 3);
      H.fill(ctx, H.circ(x + 0.27 * h, gy - 0.34 * h - bob * h, 0.042 * h), H.palette.skin, { line: ln });
      // 喘气的小云
      if (moving) for (let i = 0; i < 2; i++) { const q = ((t * 1.5 + i * 0.5) % 1); ctx.save(); ctx.globalAlpha = 1 - q; H.fill(ctx, H.circ(x + 0.2 * h + q * 0.1 * h, gy - 0.75 * h - q * 0.08 * h, (0.025 + q * 0.03) * h), H.palette.white, { line: ln * 0.6 }); ctx.restore(); }
      H.caption(ctx, { x: 0.06 * W, y: 0.2 * Hh, w: por ? 0.88 * W : 0.3 * W, text: '很久以前，字写在竹简上。', size: 38 * u, u, k: seg(gt, 0.2, 0.5), progress: seg(gt, 0.3, 1.4) });
      H.tag(ctx, { x: por ? 0.08 * W : 0.56 * W, y: por ? 0.33 * Hh : 0.22 * Hh, text: '很久以前 · 示意', u, k: seg(gt, 0.6, 1.0) });
      H.bubble(ctx, { x: x + 0.18 * h, y: gy - 0.98 * h, text: '一篇文章\n要搬一车？！', size: 40 * u, side: 1, u, lift: 20 * u, k: seg(gt, 2.3, 2.5) });
      void top;
    },

    /** P02 造纸：工匠在石臼里捣树皮，再到纸浆槽里捞出一层。cue：{ zip, hit: [..], dip, lift } */
    paper(ctx, s, gt, cue) {
      const u = s.u, W = s.W, Hh = s.H, ln = H.line(s), t = H.twos(gt), por = s.orientation === 'portrait';
      const zip = seg(gt, cue.zip, cue.zip + 0.45, 'cubicInOut');
      frame(ctx, s, lerp(STOPS[0].p, STOPS[1].p, zip), seg(gt, cue.zip, cue.zip + 0.7) * 1.4);
      H.speed(ctx, { x: 0.9 * W, y: 0.55 * Hh, w: 0.8 * W, h: 0.5 * Hh, k: seg(gt, cue.zip, cue.zip + 0.4), u, n: 12, seed: 9 });
      const gy = 0.86 * Hh, h = (por ? 0.3 : 0.42) * Hh;
      ground(ctx, s, gy, 0.06 * W, 0.94 * W);
      // 石臼：捣三下（每下在 hit 时刻落到底）
      const mX = (por ? 0.2 : 0.27) * W, mw = (por ? 0.24 : 0.15) * W;
      let p = 0;
      for (const hit of cue.hit) { const q = (gt - (hit - 0.4)) / 0.4; if (q >= 0 && q <= 1) p = q < 0.7 ? wk.ease.sineOut(q / 0.7) : 1 - (q - 0.7) / 0.3; }
      // 纸浆槽
      const vX = (por ? 0.74 : 0.62) * W, vw = (por ? 0.36 : 0.2) * W, vTop = gy - vw * 0.5;
      if (!por) H.rack(ctx, 0.78 * W, 0.92 * W, 0.44 * Hh, gy, ln, t, 3);
      H.bark(ctx, mX - mw * 0.95, gy, mw * 0.7, ln);
            shadow(ctx, mX, gy, mw * 0.6); shadow(ctx, vX, gy, vw * 0.55);
      const pt = H.mortar(ctx, mX, gy, mw, ln, p);
      H.vat(ctx, vX, gy, vw, ln, t, seg(gt, cue.dip, cue.dip + 0.2) * (1 - seg(gt, cue.lift + 0.8, cue.lift + 1.2)));
      // 工匠：先面朝左捣，再转身走到槽边、捞起竹帘
      const turn = gt >= cue.hit[2] + 0.25;
      const x0 = mX + 0.22 * h + mw * 0.05, x1 = vX - 0.26 * h, walkK = seg(gt, cue.hit[2] + 0.3, cue.dip - 0.1);
      const x = turn ? lerp(x0, x1, walkK) : x0, dir = turn ? 1 : -1;
      const moldY = gt < cue.dip ? vTop - 0.12 * h : gt < cue.lift ? lerp(vTop - 0.12 * h, vTop + 0.12 * h, seg(gt, cue.dip, cue.dip + 0.3, 'sineInOut')) : lerp(vTop + 0.12 * h, vTop - 0.42 * h, seg(gt, cue.lift, cue.lift + 0.4, 'cubicOut'));
      const moldX = x + 0.27 * h, moldW = 0.3 * h;
      let handF, handB;
      if (!turn) { handF = loc(x, gy, pt[0], pt[1] + 0.02 * h, h, dir); handB = loc(x, gy, pt[0] + 0.02 * h, pt[1] + 0.12 * h, h, dir); }
      else { handF = loc(x, gy, moldX + moldW / 2, moldY, h, dir); handB = loc(x, gy, moldX - moldW / 2, moldY, h, dir); }
      shadow(ctx, x, gy, 0.22 * h);
      const walking = turn && walkK > 0 && walkK < 1;
      H.kid(ctx, { x, y: gy, h, dir, line: ln, outfit: 'craftsman', eyes: gt > cue.lift + 0.3 ? 'happy' : 'dot', mouth: gt > cue.lift + 0.3 ? 'grin' : turn ? 'smile' : 'flat', handF, handB, step: walking ? t * 2.5 : -1, bob: walking ? Math.abs(Math.sin(t * 2.5 * Math.PI)) * 0.02 : 0, look: turn ? 0.3 : 0.3 });
      if (turn) {
        ctx.save(); if (gt >= cue.dip && gt < cue.lift + 0.4) { ctx.beginPath(); ctx.rect(0, 0, s.W, vTop + 2 * u); ctx.clip(); }
        H.mold(ctx, moldX, moldY, moldW, moldW * 0.62, ln, seg(gt, cue.dip + 0.2, cue.lift), t, seg(gt, cue.lift, cue.lift + 0.2));
        ctx.restore();
      }
      // 「咚」
      for (const hit of cue.hit) H.sfx(ctx, { x: mX - mw * 0.55, y: gy - mw * 0.7, text: '咚', size: 56 * u, rot: -0.2, color: H.palette.ink, k: seg(gt, hit, hit + 0.06) * (1 - seg(gt, hit + 0.3, hit + 0.4)) });
      H.label(ctx, { x0: mX - mw * 0.2, y0: gy - mw * 0.45, x1: mX - mw * 0.55, y1: gy - mw * 1.25, text: '① 捣烂树皮', size: 32 * u, u, k: seg(gt, cue.hit[0], cue.hit[0] + 0.5) });
      H.label(ctx, { x0: vX + vw * 0.25, y0: vTop + 4 * u, x1: vX + vw * 0.48, y1: vTop - 0.85 * h, text: '② 捞起纸浆', size: 32 * u, u, k: seg(gt, cue.dip, cue.dip + 0.5) });
      if (!por) H.label(ctx, { x0: 0.85 * W, y0: 0.6 * Hh, x1: 0.8 * W, y1: 0.38 * Hh, text: '③ 晾干', size: 32 * u, u, k: seg(gt, cue.lift + 0.3, cue.lift + 0.8) });
      H.caption(ctx, { x: 0.06 * W, y: 0.2 * Hh, w: por ? 0.88 * W : 0.5 * W, text: '后来，有位工匠把树皮捣成浆，再用竹帘捞起薄薄一层。', size: 36 * u, u, k: seg(gt, cue.zip + 0.4, cue.zip + 0.7), progress: seg(gt, cue.zip + 0.5, cue.zip + 2.3) });
      H.tag(ctx, { x: por ? 0.08 * W : 0.66 * W, y: por ? 0.36 * Hh : 0.22 * Hh, text: '约公元 2 世纪 · 示意', u, k: seg(gt, cue.zip + 0.6, cue.zip + 1.0) });
    },

    /** P03 迎光：一张纸被举起来，阳光透过纸。cue：{ ding } */
    sheet(ctx, s, gt, cue) {
      const u = s.u, W = s.W, Hh = s.H, ln = H.line(s), t = H.twos(gt), por = s.orientation === 'portrait';
      frame(ctx, s, STOPS[1].p, 0);
      const glow = seg(gt, 8.2, 9.6, 'sineInOut');
      const lift = seg(gt, 8.0, 8.5, 'cubicOut'), pw = (por ? 0.78 : 0.44) * W, ph = (por ? 0.34 : 0.5) * Hh;
      const cx = (por ? 0.5 : 0.56) * W, cy = (por ? 0.5 : 0.52) * Hh + (1 - lift) * 0.12 * Hh, rot = -0.03 + Math.sin(t * 1.3) * 0.006;
      // 太阳躲在纸后面偏右上：光芒从纸边漏出来
      const sx = cx + pw * 0.28, sy = cy - ph * 0.22, sr = 0.1 * Hh;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0.17 * Hh, W, Hh); ctx.clip(); ctx.globalAlpha = 0.06 + 0.3 * glow; ctx.fillStyle = H.palette.sun;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + t * 0.05; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * W, sy + Math.sin(a) * W); ctx.lineTo(sx + Math.cos(a + 0.07) * W, sy + Math.sin(a + 0.07) * W); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      H.sun(ctx, sx, sy, sr, t, ln, 1);
      H.sheet(ctx, { x: cx, y: cy, w: pw, h: ph, glow, u, line: ln, rot, light: [sx - cx, sy - cy], lightR: sr });
      // 两只手捏住下角（袖子从画面下方伸进来）
      for (const sgn of [-1, 1]) {
        const hx = cx + sgn * pw * 0.44, hy = cy + ph * 0.46;
        H.tube(ctx, [[hx + sgn * 0.05 * W, Hh + 40 * u], [hx + sgn * 0.02 * W, hy + 0.12 * Hh], [hx, hy + 20 * u]], 0.075 * Hh, H.palette.ochre, ln);
        H.fill(ctx, H.circ(hx, hy, 0.042 * Hh), H.palette.skin, { line: ln });
        H.fill(ctx, H.ell(hx - sgn * 0.012 * Hh, hy - 0.03 * Hh, 0.016 * Hh, 0.026 * Hh), H.palette.skin, { line: ln });
      }
      const d = cue.ding;
      H.sparkle(ctx, cx - pw * 0.36, cy - ph * 0.38, 46 * u, seg(gt, d, d + 0.6), u);
      H.sparkle(ctx, cx + pw * 0.05, cy + ph * 0.3, 30 * u, seg(gt, d + 0.12, d + 0.7), u);
      H.sfx(ctx, { x: cx - pw * 0.46, y: cy - ph * 0.52, text: '叮', size: 70 * u, rot: 0.15, color: H.palette.red, k: seg(gt, d, d + 0.1) });
      H.label(ctx, { x0: cx - pw * 0.15, y0: cy + ph * 0.12, x1: cx - pw * 0.62, y1: cy + ph * 0.3, text: '树皮纤维', size: 30 * u, u, k: seg(gt, 9.0, 9.5) });
      H.caption(ctx, { x: 0.06 * W, y: (por ? 0.8 : 0.24) * Hh, w: por ? 0.88 * W : 0.24 * W, text: '晾干、揭下——\n一张纸！', size: 40 * u, u, k: seg(gt, d + 0.2, d + 0.45), progress: seg(gt, d + 0.25, d + 1.0) });
    },

    /** P04 传开：书生拿着轻轻一卷纸冲镜头比赞，地图上画出传播路线。cue：{ zip, end } */
    spread(ctx, s, gt, cue) {
      const u = s.u, W = s.W, Hh = s.H, ln = H.line(s), t = H.twos(gt), por = s.orientation === 'portrait';
      const zip = seg(gt, cue.zip, cue.zip + 0.45, 'cubicInOut');
      frame(ctx, s, lerp(STOPS[1].p, STOPS[2].p, zip), seg(gt, cue.zip, cue.zip + 0.7) * 1.4);
      H.speed(ctx, { x: 0.9 * W, y: 0.55 * Hh, w: 0.8 * W, h: 0.5 * Hh, k: seg(gt, cue.zip, cue.zip + 0.4), u, n: 12, seed: 19 });
      const mx = por ? 0.08 * W : 0.47 * W, my = por ? 0.2 * Hh : 0.19 * Hh, mw = por ? 0.84 * W : 0.47 * W, mh = por ? 0.36 * Hh : 0.6 * Hh;
      H.map(ctx, s, { x: mx, y: my, w: mw, h: mh, route: seg(gt, 12.1, 13.7, 'sineInOut'), u, line: ln, title: '纸的传播路线 · 示意' });
      const gy = 0.88 * Hh, h = (por ? 0.34 : 0.52) * Hh, x = (por ? 0.36 : 0.25) * W;
      ground(ctx, s, gy, 0.06 * W, por ? 0.94 * W : 0.44 * W);
      shadow(ctx, x, gy, 0.24 * h);
      const pop = seg(gt, 12.05, 12.2);
      H.kid(ctx, { x, y: gy, h, dir: 1, line: ln, outfit: 'scholar', eyes: pop > 0 ? 'happy' : 'dot', mouth: pop > 0 ? 'grin' : 'smile', handF: wk.keys(pop, [[0, [0.2, -0.34]], [1, [0.27, -0.62]]]), handB: [-0.22, -0.4], fistF: pop > 0.5 ? 'thumb' : 'fist', bob: Math.abs(Math.sin(t * 3)) * 0.008, look: -0.2 });
      // 远侧手里一卷轻轻的纸
      const rx = x - 0.22 * h, ry = gy - 0.4 * h;
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(-0.5 + Math.sin(t * 3) * 0.05);
      H.fill(ctx, H.rrect(-0.13 * h, -0.03 * h, 0.26 * h, 0.06 * h, 0.03 * h), H.palette.white, { line: ln, shade: H.palette.paperDeep, oy: 0.015 * h });
      H.fill(ctx, H.ell(0.13 * h, 0, 0.012 * h, 0.03 * h), H.palette.paperDeep, { line: ln * 0.8 });
      H.stroke(ctx, [[0, -0.032 * h], [0, 0.032 * h]], ln * 0.9, H.palette.red);
      ctx.restore();
      H.fill(ctx, H.circ(rx, ry, 0.042 * h), H.palette.skin, { line: ln });
      H.bubble(ctx, { x: x + 0.2 * h, y: gy - 0.92 * h, text: '轻多了！', size: 44 * u, side: 1, u, lift: 18 * u, k: seg(gt, 12.3, 12.5) });
      H.caption(ctx, { x: 0.06 * W, y: 0.2 * Hh, w: por ? 0.88 * W : 0.38 * W, text: '纸又轻又好写，一路传到很多地方。', size: 34 * u, u, k: seg(gt, cue.zip + 0.4, cue.zip + 0.7), progress: seg(gt, cue.zip + 0.5, cue.zip + 1.9) });
      H.tag(ctx, { x: por ? 0.5 * W : 0.06 * W, y: por ? 0.6 * Hh : 0.37 * Hh, text: '再后来 · 示意', u, k: seg(gt, cue.zip + 0.6, cue.zip + 1.0) });
      H.title(ctx, { x: por ? 0.5 * W : 0.7 * W, y: por ? 0.66 * Hh : 0.88 * Hh, text: '纸是怎么来的', size: 58 * u, u, k: seg(gt, cue.end, cue.end + 0.25) });
    },
  };
})();
