/* EZO-1220-02 验收（v1.5.5）：
   ① 触屏横屏 844×390 / 812×375：首页之外的 5 屏（夜晚列表 / 教学 / 暂停菜单 / 夜卡 · 结算卡 / 设置）
      hits() 越界为 0，截图存 docs/verify/；
   ② 竖屏 390×844：全屏 hits() 里 <44 高（或宽）的目标为 0；
   ③ 首屏：resource timing 里没有 night.mp3，首次手势之后才下。
   用法：node tools/verify-1220.cjs   （需要本地 3000 端口在跑 index.html） */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/?debug=1';
const OUT = path.join(__dirname, '..', 'docs', 'verify');
const rows = [];
const add = (id, pass, note) => {
  rows.push({ id, pass, note, at: new Date().toISOString() });
  console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + note);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium', headless: 'new',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
  });

  const open = async (vp) => {
    const p = await b.newPage();
    await p.setViewport(Object.assign({ deviceScaleFactor: 1, isMobile: true, hasTouch: true }, vp));
    await p.goto(URL, { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => window.__game && window.__game.debug && window.__game.debug.view(), { timeout: 120000 });
    await sleep(3500);
    await p.evaluate(() => { window.__game.debug.pauseAI(true); if (window.__game.setQuality) window.__game.setQuality('low'); });
    await sleep(800);
    return p;
  };
  const until = async (p, id) => {
    for (let i = 0; i < 40; i++) {
      if (await p.evaluate((x) => window.__game.debug.buttons().some((h) => h.id === x), id)) return true;
      await sleep(250);
    }
    return false;
  };
  const probe = async (p, W, H) => {
    const o = await p.evaluate(() => {
      const g = window.__game, v = g.debug.view();
      return { screen: v.screen, hits: g.debug.hits().map((h) => ({ id: h.id, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) })) };
    });
    o.oob = o.hits.filter((h) => h.x < 0 || h.y < 0 || h.x + h.w > W || h.y + h.h > H);
    o.small = o.hits.filter((h) => h.h < 44 || h.w < 44);
    return o;
  };
  /* 走一遍：home → opts → lessons → nights → 夜卡 → 对局 → 暂停菜单 → 设置之外都过 */
  const walk = async (p, W, H, label, shots) => {
    const out = {};
    let o = await probe(p, W, H);
    out.home = o;
    await p.evaluate(() => window.__game.debug.press('opts'));
    await sleep(900);
    o = await probe(p, W, H); out.opts = o;
    if (shots) await p.screenshot({ path: path.join(OUT, '60-opts-' + label + '.png') });
    await p.evaluate(() => window.__game.debug.press('optsClose'));
    await sleep(600);
    await p.evaluate(() => window.__game.debug.press('lessons'));
    await sleep(900);
    o = await probe(p, W, H); out.lessons = o;
    if (shots) await p.screenshot({ path: path.join(OUT, '56-lessons-' + label + '.png') });
    await p.evaluate(() => window.__game.debug.press('lessonsBack'));
    await sleep(1000);
    await p.evaluate(() => { window.__game.debug.startRun(1); const r = window.__game.debug.run(); if (r) r.cleared = 9; });
    await sleep(900);
    o = await probe(p, W, H); out.nights = o;
    if (shots) await p.screenshot({ path: path.join(OUT, '55-nights-' + label + '.png') });
    await p.evaluate(() => window.__game.debug.press('night:0'));
    await until(p, 'cardOk');
    await sleep(700);
    o = await probe(p, W, H); out.brief = o;
    if (shots) await p.screenshot({ path: path.join(OUT, '57-brief-' + label + '.png') });
    await p.evaluate(() => window.__game.debug.press('cardOk'));
    await sleep(900);
    o = await probe(p, W, H); out.game = o;
    await p.evaluate(() => window.__game.debug.menu());
    await sleep(900);
    o = await probe(p, W, H); out.menu = o;
    if (shots) await p.screenshot({ path: path.join(OUT, '58-menu-' + label + '.png') });
    await p.evaluate(() => window.__game.debug.close());
    await sleep(700);
    await p.evaluate(() => window.__game.debug.press('home'));
    await sleep(1000);
    await p.evaluate(() => window.__game.debug.press('free'));
    await sleep(1000);
    await p.evaluate(() => window.__game.debug.menu());
    await sleep(900);
    o = await probe(p, W, H); out.freemenu = o;
    await p.evaluate(() => window.__game.debug.close());
    await sleep(500);
    await p.evaluate(() => window.__game.debug.result('win'));
    await sleep(900);
    o = await probe(p, W, H); out.result = o;
    if (shots) await p.screenshot({ path: path.join(OUT, '59-result-' + label + '.png') });
    return out;
  };

  /* ① 横屏两档：越界 0 */
  for (const vp of [{ W: 844, H: 390, shots: true }, { W: 812, H: 375, shots: false }]) {
    const p = await open({ width: vp.W, height: vp.H });
    const r = await walk(p, vp.W, vp.H, vp.W + 'x' + vp.H, vp.shots);
    const names = ['home', 'opts', 'lessons', 'nights', 'brief', 'menu', 'freemenu', 'result'];
    const bad = names.filter((k) => r[k].oob.length);
    const small = names.filter((k) => r[k].small.length);
    add('横屏 ' + vp.W + '×' + vp.H + ' 八屏 hits 越界 0', bad.length === 0,
      bad.length ? bad.map((k) => k + ':' + JSON.stringify(r[k].oob)).join(' ') : '八个状态全部 0 越界（home/opts/lessons/nights/brief/menu/freemenu/result）');
    add('横屏 ' + vp.W + '×' + vp.H + ' 触控目标全部 ≥44', small.length === 0,
      small.length ? small.map((k) => k + ':' + JSON.stringify(r[k].small.map((h) => h.id + ':' + h.w + 'x' + h.h))).join(' ') : '最小命中框 ' + Math.min(...names.flatMap((k) => r[k].hits.map((h) => Math.min(h.w, h.h)))) + 'px');
    await p.close();
  }

  /* ② 竖屏 390×844：所有屏 hits 里 <44 的为 0 */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 2 });
    const r = await walk(p, 390, 844, '390x844', false);
    const names = ['home', 'opts', 'lessons', 'nights', 'brief', 'game', 'menu', 'freemenu', 'result'];
    const small = names.filter((k) => r[k].small.length);
    const oob = names.filter((k) => r[k].oob.length);
    add('竖屏 390×844 九屏 hits <44 为 0', small.length === 0,
      small.length ? small.map((k) => k + ':' + JSON.stringify(r[k].small.map((h) => h.id + ':' + h.w + 'x' + h.h))).join(' ')
        : '九屏（home/opts/lessons/nights/brief/game/menu/freemenu/result）最小命中框 ' + Math.min(...names.flatMap((k) => r[k].hits.map((h) => Math.min(h.w, h.h)))) + 'px');
    add('竖屏 390×844 九屏 hits 越界 0', oob.length === 0, oob.length ? oob.join(' ') : '全部 0 越界');
    await p.close();
  }

  /* ③ 首屏：没有 night.mp3；首次手势后才下 */
  {
    const p = await b.newPage();
    const reqs = [];
    p.on('request', (r) => { if (/night\.mp3/.test(r.url())) reqs.push(r.url()); });
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.goto(URL.replace(/\?debug=1$/, ''), { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => !!document.querySelector('canvas'), { timeout: 120000 });
    await sleep(9000);
    const first = await p.evaluate(() => {
      const res = performance.getEntriesByType('resource').map((x) => ({ n: x.name.split('/').pop(), kb: Math.round((x.encodedBodySize || x.transferSize) / 1024) }));
      return { has: res.some((x) => x.n === 'night.mp3'), total: res.reduce((a, x) => a + x.kb, 0), top: res.sort((a, x) => x.kb - a.kb).slice(0, 5) };
    });
    add('首屏 resource timing 无 night.mp3', !first.has && reqs.length === 0,
      '首屏资源（不含 html 文档）合计 ' + first.total + ' KB；前五：' + first.top.map((x) => x.n + ' ' + x.kb).join(', '));
    await p.touchscreen.tap(195, 760);
    await sleep(4000);
    add('首次手势之后才下 night.mp3', reqs.length > 0, 'tap 后 night.mp3 请求次数 ' + reqs.length);
    await p.close();

    // 首屏加载指示：把天空贴图人为拖慢，贴图到位前 loading=true 且画着三颗呼吸点，到位后为 false
    const p2 = await b.newPage();
    await p2.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p2.setRequestInterception(true);
    p2.on('request', (req) => {
      if (/sky-starry-\d+\.jpg/.test(req.url())) setTimeout(() => req.continue().catch(() => {}), 5000);
      else req.continue().catch(() => {});
    });
    await p2.goto(URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p2.waitForFunction(() => window.__game && window.__game.debug && window.__game.debug.view(), { timeout: 120000 });
    const load0 = await p2.evaluate(() => window.__game.debug.view().loading);
    await sleep(400);
    await p2.screenshot({ path: path.join(OUT, '61-loading-dots-390x844.png'), clip: { x: 0, y: 752, width: 390, height: 92 } });
    let loadEnd = load0;
    for (let i = 0; i < 40 && loadEnd; i++) { await sleep(300); loadEnd = await p2.evaluate(() => window.__game.debug.view().loading); }
    add('首屏加载指示随贴图到位消失', load0 === true && loadEnd === false,
      '贴图拖慢 5 s 时 loading 起始 ' + load0 + ' → 结束 ' + loadEnd + '；示例见 61-loading-dots-390x844.png');
    await p2.close();
  }

  fs.appendFileSync(path.join(OUT, 'verify-1220.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const fail = rows.filter((r) => !r.pass).length;
  console.log('\n' + (rows.length - fail) + '/' + rows.length + ' PASS  →  docs/verify/verify-1220.jsonl');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
