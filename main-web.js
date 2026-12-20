import { createPlatform } from './src/plat-browser.js';

/* 启动失败 / 设备开不了 WebGL 时的兜底画面：一句人话 + 一个重试按钮。
   以前这里把整段堆栈直接甩到屏幕上，玩家既看不懂也点不动。堆栈照样进 console，便于排查。 */
function failScreen(detail) {
  if (detail) console.error('BOOT FAIL', detail);
  const zh = /^zh/i.test((navigator && navigator.language) || '');
  const msg = zh
    ? '这台设备的浏览器没能开启 WebGL，3D 棋盘画不出来。换一个浏览器，或打开硬件加速后再试。'
    : 'This browser could not start WebGL, so the 3D board cannot be drawn. Try another browser, or turn on hardware acceleration.';
  let box = document.getElementById('bootFail');
  if (!box) {
    box = document.createElement('div');
    box.id = 'bootFail';
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:28px;background:#05070f;color:#f4e8cd;font:14px/1.7 -apple-system,"PingFang SC",sans-serif';
    const p = document.createElement('div');
    p.id = 'bfMsg';
    p.style.cssText = 'max-width:340px';
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = zh ? '重新加载' : 'Reload';
    b.style.cssText = 'padding:10px 20px;border-radius:12px;border:1px solid rgba(232,197,122,.6);background:rgba(232,197,122,.12);color:#e8c57a;font:inherit;cursor:pointer';
    b.addEventListener('click', () => location.reload());
    box.appendChild(p);
    box.appendChild(b);
    document.body.appendChild(box);
  }
  box.querySelector('#bfMsg').textContent = msg;
}

/* 先探一下能不能建 WebGL 上下文（探测完立刻释放，不占设备的上下文名额） */
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    return true;
  } catch (e) { return false; }
}

(async () => {
  if (!hasWebGL()) { failScreen('no webgl context'); return; }
  try {
    const platform = createPlatform();
    platform.setSize(platform.width, platform.height);
    const { start } = await import('./src/app.js');
    const api = start(platform);
    // 调试/验收接口只在 ?debug=1 时挂出去；普通玩家页面不暴露
    if (new URLSearchParams(location.search).get('debug') === '1') window.__game = api;
  } catch (e) {
    failScreen(e && e.stack ? e.stack : e);
  }
})();
