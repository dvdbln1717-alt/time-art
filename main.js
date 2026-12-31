/* ============================================================
   TIME IS ART — main.js
   Preloader, watch mechanics, cursor, reveal, nav, parallax
   ============================================================ */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ----------------------------------------------------------
     1. WATCHES — live time, smooth sweep, tilt, click ripple
     ---------------------------------------------------------- */
  const watches = $$('[data-watch]');

  function tickWatches() {
    const now = new Date();
    const ms = now.getMilliseconds();
    const s = now.getSeconds() + ms / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;

    watches.forEach((w) => {
      const hh = w.querySelector('.hand-hour');
      const mm = w.querySelector('.hand-minute');
      const ss = w.querySelector('.hand-second');
      if (hh) hh.style.transform = `rotate(${h * 30}deg)`;
      if (mm) mm.style.transform = `rotate(${m * 6}deg)`;
      if (ss) ss.style.transform = `rotate(${s * 6}deg)`;
    });
    requestAnimationFrame(tickWatches);
  }

  /* ripple on dial click */
  function bindWatchRipple(watch) {
    const dial = watch.querySelector('.watch-dial');
    const ripple = watch.querySelector('.dial-ripple');
    if (!dial || !ripple) return;
    dial.addEventListener('click', (e) => {
      const r = dial.getBoundingClientRect();
      ripple.style.left = `${((e.clientX - r.left) / r.width) * 100}%`;
      ripple.style.top = `${((e.clientY - r.top) / r.height) * 100}%`;
      ripple.classList.remove('is-active');
      void ripple.offsetWidth;
      ripple.classList.add('is-active');
    });
  }

  /* 3D tilt on the hero watch */
  function bindHeroTilt() {
    const wrap = $('#heroWatchWrap');
    const tilt = $('#heroTilt');
    const watch = $('#heroWatch');
    if (!wrap || !tilt || !watch) return;

    if (finePointer && !reduceMotion) {
      const maxTilt = 14;
      let targetX = 0, targetY = 0, curX = 0, curY = 0, raf = null;

      const animate = () => {
        curX += (targetX - curX) * 0.08;
        curY += (targetY - curY) * 0.08;
        tilt.style.transform = `rotateX(${curY}deg) rotateY(${curX}deg)`;
        if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
          raf = requestAnimationFrame(animate);
        } else {
          raf = null;
        }
      };

      wrap.addEventListener('mousemove', (e) => {
        const r = wrap.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        targetX = px * maxTilt * 2;
        targetY = -py * maxTilt * 2;
        if (!raf) raf = requestAnimationFrame(animate);
      });

      wrap.addEventListener('mouseleave', () => {
        targetX = 0; targetY = 0;
        if (!raf) raf = requestAnimationFrame(animate);
      });
    }

    /* click burst — spin the dial ring briefly */
    watch.addEventListener('click', () => {
      if (reduceMotion) return;
      const bezel = watch.querySelector('.watch-bezel');
      if (bezel && bezel.animate) {
        bezel.animate(
          [
            { transform: 'rotate(0deg) scale(1)' },
            { transform: 'rotate(18deg) scale(1.04)' },
            { transform: 'rotate(0deg) scale(1)' },
          ],
          { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
      const glass = watch.querySelector('.glass');
      if (glass && glass.animate) {
        glass.animate(
          [
            { transform: 'rotate(0deg)', opacity: 1 },
            { transform: 'rotate(25deg)', opacity: 0.55 },
            { transform: 'rotate(0deg)', opacity: 1 },
          ],
          { duration: 800, easing: 'ease-out' }
        );
      }
    });
  }

  /* ----------------------------------------------------------
     2. CUSTOM CURSOR + MAGNETIC BUTTONS
     ---------------------------------------------------------- */
  function bindCursor() {
    if (!finePointer) return;
    const dot = $('#cursor');
    const ring = $('#cursorRing');
    if (!dot || !ring) return;

    let mx = innerWidth / 2, my = innerHeight / 2;
    let rx = mx, ry = my;

    document.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    });

    const loop = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    };
    loop();

    const hoverTargets = 'a, button, .card, .service, .watch--hero, .about-stats li';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest && e.target.closest(hoverTargets)) ring.classList.add('is-hover');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest && e.target.closest(hoverTargets)) ring.classList.remove('is-hover');
    });
  }

  function bindMagnetic() {
    if (!finePointer || reduceMotion) return;
    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.28;
        const y = (e.clientY - r.top - r.height / 2) * 0.4;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
      });
    });
  }

  /* ----------------------------------------------------------
     3. REVEAL ON SCROLL
     ---------------------------------------------------------- */
  function bindReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const delay = parseFloat(el.dataset.delay || '0');
            setTimeout(() => el.classList.add('is-visible'), delay);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
    );
    items.forEach((el) => io.observe(el));
  }

  /* stagger hero reveals after intro */
  function staggerHero() {
    const heroEls = $$('.hero .reveal');
    heroEls.forEach((el, i) => {
      el.dataset.delay = String(120 * i);
      el.classList.add('is-visible');
    });
  }

  /* ----------------------------------------------------------
     4. NAV: scroll state, mobile menu, smooth anchor scroll
     ---------------------------------------------------------- */
  function bindNav() {
    const nav = $('#nav');
    const burger = $('#navBurger');
    const links = $('#navLinks');

    const onScroll = () => {
      if (!nav) return;
      nav.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (burger && links) {
      const toggle = (open) => {
        burger.classList.toggle('is-open', open);
        links.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
      };
      burger.addEventListener('click', () => toggle(!links.classList.contains('is-open')));
      links.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') toggle(false);
      });
    }

    /* smooth scroll for in-page anchors (with nav offset) */
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 70;
        window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ----------------------------------------------------------
     5. COUNTERS
     ---------------------------------------------------------- */
  function bindCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseInt(el.dataset.count, 10) || 0;
          const dur = 1600;
          const start = performance.now();
          const step = (now) => {
            const p = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = String(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          io.unobserve(el);
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((el) => io.observe(el));
  }

  /* ----------------------------------------------------------
     6. PARALLAX — hero glow + section deco (lightweight)
     ---------------------------------------------------------- */
  function bindParallax() {
    if (reduceMotion) return;
    const glow = $('.hero-glow');
    const rings = $$('.hero-ring');
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (glow) glow.style.transform = `translateY(${y * 0.18}px)`;
        rings.forEach((r, i) => {
          r.style.marginTop = `${y * (0.08 + i * 0.05)}px`;
        });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ----------------------------------------------------------
     7. PRELOADER — cinematic intro
     ---------------------------------------------------------- */
  function runIntro() {
    const pre = $('#preloader');
    const skip = $('#skipIntro');
    if (!pre) { document.body.classList.remove('is-loading'); document.body.classList.add('is-ready'); return; }

    const preWatch = $('.pre-watch', pre);
    const preTitle = $('.pre-title', pre);
    const preLine = $('.pre-line', pre);
    const gsap = window.gsap;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      pre.classList.add('is-done');
      document.body.classList.remove('is-loading');
      document.body.classList.add('is-ready');
      staggerHero();
      setTimeout(() => { if (pre.parentNode) pre.remove(); }, 1100);
    };

    if (skip) skip.addEventListener('click', finish);

    /* if GSAP is unavailable → short CSS-only fallback */
    if (!gsap) {
      if (preWatch) { preWatch.style.transition = 'opacity 1.2s ease, transform 1.2s ease, filter 1.2s ease'; preWatch.style.opacity = '1'; preWatch.style.transform = 'scale(1)'; preWatch.style.filter = 'blur(0)'; }
      if (preTitle) { preTitle.style.transition = 'opacity 1.2s ease 1.4s'; preTitle.style.opacity = '1'; }
      setTimeout(finish, 2600);
      return;
    }

    gsap.registerPlugin && window.ScrollTrigger && gsap.registerPlugin(window.ScrollTrigger);

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    /* 1. watch materialises out of the dark */
    tl.to(preWatch, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.5 }, 0.15)

      /* 2. camera pushes into the dial */
      .to(preWatch, { scale: 1.28, duration: 1.3, ease: 'power2.inOut' }, 1.5)
      .to(preWatch, { opacity: 0, filter: 'blur(10px)', duration: 0.7, ease: 'power2.in' }, 2.45)

      /* 3. title rises */
      .fromTo(preTitle,
        { opacity: 0, letterSpacing: '0.6em', y: 14 },
        { opacity: 1, letterSpacing: '0.3em', y: 0, duration: 1.0 }, 2.35)

      /* 4. golden light line sweeps across */
      .set(preLine, { opacity: 1 }, 3.1)
      .to(preLine, { width: '120vw', duration: 0.75, ease: 'power2.inOut' }, 3.1)
      .to(preLine, { opacity: 0, duration: 0.35 }, 3.85)
      .to(preTitle, { opacity: 0, y: -10, duration: 0.4 }, 3.95)

      /* 5. hand over to the site */
      .add(finish, 4.2);
  }

  /* ----------------------------------------------------------
     8. INIT
     ---------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    tickWatches();
    watches.forEach(bindWatchRipple);
    bindHeroTilt();
    bindCursor();
    bindMagnetic();
    bindNav();
    bindCounters();
    bindParallax();
    bindReveal();
    runIntro();

    /* project links — prefill contact mail subject */
    $$('[data-project]').forEach((a) => {
      a.addEventListener('click', () => {
        const name = a.dataset.project;
        const mail = $('.final-mail a');
        if (mail) {
          mail.href = `mailto:hello@timeisart.studio?subject=${encodeURIComponent('Project inquiry — ' + name)}`;
        }
      });
    });
  });
})();
