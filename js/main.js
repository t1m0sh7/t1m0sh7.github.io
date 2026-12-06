/* Portfolio v2: motion.
   GSAP 3 + ScrollTrigger + SplitText, Lenis for smooth scroll. All local files in js/vendor.
   Modes: "desk" (>= 900px, motion): pinned case scenes; "mob" (< 900px, motion): light reveals;
   "static" (prefers-reduced-motion or no GSAP): no animation at all, full content visible. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var DICT = window.I18N || {};
  var gsap = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  var motion = !reduceMQ.matches && !!(gsap && ST && Split);
  if (!motion) doc.classList.remove('motion');
  var lang = doc.lang === 'en' ? 'en' : 'ru';
  var mode = 'static';
  var lenis = null;
  var seen = new WeakSet();

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function t(k) { return (DICT[lang] && DICT[lang][k]) || (DICT.ru && DICT.ru[k]) || ''; }
  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }

  if (motion) {
    gsap.registerPlugin(ST, Split);
    ST.config({ ignoreMobileResize: true });
  }

  /* ---------------- scramble ---------------- */
  var POOL_MONO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*+<>';
  function pool(el) {
    var cs = getComputedStyle(el);
    if (/Mono/.test(cs.fontFamily)) return POOL_MONO;
    return lang === 'ru' ? 'абвгдеиклмнопрстуэя' : 'abcdeghiklmnopqrstuvxyz';
  }
  function scramble(el, to, opt) {
    opt = opt || {};
    if (el._scr) cancelAnimationFrame(el._scr);
    var P = pool(el);
    var len = to.length;
    var dur = opt.dur || Math.min(900, 380 + len * 10);
    var t0 = performance.now();
    var last = 0, out = '';
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      if (now - last > 40 || p === 1) {
        last = now;
        var rev = Math.floor(p * p * len);
        out = '';
        for (var i = 0; i < len; i++) {
          var ch = to.charAt(i);
          out += (i < rev || ch === ' ' || ch === ' ') ? ch : P.charAt((Math.random() * P.length) | 0);
        }
        el.textContent = out;
      }
      if (p < 1) el._scr = requestAnimationFrame(step);
      else { el.textContent = to; el._scr = 0; }
    }
    el._scr = requestAnimationFrame(step);
  }

  /* ---------------- counters ---------------- */
  var counters = $$('[data-count]');
  function fmt(n) { return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(n); }
  function label(el, n) {
    var num = fmt(n).replace(/[\s  ]/g, '<span class="gs"></span>');
    return (el.dataset.prefix || '') + num + (el.dataset.suffix || '');
  }
  counters.forEach(function (el) {
    var box = document.createElement('span');
    var ghost = document.createElement('span');
    var live = document.createElement('span');
    box.className = 'cnt'; ghost.className = 'cnt__ghost'; live.className = 'cnt__live';
    ghost.setAttribute('aria-hidden', 'true');
    el.textContent = '';
    box.appendChild(ghost); box.appendChild(live); el.appendChild(box);
    el._ghost = ghost; el._live = live; el._k = -1;
  });
  function setCount(el, k) {
    k = Math.max(0, Math.min(1, k));
    var v = Math.round(+el.dataset.count * k);
    if (v === el._k) return;
    el._k = v;
    el._live.innerHTML = label(el, v);
  }
  function relabelCounters() {
    counters.forEach(function (el) {
      var end = +el.dataset.count;
      el._ghost.innerHTML = label(el, end);
      el.setAttribute('aria-label', (el.dataset.prefix || '') + fmt(end) + (el.dataset.suffix || ''));
      var v = el._k < 0 ? end : el._k;
      el._k = -1;
      setCount(el, end ? v / end : 1);
    });
  }

  /* ---------------- clock UTC+7 ---------------- */
  var clockEl = document.getElementById('clock');
  function tick() {
    if (!clockEl) return;
    try {
      clockEl.textContent = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' }).format(new Date());
      clockEl.parentNode.hidden = false;
    } catch (e) {}
  }
  setInterval(tick, 20000);

  /* ---------------- video players ---------------- */
  function fmtTime(s) {
    if (!isFinite(s)) return '0:00';
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  var players = $$('[data-video]').map(function (fig) {
    var scene = fig.closest('.scene');
    var clip = $('.scene__clip', fig);
    var video = $('video', fig);
    var ctrl = $('.ctrl', scene);
    var btn = $('.pbtn--play', ctrl);
    var fsBtn = $('.pbtn--fs', ctrl);
    var cur = $('.tc__cur', ctrl);
    var durEl = $('.tc__dur', ctrl);
    var fill = $('.track__fill', ctrl);
    var big = document.createElement('button');
    big.type = 'button'; big.className = 'pbig';
    big.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z"/></svg>';
    clip.appendChild(big);
    var st = { userPaused: false, want: false, lang: null, raf: 0 };

    function ensureSrc() {
      if (video.getAttribute('src')) return;
      video.preload = 'auto';
      video.src = video.getAttribute('data-src-' + lang);
      st.lang = lang;
    }
    function play() { ensureSrc(); var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    function pause() { if (!video.paused) video.pause(); }
    function toggle() {
      if (video.paused) { st.userPaused = false; play(); }
      else { st.userPaused = true; pause(); }
    }
    function setAria() {
      btn.setAttribute('aria-label', t(video.paused ? 'play' : 'pause'));
      big.setAttribute('aria-label', t('play'));
    }
    function frame() {
      var d = video.duration;
      if (d) fill.style.setProperty('--p', (video.currentTime / d).toFixed(4));
      cur.textContent = fmtTime(video.currentTime);
      if (!video.paused) st.raf = requestAnimationFrame(frame);
    }
    video.addEventListener('play', function () { scene.classList.add('is-playing'); setAria(); cancelAnimationFrame(st.raf); frame(); });
    video.addEventListener('pause', function () { scene.classList.remove('is-playing'); setAria(); cancelAnimationFrame(st.raf); frame(); });
    video.addEventListener('loadedmetadata', function () { durEl.textContent = fmtTime(video.duration); frame(); });
    clip.addEventListener('click', toggle);
    btn.addEventListener('click', toggle);
    fsBtn.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      st.userPaused = false;
      play();
      if (fig.requestFullscreen) fig.requestFullscreen().catch(function () {});
      else if (fig.webkitRequestFullscreen) fig.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    });
    setAria();

    return {
      fig: fig, clip: clip, video: video, scene: scene, ensureSrc: ensureSrc, setAria: setAria,
      want: function (on) {
        if (on === st.want) return;
        st.want = on;
        if (on) { if (!st.userPaused) play(); }
        else if (document.fullscreenElement !== fig) pause();
      },
      reset: function () { st.want = false; },
      setLang: function (l) {
        var poster = video.getAttribute('data-poster-' + l);
        if (poster) video.poster = poster;
        setAria();
        if (!video.getAttribute('src') || st.lang === l) return;
        var wasPlaying = !video.paused;
        video.src = video.getAttribute('data-src-' + l);
        st.lang = l;
        video.load();
        fill.style.setProperty('--p', 0);
        cur.textContent = '0:00';
        if (wasPlaying) play();
      }
    };
  });
  function playerOf(fig) { return players.filter(function (p) { return p.fig === fig; })[0]; }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) players.forEach(function (p) { if (!p.video.paused) p.video.pause(); });
  });

  /* ---------------- language ---------------- */
  function applyAttrs() {
    doc.lang = lang;
    $$('[data-i18n-aria]').forEach(function (el) { var v = t(el.dataset.i18nAria); if (v) el.setAttribute('aria-label', v); });
    $$('[data-i18n-alt]').forEach(function (el) { var v = t(el.dataset.i18nAlt); if (v) el.alt = v; });
    document.title = t('doc_title');
    var md = $('meta[name="description"]');
    if (md) md.content = t('doc_desc');
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    $$('[data-cv]').forEach(function (a) {
      a.href = 'assets/cv/sigunkov-cv-' + lang + '.pdf';
      a.setAttribute('download', 'Sigunkov_CV_' + lang.toUpperCase() + '.pdf');
    });
    relabelCounters();
    players.forEach(function (p) { p.setLang(lang); });
    tick();
  }
  function applyTextsNow() {
    $$('[data-i18n]').forEach(function (el) { var v = t(el.dataset.i18n); if (v && el.textContent !== v) el.textContent = v; });
  }

  function switchLang(next) {
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    var queue = [];
    $$('[data-i18n]').forEach(function (el) {
      var v = t(el.dataset.i18n);
      if (!v || el.textContent === v) return;
      if (motion && el.hasAttribute('data-split')) return; // re-split in rebuild()
      if (motion && !el.children.length && v.length < 220 && inView(el)) queue.push([el, v]);
      else el.textContent = v;
    });
    applyAttrs();
    if (motion) {
      rebuild();
      $$('[data-split="lines"]').forEach(function (el) {
        if (!inView(el)) return;
        $$('.split-line', el).forEach(function (line) {
          if (!line.children.length) scramble(line, line.textContent, { dur: 700 });
        });
      });
    }
    queue.forEach(function (q) { scramble(q[0], q[1]); });
  }
  $$('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { switchLang(b.dataset.lang); });
  });

  /* ---------------- static fallback ---------------- */
  function staticMode() {
    mode = 'static';
    counters.forEach(function (el) { setCount(el, 1); });
    var pl = $('.pl'); if (pl) pl.remove();
  }

  /* ================= MOTION ================= */
  var mm = null;
  var marqueeReady = false;

  function prepMarquee() {
    if (marqueeReady) return;
    marqueeReady = true;
    $$('.mq__track').forEach(function (track) {
      var html = track.innerHTML;
      track._n = track.children.length;
      track.innerHTML = html + html + html + html;
    });
  }

  function lines(el) {
    var s = new Split(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
    return s;
  }

  function buildCommon(desk) {
    /* progress line */
    gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

    /* hero: name drifts apart, scales down; avatar and copy move with parallax */
    var htl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
    htl.to('.hero__line--1', { xPercent: desk ? -16 : -10, yPercent: -18 }, 0)
      .to('.hero__line--2', { xPercent: desk ? 12 : 8, yPercent: 10 }, 0)
      .to('.hero__name', { scale: 0.86, transformOrigin: '50% 50%' }, 0)
      .to('.hero__id', { yPercent: desk ? -90 : -40, xPercent: desk ? 10 : 0 }, 0)
      .to('.hero__bottom', { y: desk ? -120 : -60, opacity: 0 }, 0)
      .to('.hero__top', { y: -40, opacity: 0 }, 0);

    /* section heads: rule draws, label scrambles in */
    $$('.sect-head').forEach(function (head) {
      gsap.fromTo($('.sect-head__rule', head), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: head, start: 'top 90%', end: 'top 40%', scrub: 0.5 } });
    });
    $$('[data-scramble]').forEach(function (el) {
      ST.create({
        trigger: el, start: 'top 88%',
        onEnter: function () { if (seen.has(el)) return; seen.add(el); scramble(el, el.textContent, { dur: 750 }); }
      });
    });

    /* marquee: two rows, speed and skew follow scroll velocity */
    prepMarquee();
    var rows = $$('.mq').map(function (row) {
      var track = $('.mq__track', row);
      var unit = track.children[track._n].offsetLeft - track.children[0].offsetLeft;
      var r = { track: track, dir: +row.dataset.dir, unit: unit, x: row.dataset.dir === '1' ? -unit : 0 };
      r.setX = gsap.quickSetter(track, 'x', 'px');
      r.skew = gsap.quickTo(track, 'skewX', { duration: 0.6, ease: 'power3' });
      r.setX(r.x);
      return r;
    });
    var vel = 0, sdir = 1, active = false;
    ST.create({
      trigger: '.stack', start: 'top bottom', end: 'bottom top',
      onToggle: function (s) { active = s.isActive; },
      onUpdate: function (s) { vel = s.getVelocity(); }
    });
    function mqTick(time, dt) {
      if (!active) return;
      vel *= 0.9;
      if (Math.abs(vel) > 20) sdir = vel < 0 ? -1 : 1;
      var boost = 1 + Math.min(Math.abs(vel) / 260, 6);
      var sk = gsap.utils.clamp(-12, 12, -vel / 160);
      rows.forEach(function (r) {
        r.x += r.dir * sdir * 70 * boost * (dt / 1000);
        if (r.x <= -r.unit * 2) r.x += r.unit;
        if (r.x > 0) r.x -= r.unit;
        r.setX(r.x);
        r.skew(sk);
      });
    }
    gsap.ticker.add(mqTick);

    /* how: panel wipes in, text lines rise, progress line draws through the steps */
    gsap.fromTo('.how__panel',
      { clipPath: 'inset(16% 7% 0% 7% round 48px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.how', start: 'top bottom', end: 'top 12%', scrub: 0.6 } });
    var how = lines($('.how__p'));
    gsap.fromTo(how.lines, { yPercent: 105 }, { yPercent: 0, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: '.how__p', start: 'top 88%', end: 'top 50%', scrub: 0.6 } });
    var wrap = $('.steps-wrap');
    var steps = $$('.step', wrap);
    wrap.classList.add('js-steps');
    var marks = steps.map(function (s) { return (s.offsetTop + $('.step__n', s).offsetHeight / 2) / wrap.offsetHeight; });
    gsap.fromTo('.steps__draw', { strokeDashoffset: 1 }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: {
        trigger: wrap, start: 'top 72%', end: 'bottom 62%', scrub: 0.5,
        onUpdate: function (s) { steps.forEach(function (st, i) { st.classList.toggle('is-on', s.progress >= marks[i] - 0.02); }); }
      }
    });
    gsap.fromTo($$('.step__n'), { xPercent: -12 }, { xPercent: 0, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: wrap, start: 'top 85%', end: 'bottom 60%', scrub: 0.6 } });

    /* contact: light finale grows from the bottom edge */
    gsap.fromTo('.contact',
      { clipPath: 'circle(6% at 50% 100%)' },
      { clipPath: 'circle(142% at 50% 100%)', ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 5%', scrub: 0.5 } });
    var tg = $('.contact__tg-t');
    var tgSplit = new Split(tg, { type: 'chars', charsClass: 'ch' });
    if (!seen.has(tg)) {
      gsap.fromTo(tgSplit.chars, { yPercent: 115, rotate: 8 }, {
        yPercent: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.045,
        scrollTrigger: { trigger: '.contact__tg', start: 'top 82%', once: true, onEnter: function () { seen.add(tg); } }
      });
    }
    var pills = $$('.contact__links li');
    if (!seen.has(pills[0])) {
      gsap.fromTo(pills, { y: 40, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.07,
        scrollTrigger: { trigger: '.contact__links', start: 'top 92%', once: true, onEnter: function () { seen.add(pills[0]); } }
      });
    }
    gsap.fromTo('.qr__card', { rotate: -12, scale: 0.6, y: 90 }, { rotate: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: '.contact__row', start: 'top bottom', end: 'top 55%', scrub: 0.6 } });

    return function () {
      gsap.ticker.remove(mqTick);
      wrap.classList.remove('js-steps');
      steps.forEach(function (s) { s.classList.remove('is-on'); });
    };
  }

  function infoItems(info) {
    var out = [];
    Array.prototype.forEach.call(info.children, function (c) {
      if (c.classList.contains('case__p')) return;
      if (c.classList.contains('feats')) out.push.apply(out, c.children);
      else out.push(c);
    });
    return out;
  }

  function buildScenesDesk() {
    var H = window.innerHeight;
    var scenes = $$('.scene');
    scenes.forEach(function (scene) {
      var stage = $('.scene__stage', scene);
      var grid = $('.scene__grid', scene);
      var media = $('.scene__media', scene);
      var clip = $('.scene__clip', scene);
      var inner = $('video, img', clip);
      var info = $('.scene__info', scene);
      var big = $('.scene__big', scene);
      var no = $('.scene__no', scene);
      var shade = $('.scene__shade', scene);
      var player = playerOf(media);
      var p = $('.case__p', scene);
      var sp = lines(p);
      var nums = $$('[data-count]', scene);

      /* geometry of the media box in its final (grid) place */
      var W = stage.clientWidth, Hs = stage.clientHeight;
      var x = media.offsetLeft + grid.offsetLeft, y = media.offsetTop + grid.offsetTop;
      var w = media.offsetWidth, h = media.offsetHeight;
      var s = Math.max(W / w, Hs / h);            // full bleed
      var s0 = Math.min(W * 0.3, 560) / w;        // small frame
      var tx = W / 2 - (x + w / 2), ty = Hs / 2 - (y + h / 2);
      var r0 = (16 / s0).toFixed(1);

      var dist = scene.offsetHeight - H;
      var cover = H;
      var main = Math.max(dist - cover, H * 0.6);
      var A = main * 0.36, B = main * 0.4, hold = main - A - B;

      var items = infoItems(info);
      var vidOnFrom = A * 0.55, vidOnTo = A + B + hold + cover * 0.55;

      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: scene, start: 'top top', end: 'bottom bottom', scrub: 0.7,
          onUpdate: function (self) {
            if (!player) return;
            var tm = self.progress * dist;
            player.want(tm > vidOnFrom && tm < vidOnTo);
          },
          onLeave: function () { player && player.want(false); },
          onLeaveBack: function () { player && player.want(false); }
        }
      });
      /* A: small frame opens to full bleed */
      tl.fromTo(media, { x: tx, y: ty, scale: s0 }, { x: tx, y: ty, scale: s, duration: A, ease: 'power2.inOut' }, 0)
        .fromTo(clip, { clipPath: 'inset(0% 0% 0% 0% round ' + r0 + 'px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: A, ease: 'power2.inOut' }, 0)
        .fromTo(inner, { scale: 1.18 }, { scale: 1.04, duration: A }, 0)
        .fromTo(big, { yPercent: 0, opacity: 1 }, { yPercent: -50, opacity: 0, duration: A * 0.7 }, A * 0.1)
        .fromTo(no, { opacity: 1 }, { opacity: 0, duration: A * 0.4 }, A * 0.3)
      /* B: frame settles into the grid, case text rises line by line, metrics count */
        .to(media, { x: 0, y: 0, scale: 1, duration: B, ease: 'power2.inOut' }, A)
        .to(clip, { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: B * 0.6 }, A + B * 0.4)
        .to(inner, { scale: 1, duration: B }, A)
        .fromTo(items.slice(0, 3), { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: B * 0.3, stagger: B * 0.05 }, A + B * 0.3)
        .fromTo(sp.lines, { yPercent: 105 }, { yPercent: 0, duration: B * 0.3, stagger: B * 0.05 }, A + B * 0.42)
        .fromTo(items.slice(3), { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: B * 0.25, stagger: B * 0.03 }, A + B * 0.55);
      if (nums.length) {
        nums.forEach(function (n) { setCount(n, 0); });
        var o = { k: 0 };
        tl.fromTo(o, { k: 0 }, { k: 1, duration: B * 0.5 + hold * 0.5, ease: 'power1.out', onUpdate: function () { nums.forEach(function (n) { setCount(n, o.k); }); } }, A + B * 0.6);
      }
      /* hold, then the next scene slides over: this one sinks and darkens */
      tl.to({}, { duration: hold }, A + B)
        .to([grid, $('.scene__bg', scene)], { scale: 0.9, yPercent: -3, duration: cover, ease: 'power1.in' }, A + B + hold)
        .to(shade, { opacity: 0.78, duration: cover }, A + B + hold);

      /* load the video when the scene is one screen away */
      if (player) {
        ST.create({ trigger: scene, start: 'top bottom+=100%', end: 'bottom top', onToggle: function (st) { if (st.isActive) player.ensureSrc(); } });
      }
    });
  }

  function buildScenesMob() {
    var io = null;
    $$('.scene').forEach(function (scene) {
      var clip = $('.scene__clip', scene);
      var inner = $('video, img', clip);
      var info = $('.scene__info', scene);
      var sp = lines($('.case__p', scene));
      var nums = $$('[data-count]', scene);
      gsap.fromTo(clip, { clipPath: 'inset(10% 8% 10% 8% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', ease: 'none', scrollTrigger: { trigger: clip, start: 'top 98%', end: 'top 40%', scrub: 0.5 } });
      gsap.fromTo(inner, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: clip, start: 'top 98%', end: 'top 30%', scrub: 0.5 } });
      if (!seen.has(info)) {
        var tl = gsap.timeline({ scrollTrigger: { trigger: info, start: 'top 88%', once: true, onEnter: function () { seen.add(info); } } });
        tl.fromTo(infoItems(info), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.05 }, 0)
          .fromTo(sp.lines, { yPercent: 105 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07 }, 0.15);
      }
      if (nums.length) {
        nums.forEach(function (n) { setCount(n, seen.has(nums[0]) ? 1 : 0); });
        ST.create({
          trigger: $('.metrics', scene), start: 'top 90%', once: true,
          onEnter: function () {
            seen.add(nums[0]);
            var o = { k: 0 };
            gsap.to(o, { k: 1, duration: 1.4, ease: 'power2.out', onUpdate: function () { nums.forEach(function (n) { setCount(n, o.k); }); } });
          }
        });
      }
    });
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var pl = playerOf(e.target);
          if (!pl) return;
          if (e.isIntersecting) pl.ensureSrc();
          pl.want(e.intersectionRatio >= 0.6);
        });
      }, { threshold: [0, 0.3, 0.6, 0.9], rootMargin: '0px' });
      players.forEach(function (p) { io.observe(p.fig); });
    }
    return function () { if (io) io.disconnect(); };
  }

  function setup() {
    mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 900px)', mob: '(max-width: 899px)' }, function (ctx) {
      var desk = ctx.conditions.desk;
      mode = desk ? 'desk' : 'mob';
      var c1 = buildCommon(desk);
      var c2 = desk ? buildScenesDesk() : buildScenesMob();
      return function () {
        c1 && c1(); c2 && c2();
        players.forEach(function (p) { p.want(false); p.reset(); });
      };
    });
  }
  function rebuild() {
    if (!mm) return;
    mm.revert();
    $$('[data-split]').forEach(function (el) { var k = el.dataset.i18n; if (k) el.textContent = t(k); });
    setup();
    ST.refresh();
  }

  /* ---------------- lenis ---------------- */
  function initLenis() {
    if (typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    window.__lenis = lenis;
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      if (lenis) {
        e.preventDefault();
        lenis.scrollTo(target, { duration: 1.6 });
        history.replaceState(null, '', id);
      }
    });
  });

  /* ---------------- cursor, magnetic, avatar tilt (fine pointers) ---------------- */
  function initPointer() {
    if (!fineMQ.matches) return;
    doc.classList.add('has-cursor');
    var cur = $('.cursor'), lab = $('.cursor__label', cur);
    gsap.set(cur, { opacity: 0 });
    var cx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
    var cy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
    var shown = false;
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!shown) { shown = true; gsap.set(cur, { x: e.clientX, y: e.clientY }); gsap.to(cur, { opacity: 1, duration: 0.3 }); }
      cx(e.clientX); cy(e.clientY);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { shown = false; gsap.to(cur, { opacity: 0, duration: 0.2 }); });
    document.addEventListener('pointerover', function (e) {
      var el = e.target;
      var clip = el.closest && el.closest('.scene__clip');
      if (clip) {
        var sc = clip.closest('.scene');
        lab.textContent = clip.dataset.cursor === 'open' ? t('cur_open') : t(sc && sc.classList.contains('is-playing') ? 'pause' : 'play');
        cur.classList.add('is-media'); cur.classList.remove('is-link');
        return;
      }
      cur.classList.remove('is-media');
      cur.classList.toggle('is-link', !!(el.closest && el.closest('a, button')));
    });
    document.addEventListener('click', function (e) {
      var clip = e.target.closest && e.target.closest('[data-video] .scene__clip');
      if (!clip) return;
      setTimeout(function () { lab.textContent = t(clip.closest('.scene').classList.contains('is-playing') ? 'pause' : 'play'); }, 30);
    });

    /* magnetic buttons */
    $$('.mag').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.32, y: (e.clientY - r.top - r.height / 2) * 0.42, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      });
      el.addEventListener('pointerleave', function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' });
      });
    });

    /* avatar: light 3D tilt toward the cursor while the hero is on screen */
    var photo = $('.hero__photo');
    gsap.set(photo, { transformPerspective: 700 });
    var rx = gsap.quickTo(photo, 'rotationX', { duration: 0.8, ease: 'power3' });
    var ry = gsap.quickTo(photo, 'rotationY', { duration: 0.8, ease: 'power3' });
    window.addEventListener('pointermove', function (e) {
      if (window.scrollY > window.innerHeight) return;
      var r = photo.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      var dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      ry(gsap.utils.clamp(-16, 16, dx * 32));
      rx(gsap.utils.clamp(-14, 14, -dy * 28));
    }, { passive: true });
  }

  /* ---------------- preloader + hero intro ---------------- */
  function intro() {
    var pl = $('.pl');
    var num = $('.pl__num', pl), bar = $('.pl__bar i', pl);
    var quick = false;
    try { quick = sessionStorage.getItem('pl') === '1'; sessionStorage.setItem('pl', '1'); } catch (e) {}
    if (lenis) lenis.stop();

    var words = $$('.hero__word');
    var splits = words.map(function (w) { return new Split(w, { type: 'chars', charsClass: 'ch' }); });
    var chars = [];
    splits.forEach(function (s) { chars = chars.concat(s.chars); });
    var role = $('.hero__role-t');
    var fades = $$('.hero__top > *').concat($$('.lede, .cta > *'), [$('.bar')]);
    gsap.set(chars, { yPercent: 118, rotate: 6 });
    gsap.set('.hero__photo', { clipPath: 'inset(100% 0% 0% 0% round 16px)' });
    gsap.set('.hero__photo img', { scale: 1.4 });
    gsap.set(fades, { y: 24, opacity: 0 });
    gsap.set(pl, { clipPath: 'inset(0% 0% 0% 0%)' });
    role.textContent = '';

    var c = { v: 0 };
    function render() {
      var v = Math.round(c.v);
      num.textContent = ('00' + v).slice(-3);
      bar.style.transform = 'scaleX(' + (c.v / 100).toFixed(3) + ')';
    }
    var avatar = $('.hero__photo img');
    var ready = Promise.race([
      Promise.all([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        avatar.decode ? avatar.decode().catch(function () {}) : Promise.resolve()
      ]),
      new Promise(function (r) { setTimeout(r, 2600); })
    ]);
    var counted = new Promise(function (r) { gsap.to(c, { v: 86, duration: quick ? 0.45 : 1.3, ease: 'power2.out', onUpdate: render, onComplete: r }); });

    function typeRole() {
      var full = t('role');
      var o = { n: 0 };
      gsap.to(o, { n: full.length, duration: full.length * 0.03, ease: 'none', onUpdate: function () { role.textContent = full.slice(0, Math.round(o.n)); }, onComplete: function () { role.textContent = t('role'); } });
    }

    Promise.all([ready, counted]).then(function () {
      if (lenis) lenis.resize();
      gsap.timeline({
        onComplete: function () {
          splits.forEach(function (s) { s.revert(); });
          gsap.set(fades, { clearProps: 'transform,opacity' });
          gsap.set('.hero__photo', { clearProps: 'clipPath' });
          if (lenis) lenis.start();
        }
      })
        .to(c, { v: 100, duration: 0.35, ease: 'power1.in', onUpdate: render })
        .to(pl, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.05, ease: 'expo.inOut' }, '+=0.1')
        .to('.pl__count, .pl__top', { yPercent: -60, duration: 1.05, ease: 'expo.inOut' }, '<')
        .add(function () { if (lenis) lenis.start(); pl.style.pointerEvents = 'none'; }, '-=0.5')
        .to(chars, { yPercent: 0, rotate: 0, duration: 1.25, ease: 'expo.out', stagger: 0.045 }, '-=0.5')
        .to('.hero__photo', { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1.2, ease: 'expo.out' }, '-=1.1')
        .to('.hero__photo img', { scale: 1, duration: 1.5, ease: 'expo.out' }, '<')
        .to(fades, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.06 }, '-=1.15')
        .add(typeRole, '-=0.9')
        .add(function () { pl.remove(); });
    });
  }

  /* ---------------- go ---------------- */
  applyTextsNow();
  applyAttrs();
  doc.classList.remove('i18n-pending');

  if (!motion) {
    staticMode();
  } else {
    initLenis();
    initPointer();
    intro();
    /* build scroll scenes once fonts are in (the preloader covers the page meanwhile) */
    var built = false;
    var build = function () { if (built) return; built = true; setup(); ST.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    setTimeout(build, 2500);
    var lastW = window.innerWidth, rT = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rT);
      rT = setTimeout(function () {
        if (Math.abs(window.innerWidth - lastW) < 40) return;
        lastW = window.innerWidth;
        rebuild();
      }, 300);
    });
  }
  reduceMQ.addEventListener && reduceMQ.addEventListener('change', function () { location.reload(); });
})();
