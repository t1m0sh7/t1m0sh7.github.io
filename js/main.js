/* v3.1. Free scroll (no snapping, no holds), one smoothing layer, transform/opacity only.
   Smoothing: Lenis (lerp .1) does all of it; ScrollTrigger values use scrub: true, so nothing lags twice.
   GSAP 3.15 + ScrollTrigger, Lenis 1.3. Without motion everything is static and usable. */
(function () {
  'use strict';
  var DICT = window.I18N || {};
  var root = document.documentElement;
  var lang = root.lang === 'en' ? 'en' : 'ru';
  var MOTION = root.classList.contains('motion') && !!window.gsap && !!window.ScrollTrigger;
  var DESK_Q = '(min-width: 900px) and (min-aspect-ratio: 1/1)';
  var NARROW_Q = '(max-width: 899px), (max-aspect-ratio: 1/1)';
  if (MOTION) gsap.registerPlugin(ScrollTrigger);

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function t(k) { return (DICT[lang] && DICT[lang][k]) || (DICT.ru && DICT.ru[k]) || ''; }
  function isDesk() { return window.matchMedia(DESK_Q).matches; }

  /* ---------- counters: short, once per number ---------- */
  var counted = new WeakSet();
  function fmt(n) { return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(n).replace(/ /g, ' '); }
  function setCount(el, k) {
    var n = Math.round(+el.dataset.count * k);
    el.textContent = (el.dataset.prefix || '') + fmt(n) + (el.dataset.suffix || '');
  }
  function countUp(scope, delay) {
    var els = $$('[data-count]', scope).filter(function (e) { return !counted.has(e); });
    if (!els.length) return;
    els.forEach(function (e) { counted.add(e); });
    if (!MOTION) return;
    var o = { k: 0 };
    els.forEach(function (e) { setCount(e, 0); });
    gsap.to(o, { k: 1, duration: .9, delay: delay || 0, ease: 'power3.out', onUpdate: function () { els.forEach(function (e) { setCount(e, o.k); }); } });
  }
  $$('[data-count]').forEach(function (e) { setCount(e, 1); });

  /* ---------- video players: only the active one plays ---------- */
  function fmtTime(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  var players = $$('[data-video]').map(function (fig) {
    var video = $('video', fig), pp = $('.vbar__pp', fig), fs = $('.vbar__fs', fig), line = $('.vbar__line', fig);
    var fill = $('.vbar__fill', fig), dotw = $('.vbar__dotw', fig);
    var cur = $('.vbar__cur', fig), dur = $('.vbar__dur', fig);
    var st = { want: false, raf: 0, srcLang: null, near: false, lastSec: -1 };
    var posterImg = $('.media__poster', fig);
    // poster as an async-decoded <img> over the video: decoding never blocks a scroll frame
    function poster() { posterImg.src = video.dataset['poster' + (lang === 'en' ? 'En' : 'Ru')]; }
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
      fill.style.transform = 'scaleX(' + k.toFixed(4) + ')';
      dotw.style.transform = 'translateX(' + (k * 100).toFixed(2) + '%)';
      var sec = Math.floor(video.currentTime);
      if (sec !== st.lastSec) { st.lastSec = sec; cur.textContent = fmtTime(sec); line.setAttribute('aria-valuenow', Math.round(k * 100)); }
    }
    function loop() { draw(); st.raf = requestAnimationFrame(loop); }
    function label() { pp.setAttribute('aria-label', t(video.paused ? 'play' : 'pause')); }
    video.addEventListener('play', function () {
      players.forEach(function (o) { if (o.video !== video) o.pause(); });
      fig.classList.add('is-playing'); label(); cancelAnimationFrame(st.raf); loop();
    });
    video.addEventListener('playing', function () { fig.classList.add('has-played'); });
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
      fig: fig, video: video, pause: pause,
      near: function () { if (st.near) return; st.near = true; poster(); ensureSrc(); },
      want: function (on) { if (on) { st.want = true; play(); } else if (st.want) { st.want = false; pause(); } },
      setLang: function () { if (st.near) { poster(); ensureSrc(); } label(); }
    };
  });
  function playerIn(el) { return players.filter(function (p) { return el.contains(p.fig); })[0]; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) players.forEach(function (p) { p.pause(); }); });
  // posters and sources load only when a case gets close (below the fold stays idle)
  if ('IntersectionObserver' in window) {
    var nearIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var p = playerIn(e.target); if (p) p.near(); nearIO.unobserve(e.target); } });
    }, { rootMargin: '120% 0px' });
    players.forEach(function (p) { nearIO.observe(p.fig); });
  } else players.forEach(function (p) { p.near(); });
  // phones: autoplay when the video is mostly in view (only with motion). Desktop is driven by the case triggers.
  if (MOTION && 'IntersectionObserver' in window) {
    var playIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var p = playerIn(e.target); if (p && !isDesk()) p.want(e.intersectionRatio > 0.55); });
    }, { threshold: [0, 0.55, 1] });
    players.forEach(function (p) { playIO.observe(p.fig); });
  }

  /* ---------- hero states: soft crossfade ---------- */
  var states = $$('.state'), pills = $$('.pill'), cur = 0;
  var railFill = $('.rail__fill'), railDot = $('.rail__dotw');
  var lenis = null, heroST = null;
  function parts(s) { return $$('.state__label, .state__title, .state__p, .row', s); }
  function setRail(p) {
    if (MOTION) { gsap.set(railFill, { scaleX: p }); gsap.set(railDot, { xPercent: p * 100 }); }
    else { railFill.style.transform = 'scaleX(' + p + ')'; railDot.style.transform = 'translateX(' + p * 100 + '%)'; }
  }
  function setPills(i) {
    pills.forEach(function (p, k) { p.classList.toggle('is-on', k === i); p.setAttribute('aria-selected', String(k === i)); });
  }
  function goState(i) {
    if (i === cur) return;
    var from = states[cur], to = states[i];
    cur = i; setPills(i);
    if (!heroST) setRail(i / 2);
    if (!MOTION) { states.forEach(function (s, k) { s.classList.toggle('is-on', k === i); }); return; }
    gsap.killTweensOf(parts(from).concat(parts(to)));
    to.classList.add('is-on');
    gsap.to(parts(from), { opacity: 0, y: -12, duration: .45, ease: 'power2.out', stagger: .03, overwrite: true,
      onComplete: function () { if (states[cur] !== from) from.classList.remove('is-on'); } });
    gsap.fromTo(parts(to), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .75, ease: 'power3.out', stagger: .05, delay: .15, overwrite: true });
    countUp(to, .3);
  }
  function easeIO(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      var i = +p.dataset.go;
      if (heroST) {
        var y = heroST.start + (heroST.end - heroST.start) * [0.04, 0.5, 0.96][i];
        if (lenis) lenis.scrollTo(y, { duration: 1.2, easing: easeIO }); else window.scrollTo({ top: y, behavior: 'smooth' });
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
    // a shared link like /?lang=en#kern keeps working after a manual switch
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang); history.replaceState(history.state, '', u.href); }
    } catch (e) {}
    applyTexts();
    if (MOTION) ScrollTrigger.refresh();
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { switchLang(b.dataset.lang); }); });

  if (lang === 'en') applyTexts();
  root.classList.remove('i18n-pending');
  players.forEach(function (p) { p.setLang(); });

  if (!MOTION) { $$('[data-count]').forEach(function (e) { counted.add(e); }); return; }

  /* ---------- hero steps (desktop): one gesture = one state, no empty scroll between states ----------
     Wheel, trackpad, swipe and keys inside the pinned hero go to the next/previous state with a short glide.
     The rest of that gesture (trackpad inertia, fast wheel spin) is swallowed, so it never skips a state
     and never carries on into the cases. Down from the last state and up from the first one scroll as usual. */
  // lock = glide time; time based on purpose: a glide cut short by a pill or a link never leaves the hero stuck
  var STEP_P = [0, .5, 1], STEP_MS = 780;
  var step = { on: false, until: 0, lastT: 0, lastAbs: 0, took: false, touch: 0 };
  function heroZone(dir) {
    if (!step.on || !heroST || !lenis) return null;
    var a = heroST.start, b = heroST.end, y = lenis.targetScroll;
    // coming back up from the cases: the first up gesture lands on the last state
    if (y < a - 2 || y > b + (dir < 0 ? window.innerHeight * .6 : 2)) return null;
    return { a: a, b: b, y: y };
  }
  function stepTarget(z, dir) {
    var at = function (i) { return z.a + (z.b - z.a) * STEP_P[i]; };
    var p = (z.y - z.a) / (z.b - z.a), i = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;  // same thresholds as the states
    if (dir > 0) return i < 2 ? at(i + 1) : null;
    if (z.y > z.b + 2) return at(2);
    return i > 0 ? at(i - 1) : null;
  }
  function stepGo(y) {
    step.until = performance.now() + STEP_MS; step.took = true;
    lenis.scrollTo(y, { duration: .75, easing: easeIO, force: true });
  }
  // true = the hero used the input, so neither Lenis nor the browser scrolls
  function heroIntent(dir, fresh) {
    var z = heroZone(dir);
    if (!z) return false;
    if (performance.now() < step.until) return true;
    if (!fresh && step.took) return true;      // tail of the gesture that already made a step
    var y = stepTarget(z, dir);
    if (y === null) return false;              // edge: let it scroll on
    stepGo(y);
    return true;
  }
  function heroWheel(d) {
    var e = d.event;
    if (!step.on || e.ctrlKey) return true;
    if (e.type === 'wheel') {
      if (Math.abs(d.deltaX) > Math.abs(d.deltaY) || !d.deltaY) return true;
      var now = performance.now(), abs = Math.abs(d.deltaY);
      // a new gesture: a pause in the wheel stream, or a clear new push on top of trackpad inertia
      var fresh = now - step.lastT > 160 || abs > step.lastAbs * 1.6 + 4;
      step.lastT = now; step.lastAbs = abs;
      if (fresh) step.took = false;
      if (heroIntent(d.deltaY > 0 ? 1 : -1, fresh)) { if (e.cancelable) e.preventDefault(); return false; }
      return true;
    }
    if (e.type === 'touchstart') { step.touch = 0; step.took = false; return true; }
    if (e.type === 'touchmove') {
      if (step.touch === 2) return true;       // this swipe scrolls normally
      if (step.touch === 1) { if (e.cancelable) e.preventDefault(); return false; }
      if (Math.abs(d.deltaY) < 2) return true;
      if (heroIntent(d.deltaY > 0 ? 1 : -1, true)) { step.touch = 1; if (e.cancelable) e.preventDefault(); return false; }
      step.touch = 2; return true;
    }
    if (e.type === 'touchend' && step.touch === 1) return false;
    return true;
  }
  window.addEventListener('keydown', function (e) {
    if (!step.on || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key, dir = 0;
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) dir = 1;
    else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) dir = -1;
    if (!dir) return;
    var tg = e.target, tag = tg && tg.tagName;
    if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (k === ' ' && /^(BUTTON|A)$/.test(tag)))) return;
    step.took = false;
    if (heroIntent(dir, true)) e.preventDefault();
  });

  /* ---------- smooth scroll: the only smoothing layer ---------- */
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1, virtualScroll: heroWheel });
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
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : el, { duration: 1.4, easing: easeIO }); else el.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- intro: soft fade and rise ---------- */
  // only rendered words: on phones the glass copy is display:none, and GSAP measuring it
  // briefly re-parents it, which clamps the page scroll (broke deep links like /#kern)
  var words0 = $$('.hero__word, .glass__word').filter(function (w) { return w.offsetParent !== null; });
  gsap.timeline({ delay: .1, defaults: { ease: 'power3.out' } })
    .from('.hero__bg, .hero__cut', { opacity: 0, duration: 1.2, ease: 'power2.out' }, 0)
    .from(words0, { opacity: 0, y: 30, duration: 1.4 }, .1)
    .from('.glass__img', { opacity: 0, duration: 1, ease: 'power2.out' }, .3)
    .from(railFill.parentNode, { opacity: 0, duration: .9, ease: 'power2.out' }, .4)
    .from('.hero__name, .hero__role', { opacity: 0, y: 16, duration: .9, stagger: .08 }, .5)
    .from(parts(states[0]), { opacity: 0, y: 16, duration: .8, stagger: .05 }, .65)
    .from('.pill', { opacity: 0, y: 8, duration: .7, stagger: .06 }, .8)
    .from('.top', { opacity: 0, duration: .8, ease: 'power2.out' }, .8)
    .add(function () { countUp(states[0]); }, .9);

  /* ---------- header color over light sections ---------- */
  var topBar = $('.top');
  ScrollTrigger.create({
    trigger: '#cases', start: 'top 5%', endTrigger: '#contact', end: 'top 5%',
    onToggle: function (s) { topBar.classList.toggle('is-dark', s.isActive); }
  });

  var mm = gsap.matchMedia();

  /* ---------- desktop ---------- */
  mm.add(DESK_Q, function () {
    var words = $$('.hero__word-in, .glass__word-in');
    // hero: free scroll, the dot follows progress 1:1, the state switches at thresholds
    step.on = !!lenis;
    heroST = ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom bottom',
      onUpdate: function (s) {
        var p = s.progress;
        setRail(p);
        var i = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
        if (i !== cur) goState(i);
      }
    });
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', toggleClass: 'is-anim' });
    // big letters: small transform-only parallax
    gsap.fromTo(words, { x: 0 }, { x: function () { return -window.innerWidth * .05; }, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    // hero texts fade as the hero leaves, so nothing slides under the header
    gsap.to('.hero__panel, .hero__id, .rail', { opacity: 0, y: -30, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'bottom 98%', end: 'bottom 55%', scrub: true } });

    $$('.case').forEach(function (c) {
      var box = $('.media__box', c), meta = $('.case__meta', c);
      var extras = $$('.vbar, .media__note', c);
      var player = playerIn(c);
      // will-change only while the case is on screen
      ScrollTrigger.create({ trigger: c, start: 'top bottom', end: 'bottom top', toggleClass: 'is-anim' });
      // video grows from a card while the case scrolls in (transform only), then keeps a slow drift: never stands still
      gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 90%', end: 'bottom bottom', scrub: true } })
        .fromTo(box, { scale: .62, y: '6vh' }, { scale: 1, y: 0, ease: 'power2.out', duration: .6 }, 0)
        .fromTo(extras, { opacity: 0 }, { opacity: 1, ease: 'power1.inOut', duration: .15 }, .45)
        .fromTo(box.parentNode, { y: 0 }, { y: '-2.5vh', ease: 'none', duration: .4 }, .6)
        .fromTo(meta, { y: '3vh' }, { y: '-2vh', ease: 'none', duration: 1 }, 0);

      // text: soft rise once, numbers count once
      var items = $$('.case__no, .case__k, .case__t, .case__p, .row, .case__stack', meta);
      gsap.set(items, { opacity: 0, y: 18 });
      ScrollTrigger.create({
        trigger: c, start: 'top 55%', once: true,
        onEnter: function () {
          gsap.to(items, { opacity: 1, y: 0, duration: .8, stagger: .06, ease: 'power3.out' });
          countUp(meta, .35);
        }
      });
      if (player) {
        ScrollTrigger.create({ trigger: c, start: 'top 25%', end: 'bottom 75%', onToggle: function (s) { player.want(s.isActive); } });
      }
    });

    return function () {
      heroST = null; step.on = false;
      setRail(cur / 2);
      players.forEach(function (p) { p.want(false); });
    };
  });

  /* ---------- narrow: light reveals ---------- */
  mm.add(NARROW_Q, function () {
    setRail(cur / 2);
    $$('.case').forEach(function (c) {
      gsap.from($$('.case__no, .case__k, .case__t, .case__p, .row, .case__stack, .media', c), {
        y: 20, opacity: 0, duration: .8, stagger: .05, ease: 'power3.out',
        scrollTrigger: { trigger: c, start: 'top 80%', once: true, onEnter: function () { countUp(c, .3); } }
      });
    });
  });

  /* ---------- deep links: /#clinic-bot, /?lang=en#kern ----------
     Jump only after ScrollTrigger has measured the final layout (load + fonts), else the position drifts.
     Desktop: stop where the video has finished growing and the case trigger plays it.
     Phones: case top, moved down only as much as needed to show the whole video. */
  function hashTarget() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id || id === 'top') return null;
    var el = document.getElementById(id);
    return el && el.closest('main') ? el : null;
  }
  function caseY(el) {
    var vh = window.innerHeight, top = el.getBoundingClientRect().top + window.scrollY;
    if (!el.classList.contains('case')) return top;
    if (isDesk()) {
      var h = el.offsetHeight, start = top - vh * .9, end = top + h - vh;
      return Math.min(end, start + (end - start) * .6 + vh * .05);
    }
    var fig = $('.media', el), y = top;
    if (fig) {
      var r = fig.getBoundingClientRect(), fTop = r.top + window.scrollY, fBot = r.bottom + window.scrollY;
      if (fBot - y > vh) y = Math.min(fTop - 64, fBot - vh + 24);
    }
    return Math.max(0, y);
  }
  function goHash(smooth) {
    var el = hashTarget();
    if (!el) return;
    if (lenis) lenis.resize(); // its cached scroll limit can be older than the final layout
    var y = caseY(el);
    if (lenis) lenis.scrollTo(y, smooth ? { duration: 1.4, easing: easeIO } : { immediate: true, force: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
  }
  var userMoved = false;
  if (hashTarget()) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { userMoved = true; }, { once: true, passive: true });
    });
  }
  window.addEventListener('hashchange', function () { goHash(true); });

  window.addEventListener('load', function () {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(function () {
      ScrollTrigger.refresh();
      if (hashTarget() && !userMoved) requestAnimationFrame(function () { goHash(false); });
    });
  });
})();
