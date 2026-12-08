/* 10 语字典对账：不是「看着没问题」，是真的把 10 本字典逐条比。
   用法：node tools/test-i18n.mjs */
import { LANGS, DICT } from '../src/ui.js';

const base = DICT.en;
const baseKeys = Object.keys(base);
const rows = [];
let fails = 0;

// 这些键本来就该跟英文一样（专名 / 符号 / 数字）
const SAME_OK = new Set(['lang', 'kicker']);
// 这些键允许是空串：日/韩文的「第 n 夜」语序不同，前缀本来就该为空
const EMPTY_OK = new Set(['nightWord']);

for (const { id, name } of LANGS) {
  const d = DICT[id];
  if (!d) { rows.push([name, id, 'MISSING DICT', 0]); fails++; continue; }
  const missing = baseKeys.filter((k) => d[k] == null || (d[k] === '' && !EMPTY_OK.has(k)));
  const dirty = Object.entries(d).filter(([, v]) => typeof v === 'string' && /undefined|\[object|NaN/.test(v));
  const same = id === 'en' ? [] : baseKeys.filter((k) => !SAME_OK.has(k)
    && typeof d[k] === 'string' && d[k] === base[k] && base[k].length > 3);
  const ok = missing.length === 0 && dirty.length === 0;
  if (!ok) fails++;
  rows.push([name, id, ok ? 'OK' : 'FAIL', baseKeys.length,
    missing.length ? '缺:' + missing.slice(0, 6).join(',') : '',
    dirty.length ? '脏:' + dirty.map((x) => x[0]).join(',') : '',
    same.length ? '与英文同形 ' + same.length + ' 条:' + same.slice(0, 4).join(',') : '']);
}

console.log('键数 = ' + baseKeys.length + '，语言 = ' + LANGS.length);
for (const r of rows) console.log(r.join('  |  '));
console.log(fails === 0 ? '\nALL PASS（10 语均无缺键、无 undefined）' : '\n' + fails + ' 语有缺项');
