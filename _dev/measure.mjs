import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const lang of ['ru','en']) for (const w of [1440, 1280, 1920, 375]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', locale: lang==='ru'?'ru-RU':'en-US' });
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8766/'); await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => { const o = {}; document.querySelectorAll('.hero__word').forEach((e,i) => { const r = e.getBoundingClientRect(); o['w'+i] = [Math.round(r.left), Math.round(r.right)]; }); const id = document.querySelector('.hero__id').getBoundingClientRect(); o.id = Math.round(id.left); const tg = document.querySelector('.contact__tg-t').getBoundingClientRect(); o.tg = Math.round(tg.right); o.vw = innerWidth; return o; });
  console.log(lang, w, JSON.stringify(r));
  await ctx.close();
}
await b.close();
