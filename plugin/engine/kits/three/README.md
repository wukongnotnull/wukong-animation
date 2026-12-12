# three 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

Three.js 场景模板：共享渲染器、正交 / 等距 / 透视相机与环绕取景、卡通与哑光材质、圆角盒、低多边形、体素、程序噪声与画布纹理、灯光与接影地面、3D 点到画面坐标换算。依赖 three。

```
three 工具包 —— 挂在 wk.three 下。依赖 three（引擎依赖，按 ES module 注入页面）。
3D 场景模板：共享渲染器、正交 / 透视相机与环绕取景、卡通与哑光材质、圆角盒、低多边形扰动、
体素、程序噪声纹理、画布纹理、灯光与接影地面、3D 点到画面坐标的换算。
用法：场景只建一次（按 key 缓存），每帧只改位置 / 角度再出片：
  const st = wk.three.scene('town', (T) => { const scene = new T.Scene(); …; return { scene, cam: wk.three.ortho() }; });
  wk.three.orbit(st.cam, { target: [0, 0, 0], radius: 30, azimuth: 45 + 10 * s.p, elevation: 35.264 });
  wk.three.draw(ctx, s, st.scene, st.cam, { clear: '#F3EDE2' });
规则：three 在页面 load 时才可用，风格脚本顶层不要碰 THREE，在函数里用 wk.three.lib() 取；
每帧要把所有会动的属性都重新赋值（画面是 t 的纯函数）；随机只用 wk.rng(seed)。
three 内部生成 UUID 会调 Math.random，scene / draw 里已替换成固定序列，不影响画面也不会触发警告。
角度参数用度；尺寸是世界单位，画面尺寸是实际像素。
```

依赖工具包：无 · 第三方库：three

## API

### `th.lib()`

three 命名空间（等同 import * as THREE from 'three'）。

返回：`object`

### `th.scene(key, build)`

按 key 缓存一个场景：构建函数只跑一次，返回值原样缓存（可带相机、网格引用等）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `key` | `string` | 唯一键（建议带上种子） |
| `build` | `(T:object)=>object` | 构建函数，参数是 three 命名空间 |

返回：`object`

### `th.draw(ctx, s, scene, camera, o = {})`

出片：用共享渲染器渲染场景，画到 2D 画布上。透视相机会按画面比例更新 aspect；正交相机按 viewHeight 重算左右边界。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number}` |  |
| `scene` | `object` | THREE.Scene |
| `camera` | `object` | THREE.PerspectiveCamera / OrthographicCamera |
| `[o]` | `{clear?:string, clearAlpha?:number, exposure?:number, tone?:'aces'\|'neutral'\|'none', x?:number, y?:number, w?:number, h?:number, alpha?:number, composite?:string}` | clear 底色（默认透明，叠在已画好的 2D 底上）；x/y/w/h 画到 2D 画布上的位置 |

返回：`HTMLCanvasElement` 渲染器画布（共享，下一次 draw 会覆盖）

### `th.fit(camera, aspect)`

按画面比例更新相机：透视相机改 aspect；正交相机按 camera.userData.viewHeight（世界单位）重算四边。

| 参数 | 类型 | 说明 |
|---|---|---|
| `camera` | `object` |  |
| `aspect` | `number` | 宽 / 高 |

### `th.ortho(viewHeight = 10)`

正交相机（等距、微缩沙盘常用）。viewHeight 是画面高度对应的世界单位，改它就是推拉。

| 参数 | 类型 | 说明 |
|---|---|---|
| `[viewHeight]` | `number` |  |

返回：`object`

### `th.perspective(fov = 35, o = {})`

透视相机。

| 参数 | 类型 | 说明 |
|---|---|---|
| `[fov]` | `number` | 竖直视角（度） |
| `[o]` | `{near?:number, far?:number}` |  |

返回：`object`

### `th.orbit(camera, o)`

等距视角的仰角（度）：atan(1/√2)。 */ th.ISO = 35.264; /** 环绕取景：相机放在以 target 为球心的球面上并看向 target。azimuth 0° 在 +z 方向，逆时针为正；elevation 是仰角。

| 参数 | 类型 | 说明 |
|---|---|---|
| `camera` | `object` |  |
| `o` | `{target?:number[], radius?:number, azimuth?:number, elevation?:number, roll?:number, viewHeight?:number}` | viewHeight 只对正交相机有效 |

### `th.look(camera, from, to)`

相机放在 from，看向 to。

| 参数 | 类型 | 说明 |
|---|---|---|
| `camera` | `object` |  |
| `from` | `number[]` |  |
| `to` | `number[]` |  |

### `th.project(camera, p, s)`

世界坐标 → 画面像素坐标（给 2D 标注、字幕定位用）。visible 为 false 表示点在相机背后。

| 参数 | 类型 | 说明 |
|---|---|---|
| `camera` | `object` |  |
| `p` | `number[]` | [x, y, z] |
| `s` | `{W:number,H:number}` |  |

返回：`{x:number, y:number, visible:boolean}`

### `th.toon(color, o = {})`

卡通材质：明暗分成几级色阶（赛璐璐、等距插画）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `color` | `string` |  |
| `[o]` | `{steps?:number, emissive?:string}` |  |

返回：`object`

### `th.matte(color, o = {})`

哑光材质（MeshStandardMaterial）：白模、黏土、毛毡、纸都从它起步。

| 参数 | 类型 | 说明 |
|---|---|---|
| `color` | `string` |  |
| `[o]` | `{roughness?:number, metalness?:number, flat?:boolean, bump?:object, bumpScale?:number, map?:object, emissive?:string, emissiveIntensity?:number, side?:'front'\|'double', transparent?:boolean, opacity?:number}` | bump 灰度纹理（如 wk.three.noise 的结果） |

返回：`object`

### `th.noise(o = {})`

程序噪声纹理（灰度、可平铺）：黏土指纹、毛毡纤维、纸纹、地面颗粒的凹凸贴图。

| 参数 | 类型 | 说明 |
|---|---|---|
| `[o]` | `{size?:number, seed?:number, scale?:number, octaves?:number, fibers?:number, contrast?:number}` | scale 低频斑块的格数；fibers 纤维短线条数 |

返回：`object` THREE.CanvasTexture（RepeatWrapping）

### `th.texture(canvas, o = {})`

把 2D 画布包成纹理（招牌、海报、屏幕、地图）。画布内容变了要设 texture.needsUpdate = true。

| 参数 | 类型 | 说明 |
|---|---|---|
| `canvas` | `HTMLCanvasElement` |  |
| `[o]` | `{repeat?:number[], color?:boolean}` | color 为 false 时按数据纹理处理（凹凸、粗糙度） |

返回：`object`

### `th.roundedBox(w, h, d, r = 0.1, seg = 4)`

圆角盒几何体：黏土块、积木、白模、卡片都用它。法线按圆角方向计算，边缘柔和。

| 参数 | 类型 | 说明 |
|---|---|---|
| `w` | `number` |  |
| `h` | `number` |  |
| `d` | `number` |  |
| `[r]` | `number` | 圆角半径 |
| `[seg]` | `number` | 每边分段（越大越圆） |

返回：`object`

### `th.lowpoly(geometry, o = {})`

低多边形：把几何体拆成独立三角面，按位置给共享顶点一个固定的随机偏移，再算平面法线（面面分明）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `geometry` | `object` |  |
| `[o]` | `{seed?:number, amount?:number}` | amount 偏移幅度（世界单位） |

返回：`object` 新几何体

### `th.voxels(cells, o)`

体素：一组格子 [x, y, z, 颜色序号] → 一个 InstancedMesh（每格一个立方体，颜色取 palette）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `cells` | `number[][]` |  |
| `o` | `{size?:number, palette:string[], gap?:number, material?:object}` | gap 方块之间的缝（世界单位） |

返回：`object` THREE.InstancedMesh（userData.cells 记着原始格子，可逐格改矩阵做动画）

### `th.voxelPose(mesh, fn)`

逐格设置体素的位置与缩放（搭建、坍塌动画）。fn 返回 null 表示这一格不显示。

| 参数 | 类型 | 说明 |
|---|---|---|
| `mesh` | `object` | wk.three.voxels 的结果 |
| `fn` | `(cell:number[], i:number)=>({x?:number,y?:number,z?:number,scale?:number}\|null)` | 返回相对原位的偏移（格）与缩放 |

### `th.lights(scene, o = {})`

灯光：环境光、天光、主光（可投影）、补光。返回 { key, fill, hemi, ambient } 以便逐帧改方向。

| 参数 | 类型 | 说明 |
|---|---|---|
| `scene` | `object` |  |
| `[o]` | `{ambient?:[string,number], hemi?:[string,string,number], key?:{color?:string, intensity?:number, pos?:number[], shadow?:boolean, area?:number, mapSize?:number, radius?:number, bias?:number}, fill?:{color?:string, intensity?:number, pos?:number[]}}` | area 投影相机覆盖的半宽（世界单位） |

返回：`{key:object, fill:object, hemi:object, ambient:object}`

### `th.ground(scene, o = {})`

接影地面：一块大平面，可以是实色地面，也可以只显示影子（shadowOnly，叠在 2D 底上）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `scene` | `object` |  |
| `[o]` | `{size?:number, color?:string, shadowOnly?:boolean, opacity?:number, y?:number, material?:object}` |  |

返回：`object` THREE.Mesh

### `th.shadows(obj, o = {})`

网格及其所有子物体都投影、接影。

| 参数 | 类型 | 说明 |
|---|---|---|
| `obj` | `object` |  |
| `[o]` | `{cast?:boolean, receive?:boolean}` |  |

返回：`object` obj

### `th.mesh(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0])`

快捷建网格：几何体 + 材质，放到 pos，加进 parent。

| 参数 | 类型 | 说明 |
|---|---|---|
| `parent` | `object` |  |
| `geometry` | `object` |  |
| `material` | `object` |  |
| `[pos]` | `number[]` |  |
| `[rot]` | `number[]` | 欧拉角（度） |

返回：`object` THREE.Mesh（默认投影、接影）
