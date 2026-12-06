// Local check: screenshots + console errors + video/lang checks. Not part of the site.
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const OUT = 'C:/projects/portfolio-site/_shots/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const vps = { desktop: { width: 1440, height: 900 }, phone: { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, tablet: { width: 820, height: 1180, isMobile: true, hasTouch: true } };
const only = (process.env.ONLY || 'desktop,phone').split(',');
const errors = [];
for (const lang of ['ru', 'en']) {
  for (const name of only) {
    const vp = vps[name];
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor || 1, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, locale: lang === 'ru' ? 'ru-RU' : 'en-US' });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${lang}/${name}] ${m.type()}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`[${lang}/${name}] pageerror: ${e.message}`));
    page.on('requestfailed', r => errors.push(`[${lang}/${name}] reqfail: ${r.url()} ${r.failure()?.errorText}`));
    page.on('response', r => { if (r.status() >= 400) errors.push(`[${lang}/${name}] ${r.status()} ${r.url()}`); });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}${name}_${lang}_top.png` });
    await page.evaluate(() => document.querySelector('#case-bot').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(3000);
    const ap = await page.evaluate(() => [...document.querySelectorAll('video')].map(v => ({ p: v.paused, t: +v.currentTime.toFixed(1) })));
    console.log('autoplay@bot', JSON.stringify(ap));
    await page.screenshot({ path: `${OUT}${name}_${lang}_bot.png` });
    // scroll through to trigger reveals/counters/videos
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += Math.round(vp.height * 0.6)) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(350); }
    await page.waitForTimeout(1800);
    const vids = await page.evaluate(() => [...document.querySelectorAll('video')].map(v => ({ src: v.getAttribute('src'), rs: v.readyState, paused: v.paused, err: v.error && v.error.code, w: v.videoWidth })));
    console.log(lang, name, JSON.stringify(vids));
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}${name}_${lang}_full.png`, fullPage: true });
    // lang toggle check
    const other = lang === 'ru' ? 'en' : 'ru';
    await page.click(`.lang button[data-lang="${other}"]`);
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector('h1').textContent, src: [...document.querySelectorAll('video')].map(v => v.getAttribute('src')), poster: document.querySelector('video').poster.split('/').pop(), cv: document.querySelector('[data-cv]').getAttribute('href'), ls: localStorage.getItem('lang'), title: document.title }));
    console.log('toggle ->', JSON.stringify(after));
    await ctx.close();
  }
}
console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
await browser.close();
