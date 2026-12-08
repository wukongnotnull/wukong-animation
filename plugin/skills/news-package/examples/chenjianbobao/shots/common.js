// 《晨间播报》的四块画面：片头定版、主画面（城市清晨示意 + 字幕条）、天气图表卡、收尾定版；
// 台标角标、「示意」、滚动条与扫屏转场是全片共用的包装层，按全片时间走，跨镜头不断。
(function () {
  const N = wk.newspack, V = wk.vg, K = wk.c2d, P = N.palette;
  const TAU = Math.PI * 2;
  const CUTS = [3.5, 8.5, 12.5], HALF = 0.5; // 三次扫屏的中点与半程时长
  const TICKER = ['云川江畔晨跑道今日全线开放', '早高峰地铁加开三班列车', '周末市民公园举办秋季花展', '北湖片区午后有小雨 出门带伞', '以上内容均为示意'];
  const AREAS = [
    { name: '东城', kind: 'sun', cond: '晴', value: 26, low: 17 },
    { name: '西岸', kind: 'partly', cond: '晴间多云', value: 24, low: 16 },
    { name: '北湖', kind: 'rain', cond: '小雨', value: 21, low: 15 },
    { name: '南港', kind: 'cloud', cond: '多云', value: 27, low: 18 },
  ];

  // 三排楼的宽高与窗只算一次（设计稿坐标 1920×1080）
  let ROWS = null;
  function rows() {
    if (ROWS) return ROWS;
    const mk = (seed, base, w, h, step) => {
      const r = wk.rng(seed), out = [];
      for (let x = -80; x < 2000;) { const bw = Math.round(r.range(w[0], w[1])), bh = Math.round(r.range(h[0], h[1])); out.push({ x, w: bw, h: bh, base, roof: r.int(0, 3), lit: Array.from({ length: 80 }, () => r() < 0.3) }); x += bw + Math.round(r.range(step[0], step[1])); }
      return out;
    };
    ROWS = { far: mk(31, 600, [70, 150], [60, 190], [0, 30]), mid: mk(47, 622, [90, 170], [90, 250], [4, 26]), near: mk(53, 644, [120, 220], [120, 330], [10, 60]) };
    return ROWS;
  }
  function block(ctx, b, color, win, warm) {
    const top = b.base - b.h;
    ctx.fillStyle = color;
    ctx.fillRect(b.x, top, b.w, b.h + 30);
    if (b.roof === 1) ctx.fillRect(b.x + b.w * 0.3, top - 18, b.w * 0.4, 18);
    if (b.roof === 2) { ctx.fillRect(b.x + b.w * 0.2, top - 12, b.w * 0.25, 12); ctx.fillRect(b.x + b.w * 0.62, top - 34, 5, 34); }
    if (b.roof === 3) { ctx.beginPath(); ctx.moveTo(b.x, top); ctx.lineTo(b.x + b.w * 0.5, top - 26); ctx.lineTo(b.x + b.w, top); ctx.fill(); }
    if (!win) return;
    const cols = Math.max(2, Math.floor(b.w / 30)), fl = Math.max(1, Math.floor((b.h - 16) / 30)), gw = (b.w - 20) / cols;
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) { ctx.fillStyle = warm && b.lit[(f * cols + c) % 80] ? warm : win; ctx.fillRect(b.x + 10 + c * gw + gw * 0.2, top + 14 + f * 30, gw * 0.6, 14); }
  }

  /** 主画面的示意插画：清晨的江边城市——朝阳、三排楼、江面与大桥、过桥的电车、近岸的树。 */
  function city(ctx, s) {
    const u = s.u, g = s.gt, R = rows(), rise = wk.ease.sineInOut(wk.seg(g, 3.5, 8.5));
    ctx.save();
    V.view(ctx, s, { cx: 960 * u, cy: 520 * u, zoom: 1.03 + 0.05 * wk.seg(g, 3.5, 8.5) });
    ctx.drawImage(K.cached(`np-sky:${s.W}x${s.H}`, Math.round(s.W * 1.1), Math.round(s.H * 0.62), (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#1B3A8C'); gr.addColorStop(0.5, '#4A7AD4'); gr.addColorStop(0.84, '#9CC0F7'); gr.addColorStop(1, '#FFD3B2');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }), -0.05 * s.W, -0.04 * s.H);
    ctx.scale(u, u);
    // 朝阳与云、飞鸟
    const sy = wk.lerp(590, 322, rise);
    for (const [rr, a] of [[300, 0.12], [190, 0.18], [110, 0.3]]) { ctx.fillStyle = K.rgba('#FF9A5C', a); ctx.beginPath(); ctx.arc(1250, sy, rr, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#FF7B3A'; ctx.beginPath(); ctx.arc(1250, sy, 62, 0, TAU); ctx.fill();
    [[220, 190, 300, 0.75, 5], [900, 120, 220, 0.6, 3.5], [1560, 250, 340, 0.7, 6]].forEach(([x, y, w, a, v]) => {
      ctx.fillStyle = `rgba(232,241,255,${a})`;
      const cx = x + (g - 3.5) * v;
      ctx.beginPath(); ctx.roundRect(cx, y, w, w * 0.16, w * 0.08); ctx.arc(cx + w * 0.3, y + 2, w * 0.13, 0, TAU); ctx.arc(cx + w * 0.56, y - w * 0.04, w * 0.17, 0, TAU); ctx.fill();
    });
    ctx.strokeStyle = '#16306F'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = 420 + i * 46 + (g - 3.5) * 34 + (i % 2) * 18, by = 330 + (i % 3) * 22 - (g - 3.5) * 6, fl = Math.sin(g * 7 + i) * 6;
      ctx.beginPath(); ctx.moveTo(bx - 11, by - fl); ctx.lineTo(bx, by); ctx.lineTo(bx + 11, by - fl); ctx.stroke();
    }
    // 三排楼：越远越浅
    R.far.forEach((b) => block(ctx, b, '#7FA3EA'));
    ctx.fillStyle = '#7FA3EA'; ctx.fillRect(686, 300, 8, 300); ctx.beginPath(); ctx.ellipse(690, 372, 22, 12, 0, 0, TAU); ctx.fill(); ctx.fillRect(680, 420, 20, 180);
    R.mid.forEach((b) => block(ctx, b, '#4B74CF', 'rgba(207,224,255,0.45)'));
    R.near.forEach((b, i) => block(ctx, b, i % 2 ? '#27469B' : '#1E3A86', 'rgba(140,175,245,0.55)', '#FFD9A0'));
    // 江面：渐变、朝阳的倒影、粼粼的短横
    const rv = ctx.createLinearGradient(0, 644, 0, 780);
    rv.addColorStop(0, '#7BA6EE'); rv.addColorStop(1, '#3E6BCB');
    ctx.fillStyle = rv; ctx.fillRect(-100, 644, 2200, 140);
    ctx.fillStyle = 'rgba(255,154,92,0.45)';
    for (let i = 0; i < 9; i++) { const w = 150 - i * 12 + Math.sin(g * 2 + i * 1.3) * 16; ctx.fillRect(1250 - w / 2, 650 + i * 14, w, 6); }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const rr = wk.rng(77);
    for (let i = 0; i < 46; i++) { const x = rr.range(-60, 1980), y = rr.range(652, 772), w = rr.range(24, 70), ph = rr() * TAU; ctx.globalAlpha = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(g * 1.8 + ph)); ctx.fillRect(x + Math.sin(g * 0.7 + ph) * 10, y, w, 3); }
    ctx.globalAlpha = 1;
    // 大桥与电车
    ctx.fillStyle = '#16306F';
    for (let x = 40; x < 2000; x += 300) ctx.fillRect(x - 13, 706, 26, 74);
    ctx.strokeStyle = '#16306F'; ctx.lineWidth = 8;
    for (let x = 40; x < 1900; x += 300) { ctx.beginPath(); ctx.moveTo(x, 712); ctx.quadraticCurveTo(x + 150, 760, x + 300, 712); ctx.stroke(); }
    const tx = wk.lerp(-520, 2080, wk.seg(g, 3.6, 9.4));
    for (const ox of [0, 232]) {
      ctx.fillStyle = P.white; ctx.beginPath(); ctx.roundRect(tx + ox, 652, 224, 42, [12, 12, 4, 4]); ctx.fill();
      ctx.fillStyle = '#2B55B8'; for (let i = 0; i < 5; i++) ctx.fillRect(tx + ox + 14 + i * 40, 660, 30, 16);
      ctx.fillStyle = P.alert; ctx.fillRect(tx + ox, 682, 224, 6);
    }
    ctx.strokeStyle = '#16306F'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx + 300, 652); ctx.lineTo(tx + 322, 632); ctx.lineTo(tx + 344, 652); ctx.stroke();
    ctx.fillStyle = '#EAF1FF'; ctx.fillRect(-100, 694, 2200, 12);
    ctx.fillStyle = '#16306F'; ctx.fillRect(-100, 630, 2200, 2);
    for (let x = 110; x < 2000; x += 150) ctx.fillRect(x, 630, 3, 64);
    // 近岸：堤岸、栏杆、树与路灯
    ctx.fillStyle = '#132A66'; ctx.fillRect(-100, 780, 2200, 400);
    ctx.fillStyle = '#3E63BE'; ctx.fillRect(-100, 780, 2200, 5);
    ctx.fillStyle = '#0D1F52';
    for (let x = -40; x < 2000; x += 46) ctx.fillRect(x, 800, 4, 34);
    ctx.fillRect(-100, 800, 2200, 5);
    [[150, 120], [470, 96], [1380, 110], [1700, 130], [1840, 92]].forEach(([x, h]) => {
      ctx.fillRect(x - 5, 840 - h * 0.5, 10, h * 0.5 + 60);
      ctx.beginPath(); ctx.arc(x, 840 - h * 0.75, h * 0.42, 0, TAU); ctx.arc(x - h * 0.3, 840 - h * 0.5, h * 0.3, 0, TAU); ctx.arc(x + h * 0.3, 840 - h * 0.52, h * 0.32, 0, TAU); ctx.fill();
    });
    for (const x of [760, 1120]) { ctx.fillRect(x - 3, 740, 6, 100); ctx.fillStyle = '#FFE1B8'; ctx.beginPath(); ctx.arc(x, 736, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#0D1F52'; }
    ctx.restore();
  }

  wk.film = {
    /** 扫屏进度：每个切点前后各半秒，切点处正好盖满。 */
    wipeK(s) { for (const c of CUTS) if (Math.abs(s.gt - c) < HALF) return (s.gt - c + HALF) / (HALF * 2); return 0; },
    /** 共用包装层：台标角标、「示意」、滚动条与时间、扫屏。 */
    pack(ctx, s, o = {}) {
      if (o.bug) N.bug(ctx, s, { name: '晨间播报', k: o.bug });
      N.sample(ctx, s, { k: o.sample ?? 1 });
      if (o.ticker) N.ticker(ctx, s, { k: o.ticker, items: TICKER, t: s.gt, label: '快讯', time: '07:30' });
      N.wipe(ctx, s, this.wipeK(s));
    },
    /** 片头 / 收尾定版。st: { bands, title, en, sub, ticker } */
    slate(ctx, s, st) {
      N.bg(ctx, s, { t: s.gt });
      N.bands(ctx, s, st.bands ?? 0);
      N.title(ctx, s, { k: st.title ?? 0, name: '晨间播报', en: st.en, sub: st.sub });
      this.pack(ctx, s, { ticker: st.ticker, sample: st.sample });
    },
    /** 主画面。st: { bug, ticker, lower, out } */
    main(ctx, s, st) {
      city(ctx, s);
      N.shade(ctx, s);
      N.lowerThird(ctx, s, { k: st.lower ?? 0, out: st.out ?? 0, tag: '晨间头条', title: '云川市今晨放晴', sub: '本台记者 发自云川江畔 · 画面为示意' });
      this.pack(ctx, s, { bug: st.bug, ticker: st.ticker });
    },
    /** 天气图表卡。st: { card, cols, bars } */
    weather(ctx, s, st) {
      const u = s.u;
      N.bg(ctx, s, { t: s.gt, arcs: false });
      N.card(ctx, s, { k: st.card ?? 0, tag: '天气', title: '今日最高气温', sub: '云川市 · 四个片区 · 示意数据' }, (c, body) => {
        const col = body.w / AREAS.length, chart = { x: body.x, y: body.y + 292 * u, w: body.w, h: body.h - 292 * u - 58 * u };
        AREAS.forEach((a, i) => {
          const k = wk.stagger(st.cols ?? 0, i, AREAS.length, 0, 1, 0.5), cx = body.x + col * (i + 0.5);
          V.line(c, a.name, { x: cx, y: body.y + 46 * u, size: 40 * u, family: 'Noto Sans SC', weight: '900', color: P.white, align: 'center', rise: wk.seg(k, 0, 0.6) });
          V.line(c, a.cond, { x: cx, y: body.y + 90 * u, size: 26 * u, family: 'Noto Sans SC', weight: '500', color: P.ice, align: 'center', rise: wk.seg(k, 0.2, 0.8) });
          N.icon(c, a.kind, cx, body.y + 192 * u, 168 * u, { t: s.gt, k: wk.seg(k, 0.3, 1) });
          V.line(c, `最低 ${a.low}°`, { x: cx, y: chart.y + chart.h + 44 * u, size: 26 * u, family: 'Noto Sans SC', weight: '500', color: P.ice, align: 'center', rise: wk.seg(st.bars ?? 0, 0.5, 1) });
          if (i > 0) { c.fillStyle = K.rgba(P.ice, 0.18 * wk.seg(k, 0, 0.5)); c.fillRect(body.x + col * i, body.y + 10 * u, 2 * u, body.h - 10 * u); }
        });
        N.bars(c, s, chart, AREAS, { k: st.bars ?? 0, min: 12, max: 28, unit: '°', hi: 3 });
      });
      this.pack(ctx, s, { bug: 1, ticker: 1 });
    },
  };
})();
