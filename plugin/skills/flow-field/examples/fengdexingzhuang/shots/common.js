// 全片同一片风场：线从左侧长出 → 推近看交织 → 风绕开一座看不见的山 → 拉回、片名浮现。画面只取决于全片时间 s.gt。
(function () {
  const F = wk.flow;
  const pal = F.palette.abyss;
  const field = F.field({ seed: 23, scale: 560, amp: 0.42, dir: -0.08, detail: 0.22, evolve: 0.7, breathe: 0.18, period: 7.5 });
  // 看不见的山：两座峰的山脊，下缘出画
  function mountain(g, w, h) {
    const pts = [[0.18, 1.1], [0.3, 0.86], [0.4, 0.7], [0.47, 0.6], [0.53, 0.52], [0.57, 0.55], [0.62, 0.64], [0.67, 0.6], [0.72, 0.66], [0.8, 0.8], [0.9, 0.98], [0.96, 1.1]];
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.closePath(); g.fill();
  }
  function word(g, w, h) {
    g.font = wk.font('Noto Sans SC', 120, '900');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = '38px';
    g.lineWidth = 18; g.lineJoin = 'round';
    g.strokeText('风的形状', w * 0.5 + 19, h * 0.3); g.fillText('风的形状', w * 0.5 + 19, h * 0.3);
  }
  const V = { full: { cx: 960, cy: 540, zoom: 1 }, close: { cx: 840, cy: 470, zoom: 2.6 }, close2: { cx: 880, cy: 480, zoom: 2.62 }, mid: { cx: 1050, cy: 625, zoom: 1.45 } };
  const KEYS = [[0, V.full], [2.5, V.full], [5.4, V.close], [6.1, V.close2], [8.9, V.mid], [10.9, V.mid], [13.5, V.full]];
  wk.film = {
    play(ctx, s) {
      const t = s.gt, world = F.world(s);
      const mt = F.mask('mountain', world, mountain, { res: 3, blur: 34 });
      const tx = F.mask('title', world, word, { res: 3, blur: 14 });
      F.backdrop(ctx, s, pal);
      F.lines(ctx, s, {
        view: F.path(KEYS, t), field, t, pal,
        grow: wk.seg(t, 0.1, 3.4, 'sineOut'),
        masks: [{ mask: mt, k: wk.seg(t, 8.4, 10.4, 'sineInOut') }, { mask: tx, k: wk.seg(t, 11.8, 13.8, 'sineInOut'), edge: false }],
        alpha: 0.45, flowLight: 0.6, lightSpeed: 80, glow: 0.4,
      });
      F.finish(ctx, s, pal);
      F.title(ctx, s, { text: '风的形状', x: s.W * 0.5, y: s.H * 0.3, size: 120 * s.u, k: wk.seg(t, 12.6, 14.2, 'sineInOut'), pal, sub: 'FLOW FIELD · 示范', subSize: 24 * s.u });
    },
  };
})();
