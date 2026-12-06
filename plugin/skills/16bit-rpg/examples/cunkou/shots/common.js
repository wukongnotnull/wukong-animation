// 全片同一张村庄地图（20×12 图块 = 320×192，画面取 320×180）。
(function () {
  const R = wk.rpg, X = wk.px;
  const MAP = [
    'gggggfgggggggggwwwww',
    'gggggggggggggggwwwww',
    'ggggggggpgggggggwwww',
    'gfggggggpggggggggwww',
    'ggggggggpgggggfggggw',
    'ggggggggppppppppgggg',
    'ggggggggpggggggpgggg',
    'gggfggggpggggggpgggg',
    'ggggggggpggggggpggfg',
    'ggggggggpggggggggggg',
    'ggggggggpggggggggggg',
    'gggggggppppggggggggg',
  ];
  const TREES = [[16, 16], [40, 8], [24, 120], [56, 150], [208, 120], [240, 140], [272, 110], [290, 40], [176, 16], [104, 150]];
  wk.film = {
    draw(s, o) {
      const buf = X.buffer(R.W, R.H, '#000'), g = buf.ctx;
      R.map(g, MAP, s.gt);
      R.house(g, 160, 20);
      TREES.forEach(([x, y]) => R.tree(g, x, y));
      R.elder(g, 232, 82);
      R.chest(g, 48, 70, o.chest ?? 0);
      R.hero(g, Math.round(o.hx), Math.round(o.hy), o.dir || 'up', o.step ?? 0);
      if (o.sign) { X.box(g, 96, 6, 128, 22, { bg: R.palette.box, border: R.palette.white, inner: R.palette.box2 }); X.cjk(g, '晨风村', 160, 9, { size: 13, color: R.palette.white, align: 'center', count: Math.ceil(3 * o.sign) }); }
      return buf;
    },
    // 屏幕层（对话框、提示）：不随地图推拉
    ui(s, o) {
      const ui = X.buffer(R.W, R.H, null, 'ui'), g = ui.ctx;
      if (o.dialog) R.dialog(g, o.dialog);
      R.banner(g, o.banner?.text, o.banner?.k ?? 0);
      return ui;
    },
  };
})();
