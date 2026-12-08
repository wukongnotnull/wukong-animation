/* 流体 · 风格积木 —— 挂在 wk.fluid 下。依赖 wk.c2d（canvas2d）、wk.gl（webgl）。
 * 流体的画面：一池乳白的清水，颜料滴进去，卷着丝缕慢慢晕开；两种颜色相遇的地方混成更深的一色；
 * 最后颜料可以聚成一个字。水一直在缓缓地流，没有一处是静止的。
 * 做法：不做逐帧累积的流体模拟（那样没法从任意一帧开始渲染），而是用随时间变化的噪声把坐标反复扭曲，
 * 颜料的浓度按扭曲后的坐标算，所以每一帧都只由时间决定。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const F = (wk.fluid = {});

  /** 色板（STYLE.md「2. 色彩」） */
  F.palette = { water: '#F4F1EA', indigo: '#1F3A8A', vermilion: '#E2492F', gold: '#E9A23B', teal: '#1D8A8A', ink: '#1B1B22', gray: '#6B6A70' };
  const P = F.palette;

  const FRAG = `
uniform vec2 u_full;
uniform vec3 u_view;
uniform float u_time;
uniform float u_flow;
uniform vec3 u_src[4];
uniform vec4 u_col[4];
uniform vec3 u_water;
uniform sampler2D u_mask;
uniform float u_maskAmt;
uniform vec3 u_maskCol;
{{noise}}
void main(){
  vec2 frag = v_uv * u_full;
  vec2 wp = (frag - 0.5 * u_full) / u_view.z + u_view.xy;
  vec2 p = wp / u_full.y * 2.4;
  float t = u_time;
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.08), 4), fbm(p + vec2(5.2, -t * 0.09), 4));
  vec2 r = vec2(fbm(p + 1.6 * q + vec2(1.7, 9.2) + t * 0.05, 4), fbm(p + 1.6 * q + vec2(8.3, 2.8) - t * 0.04, 4));
  vec2 w = wp + u_flow * u_full.y * (0.10 * q + 0.14 * r);
  float v = fbm(p * 1.4 + 2.0 * r, 3);
  vec3 col = u_water * (0.97 + 0.03 * v);
  for (int i = 0; i < 4; i++) {
    vec3 s = u_src[i];
    if (s.z <= 0.0) continue;
    float d = length(w - s.xy) / s.z;
    float k = smoothstep(1.0, 0.25, d) * (0.62 + 0.38 * smoothstep(-0.5, 0.6, v)) * (0.8 + 0.2 * sin(v * 22.0 + d * 6.0));
    col *= mix(vec3(1.0), u_col[i].rgb, clamp(k * u_col[i].a, 0.0, 1.0));
  }
  if (u_maskAmt > 0.0) {
    float m = texture2D(u_mask, clamp((wp + u_flow * u_full.y * 0.03 * r * (1.0 - 0.7 * u_maskAmt)) / u_full, 0.0, 1.0)).r;
    col *= mix(vec3(1.0), u_maskCol, smoothstep(0.3, 0.7, m) * u_maskAmt * (0.85 + 0.15 * v));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

  /** 文字的形状：把一个词画成白字黑底的画布（按内容缓存），交给 render 的 mask，颜料会聚成这个字。 */
  F.textMask = function (s, text, o) {
    return wk.c2d.cached(`fluid-mask:${text}:${Math.round(o.size)}:${Math.round(o.x)}:${Math.round(o.y)}:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.filter = `blur(${Math.max(1, o.size * 0.012)}px)`;
      g.fillStyle = '#fff'; g.font = wk.font(o.family || 'ZCOOL XiaoWei', Math.round(o.size), o.weight || ''); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, o.x, o.y); g.filter = 'none';
    });
  };

  /**
   * 出片：画一帧流体（铺满画面）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{t:number, view?:{cx:number,cy:number,zoom:number}, drops:{x:number,y:number,r:number,color:string,strength?:number}[], flow?:number, mask?:HTMLCanvasElement, maskAmount?:number, maskColor?:string, quality?:number}} o
   *   drops 最多 4 滴，r 为颜料晕开的半径；flow 为水流扭曲的强度（默认 1）；quality 为着色器的分辨率比例（默认 0.5，柔和的画面不需要满分辨率）
   */
  F.render = function (ctx, s, o) {
    const q = o.quality ?? 0.5, fx = wk.gl.shader(FRAG, { width: s.W * q, height: s.H * q }), v = o.view || { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, src = [], col = [];
    for (let i = 0; i < 4; i++) { const d = o.drops[i]; if (d && d.r > 0) { src.push([d.x, d.y, d.r]); col.push([...wk.gl.color(d.color), d.strength ?? 0.9]); } else { src.push([0, 0, 0]); col.push([0, 0, 0, 0]); } }
    const u = { u_full: [s.W, s.H], u_view: [v.cx, v.cy, v.zoom], u_time: o.t, u_flow: o.flow ?? 1, u_src: src, u_col: col, u_water: wk.gl.color(P.water), u_maskAmt: o.mask ? wk.clamp(o.maskAmount ?? 0) : 0, u_maskCol: wk.gl.color(o.maskColor || P.ink) };
    if (o.mask) u.u_mask = o.mask;
    ctx.drawImage(fx.render(u), 0, 0, s.W, s.H);
  };

  /** 小字：宽字距的灰色小字，淡入。 */
  F.caption = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = wk.font(o.family || 'Inter', Math.round(o.size), o.weight || '600'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color || P.gray;
    ctx.letterSpacing = `${(o.tracking ?? 0.4) * o.size}px`;
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };
})();
