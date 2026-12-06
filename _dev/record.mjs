// Records a scroll-through of the page: _shots/v2/scroll_desktop.webm (+ mp4 via ffmpeg-static). Not part of the site.
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const BASE = process.env.BASE || 'http://127.0.0.1:8766/';
const OUT = 'C:/projects/portfolio-site/_shots/v2/';
const TMP = OUT + '_rec/';
const FF = 'C:/projects/job/visual/demo/node_modules/ffmpeg-static/ffmpeg.exe';
const LANG = process.env.LANG_ || 'ru';
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: LANG === 'ru' ? 'ru-RU' : 'en-US', recordVideo: { dir: TMP, size: { width: 1440, height: 900 } } });
const page = await ctx.newPage();
const t0 = Date.now();
await page.goto(BASE, { waitUntil: 'load' });
await page.mouse.move(980, 520);
await page.waitForTimeout(3900);

const pos = await page.evaluate(() => {
  const H = innerHeight, top = el => el.getBoundingClientRect().top + scrollY;
  const sc = [...document.querySelectorAll('.scene')].map(s => ({ top: top(s), h: s.offsetHeight }));
  return { H, max: document.documentElement.scrollHeight - H, sc, how: top(document.querySelector('.how')) };
});
const H = pos.H;
const textAt = s => s.top + (s.h - 2 * H) * 0.98;
// [target y, seconds, hold after]
const plan = [
  [textAt(pos.sc[0]), 4.6, 0.8],
  [textAt(pos.sc[1]), 3.0, 0.6],
  [textAt(pos.sc[2]), 2.8, 0.5],
  [textAt(pos.sc[3]), 2.8, 0.5],
  [pos.how + H * 0.8, 3.2, 0.3],
  [pos.max, 2.4, 1.4]
];
for (const [y, d, hold] of plan) {
  await page.evaluate(([y, d]) => new Promise(res => {
    window.__lenis.scrollTo(y, { duration: d, easing: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), onComplete: res, force: true });
  }), [Math.round(y), d]);
  // show the custom cursor over the video while a case is open
  await page.mouse.move(980 + Math.random() * 20, 480 + Math.random() * 20, { steps: 6 });
  await page.waitForTimeout(hold * 1000);
}
console.log('recorded seconds', ((Date.now() - t0) / 1000).toFixed(1));
const video = page.video();
await ctx.close();
const src = await video.path();
const webm = OUT + 'scroll_desktop.webm';
fs.copyFileSync(src, webm);
await browser.close();
fs.rmSync(TMP, { recursive: true, force: true });
execFileSync(FF, ['-y', '-v', 'error', '-i', webm, '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', OUT + 'scroll_desktop.mp4']);
console.log('webm', fs.statSync(webm).size, 'mp4', fs.statSync(OUT + 'scroll_desktop.mp4').size);
