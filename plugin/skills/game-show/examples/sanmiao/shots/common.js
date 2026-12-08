// 《三秒抢答》：同一座舞台上的一道抢答题。world(gt) 按全片时间画出舞台此刻的样子（1920×1080 设计坐标），
// 四个镜头只是取景不同，镜头之间用「推拉」连续衔接。所有动作卡在 120 BPM 的拍子上（一拍 0.5 秒）。
(function () {
  const G = wk.gameshow, K = G.palette;
  const BPM = 120;

  // ───────────── 版面 ─────────────
  const MARQ = { x: 110, y: 50, w: 1700, h: 840, r: 44 };
  const CARD = { x: 250, y: 205, w: 1120, h: 210 };
  const OPT = [
    { letter: 'A', label: '0.9', x: 250, y: 472 },
    { letter: 'B', label: '1.1', x: 830, y: 472 },
    { letter: 'C', label: '0.99', x: 250, y: 616 },
    { letter: 'D', label: '1.01', x: 830, y: 616 },
  ];
  const OW = 540, OH = 108;
  const RING = { x: 1590, y: 312, r: 122 };
  const SCORE = { x: 1590, y: 622 };

  // ───────────── 时间表（全片秒，都落在拍上） ─────────────
  const TITLE = 1.0; // 片名逐字（每半拍一个字）
  const TO_BADGE = [3.5, 4.1]; // 片名缩成左上角标
  const CARD_IN = 4.0;
  const OPT_IN = [4.5, 5.0, 5.5, 6.0];
  const RING_IN = 6.0, COUNT = [6.5, 9.5]; // 三秒倒计时
  const PICK = 8.5; // 锁定 B
  const REVEAL = 10.0; // 揭晓
  const FLIP = 11.5; // 记分板翻牌
  const BOOM = 12.0; // 彩带

  // 取景：[cx, cy, zoom]，镜头之间连续推拉（缩放按对数插值）
  const FULL = [960, 540, 1], MID = [985, 470, 1.3], NEAR = [1240, 450, 1.8];
  const CAM = [[0, FULL], [3.5, FULL], [4.5, MID, 'sineInOut'], [7.5, MID], [8.7, NEAR, 'sineInOut'], [11.0, NEAR], [12.2, FULL, 'sineInOut']];
  function track(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1], k = wk.seg(t, t0, t1, e);
        return v0.map((a, j) => a + (v1[j] - a) * k);
      }
    }
    return keys[keys.length - 1][1];
  }
  function cam(gt) {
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

  // 片名周围的闪星点位（固定种子）
  const r0 = wk.rng(106);
  const SPARK = Array.from({ length: 14 }, (_, i) => [960 + Math.cos((i / 14) * Math.PI * 2) * (520 + r0() * 120), 400 + Math.sin((i / 14) * Math.PI * 2) * (210 + r0() * 60)]);
  const r1 = wk.rng(107);
  const SPARK_B = Array.from({ length: 8 }, (_, i) => [OPT[1].x + OW * (0.1 + 0.8 * r1()), OPT[1].y + (i % 2 ? -18 : OH + 18) + (r1() - 0.5) * 20]);

  function pill(ctx, text, x, y, size, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha *= wk.clamp(k * 2);
    ctx.translate(x, y);
    const sc = G.pop(k);
    ctx.scale(sc, sc);
    ctx.font = wk.font('Noto Sans SC', size, '900');
    const w = ctx.measureText(text).width + size * 1.4, h = size * 1.7;
    ctx.fillStyle = K.yellow;
    ctx.shadowColor = G.rgba(K.yellow, 0.6);
    ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = K.night;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 2);
    ctx.restore();
  }

  function world(ctx, gt) {
    const b = G.beat(gt, BPM);
    const boom = gt >= BOOM;
    G.backdrop(ctx, null, { rot: gt * 0.05, pulse: G.pulse(b.f) * (boom ? 1 : 0.6) });
    // 台下两组光束，按小节左右摇摆；答对后摇得更开
    const sw = Math.sin(gt * Math.PI * 0.5) * (boom ? 0.3 : 0.2);
    G.beams(ctx, { x: 420, y: 1160, n: 3, len: 1500, spread: 0.7, sway: sw, colors: [K.cyan, K.magenta, K.cyan], alpha: 0.26 });
    G.beams(ctx, { x: 1500, y: 1160, n: 3, len: 1500, spread: 0.7, sway: -sw, colors: [K.magenta, K.cyan, K.magenta], alpha: 0.26 });
    // 片头的一道白光柱：片名从里面弹出
    const intro = wk.seg(gt, 0.4, 1.0, 'cubicOut') * (1 - wk.seg(gt, 2.2, 3.2));
    if (intro > 0) G.beams(ctx, { x: 960, y: 1300, n: 1, len: 1500, spread: 0, colors: [K.white], alpha: 0.22 * intro, width: 0.16 });

    // 跑马灯：每半拍跑一格；答对后每拍全亮一下
    G.marquee(ctx, { ...MARQ, step: b.half, size: 9, all: boom && gt < 14 ? G.pulse(b.f, 5) : 0 });

    // 台口的节拍灯条：拍上跳高、随后回落；答对后跳得更满
    G.eq(ctx, { x: 250, y: 790, w: 1420, h: 66, n: 36, t: gt, f: b.f, amp: boom ? 1.15 : wk.seg(gt, 0.3, 1.0) });

    // 片名 → 角标
    const kb = wk.seg(gt, TO_BADGE[0], TO_BADGE[1], 'cubicInOut');
    const tx = wk.lerp(960, 330, kb), ty = wk.lerp(390, 122, kb), tsz = wk.lerp(210, 62, kb);
    G.neon(ctx, '三秒抢答', { x: tx, y: ty, size: tsz, color: K.magenta, glow: 0.16, tilt: 0.04 * (1 - kb), pop: (i) => wk.seg(gt, TITLE + i * 0.25, TITLE + i * 0.25 + 0.4) });
    pill(ctx, '快问快答 · 第 1 题', 960, 590, 40, wk.seg(gt, 2.25, 2.6) * (1 - wk.seg(gt, 3.5, 3.75)));
    if (gt < 3.6) G.twinkle(ctx, { pts: SPARK, size: 26, k: (i) => wk.seg(gt, 1.5 + (i % 7) * 0.25 + Math.floor(i / 7) * 0.12, 1.5 + (i % 7) * 0.25 + Math.floor(i / 7) * 0.12 + 0.35) });

    // 题目卡（答对后翻面成「答对了！」）
    G.card(ctx, { ...CARD, text: '哪个数最大？', size: 84, tag: '第 1 题', pop: wk.seg(gt, CARD_IN, CARD_IN + 0.45), chars: (gt - CARD_IN - 0.1) * 12, flip: wk.seg(gt, BOOM, BOOM + 0.4, 'sineInOut'), text2: '答对了！' });

    // 选项：按拍弹出；倒计时里按拍轮流高亮；锁定 B；揭晓
    const hotIdxAt = (t) => (t >= COUNT[0] && t < PICK ? G.beat(t, BPM).i % 4 : -1);
    const hotIdx = hotIdxAt(gt);
    OPT.forEach((o, i) => {
      let state = 'idle';
      if (i === hotIdx) state = 'hot';
      if (gt >= PICK) state = i === 1 ? (gt >= REVEAL ? 'right' : 'picked') : 'dim';
      // 锁定后到揭晓前，B 每拍轻轻一亮
      const glow = state === 'picked' ? 0.6 + 0.4 * G.pulse(b.f, 4) : undefined;
      const pk = i === 1 && gt >= PICK ? wk.seg(gt, PICK, PICK + 0.35) : 1;
      const rv = i === 1 && gt >= REVEAL ? wk.seg(gt, REVEAL, REVEAL + 0.35) : 1;
      const pop = wk.seg(gt, OPT_IN[i], OPT_IN[i] + 0.4) * (pk < 1 ? 0.92 + 0.08 * G.pop(pk) : 1) * (rv < 1 ? 0.9 + 0.1 * G.pop(rv) : 1);
      // 锁定时从常态过渡到黄（0.3 秒），揭晓时从黄过渡到绿
      let from = null, k = 1;
      if (gt >= PICK && gt < PICK + 0.3) { from = i === hotIdxAt(PICK - 0.01) ? 'hot' : 'idle'; k = (gt - PICK) / 0.3; }
      if (i === 1 && gt >= REVEAL && gt < REVEAL + 0.3) { from = 'picked'; k = (gt - REVEAL) / 0.3; }
      G.option(ctx, { ...o, w: OW, h: OH, state, from, k, pop, glow, check: i === 1 ? wk.seg(gt, REVEAL + 0.1, REVEAL + 0.5) : 0 });
    });
    if (gt >= REVEAL) G.twinkle(ctx, { pts: SPARK_B, size: 30, color: K.white, k: (i) => wk.seg(gt, REVEAL + 0.1 + i * 0.07, REVEAL + 0.45 + i * 0.07) });

    // 倒计时圆环：三秒，每秒跳一个数，最后一秒变洋红
    const left = 1 - wk.seg(gt, COUNT[0], COUNT[1]);
    const remain = Math.max(0, COUNT[1] - gt);
    const num = gt < COUNT[0] ? 3 : Math.ceil(remain - 1e-6);
    const sinceTick = gt < COUNT[0] ? 1 : (gt - COUNT[0]) % 1;
    G.ring(ctx, { ...RING, left, num, pop: wk.seg(gt, RING_IN, RING_IN + 0.4), tick: gt >= COUNT[0] && gt < COUNT[1] + 0.5 ? sinceTick : undefined, warn: gt >= COUNT[1] - 1 && gt < REVEAL + 0.3 });

    // 记分板：000 → 100，逐位翻牌（跟圆环一起登场）
    G.score(ctx, { pop: wk.seg(gt, RING_IN, RING_IN + 0.4), x: SCORE.x, y: SCORE.y, w: 70, h: 104, from: '000', to: '100', label: '得分', k: (i) => wk.seg(gt, FLIP + i * 0.12, FLIP + i * 0.12 + 0.32) });

    // 「+100」从记分板上方弹出
    const plus = wk.seg(gt, FLIP + 0.3, FLIP + 0.7);
    if (plus > 0) G.neon(ctx, '+100', { x: SCORE.x, y: SCORE.y - 120 - 20 * wk.seg(gt, FLIP + 0.3, FLIP + 1.5, 'sineOut'), size: 64, color: K.yellow, family: 'Inter', glow: 0.14, pop: plus });

    // 彩带：两门礼炮从台下两角喷出，顶上再撒一把；星星混在里面
    if (boom) {
      const t = gt - BOOM;
      G.confetti(ctx, { x: 260, y: 1060, t, n: 100, seed: 11, dir: -Math.PI / 2 + 0.42, spread: 0.6, speed: 1700, gravity: 300, size: 24 });
      G.confetti(ctx, { x: 1660, y: 1060, t, n: 100, seed: 12, dir: -Math.PI / 2 - 0.42, spread: 0.6, speed: 1700, gravity: 300, size: 24 });
      G.confetti(ctx, { x: 960, y: -60, t: t - 0.25, n: 80, seed: 13, dir: Math.PI / 2, spread: 2.6, speed: 520, gravity: 220, size: 22, stars: 0.3 });
    }
  }

  wk.film = {
    render(ctx, s) {
      ctx.fillStyle = K.night;
      ctx.fillRect(0, 0, s.W, s.H);
      stage(ctx, s, cam(s.gt), () => world(ctx, s.gt));
    },
  };
})();
