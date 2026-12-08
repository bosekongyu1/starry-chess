/* 生成 README 用的截图与 GIF。
   用法：先起静态服务器（默认 127.0.0.1:3000），再 node tools/shots.js
   依赖：puppeteer-core + 本地 chromium（路径可用 CHROME 环境变量覆盖） */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/';
const OUT = path.join(__dirname, '..', 'docs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(path.join(OUT, 'screenshots'), { recursive: true });
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--window-size=430,900'],
  });
  const p = await b.newPage();
  await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));

  /* 等模块加载完 */
  async function boot(tries = 20) {
    for (let i = 0; i < tries; i++) {
      if (await p.evaluate(() => !!(window.__game && window.__game.state))) return true;
      await sleep(800);
    }
    const body = await p.evaluate(() => document.body.innerText.slice(0, 300));
    throw new Error('app did not boot: ' + p.url() + ' | body: ' + body + ' | errs: ' + errs.join(' ~ '));
  }

  /* 1. 首页：行动序演示 */
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await boot();
  await sleep(1000);
  await p.evaluate(() => window.__game.setLang('en'));
  await p.evaluate(() => window.__game.setQuality('high'));
  await sleep(4200);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'demo.png') });

  /* 2. 对局中：走两手形成中局 */
  await p.evaluate(() => window.__game.newGame());
  await sleep(1500);
  await p.evaluate(() => window.__game.debug.move(12, 28));      // e2-e4
  await sleep(2600);
  await p.evaluate(() => window.__game.debug.move(6, 21));       // Ng1-f3
  await sleep(2600);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'game.png') });

  /* 2b. 菜单与设置面板 */
  const click = async (id) => p.evaluate((id) => {
    const b = window.__game.debug.buttons().find((x) => x.id === id);
    if (!b) return null;
    return window.__game.debug.tap(b.x + b.w / 2, b.y + b.h / 2);
  }, id);

  await click('menu');
  await sleep(500);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'menu.png') });
  await click('resume');
  await sleep(300);
  await click('back');
  await sleep(900);
  await click('opts');
  await sleep(600);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'settings.png') });
  await click('optsClose');
  await sleep(300);

  /* 2c. 远征：夜晚列表 / 目标条 / 星象
     注意：startRun 现在先落到「五夜列表」屏，要点 night:0 才真的进棋盘，
     否则 s 还是 null，后面调 win() 会抛错（shots 曾在这里整条脚本挂掉）。 */
  await p.evaluate(() => window.__game.debug.startRun(1));
  await sleep(900);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'expedition.png') });
  await p.evaluate(() => window.__game.debug.press('night:0'));
  await sleep(1200);
  await p.evaluate(() => window.__game.debug.press('cardOk'));
  await sleep(1200);
  await p.evaluate(() => { window.__game.debug.pauseAI(true); window.__game.debug.move(12, 20); });  // e2-e3 摘星
  await sleep(1800);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'night.png') });
  await p.evaluate(() => window.__game.debug.win());
  await sleep(1400);
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'boons.png') });
  await p.evaluate(() => window.__game.debug.hit('home2'));
  await sleep(900);

  /* 3. 吃子特效：手动摆出 exd5 的一刀 */
  await p.evaluate(() => {
    window.__game.debug.pauseAI(true);
    window.__game.newGame();
  });
  await sleep(1200);
  await p.evaluate(() => {
    const g = window.__game.debug;
    g.move(12, 28);       // 1. e4
    g.move(51, 35);       // 1... d5
    g.move(28, 35);       // 2. exd5
  });
  await sleep(500);
  await p.evaluate(() => {
    const g = window.__game.debug;
    g.move(59, 35);       // 2... Qxd5
    g.move(6, 21);        // 3. Nf3
    g.move(35, 27);       // 3... Qd4
  });
  await sleep(500);
  await p.evaluate(() => window.__game.debug.move(21, 27));  // 4. Nxd4 —— 吃掉后
  // 等两个渲染帧：软件渲染下每帧推进 0.06s，正好停在粒子最密的瞬间
  await p.evaluate(() => new Promise((r) => {
    let n = 0;
    const f = () => { n += 1; if (n < 2) requestAnimationFrame(f); else r(); };
    requestAnimationFrame(f);
  }));
  await p.screenshot({ path: path.join(OUT, 'screenshots', 'capture.png') });
  await p.evaluate(() => window.__game.debug.pauseAI(false));

  /* 4. demo.gif：录首页演示 */
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await boot();
  await sleep(1600);
  await p.evaluate(() => window.__game.setLang('en'));
  await p.evaluate(() => window.__game.setQuality('high'));
  const frames = [];
  for (let i = 0; i < 16; i++) {
    frames.push(await p.screenshot({ encoding: 'base64' }));
    await sleep(400);
  }
  fs.mkdirSync('/tmp/shotframes', { recursive: true });
  frames.forEach((d, i) => fs.writeFileSync(`/tmp/shotframes/f${String(i).padStart(3, '0')}.png`, Buffer.from(d, 'base64')));

  console.log('errors:', errs.length ? errs.join('|') : 'none');
  await b.close();
})();
