# 赛前 / 赛中切分事实清单

> 口径：仓库第一条提交是 **2026-12-06**，所有 12-06 的工作都属于**赛前**（本仓库里能查到的历史），
> **2026-12-07 及之后**的提交属于**赛中**。判定依据只有两个：`git log` 的提交日期，和
> `git log --diff-filter=A -- <文件>`（某文件第一次出现的时间）。下面每一条都带证据，没有证据的不写。
>
> 生成时间：2026-12-08。仓库 HEAD：`e9b61a0`。

## 一、总览

| 口径 | 提交数 | 提交 |
| --- | --- | --- |
| 赛前（2026-12-06） | 3 | `4de7bb1` `1c45229` `99a0404` |
| 赛中（2026-12-07 ~ 12-08） | 11 | `39ed0d7` `d481c8f` `27edd6e` `fc2a837` `99847f7` `a7a3b05` `72968e0` `e43e312` `16849a0` `2b1fa8e` `e9b61a0` |
| 赛中但**尚未提交** | — | 当前工作区（`src/app.js` `src/ui.js` `src/scene3d.js` `README.md` + 4 个新工具/测试脚本） |

```
4de7bb1  2026-12-06  chore: initial import (pre-release)                       赛前
1c45229  2026-12-06  feat: open-source release — 10 languages, screenshots      赛前
99a0404  2026-12-06  docs: link back to game-hub                                赛前
39ed0d7  2026-12-07  Playable build: quality toggle, undo, sound, action rail   赛中
d481c8f  2026-12-07  Painted Starry Night environment                           赛中
27edd6e  2026-12-07  Tossed piece motion + real Starry Night panorama           赛中
fc2a837  2026-12-07  The Night Run: five nights (src/run.js 首次出现)           赛中
99847f7  2026-12-07  Playtest fixes: pick any piece, borrow time, name the loss  赛中
a7a3b05  2026-12-07  Lab: push the tray / light the way (src/lessons.js 首次出现) 赛中
72968e0  2026-12-07  Second mode: Wave Board                                   赛中
e43e312  2026-12-07  Ship one complete chess game: rules, lessons, nights       赛中
16849a0  2026-12-08  打击反馈/转场/教程与战役收尾（audio/check.mp3 首次出现）        赛中
2b1fa8e  2026-12-08  视觉打磨：蓝子改深海军蓝、马头幽灵、教学网格、HUD            赛中
e9b61a0  2026-12-08  难度标定 + tools/sim-nights.mjs                            赛中
```

## 二、逐项切分

“赛前状态”一列写的是 **12-07 之前仓库里到底有什么**，不是“设计过”。

| # | 功能 | 赛前（≤12-06） | 首个赛中证据 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | 3D 棋盘 / 8×8 场景 / 相机自适应 | ✅ 有 | — | `4de7bb1` 就带入 `src/scene3d.js`（643 行） |
| 2 | 行动序机制（无回合，棋子各自计时） | ✅ 有 | — | `4de7bb1` 的 `src/rules.js`（440 行）+ `src/ai.js`；这是赛前就定的核心 |
| 3 | 走子/吃子/将杀等规则判定 | ✅ 基本有 | `e43e312` 补三次重复、五十步、子力不足 | `e43e312` 同时入库 `tools/test-rules.mjs`（206 行） |
| 4 | 升变四选一 | ✅ 有 | — | `4de7bb1` |
| 5 | 10 语 i18n | ✅ 有 | — | `1c45229`「10 languages」；本轮的 `tools/test-i18n.mjs` 只是**测试**，赛中新增 |
| 6 | README / LICENSE(MIT) / 截图 / demo.gif | ✅ 有 | `fc2a837`「e9b61a0」更新截图与 GIF，本轮重截 | 文件首次出现都在 `1c45229` |
| 7 | 音效（move / capture / slam / win / night） | ✅ 有 | `e43e312` 加 `combo`/`captureBig`，`16849a0` 加 `check` | 文件级证据：`audio/check.mp3` 首次出现于 `16849a0` |
| 8 | 微信小游戏适配（`plat-wx.js` / `wx-adapter.js`） | ✅ 有 | — | `4de7bb1`；本轮未动 |
| 9 | 画质两档 / 音效开关 / 设置面板 | ❌ 无 | `39ed0d7` | 提交信息原文「quality toggle … sound switch」 |
| 10 | 悔棋（一手连对手应手一起退） | ❌ 无 | `39ed0d7` | 同上，「undo」 |
| 11 | 行动序时间轴（顶部 rail 显示谁先动） | ❌ 无 | `39ed0d7` | 同上，「action-order rail」 |
| 12 | 油画天穹（星夜全景贴图） | ❌ 无 | `d481c8f` → `27edd6e` | 先画环境，再换真全景 |
| 13 | 棋子抛物线跳/被吃倒伏 | ❌ 无 | `27edd6e` | 「Tossed piece motion」 |
| 14 | 星轨远征（五夜战役） | ❌ 无 | `fc2a837`（`src/run.js` 444 行首次出现） | 赛前无 `src/run.js` |
| 15 | 五夜目标（gather/escort/hunt/hold/mate）+ 夜卡 | ❌ 无 | `fc2a837`；目标文案与判定在 `e43e312`、`16849a0` 收口 | `tools/test-objectives.mjs` 于 `e43e312` 入库 |
| 16 | 星象词条二选一 | ❌ 无 | `fc2a837` | 截图 `docs/screenshots/boons.png` 同批出现 |
| 17 | 「借时间」抢时 / 任意棋子可选 / 失败原因显式化 | ❌ 无 | `99847f7` | 提交信息原文 |
| 18 | 教程课（`src/lessons.js`） | ❌ 无 | `a7a3b05`（首次出现） | 现为 12 课，十二课重排在 `16849a0` |
| 19 | 波场模式（`wave.html`） | ❌ 无 | `a7a3b05` → `72968e0` | 现状：文件在，但**没有入口**（见已知问题） |
| 20 | 打击反馈/落地事件音画同源、音频分路、夜晚列表、HUD | ❌ 无 | `16849a0` | 提交信息原文 |
| 21 | 蓝子配色/描边壳缩放修马头幽灵/教学网格/HUD 位置/课数文案 | ❌ 无 | `2b1fa8e` | 提交信息原文 |
| 22 | 五夜难度标定（可复现模拟器） | ❌ 无 | `e9b61a0`（`tools/sim-nights.mjs` 首次出现） | 24% / 75% / 60% / 高 / 极难 |
| 23 | 战役进度落盘（localStorage 续玩） | ❌ 无 | 工作区未提交 | 本轮新增 `RUN_KEY`/`saveRun`/`loadRun` |
| 24 | 认输入口 + 三种结算卡统一带账 | ❌ 无 | 工作区未提交 | 本轮新增；`resignGame` 逻辑原本就有，缺的是入口 |
| 25 | 黑子远景对比度、落点圆点、落点容错、首页误触开局 | ❌ 无 | 工作区未提交 | 本轮新增（`2b1fa8e` 只做了白/蓝子配色） |
| 26 | 逐帧步进调试（`debug.step/loop`）与自动化测试 | ❌ 无 | 工作区未提交 | 沙箱 1fps，实时录屏不可行，只能这么测 |

## 三、容易被误说的三件事（提前说清）

1. **「行动序」不是赛中发明的。** 赛前 `4de7bb1` 的 `rules.js`/`ai.js` 就是无回合计时制；赛中做的是把它讲清楚（时间轴 rail、提示、教程课）。
2. **「五夜战役 + 星象词条」才是赛中的主要新增**，`src/run.js` 在 `fc2a837`（12-07）才第一次出现。
3. **本轮的修复（第 23–26 项）还没提交**，报告里只能写「工作区已改、尚未入库」，不能算进已推送的历史。

## 四、口径复核命令

```bash
git log --date=short --pretty='%h %ad %s'                     # 提交与日期
git log --diff-filter=A --date=short --pretty='%h %ad' -- src/run.js src/lessons.js audio/check.mp3
git status --porcelain                                        # 工作区里还没提交的东西
```
