/* ============================================================
   主控：行动序推进 / 首页演示 / 输入 / 渲染循环 / 语言
   ============================================================ */
import {
  createGame, legalMoves, applyMove, applyAction, inCheck, cloneState, TEMPO,
  resignGame, agreeDraw, evaluate,
} from './rules.js';
import { chooseMove, chooseAction, dangerMoves, tempoCost, initialOffset, profileFor, profileSummary } from './ai.js';
import {
  createRun, buildNight, checkObjective, objectiveProgress, ignoresStalemate,
  tickRespawn, rememberHomes, NIGHTS, BOONS, tx, whyText,
} from './run.js';
import { LESSONS, buildLesson, stepDone, sqOf } from './lessons.js';
import { createBoardScene } from './scene3d.js';
import { createFX } from './fx.js';
import { createUI, normalizeLocale } from './ui.js';

const LEVEL = 2;             // 自由对弈的 AI 强度
const VERSION = '1.5.6';     // 与 package.json 同步；设置页会显示
const DEMO_STEPS = 8;        // 首页演示步数

export function start(platform) {
  const ui = createUI(platform);

  let blackStreak = 0;         // AI 连走计数（仅用于播放节奏）
  let lastStrike = null;       // 最后一次行动：{sq, id, type, color, capType} —— 结算特效的主角
  let lastStrikeW = null;      // 同上，但只记玩家（白）的那一手：赢了就点亮它
  let lastAiCfg = null;        // 最近一次 AI 实际用的档位配置（debug 取证用）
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
  /* 难度：0 平静 / 1 深夜 / 2 月蚀。自由对弈直接用它，远征用它做默认；
     以前这里只有 `run.difficulty || 1`，0 被当成 1，所以「平静」和「深夜」是同一份配置。 */
  const rawDiff = platform.storage.get('starry3d.diff', 0);
  let aiDiff = Math.max(0, Math.min(2, Number(rawDiff) || 0));
  /* 音乐 / 音效各有一套开关与音量，另外留一个「一键静音」只管当前对局 */
  const audioPrefs = {
    music: platform.storage.get('starry3d.music', true) !== false,
    musicVol: platform.storage.get('starry3d.musicVol', 0.5),
    sfx: platform.storage.get('starry3d.sfx', true) !== false,
    sfxVol: platform.storage.get('starry3d.sfxVol', 0.85),
    muted: false,
  };
  let sound = audioPrefs.music || audioPrefs.sfx;

  /* 落地事件队列：音效 / 粒子 / 被吃子倒下 / 吃子计数全都挂在这里，
     由 3D 层的「这一枚棋子落地」这一个事件触发，画面和声音不可能漂开。 */
  const trace = [];
  function traceAdd(k, v) {
    if (trace.length > 600) trace.shift();
    trace.push([Math.round(performance.now()), k, v == null ? null : v]);
  }

  let moveGen = 0;   // 局面代数：悔棋 / 重开 / 换关后，旧的兜底定时器一律作废
  const pendingLand = new Map();
  function afterLand(id, fn) {
    if (!pendingLand.has(id)) pendingLand.set(id, []);
    pendingLand.get(id).push(fn);
  }
  function runLand(id) {
    const q = pendingLand.get(id);
    if (!q) return;
    pendingLand.delete(id);
    for (const fn of q) fn();
  }
  function flushLand(run) {
    const all = [...pendingLand.values()];
    pendingLand.clear();
    if (run !== false) for (const q of all) for (const fn of q) fn();
  }

  /* 音效统一从这里出，顺带留下时间戳（只用于自测） */
  {
    const raw = platform.audio.play;
    platform.audio.play = function (name, opt) { traceAdd('sfx', name); return raw.call(this, name, opt); };
  }

  const scene = createBoardScene(platform.glCanvas, {
    onLand: (id) => { traceAdd('sceneLand', id); runLand(id); },
    /* Low 档不建 MSAA 上下文：WebGL 的抗锯齿只能在创建时定，所以按第一次读到的画质决定。
       运行中从 High 切到 Low，阴影 / 分辨率立刻生效，MSAA 要等下次刷新才落下来。 */
    antialias: platform.type === 'browser' && quality !== 'low',
    shadows: quality === 'high',
    quality,
    stars: platform.type === 'browser' ? 700 : 420,
    /* 上下文丢失 / 恢复：界面上给一行提示，恢复后自己消失 */
    onContextLost: () => { view.ctxLost = true; },
    onContextRestored: () => { view.ctxLost = false; },
  });
  /* 梵高油画天穹（浏览器端加载；小游戏端保留程序化夜空兜底）。
     贴图按屏幕最长边 × DPR 挑尺寸：手机发 2048（低画质 1536），只有大屏高分才发 4096，
     别让 3.4 MB 的整张原图压到手机上。 */
  const SKY_FLOW = './assets/sky-flow.jpg';
  let skyUrl = '';
  function skyUrlFor(q) {
    const long = Math.max(W || 0, H || 0) * (platform.dpr || 1);
    if (q === 'low') return long > 2200 ? './assets/sky-starry-2048.jpg' : './assets/sky-starry-1536.jpg';
    return long > 2000 ? './assets/sky-starry-4096.jpg' : './assets/sky-starry-2048.jpg';
  }
  function applySky() {
    if (platform.type !== 'browser') return;
    const u = skyUrlFor(quality);
    if (u === skyUrl) return;
    skyUrl = u;
    scene.setSkyTexture(u, SKY_FLOW);
  }
  applySky();
  const fx = createFX(scene.scene);

  function setQuality(q) {
    quality = q === 'low' ? 'low' : 'high';
    scene.setQuality(quality);
    applySky();
    platform.storage.set('starry3d.q', quality);
    view.quality = quality;
    return quality;
  }

  function applyAudio() {
    const A = platform.audio;
    if (A.setMusic) A.setMusic(audioPrefs.music);
    if (A.setMusicVol) A.setMusicVol(audioPrefs.musicVol);
    if (A.setSfx) A.setSfx(audioPrefs.sfx);
    if (A.setSfxVol) A.setSfxVol(audioPrefs.sfxVol);
    if (A.muteAll) A.muteAll(audioPrefs.muted);
    else if (A.setEnabled) A.setEnabled(!audioPrefs.muted && (audioPrefs.music || audioPrefs.sfx));
    platform.storage.set('starry3d.music', audioPrefs.music);
    platform.storage.set('starry3d.musicVol', audioPrefs.musicVol);
    platform.storage.set('starry3d.sfx', audioPrefs.sfx);
    platform.storage.set('starry3d.sfxVol', audioPrefs.sfxVol);
    sound = audioPrefs.music || audioPrefs.sfx;
    view.sound = sound;
    view.audio = { ...audioPrefs };
    return sound;
  }

  function setSound(on) {
    audioPrefs.music = !!on;
    audioPrefs.sfx = !!on;
    return applyAudio();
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
    audio: { ...audioPrefs },
    canUndo: false,
    t: 0,
    hint: { kind: 'ready' },
    borrow: 0,
    borrowFlash: null,
    toast: null,
    lesson: null,
    lessons: null,
    howFrom: 'home',
    aiDiff,
    aiRows: [0, 1, 2].map((k) => profileSummary(LEVEL, k)),
    w: W, h: H,
    safe: platform.safe,
    version: VERSION,
    reduced: !!platform.reducedMotion,
    ctxLost: false,
    kbFocus: null,
    kbSq: null,
    kbSqAt: null,
  };

  /* 减少动态效果：跟着系统设置走，运行中切换也立刻生效（场景层会停掉天空流动 / 星点 / 呼吸环） */
  let reduceMotion = !!platform.reducedMotion;
  function syncMotion() {
    const now = !!platform.reducedMotion;
    if (now === reduceMotion) return;
    reduceMotion = now;
    view.reduced = now;
    if (scene.setReducedMotion) scene.setReducedMotion(now);
  }
  if (scene.setReducedMotion) scene.setReducedMotion(reduceMotion);

  /* ---------- 语言 ---------- */
  /* 语言必须在刷新之后还认得出来。localStorage 在某些环境下会抛异常、被清空或被第三方
     iframe 隔离，所以读的时候走一条链兜底：storage → sessionStorage → cookie → URL(?lang=)
     → 浏览器语言；用户选定之后四处都写一遍，下次刷新谁还在就用谁。 */
  const LANG_KEY = 'starry3d.lang';

  function cookieGet(name) {
    try {
      if (typeof document === 'undefined' || !document.cookie) return null;
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    } catch (e) { return null; }
  }
  function cookieSet(name, val) {
    try {
      if (typeof document === 'undefined') return;
      document.cookie = name + '=' + encodeURIComponent(val) + '; path=/; max-age=31536000; SameSite=Lax';
    } catch (e) { /* 隐私模式下写不了 cookie 也不影响游戏 */ }
  }
  function sessionGet(key) {
    try { return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function sessionSet(key, val) {
    try { if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, val); } catch (e) { /* 忽略 */ }
  }
  function queryLang() {
    try {
      /* 注意：本文件里的 history 是悔棋快照数组，浏览器历史要显式走 window.history */
      if (typeof window === 'undefined' || !window.location || !window.location.search) return null;
      return new URLSearchParams(window.location.search).get('lang');
    } catch (e) { return null; }
  }
  /* 把语言留在地址栏里：storage 被清掉（隐私模式 / 隔离 iframe）时，刷新仍然认得出 */
  function urlLang(id) {
    try {
      if (typeof window === 'undefined' || !window.location || !window.history || !window.history.replaceState) return;
      const u = new URL(window.location.href);
      if (u.searchParams.get('lang') === id) return;
      u.searchParams.set('lang', id);
      window.history.replaceState(null, '', u.toString());
      return u.toString();
    } catch (e) { /* file:// 下 replaceState 可能受限，忽略 */ }
  }
  function writeLang(id) {
    platform.storage.set(LANG_KEY, id);
    sessionSet(LANG_KEY, id);
    cookieSet(LANG_KEY, id);
    urlLang(id);
  }

  const savedLang = platform.storage.get(LANG_KEY, null)
    || sessionGet(LANG_KEY)
    || cookieGet(LANG_KEY)
    || queryLang();
  ui.setLang(savedLang ? normalizeLocale(savedLang) : normalizeLocale(platform.language()));
  writeLang(ui.lang);            // 启动即回写：以前只有「用户主动选」才写，存档一丢就永远回浏览器语言

  function setLang(id) {
    ui.setLang(id);
    writeLang(ui.lang);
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

  /* 场景切换：先压暗、在中间那一刻换场、再亮回来，共 300ms。
     以前是硬切，眼睛会「跳」一下。 */
  let fade = null;
  let fadeDur = 300;           // 默认 300ms；录制演示片时用 debug.fadeMs() 放慢，好让逐帧截图抓得到中间态
  function switchScreen(fn, dur) {
    const d = reduceMotion ? 0 : (dur || fadeDur);   // 减少动态效果：不压暗，直接换场
    if (fade) return;                       // 正在切就忽略连点
    if (d <= 0) { try { fn(); } catch (e) { /* 切场失败不影响主循环 */ } return; }
    fade = { t0: platform.now(), dur: d };
    setTimeout(() => { try { fn(); } catch (e) { /* 切场失败不影响主循环 */ } }, d / 2);
  }
  let bannerUntil = 0;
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
    pendingLand.clear();
    moveGen += 1;
    scene.flushKills();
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
    view.banner = null;
    view.bannerUntil = 0;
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
  /* 每夜的一句话胜负条件：直接用目标数据填模板，保证和实际判定一致 */
  function ruleOf(spec, T) {
    const o = spec.obj || {};
    const t = (k, v) => (T[k] || '').replace(/\{t\}/g, String(v));
    if (o.type === 'gather') return t('ruleGather', o.target);
    if (o.type === 'escort') return T.ruleEscort;
    if (o.type === 'hunt') return t('ruleHunt', o.limitMine);
    if (o.type === 'hold') return t('ruleHold', o.target);
    if (o.type === 'mate') return t('ruleMate', o.limitMine);
    return '';
  }

  function refreshNightsView() {
    const T = ui.T();
    const cleared = run ? run.cleared : 0;
    view.nights = {
      cleared,
      total: NIGHTS.length,
      items: NIGHTS.map((n, i) => ({
        i,
        name: tx(n.name, ui.lang),
        rule: ruleOf({ obj: n.obj }, T),
        detail: tx(n.brief, ui.lang),
        cleared: i < cleared,
        locked: i > cleared,
        current: i === cleared,
      })),
    };
  }

  function openNights() {
    if (!run) { startRun(1); return; }
    stopDemo();
    clearTimeout(timerHandle);
    card = null;
    view.card = null;
    view.menu = false;
    menuOpen = false;
    view.opts = false;
    view.langMenu = false;
    view.screen = 'nights';
    refreshNightsView();
    platform.audio.play('move');
  }

  /* ---------- 远征进度落盘 ----------
     cleared / boons / difficulty 存 localStorage，刷新或重开都保留解锁；
     「再来一次远征」才真正清零。 */
  const RUN_KEY = 'starry3d.run';

  function saveRun() {
    if (!run) return;
    platform.storage.set(RUN_KEY, {
      cleared: run.cleared || 0,
      boons: (run.boons || []).slice(),
      difficulty: run.difficulty == null ? aiDiff : run.difficulty,
      best: run.best || 0,
    });
  }

  function loadRun(difficulty) {
    const saved = platform.storage.get(RUN_KEY, null) || {};
    const r = createRun();
    r.cleared = Math.max(0, Math.min(NIGHTS.length, saved.cleared | 0));
    r.boons = Array.isArray(saved.boons)
      ? saved.boons.filter((id) => BOONS.some((b) => b.id === id))
      : [];
    r.best = saved.best || 0;
    r.difficulty = difficulty == null
      ? (saved.difficulty == null ? aiDiff : saved.difficulty)
      : difficulty;
    // 接着上次的夜打；已经全通就回到第一夜（但解锁保留）
    r.night = r.cleared >= NIGHTS.length ? 0 : r.cleared;
    return r;
  }

  /* 难度只有一个来源：setAiDiff。首页的 chips 和夜卡的 chips 都走这里，
     这样「点了没反应」不可能再出现 —— 数值、存档、画面上的高亮是同一份状态。 */
  function setAiDiff(k) {
    const next = Math.max(0, Math.min(2, Math.round(Number(k) || 0)));
    aiDiff = next;
    view.aiDiff = next;
    view.aiRows = [0, 1, 2].map((k) => profileSummary(LEVEL, k));
    platform.storage.set('starry3d.diff', next);
    if (run) { run.difficulty = next; saveRun(); }
    platform.audio.play('move');
    platform.vibrate(6);
  }

  function startRun(difficulty, fresh) {
    stopDemo();
    clearTimeout(timerHandle);
    if (fresh) {
      platform.storage.set(RUN_KEY, null);
      run = createRun();
      run.difficulty = difficulty == null ? aiDiff : difficulty;
    } else {
      run = loadRun(difficulty);
    }
    saveRun();
    openNights();
  }

  function openNight(index) {
    cardSeq += 1;
    stopDemo();
    clearTimeout(timerHandle);
    pendingLand.clear();
    moveGen += 1;
    scene.flushKills();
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
    lastStrike = null;
    lastStrikeW = null;
    // 每一夜从零计时，否则夜卡上的「用时」会把上一夜一起算进来
    elapsed = 0;
    view.elapsed = 0;
    view.tally = tally;
    view.screen = 'game';
    view.canUndo = false;
    lesson = null;
    view.lesson = null;
    view.toast = null;
    view.borrow = 0;
    view.borrowFlash = null;
    view.warn = null;
    view.banner = null;
    view.bannerUntil = 0;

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
      rule: ruleOf(spec, ui.T()),
      difficulty: run.difficulty,
      // 三档的真实参数：深度 / 每手思考毫秒，弹窗直接写出来
      diffRows: [0, 1, 2].map((k) => profileSummary(spec.ai || 2, k)),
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
    scene.setStars(s ? s.obj : null);
    // 输了也要有个收场：认输给克制的薄光，被将死仍然点亮决定性那枚
    celebrateBoard(win ? {} : (why === 'resign' ? { restrained: true } : {}));
    // 每张夜卡都带账：用时 / 步数 / 双方吃子
    const stat = {
      secs: Math.round(elapsed) || 0,
      ply: view.ply || 0,
      w: tally.w || 0,
      b: tally.b || 0,
    };

    if (!win) {
      // 输也要说清楚输在哪一步：结算卡第一行是原因，不是关卡简介
      const fail = {
        kind: 'fail',
        why: whyText(why || 'stale', ui.lang),
        brief: tx(spec.brief, ui.lang),
        goal: tx(spec.name, ui.lang),
        stat,
      };
      const seq0 = ++cardSeq;
      later(() => {
        if (card || view.card || cardSeq !== seq0) return;
        card = fail;
        view.card = card;
      }, 700 * speedMul);
      return;
    }
    run.cleared = Math.max(run.cleared, run.night + 1);
    saveRun();
    const last = run.night + 1 >= NIGHTS.length;
    if (last) {
      card = {
        kind: 'done',
        cleared: run.cleared,
        total: NIGHTS.length,
        stat,
        boons: run.boons
          .map((id) => BOONS.find((b) => b.id === id))
          .filter(Boolean)
          .map((b) => ({ icon: b.icon, name: tx(b.name, ui.lang) })),
      };
    } else {
      card = { kind: 'clear', mine: s.mine, boons: pickBoons(), picked: -1, stat };
    }
    // 胜利：全盘星光先亮一会儿，再让结算卡盖上来（卡片会遮住庆祝）
    const made = card;
    const seq = ++cardSeq;
    card = null;
    view.card = null;
    setTimeout(() => {
      if (!card && !view.card && cardSeq === seq) { card = made; view.card = card; }
    }, 1000 * speedMul);
  }

  function pickBoons() {
    const owned = new Set(run.boons);
    const pool = BOONS.filter((b) => b.charge || !owned.has(b.id));
    const shuffled = pool.map((b) => ({ b, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.b);
    const T = ui.T();
    return shuffled.slice(0, 2).map((b) => ({
      id: b.id,
      icon: b.icon,
      name: tx(b.name, ui.lang),
      desc: tx(b.desc, ui.lang),
      // 卡片右上角的角标：被动 / 每夜一次 / 不叠加
      tag: b.tagKey ? (T[b.tagKey] || '') : '',
    }));
  }

  function takeBoon(i) {
    if (!card || card.kind !== 'clear' || !card.boons) return;
    const b = card.boons[i];
    if (!b) return;
    if (!run.boons.includes(b.id)) run.boons.push(b.id);
    platform.audio.play('capture');
    saveRun();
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

  /* 横幅：将军 / 反将 / 连吃之外的节点提示，2 秒淡出 */
  function banner(kind, mine) {
    bannerUntil = platform.now() + 1800;
    view.banner = { kind, mine };
    view.bannerUntil = bannerUntil;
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
    // 上一手还没落地：等它落稳再走，别让两枚棋子在半空中换位
    if (pendingLand.size) { advance(90); return; }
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
          /* 自由对弈的「喘息」：对手连走两手之后，把玩家最快能动的棋子提前到现在。
             行动序本身是滚雪球式的（吃子还会把对方全队往后推），一步走错就只能
             看着对手连动 —— 这条规则给玩家一个切入口，每连两手最多插一次。 */
          if (!run && !lesson && blackStreak >= 2) {
            const mine = s.pieces.filter((p) => p.alive && p.color === 'w').sort((a, b) => a.nextAt - b.nextAt);
            let bumped = false;
            for (const q of mine) {
              if (q.nextAt - s.now <= 0.6) break;
              if (legalMoves(s, q).length) {
                q.nextAt = s.now;
                blackStreak = 0;
                bumped = true;
                view.toast = { kind: 'breath', until: platform.now() + 1500 };
                break;
              }
            }
            if (bumped) continue;
          }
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
      const lv = spec ? (spec.ai || 2) : LEVEL;
      const cfg = profileFor(lv, run ? (run.difficulty == null ? 1 : run.difficulty) : aiDiff);
      lastAiCfg = { night: lv, difficulty: run ? (run.difficulty == null ? 1 : run.difficulty) : aiDiff, ...cfg };
      const alive = usable.filter((p) => p.alive && legalMoves(s, p).length);
      const pick = chooseAction(s, 'b', alive.length ? alive : usable, cfg);
      if (!pick) { endGame(); return; }
      doMove(pick.piece, pick.m);
    }, blackStreak >= 2 ? 620 : 460);
  }

  function placeCheckRing(state, color) {
    const k = state.pieces.find((p) => p.alive && p.type === 'k' && p.color === color);
    if (k) scene.checkRing.position.copy(scene.sqPos(k.sq)).setY(0.02);
  }

  /* ---------- 首页：行动序自动演示 ---------- */
  /* restage：每次演示走完会自己重开一盘，重开时不该把玩家转到的视角拉回去，
     只在该进场（showHome）时把镜头交给呼吸机位。 */
  function startDemo(restage) {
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
    if (!restage || !scene.cam.touched) {
      scene.cam.thetaT = 0.06;
      scene.cam.phiT = 0.56;
      scene.cam.radiusT = scene.baseDistance * 1.2;
    }
    if (!restage) scene.releaseCam();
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
    if (g.result || demo.n >= DEMO_STEPS) { startDemo(true); return; }

    let guard = 0;
    let color = null;
    let usable = null;
    while (guard++ < 200) {
      let t = Infinity;
      for (const p of g.pieces) if (p.alive && p.nextAt < t) t = p.nextAt;
      if (t === Infinity) { startDemo(true); return; }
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
    if (!usable || !usable.length) { startDemo(true); return; }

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
    if (!pick) { startDemo(true); return; }

    const info = applyMove(g, pick.m, 'q');
    const pos = scene.sqPos(pick.m.to);
    const cap = info.captured || null;
    scene.syncPieces(g.pieces, cap ? new Set([cap.id]) : null);
    // 演示也走同一条落地事件：声音与粒子在棋子落地那一帧才出现
    afterLand(info.piece.id, () => {
      if (cap) {
        scene.kill(cap.id);
        fx.spawn(cap.type, pos, cap.color === 'w' ? 0xfff0cc : 0x9fd8ff);
        platform.audio.play('capture');
      } else {
        platform.audio.play('move');
      }
    });
    demo.lastHop = scene.hopMs(pick.m.from, pick.m.to) * 1000 + 30;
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

    demo.timer = setTimeout(demoStep, Math.max(560, (demo.lastHop || 560) + 220));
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
    /* 升变：先把兵走到最后一格、把新棋子摆出来给玩家看清楚（0.8s），
       再弹出「换成什么」。所以这一手立刻以「后」落地，面板延后打开。 */
    /* 只有玩家（白）才弹「换成什么」：AI 升变一律变后，绝不让面板挡在对手回合里 */
    const provisional = !!(move.promo && !promoType && piece.color === 'w');
    if (provisional) {
      if (piece.color === 'w' && phase === 'white') pushHistory();
      pendingPromo = { piece, move };
      promoOpen = false;
      view.promo = false;
    } else {
      if (!pendingPromo && piece.color === 'w' && phase === 'white') pushHistory();
      promoOpen = false;
      view.promo = false;
      if (!pendingPromo) pendingPromo = null;
    }

    const targetSq = move.to;
    const actorColor = piece.color;
    if (burstColor === actorColor) burstCount += 1;
    else { burstColor = actorColor; burstCount = 1; }
    if (lesson && !lessonSnap) lessonSnap = cloneState(s);
    const borrowCost = piece.color === 'w' && phase === 'white' ? borrowGapOf(piece) : 0;
    const info = applyAction(s, move, promoType || 'q'); // 走子 + 回气 + 星象，一条路径
    /* 记住这一手是谁下的、吃了什么：结算时把星光开在这枚棋子脚下，
       而不是像以前那样固定往 a/e 列的十六个格子上撒（看着像「最左边一竖排」）。 */
    lastStrike = {
      sq: move.to,
      id: info.piece.id,
      type: info.piece.type,
      color: info.piece.color,
      capType: info.captured ? info.captured.type : null,
    };
    if (info.piece.color === 'w') lastStrikeW = lastStrike;

    /* 通用和棋规则（五十步 / 三次重复 / 子力不足）对正式对局成立，
       但教学局是残局题、远征夜有自己的胜负条件，都不该被它提前判和。 */
    /* 教学局同样要保留「将死」——将死那一课靠 s.result.winner 判定过关；
       只清和棋类的通用判定。 */
    if (lesson) { if (s.result && !s.result.winner) s.result = null; }
    else if (run && s.result && !s.result.winner) s.result = null;

    // 抢时：动用了还没就绪的棋子，已就绪的队友被推回队列
    if (borrowCost > 0) {
      for (const p of s.pieces) {
        if (p.alive && p.color === 'w' && p !== piece) p.nextAt += borrowCost;
      }
      view.borrowFlash = { n: borrowCost, at: Date.now() };
      platform.vibrate(8);
    }

    /* 音画同源：这一步的所有反馈（打击音 / 粒子 / 被吃子倒下 / 吃子计数 / 星星消失）
       都挂到「这枚棋子落地」上，不再在按下棋子的瞬间就播。 */
    const cap = info.captured || null;
    const hop = scene.hopMs(move.from, move.to);     // 秒
    const landDelay = hop * 1000 + 30;               // 落点 + 一帧

    view.ply += 1;
    scene.syncPieces(s.pieces, cap ? new Set([cap.id]) : null);
    scene.lastMarks[0].visible = true;
    scene.lastMarks[0].position.copy(scene.sqPos(move.from)).setY(0.006);
    scene.lastMarks[1].visible = true;
    scene.lastMarks[1].position.copy(scene.sqPos(move.to)).setY(0.006);
    clearSelect();
    readyIds = new Set();

    traceAdd('move', { from: move.from, to: move.to, cap: cap ? cap.id : -1, hop: +hop.toFixed(3) });
    afterLand(info.piece.id, () => {
      traceAdd('land', info.piece.id);
      if (cap) {
        tally[info.piece.color] += 1;
        view.tally = tally;
        // 被吃的那一枚：倾倒 + 缩小后消失，和粒子、打击音同一帧
        scene.kill(cap.id);
        fx.spawn(cap.type, scene.sqPos(targetSq), cap.color === 'w' ? 0xfff0cc : 0x9fd8ff);
        const heavy = cap.type === 'q' || cap.type === 'r';
        platform.audio.play(heavy ? 'captureBig' : 'capture');
        platform.vibrate(heavy ? 26 : 16);
        scene.shake(heavy ? 0.055 : 0.03);
        /* 连吃只算「你」的：行动序里对手几乎一定会插两手进来，
           若把对手的安静走子也算中断，这个提示在实战里永远亮不起来。 */
        if (info.piece.color === 'w') {
          comboCount += 1;
          if (comboCount >= 2) {
            comboUntil = platform.now() + 1100;
            view.combo = { n: comboCount, until: comboUntil };
            platform.audio.play('combo');
          }
        }
      } else {
        if (info.piece.color === 'w') comboCount = 0;
        comboColor = info.piece.color;
        platform.audio.play('move');
      }
      // 星星与计分同一个瞬间：落地才摘星，落地才加计数
      if (run) {
        // 顺手带走的星（兵两格的中转格、滑子扫过的格）给一声脆响，不然只会看到计数莫名 +1
        if (info.starPassed && info.starPassed.length) {
          platform.audio.play('check');
          platform.vibrate(8);
        }
        scene.setStars(s.obj);
        refreshNight();
      }
    });

    const other = info.piece.color === 'w' ? 'b' : 'w';
    checkCache = inCheck(s, other);
    if (checkCache) {
      placeCheckRing(s, other);
      // 被将的那枚王发红脉冲：不看提示行也知道自己有事了
      const k = s.pieces.find((p) => p.alive && p.type === 'k' && p.color === other);
      if (k) {
        afterLand(info.piece.id, () => {
          scene.flashPiece(k.id);
          platform.vibrate(12);
        });
      }
      banner('check', info.piece.color === 'w');
    } else scene.checkRing.visible = false;

    buildTimeline();

    // 之后的一切都等落地：目标判定 / 教学判定 / 结算 / 下一手。
    // 用事件而不是定时器——定时器只按墙钟走，掉帧时会抢在棋子落地之前结算。
    let continued = false;
    /* resume=true：升变面板选完之后再进来一次，不能被上面的 continued 挡掉 */
    const after = (resume) => {
      if (continued && !resume) return;
      continued = true;
      // 升变：盘面上已经是一枚新棋子，先让它站一会儿再问「换成什么」
      if (pendingPromo && !resume) {
        pendingPromo.cont = () => after(true);
        later(openPromoChooser, 800 * speedMul);
        return;
      }
      if (run) { if (checkRun()) return; }
      if (lesson) { afterLessonMove(move); return; }
      if (s.result) { endGame(); return; }
      advance(60);
    };
    /* 将军提示音同样挂在落地事件上，绝不抢先响 */
    afterLand(info.piece.id, () => {
      if (checkCache && !view.result && phase !== 'over') platform.audio.play('check');
      after();
    });

    /* 兜底：低帧率设备上这一枚可能很久才落地。先把棋子按到位（触发落地回调），
       再把「之后」跑掉——顺序永远是 先落地，再出声，不靠墙钟猜。 */
    const gen = moveGen;
    setTimeout(() => {
      if (continued || gen !== moveGen) return;
      scene.settleHops();
      if (pendingLand.size) flushLand(true);
      after();
    }, landDelay + 2200);
  }

  /* 升变：面板晚 0.8s 打开，选完只换棋种，不再重走一遍 */
  function openPromoChooser() {
    if (!pendingPromo) return;
    promoOpen = true;
    view.promo = true;
    platform.vibrate(10);
  }

  function finishPromo(t) {
    const pr = pendingPromo;
    if (!pr) return;
    pendingPromo = null;
    promoOpen = false;
    view.promo = false;
    if (pr.piece && pr.piece.type !== t) {
      pr.piece.type = t;
      scene.syncPieces(s.pieces);
      platform.audio.play('move');
    }
    if (pr.cont) pr.cont();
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
    pendingLand.clear();
    moveGen += 1;
    scene.flushKills();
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
    platform.audio.play(win ? 'win' : 'slam');
    platform.vibrate(win ? 30 : 40);
    const quiet = !!(s.result && (s.result.giveUp || s.result.reason === 'resign'));
    celebrateBoard(win ? {} : (quiet ? { restrained: true } : {}));
    // 结算卡晚一步：先把最终局面（和胜利的全盘星光）留在眼前 1s
    view.result = null;
    const seqR = ++cardSeq;
    setTimeout(() => {
      if (!view.result && phase === 'over' && cardSeq === seqR) view.result = pay;
    }, 1000 * speedMul);

    const rec = platform.storage.get('starry3d', { wins: 0, games: 0 });
    rec.games = (rec.games || 0) + 1;
    if (win) rec.wins = (rec.wins || 0) + 1;
    platform.storage.set('starry3d', rec);
  }

  /* 全盘星光：胜利/将死时整块棋盘亮一下，约一秒。
     一层是「主角格」的爆点（决定性那枚棋子），一层是整盘的均匀环境星光，
     以前只有前者，看起来就像光全堆在某一角。 */
  function boardSpots() {
    const out = [];
    for (let q = 0; q < 64; q++) out.push(scene.sqPos(q));
    return out;
  }

  function celebrateBoard(opts) {
    const o = opts || {};
    const res = s && s.result;
    /* 决定性棋子：将死时以被将死的王为锚（并点亮给出最后一击的那枚），
       其余情况用最后一手；认输这类没有「最后一手」的收场单独走克制版。 */
    let anchor = null;
    let flashId = null;
    if (res && res.reason === 'mate') {
      const loser = res.winner === 'w' ? 'b' : 'w';
      const king = s.pieces.find((p) => p.alive && p.type === 'k' && p.color === loser);
      if (king) anchor = king.sq;
      if (lastStrike && lastStrike.id != null) flashId = lastStrike.id;
    }
    if (anchor == null) {
      const lost = res && res.winner === 'b';
      const st = (lost ? lastStrike : (lastStrikeW || lastStrike));
      if (st) anchor = st.sq;
      if (st && st.id != null) flashId = st.id;
    }

    if (o.restrained) {
      // 认输：不炸光，只在自家王的位置轻轻一收，再铺一层薄星光
      fx.ambient(boardSpots(), { n: 2, life: 1.5 });
      const king = s && s.pieces.find((p) => p.alive && p.type === 'k' && p.color === 'w');
      const spot = king ? king.sq : anchor;
      if (spot != null) {
        fx.hero(scene.sqPos(spot), { weight: 0.12 });
        if (king) scene.flashPiece(king.id);
      }
      return;
    }
    if (anchor == null) return;
    const st = lastStrike;
    const heavy = st && (st.capType === 'q' || st.capType === 'r' || st.capType === 'k');
    const weight = (res && res.reason === 'mate') ? 1 : (st && st.capType ? (heavy ? 1 : 0.7) : 0.45);
    fx.hero(scene.sqPos(anchor), { weight });
    if (flashId != null) scene.flashPiece(flashId);
    // 整盘均匀的环境星光：光要铺满棋盘，不是只亮一格
    fx.ambient(boardSpots(), { n: 4, life: 1.3 });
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

  /* 落点容错：点偏了也认——先找 ±64px 内最近的合法落点，比「最近的格心」更准 */
  function snapToMove(x, y) {
    let best = null;
    let bd = 64 * 64;
    for (const mv of moves) {
      const pt = scene.sqScreen(mv.to, W, H);
      const d = (pt[0] - x) * (pt[0] - x) + (pt[1] - y) * (pt[1] - y);
      if (d <= bd) { bd = d; best = mv; }
    }
    return best;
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
        const near2 = snapToMove(x, y);
        if (near2) { doMove(selected, near2); return; }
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
      const near = snapToMove(x, y);
      if (near) { doMove(selected, near); return; }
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

    // 首页只认按钮：点空白处不再开局（曾经点设置附近就误入对局）
    if (view.screen === 'home') return;
    if (view.screen !== 'game') return;

    if (menuOpen || promoOpen || view.result || card) return;
    if (lesson) { tryLessonTap(x, y); return; }
    if (phase !== 'white') return;

    tryTapBoard(x, y, isDouble);
  });

  /* ---------- 第一课：九个教学关 ---------- */
  const sqName = (q) => 'abcdefgh'[q & 7] + ((q >> 3) + 1);

  /* 这一关的目标格。kind==='safe'（王逃将）的关没有写死 to，
     以前直接把 step.to（undefined）送给 setStars，星格整片不显示，
     玩家只能盲走 —— 这就是「九课不显示目标格」的来源。
     现在按「合法、走完不再被将」实时算出所有落点。 */
  function lessonTargets(st) {
    if (!st) return [];
    if (st.kind === 'safe' && !st.to) {
      const p = s && s.board[sqOf(st.piece)];
      return p && p.alive ? legalMoves(s, p).map((m) => m.to) : [];
    }
    return (st.to || []).map(sqOf);
  }

  /* 走错时给一句「为什么」，不要只抖一下：
     动不了 → 这枚棋子现在没路；走得动但不是目标 → 这一关要走 a→b */
  function lessonNudge(piece) {
    scene.shake(0.03);
    let text = null;
    if (piece && piece.alive && !legalMoves(s, piece).length) {
      text = ui.T().lessonDead;
    } else {
      const L = lesson && LESSONS[lesson.i];
      const st = L && L.steps[Math.min(lesson.step, L.steps.length - 1)];
      const tgs = lessonTargets(st);
      if (st && st.piece && tgs.length) {
        text = ui.T().lessonWhy
          .replace('{a}', st.piece)
          .replace('{b}', sqName(tgs[0]));
      }
    }
    view.toast = { kind: 'nudge', text, until: platform.now() + 1600 };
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
      if (!legalMoves(s, piece).length) { lessonNudge(piece); return; }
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
    lessonNudge(piece);
  }

  const LESSON_KEY = 'sc_lessons';

  function lessonDoneList() {
    const rec = platform.storage.get(LESSON_KEY, null);
    // 旧版本存的是序号，现在只认课 id；顺手把老的数字丢掉，免得进度条虚高
    return rec && Array.isArray(rec.done) ? rec.done.filter((x) => typeof x === 'string') : [];
  }

  let lessonDoneCache = null;

  function lessonDoneCount() {
    if (lessonDoneCache == null) lessonDoneCache = lessonDoneList().length;
    return lessonDoneCache;
  }

  /* 按课的 id 记进度，而不是序号：课的顺序以后还会调，编号一变玩家的进度就全错位 */
  function markLessonDone(i) {
    const id = LESSONS[i] && LESSONS[i].id;
    if (!id) return;
    const done = lessonDoneList();
    if (!done.includes(id)) {
      done.push(id);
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
        done: done.includes(L.id),
        fresh: i === LESSONS.filter((x) => done.includes(x.id)).length,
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
    pendingLand.clear();
    moveGen += 1;
    scene.flushKills();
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

    // 目标格：写死 to 的照旧，'safe' 关动态算；星标和 2D 指引共用这一份
    const targets = lessonTargets(step);
    scene.setStars(targets.length
      ? { stars: targets.map((sq) => ({ sq, by: null })), hint: true }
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
    view.lesson.toSqs = targets;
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
    traceAdd('lessonStep', step.kind + ':' + (ok ? 1 : 0) + ':' + (move.from | 0) + '>' + (move.to | 0) + ':' + (s.result ? String(s.result.winner) + '/' + s.result.reason : '-'));
    if (!ok) {
      // 走错了：把这一步退回去，棋盘抖动 + 一句话，再重新点亮该动的那枚
      if (lessonSnap) {
        s = lessonSnap;
        lessonSnap = null;
        scene.syncPieces(s.pieces);
      }
      lessonNudge(s.board[sqOf(step.piece)]);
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
    // 最后一步落定之后，先把整块棋盘留在眼前 0.8s，再弹「学会了」
    platform.audio.play('win');
    platform.vibrate(24);
    celebrateBoard();
    const made = {
      kind: 'lwin',
      i: lesson.i,
      name: tx(L.title, ui.lang),
      next: lesson.i + 1 < LESSONS.length,
    };
    const seq = ++cardSeq;
    later(() => {
      if (card || view.card || cardSeq !== seq) return;
      card = made;
      view.card = card;
    }, 800 * speedMul);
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
      view.toast = { kind: 'noDraw', until: platform.now() + 2200 };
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
    view.toast = { kind: 'drawNo', until: platform.now() + 2400 };
    platform.audio.play('slam');
    resumeClock();
  }

  function handleHit(id) {
    if (id === 'lessons') { switchScreen(openLessons); return; }
    if (id === 'nightsBack') { switchScreen(goHome); return; }
    if (id === 'exitRun') { switchScreen(() => (run ? openNights() : goHome())); return; }
    if (id === 'nights') { switchScreen(openNights); return; }
    if (id.startsWith('night:')) {
      const i = Number(id.slice(6));
      const cleared = run ? run.cleared : 0;
      if (i > cleared) {
        // 锁着就明说锁在哪儿，不要静默
        view.nightsHint = { i, until: platform.now() + 2200 };
        platform.vibrate(6);
        platform.audio.play('slam');
        return;
      }
      switchScreen(() => { openNight(i); });
      return;
    }
    if (id === 'lessonsBack') { switchScreen(goHome); return; }
    if (id.startsWith('lesson:')) { const i = Number(id.slice(7)); switchScreen(() => startLesson(i)); return; }
    if (id === 'lnext') {
      const n = lesson ? lesson.i + 1 : 0;
      card = null;
      view.card = null;
      if (n < LESSONS.length) startLesson(n); else openLessons();
      return;
    }
    if (id === 'lskip') { handleHit('lnext'); return; }
    if (id === 'lretry') { card = null; view.card = null; buildLessonState(); return; }
    if (id === 'lback') { card = null; view.card = null; switchScreen(openLessons); return; }
    if (id.startsWith('lang:')) { setLang(id.slice(5)); view.langMenu = false; return; }
    if (id === 'lang') { view.langMenu = !view.langMenu; return; }
    if (id === 'opts') { view.opts = true; return; }
    if (id === 'optsClose') { view.opts = false; resumeClock(); return; }
    if (id === 'qHigh') { setQuality('high'); return; }
    if (id === 'qLow') { setQuality('low'); return; }
    if (id === 'sOn') { audioPrefs.music = true; audioPrefs.sfx = true; applyAudio(); return; }
    if (id === 'sOff') { audioPrefs.music = false; audioPrefs.sfx = false; applyAudio(); return; }
    if (id === 'mOn') { audioPrefs.music = true; applyAudio(); return; }
    if (id === 'mOff') { audioPrefs.music = false; applyAudio(); return; }
    if (id === 'xOn') { audioPrefs.sfx = true; applyAudio(); return; }
    if (id === 'xOff') { audioPrefs.sfx = false; applyAudio(); return; }
    if (id.startsWith('mvol:')) { audioPrefs.musicVol = Number(id.slice(5)) / 4; applyAudio(); return; }
    if (id.startsWith('xvol:')) { audioPrefs.sfxVol = Number(id.slice(5)) / 4; applyAudio(); return; }
    /* 对局静音：只闭当前这一局的嘴，偏好不动 */
    if (id === 'mute') {
      audioPrefs.muted = !audioPrefs.muted;
      applyAudio();
      view.toast = { kind: audioPrefs.muted ? 'muted' : 'unmuted', until: platform.now() + 1400 };
      return;
    }
    if (id === 'undo') {
      /* 暂停菜单里也有悔棋：先把弹层收起来，否则 undo() 会因为 menuOpen 直接返回 */
      if (view.menu || menuOpen) { menuOpen = false; view.menu = false; }
      undo();
      return;
    }
    if (id === 'start') { switchScreen(() => (run ? openNights() : startRun(1))); return; }
    if (id === 'free') { switchScreen(newGame); return; }
    if (id === 'cardOk') { beginNight(); return; }
    if (id.startsWith('diff:')) {
      const k = Number(id.slice(5));
      if (card && card.kind === 'brief') card.difficulty = k;
      if (run) run.difficulty = k;
      setAiDiff(k);
      return;
    }
    if (id.startsWith('hdiff:')) { setAiDiff(Number(id.slice(6))); return; }
    if (id.startsWith('boon:')) { takeBoon(Number(id.slice(5))); return; }
    if (id === 'retryNight') { retryNight(); return; }
    if (id === 'againRun') { const d = run ? run.difficulty : 1; switchScreen(() => startRun(d, true)); return; }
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
    if (id === 'home2') { menuOpen = false; switchScreen(goHome); return; }
    if (id === 'again') { switchScreen(newGame); return; }
    if (id === 'home') { switchScreen(goHome); return; }
    if (id.startsWith('promo')) { finishPromo(id.slice(5)); return; }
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

  /* ---------- 键盘 ---------- */
  /* Tab 在所有按钮间循环、Enter / 空格按下；棋盘上方向键移动格子光标、Enter 选中 / 落子；
     Esc 关掉最上面一层；M 静音、U 悔棋、C 镜头归位。走的都是和手指同一条 handleHit / tryTapBoard。 */
  let kbFocus = null;
  let kbSq = null;

  const liveEl = (typeof document !== 'undefined') ? document.getElementById('live') : null;
  let liveLast = '';
  function speak(msg) {
    if (!liveEl || !msg || msg === liveLast) return;
    liveLast = msg;
    liveEl.textContent = msg;
  }
  function kbLabel(id) {
    const T = ui.T();
    const map = {
      start: T.start, free: T.free, how: T.how, opts: T.opts, lang: T.lang, resume: T.resume,
      restart: T.restart, undo: T.undoBtn, home: T.home, home2: T.home, again: T.again, reset: T.camResetBtn,
      menu: T.menuBtn, mute: T.sound, back: T.back, nightsBack: T.back, lessonsBack: T.back, exitRun: T.back,
      cardOk: T.begin, retryNight: T.retry, againRun: T.againRun, optsClose: T.back,
    };
    return map[id] || id;
  }
  function kbOnBoard() {
    return view.screen === 'game' && !view.menu && !menuOpen && !promoOpen && !view.result && !card
      && !view.opts && !view.langMenu && phase === 'white';
  }
  function kbCursor() {
    const p = scene.sqScreen(kbSq, W, H);
    let best = Infinity;
    for (const d of [1, -1, 8, -8]) {
      const q = kbSq + d;
      if (q < 0 || q > 63) continue;
      if (Math.abs(d) === 1 ? (q >> 3) !== (kbSq >> 3) : (q & 7) !== (kbSq & 7)) continue;
      const o = scene.sqScreen(q, W, H);
      const dd = Math.hypot(o[0] - p[0], o[1] - p[1]);
      if (dd > 6 && dd < best) best = dd;
    }
    return [p[0], p[1], best < Infinity ? best * 0.5 : Math.min(W, H) * 0.07];
  }
  function kbSaySquare() {
    if (kbSq == null) return;
    const p = s && s.board[kbSq];
    const name = 'abcdefgh'[kbSq & 7] + ((kbSq >> 3) + 1);
    speak(p && p.alive ? name + ' — ' + ui.T().names[p.type] : name);
  }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

  platform.onKey((key, e) => {
    const low = key.length === 1 ? key.toLowerCase() : key;

    /* Tab：在本次 draw 出来的所有命中框之间循环 */
    if (key === 'Tab') {
      const ids = ui.buttons().map((b) => b.id);
      if (!ids.length) return false;
      const dir = e.shiftKey ? -1 : 1;
      let i = ids.indexOf(kbFocus);
      i = i < 0 ? (dir > 0 ? 0 : ids.length - 1) : (i + dir + ids.length) % ids.length;
      kbFocus = ids[i];
      view.kbFocus = kbFocus;
      kbSq = null;
      speak(kbLabel(kbFocus));
      return true;
    }

    /* 方向键：棋盘上挪光标（有弹层时不开） */
    if (ARROWS[key]) {
      if (!kbOnBoard()) return false;
      const q = kbSq == null ? 12 : kbSq;
      const f = Math.max(0, Math.min(7, (q & 7) + ARROWS[key][0]));
      const r = Math.max(0, Math.min(7, (q >> 3) + ARROWS[key][1]));
      kbSq = f + r * 8;
      kbFocus = null;
      view.kbFocus = null;
      kbSaySquare();
      return true;
    }

    /* Enter / 空格：按下聚焦的按钮，或在棋盘上点一下光标所在的格子 */
    if (key === 'Enter' || key === ' ') {
      if (kbFocus) { handleHit(kbFocus); return true; }
      if (kbOnBoard() && kbSq != null) {
        const [x, y] = scene.sqScreen(kbSq, W, H);
        tryTapBoard(x, y, false);
        return true;
      }
      return false;
    }

    /* Esc：哪一层在最上面就先关哪一层 */
    if (key === 'Escape') {
      if (view.opts) { view.opts = false; resumeClock(); return true; }
      if (view.langMenu) { view.langMenu = false; resumeClock(); return true; }
      if (view.menu || menuOpen) { handleHit('resume'); return true; }
      if (view.screen === 'how') { handleHit('back'); return true; }
      if (view.screen === 'nights') { handleHit('nightsBack'); return true; }
      if (view.screen === 'lessons') { handleHit('lessonsBack'); return true; }
      if (view.screen === 'game' && view.result) { handleHit('home'); return true; }
      if (view.screen === 'game' && !card) { handleHit('menu'); return true; }
      return false;
    }

    if (low === 'm' && view.screen === 'game') { handleHit('mute'); return true; }
    if (low === 'u' && view.screen === 'game' && (view.canUndo || view.canUndoMenu)) { handleHit('undo'); return true; }
    if (low === 'c' && view.screen === 'game') { scene.resetCamera(); return true; }
    return false;
  });

  /* 读屏播报：只在「轮到你 / 将军 / 结束」这些真正变了的时候说一句 */
  let liveState = '';
  function speakState() {
    if (!liveEl) return;
    const T = ui.T();
    let keyNow = view.screen;
    let msg = '';
    if (view.screen === 'game') {
      if (view.result) { keyNow = 'res'; msg = view.result.win ? T.win : view.result.draw ? T.draw : T.lose; }
      else if (view.inCheck) { keyNow = 'chk'; msg = T.check + ' — ' + (view.status === 'white' ? T.yourTurn : T.blackTurn); }
      else if (view.status === 'white') { keyNow = 'you'; msg = T.yourTurn; }
      else if (view.status === 'black') { keyNow = 'blk'; msg = T.blackTurn; }
    } else if (view.screen === 'nights') { msg = T.back; keyNow = 'nights'; }
    if (keyNow === liveState) return;
    liveState = keyNow;
    speak(msg);
  }

  /* ---------- 循环 ---------- */
  let prev = platform.now();
  let homeT = 0;

  /* 一帧的全部工作。dt / t 由调用方给：
     正常跑由 rAF 按真实时间给；验收与录屏走 debug.step() 按固定步长给，
     这样沙箱 1fps 也能逐帧步进出流畅的动画（每帧都是全新渲染，不是拉伸时间轴）。 */
  function stepFrame(dt, tAbs) {
    const t = tAbs == null ? platform.now() : tAbs;
    view.t = t / 1000;
    syncMotion();

    /* 用时：只有真在下棋时才走表。菜单 / 玩法 / 升变 / 结算都停表。 */
    if (view.screen === 'game' && s && phase !== 'over' && !frozenNow()) elapsed += dt;
    view.elapsed = elapsed;
    if (fade) {
      const k = (t - fade.t0) / fade.dur;
      if (k >= 1) { fade = null; view.fade = 0; }
      else view.fade = k < 0.5 ? k * 2 : (1 - k) * 2;
    }
    if (view.combo && platform.now() > view.combo.until) view.combo = null;
    if (view.toast && view.toast.until && platform.now() > view.toast.until) view.toast = null;

    if (view.screen === 'home') {
      homeT += dt;
      // 呼吸机位只在玩家还没动过镜头时生效：动过之后左右旋转归玩家
      if (!scene.cam.touched) scene.cam.thetaT = reduceMotion ? 0.06 : 0.06 + Math.sin(homeT * 0.24) * 0.03;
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
    /* 暂停菜单里的悔棋入口：菜单开着的时候 canUndo 必然是 false，单独给一个字段 */
    view.canUndoMenu = history.length > 0 && !lesson && !view.result;
    view.canDraw = !!s && !lesson && !run && view.screen === 'game' && !view.result && phase !== 'over';
    view.inRun = !!run && view.screen === 'game';
    // 局面已经结束、但结算卡还没弹的那一秒：HUD 不该再喊「该你走子」
    view.over = !!(s && s.result);
    view.inCheck = view.screen === 'game' ? checkCache : false;
    if (view.screen === 'game' && !view.result) {
      view.status = phase === 'black' ? 'black' : 'white';
    }
    // 首屏加载指示：天空贴图到位前为 true（ui 在首页底部画三个呼吸的点）
    view.loading = !scene.painted;
    view.kbFocus = kbFocus;
    view.kbSq = kbSq;
    view.kbSqAt = (kbSq != null && view.screen === 'game') ? kbCursor() : null;
    uiFlush();
    speakState();
  }

  /* 2D 层脏标记：以前每帧都 ui.draw（DPR 2 下是 780×1688 的整屏 clearRect + 全量重画）。
     现在状态签名没变就不画；会动的屏（首页呼吸点 / 加载点 / 吐司 / 淡入淡出 / 连吃提示）
     最多 20fps；另外每秒补一帧兜底，防止有没进签名的字段。 */
  let uiSig = '';
  let uiDrawAt = 0;
  let uiDrawCount = 0;
  function uiSignature() {
    const sig = JSON.stringify(view, (k, v) => (k === 't' || k === 'kbSqAt' || k === 'fade' || k === 'elapsed') ? 0 : v);
    return sig + '|' + Math.round(elapsed || 0);
  }
  function uiHot() {
    return !!view.fade || !!view.loading || !!view.toast || !!view.combo || view.screen === 'home'
      || view.screen === 'lessons' || view.screen === 'nights';
  }
  function uiFlush() {
    const now = platform.now();
    const sig = uiSignature();
    const due = sig !== uiSig || (uiHot() ? now - uiDrawAt > 45 : now - uiDrawAt > 1000);
    if (!due) return;
    uiSig = sig;
    uiDrawAt = now;
    uiDrawCount++;
    ui.draw(view);
  }

  let loopOn = true;
  let rafOn = true;          // 仅调试用：关掉 rAF 后主线程不再被渲染占满，setTimeout 的延迟才是真延迟
  function frame() {
    if (!rafOn) return;
    const t = platform.now();
    const dt = Math.min(0.06, Math.max(0, (t - prev) / 1000));
    prev = t;
    if (loopOn) stepFrame(dt, t);
    platform.raf(frame);
  }

  /* ---------- 启动 ---------- */
  applyAudio();
  platform.audio.ambient();
  showHome();
  platform.raf(frame);

  return {
    newGame, scene, platform, fx, ui,
    setLang, setQuality, setSound, undo,
    // 仅用于自动化截图/验收：直接呈现某个弹层
    debug: {
      press: (id) => { handleHit(id); return view.screen; },
      hits: () => ui.buttons(),
      view: () => view,
      /* 内部状态快照：验「结束路径 / 卡片时序」这类问题时，光看 view 不够 */
      state: () => ({
        phase, cardSeq, speedMul, menuOpen, hasState: !!s, inRun: !!run,
        card: card && card.kind, result: view.result && view.result.reason,
      }),
      tapSq: (sq) => {
        const [x, y] = scene.sqScreen(sq, W, H);
        const p = scene.squareAt(x, y, W, H);
        return { x, y, sq: p };
      },
      pickAt: (x, y) => scene.pick(x, y, W, H),
      /* 性能 / 无障碍取证：2D 层真正重画了几次、抗锯齿是否真的开了、天空缓冲多大、键盘状态 */
      uiDraws: () => uiDrawCount,
      gl: () => {
        try { const a = scene.renderer.getContext().getContextAttributes(); return { antialias: !!a.antialias }; }
        catch (e) { return null; }
      },
      sky: () => ({ buffer: scene.skyBg.bufferSize, ready: !!scene.skyBg.ready }),
      kb: () => ({ focus: kbFocus, sq: kbSq }),
      reduced: () => ({ reduced: reduceMotion, scene: !!scene.reducedMotion, camThetaT: scene.cam.thetaT, skySwirl: scene.skyBg.uniforms.uSwirl.value }),
      loseCtx: (on) => {
        try {
          const ext = scene.renderer.getContext().getExtension('WEBGL_lose_context');
          if (!ext) return false;
          if (on) ext.loseContext(); else ext.restoreContext();
          return true;
        } catch (e) { return false; }
      },
      simRestoreCtx: () => { scene.simulateContextRestore(); return !!view.ctxLost; },
      counters: () => ({ beginWhite: _bw, stepCalls: _stepN }),
      trace: () => trace.slice(),
      audio: () => ({ ...audioPrefs, platform: platform.audio.music ? platform.audio.music : null, sfx: platform.audio.sound || null }),
      land: () => ({ pending: pendingLand.size }),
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
      /* 逐帧步进：loop(false) 停掉 rAF 步进，然后自己按固定 dt 打帧 */
      loop: (on) => { loopOn = !!on; return loopOn; },
      raf: (on) => {
        rafOn = !!on;
        if (rafOn) platform.raf(frame);
        return rafOn;
      },
      step: (dt, n) => {
        const k = Math.max(1, n || 1);
        for (let i = 0; i < k; i++) { prev += dt * 1000; stepFrame(dt); }
        return k;
      },
      fadeMs: (ms) => { fadeDur = ms > 0 ? ms : 300; return fadeDur; },
      /* 只给录屏用：背景画的时钟加速，实机不碰 */
      skySpeed: (k) => scene.setSkySpeed(k),
      startRun: (d) => { startRun(d == null ? 1 : d); return { run, spec }; },
      run: () => run,
      spec: () => spec,
      aiCfg: () => lastAiCfg,
      strike: () => ({ last: lastStrike, lastW: lastStrikeW }),
      /* 目标快照：摘星关的星格（sq + 谁摘的）、护送灯、守夜时刻 */
      obj: () => (s && s.obj ? {
        type: s.obj.type,
        target: s.obj.target,
        stars: (s.obj.stars || []).map((x) => ({ sq: x.sq, by: x.by })),
        lantern: s.obj.lantern == null ? null : s.obj.lantern,
        now: s.now,
      } : null),
      toast: () => (view.toast ? { ...view.toast } : null),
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
