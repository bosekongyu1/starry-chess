/* 战役五夜目标判定：直接驱动 run.js 的 checkObjective / 进度文案，不碰 DOM */
import { NIGHTS, buildNight, objectiveProgress, checkObjective, createRun } from '/workspace/project/src/run.js';

const out = [];
const t = (name, fn) => {
  let r;
  try { r = fn(); } catch (e) { r = { pass: false, note: 'THROW ' + e.message }; }
  out.push({ 项: name, 结果: r.pass ? 'PASS' : 'FAIL', 证据: r.note });
};
function night(i) {
  const built = buildNight(createRun(), i);
  return { spec: built.spec, state: built.state };
}

/* 1 采集：三颗星，先到手两颗的人赢；全被占完则比数量 */
t('夜1 采集 gather', () => {
  const g = () => night(0);
  const a = g();
  if (a.state.obj.type !== 'gather') return { pass: false, note: 'obj=' + a.state.obj.type };
  const open = checkObjective(a.state, a.spec);
  const p0 = objectiveProgress(a.state, a.spec);

  const b = g();
  b.state.obj.stars[0].by = 'w'; b.state.obj.stars[1].by = 'w';
  const win = checkObjective(b.state, b.spec);

  const c = g();
  c.state.obj.stars[0].by = 'w'; c.state.obj.stars[1].by = 'b'; c.state.obj.stars[2].by = 'b';
  const lose = checkObjective(c.state, c.spec);

  const d = g();
  d.state.obj.stars.forEach((x, i) => { x.by = i === 0 ? 'w' : 'b'; });
  const split = checkObjective(d.state, d.spec);

  return {
    pass: open === null && win && win.win === true && win.why === 'stars' &&
      lose && lose.win === false && lose.why === 'stars' &&
      split && split.win === false && p0 && p0.total === 2,
    note: `开局=${open} 我方2星=${JSON.stringify(win)} 黑方2星=${JSON.stringify(lose)} ` +
      `1:2 分完=${JSON.stringify(split)} 进度=${JSON.stringify(p0)}`,
  };
});

/* 2 护送：提灯兵升到第 8 线才算到；灯灭即败 */
t('夜2 护送 escort', () => {
  const { state, spec } = night(1);
  if (state.obj.type !== 'escort') return { pass: false, note: 'obj=' + state.obj.type };
  const lamp = state.pieces.find((p) => p.id === state.obj.lantern);
  if (!lamp) return { pass: false, note: '找不到提灯' };
  lamp.sq = 56 + (lamp.sq & 7);            // 推到第 8 线
  const win = checkObjective(state, spec);
  lamp.sq = 8 + (lamp.sq & 7);             // 回到第 2 线
  const mid = checkObjective(state, spec);
  lamp.alive = false;
  const dead = checkObjective(state, spec);
  return {
    pass: win && win.win && win.why === 'lantern' && mid === null && dead && dead.win === false && dead.why === 'lantern',
    note: `到线=${JSON.stringify(win)} 途中=${mid} 灯灭=${JSON.stringify(dead)}`,
  };
});

/* 3 追猎：吃掉那只猎物的子 */
t('夜3 追猎 hunt', () => {
  const { state, spec } = night(2);
  if (state.obj.type !== 'hunt') return { pass: false, note: 'obj=' + state.obj.type };
  const prey = state.pieces.find((p) => p.id === state.obj.preyId);
  if (!prey) return { pass: false, note: '找不到猎物' };
  const before = checkObjective(state, spec);
  prey.alive = false;
  const win = checkObjective(state, spec);
  return {
    pass: before === null && win && win.win && win.why === 'hunt',
    note: `猎物在场=${before} 猎物被吃=${JSON.stringify(win)}`,
  };
});

/* 3b 追猎超时：己方行动超过额度还没吃到后 → 判负，原因写 limit */
t('夜3b 追猎超时判负', () => {
  const { state, spec } = night(2);
  if (state.obj.type !== 'hunt') return { pass: false, note: 'obj=' + state.obj.type };
  state.mine = spec.obj.limitMine + 1;
  const r = checkObjective(state, spec);
  return {
    pass: !!r && r.win === false && r.why === 'limit',
    note: '额度=' + spec.obj.limitMine + ' 己方行动=' + state.mine + ' 判定=' + JSON.stringify(r),
  };
});

/* 4 守夜：撑到天亮（行动值 >= 目标）才赢，中途被将死即败 */
t('夜4 守夜 hold', () => {
  const { state, spec } = night(3);
  if (state.obj.type !== 'hold') return { pass: false, note: 'obj=' + state.obj.type };
  const target = state.obj.target;
  state.now = target - 2;
  const before = checkObjective(state, spec);
  state.now = target;
  const win = checkObjective(state, spec);
  // 被将死优先级：天亮之后也不可能赢，但有 result 就是输
  state.result = { winner: 'b', reason: 'mate' };
  state.now = target - 2;
  const mated = checkObjective(state, spec);
  return {
    pass: before === null && win && win.win && win.why === 'dawn' &&
      mated && mated.win === false && mated.why === 'mate' && target === 40,
    note: `目标=${target} 差2=${before} 到点=${JSON.stringify(win)} 被将死=${JSON.stringify(mated)}`,
  };
});

/* 5 月食：把黑王将死 */
t('夜5 月食 eclipse', () => {
  const { state, spec } = night(4);
  const before = checkObjective(state, spec);
  state.result = { winner: 'w', reason: 'mate' };
  const win = checkObjective(state, spec);
  state.result = { winner: 'b', reason: 'mate' };
  const lose = checkObjective(state, spec);
  state.result = { winner: null, reason: 'stale' };
  const stale = checkObjective(state, spec);
  return {
    pass: before === null && win.win === true && win.why === 'mate' &&
      lose.win === false && stale && stale.win === false,
    note: `开局=${before} 将死黑王=${JSON.stringify(win)} 被将死=${JSON.stringify(lose)} 逼和=${JSON.stringify(stale)}`,
  };
});

/* 6 进度文本：每一夜在开局都有可读的目标进度 */
t('六 目标进度可读', () => {
  const rows = NIGHTS.map((spec, i) => {
    const built = buildNight(createRun(), i);
    return `${i + 1}:${JSON.stringify(objectiveProgress(built.state, built.spec))}`;
  });
  return { pass: rows.every((r) => !r.includes('undefined')), note: rows.join(' ') };
});

for (const r of out) console.log(`${r.结果}  ${r.项}  —  ${r.证据}`);
const bad = out.filter((r) => r.结果 !== 'PASS').length;
console.log(bad ? `\n${bad} 项未过` : `\n${out.length}/${out.length} PASS`);
process.exit(bad ? 1 : 0);
