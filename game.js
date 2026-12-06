/* 微信小游戏入口：必须先把平台垫片加载完，再加载 three 与游戏本体 */
import './src/wx-adapter.js';
import { createPlatform } from './src/plat-wx.js';
import { start } from './src/app.js';

const platform = createPlatform();
start(platform);
