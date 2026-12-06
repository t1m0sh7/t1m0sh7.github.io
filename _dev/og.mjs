import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'ru-RU' });
await p.goto('http://127.0.0.1:8765/'); await p.evaluate(() => document.fonts.ready);
await p.addStyleTag({ content: '.bar{display:none}.hero{padding-top:64px}.index{display:none}.hero__body{grid-template-columns:1fr}#cases{visibility:hidden}.hero{padding-top:96px}' });
await p.waitForTimeout(500);
await p.screenshot({ path: 'C:/projects/portfolio-site/assets/img/og.jpg', type: 'jpeg', quality: 85 });
await b.close();
