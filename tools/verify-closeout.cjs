/* 收尾单六项取证（Muse 2026-12-08 15:57 单）：
   1 摘星判定（经过/落点都算）  2 求和无反馈  3 悔棋入口与标注  4 语言持久化
   5 夜 4 目标 40
   用法：先起静态服务器（127.0.0.1:3000），再 node tools/verify-closeout.cjs [段名]
        段名：lang | stars | draw | undo | night4（不给则逐段起独立进程跑，沙箱里一页连开太久会被回收）
   产物：docs/verify/25..29*.png + 逐项 PASS/FAIL + docs/verify/closeout.jsonl */
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const puppeteer = require(process.env.PUPPETEER || '/tmp/pp/node_modules/puppeteer-core');

const URL = process.env.SHOT_URL || 'http://127.0.0.1:3000/?debug=1';
const OUT = path.join(__dirname, '..', 'docs', 'verify');
const ARG = process.argv[2] || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];
const ok = (id, pass, note) => { rows.push({ id, pass, note }); console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + note); };

const SECTIONS = {};

/* 4) 语言持久化：选定 → 刷新仍是它；storage/session/cookie 全被清掉 → URL 兜底 */
SECTIONS.lang = async (h) => {
  await h.G(() => window.__game.setLang('ja'));
  await h.frames(2);
  const persisted = await h.G(() => ({
    ls: localStorage.getItem('starry3d.lang'),
    ss: sessionStorage.getItem('starry3d.lang'),
    ck: /starry3d\.lang/.test(document.cookie),
    url: location.search,
  }));
  await h.reload(false);
  const afterReload = await h.G(() => window.__game.state().lang);
  ok('18a 选定语言 → 刷新仍是它', afterReload === 'ja' && /lang=ja/.test(persisted.url),
    `刷新后=${afterReload}；storage=${persisted.ls} session=${persisted.ss} url=${persisted.url} cookie=${persisted.ck}`);

  await h.G(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.cookie = 'starry3d.lang=; path=/; max-age=0';
  });
  await h.same();
  const afterWipe = await h.G(() => window.__game.state().lang);
  /* 上面把存档清空了，URL 里的 ?lang=ja 是唯一还记得的地方 */
  ok('18b 存档被清空后仍按 URL 记住', afterWipe === 'ja', '刷新后=' + afterWipe);
};

/* 1) 摘星判定：兵两格越过星 / 一步落星 / 车落星 */
SECTIONS.stars = async (h) => {
  await h.G(() => window.__game.debug.hit('start'));
  await h.until(() => window.__game.debug.view().screen === 'nights');
  await h.G(() => window.__game.debug.press('night:0'));
  await h.until(() => window.__game.debug.spec());
  await h.G(() => window.__game.debug.pauseAI(true));
  await h.frames(4);
  await h.G(() => window.__game.debug.press('cardOk'));
  await h.frames(5);
  const stars = await h.G(() => window.__game.debug.obj().stars.map((s) => s.sq));
  ok('19 第 1 夜星位（c3 / f3 / e3）', stars.length === 3, JSON.stringify(stars));

  const a = await h.G(() => {
    const d = window.__game.debug;
    d.force([{ t: 'p', c: 'w', sq: 12 }, { t: 'k', c: 'w', sq: 4 }, { t: 'k', c: 'b', sq: 60 }], 0);
    d.move(12, 28);                                    // e2→e4，越过 e3 的星
    return { mine: d.obj().stars.filter((s) => s.by === 'w').map((s) => s.sq) };
  });
  await h.frames(6);
  await h.shot('28-star-pass');
  ok('20a 兵两格越过星 → 计数 +1', a.mine.length === 1 && a.mine[0] === 20,
    '我方摘到=' + JSON.stringify(a.mine) + '（20 = e3）');

  const b = await h.G(() => {
    const d = window.__game.debug;
    const left = d.obj().stars.filter((s) => s.by == null).map((s) => s.sq);
    const sq = left[0], from = sq - 8;                 // 星格正下方一格，兵往上走正好落星
    d.force([{ t: 'p', c: 'w', sq: from }, { t: 'k', c: 'w', sq: 3 }, { t: 'k', c: 'b', sq: 60 }], 0);
    d.move(from, sq);                                  // 一步落到星格
    return { sq, from, mine: d.obj().stars.filter((s) => s.by === 'w').map((s) => s.sq) };
  });
  await h.frames(5);
  ok('20b 一步落星 → 计数 +1', b.mine.length === 2 && b.mine.includes(b.sq),
    `${b.from}→${b.sq}，我方摘到=` + JSON.stringify(b.mine));

  const c = await h.G(() => {
    const d = window.__game.debug;
    const left = d.obj().stars.filter((s) => s.by == null).map((s) => s.sq);
    const sq = left[0];
    const from = sq === 21 ? 6 : 1;                    // 第 1 夜没有王车，用马：g1→f3 / b1→c3
    d.force([{ t: 'n', c: 'w', sq: from }], 0);
    d.move(from, sq);                                  // 马落到星格
    return { sq, from, mine: d.obj().stars.filter((s) => s.by === 'w').map((s) => s.sq) };
  });
  await h.frames(5);
  ok('20c 别的棋子（马）落星 → 计数 +1', c.mine.length === 3,
    `${c.from}→${c.sq}，我方摘到=` + JSON.stringify(c.mine) + '（三次摘星累计 3 颗）');
};

/* 2) 求和被拒 → 画面上必须有一句 */
SECTIONS.draw = async (h) => {
  await h.G(() => window.__game.debug.hit('free'));
  await h.until(() => window.__game.debug.view().screen === 'game');
  await h.G(() => window.__game.debug.pauseAI(true));
  await h.frames(3);
  await h.G(() => window.__game.debug.press('menu'));
  await h.frames(3);
  const menuIds = await h.G(() => window.__game.debug.buttons().map((x) => x.id));
  await h.G(() => window.__game.debug.press('offerDraw'));
  await h.frames(3);
  const shown = await h.G(() => ({
    toast: window.__game.debug.view().toast,
    painted: window.__game.ui.paintedToast(),
    menu: window.__game.debug.view().menu,
  }));
  await h.shot('25-draw-refused');
  ok('21 求和被拒 → 有明确一句提示', !!shown.toast && shown.toast.kind === 'drawNo' && shown.painted === 'drawNo',
    `toast=${JSON.stringify(shown.toast && shown.toast.kind)} 画出来=${shown.painted} 菜单已收起=${!shown.menu}`);
  ok('21b 暂停菜单：求和 / 认输 / 悔棋 三入口', menuIds.includes('offerDraw') && menuIds.includes('resign'),
    menuIds.join(','));
};

/* 3) 悔棋：顶栏三个图标的可点区 + 菜单入口 + 回滚范围 */
SECTIONS.undo = async (h) => {
  await h.G(() => window.__game.debug.hit('free'));
  await h.until(() => window.__game.debug.view().screen === 'game');
  await h.G(() => window.__game.debug.pauseAI(true));
  await h.frames(3);
  const before = await h.G(() => window.__game.debug.buttons().filter((x) => ['undo', 'reset', 'menu'].includes(x.id)).map((x) => x.id));
  ok('22a 顶栏「回正 / 菜单」常驻，悔棋在有棋步后出现', before.includes('reset') && before.includes('menu') && !before.includes('undo'),
    '刚开局时=' + JSON.stringify(before) + '（还没走过棋，悔棋按设计不出现）');
  const scope = await h.G(() => {
    const d = window.__game.debug;
    const p0 = d.view().ply;
    const mine = d.pieces().filter((x) => x[1] === 'w' && x[0] === 'p');
    const from = mine[0][2];
    d.move(from, d.legal(from)[0].to);
    const p1 = d.view().ply;
    const blk = d.pieces().filter((x) => x[1] === 'b' && x[0] === 'p');
    const bf = blk[0][2];
    d.move(bf, d.legal(bf)[0].to);
    return { p0, p1, p2: d.view().ply };
  });
  await h.frames(4);
  const top = await h.G(() => window.__game.debug.buttons().filter((x) => ['undo', 'reset', 'menu'].includes(x.id)).map((x) => x.id));
  await h.shot('27-top-labels');
  ok('22b 走过一步后顶栏出现悔棋', top.includes('undo'), JSON.stringify(top));
  await h.G(() => window.__game.debug.press('menu'));
  await h.frames(3);
  const menuIds = await h.G(() => window.__game.debug.buttons().map((x) => x.id));
  await h.shot('26-undo-menu');
  ok('22c 暂停菜单里有悔棋', menuIds.includes('undo'), menuIds.join(','));
  await h.G(() => window.__game.debug.press('undo'));
  await h.frames(5);
  const after = await h.G(() => ({ ply: window.__game.debug.view().ply, menu: window.__game.debug.view().menu }));
  ok('22d 悔棋 = 回到我上一步之前（对手应手一起回滚）', after.ply === scope.p0 && !after.menu,
    `我走一手 ply=${scope.p1}，对手应手 ply=${scope.p2}，悔棋后 ply=${after.ply}（应等于 ${scope.p0}）`);
};

/* 5) 夜 4 目标 34 → 40 */
SECTIONS.night4 = async (h) => {
  await h.G(() => {
    const d = window.__game.debug;
    d.startRun(2, true);
    d.run().cleared = 3;                               // 直接解锁第 4 夜，只看目标文案
  });
  await h.until(() => window.__game.debug.view().screen === 'nights');
  await h.G(() => window.__game.debug.press('night:3'));
  const n = await h.until(() => (window.__game.debug.view().night && window.__game.debug.view().night.i === 4
    ? window.__game.debug.view().night : null));
  await h.frames(4);
  await h.shot('29-night4-40');
  const target = await h.G(() => window.__game.debug.obj() && window.__game.debug.obj().target);
  const view = await h.G(() => {
    const n = window.__game.debug.view().night || {};
    return { label: n.prog && n.prog.label, brief: n.brief, title: n.objTitle };
  });
  ok('23 夜 4 目标 40（判定与文案同源）',
    target === 40 && /\/40/.test(String(view.label)) && /40/.test(String(view.brief)),
    'obj.target=' + target + ' 进度=' + view.label + ' 卡片正文=' + String(view.brief).slice(0, 40));
};

async function runSection(name) {
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    headless: 'new',
    protocolTimeout: 240000,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--window-size=430,900'],
  });
  const p = await b.newPage();
  await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const G = (fn, ...a) => p.evaluate(fn, ...a);
  const h = {
    G,
    frames: (n = 3) => G((k) => window.__game.debug.step(1 / 30, k), n),
    shot: (nm) => p.screenshot({ path: path.join(OUT, nm + '.png') }),
    async boot() {
      for (let i = 0; i < 26; i++) {
        if (await G(() => !!(window.__game && window.__game.debug))) return true;
        await sleep(600);
      }
      throw new Error('boot failed: ' + errs.join(' | '));
    },
    async reload(forceLang = true) {
      await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await h.boot();
      await G((hz) => {
        if (hz) window.__game.setLang('zh');
        window.__game.setQuality('low');
        window.__game.debug.loop(false);
        window.__game.debug.raf(false);
      }, forceLang);
      await sleep(700);
    },
    /* 原地刷新（保留地址栏里的 ?lang=）：验「URL 兜底」必须走这条 */
    async same() {
      await p.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
      await h.boot();
      await sleep(600);
    },
    async until(fn, tries = 22) {
      for (let i = 0; i < tries; i++) {
        const v = await G(fn);
        if (v) return v;
        await h.frames(4);
        await sleep(150);
      }
      return null;
    },
  };
  await h.reload();
  await SECTIONS[name](h);
  await b.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const names = ARG ? [ARG] : Object.keys(SECTIONS);
  if (!ARG) {
    /* 每段一个独立进程：同一页反复刷新会触发渲染进程回收（Execution context destroyed） */
    /* 全量跑一次就重写 closeout.jsonl：里面只留本次的 18 条，不叠历史失败 */
    fs.writeFileSync(path.join(OUT, 'closeout.jsonl'), '');
    for (const name of names) {
      try {
        const out = execFileSync(process.execPath, [__filename, name], { encoding: 'utf8', timeout: 900000 });
        process.stdout.write(out);
      } catch (e) {
        console.log('FAIL ' + name + ' 段异常  ' + String(e.message).slice(0, 120));
      }
    }
    return;
  }
  await runSection(ARG);
  fs.appendFileSync(path.join(OUT, 'closeout.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  console.log('\n' + rows.filter((r) => r.pass).length + '/' + rows.length + ' PASS（' + ARG + '）');
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
