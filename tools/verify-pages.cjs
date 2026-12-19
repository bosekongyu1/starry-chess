/* GitHub Pages 线上实测（推送后跑）：线上是不是新版本 + 音频/资源能不能取到 + 能不能开局
   用法：node tools/verify-pages.cjs [baseUrl]
        默认 https://bosekongyu1.github.io/starry-chess/
   产物：docs/verify/pages.jsonl + docs/verify/31-pages.png */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const BASE = (process.argv[2] || process.env.PAGES_URL || 'https://bosekongyu1.github.io/starry-chess/').replace(/\/?$/, '/');
const OUT = path.join(__dirname, '..', 'docs', 'verify');
const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];
const ok = (id, pass, note) => { rows.push({ id, pass, note }); console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + note); };

const AUDIO = ['move', 'capture', 'captureBig', 'check', 'combo', 'night', 'slam', 'win'];

async function head(rel, opts = {}) {
  const t0 = Date.now();
  const res = await fetch(BASE + rel, { ...opts, redirect: 'follow' });
  const buf = opts.method === 'HEAD' ? null : Buffer.from(await res.arrayBuffer());
  return {
    status: res.status,
    type: res.headers.get('content-type') || '',
    len: buf ? buf.length : Number(res.headers.get('content-length') || 0),
    ranges: res.headers.get('accept-ranges') || '',
    text: buf && /text|json|javascript|svg/.test(res.headers.get('content-type') || '') ? buf.toString('utf8') : '',
    ms: Date.now() - t0,
  };
}

async function httpChecks() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const runSrc = fs.readFileSync(path.join(ROOT, 'src', 'run.js'), 'utf8');
  const wantTarget = (runSrc.match(/target:\s*(\d+)/g) || []).join(',');
  const wantVer = pkg.version;

  const home = await head('');
  ok('24  首页 200', home.status === 200 && /Starry Chess/.test(home.text),
    `HTTP ${home.status} ${home.len}B ${home.ms}ms`);

  const mods = ['src/app.js', 'src/rules.js', 'src/run.js', 'src/ui.js', 'vendor/three.module.min.js'];
  const modBad = [];
  for (const m of mods) {
    const r = await head(m);
    if (r.status !== 200 || r.len < 1000) modBad.push(`${m}=${r.status}/${r.len}B`);
  }
  ok('25  代码与 three.js 全拿到', modBad.length === 0, modBad.length ? modBad.join(' ') : `${mods.length} 个模块全 200`);

  /* 线上跑的是不是这次的新代码：run.js 里的夜 4 目标 + package.json 版本号 */
  const liveRun = await head('src/run.js');
  const liveTarget = (liveRun.text.match(/target:\s*(\d+)/g) || []).join(',');
  const livePkg = await head('package.json');
  const ver = (() => { try { return JSON.parse(livePkg.text).version; } catch { return '?'; } })();
  ok('26  线上就是新版本（夜 4 目标 / 版本号）',
    liveRun.status === 200 && liveTarget === wantTarget && ver === wantVer,
    `线上 ${liveTarget} · v${ver} ／ 本地 ${wantTarget} · v${wantVer}`);

  const audioBad = [];
  for (const a of AUDIO) {
    const r = await head(`audio/${a}.mp3`);
    if (r.status !== 200 || !/audio|mpeg|octet/.test(r.type) || r.len < 5000) audioBad.push(`${a}=${r.status}/${r.len}B/${r.type}`);
  }
  ok('27  八条音频全部可取', audioBad.length === 0,
    audioBad.length ? audioBad.join(' ') : AUDIO.map((a) => a).join(' '));

  const media = [['docs/demo.mp4', 1000000], ['docs/demo.gif', 1000000], ['docs/verify/30-dynamics.png', 100000], ['favicon.svg', 200]];
  const mediaBad = [];
  for (const [m, min] of media) {
    const r = await head(m, { headers: { Range: 'bytes=0-2047' } });
    if (!(r.status === 200 || r.status === 206) || r.len < 100) mediaBad.push(`${m}=${r.status}/${r.len}B`);
  }
  ok('28  演示片与证据图可取（含 Range）', mediaBad.length === 0,
    mediaBad.length ? mediaBad.join(' ') : media.map((m) => m[0]).join(' '));
}

async function browserChecks() {
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    protocolTimeout: 240000,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--window-size=430,900'],
  });
  const p = await b.newPage();
  await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
  const errs = [], bad = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)); });
  p.on('requestfailed', (r) => bad.push(`${r.url().replace(BASE, '')} ${r.failure() && r.failure().errorText}`));
  p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.url().replace(BASE, '')} ${r.status()}`); });
  const G = (fn, ...a) => p.evaluate(fn, ...a);
  const frames = (n = 3) => G((k) => window.__game.debug.step(1 / 30, k), n);
  const until = async (fn, tries = 24) => {
    for (let i = 0; i < tries; i++) {
      const v = await G(fn).catch(() => null);
      if (v) return v;
      await frames(4);
      await sleep(150);
    }
    return null;
  };

  await p.goto(BASE + '?debug=1', { waitUntil: 'domcontentloaded', timeout: 90000 });
  let booted = false;
  for (let i = 0; i < 30; i++) {
    if (await G(() => !!(window.__game && window.__game.debug)).catch(() => false)) { booted = true; break; }
    await sleep(600);
  }
  ok('29  线上页面能启动（three.js 无报错）', booted && errs.length === 0,
    booted ? (errs.length ? errs.slice(0, 3).join(' | ') : '零 pageerror') : '启动失败');

  /* 沙箱 1fps：关掉自走渲染，改逐帧步进；老版本没有这两个钩子，判空 */
  await G(() => { window.__game.setQuality('low'); const d = window.__game.debug; if (d.loop) d.loop(false); if (d.raf) d.raf(false); });
  await sleep(500);
  const home = await G(() => window.__game.debug.view().screen);
  ok('30  落在首页', home === 'home', 'screen=' + home);

  /* 音频真的能解码（光 200 不等于能播） */
  const playable = await G(async () => {
    const one = (n) => new Promise((res) => {
      const a = new Audio(`./audio/${n}.mp3`);
      a.preload = 'auto';
      const done = (v) => { a.oncanplaythrough = a.onerror = null; res(v); };
      a.oncanplaythrough = () => done('ok');
      a.onerror = () => done('error');
      setTimeout(() => done(a.readyState >= 3 ? 'ok' : 'timeout'), 8000);
      a.load();
    });
    const out = {};
    for (const n of ['move', 'check', 'night']) out[n] = await one(n);
    return out;
  });
  ok('31  音频在线上能解码', Object.values(playable).every((v) => v === 'ok'), JSON.stringify(playable));

  /* 首页「自由对局」按钮：hit('free') 直接进对局屏（换屏有 300ms 淡出，靠 until 轮询） */
  const started = await G(() => window.__game.debug.hit('free'));
  const game = await until(() => (window.__game.debug.view().screen === 'game' ? 'game' : null));
  await frames(6);
  ok('32  线上能开局（点击 → 对局屏 → 棋盘渲染）', game === 'game',
    '点击后返回 screen=' + started + '，轮询到 screen=' + game);

  /* 线上真下一盘的第 1 夜：进战役 → 夜 1 卡片 → 开局 → 找一枚能走的子走一步 */
  await G(() => { window.__game.debug.close(); window.__game.debug.hit('start'); });
  const nights = await until(() => (window.__game.debug.view().screen === 'nights' ? 'nights' : null));
  await G(() => window.__game.debug.press('night:0'));
  const nc = await until(() => (window.__game.debug.view().night ? window.__game.debug.view().night.i : null));
  await G(() => window.__game.debug.press('cardOk'));
  const inNight = await until(() => (window.__game.debug.view().screen === 'game' ? 'game' : null));
  const play = await G(() => {
    const d = window.__game.debug;
    const before = d.view().ply;
    const stars = ((d.obj() || {}).stars || []).length;
    const target = (d.obj() || {}).target;
    let moved = null;
    for (let sq = 0; sq < 64; sq++) {
      const l = d.legal(sq);
      if (l && l.length) { d.move(sq, l[0].to); moved = sq + '>' + l[0].to; break; }
    }
    return { before, after: d.view().ply, stars, target, moved };
  });
  await frames(6);
  await p.screenshot({ path: path.join(OUT, '31-pages.png') });
  ok('33  线上第 1 夜能真走一步（星标 3 颗、行动序推进）',
    nights === 'nights' && nc === 1 && inNight === 'game' && play.stars === 3 && play.after > play.before,
    `夜晚列表=${nights} 夜=${nc} 开局=${inNight} 星=${play.stars} 走法=${play.moved} ply ${play.before}→${play.after}`);

  const lost = bad.filter((s) => !/favicon|\.map\b/.test(s));
  ok('34  全程无 4xx/5xx 资源', lost.length === 0, lost.length ? lost.slice(0, 4).join(' | ') : '零失败请求');
  await b.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  console.log('BASE = ' + BASE);
  await httpChecks();
  try {
    await browserChecks();
  } catch (e) {
    ok('29!  浏览器段异常', false, String(e.message).slice(0, 160));
  }
  const fail = rows.filter((r) => !r.pass).length;
  fs.writeFileSync(path.join(OUT, 'pages.jsonl'),
    rows.map((r) => JSON.stringify({ ...r, at: new Date().toISOString(), base: BASE })).join('\n') + '\n');
  console.log(`\n${rows.length - fail}/${rows.length} PASS  →  docs/verify/pages.jsonl`);
  process.exit(fail ? 1 : 0);
})();
