/* 演示片逐帧录制（沙箱只有 ~1fps，实时录屏必然卡成 PPT）。
   做法：每帧用固定 dt 重渲染一次再截图，最后 ffmpeg 按 10fps 拼片。
   用法：
     node tools/demo-capture.cjs              # 全部片段
     node tools/demo-capture.cjs 02-capture   # 只录一段（推荐：崩了只重录这一段）
   产物：/tmp/demo/<clip>/f####.png */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/?debug=1';
const ROOT = process.env.DEMO_DIR || '/tmp/demo';
const FPS = Number(process.env.DEMO_FPS || 8);
const DT = 1 / FPS;
const ONLY = process.argv[2] || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CLIPS = {};

/* 首页：呼吸镜头 + 行动序演示 */
CLIPS['00-home'] = async (h) => {
  await h.sub('Starry Chess — a chess variant with no turns, floating in a Van Gogh sky');
  await h.grab(20);
};

/* 1b) 背景：4096px 真迹 → 笔触沿自身方向流动（4 倍速演示）→ 环绕视角 → 缩放 → 回正 */
CLIPS['10-sky'] = async (h) => {
  await h.game();
  await h.sub('The backdrop is the real 4096 px painting, not a stretched thumbnail');
  await h.grab(8);
  /* 沙箱里天空时钟按每帧 0.125s 走，真实约 5 px/s 的位移在 8fps 片子里太细；
     4 倍速只是把同一个流动快放，形状与方向都不改 */
  await h.js(() => window.__game.debug.skySpeed(4));
  await h.sub('Its paint slides along each brushstroke (shown at 4×): small arcs fast, big swirls slow');
  await h.grab(22);
  await h.js(() => window.__game.debug.skySpeed(1));
  await h.sub('The camera is yours — drag to swing a full 360° around the board');
  await h.p.mouse.move(195, 430);
  await h.p.mouse.down();
  for (let i = 1; i <= 26; i++) {
    await h.p.mouse.move(195 + (210 * i) / 26, 430 + (70 * i) / 26);
    await h.grab(1);
  }
  await h.p.mouse.up();
  await h.grab(4);
  const cam = await h.js(() => {
    const c = window.__game.scene.cam;
    return { theta: +c.theta.toFixed(2), phi: +c.phi.toFixed(2), r: +c.radius.toFixed(1) };
  });
  console.log('  orbit ->', JSON.stringify(cam));
  await h.sub('Tilt for 9°–80° of pitch, pinch or wheel to zoom, ⟳ snaps back');
  for (let i = 0; i < 2; i++) { await h.p.mouse.wheel({ deltaY: -120 }); await h.grab(3); }
  await h.grab(4);
  const hits = await h.js(() => window.__game.debug.hits());
  const reset = hits.find((x) => x.id === 'reset');
  if (reset) {
    await h.p.mouse.click(reset.x + reset.w / 2, reset.y + reset.h / 2);
    await h.grab(8);
  } else {
    console.log('  WARN: no reset button in hits()');
  }
};

/* 1) 选子 → 落点圆点与危险环 → 落子 → 时间轴推进 */
CLIPS['01-order'] = async (h) => {
  await h.sub('No turns: every piece carries its own action value');
  await h.game();
  await h.grab(8);
  await h.js(() => window.__game.debug.sel(12));                       // e2 兵
  await h.grab(18);
  await h.sub('Tap a piece, then a highlighted square');
  await h.js(() => window.__game.debug.move(12, 28));                   // e2-e4
  await h.grab(20);
  await h.sub('Red rings: squares where the enemy acts again before you recover');
  await h.js(() => window.__game.debug.sel(19));                        // d2 兵，露一次危险环
  await h.grab(16);
  await h.js(() => window.__game.debug.move(19, 35));
  await h.grab(18);
};

/* 2) 吃子：落地、破碎、音效同一帧 */
CLIPS['02-capture'] = async (h) => {
  await h.sub('A capture: impact, shards and sound land on the same frame');
  await h.game();
  await h.js(() => window.__game.debug.force([
    { t: 'p', c: 'w', sq: 28 }, { t: 'k', c: 'w', sq: 4 },
    { t: 'p', c: 'b', sq: 35 }, { t: 'k', c: 'b', sq: 60 }, { t: 'r', c: 'b', sq: 63 },
  ], 0));
  await h.grab(8);
  await h.js(() => window.__game.debug.sel(28));
  await h.grab(12);
  await h.js(() => window.__game.debug.move(28, 35));
  await h.grab(18);
  await h.sub('The fallen piece tips over — and the enemy timeline is pushed back');
  await h.grab(16);
};

/* 3) 将军：红环 + 王脉冲 */
/* 2b) 连吃：连续两手吃子 → 画面正中跳出「连吃 ×2」 */
CLIPS['09-combo'] = async (h) => {
  await h.sub('Take twice in a row and the board calls it out');
  await h.game();
  await h.js(() => window.__game.debug.force([
    { t: 'r', c: 'w', sq: 32 }, { t: 'k', c: 'w', sq: 4 },
    { t: 'p', c: 'b', sq: 33 }, { t: 'p', c: 'b', sq: 41 },
    { t: 'k', c: 'b', sq: 62 },
  ], 0));
  await h.grab(8);
  await h.js(() => window.__game.debug.move(32, 33));      // 车 a5 吃 b5 兵
  await h.grab(20);
  await h.js(() => window.__game.debug.move(33, 41));      // 车 b5 再吃 b6 兵
  await h.grab(14);
  await h.sub('Two in a row — streak, chime and the enemy timeline both react');
  await h.grab(14);
};

CLIPS['03-check'] = async (h) => {
  await h.sub('Check: the king pulses red and the threat is on the board');
  await h.game();
  await h.js(() => window.__game.debug.force([
    { t: 'k', c: 'w', sq: 4 }, { t: 'r', c: 'b', sq: 60 }, { t: 'k', c: 'b', sq: 56 },
  ], 0));
  await h.grab(18);
  await h.sub('Every piece has a clock — the rooks keep coming back');
  await h.grab(16);
};

/* 4) 战役：夜晚列表 → 进夜 → 通关夜卡 → 星象二选一 */
CLIPS['04-night'] = async (h) => {
  await h.sub('Expedition: five nights, each with a goal that is not checkmate');
  /* 换屏压暗只有 300ms，按真实时间推进：逐帧截图一帧就要 2-4s，抓不到中间态。
     录制时把遮罩放慢到 20s（等于 6 倍慢动作），片子里就看得到「压暗 → 换场 → 亮回来」。 */
  await h.js(() => window.__game.debug.fadeMs(20000));
  await h.js(() => window.__game.debug.hit('start'));
  await h.grab(10);
  await h.js(() => window.__game.debug.fadeMs(300));
  await sleep(800);
  await h.sub('Every night says out loud what you have to do');
  await h.grab(16);
  /* 点夜卡进棋盘：rAF 关着的时候 ui.buttons() 要等一帧才建好，press 可能点空，
     所以「点一下、走两帧、再看屏幕」循环到真的进 game；s 还是 null 时调 win() 会抛
     Cannot read properties of null (reading 'mine')。 */
  for (let i = 0; i < 8; i++) {
    const scr = await h.js(() => window.__game.debug.press('night:0'));
    await h.grab(2);
    if (scr === 'game' || await h.js(() => window.__game.debug.view().screen) === 'game') break;
  }
  await h.grab(10);
  await h.js(() => { if (window.__game.debug.state().card) window.__game.debug.press('cardOk'); });
  await h.grab(3);
  await sleep(600);
  console.log('  night state hasState=' + await h.js(() => window.__game.debug.state().hasState));
  await h.js(() => { window.__game.debug.pauseAI(true); window.__game.debug.win(); });
  await sleep(1300);
  await h.grab(8);
  await h.sub('Clear it and you pick one of two star signs');
  await h.grab(14);
  await h.js(() => window.__game.debug.press('boon:0'));
  await h.grab(10);
  await sleep(800);
  await h.sub('The star sign carries into the next night');
  await h.grab(12);
};

/* 5) 教程：可乱序选课，一课一个机制 */
CLIPS['05-lesson'] = async (h) => {
  await h.sub('12 lessons, one mechanic each — playable in any order');
  await h.js(() => window.__game.debug.hit('home2'));
  await sleep(700);
  await h.js(() => window.__game.debug.hit('lessons'));
  await h.grab(10);
  await sleep(700);
  await h.js(() => window.__game.debug.lesson(2));
  await h.grab(14);
  await sleep(700);
  const mv = await h.js(() => {
    const d = window.__game.debug;
    for (const pc of d.pieces().filter((x) => x[1] === 'w')) {
      const l = d.legal(pc[2]);
      if (l.length) { d.sel(pc[2]); return { from: pc[2], to: l[0].to }; }
    }
    return null;
  });
  await h.grab(12);
  if (mv) {
    await h.sub('Tap the glowing piece, then the glowing square');
    await h.js((m) => window.__game.debug.move(m.from, m.to), mv);
    await h.grab(14);
    await sleep(900);
    await h.grab(10);
  }
};

/* 6) 设置与语言 */
CLIPS['06-settings'] = async (h) => {
  await h.sub('Quality, sound and 10 languages — remembered between visits');
  await h.js(() => window.__game.debug.hit('home2'));
  await sleep(700);
  await h.js(() => window.__game.debug.hit('opts'));
  await h.grab(12);
  await h.js(() => window.__game.setLang('zh'));
  await h.grab(12);
  await h.js(() => window.__game.setLang('ja'));
  await h.grab(10);
  await h.js(() => window.__game.setLang('en'));
  await h.grab(8);
};

/* 7) 自由对弈的将死结算卡 */
CLIPS['07-mate'] = async (h) => {
  await h.sub('Free play: standard chess, checkmate still wins');
  await h.game();
  await h.js(() => window.__game.debug.force([
    { t: 'k', c: 'w', sq: 45 }, { t: 'q', c: 'w', sq: 53 },
    { t: 'k', c: 'b', sq: 63 }, { t: 'p', c: 'b', sq: 55 },
  ], 0));
  await h.grab(10);
  await h.js(() => window.__game.debug.sel(53));
  await h.grab(8);
  await h.js(() => window.__game.debug.move(53, 54, 'q'));
  await h.grab(12);
  await sleep(1600);                       // 1s 停留（真实定时器）
  await h.grab(6);
  await h.sub('Every ending lands on one card: time, moves, captures');
  await h.grab(14);
};

/* 8) 悔棋：一手连对手应手一起退 */
CLIPS['08-undo'] = async (h) => {
  await h.sub('Undo rewinds your move and the reply together');
  await h.game();
  await h.js(() => window.__game.debug.pauseAI(false));
  await h.js(() => window.__game.debug.move(12, 28));
  await h.grab(14);
  for (let i = 0; i < 12; i++) {
    const ply = await h.js(() => window.__game.debug.view().ply);
    if (ply >= 2) break;
    await h.grab(3);
    await sleep(400);
  }
  await h.grab(8);
  await h.js(() => { window.__game.debug.pauseAI(true); window.__game.debug.press('undo'); });
  await h.grab(14);
  await h.sub('Back to the start position, nothing half-undone');
  await h.grab(10);
};

async function bootPage(b) {
  const p = await b.newPage();
  await p.setViewport({ width: Number(process.env.DEMO_W || 390), height: Number(process.env.DEMO_H || 844), deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  /* 字幕条画进页面里，截图自带，不依赖 ffmpeg 字体 */
  await p.evaluateOnNewDocument(() => {
    window.__sub = (txt) => {
      let d = document.getElementById('cap-sub');
      if (!d) {
        d = document.createElement('div');
        d.id = 'cap-sub';
        d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:14px 18px 22px;'
          + 'font:600 13px/1.45 -apple-system,"Segoe UI",Roboto,sans-serif;color:#f6ead0;text-align:center;'
          + 'background:linear-gradient(180deg,rgba(3,6,14,0) 0%,rgba(3,6,14,0.8) 52%,rgba(3,6,14,0.95) 100%);'
          + 'letter-spacing:0.2px;pointer-events:none;';
        document.body.appendChild(d);
      }
      d.textContent = txt;
    };
  });
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 30; i++) {
    if (await p.evaluate(() => !!(window.__game && window.__game.debug))) break;
    await sleep(600);
  }
  await p.evaluate(() => {
    localStorage.clear();
    window.__game.setLang('en');
    window.__game.setQuality('high');
    /* 关掉 rAF：镜头/动画都由 debug.step 显式推进，主线程不再被 1fps 的渲染循环占满，
       每帧从 ~4s 降到 ~1s（实测 step 0.5s + 截图 0.45s） */
    window.__game.debug.loop(false);
    window.__game.debug.raf(false);
  });
  await sleep(1200);
  return { p, errs };
}

(async () => {
  fs.mkdirSync(ROOT, { recursive: true });
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    protocolTimeout: 240000,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--window-size=430,900'],
  });
  const names = ONLY ? [ONLY] : Object.keys(CLIPS);
  let total = 0;
  for (const name of names) {
    const dir = path.join(ROOT, name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const { p, errs } = await bootPage(b);
    let n = 0;
    const h = {
      p,
      js: (fn, ...a) => p.evaluate(fn, ...a),
      sub: (s) => p.evaluate((x) => window.__sub(x), s),
      /* 用 page.screenshot 而不是 canvas.toDataURL：
         3D 是 WebGL 画布合成到页面上的，toDataURL 拿到的 #stage 里没有那一层（会是一块白）。
         rAF 关掉之后截一张约 0.45s，可以接受。 */
      async grab(count = 1) {
        for (let i = 0; i < count; i++) {
          const ts = Date.now();
          await p.evaluate((d) => window.__game.debug.step(d, 1), DT);
          await p.screenshot({ path: path.join(dir, 'f' + String(n).padStart(4, '0') + '.png') });
          n += 1;
          if (process.env.DEMO_LOG) console.log('  f' + n + ' ' + (Date.now() - ts) + 'ms');
        }
      },
      async game() {
        await p.evaluate(() => { window.__game.debug.loop(false); window.__game.debug.hit('free'); });
        for (let i = 0; i < 20; i++) {
          if (await p.evaluate(() => window.__game.debug.view().screen === 'game')) break;
          await p.evaluate(() => window.__game.debug.step(1 / 30, 2));
          await sleep(250);
        }
        await p.evaluate(() => window.__game.debug.pauseAI(true));
      },
    };
    const t0 = Date.now();
    await CLIPS[name](h);
    total += n;
    console.log(name + ': ' + n + ' 帧（' + (n / FPS).toFixed(1) + 's），用时 '
      + ((Date.now() - t0) / 1000).toFixed(0) + 's，报错：' + (errs.join(' | ') || 'none'));
    await p.close();
  }
  console.log('合计 ' + total + ' 帧 = ' + (total / FPS).toFixed(1) + 's @ ' + FPS + 'fps');
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
