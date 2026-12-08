# Starry Chess

← Index: [game-hub](https://github.com/bosekongyu1/game-hub) · Status: prototype (web) · Platform: Web

**3D chess where every piece has its own action timeline — no turns — and chess is only the verb,
never the goal.**

![Starry Chess demo](docs/demo.gif)

A single-board chess variant with the full standard rules, rendered in an animated Van Gogh
night sky. There are no turns: every piece carries an action value and becomes ready on its own
clock. Pawns and knights act constantly; queens and kings act rarely.

[Play in your browser](#run-it) · [How the action order works](#how-it-works) · MIT licensed

![Home screen with the action-order demo](docs/screenshots/demo.png)
![Night 1 — gather the stars](docs/screenshots/night.png)
![Mid-game, free play](docs/screenshots/game.png)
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
- **The board floats inside a painted sky.** The board sits inside an oil panorama painted in the
  manner of *The Starry Night* — a double spiral, ringed stars, a cypress and a moonlit village. Its
  own luminance drives a relief pass in the shader, so the impasto ridges catch the light and the
  brushwork still reads when you swing the camera around.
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
| 4 · Night Watch | you are down material | survive to action value 34; black spawns a pawn every 8 |
| 5 · Eclipse | full black court | mate within 20 of your actions; a fallen black piece revives every 8 |

Star signs: **Comet Tail** (captures pull your army forward), **Long Night** (enemy recovery +1),
**Swirl** (pawns may step sideways), **Swift Hoof** (knights recover faster), **Borrow Time** and
**Stillness** (one-shot pushes of the timeline). Difficulty — calm / deep night / eclipse — only
changes the opponent's strength, never the numbers written on the night card.

**Free play.** Standard start position, standard rules, checkmate wins. Same action order.

### Balance

`tools/sim-nights.mjs` plays each night against the real engine and the real per-night AI profile,
with a white policy that plays *the objective* (push the lantern, guard it, take the queen) rather
than a generic search:

```
node tools/sim-nights.mjs --tries 30
```

| Night | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| win rate | 100% | 75% | 60% | 83% | 57% |

The harness mirrors `step()` exactly: only pieces whose `nextAt` has come up may act, two actions in
a row force a hand-over, and acting late pushes your own army back. Simulating with pieces that are
not ready yet hands white free tempo and reports every night as easy — that is the number to
distrust. `--fen 3=<FEN>` / `--limit 3=18` / `--target 4=40` / `--delay 2=2` test a change before you
edit `run.js`; `--fixed` swaps the opponent for an equal-depth, no-noise search when you want a
reproducible number instead of the in-game one.

The in-game opponent is time-budgeted (90–260 ms per move), so its strength — and therefore these
rates — move by about ten points between runs and between machines. Read them as a band, not a
score: the ramp is 100 / 75 / 60 / 83 / 57 on a quiet machine, and night 4 is the flattest of the
five because surviving is easier to play than attacking.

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
- **Camera** — drag to orbit, pinch or scroll to zoom, double-tap to reset.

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

- **three.js r160** (vendored, no CDN) — procedural pieces, night-sky shader, orbit camera
- **JavaScript ES Modules** — no framework, no build step
- **HTML5 Canvas 2D** — the whole UI layer (HUD, sheets, 10-language text) is drawn on a canvas
- **WebGL** — board, lighting, shadows, capture effects
- ~2.7k lines of hand-written source, 660 KB of vendored library, MIT

## Project layout

```
index.html          entry point
main-web.js         boot + error surface
src/rules.js        chess rules (positions, legality, results)
src/ai.js           opponent (action-order search, 4 strengths) + danger hints
src/run.js          The Night Run: nights, objectives, star signs, respawn rules
src/scene3d.js      3D scene: board, pieces, camera, highlights
src/fx.js           per-piece capture effects
src/ui.js           canvas UI + 10-language dictionary
src/app.js          action-order engine, demo loop, input
src/plat-browser.js browser platform layer
audio/              ambient + move/capture/win sounds (mp3)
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

## 三个创新点

- **不是轮流走。** 每枚棋子有自己的 `nextAt`，引擎永远推进到最早的那一个；便宜的子动得勤，
  昂贵的子动得慢。
- **你不动，时间就停。** 你的时钟在你落子前是冻结的，可以慢慢想；压力来自「下一秒谁能动」，
  而不是倒计时。
- **同一时刻可能有多枚己方棋子就绪。** 选择让谁先动就是全部策略：一次好的击破会把对方全队的
  时序往后推，换回一段连走。
- **棋盘浮在一整片油画星空里。** 四周是一张《星月夜》式的油画全景——双旋涡、带光晕的星、柏树和
  山脚的村庄；着色器拿画面本身的明暗当作颜料的起伏重新打光，转动视角时笔触依然立得住。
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
| 4 · 守夜 | 你子力吃亏 | 撑到行动值 34；黑方每 8 个行动值补一枚兵 |
| 5 · 月蚀 | 黑方全员在场 | 在自己的 20 次行动之内将死；黑方每 8 个行动值复活一枚倒下的子 |

星象：**彗尾**（每次吃子拉动己方时序）、**长夜**（敌方回气 +1）、**回旋**（兵可以横走一格）、
**疾蹄**（马回气更快）、**借时**与**静滞**（一次性推动时间轴）。难度「平静 / 深夜 / 月蚀」
只改对手强度，从不改夜卡上写的那些数字。

**自由对弈。** 标准开局、标准规则、将死获胜，同样使用行动序。

## 玩法三句话

1. 点亮棋子，再点亮落点，走法与标准国际象棋一致。
2. 落子后，顶部行动序推进到下一枚棋子。
3. 红圈的落点，是敌方会在你回气之前先动手的格子——踩进去多半要丢子。
4. 吃子能推慢对方的时间轴；自由对弈里将死依然获胜。

## 操作

- **悔棋**：顶栏的 `↺` 回到你上一步之前（对手的应招一起撤回）。
- **设置**：首页左上角。画质 高（阴影 + 最高 2 倍渲染分辨率）/ 低（关阴影、1 倍分辨率，给老手机）；
  音效 开 / 关。两项都记住，首次进入按设备自动选。
- **视角**：拖动旋转、双指或滚轮缩放、双击复位。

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
