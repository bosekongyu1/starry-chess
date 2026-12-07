/* ============================================================
   AI：实时声场相位优化器
   ------------------------------------------------------------
   每隔 AI_TICK 秒扫一遍「我能把弓按在哪、定哪个音、哪个相位」，
   算一次期望星辉，挑最好的一处。然后像人一样把手移过去（AI_HAND_SPEED），
   决策再延迟 AI_LAG 秒才生效 —— 所以它会慢你半拍。

   三件事它会做：
     1) 把自己的棋子顶到波腹上（护航：已经响着的优先保住）
     2) 把玩家的棋子推进波节里（同频反相 → 消噪）
     3) 玩家的棋子振幅过临界时，换成同相去顶爆它
   ============================================================ */
import {
  FREQ, DRIVE, OUT, CRITICAL, AI_LAG, AI_TICK, AI_HAND_SPEED, MIRROR_ON,
} from './config.js';
import { STATIONS, makeSource, placeSource, envAt } from './field.js';

const US = [-3.6, -3.0, -2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6];

export function createAI() {
  const cand = makeSource(3, 0, FREQ.p, 0, 1);
  let plan = { edge: 3, u: 0, f: FREQ.p, phase: 0, active: true };
  const hand = { edge: 3, u: 0 };
  let sinceThink = 999;
  let clock = 0;          // AI 自己的时间轴：用来实现「想好了，但手要过 0.35 秒才动」
  let pending = null;

  /* 评估一次「按在这里、这个音、这个相位」的收益 */
  function score(state, edge, u, f, phase) {
    cand.edge = edge;
    cand.u = u;
    cand.f = f;
    cand.phase = phase;
    cand.amp = 1;
    placeSource(cand);

    const list = state.sources.slice();
    for (let i = 0; i < list.length; i++) if (list[i].side === 'b') list[i] = cand;

    let s = 0;
    for (const p of state.pieces) {
      if (!MIRROR_ON && p.side !== 'b') continue;   // 关掉镜像：玩家的子不受我的波影响
      const e = envAt(list, p.x, p.z, p.f);
      if (p.side === 'b') {
        if (p.muted) continue;
        const drive = e * DRIVE[p.type];
        if (drive > 1.02) s -= 300 * (drive - 1.0);            // 别把自己的子顶爆
        else s += 10 * OUT[p.type] * Math.min(1, drive) * (p.amp > 0.55 ? 1.35 : 1);
      } else if (p.amp > CRITICAL && !p.muted) {
        const push = e * DRIVE[p.type];
        if (push > p.amp) s += 180 * (push - p.amp) + 120;     // 顶爆很值
        else s -= 9 * OUT[p.type] * Math.min(1, push);         // 反而喂了对方就亏
      } else {
        s -= 9 * OUT[p.type] * Math.min(1, e);                 // 尽量别喂对方
      }
    }
    return s;
  }

  function think(state) {
    let best = null;
    for (const f of STATIONS) {
      for (let e = 0; e < 4; e++) {
        for (let i = 0; i < US.length; i++) {
          for (let k = 0; k < 2; k++) {
            const ph = k ? Math.PI : 0;
            const v = score(state, e, US[i], f, ph);
            if (!best || v > best.v) best = { v, edge: e, u: US[i], f, phase: ph };
          }
        }
      }
    }
    // 粘性：现在这套还够好就别乱动（人不会每 0.3 秒换一次姿势）
    const cur = score(state, plan.edge, plan.u, plan.f, plan.phase);
    if (best && best.v > cur + Math.max(1.5, Math.abs(cur) * 0.12)) {
      // 已经有一个「想到了但手还没到」的方案时，只更新目标，不推迟兑现时间，
      // 否则每 0.3 秒重置一次延迟，手永远落不下去
      if (pending) {
        pending.edge = best.edge; pending.u = best.u;
        pending.f = best.f; pending.phase = best.phase; pending.v = best.v;
      } else {
        pending = { ...best, active: true, at: clock + AI_LAG };
      }
    }
  }

  return {
    get plan() { return plan; },
    update(dt, state) {
      clock += dt;
      sinceThink += dt;
      if (sinceThink >= AI_TICK) {
        sinceThink = 0;
        think(state);
      }
      if (pending && clock >= pending.at) { plan = pending; pending = null; }
      // 手：沿边走，不能瞬移
      if (plan.edge !== hand.edge) {
        hand.edge = plan.edge;
        hand.u = hand.u > 0 ? 3.6 : -3.6;
      }
      const d = plan.u - hand.u;
      const step = AI_HAND_SPEED * dt;
      if (Math.abs(d) <= step) hand.u = plan.u;
      else hand.u += Math.sign(d) * step;

      return {
        edge: hand.edge, u: hand.u, f: plan.f, phase: plan.phase, active: true, gain: 1,
      };
    },
  };
}
