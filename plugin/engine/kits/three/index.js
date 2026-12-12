/* three 工具包 —— 挂在 wk.three 下。依赖 three（引擎依赖，按 ES module 注入页面）。
 * 3D 场景模板：共享渲染器、正交 / 透视相机与环绕取景、卡通与哑光材质、圆角盒、低多边形扰动、
 * 体素、程序噪声纹理、画布纹理、灯光与接影地面、3D 点到画面坐标的换算。
 * 用法：场景只建一次（按 key 缓存），每帧只改位置 / 角度再出片：
 *   const st = wk.three.scene('town', (T) => { const scene = new T.Scene(); …; return { scene, cam: wk.three.ortho() }; });
 *   wk.three.orbit(st.cam, { target: [0, 0, 0], radius: 30, azimuth: 45 + 10 * s.p, elevation: 35.264 });
 *   wk.three.draw(ctx, s, st.scene, st.cam, { clear: '#F3EDE2' });
 * 规则：three 在页面 load 时才可用，风格脚本顶层不要碰 THREE，在函数里用 wk.three.lib() 取；
 * 每帧要把所有会动的属性都重新赋值（画面是 t 的纯函数）；随机只用 wk.rng(seed)。
 * three 内部生成 UUID 会调 Math.random，scene / draw 里已替换成固定序列，不影响画面也不会触发警告。
 * 角度参数用度；尺寸是世界单位，画面尺寸是实际像素。
 */
(function () {
  'use strict';
  const th = (wk.three = {});

  /**
   * three 命名空间（等同 import * as THREE from 'three'）。
   * @returns {object}
   */
  th.lib = function () {
    const T = window.wkLib && window.wkLib.three;
    if (!T) throw new Error('three 未加载：在镜头 render / setup 或 wk.three.scene 的构建函数里再取 wk.three.lib()');
    return T;
  };

  function quiet(fn) {
    const native = Math.random;
    let n = 0x9e3779b9;
    Math.random = () => ((n = (Math.imul(n ^ (n >>> 15), 2246822507) + 0x6d2b79f5) >>> 0) / 4294967296);
    try { return fn(); } finally { Math.random = native; }
  }

  // 整个页面共用一个渲染器：尺寸不同就调整画布大小
  let shared = null;
  function renderer(w, h) {
    const T = th.lib();
    if (!shared) {
      const canvas = document.createElement('canvas');
      shared = quiet(() => new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }));
      shared.setPixelRatio(1);
      shared.outputColorSpace = T.SRGBColorSpace;
      shared.shadowMap.enabled = true;
      shared.shadowMap.type = T.PCFShadowMap;
    }
    const size = shared.getSize(new T.Vector2());
    if (size.x !== w || size.y !== h) shared.setSize(w, h, false);
    return shared;
  }

  const scenes = new Map();
  /**
   * 按 key 缓存一个场景：构建函数只跑一次，返回值原样缓存（可带相机、网格引用等）。
   * @param {string} key 唯一键（建议带上种子）
   * @param {(T:object)=>object} build 构建函数，参数是 three 命名空间
   * @returns {object}
   */
  th.scene = function (key, build) {
    if (!scenes.has(key)) scenes.set(key, quiet(() => build(th.lib())));
    return scenes.get(key);
  };

  /**
   * 出片：用共享渲染器渲染场景，画到 2D 画布上。透视相机会按画面比例更新 aspect；正交相机按 viewHeight 重算左右边界。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {object} scene THREE.Scene
   * @param {object} camera THREE.PerspectiveCamera / OrthographicCamera
   * @param {{clear?:string, clearAlpha?:number, exposure?:number, tone?:'aces'|'neutral'|'none', x?:number, y?:number, w?:number, h?:number, alpha?:number, composite?:string}} [o] clear 底色（默认透明，叠在已画好的 2D 底上）；x/y/w/h 画到 2D 画布上的位置
   * @returns {HTMLCanvasElement} 渲染器画布（共享，下一次 draw 会覆盖）
   */
  th.draw = function (ctx, s, scene, camera, o = {}) {
    const T = th.lib();
    const w = Math.round(o.w ?? s.W), h = Math.round(o.h ?? s.H);
    const r = renderer(w, h);
    th.fit(camera, w / h);
    r.setClearColor(o.clear ?? '#000000', o.clear ? (o.clearAlpha ?? 1) : 0);
    r.toneMapping = { aces: T.ACESFilmicToneMapping, neutral: T.NeutralToneMapping, none: T.NoToneMapping }[o.tone || 'none'];
    r.toneMappingExposure = o.exposure ?? 1;
    quiet(() => r.render(scene, camera));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = o.alpha ?? 1;
    if (o.composite) ctx.globalCompositeOperation = o.composite;
    ctx.drawImage(r.domElement, o.x ?? 0, o.y ?? 0, w, h);
    ctx.restore();
    return r.domElement;
  };

  /**
   * 按画面比例更新相机：透视相机改 aspect；正交相机按 camera.userData.viewHeight（世界单位）重算四边。
   * @param {object} camera
   * @param {number} aspect 宽 / 高
   */
  th.fit = function (camera, aspect) {
    if (camera.isPerspectiveCamera) camera.aspect = aspect;
    else if (camera.isOrthographicCamera) {
      const vh = camera.userData.viewHeight ?? 10;
      camera.top = vh / 2; camera.bottom = -vh / 2;
      camera.left = (-vh * aspect) / 2; camera.right = (vh * aspect) / 2;
    }
    camera.updateProjectionMatrix();
  };

  /**
   * 正交相机（等距、微缩沙盘常用）。viewHeight 是画面高度对应的世界单位，改它就是推拉。
   * @param {number} [viewHeight]
   * @returns {object}
   */
  th.ortho = function (viewHeight = 10) {
    const T = th.lib();
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    cam.userData.viewHeight = viewHeight;
    return cam;
  };

  /**
   * 透视相机。
   * @param {number} [fov] 竖直视角（度）
   * @param {{near?:number, far?:number}} [o]
   * @returns {object}
   */
  th.perspective = function (fov = 35, o = {}) {
    return new (th.lib().PerspectiveCamera)(fov, 16 / 9, o.near ?? 0.1, o.far ?? 2000);
  };

  /** 等距视角的仰角（度）：atan(1/√2)。 */
  th.ISO = 35.264;

  /**
   * 环绕取景：相机放在以 target 为球心的球面上并看向 target。azimuth 0° 在 +z 方向，逆时针为正；elevation 是仰角。
   * @param {object} camera
   * @param {{target?:number[], radius?:number, azimuth?:number, elevation?:number, roll?:number, viewHeight?:number}} o viewHeight 只对正交相机有效
   */
  th.orbit = function (camera, o) {
    const [tx, ty, tz] = o.target || [0, 0, 0];
    const r = o.radius ?? 20, az = ((o.azimuth ?? 45) * Math.PI) / 180, el = ((o.elevation ?? th.ISO) * Math.PI) / 180;
    camera.position.set(tx + r * Math.cos(el) * Math.sin(az), ty + r * Math.sin(el), tz + r * Math.cos(el) * Math.cos(az));
    camera.up.set(0, 1, 0);
    camera.lookAt(tx, ty, tz);
    if (o.roll) camera.rotateZ((o.roll * Math.PI) / 180);
    if (o.viewHeight !== undefined) camera.userData.viewHeight = o.viewHeight;
  };

  /**
   * 相机放在 from，看向 to。
   * @param {object} camera
   * @param {number[]} from
   * @param {number[]} to
   */
  th.look = function (camera, from, to) {
    camera.position.set(from[0], from[1], from[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(to[0], to[1], to[2]);
  };

  /**
   * 世界坐标 → 画面像素坐标（给 2D 标注、字幕定位用）。visible 为 false 表示点在相机背后。
   * @param {object} camera
   * @param {number[]} p [x, y, z]
   * @param {{W:number,H:number}} s
   * @returns {{x:number, y:number, visible:boolean}}
   */
  th.project = function (camera, p, s) {
    const T = th.lib();
    th.fit(camera, s.W / s.H);
    camera.updateMatrixWorld();
    const v = new T.Vector3(p[0], p[1], p[2]).project(camera);
    return { x: ((v.x + 1) / 2) * s.W, y: ((1 - v.y) / 2) * s.H, visible: v.z < 1 };
  };

  const gradients = new Map();
  /**
   * 卡通材质：明暗分成几级色阶（赛璐璐、等距插画）。
   * @param {string} color
   * @param {{steps?:number, emissive?:string}} [o]
   * @returns {object}
   */
  th.toon = function (color, o = {}) {
    const T = th.lib(), steps = o.steps ?? 3;
    if (!gradients.has(steps)) {
      const data = new Uint8Array(steps * 4);
      for (let i = 0; i < steps; i++) data.fill(Math.round(((i + 1) / steps) * 255), i * 4, i * 4 + 3), (data[i * 4 + 3] = 255);
      const tex = new T.DataTexture(data, steps, 1, T.RGBAFormat);
      tex.minFilter = tex.magFilter = T.NearestFilter;
      tex.needsUpdate = true;
      gradients.set(steps, tex);
    }
    return new T.MeshToonMaterial({ color, gradientMap: gradients.get(steps), emissive: o.emissive || '#000000' });
  };

  /**
   * 哑光材质（MeshStandardMaterial）：白模、黏土、毛毡、纸都从它起步。
   * @param {string} color
   * @param {{roughness?:number, metalness?:number, flat?:boolean, bump?:object, bumpScale?:number, map?:object, emissive?:string, emissiveIntensity?:number, side?:'front'|'double', transparent?:boolean, opacity?:number}} [o] bump 灰度纹理（如 wk.three.noise 的结果）
   * @returns {object}
   */
  th.matte = function (color, o = {}) {
    const T = th.lib();
    return new T.MeshStandardMaterial({
      color, roughness: o.roughness ?? 0.85, metalness: o.metalness ?? 0, flatShading: !!o.flat,
      bumpMap: o.bump || null, bumpScale: o.bumpScale ?? 1, map: o.map || null,
      emissive: o.emissive || '#000000', emissiveIntensity: o.emissiveIntensity ?? 1,
      side: o.side === 'double' ? T.DoubleSide : T.FrontSide,
      transparent: !!o.transparent, opacity: o.opacity ?? 1,
    });
  };

  const noises = new Map();
  /**
   * 程序噪声纹理（灰度、可平铺）：黏土指纹、毛毡纤维、纸纹、地面颗粒的凹凸贴图。
   * @param {{size?:number, seed?:number, scale?:number, octaves?:number, fibers?:number, contrast?:number}} [o] scale 低频斑块的格数；fibers 纤维短线条数
   * @returns {object} THREE.CanvasTexture（RepeatWrapping）
   */
  th.noise = function (o = {}) {
    const T = th.lib(), size = o.size ?? 256, seed = o.seed ?? 1, scale = o.scale ?? 8, oct = o.octaves ?? 4, fibers = o.fibers ?? 0, contrast = o.contrast ?? 1;
    const key = [size, seed, scale, oct, fibers, contrast].join(':');
    if (noises.has(key)) return noises.get(key);
    const rng = wk.rng(seed), grid = [];
    const lat = (n) => { const g = []; for (let i = 0; i < n * n; i++) g.push(rng()); return g; };
    for (let k = 0; k < oct; k++) grid.push(lat(scale << k));
    const sm = (x) => x * x * (3 - 2 * x);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'), img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let v = 0, a = 0.5, n = 0;
      for (let k = 0; k < oct; k++) {
        const m = scale << k, fx = (x / size) * m, fy = (y / size) * m, ix = Math.floor(fx), iy = Math.floor(fy), ux = sm(fx - ix), uy = sm(fy - iy), L = grid[k];
        const at = (i, j) => L[((j % m) * m + (i % m))];
        v += a * (at(ix, iy) * (1 - ux) * (1 - uy) + at(ix + 1, iy) * ux * (1 - uy) + at(ix, iy + 1) * (1 - ux) * uy + at(ix + 1, iy + 1) * ux * uy);
        n += a; a *= 0.5;
      }
      const q = Math.max(0, Math.min(255, Math.round(128 + (v / n - 0.5) * 255 * contrast)));
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = q; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (fibers) {
      g.lineCap = 'round';
      for (let i = 0; i < fibers; i++) {
        const x = rng() * size, y = rng() * size, l = (0.02 + rng() * 0.06) * size, a = rng() * Math.PI * 2, b = rng() > 0.5 ? 255 : 0;
        g.strokeStyle = `rgba(${b},${b},${b},${0.15 + rng() * 0.25})`;
        g.lineWidth = 0.6 + rng();
        g.beginPath();
        for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a + 0.6) * l * 0.5, y + dy + Math.sin(a + 0.6) * l * 0.5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); }
        g.stroke();
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    noises.set(key, tex);
    return tex;
  };

  /**
   * 把 2D 画布包成纹理（招牌、海报、屏幕、地图）。画布内容变了要设 texture.needsUpdate = true。
   * @param {HTMLCanvasElement} canvas
   * @param {{repeat?:number[], color?:boolean}} [o] color 为 false 时按数据纹理处理（凹凸、粗糙度）
   * @returns {object}
   */
  th.texture = function (canvas, o = {}) {
    const T = th.lib(), tex = new T.CanvasTexture(canvas);
    if (o.color !== false) tex.colorSpace = T.SRGBColorSpace;
    if (o.repeat) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(o.repeat[0], o.repeat[1]); }
    tex.anisotropy = 4;
    return tex;
  };

  /**
   * 圆角盒几何体：黏土块、积木、白模、卡片都用它。法线按圆角方向计算，边缘柔和。
   * @param {number} w
   * @param {number} h
   * @param {number} d
   * @param {number} [r] 圆角半径
   * @param {number} [seg] 每边分段（越大越圆）
   * @returns {object}
   */
  th.roundedBox = function (w, h, d, r = 0.1, seg = 4) {
    const T = th.lib(), k = seg * 2 + 1, g = new T.BoxGeometry(w, h, d, k, k, k);
    r = Math.min(r, w / 2, h / 2, d / 2);
    const p = g.attributes.position, n = g.attributes.normal, ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
    const v = new T.Vector3(), c = new T.Vector3();
    // 分段集中在圆角里，平面部分只有一段：法线不会从圆角插值到整个面上
    const remap = (x, size) => { const i = Math.round((x / size + 0.5) * k); return i <= seg ? -size / 2 + (r * i) / seg : size / 2 - (r * (k - i)) / seg; };
    const uv = g.attributes.uv, size = [w, h, d], o = new T.Vector3();
    // UV 原本与格子位置成线性：u = 0.5 ± 位置 / 边长。找出对应的轴和方向，按挤压后的位置重算
    const refit = (val, old, q) => { for (let a = 0; a < 3; a++) for (const sg of [1, -1]) if (Math.abs(val - (0.5 + (sg * old.getComponent(a)) / size[a])) < 1e-4) return 0.5 + (sg * q.getComponent(a)) / size[a]; return val; };
    for (let i = 0; i < p.count; i++) {
      o.fromBufferAttribute(p, i);
      v.set(remap(o.x, w), remap(o.y, h), remap(o.z, d));
      uv.setXY(i, refit(uv.getX(i), o, v), refit(uv.getY(i), o, v));
      p.setXYZ(i, v.x, v.y, v.z);
      c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      v.sub(c);
      if (v.lengthSq() < 1e-12) continue;
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(r).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  };

  /**
   * 低多边形：把几何体拆成独立三角面，按位置给共享顶点一个固定的随机偏移，再算平面法线（面面分明）。
   * @param {object} geometry
   * @param {{seed?:number, amount?:number}} [o] amount 偏移幅度（世界单位）
   * @returns {object} 新几何体
   */
  th.lowpoly = function (geometry, o = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const amt = o.amount ?? 0.1, seed = o.seed ?? 1, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = wk.rng((seed ^ wk.hashStr(`${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`)) >>> 0);
      p.setXYZ(i, x + (r() - 0.5) * 2 * amt, y + (r() - 0.5) * 2 * amt, z + (r() - 0.5) * 2 * amt);
    }
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
  };

  /**
   * 体素：一组格子 [x, y, z, 颜色序号] → 一个 InstancedMesh（每格一个立方体，颜色取 palette）。
   * @param {number[][]} cells
   * @param {{size?:number, palette:string[], gap?:number, material?:object}} o gap 方块之间的缝（世界单位）
   * @returns {object} THREE.InstancedMesh（userData.cells 记着原始格子，可逐格改矩阵做动画）
   */
  th.voxels = function (cells, o) {
    const T = th.lib(), size = o.size ?? 1, gap = o.gap ?? 0;
    const geo = new T.BoxGeometry(size - gap, size - gap, size - gap);
    const mat = o.material || th.matte('#ffffff', { roughness: 0.9, flat: true });
    const mesh = new T.InstancedMesh(geo, mat, cells.length);
    const m = new T.Matrix4(), col = new T.Color();
    cells.forEach((c, i) => {
      m.makeTranslation(c[0] * size, c[1] * size, c[2] * size);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.set(o.palette[c[3] ?? 0]));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.cells = cells;
    mesh.userData.size = size;
    return mesh;
  };

  /**
   * 逐格设置体素的位置与缩放（搭建、坍塌动画）。fn 返回 null 表示这一格不显示。
   * @param {object} mesh wk.three.voxels 的结果
   * @param {(cell:number[], i:number)=>({x?:number,y?:number,z?:number,scale?:number}|null)} fn 返回相对原位的偏移（格）与缩放
   */
  th.voxelPose = function (mesh, fn) {
    const T = th.lib(), m = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), pos = new T.Vector3(), size = mesh.userData.size;
    mesh.userData.cells.forEach((c, i) => {
      const r = fn(c, i);
      const k = r ? (r.scale ?? 1) : 0;
      pos.set((c[0] + (r?.x || 0)) * size, (c[1] + (r?.y || 0)) * size, (c[2] + (r?.z || 0)) * size);
      sc.setScalar(Math.max(1e-4, k));
      m.compose(pos, q, sc);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  /**
   * 灯光：环境光、天光、主光（可投影）、补光。返回 { key, fill, hemi, ambient } 以便逐帧改方向。
   * @param {object} scene
   * @param {{ambient?:[string,number], hemi?:[string,string,number], key?:{color?:string, intensity?:number, pos?:number[], shadow?:boolean, area?:number, mapSize?:number, radius?:number, bias?:number}, fill?:{color?:string, intensity?:number, pos?:number[]}}} [o] area 投影相机覆盖的半宽（世界单位）
   * @returns {{key:object, fill:object, hemi:object, ambient:object}}
   */
  th.lights = function (scene, o = {}) {
    const T = th.lib(), out = {};
    if (o.ambient) scene.add((out.ambient = new T.AmbientLight(o.ambient[0], o.ambient[1])));
    if (o.hemi) scene.add((out.hemi = new T.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2])));
    if (o.key) {
      const k = o.key, l = (out.key = new T.DirectionalLight(k.color || '#ffffff', k.intensity ?? 2.5));
      l.position.set(...(k.pos || [8, 14, 6]));
      if (k.shadow !== false) {
        l.castShadow = true;
        const a = k.area ?? 12, sc = l.shadow.camera;
        sc.left = -a; sc.right = a; sc.top = a; sc.bottom = -a; sc.near = 0.5; sc.far = (k.far ?? 120);
        l.shadow.mapSize.set(k.mapSize ?? 2048, k.mapSize ?? 2048);
        l.shadow.radius = k.radius ?? 3;
        l.shadow.bias = k.bias ?? -0.0005;
        l.shadow.normalBias = 0.02;
      }
      scene.add(l, l.target);
    }
    if (o.fill) {
      const f = o.fill, l = (out.fill = new T.DirectionalLight(f.color || '#ffffff', f.intensity ?? 0.6));
      l.position.set(...(f.pos || [-8, 6, -4]));
      scene.add(l);
    }
    return out;
  };

  /**
   * 接影地面：一块大平面，可以是实色地面，也可以只显示影子（shadowOnly，叠在 2D 底上）。
   * @param {object} scene
   * @param {{size?:number, color?:string, shadowOnly?:boolean, opacity?:number, y?:number, material?:object}} [o]
   * @returns {object} THREE.Mesh
   */
  th.ground = function (scene, o = {}) {
    const T = th.lib(), size = o.size ?? 200;
    const mat = o.material || (o.shadowOnly ? new T.ShadowMaterial({ opacity: o.opacity ?? 0.25 }) : th.matte(o.color || '#dddddd', { roughness: 1 }));
    const m = new T.Mesh(new T.PlaneGeometry(size, size), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = o.y ?? 0;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  /**
   * 网格及其所有子物体都投影、接影。
   * @param {object} obj
   * @param {{cast?:boolean, receive?:boolean}} [o]
   * @returns {object} obj
   */
  th.shadows = function (obj, o = {}) {
    obj.traverse((c) => { if (c.isMesh) { c.castShadow = o.cast ?? true; c.receiveShadow = o.receive ?? true; } });
    return obj;
  };

  /**
   * 快捷建网格：几何体 + 材质，放到 pos，加进 parent。
   * @param {object} parent
   * @param {object} geometry
   * @param {object} material
   * @param {number[]} [pos]
   * @param {number[]} [rot] 欧拉角（度）
   * @returns {object} THREE.Mesh（默认投影、接影）
   */
  th.mesh = function (parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const T = th.lib(), m = new T.Mesh(geometry, material);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set((rot[0] * Math.PI) / 180, (rot[1] * Math.PI) / 180, (rot[2] * Math.PI) / 180);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
})();
