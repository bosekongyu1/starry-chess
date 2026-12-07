/* ============================================================
   弦板驻波 · 入口
   ------------------------------------------------------------
   把 3D 层、规则层、声音、HUD 串起来。全部输入只有一种：
   在棋盘外边框上按住拖动。棋子不可点、不可拖。
   ============================================================ */
import { createWaveBoard } from './board3d.js';
import { createGame } from './game.js';
import { createAudio } from './audio.js';
import { FREQ, MATCH_TIME } from './config.js';
import { STATIONS } from './field.js';

const canvas = document.getElementById('gl');
const app = document.getElementById('app');
const el = (id) => document.getElementById(id);

function autoQuality() {
  try {
    const dpr = window.devicePixelRatio || 1;
    const cores = navigator.hardwareConcurrency || 8;
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (dpr >= 2.6 || cores <= 4) return 'low';
    if (mobile && dpr >= 2) return 'low';
    return 'high';
  } catch (e) { return 'high'; }
}

const quality = autoQuality();
const board = createWaveBoard(canvas, { quality });
const audio = createAudio();
const game = createGame({ board, audio });

/* ---------------- 尺寸 ---------------- */
let W = 1;
let H = 1;
function resize() {
  W = app.clientWidth || 1;
  H = app.clientHeight || 1;
  const dpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.5);
  board.resize(W, H, dpr);
  // 给上下两条 HUD 让位：整体缩一点、往下压一点
  board.S.setView(1.14, 0.55);
  board.syncPieces(game.pieces);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

/* ---------------- 输入：只有拉弓 ---------------- */
let started = false;
let dragEdge = -1;
let lastMoveT = 0;
let hinted = false;

function local(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function pickRadius() {
  return Math.max(38, Math.min(88, Math.min(W, H) * 0.14));
}

function onDown(e) {
  if (!started) return;
  if (e.button === 2) return;
  const p = local(e);
  const hit = board.pickBorder(p.x, p.y);
  if (!hit || hit.dist > pickRadius()) {
    flashHint('按住边框才能拉弓');
    return;
  }
  audio.resume();
  dragEdge = hit.edge;
  game.press(hit.edge, hit.u);
  lastMoveT = performance.now();
  hinted = true;
  el('hint').classList.remove('on');
  canvas.setPointerCapture?.(e.pointerId);
  e.preventDefault();
}

function onMove(e) {
  if (!started || dragEdge < 0) return;
  const p = local(e);
  const u = board.projectOnEdge(dragEdge, p.x, p.y);
  const now = performance.now();
  const dt = Math.max(0.004, (now - lastMoveT) / 1000);
  lastMoveT = now;
  game.drag(u, Math.min(dt, 0.09));
  e.preventDefault();
}

function onUp(e) {
  if (dragEdge < 0) return;
  dragEdge = -1;
  game.release();
  if (e && e.pointerId != null) canvas.releasePointerCapture?.(e.pointerId);
}

canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onUp);
canvas.addEventListener('pointerleave', onUp);
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (started) setPhase(game.togglePhase());
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'p' || e.key === 'P') setPhase(game.togglePhase());
  if (e.key === 'm' || e.key === 'M') toggleMute();
});

/* ---------------- 相位 / 静音 / 镜像 ---------------- */
let inv = false;
function setPhase(ph) {
  inv = ph === Math.PI || ph === 180;
  const b = el('phase');
  b.textContent = inv ? '相位 180°' : '相位 0°';
  b.classList.toggle('inv', inv);
}

function toggleMute() {
  const m = !audio.muted;
  audio.setMuted(m);
  el('mute').textContent = m ? '声音 关' : '声音 开';
  el('mute').classList.toggle('on', !m);
}
el('mute').onclick = toggleMute;

let mirrorOn = true;
el('mirror').onclick = () => {
  mirrorOn = !mirrorOn;
  game.setMirror(mirrorOn);
  el('mirror').textContent = mirrorOn ? '镜像共振 开' : '镜像共振 关';
  el('mirror').classList.toggle('on', mirrorOn);
};

el('phase').onclick = () => setPhase(game.togglePhase());

/* ---------------- 提示 / 卡片 ---------------- */
let hintTimer = 0;
function flashHint(text) {
  const h = el('hint');
  h.textContent = text;
  h.classList.add('on');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => h.classList.remove('on'), 1900);
}

const card = el('card');
const cTitle = el('cTitle');
const cBody = el('cBody');
const cGo = el('cGo');
const cBack = el('cBack');

cBack.onclick = () => { location.href = './index.html'; };

function startMatch() {
  game.restart();
  setPhase(0);
  started = true;
  card.classList.remove('on');
  audio.resume();
  if (!hinted) {
    el('hint').textContent = '按住棋盘边框拖 —— 拖动就是拉弓';
    el('hint').classList.add('on');
    setTimeout(() => el('hint').classList.remove('on'), 5200);
  }
}

cGo.onclick = () => startMatch();
el('help').onclick = () => showIntro();

function showIntro() {
  cTitle.textContent = '弦板驻波';
  cBody.innerHTML = `<p>不碰棋子。整局只有一种动作：按住棋盘<b>外边框</b>拖动。</p>
    <p><b>拖得多快，音就多高</b>（1–8 Hz）。慢慢挪只移动弓的位置，音高不变 —— 定音之后再慢慢瞄准。</p>
    <p>六个音对应六个棋种：王 1.2 / 后 2.0 / 车 2.8 / 象 3.9 / 马 5.4 / 兵 8.0。</p>
    <p>金币色的波腹落在你的棋子上，它就开始响、开始吐星辉；蓝色的波节会让它哑火。</p>
    <p><b>反相</b>能消掉对手的声音，<b>同相</b>能把快到 100% 的对手棋子顶翻。</p>
    <p>先到 <b>100 点</b>星辉者胜。</p>`;
  cGo.textContent = started ? '继 续' : '落 弓';
  card.classList.add('on');
}

function showResult() {
  const o = game.over;
  const win = o.winner === 'w';
  cTitle.textContent = win ? '天幕满了' : o.winner === 'draw' ? '平分' : '对手先满了';
  cBody.innerHTML = win
    ? `<p>你攒满了 100 点星辉。棋子里没有一枚被你移动过，是板子在替它们走。</p>
       <p style="color:rgba(241,229,200,.5)">用时 ${fmt(MATCH_TIME - game.timeLeft)}　星辉 ${Math.round(game.score.w)} : ${Math.round(game.score.b)}</p>`
    : o.winner === 'draw'
      ? `<p>三分钟到，双方星辉一样多。</p>`
      : `<p>对手先攒满了。它的波腹一直压在你的子身上 —— 用反相把它的音掐掉。</p>
         <p style="color:rgba(241,229,200,.5)">星辉 ${Math.round(game.score.w)} : ${Math.round(game.score.b)}</p>`;
  cGo.textContent = '再 来 一 局';
  cGo.onclick = () => startMatch();
  card.classList.add('on');
  audio.chime(win);
}

function fmt(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/* ---------------- HUD ---------------- */
const hzEl = el('hz');
const typEl = el('typ');
const meterEl = el('meter');
const noteEl = el('note');
const clockEl = el('clock');
const stEls = Array.from(document.querySelectorAll('#stations .st'));
const TYPE_NAME = { k: '王', q: '后', r: '车', b: '象', n: '马', p: '兵' };

let hudAcc = 0;
function hud(dt) {
  hudAcc += dt;
  if (hudAcc < 0.08) return;
  hudAcc = 0;

  const w = Math.round(game.score.w);
  const b = Math.round(game.score.b);
  el('sW').textContent = w;
  el('sB').textContent = b;
  el('bW').style.width = Math.min(100, game.score.w) + '%';
  el('bB').style.width = Math.min(100, game.score.b) + '%';
  clockEl.textContent = fmt(game.timeLeft);

  const bow = game.bow;
  const on = bow.active;
  hzEl.textContent = on ? bow.f.toFixed(1) + ' Hz' : '—';
  typEl.textContent = on ? TYPE_NAME[Object.keys(FREQ).find((k) => FREQ[k] === bow.f)] : '未落弓';
  meterEl.style.width = (on ? Math.round(bow.tune * 100) : 0) + '%';
  meterEl.style.background = bow.tune > 0.8
    ? 'linear-gradient(90deg,#8a6a30,#f4dca6)'
    : 'linear-gradient(90deg,#5a4a2a,#9a7c46)';

  for (const s of stEls) {
    s.classList.toggle('on', on && Math.abs(Number(s.dataset.f) - bow.f) < 0.05);
  }

  // 对手正在拉什么
  const bf = game.srcB.f;
  noteEl.textContent = '对手 ' + bf.toFixed(1) + ' · ' + TYPE_NAME[Object.keys(FREQ).find((k) => FREQ[k] === bf)];

  // 临界
  let crit = null;
  for (const p of game.pieces) {
    if (p.side === 'w' && !p.muted && p.amp > 0.85) { crit = p; break; }
  }
  el('warn').classList.toggle('on', !!crit);
  if (crit) el('warn').textContent = TYPE_NAME[crit.type] + ' 到临界了 —— 再喂就爆';
}

/* ---------------- 主循环 ---------------- */
resize();
setPhase(0);

let last = performance.now();
let resultShown = false;

function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (started) {
    game.update(dt);
    hud(dt);
    if (game.over && !resultShown) { resultShown = true; showResult(); }
  } else {
    board.frame(dt, game.state());
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 给调试与自动化测试用
window.__wave = {
  board, game, audio,
  start: () => { startMatch(); },
  press: (edge, u) => { game.press(edge, u); },
  drag: (u, dt) => game.drag(u, dt),
  release: () => game.release(),
  phase: () => setPhase(game.togglePhase()),
  mirror: (on) => { mirrorOn = !!on; game.setMirror(mirrorOn); el('mirror').textContent = mirrorOn ? '镜像共振 开' : '镜像共振 关'; },
  resize,
  get stations() { return STATIONS; },
};
