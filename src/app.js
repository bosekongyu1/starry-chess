/* ============================================================
   主控：行动序推进 / 输入 / 渲染循环 / 场景切换
   ============================================================ */
import { createGame, legalMoves, applyMove, inCheck } from './rules.js';
import { chooseMove, tempoCost, initialOffset } from './ai.js';
import { createBoardScene } from './scene3d.js';
import { createFX } from './fx.js';
import { createUI } from './ui.js';

export function start(platform) {
  const ui = createUI(platform);
  const ctx = platform.ctx;

  let W = platform.width;
  let H = platform.height;

  const scene = createBoardScene(platform.glCanvas, {
    antialias: platform.type === 'browser',
    shadows: true,
    stars: platform.type === 'browser' ? 700 : 420,
  });
  const fx = createFX(scene.scene);

  const view = {
    screen: 'home',
    level: 2,
    ply: 0,
    turn: 'w',
    readyCount: 0,
    timeline: [],
    tally: { w: 0, b: 0 },
    result: null,
    promo: false,
    menu: false,
    inCheck: false,
    status: 'idle',
    w: W, h: H,
    safe: platform.safe,
  };

  /* ---------- 对局状态 ---------- */
  let s = null;
  let phase = 'idle';          // idle | white | black | over
  let selected = null;
  let moves = [];
  let pendingPromo = null;
  let readyIds = new Set();
  let tally = { w: 0, b: 0 };
  let menuOpen = false;
  let promoOpen = false;
  let checkCache = false;
  let lastTapAt = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  let timerHandle = null;

  const saved = platform.storage.get('starry3d', { wins: 0, games: 0, level: 2 });
  view.level = saved.level || 2;

  function later(fn, ms) {
    clearTimeout(timerHandle);
    timerHandle = setTimeout(fn, ms);
  }

  /* ---------- 新对局 ---------- */
  function newGame(level) {
    clearTimeout(timerHandle);
    s = createGame();
    tally = { w: 0, b: 0 };
    selected = null;
    moves = [];
    pendingPromo = null;
    menuOpen = false;
    promoOpen = false;
    phase = 'white';
    view.result = null;
    view.menu = false;
    view.promo = false;
    view.ply = 0;
    view.tally = tally;
    view.level = level;
    view.screen = 'game';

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
    scene.cam.radiusT = scene.baseDistance;
    scene.setZoomed(false);
    platform.audio.play('slam');
    advance(120);
  }

  /* ---------- 行动序推进 ---------- */
  function advance(delay) {
    later(() => step(), delay || 0);
  }

  function step() {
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
        const usable = usablePieces('w', readyW);
        if (usable.length) { beginWhite(usable); return; }
        for (const p of readyW) p.nextAt = s.now + 1.2;
        continue;
      }
      if (readyB.length) {
        const usable = usablePieces('b', readyB);
        if (usable.length) { beginBlack(usable); return; }
        for (const p of readyB) p.nextAt = s.now + 1.2;
        continue;
      }
      // 没有就绪者：推进到最近的事件
      let nt = Infinity;
      for (const p of alive) if (p.alive && p.nextAt < nt) nt = p.nextAt;
      if (nt === Infinity) { endGame(); return; }
      s.now = nt;
    }
  }

  /* 被将军时允许任何能应招的棋子（避免时序死锁） */
  function usablePieces(color, ready) {
    const checked = inCheck(s, color);
    if (!checked) return ready.filter((p) => legalMoves(s, p).length > 0);
    return s.pieces.filter((p) => p.alive && p.color === color && legalMoves(s, p).length > 0);
  }

  function beginWhite(usable) {
    phase = 'white';
    readyIds = new Set(usable.map((p) => p.id));
    checkCache = inCheck(s, 'w');
    view.turn = 'w';
    buildTimeline();
    // 只有一枚可动时直接选中，省一次点击
    if (usable.length === 1) select(usable[0]);
    else { selected = null; moves = []; scene.showHighlights([]); scene.selRing.visible = false; }
    scene.checkRing.visible = checkCache;
    if (checkCache) placeCheckRing('w');
  }

  function beginBlack(usable) {
    phase = 'black';
    readyIds = new Set(usable.map((p) => p.id));
    selected = null;
    moves = [];
    scene.showHighlights([]);
    scene.selRing.visible = false;
    view.turn = 'b';
    checkCache = inCheck(s, 'b');
    scene.checkRing.visible = checkCache;
    if (checkCache) placeCheckRing('b');
    buildTimeline();
    later(() => {
      const pick = chooseMove(s, 'b', usable, view.level);
      if (!pick) { endGame(); return; }
      doMove(pick.piece, pick.m);
    }, 420);
  }

  function placeCheckRing(color) {
    const k = s.pieces.find((p) => p.alive && p.type === 'k' && p.color === color);
    if (k) scene.checkRing.position.copy(scene.sqPos(k.sq)).setY(0.02);
  }

  function buildTimeline() {
    const alive = s.pieces.filter((p) => p.alive);
    const sorted = alive.slice().sort((a, b) => {
      if (Math.abs(a.nextAt - b.nextAt) > 1e-6) return a.nextAt - b.nextAt;
      return a.color === 'w' ? -1 : 1;
    });
    view.timeline = sorted.slice(0, 6).map((p) => ({ type: p.type, color: p.color }));
  }

  /* ---------- 选择与落子 ---------- */
  function select(piece) {
    selected = piece;
    moves = legalMoves(s, piece);
    scene.showHighlights(moves);
    scene.selRing.visible = true;
    scene.selRing.position.copy(scene.sqPos(piece.sq)).setY(0.02);
  }

  function clearSelect() {
    selected = null;
    moves = [];
    scene.showHighlights([]);
    scene.selRing.visible = false;
  }

  function doMove(piece, move, promoType) {
    if (!s || s.result) return;
    if (move.promo && !promoType) {
      pendingPromo = { piece, move };
      promoOpen = true;
      view.promo = true;
      return;
    }
    promoOpen = false;
    view.promo = false;
    pendingPromo = null;

    const targetSq = move.to;
    const info = applyMove(s, move, promoType);
    const pos = scene.sqPos(targetSq);

    if (info.captured) {
      tally[info.piece.color] += 1;
      view.tally = tally;
      const cap = info.captured;
      const capPos = scene.sqPos(targetSq);
      fx.spawn(cap.type, capPos, cap.color === 'w' ? 0xfff0cc : 0x9fd8ff);
      platform.audio.play('capture');
      platform.vibrate(18);
    } else {
      platform.audio.play('move');
    }
    if (info.castle) platform.audio.play('move');

    view.ply += 1;
    scene.syncPieces(s.pieces);
    scene.lastMarks[0].visible = true;
    scene.lastMarks[0].position.copy(scene.sqPos(move.from)).setY(0.006);
    scene.lastMarks[1].visible = true;
    scene.lastMarks[1].position.copy(scene.sqPos(move.to)).setY(0.006);
    clearSelect();
    readyIds = new Set();

    // 时序结算
    const cost = tempoCost(info.piece, info.captured, info.check);
    info.piece.nextAt = s.now + cost;
    if (info.captured) {
      for (const p of s.pieces) {
        if (p.alive && p.color !== info.piece.color) p.nextAt += 1.5;
      }
    }

    checkCache = inCheck(s, info.piece.color === 'w' ? 'b' : 'w');
    if (checkCache) placeCheckRing(info.piece.color === 'w' ? 'b' : 'w');
    else scene.checkRing.visible = false;

    buildTimeline();

    if (s.result) {
      later(() => endGame(), 620);
      return;
    }
    advance(330);
  }

  function endGame() {
    if (!s || phase === 'over') return;
    phase = 'over';
    clearSelect();
    scene.checkRing.visible = false;
    const r = s.result || { winner: null, reason: 'fifty' };
    const win = r.winner === 'w';
    const draw = !r.winner;
    view.status = win ? 'win' : draw ? 'draw' : 'lose';
    view.result = { win, draw, reason: r.reason };
    view.ply = s.history ? view.ply : view.ply;
    platform.audio.play(win ? 'win' : 'slam');
    platform.vibrate(win ? 30 : 40);

    const rec = platform.storage.get('starry3d', { wins: 0, games: 0, level: view.level });
    rec.games = (rec.games || 0) + 1;
    if (win) rec.wins = (rec.wins || 0) + 1;
    rec.level = view.level;
    platform.storage.set('starry3d', rec);
  }

  /* ---------- 输入 ---------- */
  platform.onInput((type, x, y, n) => {
    if (type === 'drag') {
      scene.orbit(n.dx, n.dy);
      return;
    }
    if (type === 'wheel') {
      scene.zoom(n);
      return;
    }
    if (type !== 'tap') return;

    const now = platform.now();
    const isDouble = now - lastTapAt < 300 && Math.abs(x - lastTapX) < 30 && Math.abs(y - lastTapY) < 30;
    lastTapAt = now;
    lastTapX = x;
    lastTapY = y;

    const hit = ui.hit(x, y);
    if (hit) { handleHit(hit); return; }

    if (isDouble && view.screen === 'game' && !menuOpen && !promoOpen) {
      scene.resetCamera();
      return;
    }

    if (view.screen !== 'game' || menuOpen || promoOpen || view.result) return;
    if (phase !== 'white') return;

    const sq = scene.squareAt(x, y, W, H);
    if (sq < 0) { return; }

    const p = s.board[sq];
    if (p && p.alive && p.color === 'w') {
      if (readyIds.has(p.id) || (inCheck(s, 'w') && legalMoves(s, p).length)) {
        if (selected === p) return;      // 点自己：不取消
        select(p);
        return;
      }
      // 未就绪：轻微反馈，保持原选择
      if (!selected) selectFirstReady();
      return;
    }

    if (selected) {
      const mv = moves.find((m) => m.to === sq);
      if (mv) doMove(selected, mv);
      return;
    }
    selectFirstReady();
  });

  function selectFirstReady() {
    const first = s.pieces.find((p) => p.alive && readyIds.has(p.id));
    if (first && legalMoves(s, first).length) select(first);
  }

  function handleHit(id) {
    if (id === 'lang') { ui.toggleLang(); return; }
    if (id === 'lv1' || id === 'lv2' || id === 'lv3') {
      view.level = Number(id.slice(2));
      const rec = platform.storage.get('starry3d', { wins: 0, games: 0 });
      rec.level = view.level;
      platform.storage.set('starry3d', rec);
      return;
    }
    if (id === 'start') { newGame(view.level); return; }
    if (id === 'how') { view.screen = 'how'; return; }
    if (id === 'back') {
      if (view.screen === 'how' && s) view.screen = 'game';
      else view.screen = 'home';
      return;
    }
    if (id === 'reset') { scene.resetCamera(); return; }
    if (id === 'menu') { menuOpen = true; view.menu = true; return; }
    if (id === 'resume') { menuOpen = false; view.menu = false; return; }
    if (id === 'restart') { newGame(view.level); return; }
    if (id === 'how2') { menuOpen = false; view.menu = false; view.screen = 'how'; return; }
    if (id === 'home2') { menuOpen = false; view.menu = false; view.screen = 'home'; showHome(); return; }
    if (id === 'again') { newGame(view.level); return; }
    if (id === 'home') { view.screen = 'home'; showHome(); return; }
    if (id.startsWith('promo')) {
      const t = id.slice(5);
      if (pendingPromo) doMove(pendingPromo.piece, pendingPromo.move, t);
      return;
    }
    if (id === 'back' && view.screen === 'game') { view.screen = 'home'; showHome(); return; }
  }

  function showHome() {
    phase = 'idle';
    clearSelect();
    view.result = null;
    view.menu = false;
    view.promo = false;
    scene.checkRing.visible = false;
    scene.lastMarks.forEach((m) => { m.visible = false; });
    // 首页展示完整初始阵型
    s = createGame();
    for (const p of s.pieces) p.nextAt = initialOffset(p);
    scene.syncPieces(s.pieces);
    scene.cam.thetaT = 0.35;
    scene.cam.phiT = 0.6;
    scene.cam.radiusT = scene.baseDistance * 1.02;
    scene.setZoomed(false);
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
  let uiTick = 0;

  function frame() {
    const t = platform.now();
    const dt = Math.min(0.06, Math.max(0, (t - prev) / 1000));
    prev = t;

    // 首页缓慢环视
    if (view.screen === 'home') scene.cam.thetaT += dt * 0.055;

    const dimIds = new Set();
    if (view.screen === 'game' && !view.result) {
      if (phase === 'white') {
        for (const p of s.pieces) if (p.alive && p.color === 'w' && !readyIds.has(p.id)) dimIds.add(p.id);
      } else if (phase === 'black') {
        for (const p of s.pieces) if (p.alive) dimIds.add(p.id);
      }
    }

    scene.update(dt, {
      selectedId: selected ? selected.id : -1,
      readyIds,
      dimIds,
    });
    fx.update(dt);

    // 浏览器：3D 画布已在底层直接显示；小游戏：把离屏 3D 贴到可见画布
    platform.composite(platform.glCanvas);

    // HUD
    view.readyCount = readyIds.size;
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
    state: () => ({
      screen: view.screen,
      phase,
      ply: view.ply,
      level: view.level,
      ready: [...readyIds],
      selected: selected ? selected.sq : -1,
      moves: moves.map((m) => m.to),
      result: s && s.result,
      now: s ? s.now : 0,
      pieces: s ? s.pieces.map((p) => ({ id: p.id, t: p.type, c: p.color, sq: p.sq, alive: p.alive, at: p.nextAt })) : [],
    }),
  };
}
