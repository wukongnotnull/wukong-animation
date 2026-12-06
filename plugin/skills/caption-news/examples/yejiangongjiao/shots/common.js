// 全片同一条夜晚的街：对街的楼与店面、马路、近处的站台与站牌；公交车进站、开门、乘客上车。
// 画面在取景变换里（推拉换焦点），角标、字幕块、大数字、进度条在屏幕上。
(function () {
  const C = wk.caption, V = wk.vg, K = wk.c2d, P = C.palette;
  const TAU = Math.PI * 2, TOTAL = 15;
  const BASE = 560, ROAD = 588, CURB = 760, FEET = 846; // 对街地面线、马路上沿、近侧路沿、候车人脚底
  const STOP_X = 760, BUS_L = 720;                       // 停稳时车尾的 x、车长
  const ROUTES = [{ name: '夜1', color: P.teal }, { name: '夜2', color: P.brand }, { name: '夜3', color: '#7C6CF2' }];
  const PEOPLE = [
    { x: 1246, h: 208, coat: '#F0685C', bag: 'tote', hair: '#2B1E2E' },
    { x: 1322, h: 184, coat: '#F2B63D', bag: 'back', hair: '#12141C', pants: '#2A3566' },
    { x: 1408, h: 214, coat: '#7FA6F8', phone: true, hair: '#3A2A22' },
  ];

  /** 公交车（朝右）：x0 为车尾，door 开门 0..1，riders 车里的人数，roll 车轮转角。 */
  function bus(ctx, s, x0, st) {
    const u = s.u, top = 462, bot = 722;
    ctx.save();
    ctx.scale(u, u);
    ctx.translate(x0, 0);
    // 车底影子与车灯光束
    ctx.fillStyle = 'rgba(6,8,26,0.5)';
    ctx.beginPath(); ctx.ellipse(BUS_L / 2, 756, BUS_L * 0.52, 15, 0, 0, TAU); ctx.fill();
    const beam = ctx.createLinearGradient(BUS_L, 0, BUS_L + 430, 0);
    beam.addColorStop(0, 'rgba(255,226,163,0.5)');
    beam.addColorStop(1, 'rgba(255,226,163,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(BUS_L - 6, 672); ctx.lineTo(BUS_L + 430, 620); ctx.lineTo(BUS_L + 430, 772); ctx.lineTo(BUS_L - 6, 690); ctx.fill();
    // 空调机与车身
    ctx.fillStyle = P.tealDark;
    ctx.beginPath(); ctx.roundRect(150, 442, 270, 26, 8); ctx.fill();
    ctx.fillStyle = P.teal;
    ctx.beginPath(); ctx.roundRect(0, top, BUS_L, bot - top, [30, 64, 14, 14]); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, top, BUS_L, bot - top, [30, 64, 14, 14]); ctx.clip();
    ctx.fillStyle = P.tealDark; ctx.fillRect(0, 668, BUS_L, 60);
    ctx.fillStyle = P.cream; ctx.fillRect(0, 640, BUS_L, 14);
    ctx.restore();
    // 侧窗：亮着灯的车厢、扶手、乘客剪影
    const wx = 30, ww = 102, gap = 10, wy = 502, wh = 112;
    const seats = [[0, 0.27], [0, 0.76], [1, 0.5], [2, 0.27], [2, 0.76], [3, 0.5], [4, 0.27], [4, 0.76]], show = [2, 6, 0, 4, 1, 7, 3, 5];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = P.glass;
      ctx.beginPath(); ctx.roundRect(wx + i * (ww + gap), wy, ww, wh, 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(wx + i * (ww + gap) + 8, wy + 8, ww - 16, 10);
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(wx, wy, 5 * ww + 4 * gap, wh); ctx.clip();
    ctx.fillStyle = '#2B356B';
    for (let n = 0; n < Math.min(seats.length, st.riders ?? 3); n++) {
      const [wi, fr] = seats[show[n]], sx = wx + wi * (ww + gap) + fr * ww;
      ctx.beginPath(); ctx.arc(sx, wy + 60, 19, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.roundRect(sx - 24, wy + 82, 48, 60, 18); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = P.teal;
    for (let i = 0; i < 4; i++) ctx.fillRect(wx + ww + i * (ww + gap), wy - 2, gap, wh + 4);
    // 车门：两扇向两边收起，里面是暖光与台阶
    const dx = 600, dw = 84, dy = 498, dh = 208, k = wk.ease.cubicInOut(wk.clamp(st.door ?? 0));
    ctx.fillStyle = '#FFF1C9';
    ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 8); ctx.fill();
    ctx.fillStyle = '#E9B95E'; ctx.fillRect(dx, dy + dh - 26, dw, 26);
    ctx.fillStyle = '#C7CFE8'; ctx.fillRect(dx + dw / 2 - 3, dy + 30, 6, dh - 70);
    const leaf = (dw / 2) * (1 - 0.78 * k);
    for (const sg of [0, 1]) {
      const lx = sg ? dx + dw - leaf : dx;
      ctx.fillStyle = P.tealDark; ctx.fillRect(lx, dy, leaf, dh);
      ctx.fillStyle = P.glass; ctx.fillRect(lx + leaf * 0.16, dy + 14, leaf * 0.68, dh * 0.56);
    }
    // 驾驶位侧窗、线路牌、车灯
    ctx.fillStyle = P.glass;
    ctx.beginPath(); ctx.roundRect(692, 502, 20, 104, [4, 14, 4, 4]); ctx.fill();
    ctx.fillStyle = P.night;
    ctx.beginPath(); ctx.roundRect(486, 470, 196, 24, 6); ctx.fill();
    ctx.fillStyle = '#FFB23E';
    ctx.font = V.font('Noto Sans SC', 17, '700');
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('夜1 · 环城线', 500, 488.5);
    ctx.fillStyle = '#FFF1C9'; ctx.beginPath(); ctx.roundRect(702, 668, 14, 22, 6); ctx.fill();
    ctx.fillStyle = P.brand; ctx.beginPath(); ctx.roundRect(2, 664, 10, 24, 4); ctx.fill();
    // 车轮
    for (const cx of [150, 552]) {
      ctx.fillStyle = '#0B5F58'; ctx.beginPath(); ctx.arc(cx, 722, 58, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#0C0F24'; ctx.beginPath(); ctx.arc(cx, 728, 46, 0, TAU); ctx.fill();
      ctx.fillStyle = P.grey; ctx.beginPath(); ctx.arc(cx, 728, 21, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#0C0F24'; ctx.lineWidth = 4;
      for (let i = 0; i < 5; i++) { const a = (st.roll ?? 0) + (i / 5) * TAU; ctx.beginPath(); ctx.moveTo(cx, 728); ctx.lineTo(cx + Math.cos(a) * 20, 728 + Math.sin(a) * 20); ctx.stroke(); }
    }
    ctx.restore();
    C.glow(ctx, (x0 + 712) * u, 680 * u, 70 * u, P.glass, 0.5);
  }

  /** 站牌：立杆、圆形公交标、线路牌（三条夜间线路逐条点亮）。 */
  function sign(ctx, s, lit) {
    const u = s.u, x = 1590, bx = 1505, by = 450, bw = 170, bh = 218;
    ctx.save();
    ctx.scale(u, u);
    ctx.fillStyle = P.grey; ctx.fillRect(x - 5, 420, 10, 436);
    ctx.fillStyle = '#4A5690'; ctx.beginPath(); ctx.roundRect(x - 22, 850, 44, 10, 4); ctx.fill();
    ctx.fillStyle = P.brand; ctx.beginPath(); ctx.arc(x, 404, 36, 0, TAU); ctx.fill();
    ctx.fillStyle = P.white; ctx.beginPath(); ctx.roundRect(x - 20, 388, 40, 28, 6); ctx.fill();
    ctx.fillStyle = P.brand; ctx.fillRect(x - 15, 393, 30, 10);
    ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(x - 11, 419, 5, 0, TAU); ctx.arc(x + 11, 419, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = P.cream; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.roundRect(bx, by, bw, 46, [10, 10, 0, 0]); ctx.fill();
    ctx.fillStyle = P.hi; ctx.beginPath(); ctx.arc(bx + 26, by + 23, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(bx + 31, by + 19, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = P.white;
    ctx.font = V.font('Noto Sans SC', 21, '700');
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('夜间线路', bx + 46, by + 31);
    ROUTES.forEach((r, i) => {
      const k = wk.clamp(lit - i), e = wk.ease.cubicOut(k), ry = by + 62 + i * 45;
      ctx.fillStyle = 'rgba(18,20,28,0.1)';
      ctx.beginPath(); ctx.roundRect(bx + 14, ry, 56, 32, 16); ctx.fill();
      ctx.fillRect(bx + 82, ry + 6, 70, 7); ctx.fillRect(bx + 82, ry + 20, 46, 7);
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha = e;
      ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.roundRect(bx + 14, ry, 56, 32, 16); ctx.fill();
      ctx.fillStyle = P.white;
      ctx.font = V.font('Noto Sans SC', 19, '700');
      ctx.textAlign = 'center';
      ctx.fillText(r.name, bx + 42, ry + 23);
      ctx.fillStyle = P.ink;
      ctx.fillRect(bx + 82, ry + 6, 70 * e, 7);
      ctx.fillStyle = '#7A7F95';
      ctx.fillRect(bx + 82, ry + 20, 46 * e, 7);
      ctx.restore();
    });
    ctx.fillStyle = '#5A6078';
    ctx.font = V.font('Inter', 15, '700');
    ctx.fillText('末班 01:00', bx + 16, by + bh - 12);
    ctx.restore();
  }

  /** 街景底：夜空、云、对街楼房与店面、行道树、马路、斑马线、近侧人行道与长椅。 */
  function street(ctx, s) {
    const u = s.u, H = s.H, X0 = -580 * u, X1 = 2500 * u;
    C.sky(ctx, s, { horizon: BASE * u, moon: [1150 * u, 150 * u, 46 * u], t: s.gt, seed: 4 });
    C.cloud(ctx, (300 + s.gt * 5) * u, 250 * u, 260 * u, 'rgba(60,78,150,0.55)');
    C.cloud(ctx, (1480 + s.gt * 3) * u, 196 * u, 190 * u, 'rgba(60,78,150,0.4)');
    C.skyline(ctx, { x0: X0, x1: X1, y: BASE * u, w: [210 * u, 380 * u], h: [240 * u, 400 * u], colors: [P.far, '#1D2859'], seed: 21, lit: 0.12, u });
    C.skyline(ctx, { x0: X0 + 60 * u, x1: X1, y: BASE * u, w: [170 * u, 280 * u], h: [150 * u, 290 * u], colors: [P.wall, '#364386', '#3B3A80', '#2A447F', '#43397A'], seed: 8, lit: 0.42, shops: true, u, t: s.gt });
    ctx.fillStyle = '#2B3668'; ctx.fillRect(X0, BASE * u, X1 - X0, (ROAD - BASE) * u);
    [80, 640, 1200, 1830].forEach((x) => C.tree(ctx, x * u, (BASE + 14) * u, 170 * u));
    [330, 930, 1560].forEach((x) => C.lamp(ctx, x * u, (BASE + 16) * u, 190 * u, { u, arm: 0.22 }));
    ctx.fillStyle = P.road; ctx.fillRect(X0, ROAD * u, X1 - X0, (CURB - ROAD) * u);
    ctx.fillStyle = '#4A5690';
    for (let x = -300; x < 2400; x += 170) ctx.fillRect(x * u, 668 * u, 96 * u, 8 * u);
    ctx.fillStyle = 'rgba(201,208,238,0.75)';
    for (let i = 0; i < 6; i++) ctx.fillRect((190 - i * 6) * u, (600 + i * 26) * u, (250 + i * 12) * u, 13 * u);
    ctx.fillStyle = P.walk; ctx.fillRect(X0, CURB * u, X1 - X0, H * 1.3 - CURB * u);
    ctx.fillStyle = P.curb; ctx.fillRect(X0, CURB * u, X1 - X0, 13 * u);
    ctx.fillStyle = K.rgba(P.hi, 0.8);
    for (let x = 1100; x < 1700; x += 44) ctx.fillRect(x * u, 790 * u, 30 * u, 8 * u);
    ctx.strokeStyle = 'rgba(15,23,56,0.35)'; ctx.lineWidth = 2 * u;
    for (let x = -300; x < 2500; x += 150) { ctx.beginPath(); ctx.moveTo(x * u, 773 * u); ctx.lineTo((x - 70) * u, 1400 * u); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(X0, 905 * u); ctx.lineTo(X1, 905 * u); ctx.stroke();
    // 长椅
    ctx.fillStyle = '#C08A5E'; ctx.beginPath(); ctx.roundRect(1010 * u, 800 * u, 170 * u, 13 * u, 4 * u); ctx.fill();
    ctx.beginPath(); ctx.roundRect(1010 * u, 768 * u, 170 * u, 10 * u, 4 * u); ctx.fill();
    ctx.fillStyle = '#1F2A5C';
    for (const x of [1024, 1158]) { ctx.fillRect(x * u, 768 * u, 8 * u, 78 * u); }
  }

  wk.film = {
    views(s) {
      const u = s.u;
      return {
        full: { cx: 960 * u, cy: 540 * u, zoom: 1 },
        bus: { cx: 1040 * u, cy: 650 * u, zoom: 1.38 }, sign: { cx: 1398 * u, cy: 560 * u, zoom: 2.5 }, sign2: { cx: 1398 * u, cy: 560 * u, zoom: 2.58 },
        door: { cx: 1262 * u, cy: 672 * u, zoom: 1.9 }, door2: { cx: 1250 * u, cy: 668 * u, zoom: 1.78 },
      };
    },
    /** 全片一条取景轨（按全片时间）：每次换焦点都用 2 秒以上慢慢移过去，跨镜头也不断。 */
    cam(s) {
      const W = this.views(s), pk = (v) => [v.cx, v.cy, Math.log(v.zoom)];
      const k = V.track([[0, pk(W.full)], [4.4, pk(W.bus)], [6.0, pk(W.bus)], [8.3, pk(W.sign)], [10.4, pk(W.sign2)], [12.7, pk(W.door)], [TOTAL, pk(W.door2)]], s.gt);
      return { cx: k[0], cy: k[1], zoom: Math.exp(k[2]) };
    },
    /**
     * st: { bus 进站 0..1, door 开门, board 上车 0..1, routes 点亮的线路数 0..3, dim 压暗 0..1,
     *       badge, cap: [行, k, out], num: { step, k, out }, cap2: [行, k, out] }
     */
    scene(ctx, s, st) {
      const u = s.u, v = this.cam(s), kb = st.bus ?? 0, x0 = wk.lerp(-BUS_L - 520, STOP_X, wk.ease.cubicOut(kb));
      C.stage(ctx, s, v, () => {
        street(ctx, s);
        if (kb > 0) bus(ctx, s, x0, { door: st.door, riders: 3 + Math.floor(wk.clamp(st.board ?? 0) * 3 + 0.02), roll: x0 / 46 });
        C.lamp(ctx, 1800 * u, 870 * u, 560 * u, { u, dir: -1, arm: 0.2 });
        C.glow(ctx, 1380 * u, 850 * u, 420 * u, P.warm, 0.2, 0.2);
        // 候车的人：进站前朝左张望，开门后依次走向车门、上车
        PEOPLE.forEach((p, i) => {
          const k = wk.stagger(st.board ?? 0, 2 - i, 3, 0, 1, 0.35), e = wk.ease.sineInOut(k);
          const x = wk.lerp(p.x, 1404, e), y = wk.lerp(FEET, 768, wk.ease.cubicInOut(wk.seg(k, 0.25, 1))), sc = wk.lerp(1, 0.86, e);
          const idle = Math.sin(s.gt * 1.3 + i * 2.1) * 2;
          C.person(ctx, { ...p, x: x * u, y: (y + (k > 0 ? 0 : idle * 0.5)) * u, h: p.h * sc * u, dir: k > 0 ? (x < 1400 ? 1 : -1) : kb >= 1 ? 1 : -1, walk: k > 0 && k < 1 ? k * 16 : 0, phone: p.phone && k <= 0, alpha: 1 - wk.seg(k, 0.8, 1) });
        });
        // 大数字出现时压暗街景，只留站牌是亮的
        if ((st.dim ?? 0) > 0) { ctx.fillStyle = K.rgba(P.ink, st.dim * 0.62); ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); }
        sign(ctx, s, st.routes ?? 0);
      });
      // 屏幕上的包装：压暗、角标、字幕块、大数字、进度条
      C.scrim(ctx, s, { top: 0.5, alpha: 0.55 });
      C.badge(ctx, s, { name: '青禾速览', k: st.badge ?? 1 });
      C.sample(ctx, s, { k: st.badge ?? 1 });
      if (st.num) {
        const L = C.layout(s);
        C.number(ctx, s, { value: 3, step: st.num.step, k: st.num.k, out: st.num.out, x: L.x, y: 0.6 * s.H, size: 400 * u, unit: '条夜间线路' });
      }
      if (st.cap) C.block(ctx, s, st.cap[0], { k: st.cap[1], out: st.cap[2], theme: st.cap[3] });
      C.progress(ctx, s, s.gt / TOTAL, { n: 4 });
    },
  };
})();
