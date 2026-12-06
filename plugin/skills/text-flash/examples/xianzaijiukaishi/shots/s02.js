// s02 —— 字卡、箭头、空心字、铺满
wk.shot({
  render(ctx, t, s) {
    const bg = 'black';
    wk.flash.play(ctx, s, [
      { bg, text: '想到', size: 'big' },
      { bg, text: '就', size: 'small', at: 'l', marks: [['arrow', { x: 0.17, len: 0.3, w: 0.035, color: 'hi' }]] },
      { bg, text: '做', ink: 'hi' },
      { bg, text: '想到', size: 'big', outline: true },
      { bg, text: '就', size: 'small', at: 'l', marks: [['arrow', { x: 0.17, len: 0.72, w: 0.035, color: 'hi' }]] },
      { bg, text: '做', tile: { rows: 4, on: 2, onInk: 'hi' } },
    ], { ...wk.film, first: 8 });
  },
});
