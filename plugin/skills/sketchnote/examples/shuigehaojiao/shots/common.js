// 全片同一页笔记：上面是标题横幅，中间三块要点，下面是结论。各镜只传「每一块画到哪」和取景。
(function () {
  const N = wk.sketchnote, P = N.palette;

  function layout(s) {
    const W = s.W, H = s.H, u = s.u;
    const card = (i, title, note, icon, color) => ({ i, x: (0.06 + i * 0.31) * W, y: 0.3 * H, w: 0.26 * W, h: 0.345 * H, title, note, icon, color });
    return {
      banner: { x: 0.31 * W, y: 0.085 * H, w: 0.38 * W, h: 0.11 * H },
      cards: [
        card(0, '固定时间', '每天同一个点上床', N.icon.clock, P.yellow),
        card(1, '少看屏幕', '睡前一小时放下手机', N.icon.phone, P.cyan),
        card(2, '房间暗一点', '拉上窗帘 关掉灯', N.icon.window, P.yellow),
      ],
      end: { x: 0.265 * W, y: 0.755 * H, w: 0.47 * W, h: 0.185 * H },
      arrows: [
        [[0.19 * W, 0.675 * H], [0.19 * W, 0.78 * H], [0.218 * W, 0.842 * H], [0.257 * W, 0.85 * H]],
        [[0.5 * W, 0.675 * H], [0.5 * W, 0.745 * H]],
        [[0.81 * W, 0.675 * H], [0.81 * W, 0.78 * H], [0.782 * W, 0.842 * H], [0.743 * W, 0.85 * H]],
      ],
    };
  }

  /** 一块要点：容器框、编号圆点、粗体小标题（荧光底）、图标、一行说明；收尾时加投影与对勾。 */
  function card(ctx, s, B, k) {
    const u = s.u, { x, y, w, h } = B, size = 56 * u, hx = x + 78 * u, hy = y + 76 * u;
    N.shadow(ctx, x, y, w, h, { u, progress: k.shadow ?? 0 });
    N.box(ctx, x, y, w, h, { u, progress: k.frame ?? 0, seed: 10 + B.i });
    if ((k.hl ?? 0) > 0) N.hl(ctx, hx - 10 * u, hy - 40 * u, N.measure(ctx, B.title, size) + 22 * u, 50 * u, { u, color: B.color, nib: 30 * u, progress: k.hl, seed: 20 + B.i });
    N.write(ctx, B.title, { x: hx, y: hy, size, bold: true, progress: k.head ?? 0 });
    N.bullet(ctx, B.i + 1, { x: x + 26 * u, y: y + 24 * u, r: 32 * u, u, progress: k.bullet ?? 0, seed: 30 + B.i });
    B.icon(ctx, { x: x + w / 2, y: y + h * 0.535, r: 90 * u, u, progress: k.icon ?? 0, fill: k.fill ?? 0, seed: 40 + B.i * 40 });
    N.write(ctx, B.note, { x: x + w / 2, y: y + h - 30 * u, size: 37 * u, align: 'center', progress: k.note ?? 0 });
    N.check(ctx, { x: x + w - 46 * u, y: y + 50 * u, size: 46 * u, u, color: B.color === P.cyan ? P.yellow : P.cyan, progress: k.check ?? 0, seed: 60 + B.i });
  }

  const FULL = { frame: 1, bullet: 1, head: 1, hl: 1, icon: 1, fill: 1, note: 1 };
  const DONE = {};
  DONE.s01 = { banner: 1, title: 1, titleFill: 1, moon: 1, moonFill: 1, man: 1, bubble: 1, say: 1, cards: [{ frame: 1 }] };
  DONE.s02 = { ...DONE.s01, cards: [FULL, FULL, { frame: 1 }] };
  DONE.s03 = { ...DONE.s02, cards: [FULL, FULL, FULL] };
  DONE.s04 = { ...DONE.s03, arrows: 1, end: { box: 1, bed: 1, fill: 1, text: 1, hl: 1, sub: 1 } };

  wk.film = {
    done: DONE,
    full: FULL,
    views(s) {
      return {
        title: { cx: 0.5 * s.W, cy: 0.2 * s.H, zoom: 1.25 },
        b1: { cx: 0.19 * s.W, cy: 0.475 * s.H, zoom: 2.05 },
        b2: { cx: 0.5 * s.W, cy: 0.475 * s.H, zoom: 2.05 },
        b3: { cx: 0.81 * s.W, cy: 0.476 * s.H, zoom: 2.6 },
        end: { cx: 0.5 * s.W, cy: 0.71 * s.H, zoom: 1.45 },
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
      };
    },
    blend: N.blendView,
    /**
     * st: { banner, title, titleFill, moon, moonFill, man, bubble, say,
     *       cards: [{ frame, bullet, head, hl, icon, fill, note, shadow, check } × 3],
     *       arrows, end: { box, bed, fill, text, hl, sub, shadow, wavy }, sparks, wake, sun, sunFill, sign }
     */
    scene(ctx, s, v, st) {
      const u = s.u, W = s.W, H = s.H, L = layout(s), B = L.banner, E = L.end, e = st.end || {};
      N.page(ctx, s, v);
      ctx.save();
      N.view(ctx, s, v);

      // 标题横幅、月亮、睡不着的小人与气泡
      N.banner(ctx, { ...B, u, color: P.yellow, progress: st.banner ?? 0, fill: st.titleFill ?? 0, seed: 3 });
      N.write(ctx, '怎样睡个好觉', { x: B.x + B.w / 2, y: B.y + B.h * 0.74, size: 84 * u, bold: 0.06, align: 'center', track: 0.08, progress: st.title ?? 0 });
      N.icon.moon(ctx, { x: 0.79 * W, y: 0.135 * H, r: 40 * u, u, progress: st.moon ?? 0, fill: st.moonFill ?? 0 });
      N.man(ctx, { x: 0.235 * W, y: 0.278 * H, h: 168 * u, u, pose: N.poses.tired, mood: 'tired', progress: st.man ?? 0, seed: 14 });
      N.bubble(ctx, { x: 0.108 * W, y: 0.05 * H, w: 0.108 * W, h: 0.088 * H, tail: [0.2225 * W, 0.152 * H], u, progress: st.bubble ?? 0, seed: 16 });
      N.write(ctx, '睡不着…', { x: 0.162 * W, y: 0.05 * H + 0.088 * H * 0.66, size: 40 * u, align: 'center', progress: st.say ?? 0 });
      if ((st.sparks ?? 0) > 0) {
        N.burst(ctx, { x: B.x - 6 * u, y: B.y - 4 * u, r0: 20 * u, r1: 54 * u, a0: Math.PI + 0.15, a1: Math.PI * 1.5 - 0.1, n: 3, u, progress: st.sparks, seed: 70 });
        N.burst(ctx, { x: B.x + B.w + 6 * u, y: B.y - 4 * u, r0: 20 * u, r1: 54 * u, a0: -Math.PI / 2 + 0.1, a1: -0.15, n: 3, u, progress: st.sparks, seed: 74 });
      }

      // 三块要点
      L.cards.forEach((c, i) => card(ctx, s, c, (st.cards || [])[i] || {}));

      // 箭头汇到结论
      L.arrows.forEach((a, i) => N.arrow(ctx, a, { u, curve: i !== 1, progress: wk.stagger(st.arrows ?? 0, i, 3, 0, 1, 0.5), seed: 80 + i }));
      N.shadow(ctx, E.x, E.y, E.w, E.h, { u, color: P.gray, progress: e.shadow ?? 0 });
      N.box(ctx, E.x, E.y, E.w, E.h, { u, width: 6.5 * u, over: 9, progress: e.box ?? 0, seed: 90 });
      N.icon.bed(ctx, { x: E.x + 34 * u, y: E.y + E.h - 26 * u, w: 330 * u, u, progress: e.bed ?? 0, fill: e.fill ?? 0 });
      const tx = E.x + 404 * u, ty = E.y + E.h * 0.58, tsz = 78 * u, tw = N.measure(ctx, '一觉到天亮', tsz, 0.06);
      if ((e.hl ?? 0) > 0) N.hl(ctx, tx - 12 * u, ty - 58 * u, tw + 30 * u, 72 * u, { u, color: P.yellow, nib: 40 * u, progress: e.hl, seed: 92 });
      N.write(ctx, '一觉到天亮', { x: tx, y: ty, size: tsz, bold: 0.06, track: 0.06, progress: e.text ?? 0 });
      N.write(ctx, '三件小事 每天坚持', { x: tx + 4 * u, y: E.y + E.h * 0.87, size: 36 * u, progress: e.sub ?? 0 });
      if ((e.wavy ?? 0) > 0) N.wavy(ctx, { x0: tx, x1: tx + tw + 10 * u, y: ty + 20 * u, u, progress: e.wavy, seed: 94 });

      // 页脚两角：睡醒的小人与升起的太阳
      N.man(ctx, { x: 0.135 * W, y: 0.935 * H, h: 190 * u, u, pose: N.poses.cheer, progress: st.wake ?? 0, seed: 96 });
      if ((st.wake ?? 0) > 0.8) N.burst(ctx, { x: 0.135 * W, y: 0.935 * H - 190 * u * 0.86, r0: 44 * u, r1: 70 * u, a0: Math.PI + 0.5, a1: Math.PI * 2 - 0.5, n: 3, u, progress: wk.seg(st.wake, 0.8, 1), seed: 97 });
      N.icon.sun(ctx, { x: 0.878 * W, y: 0.885 * H, r: 46 * u, u, progress: st.sun ?? 0, fill: st.sunFill ?? 0 });
      N.write(ctx, '睡眠小笔记 · 示意', { x: 0.945 * W, y: 0.955 * H, size: 30 * u, color: '#7B7B84', align: 'right', progress: st.sign ?? 0 });
      ctx.restore();
    },
  };
})();
