/* ============================================================
   主控：行动序推进 / 首页演示 / 输入 / 渲染循环 / 语言
   ============================================================ */
import {
  createGame, legalMoves, applyMove, applyAction, inCheck, cloneState, TEMPO,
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
  let timerHandle = null;
  let demo = null;             // { g, n, timer, actor }
  let aiPaused = false;        // 截图脚本用：暂停 AI 自动应招
  let history = [];            // 悔棋快照（存“轮到我方行动之前”的局面）
  let speedMul = 1;            // 验收脚本用：压缩等待时间
  let run = null;              // 远征状态（null = 自由对弈）
  let lesson = null;           // 教学关：{ i, step }
  let spec = null;             // 当前夜的关卡定义
  let card = null;             // 浮层卡：brief / clear / fail / done
  let nightTimer = null;
  let ambientStarted = false;  // 环境音是否已在用户手势里启动

  function later(fn, ms) {
    clearTimeout(timerHandle);
    timerHandle = setTimeout(fn, (ms || 0) * speedMul);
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
    view.card = card;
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
    if (lesson) return;               // 教学关由玩家一步一步推进，引擎不介入
    if (card) return;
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

  function beginWhite(usable) {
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
    /* 连走提速：行动序下 AI 偶尔会连走好几手，第 3 手起加快，避免玩家干等 */
    later(() => {
      const lvl = run && spec
        ? Math.max(1, Math.min(4, (spec.ai || 2) + ((run.difficulty || 1) - 1)))
        : LEVEL;
      const pick = chooseAction(s, 'b', usable, lvl);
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
    const borrowCost = piece.color === 'w' && phase === 'white' ? borrowGapOf(piece) : 0;
    const info = applyAction(s, move, promoType); // 走子 + 回气 + 星象，一条路径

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
      platform.audio.play('capture');
      platform.vibrate(18);
    } else {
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
    if (checkCache) placeCheckRing(s, other);
    else scene.checkRing.visible = false;

    buildTimeline();
    if (run) {
      scene.setStars(s.obj);
      refreshNight();
      if (checkRun()) return;
    }

    if (s.result) {
      later(() => endGame(), 620);
      return;
    }
    if (lesson) { later(() => afterLessonMove(move), 420); return; }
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
    view.result = { win, draw, reason: r.reason };
    platform.audio.play(win ? 'win' : 'slam');
    platform.vibrate(win ? 30 : 40);

    const rec = platform.storage.get('starry3d', { wins: 0, games: 0 });
    rec.games = (rec.games || 0) + 1;
    if (win) rec.wins = (rec.wins || 0) + 1;
    platform.storage.set('starry3d', rec);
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
  platform.onInput((type, x, y, n) => {
    if (type === 'drag') { scene.orbit(n.dx, n.dy); return; }
    if (type === 'wheel') { scene.zoom(n); return; }
    if (type !== 'tap') return;

    // 移动端禁止自动播放，环境音要等到第一次点击（有手势）才放得出来
    if (!ambientStarted) { ambientStarted = true; platform.audio.ambient(); }

    const now = platform.now();
    const isDouble = now - lastTapAt < 300 && Math.abs(x - lastTapX) < 30 && Math.abs(y - lastTapY) < 30;
    lastTapAt = now;
    lastTapX = x;
    lastTapY = y;

    const hit = ui.hit(x, y);
    if (hit) { handleHit(hit); return; }

    if (view.opts) { view.opts = false; return; }
    if (view.langMenu) { view.langMenu = false; return; }

    if (view.screen === 'lessons') return;

    // 首页：点任意处结束演示，直接进入对局
    if (view.screen === 'home') {
      newGame();
      return;
    }
    if (view.screen !== 'game') return;

    if (isDouble && !menuOpen && !promoOpen && !view.result) {
      scene.resetCamera();
      return;
    }

    if (menuOpen || promoOpen || view.result) return;
    if (phase !== 'white') return;

    const sq = scene.squareAt(x, y, W, H);
    if (sq < 0) return;

    const p = s.board[sq];
    if (p && p.alive && p.color === 'w') {
      // 以前这里只认 readyIds，点别的棋子会被悄悄换成「该动的那枚」——
      // 玩家点马却动了兵，这就是「不能自己选棋子」的来源。现在任意己方棋子都能点。
      if (!legalMoves(s, p).length) {
        view.toast = { kind: 'stuck', until: platform.now() + 1700 };
        return;
      }
      if (selected === p) return;
      select(p);
      return;
    }

    if (selected) {
      const mv = moves.find((m) => m.to === sq);
      if (mv) { doMove(selected, mv); return; }
      clearSelect();
    }
  });

  /* ---------- 第一课：九个教学关 ---------- */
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
      view.toast = { kind: 'nudge', until: platform.now() + 1800 };
      applyLessonStep();
      return;
    }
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
    if (id === 'optsClose') { view.opts = false; return; }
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
    if (id === 'wave') {
      // 第二模式是独立页面（独立模块、独立渲染层），跳过去就行
      stopDemo();
      location.href = './wave.html';
      return;
    }
    if (id === 'how') { stopDemo(); view.howFrom = 'home'; view.screen = 'how'; return; }
    if (id === 'back') {
      if (view.langMenu) { view.langMenu = false; return; }
      if (view.screen === 'how') {
        if (view.howFrom === 'game') view.screen = 'game';
        else if (view.howFrom === 'lessons') openLessons();
        else showHome();
        return;
      }
      if (view.screen === 'game') { goHome(); return; }
      return;
    }
    if (id === 'reset') { scene.resetCamera(); return; }
    if (id === 'menu') { menuOpen = true; view.menu = true; return; }
    if (id === 'resume') { menuOpen = false; view.menu = false; return; }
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
