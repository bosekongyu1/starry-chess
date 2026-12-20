# Starry Chess

← Index: [game-hub](https://github.com/bosekongyu1/game-hub) · Status: live — v1.5.6 · Platform: Web ·
[Play](https://bosekongyu1.github.io/starry-chess/)

**3D chess where every piece has its own action timeline — no turns — and chess is only the verb,
never the goal.**

![Starry Chess demo](docs/demo.gif)

**[▶ Watch the 88-second demo](docs/demo.mp4)** · [Play in your browser](#run-it) ·
[How the action order works](#how-it-works) · [MIT](LICENSE)

A single-board chess variant with the full standard rules, rendered in an animated Van Gogh
night sky. There are no turns: every piece carries an action value and becomes ready on its own
clock. Pawns and knights act constantly; queens and kings act rarely.

No build step, no framework, no CDN — one static folder, 10 languages, runs on a phone.

![Home screen with the action-order demo](docs/screenshots/demo.png)
![Night 1 — gather the stars](docs/screenshots/night.png)
![Mid-game, free play](docs/screenshots/game.png)
![The 4096 px painting, camera tilted up close](docs/screenshots/sky.png)
![A capture](docs/screenshots/capture.png)
![A night cleared — pick a star sign](docs/screenshots/boons.png)
![Settings — quality and sound](docs/screenshots/settings.png)

## What makes it different

- **No turns.** Each piece has its own `nextAt` timestamp; the engine always advances to the
  earliest one. Cheap pieces (pawn 5, knight 7) act often, expensive ones (queen 13) act rarely.
- **Time only moves when you move.** Your clock is paused until you commit a move, so you can
  think as long as you like — the pressure comes from *who* gets to act next, not from a timer.
- **Several of your pieces can be ready at once.** Choosing which one acts now is the whole
  strategic layer: a good capture pushes the enemy timeline back and buys you a follow-up move.
- **The board floats inside the real painting.** The backdrop is the 4096 px public-domain scan of
  *The Starry Night* (Van Gogh, 1889) from Wikimedia Commons, not a stretched thumbnail, drawn as a
  screen-space layer that fills any viewport. The paint actually flows: a stroke-direction field is
  measured offline from the painting itself (`tools/build-sky-flow.py`, shipped as a 50 KB
  `assets/sky-flow.jpg`), and the shader slides each patch of paint along its own brushstroke — small
  arcs turn fast, the big spirals turn slowly, every region on its own phase, so nothing drifts as one
  block. Each painted star breathes on its own phase. Edges feather into the page colour; a soft scrim
  sits under the board. The scan ships in three sizes (4096 / 2048 / 1536 px) and the build picks one
  from the screen's longest edge times its pixel ratio — phones get the 2K copy, the low-quality
  setting gets the 1.5K copy, and only large high-density screens fetch the 3.4 MB original.
  The crop window is always kept inside the painting, so wide screens never sample past its right edge.
- **The camera is yours.** The backdrop never moves — it is pinned to the screen and only breathes at
  its own paint's pace, so it works as the fixed reference. What orbits is the board: drag to swing a
  full 360° (all the way round to the far side), drag vertically for 8°–85° of pitch from near-eye-level
  up to a top-down read, pinch or wheel to push in and pull back (clamped near and far). Double-tap, or
  the ⟳ button, snaps back to the default seat — you can pick and play pieces while the camera is still
  moving.
- **Pieces are picked up and tossed, not slid.** Every move is a real parabola: the piece is lifted,
  carried across the board and dropped, with the height and airtime scaled to the distance.

## Two ways in

**Expedition — The Night Run.** Five nights, each a sparse endgame position with a goal that is
not checkmate. Clear a night and you choose one of two **star signs**, a permanent rewrite of a
rule. Lose and you replay that night with what you already own.

| Night | Position | Goal |
| --- | --- | --- |
| 1 · Gathering | no kings, pawns and knights only | take 2 of 3 stars before black does |
| 2 · The Lantern | a pawn to escort, no kings | walk the lantern pawn to the far rank; if it falls, the night goes out |
| 3 · The Hunt | black queen + defenders | capture the queen within 15 of your actions |
| 4 · Night Watch | you are down material | survive to action value 40; black spawns a pawn every 8 |
| 5 · Eclipse | full black court | mate within 20 of your actions; a fallen black piece revives every 8 |

Star signs: **Comet Tail** (captures pull your army forward), **Long Night** (enemy recovery +1),
**Swirl** (pawns may step sideways), **Swift Hoof** (knights recover faster), **Borrow Time** and
**Stillness** (one-shot pushes of the timeline). Difficulty — calm / deep night / eclipse — only
changes the opponent's strength, never the numbers written on the night card. It is a real engine
difference (search depth, thinking time and how often the opponent picks a merely-decent move), it is
picked on the home screen or on the night card, and in free play it can be changed mid-game from the
pause menu.

**Free play.** Standard start position, standard rules, checkmate wins. Same action order. If the
opponent gets two actions in a row, the night hands you one beat back — your fastest piece becomes
ready on the spot — so a bad move can cost you material but never locks you out of the game.

### Balance

`tools/sim-nights.mjs` plays each night against the real engine and the real per-night AI profile,
with a white policy that plays *the objective* (push the lantern, guard it, take the queen) rather
than a generic search:

```
node tools/sim-nights.mjs --tries 40
```

| Night | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| win rate | 100% | 73% | 57% | 60% | 78% |

Numbers from the shipped build — **v1.5.6**. The search itself is unchanged since **commit `1762aed`**; v1.5.6 only caps the thinking budget at 200 ms and these rates were not re-measured after that cap. Run on the development sandbox
(3 cores, 4 GB, software WebGL, Node 20.20.2, `--tries 40`). Each figure is the median of five
separate 40-game runs (200 games per night), taken 2026-12-08 after the campaign's per-night AI
profile settled; the spread between those five runs was 100 / 70–85 / 53–63 / 53–75 / 63–83.

The harness mirrors `step()` exactly: only pieces whose `nextAt` has come up may act, two actions in
a row force a hand-over, and acting late pushes your own army back. Simulating with pieces that are
not ready yet hands white free tempo and reports every night as easy — that is the number to
distrust. `--fen 3=<FEN>` / `--limit 3=18` / `--target 4=40` / `--delay 2=2` test a change before you
edit `run.js`; `--fixed` swaps the opponent for an equal-depth, no-noise search when you want a
reproducible number instead of the in-game one.

The in-game opponent is time-budgeted (50–200 ms per move, hard-capped at 200), so its strength — and therefore these
rates — move by about ten points between runs and between machines: night 3 alone has landed anywhere
from 53% to 63% across five runs on the same machine, with the same binary. Read them as a band, not a
score. What the previous
table (measured before 1.3.0) said vs. now: night 2 unchanged at 73%, night 3 65% → 57%, night 4
63% → 60%, night 5 63% → 78%. The nights that moved are the ones whose opponent profile changed the
most in 1.3.0, when the calm / deep night / eclipse choice started actually reaching the engine
(search depth, thinking time, noise) instead of being partly ignored — nights 1–3 barely move. The
nights are still a ramp, not a wall: 100% down through the fifties and sixties, back up at the end
because night 5 gives you a full court and a mate goal rather than a resource race.

Night 4's failures split evenly between getting mated (21 of 40) and running out of runway at dawn
(19 of 40), instead of nearly all dawn back when its goal was "hold 34" (75–90% over three runs).
Raising the target to 40 is what put it mid-pack.

## Features

| | |
| --- | --- |
| Rules | full chess: castling, en passant, promotion (4-way picker), checkmate, stalemate, threefold repetition, fifty-move, insufficient material |
| Action order | per-piece `nextAt`, back-to-back actions force a hand-over, acting late pushes your own timeline back |
| Two modes | **Expedition** (five nights, each with a non-checkmate goal, star-sign boons between nights) and **free play** |
| Match end | resign, offer draw (the AI only accepts when it is genuinely worse), restart; every ending — mate, stalemate, resignation, agreed draw, objective met, action limit — lands on a result card with time / moves / captures |
| Undo | one tap rewinds your move **and** the opponent's reply |
| Persistence | expedition progress (nights cleared, star signs) and settings (quality, sound, language) survive a reload |
| Attacks / hints | red rings mark squares where the enemy acts again before your piece recovers; the king pulses red while in check |
| Onboarding | 12 lessons, one mechanic each, playable out of order |
| Languages | 10 — en, zh, zh-TW, ja, ko, es, fr, de, pt, ru |
| Presentation | 4096 px *Starry Night* backdrop whose paint flows along its own brushstrokes, free 360° orbit camera, parabola piece toss, landing impact with sound and particles, starlight board on a win |
| Phone fit | every screen — board chrome, night list, lessons, night card, pause menu, options, result — has its own compact two-column layout for short wide viewports, and every touch target is at least 44 px; the soundtrack waits for the first tap (three breathing dots mark the load) instead of competing with the board |
| Accessibility | every screen is reachable by keyboard — Tab cycles the buttons, Enter presses, arrow keys move a square cursor on the board and Enter picks up / drops; Esc closes the top layer, M mutes, U undoes, C recentres the view; a polite live region announces your turn, check and the result; `prefers-reduced-motion` freezes the sky, stars and breathing rings and swaps screens without the fade; the page allows pinch-zoom |
| Performance | the soundtrack waits for the first tap (three breathing dots mark home while the sky loads), the sky pass renders into a 1× off-screen buffer instead of the 2× canvas, Low quality drops MSAA and shadows, the 2D HUD redraws only when its state actually changes, and the opponent's thinking is hard-capped at 200 ms a move |
| Failure states | no WebGL shows a plain sentence and a reload button instead of a stack trace; a lost graphics context shows a one-line notice and clears itself when the context returns |

## Checked, not claimed

Every number below comes from a script in `tools/` that runs the real build in a headless
browser — not from eyeballing the screen. The sandbox this was developed in renders at ~1 fps,
so the checks step the simulation frame by frame instead of waiting in real time.

```bash
node tools/verify-fixes.cjs        # 14/14 PASS — UI, input, save/resume, per-night setup
node tools/test-i18n.mjs           # 10 languages × 124 keys, no missing or stray strings
node tools/test-rules.mjs          # rules: castling, en passant, promotion, repetition, 50-move
node tools/test-objectives.mjs     # five nights: each goal fires and each failure reason is named
node tools/sim-nights.mjs          # replays every night against the real engine (balance table above)
node tools/verify-flows.cjs all    # ending paths: mate, stalemate, resignation, timeout, undo, check, combo
node tools/verify-closeout.cjs     # close-out six: language, star pass, draw toast, undo entry, night 4
node tools/verify-pages.cjs        # live Pages: shipped version, 8 audio files, boots, starts a game
node tools/verify-sky-orbit.cjs    # 4096 px backdrop, brushstroke flow, 360°/pitch/zoom orbit
node tools/shots.cjs               # the six README stills, re-shot at 2x on the shipped build
```

Evidence lives in `docs/verify/` — one representative screenshot per flow plus `flows.jsonl`
(22 assertions) and `closeout.jsonl` (13). `docs/verify/README.md` maps each claim to its file, and to
the second of `docs/demo.mp4` where a motion (piece hop, capture shards, double-capture callout, check
pulse, screen fade) can be watched frame by frame. What the checks cover:

| Check | Evidence |
| --- | --- |
| Tapping empty space on the home screen never starts a game | `verify-fixes` |
| A tap within 26 px of a legal square still lands (thumb-sized tolerance) | `verify-fixes` |
| Landing dots only appear on legal squares, and only after a piece is selected | `verify-fixes`, `docs/verify/02-move-dots.png` |
| Expedition progress, star signs and settings survive a reload | `verify-fixes` |
| Every ending reaches a result card with time / moves / captures | `verify-flows` |
| One-second board hold before the result card, no snap | `verify-flows` (camera + hold timings) |
| Undo rewinds the opponent's reply with your move | `verify-flows` |
| Landscape 844×390 and 812×375: no control leaves the screen or its safe area on any screen | `verify-1220` |
| Every touch target measures ≥ 44 px at 390×844, 844×390 and 812×375 | `verify-1220` |
| First load requests no `night.mp3`; the track starts only after the first gesture | `verify-1220` |
| Keyboard-only play: Tab → Free play → arrow to f2 → pick up → drop makes a real move | `verify-1220c` |
| HUD redraws only on state change (120 static frames → heartbeat only) | `verify-1220c` |
| Low quality creates the WebGL context without MSAA; the sky buffer stays at 1× CSS pixels | `verify-1220c` |
| AI budget is capped at 200 ms; every profile reports ≤ 200 | `verify-1220c` |
| `prefers-reduced-motion`: scene breathing stops, screen changes skip the fade | `verify-1220c` |
| WebGL failure shows a sentence + reload button; a lost context shows a notice and clears | `verify-1220c` |
| No `user-scalable=no`; canvas role/label; live region; dev pages and unused scans are 404 | `verify-1220c` |
| No console errors in any flow | every script asserts a clean console |

What the sandbox could not verify: real frame rate on a mid-range phone (software rendering only),
WeChat DevTools (the mini-game port has never been run), and iOS Safari's audio unlock.

## How to play

1. Tap a glowing piece, then a glowing square. Every legal move is a standard chess move.
2. After you move, the action order advances to the next piece on the timeline at the top.
3. Squares ringed in red are squares where an enemy acts again before your piece can recover —
   enter them and you will most likely lose that piece.
4. Capture to knock the enemy timeline backwards. In free play, checkmate still wins the game.

## Controls

- **Undo** — the `↺` button in the top bar rewinds to just before your last move (the opponent's
  reply is rolled back with it).
- **Settings** — top-left on the home screen. **Quality**: High (shadows, up to 2x render
  resolution) or Low (no shadows, 1x — for older phones). **Sound**: on/off. Both are remembered;
  the first launch picks Low automatically on small high-DPI phones.
- **Camera** — drag to swing 360° (round to the back side too), drag vertically for 8°–85° of pitch,
  pinch or scroll to zoom (clamped); double-tap or the `⟳` button snaps back to the default seat. The
  backdrop stays put while the board turns.

## Run it

No build step, no bundler, no dependencies to install. The board and the whole UI are drawn at
runtime; `three.js` is vendored in `vendor/`.

```bash
git clone https://github.com/bosekongyu1/starry-chess.git
cd starry-chess
python3 -m http.server 8000      # or: npx serve .
# open http://localhost:8000
```

ES modules are blocked over `file://` in every modern browser, so serve the folder with any static
server (Python, `npx serve`, nginx, GitHub Pages — all fine). It is also deployed straight from the
repository root on GitHub Pages.

## How it works

The engine is `src/rules.js` — a complete, conventional chess rules implementation (castling,
en-passant, promotion, checkmate, stalemate). The variant lives entirely in `src/app.js`:

- every piece owns `nextAt = now + cost`, where `cost = TEMPO[type]` minus a small discount for
  pawns, captures and checks;
- a capture adds `+1.5` to every enemy piece's `nextAt` ("staggered" response);
- when the player is in check, any piece that can answer the check may move — otherwise the
  timeline could deadlock.

## Tech stack

- **three.js r160** (vendored, no CDN) — procedural pieces, 4096 px painting layer with a
  brushstroke-flow shader, orbit camera
- **JavaScript ES Modules** — no framework, no build step
- **HTML5 Canvas 2D** — the whole UI layer (HUD, sheets, 10-language text) is drawn on a canvas
- **WebGL** — board, lighting, shadows, capture effects
- ~9.1k lines of hand-written source (≈190 of them the experimental WeChat layer), 660 KB of
  vendored library, MIT

## Project layout

```
index.html          entry point
main-web.js         boot + error surface
src/rules.js        chess rules (positions, legality, results)
src/ai.js           opponent (action-order search, 4 strengths) + danger hints
src/run.js          The Night Run: nights, objectives, star signs, respawn rules
src/lessons.js      12 lessons, one mechanic each
src/scene3d.js      3D scene: board, pieces, camera, highlights
src/sky.js          4096 px painting layer: brushstroke flow, star breathing, feathering
src/fx.js           per-piece capture effects
src/ui.js           canvas UI + 10-language dictionary
src/app.js          action-order engine, demo loop, input
src/plat-browser.js browser platform layer
assets/             sky-starry-{4096,2048,1536}.jpg (painting, three sizes) + sky-flow.jpg (stroke field)
audio/              ambient + move/capture/win sounds (mp3)
tools/              build-sky-flow.py, sim-nights.mjs, verify-*.cjs, shots.cjs, demo-capture.cjs
vendor/             three.js r160
```

`game.js`, `game.json`, `src/plat-wx.js` and `src/wx-adapter.js` are an **unverified, experimental**
WeChat mini-game port (same source, a different platform layer). They are kept for reference and
have never been run inside WeChat DevTools — the web build is the supported one.

## Languages

English, 简体中文, 繁體中文, 日本語, 한국어, Español, Français, Deutsch, Português, Русский.
The first launch follows the browser language; the choice is stored in `localStorage`.

## License

[MIT](LICENSE).

---

# 星夜弈 / Starry Chess（中文）

**每枚棋子都有自己的行动时刻，没有回合的三维国际象棋；而在这里，下棋只是手段，不是目的。**

![演示](docs/demo.gif)

在梵高《星月夜》的夜空下，用完整国际象棋规则下的一盘变体棋：没有回合制，每枚棋子带着自己的
行动值，谁先行动由时间轴决定。兵与马频繁行动，后与王稀少。

## 五个不同之处

- **不是轮流走。** 每枚棋子有自己的 `nextAt`，引擎永远推进到最早的那一个；便宜的子动得勤，
  昂贵的子动得慢。
- **你不动，时间就停。** 你的时钟在你落子前是冻结的，可以慢慢想；压力来自「下一秒谁能动」，
  而不是倒计时。
- **同一时刻可能有多枚己方棋子就绪。** 选择让谁先动就是全部策略：一次好的击破会把对方全队的
  时序往后推，换回一段连走。
- **棋盘浮在一整片真迹里。** 背景是 Wikimedia Commons 上《星月夜》（梵高，1889）的 4096 px 公有领域
  扫描，不是被拉伸的缩略图，铺满任意屏幕。而且颜料真的在动：笔触方向场是从画本身离线量出来的
  （`tools/build-sky-flow.py`，随包带一张 50 KB 的 `assets/sky-flow.jpg`），着色器让每一小块颜料沿着
  **它自己那条笔触**滑动——小弧转得快、大涡旋转得慢、每个区域各有相位，所以整幅画不会像一块布那样
  平移。画上的每颗星按自己的节律呼吸，边缘羽化进页面底色，棋盘下面压一层柔和暗角。
- **视角也是你的。** 背景是钉在屏幕上的，只按自己的笔触节奏流动，所以它是那个不动的参照物；
  转的是棋盘。拖动可以绕棋盘转整整 360°（一路转到背面去），上下拖动是 8°–85° 的俯仰——从几乎与
  棋盘平视一直抬到俯视整盘，双指或滚轮推近拉远（近远都有钳制）。双击或点 `⟳` 回到默认座位；
  镜头还在缓动的过程中就能点子和落子。
- **棋子是被抓起来抛过去的，不是滑过去的。** 每一步都是一条真抛物线：抬起、飞越、落下，
  高度和滞空时间按距离缩放。

## 两种开局

**远征 · 星轨远征。** 五个夜晚，每一夜都是一盘稀疏的残局，目标都不是将死。过一夜可以二选一
拿一张**星象**，永久改写一条规则；输掉就带着已有的星象重打这一夜。

| 夜 | 局面 | 目标 |
| --- | --- | --- |
| 1 · 摘星 | 无王，只剩兵与马 | 抢在对手之前摘到三颗星中的两颗 |
| 2 · 护灯 | 无王，一枚兵要护送 | 把提灯兵送到对面底线；它被吃，这一夜就灭了 |
| 3 · 猎后 | 黑后带护卫 | 在自己的 15 次行动之内吃掉黑后 |
| 4 · 守夜 | 你子力吃亏 | 撑到行动值 40；黑方每 8 个行动值补一枚兵 |
| 5 · 月蚀 | 黑方全员在场 | 在自己的 20 次行动之内将死；黑方每 8 个行动值复活一枚倒下的子 |

星象：**彗尾**（每次吃子拉动己方时序）、**长夜**（敌方回气 +1）、**回旋**（兵可以横走一格）、
**疾蹄**（马回气更快）、**借时**与**静滞**（一次性推动时间轴）。难度「平静 / 深夜 / 月蚀」
只改对手强度，从不改夜卡上写的那些数字——三档在引擎里是真差别（搜索深度、思考时间、走「只算还行」
的着法的概率各不同），首页和夜卡上都能选，自由对弈中还能在暂停菜单里中途换档。

**自由对弈。** 标准开局、标准规则、将死获胜，同样使用行动序。

## 功能一览

| | |
| --- | --- |
| 规则 | 完整国际象棋：易位、吃过路兵、升变（四选一）、将死、逼和、三次重复、五十步、子力不足 |
| 行动序 | 每子独立的 `nextAt`；连走两手必须让位；拖到很晚才动会把自己的时间轴往后推 |
| 两种开局 | **远征**（五夜，每夜一个非将死目标，夜与夜之间选星象）与**自由对弈** |
| 一局结束 | 认输、求和（AI 只有在确实劣势时才答应）、重开；将死 / 逼和 / 认输 / 协议和 / 目标达成 / 步数上限，六种收尾都会落到结算卡，写明用时、步数、双方吃子 |
| 悔棋 | 一键回到上一步之前，**对手的应手一起撤回** |
| 记忆 | 远征进度（通过夜数、星象）与设置（画质、音效、语言）刷新后保留 |
| 提示 | 红圈＝敌方会在你回气前先动的格子；被将时王脚下红环脉冲 |
| 上手 | 12 课教程，一课一个机制，可跳着上 |
| 语言 | 10 种：简中、繁中、英、日、韩、西、法、德、葡、俄 |
| 表现 | 4096 px 真迹背景（笔触沿自身方向流动）、360° 环绕视角、抛子抛物线、落地音画打击、胜利全盘星光 |

## 自测证据

下面的数字都由 `tools/` 里的脚本在无头浏览器里跑真实构建得到，不是看截图猜的。这个开发沙箱只有
约 1fps，所以脚本是逐帧步进仿真，而不是「等一会儿再看屏幕」。

```bash
node tools/verify-fixes.cjs        # 14/14 PASS：界面、输入、存档续玩、逐夜配置
node tools/test-i18n.mjs           # 10 语 × 124 键，无缺失、无残留英文
node tools/test-rules.mjs          # 规则：王车易位、吃过路兵、升变、三次重复、五十步
node tools/test-objectives.mjs     # 五夜：每个目标都会触发，每种失败原因都有名字
node tools/sim-nights.mjs          # 用真实引擎逐夜重放（见上表胜率）
node tools/verify-flows.cjs all    # 结束路径：将死、逼和、认输、超时、悔棋、将军、连吃
node tools/verify-closeout.cjs     # 收尾六项：语言、摘星、求和提示、悔棋入口、夜 4 目标
node tools/verify-pages.cjs        # 线上 Pages：版本号、八条音频、能否启动并开局
node tools/i18n-shots.cjs          # 10 语 × 3 屏截图，查版面不查键（每语单进程跑，见文件头注释）
node tools/verify-sky-orbit.cjs    # 4096px 背景、笔触流动、360°/俯仰/缩放环绕
node tools/shots.cjs               # README 六张图，按线上那一版 2 倍重拍
```

证据在 `docs/verify/`：每条主流程一张代表图，加 `flows.jsonl`（22 条断言）与 `closeout.jsonl`（13 条）。
`docs/verify/README.md` 是索引——结论对到文件，也把五个动态项（走子抛物线、吃子碎片、连吃提示、将军
红脉冲、换屏缓动）对到 `docs/demo.mp4` 的秒数与帧号，可以原地逐帧核对。覆盖范围：首页空白处不会误
开局、落点 26px 容错、只有选中棋子后才出现落点圆点、战役进度与设置刷新后保留、每种结束都进同一张
带账结算卡、结算前停留 1 秒、悔棋连对手应手一起回滚、求和被拒有明确一句提示、兵两格越过星也算摘到、
全程无 console 报错。

十语版面走查（en / zh / zh-TW / ja / ko / es / fr / de / pt / ru × 夜卡 / 通关结算卡 / 设置页，390×844）
逐语单独起进程打开看过：德语复合词、俄语变格、日文与繁中长句都没有溢出、没有把按钮挤出屏幕。那 30 张
截图不进仓库（本地留在 `/workspace/media/verify-archive/i18n/`，`tools/i18n-shots.cjs` 随时重拍），
键与文案由 `tools/test-i18n.mjs`（10 语 × 124 键）继续守着。注意每语必须单独起一个进程：同一个浏览器
连着开三页之后渲染进程会被系统回收，`evaluate` 报 `Execution context was destroyed`，那是沙箱内存
问题不是应用报错。

沙箱测不了的：真机帧率（只有软件渲染）、微信开发者工具（小游戏端从未跑过）、iOS Safari 的音频解锁。

## 玩法三句话

1. 点亮棋子，再点亮落点，走法与标准国际象棋一致。
2. 落子后，顶部行动序推进到下一枚棋子。
3. 红圈的落点，是敌方会在你回气之前先动手的格子——踩进去多半要丢子。
4. 吃子能推慢对方的时间轴；自由对弈里将死依然获胜。

## 操作

- **悔棋**：顶栏的 `↺` 回到你上一步之前（对手的应招一起撤回）。
- **设置**：首页左上角。画质 高（阴影 + 最高 2 倍渲染分辨率）/ 低（关阴影、1 倍分辨率，给老手机）；
  音效 开 / 关。两项都记住，首次进入按设备自动选。
- **视角**：拖动环绕 360°（可以转到背面），上下拖动调 8°–85° 俯仰，双指或滚轮推近拉远（近远钳制）；
  双击或点 `⟳` 回到默认座位。背景固定不动，动的是棋盘。

## 运行

纯静态，无构建步骤、无依赖安装，`three.js` 已在 `vendor/` 内本地化：

```bash
git clone https://github.com/bosekongyu1/starry-chess.git
cd starry-chess
python3 -m http.server 8000
# 打开 http://localhost:8000
```

现代浏览器禁止在 `file://` 下加载 ES 模块，所以请用任意静态服务器打开（GitHub Pages 直接以仓库
根目录发布即可）。

## 技术栈

three.js r160（本地化、无 CDN）、原生 JavaScript ES Modules、HTML5 Canvas 2D 界面层、WebGL。

## 许可

[MIT](LICENSE)。
