# 验收证据索引 / evidence index

这个目录只留两种东西：**每条主流程一张代表图**，和**机器可读的原始记录**。逐帧截图、十语版面
走查、同一场景的多余机位都已经移出仓库（本地留在 `/workspace/media/verify-archive/`，需要时用
`tools/` 下的脚本重跑）。旧的多视角归档不进 git，仓库因此从 19 MB 降到 8 MB。

## 机器可读

| 文件 | 内容 |
| --- | --- |
| `flows.jsonl` | `tools/verify-flows.cjs` 逐段跑出来的 45 条断言（结束路径、镜头、存档、连吃、悔棋） |
| `closeout.jsonl` | `tools/verify-closeout.cjs` 收尾六项 18 条断言（语言、摘星、求和、悔棋入口、夜 4 目标） |
| `pages.jsonl` | `tools/verify-pages.cjs` 线上 GitHub Pages 11 条（版本号与夜 4 目标一致、八条音频可取且能解码、演示片 Range、启动与开局） |
| `report.json` | 最近一次全量走查的汇总（通过数 / 环境 / 版本） |

复跑：

```bash
node tools/verify-flows.cjs all      # 主流程，按段落分进程
node tools/verify-closeout.cjs       # 收尾六项
node tools/verify-pages.cjs          # 线上 Pages（推送后跑，默认线上地址）
```

## 代表图

| 结论 | 证据 |
| --- | --- |
| 首页不误开局；落点圆点只在选中后出现；26 px 容错 | `01-home.png`、`02-move-dots.png` |
| 暂停菜单六个入口齐全（含悔棋） | `03-menu.png`、`26-undo-menu.png` |
| 将死 / 逼和 / 认输 / 超时 / 通关都进同一张带账结算卡 | `12-mate-result.png`、`13-stale-result.png`、`17-resign-result.png`、`19-timeout-card.png`、`18-clear-card.png` |
| 被将：红环 + 王红色脉冲 + 顶部「将军」 | `20-check-pulse.png` |
| 连吃两手，画面正中跳出提示 | `21-combo.png` |
| 夜晚列表逐夜写明目标与失败条件 | `24-nights.png` |
| 求和被拒有明确一句提示（不再静默关菜单） | `25-draw-refused.png` |
| 顶栏三个图标各带小字：回正 / 菜单 / 悔棋 | `27-top-labels.png` |
| 兵两格越过星也算摘到 | `28-star-pass.png` |
| 夜 4 目标为行动值 40 | `29-night4-40.png` |
| 背景换成 4096 px 真迹扫描（不再是小图拉伸），全幅铺满、无硬切边 | `45-sky-home-2560x1600.png`、`46-sky-game-2560x1600.png` |
| 背景在动：慢速域扭曲 + 星点各自呼吸，5 秒实拍（400% 缩放到天空区） | `48-sky-motion-5s.gif` |
| 手机竖屏对局，2x 像素看笔触锐度 | `47-sky-game-430x900.png` |
| 环形视角：转 360° → 俯仰 → 缩放 → 中途点选 → 回正 | `49-orbit-reset.gif` |
| 三档难度写成真参数（深度 / 每手思考时间 / 是否放水） | `40-diff-rows.png`、`37b-home-diff.png` |
| 教学关目标格看得见：星标 + 金圈（王逃将四处落点 / 升变目标格） | `41-lesson3-stars.png`、`42-lesson9-stars.png` |
| 教学关走错给出原因（「这一关要走 e1 → g1」） | `43-lesson-nudge.png` |
| 认输也有克制的收场（自家王轻收 + 一层薄星光） | `39-resign-fx.png`、`39b-resign-card.png` |

## 动态项（走子动画 / 吃子 / 连吃 / 将军 / 转场）

证据是 `docs/demo.mp4` 本身 —— 每一行都能在上面这张片里原地核对：

| 动态项 | 片段时间 | 帧号 @8fps | 看什么 |
| --- | --- | --- | --- |
| 走子抛物线（hop） | 00:09.38 – 00:10.00 | 25–30 | 白兵抬离棋盘、走弧线落点，落稳后才结算 |
| 吃子：倾倒 + 碎屑 | 00:19.88 – 00:20.25 | 21–24 | 落子当帧被吃子倾倒、随后消失，落点留碎屑，吃子计数 +1 |
| 连吃提示 | 00:27.87 – 00:28.50 | 27–32 | 第二次吃子当帧正中跳出「Double capture ×2」 |
| 将军红脉冲 | 00:31.50 – 00:32.62 | 0–9 | 白王脚下红环由亮转淡，两帧后回到常态 |
| 换屏压暗 | 00:36.50 – 00:37.12 | 0–5 | 首页压暗 → 中间一帧换到「FIVE NIGHTS」列表 → 亮回来 |

> 换屏那 300ms 压暗按真实时间推进，逐帧截图（一帧 2–4 秒）抓不到中间态，所以录这一段时用
> `debug.fadeMs(20000)` 把它放慢 6 倍：片子里是同一段代码、同一个遮罩，只是慢放。

将死收场另有一段 GIF：`44-mate-fx.gif`（最后一手落定 → 决定性那枚开花 → 整盘星光呼吸 → 结算卡）。

`30-dynamics.png` 是同样五行的静帧拼图（每行四帧、按动作裁切放大），用来在没有播放器的环境里
快速过一眼；帧号与上表同源，由 `tools/dynamics-strip.py` 从 `docs/demo.mp4` 现切。

## 背景与视角（2026-12-09 批）

- 贴图：Wikimedia Commons `Van Gogh - Starry Night - Google Art Project.jpg`（公有领域，44 567 px
  原扫描）→ 本地缩到 4096×3244、质量 76、渐进式 JPEG（3.5 MB），各向异性取 `getMaxAnisotropy()`，
  色彩空间 `NoColorSpace`（shader 直出，避免二次转换把颜色抬灰）。
- shader：两层噪声反向慢移做域扭曲（位移 ~0.8%）、绕中心 ≤1.6° 的整体涡旋、亮部按各自相位呼吸、
  另加一层稀疏星点；中心薄暗 + 底部收进 UI + 四边羽化到页面底色。`quality=low` 时扭曲降到 0.35、闪烁减半。
- 帧率（2560×1600、软件渲染 SwiftShader，同一台沙箱）：改前 2.12 fps → 改后 3.43 fps。变快的原因是
  原先那张环幕油画的浮雕/厚涂 shader（每像素 6 次采样）被整块换掉了；真实 GPU 上两者都是 60 fps 上限，
  这组数字只用来说明「没有变慢」。
- 重跑：`node tools/verify-sky-orbit.cjs --out docs/verify`（需要本地 3000 端口跑着 `index.html`，
  以及 ffmpeg 用来合 GIF）。

## 走查结论

- **十语版面**（en / zh / zh-TW / ja / ko / es / fr / de / pt / ru）逐语单独起进程打开夜卡、通关结算
  卡、设置页，390×844。德语复合词、俄语变格、日文与繁中长句都没有溢出、没有把按钮挤出屏幕；
  自动检查由 `tools/test-i18n.mjs` 守着（10 语 × 124 键）。
- **走查改掉的问题**（不是记在文档里，是改在代码里）：求和静默关菜单、兵两格越星不计、悔棋入口
  找不到、刷新偶发跳回繁体、夜 4 目标偏低、结算前 0 秒硬切。
- **沙箱测不了的**：真机帧率（只有软件渲染）、微信开发者工具（小游戏端从未跑过）、iOS Safari 的
  音频解锁。这三项写在 README 的「Checked, not claimed」里，没有当作已验收。
