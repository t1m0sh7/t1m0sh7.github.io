// v3 frames: hero states, cases, contact, phone. Usage: node _dev/shoot3.mjs [ru|en] [W] [H]
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8766/';
const OUT = process.env.OUT || 'C:/projects/portfolio-site/_shots/v3/';
const LANG = process.argv[2] || 'ru';
const W = +(process.argv[3] || 1440), H = +(process.argv[4] || 900);
const tag = `${LANG}_${W}`;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const errs = [];
async function desk() {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: LANG === 'ru' ? 'ru-RU' : 'en-US' });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + '?v=' + Date.now(), { waitUntil: 'load' });
  await page.waitForTimeout(3200);
  const go = async (y, wait = 2200) => { await page.evaluate(y => window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y), Math.round(y)); await page.waitForTimeout(wait); };
  const pos = await page.evaluate(() => {
    const top = el => el.getBoundingClientRect().top + scrollY;
    const hero = document.querySelector('.hero');
    return { H: innerHeight, heroTop: top(hero), heroRange: hero.offsetHeight - innerHeight, cases: [...document.querySelectorAll('.case')].map(c => ({ top: top(c), h: c.offsetHeight })), stack: top(document.querySelector('#stack')), contact: top(document.querySelector('#contact')) };
  });
  await page.screenshot({ path: `${OUT}desk_${tag}_hero1.png` });
  await go(pos.heroRange * 0.5, 2600); await page.screenshot({ path: `${OUT}desk_${tag}_hero2.png` });
  await go(pos.heroRange * 0.95, 2600); await page.screenshot({ path: `${OUT}desk_${tag}_hero3.png` });
  const c = pos.cases;
  await go(c[0].top - pos.H * 0.35, 2000); await page.screenshot({ path: `${OUT}desk_${tag}_case1_enter.png` });
  await go(c[0].top + pos.H * 0.6, 2400); await page.screenshot({ path: `${OUT}desk_${tag}_case1.png` });
  await go(c[1].top + pos.H * 0.6, 2400); await page.screenshot({ path: `${OUT}desk_${tag}_case2.png` });
  await go(c[2].top + pos.H * 0.6, 2400); await page.screenshot({ path: `${OUT}desk_${tag}_case3.png` });
  await go(c[3].top + pos.H * 0.6, 2400); await page.screenshot({ path: `${OUT}desk_${tag}_case4.png` });
  await go(pos.stack, 1800); await page.screenshot({ path: `${OUT}desk_${tag}_stack.png` });
  await go(pos.contact + 10, 1800); await page.screenshot({ path: `${OUT}desk_${tag}_contact.png` });
  await ctx.close();
}
async function phone() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: LANG === 'ru' ? 'ru-RU' : 'en-US' });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push('phone: ' + e.message));
  await page.goto(BASE + '?v=' + Date.now(), { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT}phone_${LANG}_hero.png` });
  await page.evaluate(() => scrollTo(0, innerHeight * 0.8)); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}phone_${LANG}_hero_panel.png` });
  await page.evaluate(() => document.querySelector('#cases').scrollIntoView()); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}phone_${LANG}_case1.png` });
  await page.evaluate(() => document.querySelector('#contact').scrollIntoView()); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}phone_${LANG}_contact.png` });
  await page.screenshot({ path: `${OUT}phone_${LANG}_full.png`, fullPage: true });
  await ctx.close();
}
if (!process.env.ONLY || process.env.ONLY === 'desk') await desk();
if (!process.env.ONLY || process.env.ONLY === 'phone') await phone();
await browser.close();
console.log('errors:', errs.length ? errs.join('\n') : 'none');
