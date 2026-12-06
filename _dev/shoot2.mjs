// v2 check: scroll frames, console errors, long tasks, CLS, lang toggle. Not part of the site.
// node _dev/shoot2.mjs   (server: python -m http.server 8766)
import { chromium } from 'file:///C:/projects/job/visual/demo/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:8766/';
const OUT = 'C:/projects/portfolio-site/_shots/v2/';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const only = (process.env.ONLY || 'desktop,phone').split(',');
const langs = (process.env.LANGS || 'ru,en').split(',');
const errors = [];

async function open(name, lang, extra = {}) {
  const vp = name === 'desktop' ? { width: 1440, height: 900 } : { width: 375, height: 812 };
  const ctx = await browser.newContext({
    viewport: vp, deviceScaleFactor: name === 'desktop' ? 1 : 2, isMobile: name !== 'desktop', hasTouch: name !== 'desktop',
    locale: lang === 'ru' ? 'ru-RU' : 'en-US', ...extra
  });
  await ctx.addInitScript(() => {
    window.__lt = []; window.__cls = 0; window.__shifts = [];
    try {
      new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: +e.value.toFixed(4), src: (e.sources || []).map(s => s.node && (s.node.className || s.node.nodeName)).join('|') }); } })).observe({ type: 'layout-shift', buffered: true });
    } catch (e) {}
  });
  const page = await ctx.newPage();
  const tag = `[${lang}/${name}]`;
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${tag} ${m.type()}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`));
  page.on('requestfailed', r => { const u = r.url(); if (!/\.mp4/.test(u)) errors.push(`${tag} reqfail: ${u} ${r.failure()?.errorText}`); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${tag} ${r.status()} ${r.url()}`); });
  await page.goto(BASE, { waitUntil: 'load' });
  return { ctx, page };
}

async function scrollTo(page, y, wait = 1100) {
  await page.evaluate(y => { if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); }, y);
  await page.waitForTimeout(wait);
}

for (const lang of langs) {
  for (const name of only) {
    const { ctx, page } = await open(name, lang);
    await page.waitForTimeout(name === 'desktop' ? 400 : 300);
    await page.screenshot({ path: `${OUT}${name}_${lang}_00_preloader.png` });
    await page.waitForTimeout(4200);
    // positions: computed from layout
    const pos = await page.evaluate(() => {
      const H = innerHeight, top = el => el.getBoundingClientRect().top + scrollY;
      const sc = [...document.querySelectorAll('.scene')];
      const o = { H, max: document.documentElement.scrollHeight - H };
      o.cases = top(document.querySelector('#cases'));
      o.scenes = sc.map(s => ({ top: top(s), h: s.offsetHeight }));
      o.stack = top(document.querySelector('#stack'));
      o.how = top(document.querySelector('.how'));
      o.contact = top(document.querySelector('#contact'));
      return o;
    });
    const H = pos.H;
    let frames;
    if (name === 'desktop') {
      const s1 = pos.scenes[0], s2 = pos.scenes[1], s3 = pos.scenes[2], s4 = pos.scenes[3];
      frames = [
        ['01_hero', 0],
        ['02_hero_scroll', H * 0.45],
        ['03_case1_enter', s1.top - H * 0.35],
        ['04_case1_open', s1.top + (s1.h - 2 * H) * 0.25],
        ['05_case1_text', s1.top + (s1.h - 2 * H) * 0.95],
        ['06_case2_cover', s2.top - H * 0.45],
        ['07_case3_text', s3.top + (s3.h - 2 * H) * 0.98],
        ['08_case4_text', s4.top + (s4.h - 2 * H) * 0.98],
        ['09_stack', pos.stack - H * 0.05],
        ['10_how_wipe', pos.how - H * 0.35],
        ['11_how_steps', pos.how + H * 0.2],
        ['12_contact_wipe', pos.contact - H * 0.45],
        ['13_contact', pos.max]
      ];
      // walk through gradually so scrub timelines and once-triggers fire in order
      for (let y = 0; y < pos.max; y += H * 0.5) await scrollTo(page, y, 60);
      await scrollTo(page, 0, 800);
    } else {
      frames = [
        ['01_hero', 0],
        ['02_case1', pos.scenes[0].top - H * 0.1],
        ['03_case3', pos.scenes[2].top + H * 0.2],
        ['04_stack_how', pos.how - H * 0.3],
        ['05_contact', pos.max]
      ];
      for (let y = 0; y < pos.max; y += H * 0.5) await scrollTo(page, y, 80);
      await scrollTo(page, 0, 800);
    }
    for (const [label, y] of frames) {
      await scrollTo(page, Math.max(0, Math.round(y)), name === 'desktop' ? 1300 : 1200);
      await page.screenshot({ path: `${OUT}${name}_${lang}_${label}.png` });
    }
    const vids = await page.evaluate(() => [...document.querySelectorAll('video')].map(v => ({ src: (v.getAttribute('src') || '').split('/').pop(), paused: v.paused, rs: v.readyState, err: v.error && v.error.code })));
    const perf = await page.evaluate(() => ({ longtasks: window.__lt, cls: +window.__cls.toFixed(4), shifts: window.__shifts.slice(0, 8) }));
    console.log(lang, name, 'videos', JSON.stringify(vids));
    console.log(lang, name, 'perf', JSON.stringify(perf));
    // language toggle with scramble, mid-page
    if (name === 'desktop') {
      const s1 = pos.scenes[0];
      await scrollTo(page, s1.top + (s1.h - 2 * H) * 0.95, 1200);
      const other = lang === 'ru' ? 'en' : 'ru';
      await page.click(`.lang button[data-lang="${other}"]`);
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${OUT}${name}_${lang}_14_switch_mid.png` });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}${name}_${lang}_15_switch_done.png` });
      const after = await page.evaluate(() => ({ lang: document.documentElement.lang, title: document.querySelector('#c1-h').textContent, src: [...document.querySelectorAll('video')].map(v => (v.getAttribute('src') || '').split('/').pop()), cv: document.querySelector('[data-cv]').getAttribute('href') }));
      console.log('toggle ->', JSON.stringify(after));
    }
    await ctx.close();
  }
}
// reduced motion: full page
if (process.env.REDUCED !== '0') {
  for (const name of only) {
    const { ctx, page } = await open(name, 'ru', { reducedMotion: 'reduce' });
    await page.waitForTimeout(800);
    const hh = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < hh; y += 600) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(60); }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}${name}_ru_reduced_full.png`, fullPage: true });
    await ctx.close();
  }
}
console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
await browser.close();
