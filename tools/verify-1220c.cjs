/* EZO-1220-03 验收（v1.5.6）：剩下 13 项审计
   用法：node tools/verify-1220c.cjs   （需要本地 3000 端口在跑 index.html） */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const BASE = process.env.SHOT_BASE || 'http://127.0.0.1:3000/';
const URL = BASE + '?debug=1';
const OUT = path.join(__dirname, '..', 'docs', 'verify');
const rows = [];
const add = (id, pass, note) => {
  rows.push({ id, pass, note, at: new Date().toISOString() });
  console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + note);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ARGS = ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'];

(async () => {
  /* 每个场景各起一个浏览器：沙箱里同一个 GPU 进程连着开七八个 WebGL 页面会掉上下文，
     那是环境问题，不该混进产品断言。 */
  const errs = [];
  const open = async (vp, opt = {}) => {
    const br = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: 'new', args: ARGS, protocolTimeout: 240000 });
    const p = await br.newPage();
    p._br = br;
    await p.setViewport(Object.assign({ deviceScaleFactor: 1, isMobile: true, hasTouch: true }, vp));
    if (!opt.quiet) {
      p.on('pageerror', (e) => errs.push('PAGEERR ' + (opt.tag || '') + ' ' + e.message + ' @ ' + String((e.stack || '').split('\n')[1] || '').trim().slice(0, 90)));
      p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 160)); });
    }
    if (opt.storage) {
      await p.evaluateOnNewDocument((kv) => {
        for (const k of Object.keys(kv)) localStorage.setItem(k, JSON.stringify(kv[k]));
      }, opt.storage);
    }
    if (opt.media) await p.emulateMediaFeatures(opt.media);
    if (opt.doc) await p.evaluateOnNewDocument(opt.doc);
    await p.goto(URL, { waitUntil: 'load', timeout: 120000 });
    if (!opt.noWait) {
      await p.waitForFunction(() => window.__game && window.__game.debug && window.__game.debug.view(), { timeout: 120000 });
      await sleep(opt.settle == null ? 2500 : opt.settle);
    }
    return p;
  };

  /* ---------- A. 视口 / ARIA ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { tag: 'T1' });
    const dom = await p.evaluate(() => {
      const meta = (document.querySelector('meta[name=viewport]') || {}).content || '';
      const st = document.getElementById('stage');
      const gl = document.getElementById('gl');
      const live = document.getElementById('live');
      return {
        meta,
        role: st && st.getAttribute('role'), label: (st && st.getAttribute('aria-label')) || '',
        tab: st && st.getAttribute('tabindex'),
        glHidden: gl && gl.getAttribute('aria-hidden'),
        live: live && live.getAttribute('aria-live'), liveRole: live && live.getAttribute('role'),
      };
    });
    add('去掉 user-scalable=no（允许页面缩放）',
      dom.meta.includes('viewport-fit=cover') && !/user-scalable|maximum-scale/.test(dom.meta), 'meta: ' + dom.meta);
    add('canvas 无障碍：role=application + aria-label + tabindex，装饰层 aria-hidden',
      dom.role === 'application' && dom.label.length > 20 && String(dom.tab) === '0' && dom.glHidden === 'true',
      'role=' + dom.role + ' label=' + dom.label.slice(0, 46) + '… tabindex=' + dom.tab + ' gl aria-hidden=' + dom.glHidden);
    add('aria-live 播报区存在（role=status）', dom.live === 'polite' && dom.liveRole === 'status',
      'role=' + dom.liveRole + ' aria-live=' + dom.live);
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }


  /* ---------- C. HUD 脏标记 ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { tag: 'T2' });
    await p.evaluate(() => window.__game.debug.startRun(1));
    await sleep(800);
    await p.evaluate(() => { window.__game.debug.press('night:0'); });
    await sleep(900);
    await p.evaluate(() => { window.__game.debug.press('cardOk'); window.__game.debug.pauseAI(true); });
    await sleep(900);
    const c = await p.evaluate(() => {
      const g = window.__game.debug;
      g.loop(false);
      const before = g.uiDraws();
      const t0 = performance.now();
      g.step(1 / 60, 120);            // 局面完全没变：只有 1s 兜底心跳，按真实耗时折算
      const ms = performance.now() - t0;
      const idle = g.uiDraws() - before;
      g.press('menu');                // 状态一变：立刻重画
      g.step(1 / 60, 2);
      const changed = g.uiDraws() - before;
      g.loop(true);
      return { before, idle, changed, ms };
    });
    const allow = Math.ceil(c.ms / 1000) + 2;   // 每秒一帧兜底心跳 + 2 帧余量
    add('HUD 脏标记：静止 120 帧不重画，状态一变立刻重画', c.idle <= allow && c.changed > c.idle,
      '120 帧（真实耗时 ' + Math.round(c.ms) + ' ms）静止只重画 ' + c.idle + ' 次（只该有 1s 心跳，上限 ' + allow + '）；点「菜单」后立刻 +' + (c.changed - c.idle) + ' 次');
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- D + E. Low 关抗锯齿 / 天空 1x 缓冲 ---------- */
  {
    const lo = await open({ width: 390, height: 844, deviceScaleFactor: 2 }, { storage: { 'starry3d.q': 'low' }, tag: 'LO' });
    const loInfo = await lo.evaluate(() => ({ gl: window.__game.debug.gl(), sky: window.__game.debug.sky(), cw: document.getElementById('gl').width, ch: document.getElementById('gl').height }));
    await lo.close(); await lo._br.close().catch(() => {}); await sleep(400);
    const hi = await open({ width: 390, height: 844, deviceScaleFactor: 2 }, { storage: { 'starry3d.q': 'high' }, tag: 'HI' });
    const hiInfo = await hi.evaluate(() => ({ gl: window.__game.debug.gl(), sky: window.__game.debug.sky(), cw: document.getElementById('gl').width, ch: document.getElementById('gl').height }));
    await hi.close(); await hi._br.close().catch(() => {}); await sleep(400);
    add('Low 档不建抗锯齿上下文（High 档仍开）', loInfo.gl && loInfo.gl.antialias === false && hiInfo.gl && hiInfo.gl.antialias === true,
      'low antialias=' + (loInfo.gl && loInfo.gl.antialias) + '，high antialias=' + (hiInfo.gl && hiInfo.gl.antialias));
    add('天空 pass 走 1× 离屏缓冲（不随 DPR 2 放大）',
      hiInfo.sky.buffer[0] === 390 && hiInfo.sky.buffer[1] === 844 && loInfo.sky.buffer[0] === 390 && hiInfo.cw === 780,
      '390×844@2：high 档 gl 画布 ' + hiInfo.cw + '×' + hiInfo.ch + '，天空缓冲 ' + hiInfo.sky.buffer.join('×') + '（low 档画布 ' + loInfo.cw + '×' + loInfo.ch + '，天空缓冲 ' + loInfo.sky.buffer.join('×') + '）');
  }

  /* ---------- F. AI 预算硬顶 ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { tag: 'T3' });
    const rowsAi = await p.evaluate(() => window.__game.debug.view().aiRows);
    const maxMs = Math.max(...rowsAi.map((r) => r.ms));
    add('AI 每手预算硬顶 200 ms', maxMs <= 200 && rowsAi.length === 3,
      '三档（平静 / 深夜 / 月蚀）ms = ' + rowsAi.map((r) => r.ms).join(' / ') + '，最大 ' + maxMs + ' ms');
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- G. prefers-reduced-motion ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { media: [{ name: 'prefers-reduced-motion', value: 'reduce' }], tag: 'RM' });
    await sleep(1200);
    const r1 = await p.evaluate(() => { const g = window.__game.debug; g.press('start'); return { red: g.reduced(), screen: g.view().screen, fade: g.view().fade }; });
    await sleep(1500);
    const r2 = await p.evaluate(() => window.__game.debug.reduced());
    add('prefers-reduced-motion：场景停呼吸、换屏不压暗直接切',
      r1.red.reduced === true && r1.red.scene === true && r1.screen === 'nights' && !r1.fade && Math.abs(r2.camThetaT - 0.06) < 1e-9,
      'reduced=' + r1.red.reduced + ' scene=' + r1.red.scene + ' 按开始后立即 screen=' + r1.screen + ' fade=' + r1.fade + ' 机位 thetaT=' + r2.camThetaT);
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- B. 设置页版本号 ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 2 }, { tag: 'T4' });
    await p.evaluate(() => window.__game.debug.press('opts'));
    await sleep(700);
    const ver = await p.evaluate(() => window.__game.debug.view().version);
    await sleep(600);
    await p.screenshot({ path: path.join(OUT, '62-opts-version-390x844.png') });
    add('设置页显示版本号', ver === '1.5.6' && fs.existsSync(path.join(OUT, '62-opts-version-390x844.png')), 'view.version=' + ver);
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- H. 显卡上下文丢失 / 恢复 ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { tag: 'T5' });
    const ok = await p.evaluate(() => window.__game.debug.loseCtx(true));
    let lost = false;
    for (let i = 0; i < 24 && !lost; i++) { await sleep(250); lost = await p.evaluate(() => window.__game.debug.view().ctxLost === true); }
    await sleep(300);
    await p.screenshot({ path: path.join(OUT, '63-ctxlost-banner-390x844.png') });
    /* 无头 SwiftShader 不发 webglcontextrestored（真机由浏览器派发）；这里直接调同一个处理器验证清旗 */
    const cleared = await p.evaluate(() => window.__game.debug.simRestoreCtx());
    await sleep(300);
    const back = !cleared;
    add('WebGL contextlost：切提示不崩，恢复后提示消失', ok && lost && back,
      'extension=' + ok + ' 丢失后 ctxLost=' + lost + '；调同一个 restored 处理器后 ctxLost=' + cleared + '（无头不发真事件）');
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- I. 开不了 WebGL 时的兜底页 ---------- */
  {
    const killGl = () => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...a) {
        if (/webgl/i.test(String(t))) return null;
        return orig.call(this, t, ...a);
      };
    };
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { doc: killGl, noWait: true, quiet: true });
    let txt = '';
    for (let i = 0; i < 40; i++) {
      txt = await p.evaluate(() => { const b = document.getElementById('bootFail'); return b ? b.textContent : ''; });
      if (txt) break;
      await sleep(250);
    }
    add('WebGL 开不了：一句人话 + 重试按钮，不再甩堆栈',
      /WebGL/.test(txt) && /Reload|重新加载/.test(txt) && !/\bat\s+\w+\s*\(/.test(txt),
      'bootFail: ' + txt.replace(/\s+/g, ' ').slice(0, 120));
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- J. 键盘操作 ---------- */
  {
    const p = await open({ width: 390, height: 844, deviceScaleFactor: 1 }, { tag: 'T6' });
    // 首页 Tab 到「自由对弈」再 Enter
    let focused = null;
    for (let i = 0; i < 24 && focused !== 'free'; i++) { await p.keyboard.press('Tab'); await sleep(260); focused = await p.evaluate(() => window.__game.debug.kb().focus); }
    const fText = await p.evaluate(() => document.getElementById('live').textContent);
    await p.keyboard.press('Enter');
    let scr = '';
    for (let i = 0; i < 24 && scr !== 'game'; i++) { await sleep(250); scr = await p.evaluate(() => window.__game.debug.view().screen); }
    await p.evaluate(() => window.__game.debug.pauseAI(true));
    await sleep(700);
    // f2 兵：→ 把光标放到 f2，Enter 选中，↑ 到 f3，Enter 落下
    await p.keyboard.press('ArrowRight'); await sleep(400);
    const sq1 = await p.evaluate(() => window.__game.debug.kb().sq);
    const say1 = await p.evaluate(() => document.getElementById('live').textContent);
    await p.keyboard.press('Enter'); await sleep(600);
    await p.keyboard.press('ArrowUp'); await sleep(400);
    await p.screenshot({ path: path.join(OUT, '64-kb-cursor-390x844.png') });
    await p.keyboard.press('Enter'); await sleep(900);
    const after = await p.evaluate(() => { const g = window.__game.debug; const v = g.view(); return { ply: v.ply, sq: g.kb().sq, live: document.getElementById('live').textContent }; });
    add('键盘：Tab 选按钮 + Enter 进自由对弈，方向键 + Enter 真走一步',
      focused === 'free' && scr === 'game' && sq1 === 13 && after.ply >= 1,
      'Tab 聚焦=' + focused + '（播报「' + fText + '」）→ screen=' + scr + '；光标 f2(q=' + sq1 + ') 播报「' + say1 + '」→ 走子后 ply=' + after.ply);
    await p.close(); await p._br.close().catch(() => {}); await sleep(400);
  }

  /* ---------- K. 开发页与旧贴图已移出发布目录 ---------- */
  {
    const gone = ['lab.html', 'wave.html', 'src/lab/main.js', 'src/wave/main.js', 'assets/sky.jpg', 'assets/impasto.jpg'];
    const codes = [];
    for (const u of gone) {
      const r = await fetch(BASE + u, { method: 'HEAD' });
      codes.push(u + '=' + r.status);
    }
    add('开发页与 sky.jpg / impasto.jpg 移出发布目录（全部 404）', codes.every((x) => x.endsWith('=404')), codes.join(', '));
  }

  /* ---------- L. 全程无 console / pageerror ---------- */
  add('全程无 console 报错', errs.length === 0, errs.length ? errs.slice(0, 4).join(' | ') : 'clean');

  fs.appendFileSync(path.join(OUT, 'verify-1220c.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const fail = rows.filter((r) => !r.pass).length;
  console.log('\n' + (rows.length - fail) + '/' + rows.length + ' PASS  →  docs/verify/verify-1220c.jsonl');
  process.exit(fail ? 1 : 0);
})();
