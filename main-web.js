import { createPlatform } from './src/plat-browser.js';

(async () => {
  const platform = createPlatform();
  platform.setSize(platform.width, platform.height);
  try {
    const { start } = await import('./src/app.js');
    const api = start(platform);
    // 调试/验收接口只在 ?debug=1 时挂出去；普通玩家页面不暴露
    if (new URLSearchParams(location.search).get('debug') === '1') window.__game = api;
  } catch (e) {
    console.error('BOOT FAIL', e && e.stack ? e.stack : e);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;color:#ff6b7a;font:12px monospace;padding:24px;background:#05070f;white-space:pre-wrap';
    box.textContent = String(e && e.stack ? e.stack : e);
    document.body.appendChild(box);
  }
})();
