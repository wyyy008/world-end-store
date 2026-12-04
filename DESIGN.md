# 《世界尽头的便利店》界面设计规则

2026 年 11 月 30 日 · 浏览器版

## 画面在这一刻该让玩家做什么

| 状态 | 第一视线 | 留在手边的操作 |
| --- | --- | --- |
| 探索 | 店内场景和当前能操作的物件 | 场景热点、返回、线索册、一个当前调查方向 |
| 接待 | 顾客的神情、动作和正在说的话 | 眼前相关的对话或商品操作 |
| 收银 | 商品、收银屏及处理结果 | 当前一步的扫码、收款、找零或寄存决定 |
| 调查 | 手中的小票、伞柄、站牌或监控画面 | 打开、对照、放回。可读证据优先于旧的进度清单 |
| 第三次门铃 | 门、雨声和店内变化 | 与这一幕有关的操作 |

## 布局与操作

- 场景内的物件承担交互。在全景点柜台上的线索册，在近景从工具栏取用。行动发生的位置与图上物件对齐；场景缩放与裁切时一并核对热点坐标。
- 一项任务只保留一个当前方向。任务提示和物证分开，提示只在需要时展开。保留即时状态、错误反馈和可完成的后续步骤。
- 线索打开后，宽屏保留原场景用于对照；窄屏把纸面正文放在画面下方。关闭后恢复到原热点，键盘可用 Escape 关闭。
- 保持雨窗的冷色、室内的暖光和读物的纸色。纸色用于可检查的物件；外围界面压低亮度，文字始终保持足够对比。
- 雨夜标题用六点灯的营业牌表示开店或续玩。收银用热敏纸记账，扫码和找零留在台面附近。线索册保留证据的来源，监控显示机位和时码，店门照片保留纸面记录。两图使用同一取景位置。
- 交易的金额、证据和人物反应对应实际选择。保留 V7 寄存交易对现金、伞的位置与打烊留物的差异。读线索、看场景和等待提示不扣营业格。
- 常用操作立即有可辨认的响应。可用按压、短亮、扫声或位置变化。频繁动效以约 100–180ms 为参考，只改变需要改变的属性；切场或放大可按叙事节奏取值。尊重系统和游戏的减少动态设置。
- 主要触控区至少 44×44 CSS 像素，热点有可发现的名称和键盘焦点。触摸不依赖悬停。检查 320px 竖屏的触达、遮挡和换行，另看桌面进入调查后的画面。
- `SceneManager` 负责场景和交互展示，现有交易状态负责经济、剧情和自动存档。用浏览器确认真实操作造成的状态，再检查截图。测试预览使用独立存档入口。

## 参考游戏与可借鉴的规则

- **Coffee Talk** 的顾客和当句对白占主要位置，冲泡阶段才展开具体工具。便利店接待场景按相同的优先级组织信息。 [开发者介绍](https://www.togeproductions.com/project/coffee-talk/) · [实机截图](https://store.steampowered.com/app/914800/Coffee_Talk/)
- **Strange Horticulture** 通过桌面的书、纸条和物证完成对照。便利店采用柜台线索册和可并看证据的纸面，小屏改为上下排列。 [发行方介绍](https://www.iceberg-games.com/games/strange-horticulture-2/) · [实机截图](https://store.steampowered.com/app/1574580/Strange_Horticulture/)
- **VA-11 Hall-A** 用制作和出品影响客人的反应，工作区有稳定的位置。便利店使用已经存在的扫码、寄存和交还来承载人物选择。 [开发者媒体资料](https://sukeban.moe/press/sheet.php?p=Cyberpunk_Bartender_Action+VA-11+HALL-A) · [作者问答](https://sukeban.moe/index.php/2025/06/18/sukeban-visions-qanda-revisited/)
- **The Red Strings Club** 的调酒和人物反应围绕眼前动作切换构图。便利店只给小票、伞柄和录像这些需要近读的对象单独切焦点。 [开发者媒体资料](https://www.deconstructeam.com/press/sheet.php?p=the-red-strings-club) · [实机截图](https://store.steampowered.com/app/589780/The_Red_Strings_Club/)

参考资料用于归纳交互原则。原型使用本项目的店内、货架、收银台、监控室和站牌原画。

## 技能审查与取舍

项目已有 `convenience-visual-director`、`convenience-interaction`、`convenience-qa`。本机已有 Emil 系列的界面、动效和移动端规则。以下使用固定版本读取源码，将适用原则写入现有三个专属技能。

| 仓库 | 许可证与维护 | 查看内容、安装副作用与采用范围 |
| --- | --- | --- |
| OpenAI Game Studio | `981b02c` 的 0.1.2 插件清单声明 MIT；固定快照在插件目录和仓库根未附独立许可文本。上游 2026-11-19 更新，插件目录最近一次更改为 2026-06-09（香港日期）。 | `game-ui-frontend` 的单焦点和轻界面，`game-playtest` 的真浏览器可玩性检查，`web-game-foundations` 的状态边界。插件目录无安装或生命周期钩子；三个可选 Pillow 脚本读取本机素材并写 PNG。只转述规则。 [固定目录](https://github.com/openai/plugins/tree/981b02c0c44058b595f3b4180002c3ae3c806d40/plugins/game-studio) · [清单](https://github.com/openai/plugins/blob/981b02c0c44058b595f3b4180002c3ae3c806d40/plugins/game-studio/.codex-plugin/plugin.json) · [目录更新](https://github.com/openai/plugins/commit/cd0fccd4ed62dded584c16246685b232d7bfe7f6) |
| Emil Kowalski Skills | `cdc447a`，MIT，香港时间 2026-11-30 更新插件清单。 | 采用适用于现有 CSS 的短时反馈、窄屏触控与独立原型比较。源仓库无安装脚本或包钩子；README 的 `npx skills@latest add` 会获取并执行未固定的外部安装器，可写用户技能目录。使用已安装能力。 [固定技能目录](https://github.com/emilkowalski/skills/tree/cdc447ac47ade70daa931b5134a56f9ba0b26e95/skills) · [许可](https://github.com/emilkowalski/skills/blob/cdc447ac47ade70daa931b5134a56f9ba0b26e95/LICENSE) · [安装器](https://github.com/vercel-labs/skills) |
| Awesome Gamedev Agent Skills | `93d39af`，Apache-2.0 与 NOTICE，2026-11-30 仍更新。 | 选 `game-ui-ux` 的响应布局与焦点，`game-feel` 的短反馈，`prototype-fast` 的单目标验证。所选目录是文档和参考。仓库无专用安装器；文档的 `npx skills add` 仍依赖外部命令，可写多套技能目录。跳过引擎教程与资产工具。 [固定快照](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/93d39af1870675611f2542b4aa417cd42b2314a0) · [NOTICE](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/93d39af1870675611f2542b4aa417cd42b2314a0/NOTICE) · [安装指南](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/93d39af1870675611f2542b4aa417cd42b2314a0/docs/INSTALLATION.md) |
| Parodyband Game UI/UX | `f36ba36`，MIT，v1.0.0 仅一条提交（香港时间 2026-09-26），持续维护样本有限。 | 采用游戏状态决定层级、删除重复栏目及检查各输入状态的原则。安装脚本从浮动 `main` 下载并覆盖用户级 Codex/Claude 技能文件，README 的单行命令会直接执行网络响应。只采用项目内转述。 [固定技能](https://github.com/parodyband/game-ui-ux/blob/f36ba36201ff210b365e4e8e8b0f184dae76f551/skills/game-ui-ux/SKILL.md) · [许可](https://github.com/parodyband/game-ui-ux/blob/f36ba36201ff210b365e4e8e8b0f184dae76f551/LICENSE) · [PowerShell](https://github.com/parodyband/game-ui-ux/blob/f36ba36201ff210b365e4e8e8b0f184dae76f551/install.ps1) · [Bash](https://github.com/parodyband/game-ui-ux/blob/f36ba36201ff210b365e4e8e8b0f184dae76f551/install.sh) |

这是静态审查。项目内改动使用现有 HTML/CSS/JS 和既有浏览器测试能力。

## 第一夜布局选择

用真实操作从 V7.0.2 进入「阿澄离店、整理完货架、准备查末班车」的同一个检查点。每案用相同原画与状态，验证开线索册、去站牌、把收据与站牌关联。保存前缀与游戏存档分离。

| 原型 | 1366×768 首屏实测场景面积 | 390×844 场景上边缘 | 使用成本 |
| --- | --- | --- | --- |
| 场景优先 | 49% | 101px | 最直接的全景。线索册在标题栏，证据正文打开在图下 |
| 值班手记 | 44% | 325px | 进度可一直查看，纸面挤压桌面图幅并推迟手机首屏场景 |
| 柜台物件 | 51% | 94px | 线索册靠场景中的位置记忆。宽屏打开证据后图较窄，可以同屏对照 |

选「柜台物件」。它同时把场景放在前面、让线索册有固定的实体位置，也让桌面玩家打开证据时保留现场。正式实现只作用于 V7 第一夜探索。三个原型在 1366×768、390×844、320×640 跑过相同动作链；这些是浏览器数据，真人对比尚未进行。
