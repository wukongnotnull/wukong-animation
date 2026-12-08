// s05 —— 字卡、词框、粗线框、下划线
wk.shot({
  render(ctx, t, s) {
    const bg = 'black', end = { bg, text: '开始', ink: 'hi', maxH: 0.64, at: [0.5, 0.46] };
    wk.flash.play(ctx, s, [
      { bg, text: '现在', size: 'big' },
      { bg, text: '就', size: 'mid', marks: [['box', { color: 'white' }]] },
      end,
      { ...end, marks: [['frame', { color: 'hi' }]] },
      { ...end, hudAll: true, marks: [['frame', { color: 'hi' }], ['underline', { color: 'white', w: 0.05 }]] },
      { ...end, hudAll: true, marks: [['frame', { color: 'hi' }], ['underline', { color: 'white', w: 0.05 }]] },
    ], { ...wk.film, first: 26 });
  },
});
