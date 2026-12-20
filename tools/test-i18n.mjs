/* 词条体检（EZO-1220-03，#20）：
   1) 八张词条表合并后，跨表重复的键必须为 0；
   2) 十种语言相对英文不能缺键。
   用法：node tools/test-i18n.mjs */
import { i18nReport, LANGS } from '../src/ui.js';

const r = i18nReport();
const okDup = r.dupes.length === 0;
const okMiss = r.missing.length === 0;
console.log((okDup ? 'PASS' : 'FAIL') + ' 跨表重复键 = ' + r.dupes.length + (okDup ? '' : '  ' + r.dupes.slice(0, 10).join(', ')));
console.log((okMiss ? 'PASS' : 'FAIL') + ' 缺键 = ' + r.missing.length + '（' + LANGS.length + ' 种语言）' + (okMiss ? '' : '  ' + r.missing.slice(0, 10).join(', ')));
console.log((okDup && okMiss ? 'ALL PASS' : 'FAILED'));
process.exit(okDup && okMiss ? 0 : 1);
