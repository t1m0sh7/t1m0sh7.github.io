import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8766/'); await p.waitForTimeout(5000);
const r = await p.evaluate(() => new Promise(res => {
  const max = document.documentElement.scrollHeight - innerHeight; const ft = []; let last = performance.now(), on = true;
  (function f(t) { ft.push(t - last); last = t; if (on) requestAnimationFrame(f); })(last);
  window.__lenis.scrollTo(max, { duration: 14, onComplete: () => { on = false; ft.shift(); ft.sort((a, b) => a - b);
    const avg = ft.reduce((a, b) => a + b, 0) / ft.length; res({ frames: ft.length, avgFps: +(1000 / avg).toFixed(1), p95ms: +ft[Math.floor(ft.length * .95)].toFixed(1), over50ms: ft.filter(x => x > 50).length }); } });
}));
console.log(JSON.stringify(r)); await b.close();
