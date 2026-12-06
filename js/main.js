(function () {
  'use strict';

  var doc = document.documentElement;
  var DICT = window.I18N || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var coarse = window.matchMedia('(pointer: coarse)');
  var motion = !reduce.matches;
  var lang = doc.lang === 'en' ? 'en' : 'ru';

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return (DICT[lang] && DICT[lang][key]) || (DICT.ru && DICT.ru[key]) || ''; }

  /* ---------- numbers ---------- */
  var counters = $$('[data-count]');
  function fmt(n) { return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(n); }
  function label(el, n) {
    var num = fmt(n).replace(/[   ]/g, '<span class="gs"></span>').replace(/,/g, '<span class="cm">,</span>');
    return (el.dataset.prefix || '') + num + (el.dataset.suffix || '');
  }
  counters.forEach(function (el) {
    var ghost = document.createElement('span');
    var live = document.createElement('span');
    ghost.className = 'cnt__ghost'; ghost.setAttribute('aria-hidden', 'true');
    live.className = 'cnt__live';
    el.textContent = '';
    var box = document.createElement('span');
    box.className = 'cnt';
    box.appendChild(ghost); box.appendChild(live);
    el.appendChild(box);
    el._ghost = ghost; el._live = live; el._done = !motion;
    ghost.innerHTML = label(el, +el.dataset.count);
    live.innerHTML = motion ? label(el, 0) : label(el, +el.dataset.count);
    el.setAttribute('aria-label', (el.dataset.prefix || '') + fmt(+el.dataset.count) + (el.dataset.suffix || ''));
  });
  function runCounter(el) {
    if (el._done) return;
    el._done = true;
    var end = +el.dataset.count, t0 = performance.now(), dur = end > 100 ? 1600 : 1100;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el._live.innerHTML = label(el, Math.round(end * e));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- language ---------- */
  function applyLang(next, save) {
    lang = next === 'en' ? 'en' : 'ru';
    doc.lang = lang;
    $$('[data-i18n]').forEach(function (el) { var v = t(el.dataset.i18n); if (v) el.textContent = v; });
    $$('[data-i18n-aria]').forEach(function (el) { var v = t(el.dataset.i18nAria); if (v) el.setAttribute('aria-label', v); });
    $$('[data-i18n-alt]').forEach(function (el) { var v = t(el.dataset.i18nAlt); if (v) el.alt = v; });
    document.title = t('doc_title');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.content = t('doc_desc');
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    $$('[data-cv]').forEach(function (a) {
      a.href = 'assets/cv/sigunkov-cv-' + lang + '.pdf';
      a.setAttribute('download', 'Sigunkov_CV_' + lang.toUpperCase() + '.pdf');
    });
    counters.forEach(function (el) {
      var end = +el.dataset.count;
      el._ghost.innerHTML = label(el, end);
      el.setAttribute('aria-label', (el.dataset.prefix || '') + fmt(end) + (el.dataset.suffix || ''));
      if (el._done) el._live.innerHTML = label(el, end);
    });
    players.forEach(function (p) { p.setLang(lang); });
    tick();
    if (save) { try { localStorage.setItem('lang', lang); } catch (e) {} }
    doc.classList.remove('i18n-pending');
  }

  $$('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.lang !== lang) applyLang(b.dataset.lang, true); });
  });

  /* ---------- clock UTC+7 ---------- */
  var clockEl = document.getElementById('clock');
  function tick() {
    if (!clockEl) return;
    try {
      var s = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' }).format(new Date());
      clockEl.textContent = s;
      clockEl.parentNode.hidden = false;
    } catch (e) {}
  }
  setInterval(tick, 20000);

  /* ---------- video players ---------- */
  function fmtTime(s) {
    if (!isFinite(s)) return '0:00';
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  var players = $$('.player').map(function (fig) {
    var video = fig.querySelector('video');
    var screen = fig.querySelector('.player__screen');
    var btn = fig.querySelector('.pbtn--play');
    var fsBtn = fig.querySelector('.pbtn--fs');
    var cur = fig.querySelector('.tc__cur');
    var durEl = fig.querySelector('.tc__dur');
    var fill = fig.querySelector('.track__fill');
    var big = document.createElement('button');
    big.type = 'button'; big.className = 'player__big';
    big.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z"/></svg>';
    screen.appendChild(big);

    var state = { userPaused: false, visible: false, raf: 0, lang: null };

    function srcFor(l) { return video.getAttribute('data-src-' + l); }
    function ensureSrc() {
      if (video.getAttribute('src')) return;
      video.preload = 'metadata';
      video.src = srcFor(lang);
      state.lang = lang;
    }
    function setAria() {
      var k = video.paused ? 'play' : 'pause';
      btn.setAttribute('aria-label', t(k));
      big.setAttribute('aria-label', t('play'));
    }
    function frame() {
      var d = video.duration;
      if (d) fill.style.setProperty('--p', (video.currentTime / d).toFixed(4));
      cur.textContent = fmtTime(video.currentTime);
      if (!video.paused) state.raf = requestAnimationFrame(frame);
    }
    function play() {
      ensureSrc();
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    function toggle() {
      if (video.paused) { state.userPaused = false; play(); }
      else { state.userPaused = true; video.pause(); }
    }

    video.addEventListener('play', function () { fig.classList.add('is-playing'); setAria(); cancelAnimationFrame(state.raf); frame(); });
    video.addEventListener('pause', function () { fig.classList.remove('is-playing'); setAria(); cancelAnimationFrame(state.raf); frame(); });
    video.addEventListener('loadedmetadata', function () { durEl.textContent = fmtTime(video.duration); frame(); });
    video.addEventListener('timeupdate', function () { if (video.paused) frame(); });

    screen.addEventListener('click', function (e) { if (e.target === big || big.contains(e.target)) return; toggle(); });
    big.addEventListener('click', toggle);
    btn.addEventListener('click', toggle);
    fsBtn.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      ensureSrc();
      if (fig.requestFullscreen) fig.requestFullscreen().catch(function () {});
      else if (fig.webkitRequestFullscreen) fig.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) { play(); video.webkitEnterFullscreen(); }
    });

    setAria();

    return {
      fig: fig, video: video, state: state, ensureSrc: ensureSrc, play: play,
      setLang: function (l) {
        var poster = video.getAttribute('data-poster-' + l);
        if (poster) video.poster = poster;
        setAria();
        if (!video.getAttribute('src') || state.lang === l) return;
        var wasPlaying = !video.paused;
        video.src = srcFor(l);
        state.lang = l;
        video.load();
        fill.style.setProperty('--p', 0);
        cur.textContent = '0:00';
        if (wasPlaying) play();
      },
      onView: function (ratio) {
        state.visible = ratio >= 0.5;
        if (state.visible) {
          if (motion && !state.userPaused && video.paused) play();
        } else if (ratio < 0.2 && !video.paused && !(document.fullscreenElement === fig)) {
          video.pause();
        }
      }
    };
  });

  if ('IntersectionObserver' in window) {
    var lazyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var p = players.filter(function (x) { return x.fig === e.target; })[0];
        if (p) p.ensureSrc();
        lazyIO.unobserve(e.target);
      });
    }, { rootMargin: '400px 0px' });
    var viewIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var p = players.filter(function (x) { return x.fig === e.target; })[0];
        if (p) p.onView(e.isIntersecting ? e.intersectionRatio : 0);
      });
    }, { threshold: [0, 0.2, 0.5, 0.8] });
    players.forEach(function (p) { lazyIO.observe(p.fig); viewIO.observe(p.fig); });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) players.forEach(function (p) { if (!p.video.paused) p.video.pause(); });
  });

  /* ---------- reveal + counters ---------- */
  var rv = $$('.rv');
  if (motion && 'IntersectionObserver' in window) {
    var groups = new Map();
    rv.forEach(function (el) {
      var parent = el.parentElement;
      var i = groups.get(parent) || 0;
      groups.set(parent, i + 1);
      var step = parent.classList.contains('chips') ? 40 : 70;
      el.style.setProperty('--d', Math.min(i, 10) * step + 'ms');
    });
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { revealIO.observe(el); });

    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        setTimeout(function () { runCounter(el); }, 200);
        countIO.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countIO.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
    counters.forEach(function (el) { el._done = true; el._live.innerHTML = label(el, +el.dataset.count); });
  }

  /* ---------- scroll: lenis, bar, parallax ---------- */
  var bar = document.querySelector('.bar');
  var par = motion ? $$('[data-parallax]') : [];
  var lenis = null;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    bar.classList.toggle('is-scrolled', y > 8);
    if (par.length && y < 900) {
      par.forEach(function (el) {
        el.style.transform = 'translate3d(0,' + (y * parseFloat(el.dataset.parallax)).toFixed(1) + 'px,0)';
      });
    }
  }

  if (motion && !coarse.matches && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', onScroll);
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());
  } else {
    window.addEventListener('scroll', function () { requestAnimationFrame(onScroll); }, { passive: true });
  }
  onScroll();

  function barOffset() { return -(bar.offsetHeight + 24); }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#top' ? document.body : document.querySelector(id);
      if (!target) return;
      if (lenis) {
        e.preventDefault();
        lenis.scrollTo(id === '#top' ? 0 : target, { offset: barOffset(), duration: 1.2 });
        history.replaceState(null, '', id);
      }
    });
  });

  reduce.addEventListener && reduce.addEventListener('change', function () { location.reload(); });

  /* ---------- go ---------- */
  applyLang(lang, false);
})();
