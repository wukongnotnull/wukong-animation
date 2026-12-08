/* 热成像 · 风格积木 —— 挂在 wk.thermal 下。依赖 wk.c2d（canvas2d）、wk.gl（webgl）。
 * 热成像的画面：没有颜色、只有温度——冷的是深蓝和黑，热的是橙红到白（"铁红"色板），也可以切到"白热"灰度；
 * 画面略糊、带传感器噪点；十字准星读出中心点的温度，右边一条色标写着最低和最高温，四角是机身读数。
 * 做法：先在一张 2D "温度图"上用灰度画场景（越亮越热），再由着色器按色板上色、加噪点；准星温度直接从温度图上读。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const T = (wk.thermal = {});

  /** 色板与温度范围（STYLE.md「2. 色彩」） */
  T.palette = { hud: '#F4F4F0', hudDim: '#A9ABB0', alert: '#FFCC33', black: '#000000' };
  T.range = [-12, 46];
  const P = T.palette;

  const FRAG = `
uniform sampler2D u_heat;
uniform float u_time;
uniform float u_white;
uniform float u_px;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 ironbow(float x){
  x = clamp(x, 0.0, 1.0);
  vec3 c0 = vec3(0.0, 0.0, 0.02), c1 = vec3(0.13, 0.02, 0.42), c2 = vec3(0.55, 0.03, 0.55), c3 = vec3(0.86, 0.2, 0.2), c4 = vec3(0.99, 0.55, 0.05), c5 = vec3(1.0, 0.88, 0.25), c6 = vec3(1.0, 1.0, 0.92);
  if (x < 0.15) return mix(c0, c1, x / 0.15);
  if (x < 0.35) return mix(c1, c2, (x - 0.15) / 0.2);
  if (x < 0.55) return mix(c2, c3, (x - 0.35) / 0.2);
  if (x < 0.72) return mix(c3, c4, (x - 0.55) / 0.17);
  if (x < 0.88) return mix(c4, c5, (x - 0.72) / 0.16);
  return mix(c5, c6, (x - 0.88) / 0.12);
}
void main(){
  vec2 px = floor(v_uv * u_res / 2.0);
  float h = texture2D(u_heat, v_uv).r;
  float n = (hash(px + floor(u_time * 30.0) * 17.31) - 0.5) * 0.035 + (hash(vec2(px.x, 3.0)) - 0.5) * 0.012;
  h = clamp(h + n, 0.0, 1.0);
  vec3 col = mix(ironbow(h), vec3(pow(h, 0.9)), u_white);
  vec2 q = v_uv - 0.5;
  col *= 1.0 - 0.35 * dot(q, q) * 2.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  /** 温度 → 灰度值（0..1）。 */
  T.v = (c) => wk.clamp((c - T.range[0]) / (T.range[1] - T.range[0]));
  /** 灰度值 → 温度。 */
  T.c = (v) => T.range[0] + v * (T.range[1] - T.range[0]);
  /** 按温度取画温度图用的颜色（灰度），a 为不透明度。 */
  T.heat = (c, a = 1) => { const g = Math.round(T.v(c) * 255); return `rgba(${g},${g},${g},${a})`; };

  /**
   * 新建一张温度图（按画面一半大小，热成像本来就不锐利）：返回 { canvas, ctx, k }，k 为缩放比例，
   * 在 ctx 上用 T.heat(温度) 作颜色、按画面坐标作画（已缩放）。
   */
  T.map = function (s, scale = 0.5) {
    const o = wk.c2d.offscreen(s.W * scale, s.H * scale);
    o.ctx.scale(scale, scale);
    return { ...o, k: scale };
  };

  /** 一团热晕：中心 c1 度，向外衰减到透明（叠加在已有的温度上，用 lighten 混合）。 */
  T.glow = function (g, x, y, r, c, a = 1) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, T.heat(c, a)); gr.addColorStop(1, T.heat(c, 0));
    g.save(); g.globalCompositeOperation = 'lighten'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  };

  /** 热气：从 (x, y) 往上飘的一缕（时间驱动的弯曲与淡出）。 */
  T.plume = function (g, x, y, h, w, c, t, seed = 1) {
    g.save(); g.globalCompositeOperation = 'lighten';
    for (let i = 0; i < 14; i++) {
      const q = ((i / 14 + t * 0.35 + seed * 0.13) % 1), yy = y - q * h, xx = x + Math.sin(q * 5 + t * 1.3 + seed) * w * (0.4 + q);
      const r = w * (0.35 + q * 0.9);
      const gr = g.createRadialGradient(xx, yy, 0, xx, yy, r);
      gr.addColorStop(0, T.heat(c - q * (c - T.range[0]) * 0.55, 0.55 * (1 - q))); gr.addColorStop(1, T.heat(c, 0));
      g.fillStyle = gr; g.fillRect(xx - r, yy - r, r * 2, r * 2);
    }
    g.restore();
  };

  /**
   * 出片：把温度图按色板上色、加噪点后画到 ctx。white 0..1 在铁红与白热之间过渡。
   */
  T.render = function (ctx, s, map, o = {}) {
    const fx = wk.gl.shader(FRAG, { width: s.W * 0.5, height: s.H * 0.5 });
    const blurred = wk.c2d.offscreen(map.canvas.width, map.canvas.height);
    blurred.ctx.filter = `blur(${Math.max(0.5, 1.6 * s.u * map.k)}px)`; blurred.ctx.drawImage(map.canvas, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fx.render({ u_heat: blurred.canvas, u_time: o.t ?? 0, u_white: wk.clamp(o.white ?? 0), u_px: s.u }), 0, 0, s.W, s.H);
    ctx.restore();
    map.blurred = blurred;
  };

  /** 读温度：从温度图上取画面坐标 (x, y) 附近 3×3 的平均温度。 */
  T.read = function (map, x, y) {
    const src = map.blurred || map, c = src.ctx || src.canvas.getContext('2d');
    const px = Math.round(x * map.k), py = Math.round(y * map.k), d = c.getImageData(Math.max(0, px - 1), Math.max(0, py - 1), 3, 3).data;
    let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i];
    return T.c(sum / (d.length / 4) / 255);
  };

  /** 准星：中心十字，旁边写温度（超出色标上限时写成「>上限」，和真机一样）；hot 为 true 时用醒目色。 */
  T.crosshair = function (ctx, s, x, y, temp, o = {}) {
    const u = s.u, a = wk.clamp(o.alpha ?? 1), L = 26 * u, B = 14 * u;
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = o.hot ? P.alert : P.hud; ctx.fillStyle = o.hot ? P.alert : P.hud; ctx.lineWidth = 2.5 * u;
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4 * u;
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * B, y + dy * B); ctx.lineTo(x + dx * (B + L), y + dy * (B + L)); }
    ctx.stroke();
    ctx.font = wk.font('JetBrains Mono', Math.round(34 * u), '700'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(temp >= T.range[1] - 0.3 ? `>${T.range[1]}°C` : `${temp.toFixed(1)}°C`, x + B + L + 14 * u, y - 26 * u);
    ctx.restore();
  };

  /** 色标：右侧竖条，上热下冷，标出最高、最低温。white 同 render。 */
  T.scale = function (ctx, s, white = 0) {
    const u = s.u, x = s.W - 96 * u, y0 = 170 * u, h = s.H - 340 * u, w = 22 * u;
    const g = ctx.createLinearGradient(0, y0 + h, 0, y0);
    const iron = ['#000005', '#21066B', '#8C088C', '#DB3333', '#FC8C0D', '#FFE040', '#FFFFEB'];
    iron.forEach((c, i) => { const k = i / (iron.length - 1); g.addColorStop(k, white > 0.5 ? `rgb(${Math.round(k * 255)},${Math.round(k * 255)},${Math.round(k * 255)})` : c); });
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(x, y0, w, h); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5 * u; ctx.strokeRect(x, y0, w, h);
    ctx.fillStyle = P.hud; ctx.font = wk.font('JetBrains Mono', Math.round(22 * u), '600'); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`${T.range[1]}°`, x + w, y0 - 26 * u); ctx.fillText(`${T.range[0]}°`, x + w, y0 + h + 26 * u);
    ctx.restore();
  };

  /** 机身读数：左上模式与色板名，左下时间，右下发射率。 */
  T.hud = function (ctx, s, o) {
    const u = s.u, a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = P.hud; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4 * u;
    ctx.font = wk.font('JetBrains Mono', Math.round(26 * u), '700'); ctx.fillText(`● IR  ${o.mode}`, 70 * u, 70 * u);
    ctx.font = wk.font('JetBrains Mono', Math.round(22 * u), '500'); ctx.fillStyle = P.hudDim;
    ctx.fillText(o.time, 70 * u, s.H - 70 * u);
    ctx.textAlign = 'right'; ctx.fillText('ε 0.95   AUTO', s.W - 150 * u, s.H - 70 * u);
    ctx.restore();
  };

  /** 片名：白色粗体，带黑色投影（压在热成像画面上也读得清）。 */
  T.title = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = o.color || P.hud; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = o.size * 0.2;
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '700'); ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.fillText(text, o.x, o.y); ctx.restore();
  };
})();
