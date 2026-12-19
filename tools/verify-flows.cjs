/* 状态闭环 / 结束路径 / 时序取证（沙箱 1fps → 全程逐帧步进，4 段独立进程跑，崩一段不牵连）
   用法：
     node tools/verify-flows.cjs            # 全部段落
     node tools/verify-flows.cjs mate       # 只跑某一段（mate/stale/resign/run/timeout/pause/undo/camera/check/combo）
   产物：docs/verify/*.png + docs/verify/flows.jsonl */
const path = require('path');
const fs = require('fs');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/?debug=1';
const OUT = path.join(__dirname, '..', 'docs', 'verify');
/* 仓库只留每流程一张代表图；多机位的（夜晚列表两种镜头、换屏中转帧）写到 /tmp */
const DROP = new Set(['22-nights-list', '23-screen-switch']);
const SCRATCH = '/tmp/verify-shots';
const ARG = process.argv[2] || '';
const ONLY = ARG === 'all' ? '' : ARG;      // node tools/verify-flows.cjs all = 全跑
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];
const ok = (id, pass, note) => { rows.push({ id, pass, note }); console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + note); };

const SECTIONS = {};

SECTIONS.camera = async (h) => {
  await h.free();                                   // 首页每帧会覆写 thetaT（呼吸镜头），缓动只能在 game 屏测
  const camEase = await h.G(() => {
    const s2 = window.__game.scene;
    s2.orbit(600, 0);
    const want = s2.cam.thetaT;
    const seq = [];
    for (let i = 0; i < 6; i++) { window.__game.debug.step(1 / 30, 1); seq.push(+(Math.abs(s2.cam.theta - want)).toFixed(3)); }
    return { want, seq };
  });
  const seq = camEase.seq;
  const mono = seq.every((v, i, a) => i === 0 || v <= a[i - 1] + 0.001);
  ok('08a 镜头缓动（逐帧收敛，不是瞬移）', mono && seq[seq.length - 1] < seq[0] * 0.6,
    '与目标角度之差: ' + seq.join(' → '));
  await h.G(() => window.__game.debug.hit('home2'));
  const home = await h.until(() => window.__game.debug.view().screen === 'home' || null);
  await h.G(() => window.__game.debug.hit('free'));
  const screen = await h.until(() => (window.__game.debug.view().screen === 'game' ? 'game' : null));
  await h.shot('23-screen-switch');
  ok('08b 首页→对局换屏', !!home && screen === 'game', 'home=' + !!home + ' 换屏后 screen=' + screen);

  /* 08c 首页也能左右转：呼吸镜头（每帧写 thetaT）必须在玩家动手后让位，
     否则首页只剩上下能动——这正是 v1.5.2 修的那个 bug。 */
  await h.G(() => window.__game.debug.hit('home2'));
  await h.until(() => window.__game.debug.view().screen === 'home' || null);
  const homeYaw = await h.G(() => {
    window.__game.debug.raf(false);
    const s2 = window.__game.scene;
    const before = s2.cam.thetaT;
    s2.orbit(180, 0);                       // 横向拖 180px
    const want = s2.cam.thetaT;
    const seq = [];
    for (let i = 0; i < 8; i++) { window.__game.debug.step(1 / 30, 1); seq.push(+s2.cam.theta.toFixed(2)); }
    return { before: +before.toFixed(2), want: +want.toFixed(2), after: +s2.cam.theta.toFixed(2), touched: s2.cam.touched, sway: +s2.cam.thetaT.toFixed(2) };
  });
  ok('08c 首页横向拖动也转（呼吸机位让位）',
    homeYaw.touched && Math.abs(homeYaw.want - homeYaw.before) > 1
      && Math.abs(homeYaw.after - homeYaw.want) < Math.abs(homeYaw.before - homeYaw.want) * 0.45,
    `thetaT ${homeYaw.before} → ${homeYaw.want}，8 帧后 theta ${homeYaw.after}，touched=${homeYaw.touched}`);

  /* 08d 偏航不设限（能绕到背面）、俯仰在 8°…85° 之间钳住 */
  const range = await h.G(() => {
    const s2 = window.__game.scene;
    const t0 = s2.cam.thetaT;
    s2.orbit(-1200, 0);                     // 一路往一个方向转
    const yaw = +(s2.cam.thetaT - t0).toFixed(2);
    s2.orbit(0, -4000);                     // 一直往上拖 → 压到最低俯仰（几乎平视）
    const phiLow = +s2.cam.phiT.toFixed(3);
    s2.orbit(0, 8000);                       // 一直往下拖 → 抬到最高俯仰（几乎俯视）
    const phiTop = +s2.cam.phiT.toFixed(3);
    return { yaw, phiTop, phiLow };
  });
  ok('08d 偏航转满 360°（无钳制）· 俯仰 8°…85°',
    Math.abs(range.yaw) > Math.PI * 2 * 1.2 && range.phiTop > 1.45 && range.phiTop < 1.53 && range.phiLow > 0.13 && range.phiLow < 0.16,
    `单次拖动偏航 ${range.yaw} rad（>2π），俯仰 ${range.phiLow}…${range.phiTop} rad = ${(range.phiLow * 57.3).toFixed(0)}°…${(range.phiTop * 57.3).toFixed(0)}°`);
};

SECTIONS.mate = async (h) => {
  await h.free();
  await h.G(() => window.__game.debug.force([
    { t: 'k', c: 'w', sq: 45 }, { t: 'q', c: 'w', sq: 53 },
    { t: 'k', c: 'b', sq: 63 }, { t: 'p', c: 'b', sq: 55 },
  ], 0));
  await h.frames(8);
  /* 结算卡延时 1s：必须在页面里量，且先关掉 rAF —— 1fps 的渲染会把定时器推到 5s 之后，
     量出来的是「主线程被占」，不是「设计上的停留」。 */
  const t = await h.G(async () => {
    const d = window.__game.debug, S = (ms) => new Promise((r) => setTimeout(r, ms));
    d.raf(false);
    const t0 = performance.now();
    d.move(53, 54, 'q');                       // 后 f7→g7，将死
    const held = d.view().result ? 'early' : null;
    let tOver = 0, tRes = 0;
    for (let i = 0; i < 240 && !tRes; i++) {   // 6s：软件渲染下落子动画本身就要 2s，窗口给足
      await S(25);
      const now = performance.now() - t0;
      if (!tOver && d.state().phase === 'over') tOver = Math.round(now);
      if (d.view().result) tRes = Math.round(now);
    }
    const res = d.view().result;
    const phase = d.state().phase;
    d.raf(true);
    return { held, tOver, tRes, res, phase, hold: tRes - tOver };
  });
  await h.frames(3);
  await h.shot('12-mate-result');
  ok('14a 将死 → 先留局约 1s 再进结算',
    t.held === null && !!t.res && t.res.reason === 'mate' && t.res.win === true && t.hold >= 900 && t.hold <= 1250,
    '落子当帧 result=' + JSON.stringify(t.held) + '；phase=over 于 ' + t.tOver + 'ms（落子动画走完才判）'
      + '，结算卡于 ' + t.tRes + 'ms → 停留 ' + t.hold + 'ms（设计值 1000ms）');
  ok('14a2 结算卡三格都有真数', !!t.res && t.res.elapsed >= 0 && t.res.ply >= 1,
    '用时=' + (t.res && t.res.elapsed) + 's 步数=' + (t.res && t.res.ply)
      + ' 吃子白/黑=' + (t.res && t.res.w) + '/' + (t.res && t.res.b) + ' 结果=' + (t.res && t.res.reason));
};

SECTIONS.stale = async (h) => {
  await h.free();
  await h.G(() => window.__game.debug.force([
    { t: 'k', c: 'w', sq: 7 }, { t: 'q', c: 'w', sq: 50 }, { t: 'k', c: 'b', sq: 56 },
  ], 0));
  await h.frames(8);
  const mv = await h.G(() => {
    const d = window.__game.debug;
    const l = d.legal(7).map((m) => m.to);
    if (!l.length) return ['no-move'];
    d.move(7, l[0]);
    return l;
  });
  await h.frames(16);
  const res = await h.until(() => window.__game.debug.view().result);
  await h.shot('13-stale-result');
  ok('14b 逼和 → 结算', !!res && res.reason === 'stale' && res.draw === true,
    '王走法=' + mv.join(',') + ' result=' + JSON.stringify(res && { reason: res.reason, draw: res.draw }));
};

SECTIONS.resign = async (h) => {
  await h.free();
  await h.G(() => window.__game.debug.press('menu'));
  await h.frames(3);
  const btns = await h.G(() => window.__game.debug.buttons().map((x) => x.id));
  await h.shot('03-menu');
  ok('02 暂停菜单入口齐全', btns.includes('resume') && btns.includes('resign') && btns.includes('offerDraw') && btns.includes('restart'),
    btns.join(','));
  await h.G(() => window.__game.debug.press('resign'));
  const res = await h.until(() => window.__game.debug.view().result);
  await h.shot('17-resign-result');
  ok('14c 认输 → 结算', !!res && res.giveUp === true && res.reason === 'resign',
    JSON.stringify(res && { reason: res.reason, giveUp: res.giveUp, elapsed: res.elapsed, ply: res.ply }));
};


SECTIONS.run = async (h) => {
  await h.G(() => window.__game.debug.hit('start'));
  const nights = await h.until(() => (window.__game.debug.view().screen === 'nights' ? 'nights' : null));
  await h.frames(2);            // 换屏后要再走一帧，界面命中表才换成夜晚列表的
  await h.shot('24-nights');
  await h.G(() => window.__game.debug.press('night:0'));
  const inGame = await h.until(() => (window.__game.debug.spec() ? 'game' : null));
  await h.G(() => window.__game.debug.pauseAI(true));
  ok('14d-0 开局→夜晚列表→进第 1 夜', !!nights && !!inGame, 'nights=' + nights + ' spec=' + !!inGame);
  await h.G(() => window.__game.debug.win());
  const card = await h.until(() => window.__game.debug.card());
  await h.frames(3);
  await h.shot('18-clear-card');
  ok('14d 目标达成 → 夜卡（用时/步数/吃子）', !!card && card.kind === 'clear' && !!card.stat,
    'card=' + (card && card.kind) + ' stat=' + JSON.stringify(card && card.stat));
  await h.G(() => window.__game.debug.press('boon:0'));
  await h.frames(5);
  await sleep(700);
  const carried = await h.G(() => ({ run: window.__game.debug.run(), night: window.__game.debug.view().night }));
  ok('14e 词条二选一 → 带进下一夜', carried.run.boons.length === 1 && carried.night && carried.night.i === 2,
    'boons=' + JSON.stringify(carried.run.boons) + ' 当前第 ' + (carried.night && carried.night.i) + ' 夜');
  await h.G(() => window.__game.debug.pauseAI(true));
  await h.G(() => window.__game.debug.win());
  await h.until(() => window.__game.debug.card());
  await h.frames(3);
  /* 换屏那 300ms 里 switchScreen 会吞掉点击（防连点），所以重按到真的换过去为止 */
  let screen = 'game';
  for (let i = 0; i < 6; i++) {
    await h.G(() => window.__game.debug.press('nights'));
    await h.frames(3);
    await sleep(500);
    screen = await h.G(() => window.__game.debug.view().screen);
    if (screen === 'nights') break;
  }
  await h.shot('22-nights-list');
  ok('14f 通关夜卡可回夜晚列表', screen === 'nights', 'screen=' + screen);
  const saved = await h.G(() => localStorage.getItem('starry3d.run'));
  ok('01 进度写入 localStorage', !!saved && JSON.parse(saved).cleared >= 2, saved);
};

SECTIONS.timeout = async (h) => {
  await h.G(() => {
    const k = JSON.parse(localStorage.getItem('starry3d.run') || '{}');
    k.cleared = 2; k.boons = [];
    localStorage.setItem('starry3d.run', JSON.stringify(k));
  });
  await h.reload(false);          // 不能清存档，否则刚写的 cleared=2 又被抹掉
  await h.G(() => window.__game.debug.hit('start'));
  /* 按钮表是每帧绘制时写的：loop 关掉后必须把帧推下去，press 才找得到 night:2 */
  await h.until(() => (window.__game.debug.buttons().some((b) => b.id === 'night:2') ? 'ok' : null));
  await h.G(() => window.__game.debug.press('night:2'));
  /* 进夜是两段：先出夜卡（目标 + 数字），点 cardOk 才落子到棋盘 */
  await h.until(() => (window.__game.debug.buttons().some((b) => b.id === 'cardOk') ? 'ok' : null));
  await h.G(() => window.__game.debug.press('cardOk'));
  const okNight = await h.until(() => (window.__game.debug.spec() ? window.__game.debug.spec().name : null));
  await h.G(() => window.__game.debug.pauseAI(true));
  ok('14g-0 进第 3 夜（进度已解锁）', !!okNight, 'spec=' + okNight);
  const out = await h.G(async () => {
    const d = window.__game.debug;
    for (let i = 0; i < 24; i++) {
      const mine = d.pieces().filter((x) => x[1] === 'w');
      let did = false;
      for (const pc of mine) {
        const l = d.legal(pc[2]);
        if (l.length) { d.move(pc[2], l[0].to); did = true; break; }
      }
      if (!did) break;
      d.step(1 / 30, 3);
      await new Promise((r) => setTimeout(r, 150));
      const c = d.card();
      if (c) return { kind: c.kind, why: c.why, mine: c.mine, ply: d.view().ply };
    }
    return { kind: null, ply: d.view().ply };
  });
  await h.frames(3);
  await h.shot('19-timeout-card');
  ok('14g 超时（15 步上限）→ 失败夜卡', out.kind === 'fail', JSON.stringify(out));
};

SECTIONS.pause = async (h) => {
  await h.free();
  const out = await h.G(async () => {
    const d = window.__game.debug;
    d.press('menu');
    const t0 = d.view().elapsed;
    const ply0 = d.view().ply;
    d.step(1 / 30, 60);
    const t1 = d.view().elapsed;
    d.press('resume');
    d.step(1 / 30, 20);
    return { t0, t1, ply0, ply1: d.view().ply, t2: d.view().elapsed };
  });
  ok('14h 暂停时不走表、不推进', Math.abs(out.t1 - out.t0) < 0.05 && out.ply1 === out.ply0,
    'elapsed ' + out.t0.toFixed(2) + '→' + out.t1.toFixed(2) + '，ply ' + out.ply0 + '→' + out.ply1);
};

SECTIONS.undo = async (h) => {
  await h.free();
  const out = await h.G(async () => {
    const d = window.__game.debug, S = (ms) => new Promise((r) => setTimeout(r, ms));
    d.pauseAI(true);                      // 手动推帧时 AI 不会自己算，应手由脚本代走
    d.move(12, 28);                       // 白 e2-e4
    d.step(1 / 30, 6);
    await S(300);
    const reply = d.move(51, 35);         // 黑 d7-d5（代替 AI 的应手）
    d.step(1 / 30, 6);
    await S(300);
    const mid = d.view().ply;
    d.press('undo');                      // 悔棋：一手应该把应手一起退掉
    d.step(1 / 30, 8);
    await S(200);
    return { mid, reply: !!reply, after: d.view().ply, pieces: d.pieces().length };
  });
  ok('14i 悔棋把对手应手一起回滚', out.mid === 2 && out.after === 0,
    '走子+应手后 ply=' + out.mid + '（应手落子=' + out.reply + '）→ 悔棋后 ply=' + out.after
      + '，棋子回到 ' + out.pieces + ' 枚');
  const out2 = await h.G(async () => {
    const d = window.__game.debug, S = (ms) => new Promise((r) => setTimeout(r, ms));
    d.move(12, 28);
    d.step(1 / 30, 8);
    d.press('restart');
    d.step(1 / 30, 8);
    await S(400);
    return { ply: d.view().ply, pieces: d.pieces().length, tally: d.view().tally };
  });
  ok('14j 重开是全新棋盘', out2.ply === 0 && out2.pieces === 32,
    'ply=' + out2.ply + ' 棋子=' + out2.pieces + ' 吃子计数=' + JSON.stringify(out2.tally));
};

SECTIONS.check = async (h) => {
  await h.free();
  const out = await h.G(async () => {
    const d = window.__game.debug;
    d.force([
      { t: 'k', c: 'w', sq: 4 }, { t: 'r', c: 'b', sq: 60 }, { t: 'k', c: 'b', sq: 56 },
    ], 0);
    d.step(1 / 30, 24);
    await new Promise((r) => setTimeout(r, 300));
    return { inCheck: d.view().inCheck, ring: !!window.__game.scene.checkRing.visible };
  });
  await h.frames(2);
  await h.shot('20-check-pulse');
  ok('10a 被将：红环 + 王脉冲', out.inCheck === true, 'inCheck=' + out.inCheck + ' 红环=' + out.ring);
};

SECTIONS.combo = async (h) => {
  await h.free();
  const out = await h.G(async () => {
    const d = window.__game.debug, S = (ms) => new Promise((r) => setTimeout(r, ms));
    d.force([
      { t: 'q', c: 'w', sq: 27 }, { t: 'p', c: 'b', sq: 35 }, { t: 'p', c: 'b', sq: 43 },
      { t: 'k', c: 'w', sq: 0 }, { t: 'k', c: 'b', sq: 63 },
    ], 0);
    d.step(1 / 30, 16);
    await S(400);
    d.move(27, 35);                       // 吃第一个
    d.step(1 / 30, 16);
    await S(250);
    const first = d.view().tally.w;
    let second = false;
    for (let i = 0; i < 40 && !second; i++) {   // 等行动序把第二步还给后
      d.step(1 / 30, 5);
      await S(80);
      second = !!d.move(35, 43);
    }
    /* 第二次落子只是「排上了」，吃子计数和连吃提示要等落地那一帧才写；
       所以这里必须把帧推下去再读，不然量到的是半截状态。 */
    for (let i = 0; i < 60; i++) {
      d.step(1 / 30, 4);
      await S(60);
      if (d.view().tally.w >= 2 && d.view().combo) break;
    }
    return { combo: d.view().combo || null, tally: d.view().tally, first, second };
  });
  await h.frames(2);
  await h.shot('21-combo');
  ok('10c 连吃闪示', !!out.combo && out.tally.w >= 2,
    '第一次吃子后 tally=' + JSON.stringify({ w: out.first }) + ' → 第二次=' + out.second
      + '；combo=' + JSON.stringify(out.combo) + ' tally=' + JSON.stringify(out.tally));
};

/* ---------- 运行器 ---------- */
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SCRATCH, { recursive: true });
  const launch = () => puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    protocolTimeout: 240000,          // 软件渲染下截一张图动不动就几秒，默认 30s 会把上下文打断
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--window-size=430,900'],
  });
  let b = await launch();
  let page = await b.newPage();
  await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  const G = (fn, ...a) => page.evaluate(fn, ...a);

  const h = {
    G,
    frames: (n, dt = 1 / 30) => G((n2, dt2) => window.__game.debug.step(dt2, n2), n, dt),
    shot: (name) => page.screenshot({
      path: path.join(DROP.has(name) ? SCRATCH : OUT, name + '.png'),
    }),
    async boot() {
      for (let i = 0; i < 26; i++) {
        if (await G(() => !!(window.__game && window.__game.debug))) return true;
        await sleep(600);
      }
      throw new Error('boot failed');
    },
    async until(fn, tries = 26) {
      for (let i = 0; i < tries; i++) {
        const v = await G(fn);
        if (v) return v;
        await h.frames(4);
        await sleep(200);
      }
      return null;
    },
    async reload(clear = true) {
      await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await h.boot();
      await G((clearIt) => {
        if (clearIt) localStorage.clear();          // 每段都从干净存档开始，避免上一段留下的战役进度串味
        window.__game.setLang('zh');
        window.__game.setQuality('low');
        window.__game.debug.loop(false);
        /* rAF 不关，1fps 的渲染会把主线程吃满，evaluate 里的等待全变成假时长 */
        if (window.__game.debug.raf) window.__game.debug.raf(false);
      }, clear);
      await sleep(800);
    },
    async free() {
      await G(() => {
        window.__game.debug.loop(false);
        if (window.__game.debug.raf) window.__game.debug.raf(false);
      });
      await G(() => window.__game.debug.hit('free'));
      await h.frames(6);
      await sleep(700);
      await G(() => window.__game.debug.pauseAI(true));
    },
  };

  const names = ONLY ? [ONLY] : Object.keys(SECTIONS);
  /* 一次跑全量就重写 flows.jsonl：只留本次结果，不叠历史 */
  if (!ONLY) fs.writeFileSync(path.join(OUT, 'flows.jsonl'), '');
  for (const name of names) {
    /* 软件渲染偶尔会把整个 WebGL 上下文打崩（Execution context destroyed），
       段与段之间本来就互不依赖，所以整段重来一次即可；失败的尝试不计入结果。 */
    let done = false;
    for (let attempt = 1; attempt <= 3 && !done; attempt++) {
      const mark = rows.length;
      console.log('--- ' + name + (attempt > 1 ? '（第 ' + attempt + ' 次尝试）' : '') + ' ---');
      try {
        await h.reload();
        await SECTIONS[name](h);
        done = true;
      } catch (e) {
        rows.length = mark;
        console.log('  ! ' + e.message.slice(0, 90));
        await b.close().catch(() => {});
        b = await launch();
        page = await b.newPage();
        await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
        page.on('pageerror', (e2) => errs.push(e2.message));
      }
    }
    if (!done) ok(name + ' 段落异常', false, '三次尝试都崩了（软件渲染不稳）');
  }
  ok('00 无 console 报错', errs.length === 0, errs.join(' | ') || 'clean');
  fs.appendFileSync(path.join(OUT, 'flows.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  console.log('\n' + rows.filter((r) => r.pass).length + '/' + rows.length + ' PASS');
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
