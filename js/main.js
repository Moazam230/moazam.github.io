/* ==========================================================================
   Luxury 3D Portfolio — interactions
   GSAP + ScrollTrigger drive every scroll animation, Lenis smooths the scroll.
   The 3D scene (js/scene.js) reads window.__cam.f, which this file animates.
   ========================================================================== */
(function () {
  'use strict';

  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  window.__cam = { f: 0 }; // scene position: 0 = hero, 1 = about, 2 = work ... (fractions in between)
  $('#year').textContent = new Date().getFullYear();

  /* ---------- wrap words for masked text reveals ---------- */
  function splitWords(el) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.appendChild(wi); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
  }
  $$('[data-split]').forEach(splitWords);

  /* ---------- navigation ---------- */
  var nav = $('#nav'), burger = $('#burger'), links = $('#navLinks');
  function closeMenu() { burger.classList.remove('open'); links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', function () {
    var open = burger.classList.toggle('open'); links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  var shade = $('.shade');
  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 40);
    // fade the navy shade in across the first screen, so the 3D scene is vivid in the hero and calm behind text
    if (shade) shade.style.opacity = Math.min(Math.max((window.scrollY - window.innerHeight * 0.25) / (window.innerHeight * 0.6), 0), 1);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- highlight the menu item of the section currently in view ---------- */
  var navItems = $$('.nav-links a');
  function markActive() {
    var mid = window.scrollY + window.innerHeight * 0.4, current = navItems[0];
    navItems.forEach(function (a) {
      var sec = $(a.getAttribute('href'));
      if (sec && sec.getBoundingClientRect().top + window.scrollY <= mid) current = a;
    });
    navItems.forEach(function (a) { a.classList.toggle('active', a === current); });
  }
  window.addEventListener('scroll', markActive, { passive: true }); markActive();

  /* ---------- smooth scrolling (Lenis) ---------- */
  var lenis = null;
  if (!reduce && typeof window.Lenis !== 'undefined' && hasGSAP) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault(); closeMenu();
      if (lenis) lenis.scrollTo(target, { duration: 1.6 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- buttons: ripple on press, magnetic pull ---------- */
  $$('.btn, .btn-icon').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) {
      var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('i');
      s.className = 'ripple';
      s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      b.appendChild(s); setTimeout(function () { s.remove(); }, 750);
    });
  });
  if (fine && hasGSAP && !reduce) {
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.32, y: (e.clientY - r.top - r.height / 2) * 0.45, duration: 0.5, ease: 'power3.out' });
      });
      b.addEventListener('pointerleave', function () { gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,0.4)' }); });
    });
  }

  /* ---------- 3D tilt cards with light sheen ---------- */
  if (fine && hasGSAP && !reduce) {
    $$('.tilt').forEach(function (el) {
      gsap.set(el, { transformPerspective: 1000 });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        gsap.to(el, { rotationY: (x - 0.5) * 12, rotationX: (0.5 - y) * 10, duration: 0.5, ease: 'power2.out' });
        el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
      });
      el.addEventListener('pointerleave', function () { gsap.to(el, { rotationY: 0, rotationX: 0, duration: 0.9, ease: 'power3.out' }); });
    });
  }

  /* ---------- custom cursor: gold dot + trailing ring that morphs ---------- */
  if (fine && hasGSAP && !reduce) {
    var dot = $('.cursor-dot'), ring = $('.cursor-ring'), ringLabel = $('span', ring);
    var dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    var rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
    window.addEventListener('pointermove', function (e) { document.body.classList.add('has-cursor'); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      var card = t.closest('[data-cursor]'), link = t.closest('a, button, .chips li'), field = t.closest('input, textarea');
      ring.classList.toggle('is-text', !!field);
      ring.classList.toggle('is-link', !!link && !field);
      ring.classList.toggle('is-card', !!card && !link && !field);
      if (card) ringLabel.textContent = card.getAttribute('data-cursor');
    });
  }

  /* ---------- hero: the role line types itself out (roles come from data-roles in index.html) ---------- */
  var typedEl = $('#typed');
  if (typedEl && !reduce) {
    var roles = typedEl.getAttribute('data-roles').split('|'), ri = 0, ci = roles[0].length, del = true;
    (function tick() {
      var word = roles[ri];
      ci += del ? -1 : 1;
      typedEl.textContent = word.slice(0, ci);
      var wait = del ? 38 : 75;
      if (!del && ci === word.length) { del = true; wait = 1900; }
      else if (del && ci === 0) { del = false; ri = (ri + 1) % roles.length; wait = 350; }
      setTimeout(tick, wait);
    })();
  }

  /* ---------- contact form: opens the visitor's email app, prefilled ---------- */
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, n = f.name.value.trim(), em = f.email.value.trim(), m = f.message.value.trim(), note = $('#formNote');
    if (!n || !m || !/^\S+@\S+\.\S+$/.test(em)) { note.textContent = 'Please add your name, a valid email and a message.'; return; }
    note.textContent = 'Opening your email app…';
    // EDIT: the address the form sends to
    window.location.href = 'mailto:moazam.cyberops@gmail.com?subject=' + encodeURIComponent('Portfolio enquiry from ' + n) + '&body=' + encodeURIComponent(m + '\n\n' + n + '\n' + em);
  });

  /* ---------- preloader ---------- */
  var pre = $('#preloader'), preCount = $('#preCount'), preLine = $('.pre-line i'), loaded = false, shown = false;
  window.addEventListener('load', function () { loaded = true; });
  setTimeout(function () { loaded = true; }, 5000); // never trap the visitor behind the preloader

  function countUp(el) {
    var end = +el.getAttribute('data-count');
    if (!hasGSAP || reduce) { el.textContent = end; return; }
    var o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
  }

  /* ---------- no GSAP or reduced motion: show everything, skip animation ---------- */
  if (!hasGSAP || reduce) {
    pre.style.display = 'none';
    $$('[data-count]').forEach(countUp);
    if (hasGSAP) { // still let the 3D camera follow the scroll, without easing
      gsap.registerPlugin(ScrollTrigger);
      $$('[data-scene]').forEach(function (sec, i) {
        if (i) ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'top top', onUpdate: function (s) { window.__cam.f = i - 1 + s.progress; } });
      });
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  var EASE = 'power4.out';

  /* hero intro, played once the preloader lifts */
  gsap.set('[data-hero-title] .wi', { yPercent: 115 });
  gsap.set('[data-hero]', { autoAlpha: 0, y: 34 });
  function reveal() {
    if (shown) return; shown = true;
    gsap.timeline()
      .to(pre, { yPercent: -100, duration: 1.1, ease: 'power4.inOut' })
      .set(pre, { display: 'none' })
      .to('[data-hero-title] .wi', { yPercent: 0, duration: 1.3, ease: EASE, stagger: 0.12 }, '-=0.55')
      .to('[data-hero]', { autoAlpha: 1, y: 0, duration: 1.1, ease: EASE, stagger: 0.1 }, '-=1.0')
      .add(function () { $$('[data-hero-title]').forEach(function (el) { el.classList.add('revealed'); }); ScrollTrigger.refresh(); });
  }
  var prog = { v: 0 };
  gsap.to(prog, {
    v: 100, duration: 1.9, ease: 'power2.inOut',
    onUpdate: function () { preCount.textContent = Math.round(prog.v); gsap.set(preLine, { scaleX: prog.v / 100 }); },
    onComplete: function () { (function wait() { loaded ? reveal() : setTimeout(wait, 100); })(); }
  });

  /* ---------- section reveals ---------- */
  $$('[data-split]:not([data-hero-title])').forEach(function (el) {
    gsap.from($$('.wi', el), { yPercent: 115, duration: 1.2, ease: EASE, stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 86%' }, onComplete: function () { el.classList.add('revealed'); } });
  });
  $$('[data-rise]').forEach(function (el) {
    gsap.from(el, { autoAlpha: 0, y: 44, duration: 1.1, ease: EASE, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('[data-stagger]').forEach(function (group) {
    gsap.from(group.children, {
      autoAlpha: 0, y: 50, duration: 1.0, ease: EASE, stagger: 0.09,
      scrollTrigger: { trigger: group, start: 'top 86%', onEnter: function () { $$('[data-count]', group).forEach(countUp); } }
    });
  });
  /* image reveals: clip-path wipe with a slow settle */
  $$('[data-wipe]').forEach(function (el) {
    var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 82%' } });
    tl.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut' })
      .from($('img', el), { scale: 1.3, duration: 1.9, ease: 'power3.out' }, 0);
  });

  /* ---------- scroll-driven 3D camera: glide one "station" per section ---------- */
  $$('[data-scene]').forEach(function (sec, i) {
    if (!i) return;
    // the scene eases toward this value itself, so the camera glides rather than snaps
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'top top', onUpdate: function (s) { window.__cam.f = i - 1 + s.progress; } });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
