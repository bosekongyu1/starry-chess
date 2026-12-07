/* ============================================================
   主控：行动序推进 / 首页演示 / 输入 / 渲染循环 / 语言
   ============================================================ */
import {
  createGame, legalMoves, applyMove, applyAction, inCheck, cloneState, TEMPO,
  resignGame, agreeDraw, evaluate,
} from './rules.js';
import { chooseMove, chooseAction, dangerMoves, tempoCost, initialOffset } from './ai.js';
import {
  createRun, buildNight, checkObjective, objectiveProgress, ignoresStalemate,
  tickRespawn, rememberHomes, NIGHTS, BOONS, tx, whyText,
} from './run.js';
import { LESSONS, buildLesson, stepDone, sqOf } from './lessons.js';
import { createBoardScene } from './scene3d.js';
import { createFX } from './fx.js';
import { createUI, normalizeLocale } from './ui.js';

const LEVEL = 2;             // 自由对弈的 AI 强度
const DEMO_STEPS = 8;        // 首页演示步数

export function start(platform) {
  const ui = createUI(platform);

  let blackStreak = 0;         // AI 连走计数（仅用于播放节奏）
  let W = platform.width;
  let H = platform.height;

  /* ---- 画质 / 音效（本地记忆；首次按设备给默认值） ---- */
  function autoQuality() {
    try {
      const raw = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
      const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 8;
      const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      if (platform.type !== 'browser') return 'low';
      if (raw >= 2.5 || cores <= 4) return 'low';
      if (mobile && raw >= 2) return 'low';
      return 'high';
    } catch (e) { return 'high'; }
  }

  let quality = platform.storage.get('starry3d.q', null) || autoQuality();
  let sound = platform.storage.get('starry3d.snd', true) !== false;

  const scene = createBoardScene(platform.glCanvas, {
    antialias: platform.type === 'browser',
    shadows: quality === 'high',
    quality,
    stars: platform.type === 'browser' ? 700 : 420,
  });
  // 梵高油画天穹（浏览器端加载；小游戏端保留程序化夜空兜底）
  if (platform.type === 'browser') scene.setSkyTexture('./assets/sky.jpg', './assets/impasto.jpg');
  const fx = createFX(scene.scene);

  function setQuality(q) {
    quality = q === 'low' ? 'low' : 'high';
    scene.setQuality(quality);
    platform.storage.set('starry3d.q', quality);
    view.quality = quality;
    return quality;
  }

  function setSound(on) {
    sound = !!on;
    platform.audio.setEnabled(sound);
    platform.storage.set('starry3d.snd', sound);
    view.sound = sound;
    return sound;
  }

  const view = {
    screen: 'home',
    ply: 0,
    turn: 'w',
    readyCount: 0,
    canMove: 0,
    timeline: [],
    tally: { w: 0, b: 0 },
    result: null,
    promo: false,
    menu: false,
    inCheck: false,
    demo: false,
    langMenu: false,
    opts: false,
    quality,
    sound,
    canUndo: false,
    t: 0,
    hint: { kind: 'ready' },
    borrow: 0,
    borrowFlash: null,
    toast: null,
    lesson: null,
    lessons: null,
    howFrom: 'home',
    w: W, h: H,
    safe: platform.safe,
  };

  /* ---------- 语言 ---------- */
  const savedLang = platform.storage.get('starry3d.lang', null);
  ui.setLang(savedLang || normalizeLocale(platform.language()));

  function setLang(id) {
    ui.setLang(id);
    platform.storage.set('starry3d.lang', ui.lang);
  }

  /* ---------- 对局状态 ---------- */
  let s = null;
  let phase = 'idle';          // idle | white | black | over
  let selected = null;
  let moves = [];
  let pendingPromo = null;
  let readyIds = new Set();
  // 连动上限：同一方最多连着动两枚棋子，然后时间交给对方。
  // 没有这一条，行动值相近的一方会一口气走四步，玩家只会觉得「莫名其妙就被打死了」。
  let burstColor = null;
  let burstCount = 0;
  let tally = { w: 0, b: 0 };
  let menuOpen = false;
  let promoOpen = false;
  let checkCache = false;
  let lastTapAt = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  let elapsed = 0;             // 本局净用时（秒）：弹层/玩法页/结算期间不计
  let comboUntil = 0;          // 连吃提示的消失时刻
  let comboCount = 0;          // 连续吃子手数
  let comboColor = null;
  let lessonSnap = null;       // 教学关：一步之前的样子，走错就退回去
  let timerHandle = null;
  let demo = null;             // { g, n, timer, actor }
  let aiPaused = false;        // 截图脚本用：暂停 AI 自动应招
  let history = [];            // 悔棋快照（存“轮到我方行动之前”的局面）
  let speedMul = 1;            // 验收脚本用：压缩等待时间
  let run = null;              // 远征状态（null = 自由对弈）
  let lesson = null;           // 教学关：{ i, step }
  let spec = null;             // 当前夜的关卡定义
  let card = null;             // 浮层卡：brief / clear / fail / done
  let cardSeq = 0;             // 延时上卡的序号，防止旧卡盖到新的一夜上
  let _stepN = 0;              // 验收用：step() 被调用次数与最近一次出口
  let nightTimer = null;
  let ambientStarted = false;  // 环境音是否已在用户手势里启动

  function later(fn, ms) {
    clearTimeout(timerHandle);
    timerHandle = setTimeout(fn, (ms || 0) * speedMul);
  }

  /* 任何盖住棋盘的界面（菜单 / 升变 / 玩法 / 设置 / 结算）都要把时钟和 AI 一起冻住，
     关掉之后再接着走。以前打开「玩法」AI 照样在背后连走，回来已经输了。 */
  function frozenNow() {
    return view.screen !== 'game' || menuOpen || promoOpen || view.menu || view.promo
      || view.opts || view.langMenu || view.result || !!card;
  }

  /* ---------- 时间轴 ---------- */
  function timelineOf(state) {
    const alive = state.pieces.filter((p) => p.alive);
    const sorted = alive.slice().sort((a, b) => {
      if (Math.abs(a.nextAt - b.nextAt) > 1e-6) return a.nextAt - b.nextAt;
      return a.color === 'w' ? -1 : 1;
    });
    return sorted.slice(0, 6).map((p) => ({
      type: p.type, color: p.color, d: Math.max(0, p.nextAt - state.now),
    }));
  }

  function buildTimeline() {
    if (!s) { view.timeline = []; return; }
    if (lesson) {
      const list = s.pieces.filter((p) => p.alive && p.color === 'w')
        .sort((a, b) => a.nextAt - b.nextAt).slice(0, 6);
      view.timeline = list.map((p) => ({ type: p.type, color: p.color, d: Math.max(0, p.nextAt - s.now) }));
      return;
    }
    view.timeline = timelineOf(s);
  }

  /* ---------- 新对局 ---------- */
  function newGame() {
    stopDemo();
    clearTimeout(timerHandle);
    run = null;
    spec = null;
    lesson = null;
    view.lesson = null;
    card = null;
    view.card = null;
    view.night = null;
    s = createGame();
    tally = { w: 0, b: 0 };
    selected = null;
    moves = [];
    history = [];
    view.canUndo = false;
    pendingPromo = null;
    menuOpen = false;
    promoOpen = false;
    phase = 'white';
    view.result = null;
    view.menu = false;
    view.promo = false;
    view.langMenu = false;
    view.ply = 0;
    view.tally = tally;
    view.screen = 'game';
    view.opts = false;
    /* 重开必须是全新的一块盘：任何上一局的残留都得清掉 */
    elapsed = 0;
    view.elapsed = 0;
    checkCache = false;
    comboCount = 0;
    comboColor = null;
    comboUntil = 0;
    view.combo = null;
    view.toast = null;
    view.warn = null;
    view.borrowFlash = null;
    view.hint = { kind: 'ready' };
    view.inCheck = false;
    view.readyCount = 0;
    lastTapAt = 0;
    lastTapX = 0;
    lastTapY = 0;
    pendingPromo = null;

    for (const p of s.pieces) {
      p.nextAt = initialOffset(p) + (p.sq & 7) * 0.22;
    }
    s.now = 0;
    scene.syncPieces(s.pieces);
    scene.clearHighlights();
    scene.selRing.visible = false;
    scene.checkRing.visible = false;
    scene.lastMarks.forEach((m) => { m.visible = false; });
    scene.cam.thetaT = 0;
    scene.cam.phiT = 0.66;
    scene.setView(1, 0);
    scene.setStars(null);
    scene.setLantern(null);
    platform.audio.play('slam');
    phase = 'white';
    advance(160);
  }

  /* ---------- 星轨远征 ---------- */
  function startRun(difficulty) {
    stopDemo();
    clearTimeout(timerHandle);
    run = createRun();
    run.difficulty = difficulty == null ? 1 : difficulty;
    openNight(0);
  }

  function openNight(index) {
    cardSeq += 1;
    stopDemo();
    clearTimeout(timerHandle);
    burstColor = null;
    burstCount = 0;
    run.night = index;
    const built = buildNight(run, index);
    s = built.state;
    spec = built.spec;
    rememberHomes(s);
    tally = { w: 0, b: 0 };
    selected = null;
    moves = [];
    history = [];
    pendingPromo = null;
    menuOpen = false;
    promoOpen = false;
    phase = 'idle';
    aiPaused = false;
    checkCache = false;
    view.result = null;
    view.menu = false;
    view.promo = false;
    view.langMenu = false;
    view.opts = false;
    view.ply = 0;
    view.tally = tally;
    view.screen = 'game';
    view.canUndo = false;
    lesson = null;
    view.lesson = null;
    view.toast = null;
    view.borrow = 0;
    view.borrowFlash = null;
    view.warn = null;

    scene.syncPieces(s.pieces);
    scene.clearHighlights();
    scene.selRing.visible = false;
    scene.checkRing.visible = false;
    scene.lastMarks.forEach((m) => { m.visible = false; });
    scene.cam.thetaT = 0;
    scene.cam.phiT = 0.66;
    scene.setView(1, 0);
    scene.setStars(s.obj);
    scene.setLantern(s.obj && s.obj.lantern);
    refreshNight();

    card = {
      kind: 'brief',
      name: tx(spec.name, ui.lang),
      brief: tx(spec.brief, ui.lang),
      difficulty: run.difficulty,
    };
    // 教学关的指引线跟着镜头走：每帧重算 from/to 的屏幕坐标
    if (lesson && view.lesson) {
      const LL = LESSONS[lesson.i];
      const st = LL.steps[Math.min(lesson.step, LL.steps.length - 1)];
      view.lesson.fromAt = scene.sqScreen(sqOf(st.piece), W, H);
      view.lesson.toAt = (st.to || []).map((n) => scene.sqScreen(sqOf(n), W, H));
    }

    view.card = card;
    platform.audio.play('slam');
  }

  function beginNight() {
    card = null;
    view.card = null;
    if (!s) return;
    advance(120);
  }

  function finishNight(win, why) {
    if (!run || phase === 'over') return;
    phase = 'over';
    clearSelect();
    scene.checkRing.visible = false;
    platform.audio.play(win ? 'win' : 'slam');
    platform.vibrate(win ? 30 : 45);
    scene.setStars(s.obj);
    if (win) celebrateBoard();

    if (!win) {
      // 输也要说清楚输在哪一步：结算卡第一行是原因，不是关卡简介
      card = {
        kind: 'fail',
        why: whyText(why || 'stale', ui.lang),
        brief: tx(spec.brief, ui.lang),
        goal: tx(spec.name, ui.lang),
      };
      view.card = card;
      return;
    }
    run.cleared = Math.max(run.cleared, run.night + 1);
    const last = run.night + 1 >= NIGHTS.length;
    if (last) {
      card = {
        kind: 'done',
        cleared: run.cleared,
        total: NIGHTS.length,
        boons: run.boons
          .map((id) => BOONS.find((b) => b.id === id))
          .filter(Boolean)
          .map((b) => ({ icon: b.icon, name: tx(b.name, ui.lang) })),
      };
    } else {
      card = { kind: 'clear', mine: s.mine, boons: pickBoons(), picked: -1 };
    }
    // 胜利：全盘星光先亮一会儿，再让结算卡盖上来（卡片会遮住庆祝）
    const made = card;
    const seq = ++cardSeq;
    card = null;
    view.card = null;
    setTimeout(() => {
      if (!card && !view.card && cardSeq === seq) { card = made; view.card = card; }
    }, 950 * speedMul);
  }

  function pickBoons() {
    const owned = new Set(run.boons);
    const pool = BOONS.filter((b) => b.charge || !owned.has(b.id));
    const shuffled = pool.map((b) => ({ b, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.b);
    return shuffled.slice(0, 2).map((b) => ({
      id: b.id,
      icon: b.icon,
      name: tx(b.name, ui.lang),
      desc: tx(b.desc, ui.lang),
    }));
  }

  function takeBoon(i) {
    if (!card || card.kind !== 'clear' || !card.boons) return;
    const b = card.boons[i];
    if (!b) return;
    if (!run.boons.includes(b.id)) run.boons.push(b.id);
    platform.audio.play('capture');
    card = null;
    view.card = null;
    openNight(run.night + 1);
  }

  function retryNight() {
    if (!run) return;
    cardSeq += 1;
    card = null;
    view.card = null;
    openNight(run.night);
  }

  /* 每一步之后：复活 / 星标 / 目标判定 */
  function checkRun() {
    if (!run || !s) return false;
    const born = tickRespawn(s, spec);
    if (born) {
      scene.syncPieces(s.pieces);
      scene.setStars(s.obj);
      platform.audio.play('capture');
    }
    const r = checkObjective(s, spec);
    if (r) { finishNight(r.win, r.why); return true; }
    return false;
  }

  function refreshNight() {
    if (!run || !spec || !s) { view.night = null; return; }
    const powers = BOONS.filter((b) => b.charge && run.boons.includes(b.id))
      .map((b) => ({ id: b.charge, icon: b.icon, charge: run.charges[b.charge] || 0 }));
    view.night = {
      i: run.night + 1,
      total: NIGHTS.length,
      objTitle: tx(spec.name, ui.lang),
      brief: tx(spec.brief, ui.lang),
      prog: objectiveProgress(s, spec),
      powers,
    };
    // 危险提示：黑方只差一颗星就赢，必须让人看得见
    const obj = s.obj;
    view.warn = null;
    if (obj && obj.type === 'gather') {
      const theirs = obj.stars.filter((x) => x.by === 'b').length;
      const mine = obj.stars.filter((x) => x.by === 'w').length;
      if (theirs >= obj.target - 1 && mine < obj.target) view.warn = { kind: 'star' };
    }
    if (obj && obj.type === 'hunt' && obj.limitMine) {
      const left = obj.limitMine - (s.mine || 0);
      if (left <= 3) view.warn = { kind: 'actions', n: left };
    }
  }

  function usePower(kind) {
    if (!run || !s || !run.charges || !run.charges[kind]) return;
    run.charges[kind] = 0;
    if (kind === 'borrow') {
      for (const p of s.pieces) if (p.alive && p.color === 'w') p.nextAt -= 4;
    } else {
      for (const p of s.pieces) if (p.alive && p.color === 'b') p.nextAt += 5;
    }
    platform.audio.play('capture');
    platform.vibrate(12);
    buildTimeline();
    refreshNight();
  }

  /* ---------- 行动序推进 ---------- */
  function advance(delay) {
    later(() => step(), delay || 0);
  }

  function step() {
    _stepN += 1;
    if (lesson) return;               // 教学关由玩家一步一步推进，引擎不介入
    if (card) return;
    if (phase === 'over') return;      // 已经结算：别再开新一手，否则会盖掉结算卡
    if (frozenNow()) { advance(260); return; }   // 被弹层挡住：原地等，解冻后自动续上
    if (s && s.result && run && ignoresStalemate(spec) && s.result.reason === 'stale') s.result = null;
    if (!s || s.result) { endGame(); return; }
    const alive = s.pieces.filter((p) => p.alive);
    if (!alive.length) { endGame(); return; }

    let guard = 0;
    while (guard++ < 400) {
      let t = Infinity;
      for (const p of alive) if (p.alive && p.nextAt < t) t = p.nextAt;
      if (t === Infinity) { endGame(); return; }
      if (t > s.now) s.now = t;
      // 守夜：天亮在这一刻就可以结算，不必等玩家再动一步
      if (run && s.obj && s.obj.type === 'hold' && s.now >= s.obj.target && checkRun()) return;

      const readyW = alive.filter((p) => p.alive && p.color === 'w' && p.nextAt <= s.now + 1e-6);
      const readyB = alive.filter((p) => p.alive && p.color === 'b' && p.nextAt <= s.now + 1e-6);

      if (readyW.length) {
        const usable = usablePieces(s, 'w', readyW);
        if (usable.length) {
          if (burstColor === 'w' && burstCount >= 2 && soonest(s, 'b') - s.now <= 2.0) {
            for (const p of readyW) p.nextAt = s.now + 1.5;
            burstColor = null;
            burstCount = 0;
            continue;
          }
          beginWhite(usable);
          return;
        }
        const wait = stallWait(readyW);
        for (const p of readyW) p.nextAt = s.now + wait;
        continue;
      }
      if (readyB.length) {
        const usable = usablePieces(s, 'b', readyB);
        if (usable.length) {
          if (burstColor === 'b' && burstCount >= 2 && soonest(s, 'w') - s.now <= 2.0) {
            for (const p of readyB) p.nextAt = s.now + 1.5;
            burstColor = null;
            burstCount = 0;
            continue;
          }
          beginBlack(usable);
          return;
        }
        const wait = stallWait(readyB);
        for (const p of readyB) p.nextAt = s.now + wait;
        continue;
      }
      let nt = Infinity;
      for (const p of alive) if (p.alive && p.nextAt < nt) nt = p.nextAt;
      if (nt === Infinity) { endGame(); return; }
      s.now = nt;
    }
  }

  function soonest(state, color) {
    let t = Infinity;
    for (const p of state.pieces) if (p.alive && p.color === color && p.nextAt < t) t = p.nextAt;
    return t;
  }

  /* 一整批棋子都无法行动时的等待时长：按最便宜那枚的行动值折算，
     避免它们每 1.2 就回来占位、把 step() 的循环跑满 */
  function stallWait(list) {
    let cheapest = 5;
    for (const p of list) cheapest = Math.min(cheapest, TEMPO[p.type] || 5);
    return Math.max(2.5, cheapest * 0.6);
  }

  /* 被将军时允许任何能应招的棋子（避免时序死锁） */
  function usablePieces(state, color, ready) {
    const checked = inCheck(state, color);
    if (!checked) return ready.filter((p) => legalMoves(state, p).length > 0);
    return state.pieces.filter((p) => p.alive && p.color === color && legalMoves(state, p).length > 0);
  }

  let _bw = 0;
  function beginWhite(usable) {
    _bw += 1;
    phase = 'white';
    checkCache = inCheck(s, 'w');
    // 就绪 = 免费；被将军时必须能应招，所以那时全部免费。
    // 其余棋子照样能点，只是走一步要「抢时」。
    const free = checkCache
      ? s.pieces.filter((p) => p.alive && p.color === 'w' && legalMoves(s, p).length)
      : usable;
    readyIds = new Set(free.map((p) => p.id));
    view.turn = 'w';
    view.hint = { kind: 'ready' };
    view.borrow = 0;
    buildTimeline();
    if (free.length === 1) select(free[0]);
    else { selected = null; moves = []; scene.showHighlights([]); scene.selRing.visible = false; }
    scene.checkRing.visible = checkCache;
    if (checkCache) placeCheckRing(s, 'w');
  }

  function beginBlack(usable) {
    phase = 'black';
    readyIds = new Set(usable.map((p) => p.id));
    selected = null;
    moves = [];
    view.borrow = 0;
    view.hint = { kind: 'black' };
    scene.showHighlights([]);
    scene.selRing.visible = false;
    view.turn = 'b';
    checkCache = inCheck(s, 'b');
    scene.checkRing.visible = checkCache;
    if (checkCache) placeCheckRing(s, 'b');
    buildTimeline();
    if (aiPaused) return;
    scheduleAI(usable);
  }

  /* 连走提速：行动序下 AI 偶尔会连走好几手，第 3 手起加快，避免玩家干等。
     被弹层挡住时只是把自己往后挪，不丢回合。 */
  function scheduleAI(usable) {
    later(() => {
      if (!s || s.result) { endGame(); return; }
      if (frozenNow()) { scheduleAI(usable); return; }
      const lvl = run && spec
        ? Math.max(1, Math.min(4, (spec.ai || 2) + ((run.difficulty || 1) - 1)))
        : LEVEL;
      const alive = usable.filter((p) => p.alive && legalMoves(s, p).length);
      const pick = chooseAction(s, 'b', alive.length ? alive : usable, lvl);
      if (!pick) { endGame(); return; }
      doMove(pick.piece, pick.m);
    }, blackStreak >= 2 ? 210 : 420);
  }

  function placeCheckRing(state, color) {
    const k = state.pieces.find((p) => p.alive && p.type === 'k' && p.color === color);
    if (k) scene.checkRing.position.copy(scene.sqPos(k.sq)).setY(0.02);
  }

  /* ---------- 首页：行动序自动演示 ---------- */
  function startDemo() {
    stopDemo();
    const g = createGame();
    for (const p of g.pieces) p.nextAt = initialOffset(p) + (p.sq & 7) * 0.22;
    g.now = 0;
    demo = { g, n: 0, timer: null, actor: null };
    view.demo = true;
    view.ply = 0;
    view.timeline = timelineOf(g);
    readyIds = new Set();
    scene.syncPieces(g.pieces);
    scene.clearHighlights();
    scene.selRing.visible = false;
    scene.checkRing.visible = false;
    scene.lastMarks.forEach((m) => { m.visible = false; });
    scene.cam.thetaT = 0.06;
    scene.cam.phiT = 0.56;
    scene.cam.radiusT = scene.baseDistance * 1.2;
    demo.timer = setTimeout(demoStep, 900);
  }

  function stopDemo() {
    if (demo && demo.timer) clearTimeout(demo.timer);
    demo = null;
    view.demo = false;
    readyIds = new Set();
    view.timeline = [];
  }

  /* 第一步：按 nextAt 找出接下来该动的棋子，点亮它们，让时间轴可见地前进 */
  function demoStep() {
    if (!demo) return;
    const g = demo.g;
    if (g.result || demo.n >= DEMO_STEPS) { startDemo(); return; }

    let guard = 0;
    let color = null;
    let usable = null;
    while (guard++ < 200) {
      let t = Infinity;
      for (const p of g.pieces) if (p.alive && p.nextAt < t) t = p.nextAt;
      if (t === Infinity) { startDemo(); return; }
      g.now = Math.max(g.now, t);

      for (const c of ['w', 'b']) {
        const ready = g.pieces.filter((p) => p.alive && p.color === c && p.nextAt <= g.now + 1e-6);
        if (!ready.length) continue;
        const u = usablePieces(g, c, ready);
        if (u.length) { color = c; usable = u; break; }
        for (const p of ready) p.nextAt = g.now + 1.2;
      }
      if (usable) break;
    }
    if (!usable || !usable.length) { startDemo(); return; }

    demo.actor = { color, usable };
    readyIds = new Set(usable.map((p) => p.id));
    view.turn = color;
    view.timeline = timelineOf(g);
    scene.checkRing.visible = inCheck(g, color);
    if (scene.checkRing.visible) placeCheckRing(g, color);
    demo.timer = setTimeout(demoApply, 720);
  }

  /* 第二步：真的落子（走的是真实规则与真实 AI） */
  function demoApply() {
    if (!demo || !demo.actor) return;
    const g = demo.g;
    const { color, usable } = demo.actor;
    const pick = chooseMove(g, color, usable, LEVEL);
    if (!pick) { startDemo(); return; }

    const info = applyMove(g, pick.m, 'q');
    const pos = scene.sqPos(pick.m.to);
    if (info.captured) {
      fx.spawn(info.captured.type, pos, info.captured.color === 'w' ? 0xfff0cc : 0x9fd8ff);
      platform.audio.play('capture');
    } else {
      platform.audio.play('move');
    }
    scene.syncPieces(g.pieces);
    scene.lastMarks[0].visible = true;
    scene.lastMarks[0].position.copy(scene.sqPos(pick.m.from)).setY(0.006);
    scene.lastMarks[1].visible = true;
    scene.lastMarks[1].position.copy(scene.sqPos(pick.m.to)).setY(0.006);

    info.piece.nextAt = g.now + tempoCost(info.piece, info.captured, info.check);
    if (info.captured) {
      for (const p of g.pieces) if (p.alive && p.color !== info.piece.color) p.nextAt += 1.5;
    }

    demo.n += 1;
    demo.actor = null;
    readyIds = new Set();
    view.timeline = timelineOf(g);
    const other = color === 'w' ? 'b' : 'w';
    const chk = inCheck(g, other);
    scene.checkRing.visible = chk;
    if (chk) placeCheckRing(g, other);

    demo.timer = setTimeout(demoStep, 560);
  }

  /* ---------- 选择与落子 ---------- */
  /* 任意己方棋子都可以点：没就绪的走一步叫「抢时」，
     代价是把已经就绪的队友重新推回队列（最多 4 行动值）。 */
  function borrowGapOf(piece) {
    if (!piece || piece.color !== 'w' || !s) return 0;
    const g = piece.nextAt - s.now;
    return g > 0.05 ? Math.min(4, g) : 0;
  }

  function select(piece) {
    selected = piece;
    moves = legalMoves(s, piece);
    scene.showHighlights(moves, dangerMoves(s, piece, moves));
    scene.selRing.visible = true;
    scene.selRing.position.copy(scene.sqPos(piece.sq)).setY(0.02);
    const cost = borrowGapOf(piece);
    view.borrow = cost;
    view.hint = cost > 0 ? { kind: 'borrow', n: cost } : { kind: 'ready' };
  }

  function clearSelect() {
    selected = null;
    moves = [];
    scene.showHighlights([]);
    scene.selRing.visible = false;
    view.borrow = 0;
    view.hint = { kind: 'ready' };
  }

  function doMove(piece, move, promoType) {
    blackStreak = piece.color === 'b' ? blackStreak + 1 : 0;
    if (!s || s.result) return;
    if (move.promo && !promoType) {
      if (!pendingPromo && piece.color === 'w' && phase === 'white') pushHistory();
      pendingPromo = { piece, move };
      promoOpen = true;
      view.promo = true;
      return;
    }
    if (!pendingPromo && piece.color === 'w' && phase === 'white') pushHistory();
    promoOpen = false;
    view.promo = false;
    pendingPromo = null;

    const targetSq = move.to;
    const actorColor = piece.color;
    if (burstColor === actorColor) burstCount += 1;
    else { burstColor = actorColor; burstCount = 1; }
    if (lesson && !lessonSnap) lessonSnap = cloneState(s);
    const borrowCost = piece.color === 'w' && phase === 'white' ? borrowGapOf(piece) : 0;
    const info = applyAction(s, move, promoType); // 走子 + 回气 + 星象，一条路径

    /* 通用和棋规则（五十步 / 三次重复 / 子力不足）对正式对局成立，
       但教学局是残局题、远征夜有自己的胜负条件，都不该被它提前判和。 */
    if (lesson) s.result = null;
    else if (run && s.result && !s.result.winner) s.result = null;

    // 抢时：动用了还没就绪的棋子，已就绪的队友被推回队列
    if (borrowCost > 0) {
      for (const p of s.pieces) {
        if (p.alive && p.color === 'w' && p !== piece) p.nextAt += borrowCost;
      }
      view.borrowFlash = { n: borrowCost, at: Date.now() };
      platform.vibrate(8);
    }

    if (info.captured) {
      tally[info.piece.color] += 1;
      view.tally = tally;
      const cap = info.captured;
      fx.spawn(cap.type, scene.sqPos(targetSq), cap.color === 'w' ? 0xfff0cc : 0x9fd8ff);
      // 吃子分级：吃到大子（后/车）声音更重，吃小兵轻一点
      const heavy = cap.type === 'q' || cap.type === 'r';
      platform.audio.play(heavy ? 'captureBig' : 'capture');
      platform.vibrate(heavy ? 26 : 16);
      scene.shake(heavy ? 0.055 : 0.03);
      // 连续两步吃子 → 中央闪一下「连吃！」
      if (comboColor === info.piece.color) comboCount += 1;
      else { comboColor = info.piece.color; comboCount = 1; }
      if (comboCount >= 2 && info.piece.color === 'w') {
        comboUntil = platform.now() + 1100;
        view.combo = { n: comboCount, until: comboUntil };
        platform.audio.play('combo');
      }
    } else {
      comboCount = 0;
      comboColor = info.piece.color;
      platform.audio.play('move');
    }

    view.ply += 1;
    scene.syncPieces(s.pieces);
    scene.lastMarks[0].visible = true;
    scene.lastMarks[0].position.copy(scene.sqPos(move.from)).setY(0.006);
    scene.lastMarks[1].visible = true;
    scene.lastMarks[1].position.copy(scene.sqPos(move.to)).setY(0.006);
    clearSelect();
    readyIds = new Set();

    const other = info.piece.color === 'w' ? 'b' : 'w';
    checkCache = inCheck(s, other);
    if (checkCache) {
      placeCheckRing(s, other);
      // 被将的那枚王发红脉冲：不看提示行也知道自己有事了
      const k = s.pieces.find((p) => p.alive && p.type === 'k' && p.color === other);
      if (k) scene.flashPiece(k.id);
      platform.vibrate(12);
    } else scene.checkRing.visible = false;

    buildTimeline();
    if (run) {
      scene.setStars(s.obj);
      refreshNight();
      if (checkRun()) return;
    }

    if (lesson) { later(() => afterLessonMove(move), 420); return; }
    if (s.result) {
      later(() => endGame(), 620);
      return;
    }
    advance(330);
  }

  /* ---------- 悔棋 ---------- */
  function pushHistory() {
    history.push({ st: cloneState(s), ply: view.ply, tally: { w: tally.w, b: tally.b } });
    if (history.length > 60) history.shift();
    view.canUndo = true;
  }

  function undo() {
    if (!history.length || promoOpen || menuOpen || !s) return false;
    clearTimeout(timerHandle);
    const snap = history.pop();
    s = snap.st;
    tally = snap.tally;
    view.tally = tally;
    view.ply = snap.ply;
    view.result = null;
    view.canUndo = history.length > 0;
    phase = 'white';
    selected = null;
    moves = [];
    pendingPromo = null;
    promoOpen = false;
    view.promo = false;
    checkCache = inCheck(s, 'w');
    scene.syncPieces(s.pieces);
    scene.clearHighlights();
    scene.selRing.visible = false;
    scene.checkRing.visible = false;
    scene.lastMarks.forEach((m) => { m.visible = false; });
    buildTimeline();
    platform.audio.play('move');
    step();
    return true;
  }

  function endGame() {
    if (run) {
      if (!s || phase === 'over') return;
      const r = checkObjective(s, spec) || { win: false };
      finishNight(r.win, r.why);
      return;
    }
    if (!s || phase === 'over') return;
    phase = 'over';
    clearSelect();
    scene.checkRing.visible = false;
    const r = s.result || { winner: null, reason: 'fifty' };
    const win = r.winner === 'w';
    const draw = !r.winner;
    view.status = win ? 'win' : draw ? 'draw' : 'lose';
    const pay = {
      win,
      draw,
      reason: r.reason,
      giveUp: !!r.giveUp,
      elapsed: Math.round(elapsed),
      ply: view.ply,
      w: tally.w,
      b: tally.b,
    };
    view.result = pay;
    platform.audio.play(win ? 'win' : 'slam');
    platform.vibrate(win ? 30 : 40);
    if (win) {
      celebrateBoard();
      // 将死的全盘星光先亮 900ms，再让结算卡盖上来
      view.result = null;
      setTimeout(() => { if (!view.result && phase === 'over') view.result = pay; }, 900 * speedMul);
    }

    const rec = platform.storage.get('starry3d', { wins: 0, games: 0 });
    rec.games = (rec.games || 0) + 1;
    if (win) rec.wins = (rec.wins || 0) + 1;
    platform.storage.set('starry3d', rec);
  }

  /* 全盘星光：胜利/将死时整块棋盘亮一下，约一秒 */
  function celebrateBoard() {
    const spots = [];
    for (let sq = 0; sq < 64; sq += 4) spots.push(scene.sqPos(sq));
    fx.celebrate(spots);
  }

  /* ---------- 首页 ---------- */
  function showHome() {
    clearTimeout(timerHandle);
    phase = 'idle';
    s = null;
    clearSelect();
    view.result = null;
    view.menu = false;
    view.promo = false;
    view.langMenu = false;
    view.screen = 'home';
    view.opts = false;
    view.lessonProg = lessonDoneCount() + '/' + LESSONS.length;
    menuOpen = false;
    promoOpen = false;
    startDemo();
  }

  function goHome() {
    run = null;
    spec = null;
    lesson = null;
    view.lesson = null;
    card = null;
    view.card = null;
    view.night = null;
    if (scene.setStars) scene.setStars(null);
    if (scene.setLantern) scene.setLantern(null);
    showHome();
  }

  /* ---------- 输入 ---------- */
  /* 点到盘外一点点也别浪费：取最近的格心（46px 内），手机上非常有用 */
  function snapSquare(x, y) {
    let best = -1;
    let bd = Infinity;
    for (let sq = 0; sq < 64; sq++) {
      const pt = scene.sqScreen(sq, W, H);
      const d = (pt[0] - x) * (pt[0] - x) + (pt[1] - y) * (pt[1] - y);
      if (d < bd) { bd = d; best = sq; }
    }
    return bd <= 46 * 46 ? best : -1;
  }

  /* 一次点按的落点候选：棋子/星星给的格子，棋盘平面给的格子，最近格心兜底 */
  function tapCandidates(hit, x, y) {
    const list = [];
    if (hit.on === 'piece' || hit.on === 'star') list.push(hit.sq);
    if (hit.plane >= 0) list.push(hit.plane);
    if (hit.sq >= 0) list.push(hit.sq);
    const near = snapSquare(x, y);
    if (near >= 0) list.push(near);
    return list;
  }

  /* 点到的那一格上站着谁（子被 raycast 漏掉时的兜底：点格子也该选中它） */
  function ownOnSquare(sq) {
    if (!s || sq < 0) return null;
    const p = s.board[sq];
    return p && p.alive && p.color === 'w' ? p : null;
  }

  function tryTapBoard(x, y, isDouble) {
    const hit = scene.pick(x, y, W, H);
    let piece = hit.id >= 0 && s ? s.pieces.find((p) => p.id === hit.id && p.alive) : null;
    if (!piece && hit.plane >= 0) piece = ownOnSquare(hit.plane);

    // 1) 点到自己的棋子（点在头上也算）：选中 / 换选
    if (piece && piece.color === 'w') {
      if (legalMoves(s, piece).length) {
        if (selected === piece) {
          /* 已经选中它了。这时点它自己多半是在点它挡住的那一格（升变格、落点），
             所以先当落点试一次，再当作「重复点自己」忽略。 */
          for (const c of tapCandidates(hit, x, y)) {
            const mv = moves.find((m) => m.to === c);
            if (mv) { doMove(selected, mv); return; }
          }
          return;
        }
        select(piece);
        platform.audio.play('move');
        return;
      }
      /* 这枚棋子现在动不了。它多半只是挡住了身后那一格：
         先把「它挡着的那一格」上的棋子当成真目标，再把那一格当成落点。 */
      const under = hit.plane >= 0 && s.board[hit.plane] && s.board[hit.plane].alive
        ? s.board[hit.plane] : null;
      if (under && under !== piece && under.color === 'w' && legalMoves(s, under).length) {
        if (selected !== under) select(under);
        platform.audio.play('move');
        return;
      }
      if (selected) {
        for (const c of tapCandidates(hit, x, y)) {
          const mv = moves.find((m) => m.to === c);
          if (mv) { doMove(selected, mv); return; }
        }
      }
      view.toast = { kind: 'stuck', until: platform.now() + 1700 };
      scene.shake(0.02);
      platform.vibrate(8);
      return;
    }

    // 2) 已经选中了，点是落点
    if (selected) {
      for (const c of tapCandidates(hit, x, y)) {
        const mv = moves.find((m) => m.to === c);
        if (mv) { doMove(selected, mv); return; }
      }
      // 点空处取消选中；错点给一次轻微抖动，让「点到了但不行」有个回应
      clearSelect();
      scene.shake(0.018);
      return;
    }

    // 3) 什么都没选中、也不是自己的棋子 → 双击回正（与右上角按钮同一行为）
    if (isDouble) scene.resetCamera();
  }

  platform.onInput((type, x, y, n) => {
    if (type === 'drag') { scene.orbit(n.dx, n.dy); return; }
    if (type === 'wheel') { scene.zoom(n); return; }
    if (type !== 'tap') return;

    // 移动端禁止自动播放，环境音要等到第一次点击（有手势）才放得出来
    if (!ambientStarted) { ambientStarted = true; platform.audio.ambient(); }

    const now = platform.now();
    const isDouble = now - lastTapAt < 320 && Math.abs(x - lastTapX) < 34 && Math.abs(y - lastTapY) < 34;
    lastTapAt = now;
    lastTapX = x;
    lastTapY = y;

    const hitBtn = ui.hit(x, y);
    if (hitBtn) { handleHit(hitBtn); return; }

    if (view.opts) { view.opts = false; resumeClock(); return; }
    if (view.langMenu) { view.langMenu = false; resumeClock(); return; }

    if (view.screen === 'lessons') return;

    // 首页：点任意处结束演示，直接进入对局
    if (view.screen === 'home') {
      newGame();
      return;
    }
    if (view.screen !== 'game') return;

    if (menuOpen || promoOpen || view.result || card) return;
    if (lesson) { tryLessonTap(x, y); return; }
    if (phase !== 'white') return;

    tryTapBoard(x, y, isDouble);
  });

  /* ---------- 第一课：九个教学关 ---------- */
  function lessonNudge() {
    scene.shake(0.03);
    view.toast = { kind: 'nudge', until: platform.now() + 1500 };
    platform.audio.play('move');
    platform.vibrate(10);
  }

  /* 教学关的点按：任意己方棋子都能点，点错给抖动，不会有「点了没反应」 */
  function tryLessonTap(x, y) {
    if (!lesson || !s) return;
    const hit = scene.pick(x, y, W, H);
    let piece = hit.id >= 0 ? s.pieces.find((p) => p.id === hit.id && p.alive) : null;
    if (!piece && hit.plane >= 0) piece = ownOnSquare(hit.plane);
    if (piece && piece.color === 'w') {
      if (!legalMoves(s, piece).length) { lessonNudge(); return; }
      if (selected === piece) {
        for (const c of tapCandidates(hit, x, y)) {
          const mv = moves.find((m) => m.to === c);
          if (mv) { doMove(selected, mv); return; }
        }
        return;
      }
      select(piece);
      platform.audio.play('move');
      return;
    }
    // 落点优先于「点到黑子」：吃子本来就是点对方那枚
    if (selected) {
      for (const c of tapCandidates(hit, x, y)) {
        const mv = moves.find((m) => m.to === c);
        if (mv) { doMove(selected, mv); return; }
      }
    }
    lessonNudge();
  }

  const LESSON_KEY = 'sc_lessons';

  function lessonDoneList() {
    const rec = platform.storage.get(LESSON_KEY, null);
    return rec && Array.isArray(rec.done) ? rec.done : [];
  }

  let lessonDoneCache = null;

  function lessonDoneCount() {
    if (lessonDoneCache == null) lessonDoneCache = lessonDoneList().length;
    return lessonDoneCache;
  }

  function markLessonDone(i) {
    const done = lessonDoneList();
    if (!done.includes(i)) {
      done.push(i);
      platform.storage.set(LESSON_KEY, { done });
      lessonDoneCache = done.length;
    }
  }

  function refreshLessonsView() {
    const done = lessonDoneList();
    view.lessons = {
      done: done.length,
      total: LESSONS.length,
      items: LESSONS.map((L, i) => ({
        i,
        type: L.type,
        title: tx(L.title, ui.lang),
        sub: tx(L.sub, ui.lang),
        done: done.includes(i),
        fresh: i === done.length,
      })),
    };
  }

  function openLessons() {
    stopDemo();
    clearTimeout(timerHandle);
    lesson = null;
    view.lesson = null;
    phase = 'idle';
    view.menu = false;
    menuOpen = false;
    view.opts = false;
    view.langMenu = false;
    view.screen = 'lessons';
    refreshLessonsView();
  }

  function startLesson(i) {
    stopDemo();
    clearTimeout(timerHandle);
    run = null;
    spec = null;
    card = null;
    view.card = null;
    view.night = null;
    view.result = null;
    view.promo = false;
    view.menu = false;
    view.opts = false;
    view.langMenu = false;
    menuOpen = false;
    promoOpen = false;
    pendingPromo = null;
    lesson = { i: Math.max(0, Math.min(LESSONS.length - 1, i)), step: 0 };
    history = [];
    view.canUndo = false;
    view.ply = 0;
    view.screen = 'game';
    buildLessonState();
  }

  function buildLessonState() {
    if (!lesson) return;
    const built = buildLesson(lesson.i);
    s = built.state;
    lesson.step = 0;
    tally = { w: 0, b: 0 };
    history = [];
    view.canUndo = false;
    view.ply = 0;
    view.tally = tally;
    view.result = null;
    view.toast = null;
    view.borrowFlash = null;
    view.warn = null;
    elapsed = 0;
    view.elapsed = 0;
    comboCount = 0;
    comboColor = null;
    view.combo = null;
    scene.syncPieces(s.pieces);
    scene.clearHighlights();
    scene.selRing.visible = false;
    scene.checkRing.visible = false;
    scene.lastMarks.forEach((m) => { m.visible = false; });
    scene.cam.thetaT = 0;
    scene.cam.phiT = 0.7;
    scene.setView(1.2, 0.5);
    scene.setLantern(null);
    platform.audio.play('slam');
    applyLessonStep();
  }

  /* 一步一提示：星标指向本步要去的地方，同时替玩家选好该动的棋子 */
  function applyLessonStep() {
    if (!lesson || !s) return;
    const L = LESSONS[lesson.i];
    const step = L.steps[Math.min(lesson.step, L.steps.length - 1)];
    phase = 'white';
    checkCache = inCheck(s, 'w');
    scene.checkRing.visible = checkCache;
    if (checkCache) placeCheckRing(s, 'w');

    scene.setStars(step.to && step.kind !== 'safe'
      ? { stars: step.to.map((n) => ({ sq: sqOf(n), by: null })) }
      : null);

    view.lesson = {
      i: lesson.i,
      total: LESSONS.length,
      step: lesson.step + 1,
      steps: L.steps.length,
      type: L.type,
      title: tx(L.title, ui.lang),
      sub: tx(L.sub, ui.lang),
      aim: tx(step.aim, ui.lang),
      last: lesson.step + 1 >= L.steps.length,
      // 只有讲「行动序 / 抢时」的两关才需要导轨
      rail: L.id === 'walk' || L.id === 'borrow',
    };
    /* 就绪光环：以前这里只把 phase 设成 white，从不设 readyIds，
       课上写着「亮着的棋子已经就绪」，屏幕上却没有任何东西亮 —— 这就是「零反馈」。 */
    const litSqs = (L.ready && L.ready.length ? L.ready : [step.piece]).map(sqOf);
    readyIds = new Set();
    for (const n of litSqs) {
      const q = s.board[n];
      if (q && q.alive && q.color === 'w') readyIds.add(q.id);
    }
    view.readyCount = readyIds.size;

    // 星标已由 3D 层给出；2D 再补一条「从哪到哪」的指引，字和线一起说
    view.lesson.fromSq = sqOf(step.piece);
    view.lesson.toSqs = (step.to || []).map(sqOf);
    view.lesson.hintKind = 'step';

    buildTimeline();
    const p = s.board[sqOf(step.piece)];
    if (p && p.alive) select(p);
    else clearSelect();
  }

  function afterLessonMove(move) {
    if (!lesson || !s) return;
    // 教学局里时间不流动：每步之后所有白子重新就绪，免得提示行一直喊抢时
    for (const p of s.pieces) if (p.alive && p.color === 'w') p.nextAt = s.now;
    const L = LESSONS[lesson.i];
    const step = L.steps[Math.min(lesson.step, L.steps.length - 1)];
    const ok = stepDone(step, s, move) && (step.kind !== 'safe' || !inCheck(s, 'w'));
    if (!ok) {
      // 走错了：把这一步退回去，棋盘抖动 + 一句话，再重新点亮该动的那枚
      if (lessonSnap) {
        s = lessonSnap;
        lessonSnap = null;
        scene.syncPieces(s.pieces);
      }
      lessonNudge();
      applyLessonStep();
      return;
    }
    lessonSnap = null;
    platform.audio.play('capture');
    if (lesson.step + 1 < L.steps.length) {
      lesson.step += 1;
      applyLessonStep();
      return;
    }
    markLessonDone(lesson.i);
    refreshLessonsView();
    view.lessonProg = lessonDoneCount() + '/' + LESSONS.length;
    card = {
      kind: 'lwin',
      i: lesson.i,
      name: tx(L.title, ui.lang),
      next: lesson.i + 1 < LESSONS.length,
    };
    view.card = card;
    platform.audio.play('win');
    platform.vibrate(24);
  }

  /* 关掉弹层之后把行动序接上（这时才允许 AI 继续） */
  function resumeClock() {
    if (!s || view.result || card || lesson) return;
    if (phase === 'white' || phase === 'black') step();
  }

  /* 认输：自由对弈算这局输了；远征里等于放弃这一夜 */
  function resign() {
    menuOpen = false;
    view.menu = false;
    if (!s) return;
    if (run) {
      finishNight(false, 'resign');
      return;
    }
    resignGame(s, 'w');
    s.result.giveUp = true;
    endGame();
  }

  /* 求和：AI 看局面决定收不收（明显亏的时候才收），拒绝也给一句回话 */
  function offerDraw() {
    if (!s || view.result || phase === 'over') return;
    menuOpen = false;
    view.menu = false;
    if (run) {
      view.toast = { kind: 'noDraw', until: platform.now() + 2000 };
      resumeClock();
      return;
    }
    // 只有在明显落后、且棋局已经走开的时候才接受和棋：
    // 开局就主动求和也能白拿半分的话，这个按钮就成了免输键。
    const ev = evaluate(s, 'b');            // 正数 = 黑方占优
    const accept = view.ply >= 24 && ev <= -60;
    if (accept) {
      agreeDraw(s);
      endGame();
      return;
    }
    view.toast = { kind: 'drawNo', until: platform.now() + 2000 };
    platform.audio.play('slam');
    resumeClock();
  }

  function handleHit(id) {
    if (id === 'lessons') { openLessons(); return; }
    if (id === 'lessonsBack') { goHome(); return; }
    if (id.startsWith('lesson:')) { startLesson(Number(id.slice(7))); return; }
    if (id === 'lnext') {
      const n = lesson ? lesson.i + 1 : 0;
      card = null;
      view.card = null;
      if (n < LESSONS.length) startLesson(n); else openLessons();
      return;
    }
    if (id === 'lskip') { handleHit('lnext'); return; }
    if (id === 'lretry') { card = null; view.card = null; buildLessonState(); return; }
    if (id === 'lback') { card = null; view.card = null; openLessons(); return; }
    if (id.startsWith('lang:')) { setLang(id.slice(5)); view.langMenu = false; return; }
    if (id === 'lang') { view.langMenu = !view.langMenu; return; }
    if (id === 'opts') { view.opts = true; return; }
    if (id === 'optsClose') { view.opts = false; resumeClock(); return; }
    if (id === 'qHigh') { setQuality('high'); return; }
    if (id === 'qLow') { setQuality('low'); return; }
    if (id === 'sOn') { setSound(true); return; }
    if (id === 'sOff') { setSound(false); return; }
    if (id === 'undo') { undo(); return; }
    if (id === 'start') { startRun(1); return; }
    if (id === 'free') { newGame(); return; }
    if (id === 'cardOk') { beginNight(); return; }
    if (id.startsWith('diff:')) {
      if (card && card.kind === 'brief') {
        card.difficulty = Number(id.slice(5));
        run.difficulty = card.difficulty;
      }
      return;
    }
    if (id.startsWith('boon:')) { takeBoon(Number(id.slice(5))); return; }
    if (id === 'retryNight') { retryNight(); return; }
    if (id === 'againRun') { startRun(run ? run.difficulty : 1); return; }
    if (id.startsWith('power:')) { usePower(id.slice(6)); return; }
    if (id === 'how') { stopDemo(); view.howFrom = 'home'; view.screen = 'how'; return; }
    if (id === 'back') {
      if (view.langMenu) { view.langMenu = false; return; }
      if (view.screen === 'how') {
        if (view.howFrom === 'game') { view.screen = 'game'; resumeClock(); }
        else if (view.howFrom === 'lessons') openLessons();
        else showHome();
        return;
      }
      if (view.screen === 'game') { goHome(); return; }
      return;
    }
    if (id === 'reset') { scene.resetCamera(); return; }
    if (id === 'menu') { menuOpen = true; view.menu = true; return; }
    if (id === 'resume') { menuOpen = false; view.menu = false; resumeClock(); return; }
    if (id === 'resign') { resign(); return; }
    if (id === 'offerDraw') { offerDraw(); return; }
    if (id === 'restart') { if (run) retryNight(); else newGame(); return; }
    if (id === 'how2') { menuOpen = false; view.menu = false; view.howFrom = 'game'; view.screen = 'how'; return; }
    if (id === 'lessonMenu') { menuOpen = false; view.menu = false; openLessons(); return; }
    if (id === 'home2') { menuOpen = false; goHome(); return; }
    if (id === 'again') { newGame(); return; }
    if (id === 'home') { goHome(); return; }
    if (id.startsWith('promo')) {
      const t = id.slice(5);
      if (pendingPromo) doMove(pendingPromo.piece, pendingPromo.move, t);
      return;
    }
  }

  /* ---------- 尺寸 ---------- */
  platform.onResize((w, h) => {
    platform.width = w;
    platform.height = h;
    resize();
  });

  function resize() {
    W = platform.width;
    H = platform.height;
    view.w = W;
    view.h = H;
    platform.setSize(W, H);
    scene.setSize(W, H, platform.dpr);
  }
  resize();

  /* ---------- 循环 ---------- */
  let prev = platform.now();
  let homeT = 0;

  function frame() {
    const t = platform.now();
    const dt = Math.min(0.06, Math.max(0, (t - prev) / 1000));
    prev = t;
    view.t = t / 1000;

    /* 用时：只有真在下棋时才走表。菜单 / 玩法 / 升变 / 结算都停表。 */
    if (view.screen === 'game' && s && phase !== 'over' && !frozenNow()) elapsed += dt;
    view.elapsed = elapsed;
    if (view.combo && platform.now() > view.combo.until) view.combo = null;
    if (view.toast && view.toast.until && platform.now() > view.toast.until) view.toast = null;

    if (view.screen === 'home') {
      homeT += dt;
      scene.cam.thetaT = 0.06 + Math.sin(homeT * 0.24) * 0.03;
    }

    const state = view.screen === 'home' && demo ? demo.g : s;
    const dimIds = new Set();
    if (state) {
      if (view.screen === 'home' && demo) {
        if (!demo.actor) for (const p of state.pieces) if (p.alive) dimIds.add(p.id);
        else for (const p of state.pieces) if (p.alive && !readyIds.has(p.id)) dimIds.add(p.id);
      } else if (view.screen === 'game' && !view.result) {
        if (lesson) {
          // 教学局里黑方是睡着的：压暗它，让玩家知道这会儿只看白子
          for (const p of state.pieces) if (p.alive && p.color === 'b') dimIds.add(p.id);
        } else if (phase === 'white') {
          // 现在任意己方棋子都能点，所以不再按「就绪」压暗；
          // 只把离得很远（抢时已经封顶）的棋子压一点，给个层次。
          for (const p of state.pieces) {
            if (p.alive && p.color === 'w' && p.nextAt - state.now > 4) dimIds.add(p.id);
          }
        } else if (phase === 'black') {
          for (const p of state.pieces) if (p.alive) dimIds.add(p.id);
        }
      }
    }

    scene.update(dt, {
      selectedId: selected ? selected.id : -1,
      readyIds,
      dimIds,
    });
    fx.update(dt);

    platform.composite(platform.glCanvas);

    view.card = card;
    if (run && view.screen === 'game') refreshNight();
    view.readyCount = readyIds.size;
    view.canMove = readyIds.size;
    view.canUndo = history.length > 0 && !promoOpen && !menuOpen && !lesson;
    view.canDraw = !!s && !lesson && !run && view.screen === 'game' && !view.result && phase !== 'over';
    view.inCheck = view.screen === 'game' ? checkCache : false;
    if (view.screen === 'game' && !view.result) {
      view.status = phase === 'black' ? 'black' : 'white';
    }
    ui.draw(view);

    platform.raf(frame);
  }

  /* ---------- 启动 ---------- */
  platform.audio.ambient();
  showHome();
  platform.raf(frame);

  return {
    newGame, scene, platform, fx,
    setLang, setQuality, setSound, undo,
    // 仅用于自动化截图/验收：直接呈现某个弹层
    debug: {
      press: (id) => { handleHit(id); return view.screen; },
      hits: () => ui.buttons(),
      view: () => view,
      tapSq: (sq) => {
        const [x, y] = scene.sqScreen(sq, W, H);
        const p = scene.squareAt(x, y, W, H);
        return { x, y, sq: p };
      },
      pickAt: (x, y) => scene.pick(x, y, W, H),
      counters: () => ({ beginWhite: _bw, stepCalls: _stepN }),
      /* 棋子头顶（比格心高一点）：触摸命中要能认出来 */
      headSq: (sq) => {
        const [x, y] = scene.sqScreen(sq, W, H);
        return { x, y: y - 18, pick: scene.pick(x, y - 18, W, H) };
      },
      result: (kind) => {
        view.result = { win: kind !== 'lose', draw: kind === 'draw', reason: kind === 'draw' ? 'stale' : 'mate' };
      },
      promo: () => { view.promo = true; },
      menu: () => { view.menu = true; menuOpen = true; },
      close: () => { view.result = null; view.promo = false; view.menu = false; menuOpen = false; },
      pauseAI: (v) => { aiPaused = !!v; if (aiPaused) clearTimeout(timerHandle); },
      speed: (k) => { speedMul = Math.max(0, k); return speedMul; },
      startRun: (d) => { startRun(d == null ? 1 : d); return { run, spec }; },
      run: () => run,
      spec: () => spec,
      card: () => card,
      hit: (id) => { handleHit(id); return card ? card.kind : null; },
      night: () => ({ ...(view.night || {}) }),
      lesson: (i) => { startLesson(i == null ? 0 : i); return { i: lesson.i, step: lesson.step }; },
      lessonInfo: () => ({ ...(view.lesson || {}) }),
      lessons: () => ({ ...(view.lessons || {}) }),
      obj: () => (s ? s.obj : null),
      sel: (sq) => {
        const p = s && s.board[sq];
        if (!p || !p.alive) return null;
        select(p);
        const dg = dangerMoves(s, p, moves);
        return { to: moves.map((m) => m.to), danger: [...dg] };
      },
      pieces: () => (s ? s.pieces.filter((p) => p.alive).map((p) => [p.type, p.color, p.sq, +p.nextAt.toFixed(2)]) : []),
      win: () => { finishNight(true); return card && card.kind; },
      lose: () => { finishNight(false); return card && card.kind; },
      nextNight: () => { openNight(run.night + 1); return run.night; },
      diff: (k) => { card.difficulty = k; run.difficulty = k; return k; },
      tap: (x, y) => {
        const hit = ui.hit(x, y);
        if (hit) { handleHit(hit); return hit; }
        return null;
      },
      buttons: () => ui.buttons(),
      legal: (from) => {
        const p = s && s.board[from];
        if (!p || !p.alive) return [];
        return legalMoves(s, p).map((m) => ({ to: m.to, promo: !!m.promo, capture: m.capture }));
      },
      force: (list, now) => {
        if (!s) return false;
        for (const p of s.pieces) p.alive = false;
        s.board = new Array(64).fill(null);
        const spare = {};
        for (const p of s.pieces) {
          const k = p.type + p.color;
          (spare[k] = spare[k] || []).push(p);
        }
        for (const it of list) {
          const pool = spare[it.t + it.c];
          const p = pool && pool.length ? pool.shift() : null;
          if (!p) continue;
          p.alive = true;
          p.type = it.t;
          p.sq = it.sq;
          p.moved = true;
          p.nextAt = it.at == null ? (now || 0) : it.at;
          s.board[it.sq] = p;
        }
        s.now = now || 0;
        s.result = null;
        s.ep = -1;
        s.castle = { w: { k: false, q: false }, b: { k: false, q: false } };
        scene.syncPieces(s.pieces);
        scene.clearHighlights();
        scene.lastMarks.forEach((m) => { m.visible = false; });
        checkCache = inCheck(s, 'w');
        buildTimeline();
        phase = 'idle';
        selected = null;
        moves = [];
        clearSelect();
        step();
        return true;
      },
      move: (from, to, promo) => {
        if (!s || !s.board[from]) return false;
        const mv = legalMoves(s, s.board[from]).find((m) => m.to === to);
        if (!mv) return false;
        doMove(s.board[from], mv, promo);
        return true;
      },
    },
    stopDemo,
    state: () => ({
      screen: view.screen,
      phase,
      ply: view.ply,
      demo: view.demo,
      demoStep: demo ? demo.n : 0,
      lang: ui.lang,
      langMenu: view.langMenu,
      opts: view.opts,
      quality: scene.quality,
      sound,
      canUndo: history.length > 0,
      ready: [...readyIds],
      selected: selected ? selected.sq : -1,
      moves: moves.map((m) => m.to),
      result: s && s.result,
      now: (view.screen === 'home' && demo ? demo.g.now : (s ? s.now : 0)),
      pieces: (view.screen === 'home' && demo ? demo.g.pieces : (s ? s.pieces : []))
        .map((p) => ({ id: p.id, t: p.type, c: p.color, sq: p.sq, alive: p.alive, at: p.nextAt })),
    }),
  };
}
