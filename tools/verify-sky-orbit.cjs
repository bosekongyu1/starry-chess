/* 背景星空 + 环形视角的取证脚本
   产出（默认写进 docs/verify/）：
     45-sky-home-2560x1600.png   2560×1600 首页
     46-sky-game-2560x1600.png   2560×1600 对局内
     47-sky-game-430x900.png     手机竖屏对局（2x，看笔触锐度）
     48-sky-flow-5s.gif          星空流动 5 秒（逐帧步进，正好 5.0s 的星空时钟）
     50-sky-flow-swirl.gif       同一批帧，取一个涡旋的近景（看弧线是不是顺着自己转）
     49-orbit-reset.gif          转一圈 → 俯仰 → 缩放 → 中途点选 → 回正
   用法：node tools/verify-sky-orbit.cjs [--out docs/verify] [--keep-frames]
   依赖 puppeteer-core（与其它 verify-* 脚本同源）+ ffmpeg（GIF 合成，缺了就只留帧） */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PP = '/tmp/pp/node_modules/puppeteer-core';
const puppeteer = require(PP);

const argv = process.argv.slice(2);
const outArg = argv.indexOf('--out');
const OUT = path.resolve(outArg >= 0 ? argv[outArg + 1] : 'docs/verify');
const URL = process.env.URL || 'http://127.0.0.1:3000/?debug=1';
const FRAMES = path.join('/tmp', 'sky-orbit-frames');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(browser, w, h, dsf) {
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dsf });
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(3000);
  // 沙箱只有 3 核，自动画质会判成 low；取证统一按高画质跑
  await page.evaluate(() => window.__game.setQuality('high'));
  await sleep(11000);
  page.__errs = errs;
  return page;
}

async function enterNight(page) {
  await page.evaluate(() => window.__game.debug.startRun(1));
  await sleep(2500);
  await page.evaluate(() => window.__game.debug.hit('night:0'));
  await sleep(3000);
  await page.evaluate(() => window.__game.debug.hit('cardOk'));
  await sleep(5000);
}

async function sampleFps(page) {
  return page.evaluate(() => new Promise((res) => {
    let n = 0;
    const t0 = performance.now();
    function f() {
      n++;
      if (performance.now() - t0 < 8000) requestAnimationFrame(f);
      else res(+(n / ((performance.now() - t0) / 1000)).toFixed(2));
    }
    requestAnimationFrame(f);
  }));
}

function gif(frames, out, fps, vf) {
  const files = fs.readdirSync(frames).filter((f) => f.endsWith('.png')).sort();
  if (!files.length) return false;
  try {
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-framerate', String(fps), '-i', path.join(frames, '%02d.png'),
      '-vf', vf, '-loop', '0', out,
    ], { stdio: 'inherit' });
    return true;
  } catch (e) {
    console.log('GIF 合成失败（ffmpeg）:', e.message);
    return false;
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
  });

  /* ---- 2560×1600 静帧 ---- */
  let page = await boot(browser, 2560, 1600, 1);
  await page.screenshot({ path: path.join(OUT, '45-sky-home-2560x1600.png') });
  await enterNight(page);
  const fps = await sampleFps(page);
  await page.screenshot({ path: path.join(OUT, '46-sky-game-2560x1600.png') });
  console.log('2560x1600 fps（软件渲染）', fps, 'pageerror', page.__errs.length);
  await page.close();

  /* ---- 星空动效：逐帧步进 12 帧 = 5.0s 星空时钟 ---- */
  const skyd = path.join(FRAMES, 'sky');
  fs.mkdirSync(skyd, { recursive: true });
  page = await boot(browser, 430, 900, 2);
  await page.evaluate(() => window.__game.debug.skySpeed(1));
  await page.evaluate(() => { window.__game.debug.raf(false); document.getElementById('stage').style.display = 'none'; });
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => window.__game.debug.step(0.25, 1));
    await page.screenshot({ path: path.join(skyd, `${String(i).padStart(2, '0')}.png`) });
  }
  const skyT = await page.evaluate(() => +window.__game.scene.skyBg.uniforms.uTime.value.toFixed(2));
  console.log('星空流动 20 帧 ×0.25s，天空时钟前进到', skyT, 's');
  await page.close();

  /* ---- 环形视角：转一圈 / 俯仰 / 缩放 / 中途点选 / 回正 ---- */
  page = await boot(browser, 430, 900, 1);
  await enterNight(page);
  const od = path.join(FRAMES, 'orbit');
  fs.rmSync(od, { recursive: true, force: true });
  fs.mkdirSync(od, { recursive: true });

  let n = 0;
  const shot = async (label) => {
    await page.screenshot({ path: path.join(od, `${String(n).padStart(2, '0')}.png`) });
    const cam = await page.evaluate(() => {
      const c = window.__game.scene.cam;
      const st = window.__game.state();
      return { theta: +c.theta.toFixed(2), phi: +c.phi.toFixed(2), r: +c.radius.toFixed(1), sel: st.selected, moves: st.moves.length };
    });
    console.log(n, label, JSON.stringify(cam));
    n++;
  };
  async function drag(dx, dy) {
    const cx = 215; const cy = 430;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let i = 1; i <= 14; i++) {
      await page.mouse.move(cx + (dx * i) / 14, cy + (dy * i) / 14);
      await sleep(20);
    }
    await page.mouse.up();
    await sleep(1500);
  }

  await shot('默认机位');
  await drag(224, 0);   // 90°
  await shot('转 90°');

  const sq = await page.evaluate(() => {
    const st = window.__game.state();
    const ready = new Set(st.ready);
    const p = st.pieces.find((q) => q.alive && q.c === 'w' && ready.has(q.id));
    return p ? p.sq : -1;
  });
  const pt = await page.evaluate((s) => window.__game.debug.tapSq(s), sq);
  await page.mouse.click(pt.x, pt.y);
  await sleep(1600);
  const sel = await page.evaluate(() => {
    const st = window.__game.state();
    return { selected: st.selected, moves: st.moves.length };
  });
  console.log('转视角中途点选', JSON.stringify(sel));
  await shot('点选');

  await drag(224, 0); await shot('转 180°');
  await drag(224, 0); await shot('转 270°');
  await drag(224, 0); await shot('转 360°');
  await drag(0, 110); await shot('俯仰');
  for (let i = 0; i < 4; i++) { await page.mouse.wheel({ deltaY: -120 }); await sleep(240); }
  await sleep(1400);
  await shot('缩放');
  const hits = await page.evaluate(() => window.__game.debug.hits());
  const reset = hits.find((h) => h.id === 'reset');
  await page.mouse.click(reset.x + reset.w / 2, reset.y + reset.h / 2);
  await sleep(2400);
  await shot('回正');

  await page.screenshot({ path: path.join(OUT, '47-sky-game-430x900.png') });
  console.log('pageerror', page.__errs.length);
  await browser.close();

  const PAL = 'split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=3';
  gif(skyd, path.join(OUT, '48-sky-flow-5s.gif'), 4, `crop=860:760:0:60,scale=420:-1:flags=lanczos,${PAL}`);
  gif(skyd, path.join(OUT, '50-sky-flow-swirl.gif'), 4, `crop=340:340:430:230,scale=340:-1:flags=lanczos,${PAL}`);
  gif(od, path.join(OUT, '49-orbit-reset.gif'), 1.1, `scale=320:-1:flags=lanczos,${PAL}`);
  console.log('done ->', OUT);
})();
