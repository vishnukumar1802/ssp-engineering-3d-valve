/* =========================================================
   SSP Engineering Services — motion layer
   Every effect is tied to the trade: gears that turn as you
   scroll, an ultrasonic scan over the hero, a weld bead that
   runs down the delivery process, readings that count up.
   ========================================================= */
(function () {
  const root = document.documentElement;
  // ?motion=on forces full animation (for demos on machines with OS animations turned off)
  const q = new URLSearchParams(location.search).get('motion');
  if (q) sessionStorage.setItem('ssp-motion', q);
  const force = sessionStorage.getItem('ssp-motion') === 'on';
  if (force) root.classList.add('force-motion');
  const reduce = !force && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';

  /* ---------- mobile menu (works without GSAP) ---------- */
  const toggle = document.querySelector('.nav__toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', open);
    });
    document.querySelectorAll('.mobile-menu a').forEach(a =>
      a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  }

  /* ---------- live ultrasonic A-scan (hero) ---------- */
  const scan = document.querySelector('.ascan canvas');
  if (scan) {
    const ctx = scan.getContext('2d');
    const label = document.querySelector('[data-ascan-state]');
    const depth = document.querySelector('[data-ascan-depth]');
    const PERIOD = 4200; // same as the CSS scan beam
    const t0 = performance.now();
    function size() {
      const r = window.devicePixelRatio || 1;
      scan.width = scan.clientWidth * r; scan.height = scan.clientHeight * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
    }
    size(); window.addEventListener('resize', size);
    const peak = (x, c, w, h) => h * Math.exp(-Math.pow((x - c) / w, 2)) * Math.cos((x - c) * 1.4);
    function draw(now) {
      const W = scan.clientWidth, H = scan.clientHeight, base = H - 10;
      const phase = ((now - t0) % PERIOD) / PERIOD;
      // the beam crosses the reticle around 40-55% of its sweep
      const flaw = Math.max(0, 1 - Math.abs(phase - 0.47) / 0.09);
      ctx.clearRect(0, 0, W, H);
      // grid
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) { const x = W * i / 10; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let j = 1; j < 4; j++) { const y = H * j / 4; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // gate
      const gx = W * .38, gw = W * .2, gy = base - H * .55;
      ctx.strokeStyle = flaw > .3 ? '#f5901e' : 'rgba(245,144,30,.35)';
      ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke(); ctx.setLineDash([]);
      // signal
      ctx.beginPath();
      for (let px = 0; px <= W; px += 1.5) {
        const x = px / W * 100;
        let a = (Math.random() - .5) * 2.2;
        a += peak(x, 6, 2.2, 62);                 // initial pulse
        a += peak(x, 82, 2.6, 46);                // back-wall echo
        a += peak(x, 47, 1.9, 40 * flaw);         // indication
        const y = base - Math.abs(a) * (H / 80);
        px === 0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y);
      }
      ctx.strokeStyle = '#7bd67b'; ctx.lineWidth = 1.4; ctx.shadowColor = '#3cdc3c'; ctx.shadowBlur = 6; ctx.stroke(); ctx.shadowBlur = 0;
      if (label) {
        const hit = flaw > .3;
        label.textContent = hit ? 'Indication · gate A' : 'Scanning…';
        label.style.color = hit ? '#f5901e' : '';
        if (depth) depth.textContent = hit ? '18.4 mm' : '— mm';
      }
      requestAnimationFrame(draw);
    }
    if (!reduce) requestAnimationFrame(draw); else draw(t0 + PERIOD * .47);
  }

  /* ---------- contact form: compose an email (no server needed) ---------- */
  const form = document.querySelector('form[data-enquiry]');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      if (d.get('website')) return; // honeypot
      const body = `Name: ${d.get('name')}\nCompany: ${d.get('company') || '-'}\nPhone: ${d.get('phone')}\nEmail: ${d.get('email')}\nService: ${d.get('service')}\n\nRequirement:\n${d.get('message')}`;
      window.location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Project enquiry — ' + d.get('service'))}&body=${encodeURIComponent(body)}`;
      form.closest('.form').classList.add('is-sent');
    });
  }

  if (!hasGSAP || reduce) {
    root.classList.add('no-motion');
    const pl = document.querySelector('.preloader'); if (pl) pl.remove();
    return;
  }

  /* =================== GSAP motion =================== */
  const { gsap } = window;
  gsap.registerPlugin(ScrollTrigger);
  const hasSplit = typeof window.SplitText !== 'undefined';
  if (hasSplit) gsap.registerPlugin(SplitText);

  /* smooth scroll */
  let lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const el = document.querySelector(id); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -90 });
    }));
  }

  /* header hides on the way down, returns on the way up */
  const header = document.querySelector('.site-header');
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 6) return;
    header.classList.toggle('is-hidden', y > 300 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  }, { passive: true });

  /* gears turn with the scroll — like a machine being driven */
  gsap.utils.toArray('[data-gear]').forEach(g => {
    const speed = parseFloat(g.dataset.gear) || 1;
    gsap.to(g, {
      rotation: 360 * speed, ease: 'none', transformOrigin: '50% 50%',
      scrollTrigger: { trigger: g.closest('section') || g, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
    });
  });

  /* parallax photos */
  gsap.utils.toArray('[data-parallax]').forEach(img => {
    const amt = parseFloat(img.dataset.parallax) || 8;
    gsap.fromTo(img, { yPercent: -amt }, {
      yPercent: amt, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* heading reveals: lines rise out of a mask */
  function splitReveal(el, delay = 0, immediate = false) {
    if (!hasSplit) return gsap.from(el, { y: 40, opacity: 0, duration: 1, delay, ease: 'power3.out', scrollTrigger: immediate ? null : { trigger: el, start: 'top 85%' } });
    const s = SplitText.create(el, { type: 'lines,words', linesClass: 'split-line', mask: 'lines' });
    return gsap.from(s.words, {
      yPercent: 110, duration: 1.05, ease: 'power4.out', stagger: 0.045, delay,
      scrollTrigger: immediate ? null : { trigger: el, start: 'top 85%' }
    });
  }

  /* generic reveals, staggered in batches */
  function setupReveals() {
    document.querySelectorAll('[data-split]').forEach(el => splitReveal(el));
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09, overwrite: true })
    });

    /* readings count up like a gauge settling */
    gsap.utils.toArray('[data-count]').forEach(el => {
      const end = parseFloat(el.dataset.count);
      const o = { v: 0 };
      gsap.to(o, {
        v: end, duration: 2, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        onUpdate: () => { el.textContent = Math.round(o.v); }
      });
    });

    /* service cards stack: the one underneath settles back */
    const cards = gsap.utils.toArray('.svc');
    if (window.innerWidth > 860) cards.forEach((card, i) => {
      if (i === cards.length - 1) return;
      gsap.to(card, {
        scale: 0.96, ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top 55%', end: 'top 180px', scrub: true }
      });
    });

    /* weld bead runs down the delivery steps, spark at the tip */
    const steps = document.querySelector('.flow__steps');
    if (steps) {
      gsap.to('.weld__bead', {
        height: '100%', ease: 'none',
        scrollTrigger: { trigger: steps, start: 'top 60%', end: 'bottom 60%', scrub: 0.4 }
      });
      steps.querySelectorAll('.step').forEach(st => ScrollTrigger.create({
        trigger: st, start: 'top 60%', onToggle: self => st.classList.toggle('is-on', self.isActive || self.progress > 0),
        onLeaveBack: () => st.classList.remove('is-on'), onEnter: () => st.classList.add('is-on')
      }));
    }

    /* page-hero media opens like a shutter */
    gsap.utils.toArray('.page-hero__media, .split__media').forEach(m => {
      gsap.from(m, { clipPath: 'inset(18% 10% 18% 10% round 28px)', duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: m, start: 'top 85%' } });
    });

    /* big footer word slides across */
    const big = document.querySelector('.footer__big');
    if (big) gsap.fromTo(big, { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: big, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* hero entrance (runs once the preloader lifts) */
  function heroIntro() {
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    const h1 = document.querySelector('[data-hero-title]');
    if (h1) {
      if (hasSplit) {
        const s = SplitText.create(h1, { type: 'lines,words', mask: 'lines' });
        tl.from(s.words, { yPercent: 115, duration: 1.2, stagger: 0.06 }, 0);
      } else tl.from(h1, { y: 50, opacity: 0, duration: 1 }, 0);
    }
    tl.from('[data-hero-fade]', { y: 24, opacity: 0, duration: 1, stagger: 0.1 }, 0.35);
    if (document.querySelector('.hero__photo')) {
      tl.from('.hero__photo', { clipPath: 'inset(100% 0 0 0 round 26px)', duration: 1.5, ease: 'power3.inOut' }, 0.1)
        .from('.hero__photo img', { scale: 1.25, duration: 1.8, ease: 'power3.out' }, 0.1)
        .from('.badge-float', { y: 30, opacity: 0, duration: .9 }, 0.9)
        .from('.ascan', { y: 40, opacity: 0, duration: .9 }, 1.05)
        .from('.reticle', { scale: 0, opacity: 0, duration: .7, ease: 'back.out(2)' }, 1.2);
    }
    return tl;
  }

  /* custom cursor (pointer devices only) */
  if (window.matchMedia('(hover: hover)').matches) {
    const c = document.createElement('div'); c.className = 'cursor'; document.body.appendChild(c);
    const xTo = gsap.quickTo(c, 'x', { duration: .25, ease: 'power3' });
    const yTo = gsap.quickTo(c, 'y', { duration: .25, ease: 'power3' });
    window.addEventListener('mousemove', e => { xTo(e.clientX); yTo(e.clientY); });
    document.querySelectorAll('a, button, .logo-tile, .ind, .site-card').forEach(el => {
      el.addEventListener('mouseenter', () => c.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => c.classList.remove('is-hover'));
    });
  }

  /* magnetic buttons */
  document.querySelectorAll('.btn').forEach(b => {
    b.addEventListener('mousemove', e => {
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .18, y: (e.clientY - r.top - r.height / 2) * .3, duration: .4 });
    });
    b.addEventListener('mouseleave', () => gsap.to(b, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.4)' }));
  });

  /* preloader: calibrate 0-100, then lift */
  function start() {
    const pl = document.querySelector('.preloader');
    const go = () => { setupReveals(); heroIntro(); ScrollTrigger.refresh(); };
    if (!pl || sessionStorage.getItem('ssp-loaded')) { if (pl) pl.remove(); go(); return; }
    sessionStorage.setItem('ssp-loaded', '1');
    const num = pl.querySelector('[data-pct]'), bar = pl.querySelector('.preloader__bar span');
    const o = { v: 0 };
    gsap.timeline()
      .to(o, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(o.v); bar.style.width = o.v + '%'; } })
      .to(pl, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'power4.inOut', onStart: go, onComplete: () => pl.remove() }, '+=.1');
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else window.addEventListener('load', start);
})();
