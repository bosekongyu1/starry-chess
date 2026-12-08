# 交接条 · 星夜弈 1.3.0

本轮改的是「体验上最容易被指出来」的五处：三档难度没区别、教学第 9 关升变后不结算、结算特效固定在最左竖排、夜空贴图有硬裁边、自由对弈强度过高。

线上地址：<https://bosekongyu1.github.io/starry-chess/>

---

## 1 · 三档难度现在是真的三套引擎

**旧行为**：`src/app.js` 用 `(run.difficulty || 1)`，`difficulty = 0`（平静）被当成 1，所以「平静」和「深夜」拿到的是同一份配置；而且只在 1..4 档里挪一格，夜 1/2 的 `spec.ai = 1` 夹到下限 1，平静不可能更弱。

**现在**：`src/ai.js` 新增 `profileFor(level, difficulty)`：

| 档 | depth | ms | noise |
| --- | --- | --- | --- |
| calm | max(2, base-1) | base×0.55 | min(0.55, base+0.30) |
| deep | base | base | base |
| eclipse | min(5, base+1) | base×1.8 | 0 |

实测（`?` 见下）同一夜、同样 6 手白棋，AI 实际拿到的配置：

- 平静：`depth 2 / ms 50 / noise 0.55`
- 月蚀：`depth 3 / ms 162 / noise 0`

**入口**：首页三枚 chips（Calm / Deep night / Eclipse）+ 说明一行；夜卡上加一行 `diffNote`；自由对弈的暂停菜单里也能随时改（不用退回首页）。选择写进 `localStorage['starry3d.diff']`，同时是远征的默认值。

## 2 · 教学第 9 关（升变）不再卡死

`doMove` 里的 `after()` 用 `continued` 做一次性守卫，`finishPromo` 回调 `pr.cont()` 时守卫已经置位 → 直接 return，永远到不了 `afterLessonMove`。所有升变（含自由对弈）选完都静默卡住。改成 `after(resume)`，续跑时带 `resume = true` 放行；AI 升变故自动变后，不再弹面板。

验收：教学第 9 关选后 → `card = lwin`；自由对弈白兵 b7→b8 选车 → b8 变白车、`ply` 递增。

## 3 · 结算特效落在最后一手

`celebrateBoard()` 原来 `for (sq = 0; sq < 64; sq += 4)` 固定撒 16 格（a/e 列），所以每局结束都是最左一竖排亮。现在记录 `lastStrike`（最后一手）与 `lastStrikeW`（玩家最后一手），赢了点亮 `lastStrikeW`、输了点亮 `lastStrike`，并按被吃子的重量决定强度；`src/fx.js` 新增 `fx.hero(pos, { weight })`：38–72 粒子 + 三圈冲击波，重击加月牙。

验收图：`docs/verify/12-mate-result.png`（结算前）、夜卡结算是骑士所在格 e4 起的花，不再在 a 列。

## 4 · 夜空贴图去接缝

三处病根一起治：

1. `assets/sky.jpg` 底部有 ~251px 纯深色信箱边，`vScale 4.2` 平铺 → 反复出现硬边黑带。裁掉后另存 `assets/sky-night.jpg`（1792×571）。
2. 离线做「边缘淡接」：左/右、上/下各用对侧镜像带宽 16% 线性淡入，接缝像素差 0.0；因此 `wrapS/wrapT` 改回普通 `RepeatWrapping`（镜像平铺会在折线处把画面翻过来，反而露硬折痕）。
3. 着色器里的硬开关：`flow = length(grad) > 0.0008 ? … : vec2(1,0)` 会在阈值处把画面切成一块块硬边；改成 `smoothstep` 过渡。同时把反锐化 0.85→0.30、浮雕侧光 7→3、颗粒 0.018→0.008，配合 1.1px 高斯预柔化，笔触不再像贴片。
4. 淡接的 ramp 从线性换成 smoothstep（带宽 11%）：线性 ramp 在带末端导数突变，会看出一条「马赫带」式的横线。
5. 天空贴图关掉 mipmap（`minFilter = LinearFilter` / `generateMipmaps = false`）：首尾像素虽然完全一致，但 mip 链是按非周期降采样的，接缝那一行的低 mip 会把画面两端糊在一起，于是平铺边界上出现一条横贯天空的硬线。天空基本是 1:1 采样，不用 mip 也不会闪。

平铺参数：`uRepeat 2 / vScale 2`（每个副本 180°×90°，长宽比接近画作）。

证据：`docs/verify/36-sky-game.png`（对局视角）、`docs/verify/35-sky-seamless.png`（转 120° 后同一片天，没有折痕）。

## 5 · 自由对弈不再滚雪球

`step()` 里新增（仅自由对弈，远征/教学不动）：对手连走两手后，把玩家最快能动的那枚棋子提到当下，插一次手，并弹一条中部药丸提示 `breath`（10 语齐全，1500ms）。默认难度也从「深夜」改成「平静」，并且暂停菜单里能随手降档。

这条规则 `tools/sim-nights.mjs` 里本来就有（「连动两手就让一拍」），本次是把 App 对齐到模拟器。

---

## 验收

| # | 项目 | 结果 |
| --- | --- | --- |
| 1 | `node tools/test-rules.mjs` | ALL PASS（8 组） |
| 2 | `node tools/test-i18n.mjs` | ALL PASS（10 语 × 128 键，新增 `d0n/d1n/d2n/breath` 无一缺失） |
| 3 | `node tools/test-objectives.mjs` | 7/7 PASS |
| 4 | `node tools/verify-flows.cjs all` | 20/20 PASS |
| 5 | `node tools/verify-fixes.cjs` | 见下 |
| 6 | `node tools/verify-closeout.cjs` | 见下 |
| 7 | `node tools/verify-pages.cjs` | 见下（线上） |

`tools/verify-flows.cjs` 的 mate 段窗口从 120×25ms 放宽到 240×25ms（6s）：软件渲染下落子动画本身就要 2.6s，1s 停留再走完窗口不够，量出来的 `hold` 会变成负数。这是测试窗口，不是行为改动。

## 已知问题

- 沙箱是 SwiftShader 软件渲染（约 1–5fps）：落地 2.6s、升变面板 3.2s；所有时间相关的断言都靠逐帧步进，不是真实设备手感。
- 天空在极区（镜头仰到顶）仍有可辨的拉伸，这是等距柱状投影的固有代价，没有做极点补片。
