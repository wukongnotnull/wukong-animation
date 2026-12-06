# rig2d 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

2D 骨骼：骨架定义与正向运动学、姿态插值、人形骨架与走路 / 跑步循环、两段骨骼反向运动学、锥形肢体与软管肢体的绘制；卡通角色类风格共用。

```
rig2d 工具包 —— 挂在 wk.rig 下。依赖 wk.c2d（canvas2d）。
2D 骨骼：用一张骨架表（骨头的父子关系、长度、静止角度）加一个姿态（每根骨头的偏转角）算出所有关节位置；
姿态之间可插值；内置人形骨架、走路 / 跑步循环和两段骨骼的反向运动学。怎么画由各风格决定，这里只给两种通用肢体画法。
角度约定：0 指向正下方，正角朝 +x（面向右时即"向前"）转；子骨头的角度相对父骨头。
规则：所有函数是纯函数。长度为实际像素。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `rig.solve(def, pose, root)`

正向运动学：由骨架表和姿态算出每根骨头的起点、终点和绝对角度。

| 参数 | 类型 | 说明 |
|---|---|---|
| `def` | `{name:string, parent?:string, len:number, rest?:number, at?:number}[]` | 骨架表（父骨头必须排在子骨头前面）；at 为接在父骨头上的位置（0 起点、1 终点，默认 1） |
| `pose` | `Record<string, number>` | 每根骨头的偏转角（弧度） |
| `root` | `{x:number, y:number, flip?:boolean, scale?:number}` | 根位置；flip 为 true 时左右镜像（面向左） |

返回：`Record<string, {x0:number,y0:number,x1:number,y1:number,a:number}>`

### `rig.humanoid(H, k = {})`

人形骨架表：总高 H。骨头：spine（髋到肩）、head、armL/armR、foreL/foreR、thighL/thighR、shinL/shinR、footL/footR。 R 是靠近观众的一侧（后画），L 是远侧（先画）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `H` | `number` | 身高（像素） |
| `[k]` | `{head?:number, torso?:number, arm?:number, leg?:number}` | 各部分相对比例（默认写实；Q 版把 head 调大、leg 调小） |

### `rig.mix(a, b, k)`

姿态插值：按 k 在两个姿态之间取中间值（缺的骨头按 0）。

### `rig.walk(phase, o = {})`

走路循环（侧面，面向 +x）：返回 phase（0..1 一个完整步态）时的姿态，bob 为身体上下起伏（乘身高用）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `phase` | `number` |  |
| `[o]` | `{stride?:number, knee?:number, arm?:number, lean?:number, elbow?:number}` | stride 大腿摆幅，knee 抬腿时膝盖弯曲，arm 手臂摆幅 |

### `rig.ik2(ax, ay, tx, ty, l1, l2, bend = 1)`

跑步循环：步幅大、膝盖抬高、身体前倾、手肘弯成直角。 */ rig.run = (phase, o = {}) => ({ ...rig.walk(phase, { stride: 0.95, knee: 1.5, arm: 0.9, lean: 0.22, elbow: 1.3, ...o }), bob: 0.03 * Math.cos(2 * phase * TAU) }); /** 常用静态姿态。 */ rig.poses = { stand: { armR: 0.08, armL: -0.08, foreR: 0.1, foreL: 0.1 }, cheer: { armR: 2.3, armL: -2.3, foreR: 0.25, foreL: -0.25, head: -0.1 }, wave: { armR: 2.4, foreR: 0.7, armL: -0.1 }, crouch: { spine: 0.35, thighR: 0.9, shinR: -1.7, thighL: 0.8, shinL: -1.6, armR: -0.6, armL: -0.8, foreR: 0.4, foreL: 0.4 }, leap: { spine: 0.3, thighR: 1.2, shinR: -0.5, thighL: -0.9, shinL: -0.9, armR: 2.2, armL: -1.2, foreR: 0.2, foreL: 0.3 }, sit: { thighR: 1.5, shinR: -1.5, thighL: 1.4, shinL: -1.4, armR: 0.5, armL: 0.3, foreR: 0.6, foreL: 0.6 }, think: { armR: 0.9, foreR: 2.2, head: 0.12, armL: 0.2, foreL: 1.2 }, }; /** 两段骨骼反向运动学：肩在 (ax, ay)，手要到 (tx, ty)，上臂长 l1、前臂长 l2。返回肘的位置。

| 参数 | 类型 | 说明 |
|---|---|---|
| `bend` | `number` | 肘弯向哪一侧（1 或 -1） |

返回：`number[]` [ex, ey]

### `rig.capsule(ctx, b, w0, w1, fill, o = {})`

锥形肢体：从 (x0, y0) 到 (x1, y1) 的圆头胶囊，两端宽度可不同。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `b` | `{x0:number,y0:number,x1:number,y1:number}` |  |
| `w0` | `number` |  |
| `w1` | `number` |  |
| `fill` | `string` |  |
| `[o]` | `{stroke?:string, line?:number}` |  |

### `rig.hose(ctx, p0, p1, p2, o)`

软管肢体：一条经过"关节"的光滑粗线（没有硬折角），可带描边。p0 起点、p1 关节、p2 终点。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `p0` | `number[]` |  |
| `p1` | `number[]` |  |
| `p2` | `number[]` |  |
| `o` | `{width:number, color:string, outline?:string, line?:number}` |  |
