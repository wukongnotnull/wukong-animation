// s01 —— 字卡、粗线框、下划线、划线
wk.shot({
  render(ctx, t, s) {
    wk.flash.play(ctx, s, [
      { text: '现在就开始', size: 'small', marks: [['frame'], ['underline']] }, // 起拍前的半拍：片名
      { text: '别' },
      { text: '等' },
      { text: '明天', size: 'mid', at: 'br' },
      { text: '明天', size: 'mid', at: 'br', flash: 'hi', marks: [['strike']] },
      { text: '别', marks: [['frame']] },
      { text: '等', marks: [['frame']] },
      { text: '灵感', size: 'mid', at: 'tr' },
      { text: '灵感', size: 'mid', at: 'tr', flash: 'hi', marks: [['strike']] },
    ], { ...wk.film, first: -1 });
  },
});
