// Records a scroll-through: _shots/v3/scroll_desktop.mp4 (1920x1080). Not part of the site.
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const BASE = process.env.BASE || 'http://127.0.0.1:8766/';
const OUT = process.env.OUT || 'C:/projects/portfolio-site/_shots/v3/';
const TMP = OUT + '_rec/';
const FF = 'C:/projects/job/visual/demo/node_modules/ffmpeg-static/ffmpeg.exe';
const LANG = process.env.LANG_ || 'ru';
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, locale: LANG === 'ru' ? 'ru-RU' : 'en-US', recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } } });
const page = await ctx.newPage();
await page.goto(BASE + '?r=' + Date.now(), { waitUntil: 'load' });
await page.waitForTimeout(3400);
const pos = await page.evaluate(() => {
  const H = innerHeight, top = el => el.getBoundingClientRect().top + scrollY;
  const hero = document.querySelector('.hero');
  return { H, range: hero.offsetHeight - H, cases: [...document.querySelectorAll('.case')].map(c => top(c)), stack: top(document.querySelector('#stack')), max: document.documentElement.scrollHeight - H };
});
const H = pos.H;
const plan = [
  [pos.range * 0.5, 2.6, 1.6],
  [pos.range * 0.96, 2.6, 1.6],
  [pos.cases[0] + H * 0.55, 3.6, 2.4],
  [pos.cases[1] + H * 0.55, 3.2, 2.0],
  [pos.cases[2] + H * 0.55, 3.2, 2.0],
  [pos.cases[3] + H * 0.55, 3.2, 1.6],
  [pos.stack + 10, 2.4, 1.2],
  [pos.max, 2.4, 2.0]
];
for (const [y, d, hold] of plan) {
  await page.evaluate(([y, d]) => new Promise(res => {
    window.__lenis.scrollTo(y, { duration: d, easing: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), onComplete: res, force: true });
  }), [Math.round(y), d]);
  await page.waitForTimeout(hold * 1000);
}
const video = page.video();
await ctx.close();
const src = await video.path();
await browser.close();
execFileSync(FF, ['-y', '-v', 'error', '-i', src, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', OUT + 'scroll_desktop.mp4']);
fs.rmSync(TMP, { recursive: true, force: true });
console.log('mp4', fs.statSync(OUT + 'scroll_desktop.mp4').size);
