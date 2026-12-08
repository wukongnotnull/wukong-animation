// 全片同一场雨：远近两层字符流跨镜头连续（按全片时间 s.gt），取景在全景、列首特写、图形中景之间推拉。
(function () {
  const R = wk.rain;
  // 隐藏的形状图（画面坐标，1080p 设计尺寸 × u）：一把几何钥匙、片名「浮现」
  function key(g, s) {
    const u = s.u, cx = 0.37 * s.W, cy = 0.5 * s.H;
    g.beginPath(); g.arc(cx, cy, 160 * u, 0, Math.PI * 2); g.arc(cx, cy, 82 * u, 0, Math.PI * 2, true); g.fill();
    g.fillRect(cx - 22 * u, cy - 22 * u, 44 * u, 44 * u);
    g.fillRect(cx + 150 * u, cy - 34 * u, 0.29 * s.W, 68 * u);
    const ex = cx + 150 * u + 0.29 * s.W;
    g.fillRect(ex - 60 * u, cy + 30 * u, 60 * u, 120 * u);
    g.fillRect(ex - 170 * u, cy + 30 * u, 56 * u, 84 * u);
    g.fillRect(ex - 260 * u, cy + 30 * u, 40 * u, 50 * u);
  }
  function title(g, s) {
    g.font = wk.font('Noto Sans SC', Math.round(380 * s.u), '900');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('浮现', s.W / 2, 0.47 * s.H);
  }
  wk.film = {
    grid: (s) => R.grid(s, 22),
    // 特写跟随的那一列：只有一条慢速字符流，列首约在 4.2s 进入特写画面顶端
    hero(s) {
      const g = this.grid(s), col = Math.floor(g.cols * 0.52);
      const yTop = 0.42 * s.H - s.H / 2 / 3.6 + 30 * s.u;
      return { col, row0: (yTop - g.y0) / g.ch - 0.5, t0: 4.2, v: 3.4, L: 16, block: 3.2, free: 7.6 };
    },
    views(s) {
      const g = this.grid(s);
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        close: { cx: R.cellX(g, this.hero(s).col), cy: 0.42 * s.H, zoom: 3.6 },
        mid: { cx: 0.52 * s.W, cy: 0.52 * s.H, zoom: 1.45 },
      };
    },
    blend(a, b, k) { return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    masks(s) {
      const g = this.grid(s);
      return { key: R.mask(s, g, 'key', (x) => key(x, s)), title: R.mask(s, g, 'title', (x) => title(x, s)) };
    },
    /** st: { density, rain, shape, hero, focus } */
    scene(ctx, s, v, st) {
      const gt = s.gt;
      R.backdrop(ctx, s);
      // 远层：小字、慢、暗，推拉时只跟一半（纵深）
      const zf = 1 + (v.zoom - 1) * 0.5;
      R.field(ctx, s, { gt, view: { cx: v.cx, cy: v.cy, zoom: zf }, size: 13, seed: 5, speed: 0.6, alpha: 0.32 * (st.rain ?? 1), density: st.density ?? 1 });
      R.field(ctx, s, { gt, view: v, size: 22, seed: 1, alpha: st.rain ?? 1, density: st.density ?? 1, shape: st.shape, hero: st.hero, focus: st.hero && { col: st.hero.col, k: st.focus ?? 0 } });
      R.finish(ctx, s);
    },
  };
})();
