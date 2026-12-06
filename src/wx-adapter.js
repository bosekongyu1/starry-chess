/* ============================================================
   小游戏环境垫片：必须在 three 之前加载（game.js 里先 import 本文件）
   ============================================================ */
const g = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;

if (!g.window) g.window = g;
if (!g.self) g.self = g;

if (!g.performance) {
  g.performance = { now: () => Date.now() };
}

if (!g.navigator) {
  let lang = 'zh-CN';
  try { lang = (wx.getSystemInfoSync().language || 'zh_CN').replace('_', '-'); } catch (e) {}
  g.navigator = { userAgent: 'wechat-minigame', language: lang, platform: 'wechat', maxTouchPoints: 5 };
}

if (!g.document) {
  const stubEl = () => ({
    style: {},
    setAttribute() {},
    removeAttribute() {},
    appendChild() {},
    removeChild() {},
    addEventListener() {},
    removeEventListener() {},
  });
  g.document = {
    createElement(tag) {
      if (tag === 'canvas') return wx.createCanvas();
      return stubEl();
    },
    createElementNS(ns, tag) {
      if (tag === 'canvas') return wx.createCanvas();
      return stubEl();
    },
    addEventListener() {},
    removeEventListener() {},
    documentElement: { style: {} },
    body: { style: {}, appendChild() {}, removeChild() {} },
    hidden: false,
  };
}

if (!g.requestAnimationFrame) {
  g.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
  g.cancelAnimationFrame = (id) => clearTimeout(id);
}

export default g;
