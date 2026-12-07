/* v3. Pinned hero with 3 panel states, calm case motion, RU/EN, video players.
   GSAP 3.15 + ScrollTrigger + SplitText, Lenis for smooth scroll. Without motion everything is static and usable. */
(function () {
  'use strict';
  var DICT = window.I18N || {};
  var root = document.documentElement;
  var lang = root.lang === 'en' ? 'en' : 'ru';
  var MOTION = root.classList.contains('motion') && !!window.gsap && !!window.ScrollTrigger;
  var DESK_Q = '(min-width: 900px) and (min-aspect-ratio: 1/1)';
  var NARROW_Q = '(max-width: 899px), (max-aspect-ratio: 1/1)';
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (window.gsap && window.SplitText) gsap.registerPlugin(SplitText);

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function t(k) { return (DICT[lang] && DICT[lang][k]) || (DICT.ru && DICT.ru[k]) || ''; }
  function isDesk() { return window.matchMedia(DESK_Q).matches; }

  /* ---------- counters ---------- */
  function fmt(n) { return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(n).replace(/ /g, ' '); }
  function setCount(el, k) {
    var n = Math.round(+el.dataset.count * k);
    el.textContent = (el.dataset.prefix || '') + fmt(n) + (el.dataset.suffix || '');
  }
  function countUp(els, delay) {
    els = els.filter(function (e) { return e.dataset.count; });
    if (!els.length) return;
    if (!MOTION) { els.forEach(function (e) { setCount(e, 1); }); return; }
    var o = { k: 0 };
    els.forEach(function (e) { setCount(e, 0); });
    gsap.to(o, { k: 1, duration: 1.3, delay: delay || 0, ease: 'power2.out', onUpdate: function () { els.forEach(function (e) { setCount(e, o.k); }); } });
  }
  $$('[data-count]').forEach(function (e) { setCount(e, 1); });

  /* ---------- split lines (masked) ---------- */
  var splits = [];
  function splitAll() {
    if (!MOTION || !window.SplitText) return;
    $$('.state__label, .state__title, [data-split], .case__k, .case__t, .hero__name, .hero__role').forEach(function (el) {
      splits.push(SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'sl' }));
    });
  }
  function unsplitAll() { splits.forEach(function (s) { s.revert(); }); splits = []; }
  function linesOf(scope) { return scope ? $$('.sl', scope) : []; }

  /* ---------- video players ---------- */
  function fmtTime(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  var players = $$('[data-video]').map(function (fig) {
    var video = $('video', fig), pp = $('.vbar__pp', fig), fs = $('.vbar__fs', fig), line = $('.vbar__line', fig);
    var cur = $('.vbar__cur', fig), dur = $('.vbar__dur', fig);
    var st = { want: false, raf: 0, srcLang: null };
    function ensureSrc() {
      if (st.srcLang === lang) return;
      var tm = video.currentTime || 0, was = !video.paused;
      st.srcLang = lang;
      video.src = video.dataset['src' + (lang === 'en' ? 'En' : 'Ru')];
      if (tm) video.addEventListener('loadedmetadata', function () { try { video.currentTime = tm; } catch (e) {} }, { once: true });
      if (was) play();
    }
    function play() { ensureSrc(); var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    function pause() { if (!video.paused) video.pause(); }
    function draw() {
      var k = video.duration ? video.currentTime / video.duration : 0;
      fig.style.setProperty('--vp', k.toFixed(4));
      cur.textContent = fmtTime(video.currentTime);
      line.setAttribute('aria-valuenow', Math.round(k * 100));
    }
    function loop() { draw(); st.raf = requestAnimationFrame(loop); }
    function label() { pp.setAttribute('aria-label', t(video.paused ? 'play' : 'pause')); }
    video.addEventListener('play', function () { fig.classList.add('is-playing'); label(); cancelAnimationFrame(st.raf); loop(); });
    video.addEventListener('pause', function () { fig.classList.remove('is-playing'); label(); cancelAnimationFrame(st.raf); draw(); });
    video.addEventListener('loadedmetadata', function () { dur.textContent = fmtTime(video.duration); draw(); });
    pp.addEventListener('click', function () { st.want = false; if (video.paused) play(); else pause(); });
    function seekTo(k) {
      ensureSrc();
      var go = function () { video.currentTime = Math.max(0, Math.min(1, k)) * video.duration; draw(); };
      if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
    }
    line.addEventListener('click', function (e) { var r = line.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); });
    line.addEventListener('keydown', function (e) {
      if (!video.duration) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo((video.currentTime + (e.key === 'ArrowRight' ? 5 : -5)) / video.duration);
      }
    });
    fs.addEventListener('click', function () {
      ensureSrc();
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (fig.requestFullscreen) fig.requestFullscreen().then(play).catch(function () {});
      else if (video.webkitEnterFullscreen) { play(); video.webkitEnterFullscreen(); }
    });
    return {
      fig: fig, video: video,
      want: function (on) { if (on) { st.want = true; play(); } else if (st.want) { pause(); } },
      setLang: function () {
        video.poster = video.dataset['poster' + (lang === 'en' ? 'En' : 'Ru')];
        if (st.srcLang) ensureSrc();
        label();
      }
    };
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) players.forEach(function (p) { if (!p.video.paused) p.video.pause(); });
  });
  // phones: autoplay when the video is mostly in view (only with motion). Desktop is driven by the case timelines.
  if (MOTION && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var p = players.filter(function (x) { return x.fig === e.target; })[0];
        if (p && !isDesk()) p.want(e.intersectionRatio > 0.55);
      });
    }, { threshold: [0, 0.55, 1] });
    players.forEach(function (p) { io.observe(p.fig); });
  }

  /* ---------- hero states ---------- */
  var states = $$('.state'), pills = $$('.pill'), rail = $('.rail'), cur = 0, stTl = null;
  var lenis = null, heroST = null;
  function rowsParts(s) { return $$('.row__v, .row__l', s); }
  function setPills(i) {
    pills.forEach(function (p, k) { p.classList.toggle('is-on', k === i); p.setAttribute('aria-selected', String(k === i)); });
    if (!heroST) rail.style.setProperty('--p', String(i / 2));
  }
  function goState(i) {
    if (i === cur) return;
    var from = states[cur], to = states[i];
    cur = i; setPills(i);
    if (!MOTION) { states.forEach(function (s, k) { s.classList.toggle('is-on', k === i); }); return; }
    if (stTl) stTl.progress(1).kill();
    stTl = gsap.timeline();
    stTl.to(linesOf(from), { yPercent: -105, duration: .45, ease: 'power2.in', stagger: .025 }, 0)
      .to(rowsParts(from), { y: -14, opacity: 0, duration: .4, ease: 'power2.in', stagger: .02 }, 0)
      .add(function () { from.classList.remove('is-on'); to.classList.add('is-on'); }, .5)
      .fromTo(linesOf(to), { yPercent: 105 }, { yPercent: 0, duration: .9, ease: 'power3.out', stagger: .055 }, .5)
      .fromTo(rowsParts(to), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out', stagger: .035 }, .7)
      .add(function () { countUp($$('[data-count]', to)); }, .75);
  }
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      var i = +p.dataset.go;
      if (heroST) {
        var y = heroST.start + (heroST.end - heroST.start) * [0.06, 0.5, 0.94][i];
        if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
      } else goState(i);
    });
  });

  /* ---------- texts / language ---------- */
  function applyTexts() {
    $$('[data-i18n]').forEach(function (el) { var v = t(el.dataset.i18n); if (v) el.textContent = v; });
    $$('[data-i18n-aria]').forEach(function (el) { var v = t(el.dataset.i18nAria); if (v) el.setAttribute('aria-label', v); });
    $$('[data-i18n-alt]').forEach(function (el) { var v = t(el.dataset.i18nAlt); if (v) el.alt = v; });
    $$('[data-count]').forEach(function (e) { setCount(e, 1); });
    document.title = t('doc_title');
    root.lang = lang;
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    players.forEach(function (p) { p.setLang(); });
  }
  function switchLang(next) {
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    if (stTl) stTl.progress(1).kill();
    unsplitAll(); applyTexts(); splitAll();
    if (MOTION) ScrollTrigger.refresh();
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { switchLang(b.dataset.lang); }); });

  if (lang === 'en') applyTexts();
  root.classList.remove('i18n-pending');
  players.forEach(function (p) { p.setLang(); });

  if (!MOTION) return; /* static mode: reduced motion or no GSAP */

  /* ---------- smooth scroll ---------- */
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var el = id.length > 1 ? $(id) : null;
      if (!el) return;
      e.preventDefault();
      var target = id === '#top' ? 0 : el;
      if (lenis) lenis.scrollTo(target, { duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // split and build motion only after the fonts are in, otherwise line breaks are measured with the fallback font
  var started = false;
  function start() {
  if (started) return; started = true;
  root.classList.remove('is-wait');
  splitAll();

  /* ---------- intro ---------- */
  var intro = gsap.timeline({ delay: .1 });
  intro.from('.hero__bg, .hero__cut', { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0)
    .from('.hero__word', { yPercent: 10, opacity: 0, duration: 1.8, ease: 'power3.out' }, .1)
    .from('.hero__glass', { opacity: 0, duration: 1.2, ease: 'power2.out' }, .35)
    .from('.rail__line', { scaleX: 0, transformOrigin: '0 50%', duration: 1.4, ease: 'power3.inOut' }, .3)
    .from('.pill', { opacity: 0, y: 8, duration: .8, stagger: .08, ease: 'power3.out' }, .9)
    .from(linesOf($('.hero__id')).concat(linesOf(states[0])), { yPercent: 105, duration: 1, stagger: .05, ease: 'power3.out' }, .6)
    .from(rowsParts(states[0]), { y: 16, opacity: 0, duration: .8, stagger: .04, ease: 'power3.out' }, 1)
    .add(function () { countUp($$('[data-count]', states[0])); }, 1.05)
    .from('.top', { opacity: 0, duration: .8 }, .8);

  /* ---------- header color over light sections ---------- */
  var topBar = $('.top');
  ScrollTrigger.create({
    trigger: '#cases', start: 'top 5%', endTrigger: '#contact', end: 'top 5%',
    onToggle: function (s) { topBar.classList.toggle('is-dark', s.isActive); }
  });

  var mm = gsap.matchMedia();

  /* ---------- desktop: pinned hero + growing cases ---------- */
  mm.add(DESK_Q, function () {
    var word = $('.hero__word-in');
    var io2 = gsap.parseEase('power2.inOut');
    // scroll progress -> dot position, with calm stops at 0, .5 and 1
    function dotOf(p) {
      if (p < .14) return 0;
      if (p < .38) return io2((p - .14) / .24) * .5;
      if (p < .62) return .5;
      if (p < .86) return .5 + io2((p - .62) / .24) * .5;
      return 1;
    }
    heroST = ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom bottom',
      onUpdate: function (s) {
        var d = dotOf(s.progress);
        rail.style.setProperty('--p', d.toFixed(4));
        word.style.setProperty('--wx', (-2 - d * 6).toFixed(3) + 'vw');
        var i = d < .25 ? 0 : d < .75 ? 1 : 2;
        if (i !== cur) goState(i);
      }
    });

    // calm exit: hero texts fade as the hero scrolls away, so nothing slides under the header
    gsap.to('.hero__panel, .hero__id, .rail', {
      opacity: 0, y: -40, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'bottom 98%', end: 'bottom 55%', scrub: true }
    });

    $$('.case').forEach(function (c) {
      var box = $('.media__box', c), meta = $('.case__meta', c);
      var extras = $$('.vbar, .media__note', c);
      var player = players.filter(function (p) { return c.contains(p.fig); })[0];
      gsap.set(box, { scale: .58, y: '5vh' });
      gsap.set(extras, { opacity: 0 });
      gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 75%', end: 'top -30%', scrub: .6 } })
        .to(box, { scale: 1, y: 0, ease: 'none', duration: 1 }, 0)
        .to(extras, { opacity: 1, ease: 'none', duration: .2 }, .8);

      // text: lines come in once, numbers count up
      var no = $('.case__no', c), rest = rowsParts(meta).concat($$('.case__stack', c));
      gsap.set(no, { opacity: 0, y: 20 });
      gsap.set(linesOf(meta), { yPercent: 105 });
      gsap.set(rest, { opacity: 0, y: 14 });
      ScrollTrigger.create({
        trigger: c, start: 'top 40%', once: true,
        onEnter: function () {
          gsap.to(no, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' });
          gsap.to(linesOf(meta), { yPercent: 0, duration: .95, stagger: .05, ease: 'power3.out', delay: .1 });
          gsap.to(rest, { opacity: 1, y: 0, duration: .8, stagger: .04, ease: 'power3.out', delay: .35 });
          countUp($$('[data-count]', meta), .45);
        }
      });
      if (player) {
        ScrollTrigger.create({
          trigger: c, start: 'top 20%', end: 'bottom 80%',
          onToggle: function (s) { player.want(s.isActive); }
        });
      }
    });

    return function () {
      heroST = null;
      rail.style.setProperty('--p', String(cur / 2)); word.style.removeProperty('--wx');
      players.forEach(function (p) { p.want(false); });
      gsap.set('.hero__panel, .hero__id, .rail', { clearProps: 'opacity,transform' });
    };
  });

  /* ---------- narrow: light reveals ---------- */
  mm.add(NARROW_Q, function () {
    rail.style.setProperty('--p', String(cur / 2));
    $$('.case').forEach(function (c) {
      gsap.from($$('.case__no, .case__meta .sl, .row, .case__stack, .media', c), {
        y: 24, opacity: 0, duration: .9, stagger: .04, ease: 'power3.out',
        scrollTrigger: { trigger: c, start: 'top 75%', once: true }
      });
    });
  });

  // re-split lines when the width changes (text columns are in vw)
  var lastW = window.innerWidth, rT = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      if (stTl) stTl.progress(1).kill();
      unsplitAll(); splitAll();
      ScrollTrigger.refresh();
    }, 250);
  });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
  root.classList.add('is-wait');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  setTimeout(start, 1500);
})();
