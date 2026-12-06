// s01 —— 标题卡、新闻片后期
wk.shot({
  render(ctx, t, s) {
    wk.newsreel.titleCard(ctx, s, { title: '每周新闻', sub: '第 十二 期', progress: wk.seg(t, 0.2, 1.2) * (1 - wk.seg(t, 2.7, 3.5)) });
    wk.newsreel.finish(ctx, s);
  },
});
