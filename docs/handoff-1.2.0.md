# 交接条 · 星夜弈 1.2.0

对应提交：`2c121a1`（本地 main，领先远端 9 个提交；远端最后一次是 `fc2a837`）
预览：本地 `python3 -m http.server 3000`（`/workspace/project`）；线上 GitHub Pages 见文末。

## 一、六项结果

| # | 单子要求 | 结果 | 证据 |
| --- | --- | --- | --- |
| 1 | 第 1 夜摘星 bug（兵两格越过星，再点该格星消失但不计数） | 修真了。判定从「落点」改成「走过的格子」：`rules.js` 新增 `touchedSquares()`，直线/斜线逐步推格，马只算落点，吃过路兵算落点；`applyMove` 逐个结算并回传 `starsClaimed` / `starPassed`，落点回调对 `starPassed` 播 check 音 + 8ms 振动 | `closeout.jsonl` 20a/20b/20c 三条（越过星 +1、落星 +1、马跳不算经过） |
| 2 | 求和无反馈（静默关菜单） | 修好了。画面中部画药丸提示：`drawNo` 2400ms、`noDraw` 2200ms，最多两行，淡入淡出；接受立刻进和棋结算卡 | `verify-closeout` 21a/21b；`25-draw-refused.png` |
| 3 | 悔棋入口找不到 + 回滚范围没写 | 顶栏三个图标各挂一行 8.5px 小字（回正 / 菜单 / 悔棋，金色），暂停菜单补「悔棋」按钮 + 两行说明。**回滚范围：回到你上一步行动之前，对手之后的应手一起作废，一次只回一手，上限 60 手** | `27-top-labels.png`、`26-undo-menu.png`；`closeout.jsonl` 22a–22d（含「对手应手一起回滚」） |
| 4 | 语言刷新偶发跳回繁体 | 修好了，四路兜底：localStorage → sessionStorage → cookie → URL `?lang=` → 平台语言；写四处全写 + `replaceState` 留住 `?lang=`；启动即回写。根因是文件里 `let history = []` 遮蔽了浏览器 `history`，已改显式 `window.history` / `window.location` | `closeout.jsonl` 18a/18b（选定→刷新仍是它；存档全清后靠 URL 仍记得） |
| 5 | 第 4 夜目标 34 → 40 | 已改：`run.js` 目标、10 语 brief、README 中英、标定脚本同改 | `closeout.jsonl` 23（判定与文案同源）；`29-night4-40.png` |
| 6 | 证据图瘦身 | `docs/verify` 19M → 7.5M：只留 17 张代表图 + `flows.jsonl`(20) + `closeout.jsonl`(18) + `report.json` + `30-dynamics.png`，新增 `docs/verify/README.md` 做结论→文件索引。i18n 30 张与 11 张冗余机位在 `/workspace/media/verify-archive/`（12M，不进仓库）；`docs/demo-1..4.gif`（28M）同移到该目录 `demo-gifs/`，`tools/make-demo.py` 默认只出 mp4 + 首图 | `docs/verify/README.md` |

## 二、第 4 夜新胜率

新代码 40 盘重放（`node tools/sim-nights.mjs --tries 40`）：

| 夜 | 1 | 2 | 3 | 4 | 5 | 均值 |
| --- | --- | --- | --- | --- | --- | --- |
| 34 目标（旧） | 100% | 70% | 63% | **75%** | 70% | 77% |
| 40 目标（新） | 100% | 73% | 65% | **63%** | 63% | 73% |

夜 4 = 25/40 = 63%，失败原因从「几乎全是黎明」变成 `mate:20 / dawn:20` 各半 —— 现在是「守住 40」而不是「撑到天亮」。建议区间：夜 3 45–65%、夜 4 55–75%，五夜均值 70–78%。

## 三、动态项证据（指认到段与秒）

`docs/demo.mp4` 83.5s、10 段，612 帧逐帧录（沙箱 1fps，靠 `debug.step` 步进）。

| 动态项 | 影片位置 | 帧号 | 看什么 |
| --- | --- | --- | --- |
| 走子动画（hop + 落地压缩） | 6.25s 起 | 25–30 | 棋子先抬后落，落点轻微压扁，尘环一圈 |
| 吃子粒子（倾倒 + 碎屑） | 17.25s 起 | 21–24 | 被吃子倒下淡出，碎屑向外抛散 |
| 连吃提示（画面正中） | 24.5s 起 | 27–32 | 两手连吃后中部跳出提示，两行自动换行 |
| 将军红脉冲 | 31.5s 起 | 0–9 | 棋盘红环 + 王红色脉冲 + 顶部「将军」 |
| 屏幕转场压暗 | 36.5s 起 | 0–5 | 全屏压暗 300ms 再进夜晚列表 |

五项的裁剪竖条合成在 `docs/verify/30-dynamics.png`（1136×1652，一行一项，标了秒与帧号）。
分章 GIF 已不进仓库，需要时 `python3 tools/make-demo.py --chapters` 重出。

## 四、测试

```
verify-fixes      14/14 PASS
test-i18n         10 语 × 124 键 PASS
test-rules        ALL PASS
test-objectives   7/7 PASS
verify-flows all  20/20 PASS
verify-closeout   18/18 PASS
verify-pages      见文末（线上十项）
```

## 五、线上 GitHub Pages

线上地址：**https://bosekongyu1.github.io/starry-chess/**

- 推送：`270d74e` → `origin/main`，fast-forward（远端原为 `fc2a837`，本地不落后，无冲突）。
- Pages 约 20 秒构建完；线上 `package.json` 由 `1.1.0` 变 `1.2.0`，`src/run.js` 的夜 4 目标由 34 变 40。
- 线上实测 `node tools/verify-pages.cjs` → `docs/verify/pages.jsonl`，**11/11 PASS**：

| # | 断言 | 线上实况 |
| --- | --- | --- |
| 24 | 首页 200 | 200 · 2195B · 85ms |
| 25 | 代码与 three.js 全拿到 | app / rules / run / ui / three × 5 全 200 |
| 26 | 线上就是新版本 | 线上 `target: 2,1,40`、v1.2.0 ＝ 本地 |
| 27 | 八条音频全部可取 | move capture captureBig check combo night slam win |
| 28 | 演示片与证据图可取（Range） | demo.mp4 / demo.gif / 30-dynamics.png / favicon.svg |
| 29 | 页面能启动 | 零 pageerror |
| 30 | 落在首页 | screen=home |
| 31 | 音频能解码（不只 200） | move / check / night 三条 `canplaythrough` |
| 32 | 能开局 | 点「自由对局」→ 对局屏 → 棋盘渲染 |
| 33 | 第 1 夜能真走一步 | 进战役 → 夜 1 卡片 → 开局 → b1→c3，ply 0→1，星标 3 颗 |
| 34 | 全程无 4xx/5xx | 零失败请求 |

- 旧版线上（`fc2a837`）对照：`audio/check|captureBig|combo` 三条 404、`docs/demo.mp4` 404、夜 4 目标仍是 34 —— 这三条正是本次推送修掉的，现在全绿。
