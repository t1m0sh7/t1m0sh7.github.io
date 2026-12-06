import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (let i = 0; i < 2; i++) {
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
await ctx.addInitScript(() => { window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8766/'); await p.waitForTimeout(5000);
// scroll through whole page with lenis like a user
const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await p.evaluate(m => new Promise(r => window.__lenis.scrollTo(m, { duration: 12, onComplete: r })), max);
await p.evaluate(() => new Promise(r => window.__lenis.scrollTo(0, { duration: 6, onComplete: r })));
await p.click('.lang button[data-lang="en"]'); await p.waitForTimeout(1500);
const r = await p.evaluate(() => ({ lt: window.__lt, dcl: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd), fps: 0 }));
console.log(JSON.stringify(r));
await ctx.close();
}
await b.close();
