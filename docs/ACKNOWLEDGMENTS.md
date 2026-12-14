# 致谢

画面与声音都由代码在本机生成，但离不开以下开源项目与公开内容，在此向各项目的作者和维护者致谢。

## 运行时依赖

| 项目 | 用途 | 许可 |
|---|---|---|
| [Playwright](https://playwright.dev/) | 驱动浏览器内核逐帧渲染画面 | Apache-2.0 |
| [Remotion](https://www.remotion.dev/) | remotion 渲染管线（发布会 Keynote 等风格） | [Remotion License](https://www.remotion.dev/license)：个人和不超过 3 人的公司免费，更大的公司需购买公司授权 |
| [React](https://react.dev/) | remotion 管线的组件运行时 | MIT |
| [Three.js](https://threejs.org/) | three 工具包的 3D 渲染 | MIT |
| [D3.js](https://d3js.org/) | d3 工具包的数据驱动图形 | ISC |

## 外部工具

| 项目 | 用途 | 许可 |
|---|---|---|
| [ffmpeg](https://ffmpeg.org/) | 视频合成与声音处理（必需） | LGPL / GPL |
| [git](https://git-scm.com/) | 审片节点的版本快照（可选） | GPL-2.0 |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) 与 Whisper 多语言模型 | 在本机定位用户录音中的台词（可选） | MIT |
| [fonttools](https://github.com/fonttools/fonttools) 与 [brotli](https://github.com/google/brotli) | 中文字体子集化（可选） | MIT |
| [pyJianYingDraft](https://github.com/GuanYixuan/pyJianYingDraft) | 导出剪映草稿（可选） | Apache-2.0 |

## 参考与移植来源

- **`wk-motion-graphics`**（作者私有仓库 `wukong-self-media` 中的早期 skill，本项目的实践前身）：发布会 Keynote 风格的视觉组件与规范、铺底音乐合成（`plugin/engine/audio/synth.mjs`）、人声闪避（`audio/duck.mjs`）、音效听感审计（`audio/audit.mjs`），以及 18 个语义化录音音效的清单与电平，均迁移自该项目；中英双语字幕与剧本审稿的做法也源自它。
- **[lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)**（Lemomo 的代码制片风格库）：68 种扩展风格的**选题与方向**参考自其 99 种风格清单。按其许可边界只借选题——本项目的规范文字、配色、积木代码与示范片全部原创，未复制其文档或素材（其 STYLE.md 等文档为 CC BY-NC 4.0）。
- **[Mixkit](https://mixkit.co/)**：发布会 Keynote 风格的 18 个录音音效来自 Mixkit 免版税音效库（Mixkit Sound Effects Free License：可商用、无需署名；文件本身不可再分发，所以插件只带清单，音频按需下载到本机缓存）。
- **[vercel-labs/skills](https://github.com/vercel-labs/skills)**：多 Agent 工具适配时的技能目录约定参考。
- **[OpenAI Agent Plugins 文档](https://developers.openai.com/plugins/build/plugins)**：插件清单与打包格式依据。
- **[WhisperX](https://github.com/m-bain/whisperX)**：本地台词定位方案调研时参考过其资料；最终采用 whisper.cpp 路线。
- **[Manim](https://www.manim.community/)**：规划中第三条渲染管线的参考对象，尚未启用。
- **[google/fonts](https://github.com/google/fonts)**：内置字体来源，见下方「字体」一节。

## 字体

片中文字按需从 [google/fonts](https://github.com/google/fonts) 下载，经 GitHub 与 [jsDelivr](https://www.jsdelivr.com/) 分发，全部为 SIL Open Font License 1.1：

Ma Shan Zheng · Zhi Mang Xing · Long Cang · Liu Jian Mao Cao · ZCOOL XiaoWei · Noto Sans SC · Inter · JetBrains Mono

## 风格灵感

风格库的名称与美术取向致敬了中外艺术与设计史上的流派和工艺——水墨、敦煌壁画、皮影戏、剪纸、木版年画、青花瓷、浮世绘、包豪斯、构成主义、孟菲斯、瑞士国际主义、装饰艺术、黑色电影、城市交响曲等。所有画面均由代码重新绘制，未复制任何具体作品。
