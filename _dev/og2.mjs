// OG previews from the current hero: node _dev/og2.mjs (local server on 8766)
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [lang, file] of [['en', 'og_en.jpg'], ['ru', 'og.jpg']]) {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await p.goto(`http://127.0.0.1:8766/?lang=${lang}`); await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(800);
  await p.screenshot({ path: `C:/projects/portfolio-site/assets/img/${file}`, type: 'jpeg', quality: 85 });
  await p.close();
}
await b.close();
