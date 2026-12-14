# wukong-animation · 代码七十二变

> 讲一个故事，助手帮你拍成一支动画短片。
> 每一帧画面都由代码"画"出来，不用任何 AI 视频生成模型。

<!-- progress -->
**已修成 72 / 72 变 · 扩展 68 / 68**
<!-- /progress -->

## 目录

- [它能帮你做什么](#它能帮你做什么)
- [开始之前，你需要准备](#开始之前你需要准备)
- [安装](#安装)
- [拍你的第一支片](#拍你的第一支片)
- [140 种风格](#140-种风格)
- [常用命令](#常用命令)
- [常见问题](#常见问题)
- [致谢](#致谢)
- [许可](#许可)
- [开发者与贡献者](#开发者与贡献者)

## 它能帮你做什么

你只需要用一句话说出想拍什么，比如"一个关于秋天离别的水墨短片，20 秒"。
助手会像一位导演一样，陪你从构思一路做到成片：

- **出方案**：根据你的故事推荐几套画风，你挑一套；
- **写脚本、画分镜**：先给你看文字脚本和分镜，你满意了再往下做；
- **制作人声**：接入你自己录的旁白或对白，核对台词并试听确认，再规划镜头；
- **出成片**：输出 MP4 视频（也可以导出 GIF）。
- **集中审阅**：本地工作台按阶段预览交付物、定位批注、切换历史版本，回到对话签批；支持从对话集中处理返修意见，见[工作台说明](docs/WORKBENCH.md)。

每到关键环节，Claude 都会**停下来请你过目**，你说"可以"才继续；不满意就直接说哪里要改。

## 开始之前，你需要准备

1. **桌面执行环境**：Claude Code、Codex，或支持本地插件和本地执行的 ChatGPT 桌面环境。需要能运行终端命令、读写所选工程目录；ChatGPT 网页 / 手机端不在本次支持范围内。
2. **Node.js 20 或更高版本**：[nodejs.org](https://nodejs.org/) 下载安装即可。
3. **ffmpeg**（用于生成视频和处理声音），在终端里运行对应命令安装：

| 系统 | 安装命令 |
|---|---|
| macOS | `brew install ffmpeg` |
| Windows | `winget install ffmpeg` |
| Ubuntu | `sudo apt install ffmpeg` |

下面几样不装也能用，装了体验更好：

| 工具 | 有什么用 | 安装方式 |
|---|---|---|
| git | 每次你确认一个环节，都会自动存一个版本，改坏了可以随时退回 | [git-scm.com](https://git-scm.com/) |
| fonttools | 让中文字体文件更小，渲染更快 | `pip install fonttools brotli` |
| whisper.cpp 与多语言模型 | 在本机定位用户录音中的台词；可手工补时间点 | [本地语音准备](plugin/skills/director/references/LOCAL-SPEECH.md) |

> 不确定装好了没有？装完插件后，对 Codex / ChatGPT 说「用 wukong-animation 检查并配置环境」；Claude Code 运行 `/wukong-animation:setup`。它会逐项检查，并告诉你还缺什么、怎么装。

## 安装

### Codex / ChatGPT 桌面本地环境

插件包含通用 Agent Plugins 清单、Codex 兼容清单和 `film`、`setup`、`styles` 技能。ChatGPT 桌面端需要使用能访问本地终端与文件的执行环境；安装插件不会自动赋予本地执行能力。

在终端运行：

```bash
codex plugin marketplace add wukongnotnull/wukong-animation
codex plugin add wukong-animation@wukong-animation
```

第一行添加来源，第二行安装并启用插件；需要提供 `codex plugin` 命令的 Codex 版本。也可在桌面端的插件目录中选择 `wukong-animation` 来源，安装并启用同名插件。安装后打开新聊天；若桌面端还没发现本地来源，重启应用后再检查。

改动尚未发布时，从一份包含本次改动的**干净副本**试装，把第一行换成 `codex plugin marketplace add /绝对路径/wukong-animation`；不要直接从含示范片成片与本机依赖的开发目录安装。干净副本的准备方式见 [贡献指南](docs/CONTRIBUTING.md#桌面插件本地试装)。

安装后先选择插件的「设置」入口，或发消息：

```text
用 wukong-animation 检查并配置本地制作环境
```

设置成功后，选择作品要保存的工程目录，再说：

```text
用 wukong-animation 拍一支关于秋天离别的水墨短片，20 秒
```

浏览画风可以说「用 wukong-animation 推荐适合产品发布的动画风格」；继续制作可以说「用 wukong-animation 继续这个目录里的片子」。这些入口通过 skills 提供，不依赖 Claude 的斜杠命令。

### Claude Code

打开 Claude Code，依次输入下面三行（每行回车一次）：

```
/plugin marketplace add wukongnotnull/wukong-animation
/plugin install wukong-animation@wukong-animation
/wukong-animation:setup
```

- 第 1 行：添加插件来源；
- 第 2 行：安装插件；
- 第 3 行：下载渲染需要的浏览器内核和依赖包（放在 `~/.wukong-animation/` 里，以后升级插件不用重新下载）。

第一次运行 `setup` 需要下载一些文件（依赖包约 230 MB，另有浏览器内核），请耐心等它完成。

### 其他 Agent 工具

Cursor、Copilot、Gemini CLI、OpenCode、Roo Code 等工具使用同一份完整技能包，引擎和风格随包安装。下载 [v0.31.1 发布包](https://github.com/wukongnotnull/wukong-animation/releases/tag/v0.31.1) 里的 `wukong-animation-agent-skills-v0.31.1.zip` 和 `SHA256SUMS`。Antigravity 可运行 `agy plugin install https://github.com/wukongnotnull/wukong-animation` 安装原生插件；Devin 运行 `devin plugins install wukongnotnull/wukong-animation#plugin`；Factory Droid 先 `droid plugin marketplace add wukongnotnull/wukong-animation`，再 `droid plugin install wukong-animation@wukong-animation`。安装、更新、卸载及逐平台验证边界见 [Agent 安装指南](docs/agent-installation.md)。

## 拍你的第一支片

在 Claude Code 里输入：

```
/wukong-animation:film 一个关于秋天离别的水墨短片，20 秒
```

后面的话换成你自己的故事就行。没想好也可以只输入 `/wukong-animation:film`，助手会先问你想拍什么。

### 整个过程是什么样的

制作分为 11 道工序，最多 10 个审片节点；调整画幅与剪映草稿按需要执行。

| 工序 | 交付物 | 你要检查什么 |
|---|---|---|
| 1 · 制作准备 | 环境检查结果 | 确认本机可以制作 |
| 2 · 确定简报 | 方案简报 | 用途、内容、画幅、时长与美术方向 |
| 3 · 编写剧本 | 剧本 | 内容与表达 |
| 4 · 制作人声 | 人声录音与定位结果 | 试听完整录音、核对稿件与句段时间 |
| 5 · 制作配乐 | 配乐与节奏标注 | 试听配乐，核对节拍、段落和重音点 |
| 6 · 规划镜头 | 分镜稿 | 镜头安排与节奏 |
| 7 · 预览局部分镜 | 局部分镜样片 | 代表镜头的画风、动作与人声同步 |
| 8 · 制作小样 | 小样视频 | 完整画面、动画、声音和剪辑节奏 |
| 9 · 制作成片 | 成片视频，有人声时附备用 SRT | 最终画质、声音与字幕同步 |
| 10 · 调整画幅 | 横屏成片／竖屏成片 | 另一画幅的构图与主版不变检查 |
| 11 · 导出剪映草稿 | 剪映草稿，有人声时附 SRT | 在剪映中打开，检查分轨、素材和字幕同步 |

人声先独立试听签批，再按真实录音规划镜头；分镜图按需在制作小样时绘制，配乐、音效、环境声、完整混音与剪辑在小样环节完成。工作台用于预览、批注和审阅。

需要你选择或签批的地方，助手会使用当前宿主支持的选择卡片；工具不可用时会列出文字选项，等你明确回复。想说得更具体，可以直接补充意见。在任何一个节点，你都可以直接说出修改意见，比如"第二个镜头再慢一点""山的颜色淡一些"，助手会改好再给你看。

### 成片在哪里

作品默认保存在当前目录下的 `films/<片名>/`。成片在 `成片/`（如 `成片/春晓-16x9.mp4`），小样及检查结果位于 `review/` 的小样、QC 等子目录，助手会提供可点击的文件链接。工作台可以集中查看方案简报、剧本、分镜稿、小样与成片。

### 用户录音与本地台词定位

支持整段或多段用户录音。第 4 道先检查录音、核对稿件，在本机定位句段并默认生成词表，试听签批后再规划镜头。词表待确认不阻塞人声通过，但不可被镜头引用。无任何人声且明确 none 时自动跳过；缺少需要的录音时暂停。声稿冲突由你选择重录或修改剧本并重新确认；画面按完整录音实长编排，不裁切、不变速，超过已批片长限制由你决定。详见 [本地语音准备](plugin/skills/director/references/LOCAL-SPEECH.md)。

导出剪映草稿时，已定位的台词会写入草稿目录中的 `subtitles.srt`，并自动导入为一条可编辑的「字幕」轨。

### 做到一半关掉了怎么办

新流程项目可以继续制作。下次在**同一个目录**里说「用 wukong-animation 继续制作」（Claude Code 也可输入 `/wukong-animation:film`），助手会发现在制的片子，问你是接着做还是新开一支。

旧 flow 9 及更早项目只读留档，原文件、成片与审阅记录保留。继续原片需要另行迁移，本次不提供迁移能力。需要续作时新建一支片子，复用素材并重新审阅，不自动迁移或继承旧签批。

## 140 种风格

72 变打底，另有 68 种扩展，目前**全部可用**（下表加粗项即已内置风格）。

<!-- gallery -->
| 分类 | 风格（加粗 = 已可用） |
|---|---|
| 东方神韵 | **水墨写意** · **工笔重彩** · **敦煌壁画** · **皮影戏** · **剪纸** · **木版年画** · **青花瓷** · **走马灯** · **书法笔势** · **纸雕灯影** |
| 手绘绘画 | **铅笔速写** · **水彩晕染** · **油画厚涂** · **蜡笔童趣** · **粉笔黑板** · **炭笔素描** · **点彩派** · **浮世绘** · **丝网版画** · **孔版印刷** · **木刻版画** · **铜版雕线** · **刮版长镜头** · **钢笔淡彩** · **彩铅科普** · **视觉笔记** · **平板速写讲解** · **马克笔速写** · **金箔彩绘** |
| 平面排版 | **瑞士国际主义** · **包豪斯几何** · **动态字体** · **构成主义海报** · **孟菲斯** · **极简线条** · **拼贴** · **杂志版式** · **霓虹招牌** · **网点档案** · **波普网点** · **装饰艺术** · **象形图标动画** · **文字闪切** · **剪影律动** |
| 卡通漫画 | **赛璐璐动画** · **Q 版萌系** · **橡皮管卡通** · **漫画分镜** · **小人书连环画** · **表情包贴纸** · **火柴人** · **黏土定格** · **纸偶动画** · **50 年代扁平卡通** · **科幻情景卡通** · **搞笑历史卡通** · **等距绘本** |
| 游戏数字 | **8-bit 像素** · **16-bit RPG** · **等距视角** · **低多边形** · **体素** · **赛博朋克 HUD** · **复古街机 CRT** · **ASCII 代码雨** · **蒸汽波** · **2.5D 像素** · **微游戏快闪** · **节奏综艺** · **CRT 字符终端** · **1-bit 点阵** |
| 电影年代 | **黑白默片** · **70 年代胶片** · **黑色电影** · **90 年代港片霓虹** · **西部宽银幕** · **老新闻片** · **武侠片** · **科幻片头** · **公路片** · **谍战片头** · **后室录像带** · **胶片直刻** · **双重曝光** · **城市交响曲** · **构成主义蒙太奇** · **暗调纪录** |
| 材质 3D | **玻璃折射** · **液态金属** · **毛毡** · **折纸** · **粒子** · **流体** · **光线行进抽象** · **晶体宝石** · **积木** · **彩色玻璃窗** · **电路板** · **萤火光点** · **流场风线** · **示波器数学** · **纸片立体书** · **移轴微缩** · **实体数据** · **激光点云** · **显微镜** · **安检 X 光** · **热成像** · **白模** |
| 信息叙事 | **数据可视化** · **产品发布** · **科普讲解** · **地图路线** · **时间线** · **白板讲解** · **发布会 Keynote** · **纪录片字幕** · **竖屏短视频** · **工程蓝图** · **扁平尺度漫游** · **等距信息图** · **爆炸拆解** · **线稿剖面** · **分色机械图解** · **说明书插画** · **笔式绘图仪** · **流水线图解** · **像素小人录屏** · **桌面卡片穿梭** · **表格动画** · **字幕新闻** · **倒计时分屏** · **视觉调查** · **体育战术板** · **电视新闻包装** · **档案灯箱** · **案情板** · **画中画模拟** · **卫星简报** · **地铁线路图** |

示范片视频在[产品落地页](https://waytoai.cn/wukong-animation)在线播放，点下面的图直接看对应风格。

<table>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-gongbi"><img src="docs/gallery/gongbi.jpg" width="400" alt="工笔重彩"></a><br>工笔重彩</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-dunhuang"><img src="docs/gallery/dunhuang.jpg" width="400" alt="敦煌壁画"></a><br>敦煌壁画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-shadow-puppet"><img src="docs/gallery/shadow-puppet.jpg" width="400" alt="皮影戏"></a><br>皮影戏</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-paper-cut"><img src="docs/gallery/paper-cut.jpg" width="400" alt="剪纸"></a><br>剪纸</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-nianhua"><img src="docs/gallery/nianhua.jpg" width="400" alt="木版年画"></a><br>木版年画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-blue-white"><img src="docs/gallery/blue-white.jpg" width="400" alt="青花瓷"></a><br>青花瓷</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-zoumadeng"><img src="docs/gallery/zoumadeng.jpg" width="400" alt="走马灯"></a><br>走马灯</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-calligraphy"><img src="docs/gallery/calligraphy.jpg" width="400" alt="书法笔势"></a><br>书法笔势</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-pencil-sketch"><img src="docs/gallery/pencil-sketch.jpg" width="400" alt="铅笔速写"></a><br>铅笔速写</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-watercolor"><img src="docs/gallery/watercolor.jpg" width="400" alt="水彩晕染"></a><br>水彩晕染</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-impasto"><img src="docs/gallery/impasto.jpg" width="400" alt="油画厚涂"></a><br>油画厚涂</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-crayon"><img src="docs/gallery/crayon.jpg" width="400" alt="蜡笔童趣"></a><br>蜡笔童趣</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-chalkboard"><img src="docs/gallery/chalkboard.jpg" width="400" alt="粉笔黑板"></a><br>粉笔黑板</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-charcoal"><img src="docs/gallery/charcoal.jpg" width="400" alt="炭笔素描"></a><br>炭笔素描</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-pointillism"><img src="docs/gallery/pointillism.jpg" width="400" alt="点彩派"></a><br>点彩派</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-ukiyo-e"><img src="docs/gallery/ukiyo-e.jpg" width="400" alt="浮世绘"></a><br>浮世绘</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-screen-print"><img src="docs/gallery/screen-print.jpg" width="400" alt="丝网版画"></a><br>丝网版画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-swiss"><img src="docs/gallery/swiss.jpg" width="400" alt="瑞士国际主义"></a><br>瑞士国际主义</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-bauhaus"><img src="docs/gallery/bauhaus.jpg" width="400" alt="包豪斯几何"></a><br>包豪斯几何</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-kinetic-type"><img src="docs/gallery/kinetic-type.jpg" width="400" alt="动态字体"></a><br>动态字体</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-constructivism"><img src="docs/gallery/constructivism.jpg" width="400" alt="构成主义海报"></a><br>构成主义海报</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-memphis"><img src="docs/gallery/memphis.jpg" width="400" alt="孟菲斯"></a><br>孟菲斯</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-minimal-line"><img src="docs/gallery/minimal-line.jpg" width="400" alt="极简线条"></a><br>极简线条</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-collage"><img src="docs/gallery/collage.jpg" width="400" alt="拼贴"></a><br>拼贴</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-magazine"><img src="docs/gallery/magazine.jpg" width="400" alt="杂志版式"></a><br>杂志版式</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-neon-sign"><img src="docs/gallery/neon-sign.jpg" width="400" alt="霓虹招牌"></a><br>霓虹招牌</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-cel"><img src="docs/gallery/cel.jpg" width="400" alt="赛璐璐动画"></a><br>赛璐璐动画</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-chibi"><img src="docs/gallery/chibi.jpg" width="400" alt="Q 版萌系"></a><br>Q 版萌系</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-rubber-hose"><img src="docs/gallery/rubber-hose.jpg" width="400" alt="橡皮管卡通"></a><br>橡皮管卡通</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-comic-panels"><img src="docs/gallery/comic-panels.jpg" width="400" alt="漫画分镜"></a><br>漫画分镜</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-lianhuanhua"><img src="docs/gallery/lianhuanhua.jpg" width="400" alt="小人书连环画"></a><br>小人书连环画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-sticker"><img src="docs/gallery/sticker.jpg" width="400" alt="表情包贴纸"></a><br>表情包贴纸</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-stick-figure"><img src="docs/gallery/stick-figure.jpg" width="400" alt="火柴人"></a><br>火柴人</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-claymation"><img src="docs/gallery/claymation.jpg" width="400" alt="黏土定格"></a><br>黏土定格</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-paper-puppet"><img src="docs/gallery/paper-puppet.jpg" width="400" alt="纸偶动画"></a><br>纸偶动画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-8bit"><img src="docs/gallery/8bit.jpg" width="400" alt="8-bit 像素"></a><br>8-bit 像素</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-16bit-rpg"><img src="docs/gallery/16bit-rpg.jpg" width="400" alt="16-bit RPG"></a><br>16-bit RPG</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-isometric"><img src="docs/gallery/isometric.jpg" width="400" alt="等距视角"></a><br>等距视角</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-low-poly"><img src="docs/gallery/low-poly.jpg" width="400" alt="低多边形"></a><br>低多边形</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-voxel"><img src="docs/gallery/voxel.jpg" width="400" alt="体素"></a><br>体素</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-cyber-hud"><img src="docs/gallery/cyber-hud.jpg" width="400" alt="赛博朋克 HUD"></a><br>赛博朋克 HUD</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-arcade-crt"><img src="docs/gallery/arcade-crt.jpg" width="400" alt="复古街机 CRT"></a><br>复古街机 CRT</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-ascii-rain"><img src="docs/gallery/ascii-rain.jpg" width="400" alt="ASCII 代码雨"></a><br>ASCII 代码雨</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-vaporwave"><img src="docs/gallery/vaporwave.jpg" width="400" alt="蒸汽波"></a><br>蒸汽波</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-silent-film"><img src="docs/gallery/silent-film.jpg" width="400" alt="黑白默片"></a><br>黑白默片</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-film-70s"><img src="docs/gallery/film-70s.jpg" width="400" alt="70 年代胶片"></a><br>70 年代胶片</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-noir"><img src="docs/gallery/noir.jpg" width="400" alt="黑色电影"></a><br>黑色电影</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-hk-neon"><img src="docs/gallery/hk-neon.jpg" width="400" alt="90 年代港片霓虹"></a><br>90 年代港片霓虹</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-western"><img src="docs/gallery/western.jpg" width="400" alt="西部宽银幕"></a><br>西部宽银幕</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-newsreel"><img src="docs/gallery/newsreel.jpg" width="400" alt="老新闻片"></a><br>老新闻片</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-wuxia"><img src="docs/gallery/wuxia.jpg" width="400" alt="武侠片"></a><br>武侠片</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-scifi-title"><img src="docs/gallery/scifi-title.jpg" width="400" alt="科幻片头"></a><br>科幻片头</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-road-movie"><img src="docs/gallery/road-movie.jpg" width="400" alt="公路片"></a><br>公路片</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-glass"><img src="docs/gallery/glass.jpg" width="400" alt="玻璃折射"></a><br>玻璃折射</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-liquid-metal"><img src="docs/gallery/liquid-metal.jpg" width="400" alt="液态金属"></a><br>液态金属</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-felt"><img src="docs/gallery/felt.jpg" width="400" alt="毛毡"></a><br>毛毡</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-origami"><img src="docs/gallery/origami.jpg" width="400" alt="折纸"></a><br>折纸</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-particles"><img src="docs/gallery/particles.jpg" width="400" alt="粒子"></a><br>粒子</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-fluid"><img src="docs/gallery/fluid.jpg" width="400" alt="流体"></a><br>流体</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-raymarch"><img src="docs/gallery/raymarch.jpg" width="400" alt="光线行进抽象"></a><br>光线行进抽象</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-crystal"><img src="docs/gallery/crystal.jpg" width="400" alt="晶体宝石"></a><br>晶体宝石</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-bricks"><img src="docs/gallery/bricks.jpg" width="400" alt="积木"></a><br>积木</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-data-viz"><img src="docs/gallery/data-viz.jpg" width="400" alt="数据可视化"></a><br>数据可视化</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-product-launch"><img src="docs/gallery/product-launch.jpg" width="400" alt="产品发布"></a><br>产品发布</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-explainer"><img src="docs/gallery/explainer.jpg" width="400" alt="科普讲解"></a><br>科普讲解</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-map-route"><img src="docs/gallery/map-route.jpg" width="400" alt="地图路线"></a><br>地图路线</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-timeline"><img src="docs/gallery/timeline.jpg" width="400" alt="时间线"></a><br>时间线</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-whiteboard"><img src="docs/gallery/whiteboard.jpg" width="400" alt="白板讲解"></a><br>白板讲解</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-doc-subtitle"><img src="docs/gallery/doc-subtitle.jpg" width="400" alt="纪录片字幕"></a><br>纪录片字幕</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-vertical-short"><img src="docs/gallery/vertical-short.jpg" width="400" alt="竖屏短视频"></a><br>竖屏短视频</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-blueprint"><img src="docs/gallery/blueprint.jpg" width="400" alt="工程蓝图"></a><br>工程蓝图</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-risograph"><img src="docs/gallery/risograph.jpg" width="400" alt="孔版印刷"></a><br>孔版印刷</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-halftone-dossier"><img src="docs/gallery/halftone-dossier.jpg" width="400" alt="网点档案"></a><br>网点档案</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-woodcut"><img src="docs/gallery/woodcut.jpg" width="400" alt="木刻版画"></a><br>木刻版画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-engraving"><img src="docs/gallery/engraving.jpg" width="400" alt="铜版雕线"></a><br>铜版雕线</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-scratchboard"><img src="docs/gallery/scratchboard.jpg" width="400" alt="刮版长镜头"></a><br>刮版长镜头</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-pop-art"><img src="docs/gallery/pop-art.jpg" width="400" alt="波普网点"></a><br>波普网点</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-art-deco"><img src="docs/gallery/art-deco.jpg" width="400" alt="装饰艺术"></a><br>装饰艺术</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-spy-titles"><img src="docs/gallery/spy-titles.jpg" width="400" alt="谍战片头"></a><br>谍战片头</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-pictogram"><img src="docs/gallery/pictogram.jpg" width="400" alt="象形图标动画"></a><br>象形图标动画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-scale-zoom"><img src="docs/gallery/scale-zoom.jpg" width="400" alt="扁平尺度漫游"></a><br>扁平尺度漫游</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-text-flash"><img src="docs/gallery/text-flash.jpg" width="400" alt="文字闪切"></a><br>文字闪切</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-silhouette-rhythm"><img src="docs/gallery/silhouette-rhythm.jpg" width="400" alt="剪影律动"></a><br>剪影律动</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-iso-infographic"><img src="docs/gallery/iso-infographic.jpg" width="400" alt="等距信息图"></a><br>等距信息图</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-teardown"><img src="docs/gallery/teardown.jpg" width="400" alt="爆炸拆解"></a><br>爆炸拆解</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-cutaway"><img src="docs/gallery/cutaway.jpg" width="400" alt="线稿剖面"></a><br>线稿剖面</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-mechanism"><img src="docs/gallery/mechanism.jpg" width="400" alt="分色机械图解"></a><br>分色机械图解</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-instruction-manual"><img src="docs/gallery/instruction-manual.jpg" width="400" alt="说明书插画"></a><br>说明书插画</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-pen-plotter"><img src="docs/gallery/pen-plotter.jpg" width="400" alt="笔式绘图仪"></a><br>笔式绘图仪</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-assembly-line"><img src="docs/gallery/assembly-line.jpg" width="400" alt="流水线图解"></a><br>流水线图解</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-urban-sketch"><img src="docs/gallery/urban-sketch.jpg" width="400" alt="钢笔淡彩"></a><br>钢笔淡彩</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-colored-pencil"><img src="docs/gallery/colored-pencil.jpg" width="400" alt="彩铅科普"></a><br>彩铅科普</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-sketchnote"><img src="docs/gallery/sketchnote.jpg" width="400" alt="视觉笔记"></a><br>视觉笔记</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-tablet-sketch"><img src="docs/gallery/tablet-sketch.jpg" width="400" alt="平板速写讲解"></a><br>平板速写讲解</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-marker-paper"><img src="docs/gallery/marker-paper.jpg" width="400" alt="马克笔速写"></a><br>马克笔速写</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-stained-glass"><img src="docs/gallery/stained-glass.jpg" width="400" alt="彩色玻璃窗"></a><br>彩色玻璃窗</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-gilded"><img src="docs/gallery/gilded.jpg" width="400" alt="金箔彩绘"></a><br>金箔彩绘</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-paper-lantern"><img src="docs/gallery/paper-lantern.jpg" width="400" alt="纸雕灯影"></a><br>纸雕灯影</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-midcentury-toon"><img src="docs/gallery/midcentury-toon.jpg" width="400" alt="50 年代扁平卡通"></a><br>50 年代扁平卡通</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-scifi-toon"><img src="docs/gallery/scifi-toon.jpg" width="400" alt="科幻情景卡通"></a><br>科幻情景卡通</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-comic-history"><img src="docs/gallery/comic-history.jpg" width="400" alt="搞笑历史卡通"></a><br>搞笑历史卡通</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-hd-2d"><img src="docs/gallery/hd-2d.jpg" width="400" alt="2.5D 像素"></a><br>2.5D 像素</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-microgame"><img src="docs/gallery/microgame.jpg" width="400" alt="微游戏快闪"></a><br>微游戏快闪</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-game-show"><img src="docs/gallery/game-show.jpg" width="400" alt="节奏综艺"></a><br>节奏综艺</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-ascii-crt"><img src="docs/gallery/ascii-crt.jpg" width="400" alt="CRT 字符终端"></a><br>CRT 字符终端</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-backrooms"><img src="docs/gallery/backrooms.jpg" width="400" alt="后室录像带"></a><br>后室录像带</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-scratch-film"><img src="docs/gallery/scratch-film.jpg" width="400" alt="胶片直刻"></a><br>胶片直刻</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-double-exposure"><img src="docs/gallery/double-exposure.jpg" width="400" alt="双重曝光"></a><br>双重曝光</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-mascot-screencast"><img src="docs/gallery/mascot-screencast.jpg" width="400" alt="像素小人录屏"></a><br>像素小人录屏</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-tabletop-flythrough"><img src="docs/gallery/tabletop-flythrough.jpg" width="400" alt="桌面卡片穿梭"></a><br>桌面卡片穿梭</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-spreadsheet"><img src="docs/gallery/spreadsheet.jpg" width="400" alt="表格动画"></a><br>表格动画</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-one-bit-dither"><img src="docs/gallery/one-bit-dither.jpg" width="400" alt="1-bit 点阵"></a><br>1-bit 点阵</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-circuit-board"><img src="docs/gallery/circuit-board.jpg" width="400" alt="电路板"></a><br>电路板</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-firefly"><img src="docs/gallery/firefly.jpg" width="400" alt="萤火光点"></a><br>萤火光点</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-flow-field"><img src="docs/gallery/flow-field.jpg" width="400" alt="流场风线"></a><br>流场风线</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-oscilloscope"><img src="docs/gallery/oscilloscope.jpg" width="400" alt="示波器数学"></a><br>示波器数学</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-paper-popup"><img src="docs/gallery/paper-popup.jpg" width="400" alt="纸片立体书"></a><br>纸片立体书</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-tilt-shift"><img src="docs/gallery/tilt-shift.jpg" width="400" alt="移轴微缩"></a><br>移轴微缩</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-caption-news"><img src="docs/gallery/caption-news.jpg" width="400" alt="字幕新闻"></a><br>字幕新闻</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-countdown"><img src="docs/gallery/countdown.jpg" width="400" alt="倒计时分屏"></a><br>倒计时分屏</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-city-symphony"><img src="docs/gallery/city-symphony.jpg" width="400" alt="城市交响曲"></a><br>城市交响曲</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-visual-investigation"><img src="docs/gallery/visual-investigation.jpg" width="400" alt="视觉调查"></a><br>视觉调查</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-kino-montage"><img src="docs/gallery/kino-montage.jpg" width="400" alt="构成主义蒙太奇"></a><br>构成主义蒙太奇</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-telestrator"><img src="docs/gallery/telestrator.jpg" width="400" alt="体育战术板"></a><br>体育战术板</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-news-package"><img src="docs/gallery/news-package.jpg" width="400" alt="电视新闻包装"></a><br>电视新闻包装</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-archive-lighttable"><img src="docs/gallery/archive-lighttable.jpg" width="400" alt="档案灯箱"></a><br>档案灯箱</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-briefing-board"><img src="docs/gallery/briefing-board.jpg" width="400" alt="案情板"></a><br>案情板</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-data-physical"><img src="docs/gallery/data-physical.jpg" width="400" alt="实体数据"></a><br>实体数据</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-dark-documentary"><img src="docs/gallery/dark-documentary.jpg" width="400" alt="暗调纪录"></a><br>暗调纪录</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-isometric-book"><img src="docs/gallery/isometric-book.jpg" width="400" alt="等距绘本"></a><br>等距绘本</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-lidar-survey"><img src="docs/gallery/lidar-survey.jpg" width="400" alt="激光点云"></a><br>激光点云</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-microscope"><img src="docs/gallery/microscope.jpg" width="400" alt="显微镜"></a><br>显微镜</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-pip-simulation"><img src="docs/gallery/pip-simulation.jpg" width="400" alt="画中画模拟"></a><br>画中画模拟</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-satellite-briefing"><img src="docs/gallery/satellite-briefing.jpg" width="400" alt="卫星简报"></a><br>卫星简报</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-security-xray"><img src="docs/gallery/security-xray.jpg" width="400" alt="安检 X 光"></a><br>安检 X 光</td></tr>
<tr><td align="center"><a href="https://waytoai.cn/wukong-animation#style-thermal-camera"><img src="docs/gallery/thermal-camera.jpg" width="400" alt="热成像"></a><br>热成像</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-transit-map"><img src="docs/gallery/transit-map.jpg" width="400" alt="地铁线路图"></a><br>地铁线路图</td><td align="center"><a href="https://waytoai.cn/wukong-animation#style-white-model"><img src="docs/gallery/white-model.jpg" width="400" alt="白模"></a><br>白模</td></tr>
</table>
<!-- /gallery -->

想看每种风格适合拍什么，可以说「用 wukong-animation 查看动画风格，推荐适合古诗的画风」；Claude Code 也可输入 `/wukong-animation:styles 古诗`。

库里没有你想要的风格？直接跟助手说"帮我新建一个风格"，它会引导你做一个属于自己的风格，以后可以反复使用。

## 常用命令

下表是 Claude Code 命令。Codex / ChatGPT 桌面端直接描述相同需求，分别使用插件的 `film`、`styles`、`setup` 技能。

| 命令 | 作用 |
|---|---|
| `/wukong-animation:film [故事]` | 开拍一支新片，或继续在制的片子 |
| `/wukong-animation:styles [关键词]` | 查看所有风格，或按关键词推荐 |
| `/wukong-animation:setup` | 安装 / 检查运行环境 |

## 常见问题

**需要会写代码吗？**
不需要。代码由助手来写，你只负责讲故事和提意见。

**会用到 AI 视频生成吗？**
不会。所有画面都是代码一帧一帧绘制的，所以同一份工程每次渲染出来的结果完全一样，改一个镜头也只需要重新渲染那一个镜头。

**修改一镜也要整片重渲吗？**
日常先看静帧或局部小样，完整预览和终稿在你明确要求时生成。小样最多 960 长边、15fps，默认低并发；终稿保持原定画质。未改镜头和已验证的相同片段会复用，每镜保留最新小样与高清缓存。需要空间时告诉助手清理：`wka status` 列出各目录占用，`wka clean --deep` 先列清单、确认后才删可再生内容；不要自行删除整个 `.cache` 或 `.wka`。

**字体下载失败怎么办？**
字体会自动从 GitHub 或 jsDelivr 下载。如果两个都连不上，可以设置环境变量 `WKA_FONT_MIRROR`，指向一个与 [google/fonts](https://github.com/google/fonts) 目录结构相同的镜像地址。

**想要竖屏视频？**
在开拍时告诉助手"做成竖屏（9:16）"即可。

**做出来的片子版权归谁？**
归你。

## 致谢

wukong-animation 的每一帧画面与每一段声音都由代码在本机生成，但它们离不开下面这些优秀的开源项目与公开内容，在此向各项目的作者和维护者致谢。

### 运行时依赖

| 项目 | 用途 | 许可 |
|---|---|---|
| [Playwright](https://playwright.dev/) | 驱动浏览器内核逐帧渲染画面 | Apache-2.0 |
| [Remotion](https://www.remotion.dev/) | remotion 渲染管线（发布会 Keynote 等风格） | 见「许可」一节 |
| [React](https://react.dev/) | remotion 管线的组件运行时 | MIT |
| [Three.js](https://threejs.org/) | three 工具包的 3D 渲染 | MIT |
| [D3.js](https://d3js.org/) | d3 工具包的数据驱动图形 | ISC |

### 外部工具

| 项目 | 用途 | 许可 |
|---|---|---|
| [ffmpeg](https://ffmpeg.org/) | 视频合成与声音处理（必需） | LGPL / GPL |
| [git](https://git-scm.com/) | 审片节点的版本快照（可选） | GPL-2.0 |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) 与 Whisper 多语言模型 | 在本机定位用户录音中的台词（可选） | MIT |
| [fonttools](https://github.com/fonttools/fonttools) 与 [brotli](https://github.com/google/brotli) | 中文字体子集化（可选） | MIT |
| [pyJianYingDraft](https://github.com/GuanYixuan/pyJianYingDraft) | 导出剪映草稿（可选） | Apache-2.0 |

### 参考与移植来源

- **`wk-motion-graphics`**（作者私有仓库 `wukong-self-media` 中的早期 skill，本项目的实践前身）：发布会 Keynote 风格（第 70 变）的视觉组件与规范、铺底音乐合成（`plugin/engine/audio/synth.mjs`）、人声闪避（`audio/duck.mjs`）、音效听感审计（`audio/audit.mjs`），以及 18 个语义化录音音效的清单与电平，均迁移自该项目；中英双语字幕与剧本审稿的做法也源自它。
- **[lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)**（Lemomo 的代码制片风格库）：扩展风格（第 73–140 变）的**选题与方向**参考自其 99 种风格清单。按其许可边界只借选题——本项目的规范文字、配色、积木代码与示范片全部原创，未复制其文档或素材（其 STYLE.md 等文档为 CC BY-NC 4.0）。
- **[Mixkit](https://mixkit.co/)**：发布会 Keynote 风格的 18 个录音音效来自 Mixkit 免版税音效库（Mixkit Sound Effects Free License：可商用、无需署名；文件本身不可再分发，所以插件只带清单，音频按需下载到本机缓存）。
- **[vercel-labs/skills](https://github.com/vercel-labs/skills)**：多 Agent 工具适配时的技能目录约定参考。
- **[OpenAI Agent Plugins 文档](https://developers.openai.com/plugins/build/plugins)**：插件清单与打包格式依据。
- **[WhisperX](https://github.com/m-bain/whisperX)**：本地台词定位方案调研时参考过其资料；最终采用 whisper.cpp 路线。
- **[Manim](https://www.manim.community/)**：规划中第三条渲染管线的参考对象，尚未启用。
- **[google/fonts](https://github.com/google/fonts)**：内置字体来源，见下方「字体」一节。

### 字体

片中文字按需从 [google/fonts](https://github.com/google/fonts) 下载，经 GitHub 与 [jsDelivr](https://www.jsdelivr.com/) 分发，全部为 SIL Open Font License 1.1：

Ma Shan Zheng · Zhi Mang Xing · Long Cang · Liu Jian Mao Cao · ZCOOL XiaoWei · Noto Sans SC · Inter · JetBrains Mono

### 风格灵感

风格库的名称与美术取向致敬了中外艺术与设计史上的流派和工艺——水墨、敦煌壁画、皮影戏、剪纸、木版年画、青花瓷、浮世绘、包豪斯、构成主义、孟菲斯、瑞士国际主义、装饰艺术、黑色电影、城市交响曲等。所有画面均由代码重新绘制，未复制任何具体作品。

## 许可

- 代码与文档：MIT
- 示范片、风格帧：CC BY 4.0（见 `LICENSE-MEDIA`）
- 你用 wukong-animation 做的片子归你所有
- 发布会 Keynote 等用 remotion 管线渲染的风格依赖 [Remotion](https://www.remotion.dev/license)：个人和不超过 3 人的公司免费，更大的公司需要向 Remotion 购买公司授权

## 开发者与贡献者

想了解实现原理或参与贡献：

- 架构说明：[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- 完整制作流程（11 道工序）：[plugin/skills/director/SKILL.md](plugin/skills/director/SKILL.md)
- 贡献新风格：[docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)
