/* 生成 README 用的截图。
   用法：先起静态服务器（默认 127.0.0.1:3000），再：
     node tools/shots.cjs                 # 全部
     node tools/shots.cjs game sky        # 只拍这几张（崩了只补拍这一张）
   依赖：puppeteer-core + 本地 chromium（路径可用 CHROME 环境变量覆盖）

   1.5.1 起按 2 倍像素比截（860×1800），并新增 sky.png：对局内转视角压低俯仰，
   让 4096px 真迹的笔触在手机屏上看得清。SHOT_DSF=1 可退回旧的一倍图。

   每一步单开一个页面：沙箱 4GB + SwiftShader，一个页面连着拍七八张之后渲染进程会被
   回收（evaluate 报 Execution context was destroyed，那是沙箱内存问题不是应用报错）。 */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/?debug=1';
const OUT = path.join(__dirname, '..', 'docs');
const DSF = Number(process.env.SHOT_DSF || 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* 每个 step 拿一个干净的页面，自己决定截哪几张 */
const STEPS = {};

STEPS.home = async (p) => {
  await boot(p);
  await p.evaluate(() => window.__game.setLang('en'));
  await p.evaluate(() => window.__game.setQuality('high'));
  await sleep(4500);
  await skyReady(p);
  await sleep(1500);
  await shot(p, 'demo');
};

/* 星空特写：对局内转 40°、压低俯仰，让 4096px 笔触占满上半屏（2x，看清晰度）。
   首页的镜头是演示轨道，拖不动；对局屏的相机才是玩家自己的，所以这张拍在对局里。 */
STEPS.sky = async (p) => {
  await boot(p);
  await p.evaluate(() => { window.__game.setLang('en'); window.__game.setQuality('high'); });
  await skyReady(p);
  await p.evaluate(() => { window.__game.newGame(); window.__game.debug.pauseAI(true); });
  await sleep(2500);
  await drag(p, 170, 120);
  await sleep(1500);
  await shot(p, 'sky');
  log('sky camera ' + JSON.stringify(await cam(p)));
};

/* 对局中：走两手形成中局 */
STEPS.game = async (p) => {
  await boot(p);
  await p.evaluate(() => { window.__game.setLang('en'); window.__game.setQuality('high'); });
  await skyReady(p);
  await sleep(1200);
  await p.evaluate(() => window.__game.newGame());
  await sleep(1800);
  await p.evaluate(() => window.__game.debug.move(12, 28));      // e2-e4
  await sleep(2600);
  await p.evaluate(() => window.__game.debug.move(6, 21));       // Ng1-f3
  await sleep(2600);
  await shot(p, 'game');
};

/* 菜单与设置 */
STEPS.menu = async (p) => {
  await boot(p);
  await p.evaluate(() => { window.__game.setLang('en'); window.__game.setQuality('high'); });
  await skyReady(p);
  await p.evaluate(() => { window.__game.newGame(); window.__game.debug.pauseAI(true); });
  await sleep(2200);
  await click(p, 'menu');
  await sleep(600);
  await shot(p, 'menu');
  await click(p, 'resume');
  await sleep(400);
  await click(p, 'back');
  await sleep(1200);
  await click(p, 'opts');
  await sleep(800);
  await shot(p, 'settings');
};

/* 远征：夜晚列表 / 夜 1 目标条 / 星象二选一 */
STEPS.night = async (p) => {
  await boot(p);
  await p.evaluate(() => { window.__game.setLang('en'); window.__game.setQuality('high'); });
  await skyReady(p);
  await p.evaluate(() => window.__game.debug.startRun(1));
  await sleep(1400);
  await shot(p, 'expedition');
  await p.evaluate(() => window.__game.debug.press('night:0'));
  await sleep(1400);
  await p.evaluate(() => window.__game.debug.press('cardOk'));
  await sleep(1600);
  await p.evaluate(() => { window.__game.debug.pauseAI(true); window.__game.debug.move(12, 20); });  // e2-e3 摘星
  await sleep(2000);
  await shot(p, 'night');
  await p.evaluate(() => window.__game.debug.win());
  await sleep(1600);
  await shot(p, 'boons');
};

/* 吃子特效：手动摆出 Nxd4 的一刀 */
STEPS.capture = async (p) => {
  await boot(p);
  await p.evaluate(() => { window.__game.setLang('en'); window.__game.setQuality('high'); });
  await skyReady(p);
  await p.evaluate(() => { window.__game.debug.pauseAI(true); window.__game.newGame(); });
  await sleep(1600);
  await p.evaluate(() => {
    const g = window.__game.debug;
    g.move(12, 28);       // 1. e4
    g.move(51, 35);       // 1... d5
    g.move(28, 35);       // 2. exd5
  });
  await sleep(600);
  await p.evaluate(() => {
    const g = window.__game.debug;
    g.move(59, 35);       // 2... Qxd5
    g.move(6, 21);        // 3. Nf3
    g.move(35, 27);       // 3... Qd4
  });
  await sleep(600);
  await p.evaluate(() => window.__game.debug.move(21, 27));  // 4. Nxd4 —— 吃掉后
  // 等两个渲染帧：软件渲染下每帧推进 0.06s，正好停在粒子最密的瞬间
  await p.evaluate(() => new Promise((r) => {
    let n = 0;
    const f = () => { n += 1; if (n < 2) requestAnimationFrame(f); else r(); };
    requestAnimationFrame(f);
  }));
  await shot(p, 'capture');
};

function log(s) { console.log(s); }

async function shot(p, name) {
  await p.screenshot({ path: path.join(OUT, 'screenshots', name + '.png') });
  log('  shot ' + name);
}

/* 等模块加载完 */
async function boot(p, tries = 25) {
  for (let i = 0; i < tries; i++) {
    if (await p.evaluate(() => !!(window.__game && window.__game.state))) return true;
    await sleep(800);
  }
  const body = await p.evaluate(() => document.body.innerText.slice(0, 300));
  throw new Error('app did not boot: ' + p.url() + ' | body: ' + body);
}

/* 等 4096px 背景贴图 + 笔触方向场都就位，否则截到的是还没上图的底纹 */
async function skyReady(p, tries = 50) {
  for (let i = 0; i < tries; i++) {
    const ok = await p.evaluate(() => {
      const s = window.__game.scene && window.__game.scene.skyBg;
      return !!(s && s.ready && s.uniforms && s.uniforms.uFlow && s.uniforms.uFlow.value);
    });
    if (ok) return true;
    await sleep(700);
  }
  throw new Error('sky not ready');
}

/* 视角：拖动（CSS 像素） */
async function drag(p, dx, dy) {
  const cx = 215;
  const cy = 430;
  await p.mouse.move(cx, cy);
  await p.mouse.down();
  for (let i = 1; i <= 16; i++) {
    await p.mouse.move(cx + (dx * i) / 16, cy + (dy * i) / 16);
    await sleep(40);
  }
  await p.mouse.up();
  await sleep(1800);
}

const cam = (p) => p.evaluate(() => {
  const c = window.__game.scene.cam;
  return { theta: +c.theta.toFixed(2), phi: +c.phi.toFixed(2), r: +c.radius.toFixed(1) };
});

const click = (p, id) => p.evaluate((id) => {
  const b = window.__game.debug.buttons().find((x) => x.id === id);
  if (!b) throw new Error('no button ' + id);
  return window.__game.debug.tap(b.x + b.w / 2, b.y + b.h / 2);
}, id);

(async () => {
  fs.mkdirSync(path.join(OUT, 'screenshots'), { recursive: true });
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    protocolTimeout: 180000,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
      '--disable-dev-shm-usage', '--hide-scrollbars', '--window-size=430,900'],
  });
  const want = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const names = want.length ? want : Object.keys(STEPS);
  for (const name of names) {
    if (!STEPS[name]) throw new Error('unknown step ' + name + '（可选：' + Object.keys(STEPS).join(' ') + '）');
    let done = false;
    for (let attempt = 1; attempt <= 2 && !done; attempt++) {
      const p = await b.newPage();
      await p.setViewport({ width: 430, height: 900, deviceScaleFactor: DSF });
      const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      try {
        await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await STEPS[name](p);
        done = true;
        log(name + ' ok，报错：' + (errs.join(' | ') || 'none'));
      } catch (e) {
        log(name + ' 第 ' + attempt + ' 次失败：' + e.message.split('\n')[0]);
      } finally {
        await p.close().catch(() => {});
      }
    }
    if (!done) throw new Error(name + ' 两次都失败');
  }
  const files = fs.readdirSync(path.join(OUT, 'screenshots')).filter((f) => f.endsWith('.png'));
  const dims = files.map((f) => {
    const buf = fs.readFileSync(path.join(OUT, 'screenshots', f));
    return f + ' ' + buf.readUInt32BE(16) + 'x' + buf.readUInt32BE(20)
      + ' ' + (buf.length / 1e6).toFixed(2) + 'MB';
  });
  log(dims.join('\n'));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
