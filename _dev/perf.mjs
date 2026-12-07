// Scripted wheel scroll through the whole page with an rAF frame-time logger and long task observer.
// node _dev/perf.mjs <label> [W] [H] [cpuThrottle] [headed]
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:8766/';
const [label = 'run', W = 1440, H = 900, thr = 1, headed = '0'] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: headed !== '1',
  args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']
});
const ctx = await browser.newContext({ viewport: { width: +W, height: +H }, locale: 'ru-RU' });
const page = await ctx.newPage();
await page.addInitScript(() => {
  window.__frames = []; window.__lt = []; window.__rec = false;
  let last = 0;
  window.__slow = [];
  const tick = (t) => { if (window.__rec && last) { const d = t - last; window.__frames.push(d); if (d > 20) window.__slow.push([Math.round(d), Math.round(scrollY)]); } last = t; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__rec && window.__lt.push(e.duration))).observe({ type: 'longtask', buffered: false }); } catch (e) {}
});
await page.goto(BASE + '?p=' + Date.now(), { waitUntil: 'load' });
await page.waitForTimeout(3500);
const cdp = await ctx.newCDPSession(page);
if (+thr > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +thr });
await page.mouse.move(W / 2, H / 2);
await page.evaluate(() => { window.__rec = true; });
const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
// wheel down like a trackpad/mouse: 100px notches every ~40ms, short pauses
let y = 0, n = 0;
while (y < total + 200) {
  await page.mouse.wheel(0, 100); y += 100; n++;
  await page.waitForTimeout(40);
  if (n % 25 === 0) await page.waitForTimeout(400);
}
await page.waitForTimeout(1500);
const r = await page.evaluate(() => { window.__rec = false; return { f: window.__frames, lt: window.__lt, y: scrollY, slow: window.__slow }; });
await browser.close();
const f = r.f.filter(d => d < 1000);
const avg = f.reduce((a, b) => a + b, 0) / f.length;
const jank = f.filter(d => d > 20).length / f.length * 100;
const out = { label, size: `${W}x${H}`, cpu: `x${thr}`, frames: f.length, avgFps: +(1000 / avg).toFixed(1), jankPct: +jank.toFixed(1), p95ms: +f.slice().sort((a, b) => a - b)[Math.floor(f.length * .95)].toFixed(1), worstFrameMs: +Math.max(...f).toFixed(1), longTasks: r.lt.length, worstLongTaskMs: r.lt.length ? +Math.max(...r.lt).toFixed(0) : 0, endScrollY: Math.round(r.y) };
console.log(JSON.stringify(out));
if (process.env.SLOW) console.log('slow frames [ms, scrollY]:', JSON.stringify(r.slow));
fs.appendFileSync('C:/projects/portfolio-site/_shots/v3_1/perf.jsonl', JSON.stringify(out) + '\n');
