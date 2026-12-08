// s03 —— 字卡、格子、箭头、下划线
wk.shot({
  render(ctx, t, s) {
    const F = wk.flash, bg = 'hi';
    const step = (on) => ({ bg, text: '一步', size: 'mid', maxW: 0.22, at: F.cellAt(3, on), wordInk: 'hi', marks: [['cells', { n: 3, on, under: true }]] });
    F.play(ctx, s, [
      step(0),
      step(1),
      { bg, text: '再', size: 'mid', marks: [['cells', { n: 3, under: true }], ['underline']] },
      step(2),
      { bg, text: '走', size: 'big', at: [0.26, 0.5], marks: [['arrow', { x: 0.47, len: 0.26, w: 0.11 }]] },
      [
        { bg, text: '走', size: 'big', at: [0.26, 0.5], marks: [['arrow', { x: 0.47, len: 0.36, w: 0.11 }]] },
        { bg, text: '走', size: 'big', at: [0.26, 0.5], marks: [['arrow', { x: 0.47, len: 0.46, w: 0.11 }]] },
      ],
    ], { ...wk.film, first: 14 });
  },
});
