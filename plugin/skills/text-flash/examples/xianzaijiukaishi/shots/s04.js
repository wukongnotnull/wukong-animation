// s04 —— 整句、粗线框
wk.shot({
  render(ctx, t, s) {
    const lines = [['慢', '也算'], ['错', '也算'], ['不动', '不算']];
    const at = (r, c) => ({ rows: { lines, on: [r, c] }, marks: [['frame', { under: true }]] });
    wk.flash.play(ctx, s, [at(0, 0), at(0, 1), at(1, 0), at(1, 1), at(2, 0), at(2, 1)], { ...wk.film, first: 20 });
  },
});
