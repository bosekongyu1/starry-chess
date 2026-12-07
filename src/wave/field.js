/* ============================================================
   驻波场：复包络（complex envelope）
   ------------------------------------------------------------
   一块被边界夹住的金属板，在边框某点被「拉弓」驱动。
   板上任意点的振动是各波源（含四边镜像）的线性叠加：

     C(p) = Σ_j a_j · att(r_j) · e^{ i(φ_j − k·r_j) }

   C 是复包络：|C| 是振幅（不随时间跳），arg(C) 是相位。
   实际振动 = Re( C·e^{iωt} )，所以画面上的涌动和「喂波」用的是同一个式子。
   两个同频波源叠加时，|C| 自然出现相长（波腹）与相消（波节）——
   反相消噪不需要特判，它是这个式子本身的结果。
   ============================================================ */
import {
  FREQ, WAVE_SPEED, SOURCE_INSET, ATTEN, MIRROR_AMP, ENV_REF,
} from './config.js';

export const HALF = 4;                       // 棋盘半宽（世界单位）
export const TAU = Math.PI * 2;

/* 六档频率，从低到高 */
export const STATIONS = Object.keys(FREQ)
  .map((t) => FREQ[t])
  .sort((a, b) => a - b);

export const TYPE_OF_FREQ = (() => {
  const m = {};
  for (const t of Object.keys(FREQ)) m[FREQ[t]] = t;
  return m;
})();

export function lambdaOf(f) {
  return WAVE_SPEED / f;
}

/* 距离衰减 */
export function atten(r) {
  return 1 / (1 + ATTEN * r);
}

/* ---- 波源 ----
   { x, z, f, phase, amp }
   x/z 是边框上的接触点（未内缩）。images() 会把它向内推 SOURCE_INSET，
   再生成四个镜像：±x 的对墙、±z 的对墙。镜像相位 +π（刚性边界）。 */
export function makeSource(edge, u, f, phase, amp) {
  const s = { edge, u, x: 0, z: 0, f, phase, amp };
  placeSource(s);
  return s;
}

/* edge: 0 左(x=-4) 1 右(x=+4) 2 远(z=-4) 3 近(z=+4)；u ∈ [-4,4] */
export function placeSource(s) {
  const u = Math.max(-HALF, Math.min(HALF, s.u));
  s.u = u;
  const d = HALF - SOURCE_INSET;
  if (s.edge === 0) { s.x = -d; s.z = u; }
  else if (s.edge === 1) { s.x = d; s.z = u; }
  else if (s.edge === 2) { s.x = u; s.z = -d; }
  else { s.x = u; s.z = d; }
  s.imgs = imagesOf(s);
  s.k = TAU / lambdaOf(s.f);
  return s;
}

/* 五个分量：本体 + 四面墙的镜像。
   每个波源有自己的一份数组（原地改写，不产生垃圾，也不能共享——
   共享的话 AI 试算候选位置时会把玩家的波源一起改掉）。 */
function imagesOf(s) {
  if (!s.imgs) {
    s.imgs = Array.from({ length: 5 }, () => ({ x: 0, z: 0, ph: 0, a: 1 }));
  }
  const im = s.imgs;
  const { x, z, phase } = s;
  const p = phase + Math.PI;
  im[0].x = x; im[0].z = z; im[0].ph = phase; im[0].a = 1;
  im[1].x = -8 - x; im[1].z = z; im[1].ph = p; im[1].a = MIRROR_AMP;
  im[2].x = 8 - x; im[2].z = z; im[2].ph = p; im[2].a = MIRROR_AMP;
  im[3].x = x; im[3].z = -8 - z; im[3].ph = p; im[3].a = MIRROR_AMP;
  im[4].x = x; im[4].z = 8 - z; im[4].ph = p; im[4].a = MIRROR_AMP;
  return im;
}

/* 单个波源在 (px,pz) 处的复数贡献 */
export function sourceAt(s, px, pz, out) {
  let re = 0;
  let im = 0;
  const imgs = s.imgs;
  const k = s.k;
  for (let i = 0; i < imgs.length; i++) {
    const g = imgs[i];
    const dx = px - g.x;
    const dz = pz - g.z;
    const r = Math.sqrt(dx * dx + dz * dz) + 1e-4;
    const a = g.a * atten(r) * s.amp;
    const th = g.ph - k * r;
    re += a * Math.cos(th);
    im += a * Math.sin(th);
  }
  if (out) { out.re = re; out.im = im; out.e = Math.hypot(re, im); return out; }
  return { re, im, e: Math.hypot(re, im) };
}

/* 多个波源的叠加（不同频的波不会互相干涉，所以按频率分组用） */
export const _tmp = { re: 0, im: 0, e: 0 };

export function fieldAt(sources, px, pz, freqFilter) {
  let re = 0;
  let im = 0;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (s.amp < 1e-4) continue;
    if (freqFilter != null && Math.abs(s.f - freqFilter) > 0.05) continue;
    sourceAt(s, px, pz, _tmp);
    re += _tmp.re;
    im += _tmp.im;
  }
  return Math.hypot(re, im);
}

/* 归一化振幅 0..1（给规则用） */
export function envAt(sources, px, pz, freqFilter) {
  return Math.min(1.4, fieldAt(sources, px, pz, freqFilter) / ENV_REF);
}

/* 场梯度：漂移方向用它（棋子被声辐射力推向波节 = 振幅下降的方向） */
export function gradEnv(sources, px, pz, freqFilter, h) {
  const d = h || 0.14;
  const e1 = envAt(sources, px + d, pz, freqFilter);
  const e2 = envAt(sources, px - d, pz, freqFilter);
  const e3 = envAt(sources, px, pz + d, freqFilter);
  const e4 = envAt(sources, px, pz - d, freqFilter);
  return { gx: (e1 - e2) / (2 * d), gz: (e3 - e4) / (2 * d) };
}

/* ---- 定音：速度 → 档位 ----
   速度低于 BOW_HOLD_SPEED 时「只挪位置、不改音高」（关键手感：
   否则追着喂波的时候音高会一直掉，玩家永远喂不住）。
   返回 { f, gain }，gain 是打准程度（0.25..1）。 */
export function stationFromSpeed(v, holdSpeed, fullSpeed, span) {
  const s = Math.max(0, v);
  if (s <= holdSpeed) return null;                    // 保持当前音高
  const t = Math.min(1, (s - holdSpeed) / Math.max(0.001, fullSpeed - holdSpeed));
  // 对数分布更像乐器：低档间距小，高档间距大
  const raw = FREQ.k * Math.pow(FREQ.p / FREQ.k, t);
  let best = STATIONS[0];
  let bd = Infinity;
  for (const f of STATIONS) {
    const d = Math.abs(f - raw);
    if (d < bd) { bd = d; best = f; }
  }
  return { f: best, raw, gain: Math.max(0.25, Math.min(1, 1 - bd / span)) };
}

/* ---- 边框几何（屏幕拾取也用同一套端点） ---- */
export const EDGES = [
  { id: 0, ax: -HALF, az: -HALF, bx: -HALF, bz: HALF },  // 左
  { id: 1, ax: HALF, az: -HALF, bx: HALF, bz: HALF },    // 右
  { id: 2, ax: -HALF, az: -HALF, bx: HALF, bz: -HALF },  // 远
  { id: 3, ax: -HALF, az: HALF, bx: HALF, bz: HALF },    // 近
];

/* u（沿边坐标 -4..4）↔ 世界坐标 */
export function edgePoint(edge, u) {
  const e = EDGES[edge];
  const t = (Math.max(-HALF, Math.min(HALF, u)) + HALF) / (2 * HALF);
  return { x: e.ax + (e.bx - e.ax) * t, z: e.az + (e.bz - e.az) * t };
}

/* 世界坐标 → 最近的边与 u */
export function nearestEdge(x, z) {
  const dl = Math.abs(x + HALF);
  const dr = Math.abs(x - HALF);
  const df = Math.abs(z + HALF);
  const dn = Math.abs(z - HALF);
  const m = Math.min(dl, dr, df, dn);
  if (m === dl) return { edge: 0, u: z, d: m };
  if (m === dr) return { edge: 1, u: z, d: m };
  if (m === df) return { edge: 2, u: x, d: m };
  return { edge: 3, u: x, d: m };
}

/* ---- 快速三角函数（波场贴图每秒要算十几万次，查表比 Math.sin 快一个量级 ---- */
const SIN_N = 4096;
const SIN_T = new Float32Array(SIN_N + 1);
for (let i = 0; i <= SIN_N; i++) SIN_T[i] = Math.sin((i / SIN_N) * TAU);
const INV = SIN_N / TAU;

export function fsin(a) {
  let i = (a * INV) | 0;
  i %= SIN_N;
  if (i < 0) i += SIN_N;
  return SIN_T[i];
}
export function fcos(a) {
  let i = ((a + TAU / 4) * INV) | 0;
  i %= SIN_N;
  if (i < 0) i += SIN_N;
  return SIN_T[i];
}

/* 两个频率在听感上是否算同一档（用于「同频才干涉」） */
export function sameFreq(a, b) {
  return Math.abs(a - b) < 0.05;
}
