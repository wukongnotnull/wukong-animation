// 全片同一只梅瓶：瓶位、纹样带与转速。
(function () {
  wk.film = {
    vase(s) {
      return { x: 0.5 * s.W, top: 0.1 * s.H, h: 0.8 * s.H };
    },
    /** 纹样带；p 是每条带的绘制进度 [颈, 肩, 腹, 足] */
    bands(p = [1, 1, 1, 1]) {
      return [
        { kind: 'fret', v0: 0.04, v1: 0.128, progress: p[0] },
        { kind: 'ruyi', v0: 0.168, v1: 0.335, n: 6, progress: p[1] },
        { kind: 'lotus', v0: 0.36, v1: 0.745, n: 4, progress: p[2] },
        { kind: 'waves', v0: 0.79, v1: 0.948, progress: p[3] },
      ];
    },
    /** 匀速转动：每秒 0.35 弧度，跨镜连续（用全片时间） */
    rot: (s) => 0.35 * s.gt,
    blend(a, b, k) {
      return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
    },
  };
})();
