/* 10 语版面走查：每语截「夜卡 / 通关结算卡 / 设置」三张，
   看的是「字有没有被截断、按钮有没有被挤出屏幕」，不是查键（查键是 tools/test-i18n.mjs）。
   用法：node tools/i18n-shots.cjs [lang]     # 不给参数就 10 语全跑
   产物：docs/verify/i18n/<lang>-card.png / -clear.png / -settings.png */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/?debug=1';
const OUT = path.join(__dirname, '..', 'docs', 'verify', 'i18n');
const ALL = ['en', 'zh', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru'];
const ONLY = process.argv[2] || '';
const LANGS = ONLY ? [ONLY] : ALL;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    protocolTimeout: 180000,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const rows = [];
  for (const lang of LANGS) {
    const p = await b.newPage();
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    const G = (fn, ...a) => p.evaluate(fn, ...a);
    const boot = async () => {
      for (let i = 0; i < 30; i++) {
        if (await G(() => !!(window.__game && window.__game.debug))) return true;
        await sleep(600);
      }
      throw new Error('boot failed ' + errs.join(' | '));
    };
    /* 按钮表是绘制时写的：循环推帧直到目标按钮存在 */
    const until = async (id, tries = 40) => {
      for (let i = 0; i < tries; i++) {
        const has = await G((x) => window.__game.debug.buttons().some((b) => b.id === x), id);
        if (has) return true;
        await G(() => window.__game.debug.step(1 / 30, 3));
        await sleep(120);
      }
      return false;
    };
    const shot = (name) => p.screenshot({ path: path.join(OUT, lang + '-' + name + '.png') });

    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await boot();
    await G((l) => {
      localStorage.clear();
      window.__game.setLang(l);
      window.__game.setQuality('low');
      window.__game.debug.loop(false);
      if (window.__game.debug.raf) window.__game.debug.raf(false);
    }, lang);

    // 1) 夜卡（文案最长的屏）
    await until('start');
    await G(() => window.__game.debug.hit('start'));
    await until('night:0');
    await G(() => window.__game.debug.press('night:0'));
    const cardOk = await until('cardOk');
    await sleep(400);
    await shot('card');

    // 2) 通关结算卡（带用时/步数/吃子三格）
    if (cardOk) {
      await G(() => { window.__game.debug.press('cardOk'); });
      await until('menu');
      await G(() => { window.__game.debug.pauseAI(true); window.__game.debug.win(); });
      for (let i = 0; i < 18; i++) { await G(() => window.__game.debug.step(1 / 30, 4)); await sleep(80); }
      await shot('clear');
    }

    // 3) 设置（语言名 + 开关标签最长的一屏）
    await until('home2');
    await G(() => window.__game.debug.hit('home2'));
    await until('opts');
    await G(() => window.__game.debug.hit('opts'));
    for (let i = 0; i < 8; i++) { await G(() => window.__game.debug.step(1 / 30, 3)); await sleep(80); }
    await shot('settings');

    rows.push({ lang, cardOk, err: errs.join(' | ') || 'none' });
    console.log(lang + '  card=' + (cardOk ? 'ok' : 'MISS') + '  console=' + (errs.join(' | ') || 'clean'));
    await p.close();
  }
  await b.close();
  const bad = rows.filter((r) => !r.cardOk || r.err !== 'none');
  console.log(bad.length ? 'PROBLEM: ' + JSON.stringify(bad) : 'ALL LANGS SHOT');
})();
