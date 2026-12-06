/* =========================================================
   Casa Brasa — Motion Engine
   GSAP + ScrollTrigger (coreografia e scroll) · Lenis (rolagem suave, desktop)
   Se o GSAP não carregar, o site funciona estático (sem conteúdo escondido).
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Conteúdo editável: depoimentos ---------- */
  const reviews = [
    { name: 'Marina A.', role: 'Blogueira de gastronomia', initials: 'MA',
      text: 'A costela desmancha no garfo e o salão à meia-luz deixa tudo mais especial. Cada prato superou a expectativa.' },
    { name: 'Rafael P.', role: 'Empresário', initials: 'RP',
      text: 'Uma das melhores experiências que já tivemos. Apresentação impecável e sabores marcados pela brasa.' },
    { name: 'Lívia C.', role: 'Sommelier', initials: 'LC',
      text: 'Harmonização certeira e um ojo de bife no ponto exato. O tipo de lugar que vira tradição.' },
    { name: 'Thiago S.', role: 'Chef convidado', initials: 'TS',
      text: 'O polvo na grelha basca é de outro nível. Dá para sentir o cuidado com o fogo em cada detalhe.' },
    { name: 'Helena M.', role: 'Arquiteta', initials: 'HM',
      text: 'Ambiente acolhedor, serviço atencioso e uma torta de cacau defumado que ainda estou lembrando.' },
  ];

  /* ---------- Tokens de movimento ---------- */
  const M = {
    xs: 0.35, sm: 0.6, md: 0.9, lg: 1.3, xl: 1.8,
    expo: 'expo.out', quart: 'power4.out', inout: 'power3.inOut', soft: 'power2.out',
    spring: 'back.out(1.7)', elastic: 'elastic.out(1, 0.55)',
    d1: 24, d2: 60, d3: 120,
    s1: 0.04, s2: 0.09, s3: 0.14,
  };

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  // As animações rodam sempre, mesmo com "reduzir movimento" ativo no sistema (pedido do cliente).
  // Para voltar a respeitar a preferência, troque por: matchMedia('(prefers-reduced-motion: reduce)').matches
  const RM = false;
  const DESK = matchMedia('(min-width: 981px) and (hover: hover) and (pointer: fine)').matches;
  const MOBILE = window.innerWidth < 640;
  const hasMotion = !!(gsap && ST) && root.classList.contains('js-anim');

  /* =======================================================
     Utilidades de texto (máscaras)
     ======================================================= */
  function split(el, mode) {
    const out = [];
    const walk = node => {
      Array.from(node.childNodes).forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w';
            if (mode === 'chars') {
              Array.from(part).forEach(c => {
                const ch = document.createElement('span');
                ch.className = 'ch'; ch.textContent = c;
                w.appendChild(ch); out.push(ch);
              });
            } else {
              const wi = document.createElement('span');
              wi.className = 'wi'; wi.textContent = part;
              w.appendChild(wi); out.push(wi);
            }
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    return out;
  }

  /* divide um parágrafo em linhas reais (após as fontes carregarem) */
  function splitLines(el) {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    // respeita quebras <br> já existentes
    const tmp = document.createElement('div');
    const segments = el.innerHTML.split(/<br\s*\/?>/i).map(h => { tmp.innerHTML = h; return tmp.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    el.innerHTML = segments.map((seg, k) => seg.split(' ').map(w => `<span class="lw" data-seg="${k}">${esc(w)}</span>`).join(' ')).join('<br>');
    const lines = [];
    let top = null, seg = null;
    $$('.lw', el).forEach(s => {
      const t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 4 || s.dataset.seg !== seg) { lines.push([]); top = t; seg = s.dataset.seg; }
      lines[lines.length - 1].push(s.textContent);
    });
    el.setAttribute('aria-label', label);
    el.innerHTML = lines.map(l => `<span class="ln" aria-hidden="true"><span>${esc(l.join(' '))}</span></span>`).join('');
    return $$('.ln > span', el);
  }

  const show = el => el && gsap.set(el, { visibility: 'visible' });

  /* =======================================================
     Interações básicas (funcionam com ou sem GSAP)
     ======================================================= */
  const nav = $('.nav');
  const toggle = $('#nav-toggle');
  const links = $$('.nav__links a');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.remove('is-hidden');
  });
  links.forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }));

  /* toast */
  const toast = $('#toast');
  let toastTimer;
  const showToast = msg => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2400);
  };

  /* sacola */
  let bag = 0;
  const bagCount = $('#bag-count');
  const bagIcon = $('.icon-btn--bag');
  $$('.bag-btn').forEach(btn => btn.addEventListener('click', () => {
    bag += 1;
    bagCount.textContent = bag;
    bagCount.classList.add('has-count');
    showToast(btn.dataset.dish + ' adicionado à sacola');
    if (hasMotion && !RM) {
      const a = btn.getBoundingClientRect(), b = bagIcon.getBoundingClientRect();
      const dot = document.createElement('span');
      dot.style.cssText = `position:fixed;z-index:160;left:${a.left + a.width / 2 - 7}px;top:${a.top + a.height / 2 - 7}px;width:14px;height:14px;border-radius:50%;background:#f28c28;box-shadow:0 0 18px #f28c28,0 0 40px rgba(242,140,40,.6);pointer-events:none`;
      document.body.appendChild(dot);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      gsap.timeline({ onComplete: () => dot.remove() })
        .to(dot, { x: dx * 0.45, y: dy * 0.45 - 140, scale: 1.4, duration: 0.45, ease: 'power2.out' })
        .to(dot, { x: dx, y: dy, scale: 0.35, opacity: 0.5, duration: 0.45, ease: 'power2.in' })
        .add(() => {
          nav.classList.remove('is-hidden');
          bagIcon.classList.remove('bump'); void bagIcon.offsetWidth; bagIcon.classList.add('bump');
          gsap.fromTo(bagCount, { scale: 0.2 }, { scale: 1, duration: 0.8, ease: M.elastic });
        });
      gsap.fromTo(btn, { rotation: -20 }, { rotation: 0, duration: 0.9, ease: M.elastic, clearProps: 'rotation' });
    }
  }));

  /* newsletter com feedback animado */
  const form = $('#newsletter');
  const msg = $('#nl-msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#nl-email');
    form.classList.remove('is-error', 'is-ok');
    msg.classList.remove('is-ok');
    void form.offsetWidth;
    if (!input.value || !input.checkValidity()) {
      form.classList.add('is-error');
      msg.textContent = 'Digite um e-mail válido.';
      input.focus();
    } else {
      // Conecte aqui seu serviço de e-mail (Mailchimp, Brevo etc.). Até lá, nada é enviado.
      form.classList.add('is-ok');
      msg.classList.add('is-ok');
      msg.textContent = 'Obrigado! A newsletter estreia em breve.';
      form.reset();
    }
    if (hasMotion) gsap.fromTo(msg, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: M.sm, ease: M.expo });
  });

  /* =======================================================
     Depoimentos (carrossel com autoplay)
     ======================================================= */
  const track = $('#reviews-track');
  const dotsWrap = $('#reviews-dots');
  const bar = $('#reviews-progress');
  const slider = $('.slider');
  const star = '<svg><use href="#i-star"/></svg>';
  const pages = Math.max(1, reviews.length - 2);
  const AUTOPLAY = 6;
  let index = 0, barTween = null, busy = false, sliderLive = false;

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const card = (r, featured) => `
    <article class="review${featured ? ' is-featured' : ''}">
      <div class="review__top">
        <span class="review__avatar" aria-hidden="true">${esc(r.initials)}</span>
        <div class="stars" aria-label="5 de 5 estrelas">${star.repeat(5)}</div>
        <svg class="review__quote" aria-hidden="true"><use href="#i-quote"/></svg>
      </div>
      <p class="review__text">${esc(r.text)}</p>
      <div class="review__line"></div>
      <p class="review__name">${esc(r.name)}</p>
      <p class="review__role">${esc(r.role)}</p>
    </article>`;

  const paint = () => {
    const shown = [0, 1, 2].map(o => reviews[(index + o) % reviews.length]);
    track.innerHTML = shown.map((r, i) => card(r, i === 1)).join('');
    $$('button', dotsWrap).forEach((d, i) => d.setAttribute('aria-selected', String(i === index)));
  };

  const runBar = () => {
    if (!hasMotion || !sliderLive) return;
    if (barTween) barTween.kill();
    barTween = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: AUTOPLAY, ease: 'none', onComplete: () => go(index + 1, 1) });
  };

  function go(to, dir) {
    if (busy) return;
    const next = (to + pages) % pages;
    if (!hasMotion || RM) { index = next; paint(); if (hasMotion) runBar(); return; }
    busy = true;
    const old = $$('.review', track);
    gsap.to(old, {
      x: -dir * 70, opacity: 0, rotationY: dir * 12, duration: 0.4, ease: 'power2.in', stagger: 0.05,
      onComplete: () => {
        index = next; paint();
        const fresh = $$('.review', track);
        gsap.from(fresh, {
          x: dir * 110, opacity: 0, rotationY: -dir * 22, duration: 1, ease: M.expo,
          stagger: dir > 0 ? 0.08 : -0.08, clearProps: 'transform,opacity',
          onComplete: () => { busy = false; },
        });
        gsap.from($$('.review__text', track), { y: 16, opacity: 0, duration: 0.9, ease: M.expo, delay: 0.25, stagger: 0.08, clearProps: 'all' });
        runBar();
      },
    });
  }

  for (let i = 0; i < pages; i++) {
    const d = document.createElement('button');
    d.setAttribute('role', 'tab');
    d.setAttribute('aria-label', 'Depoimento ' + (i + 1));
    d.addEventListener('click', () => { if (i !== index) go(i, i > index ? 1 : -1); });
    dotsWrap.appendChild(d);
  }
  $('.slider__arrow--prev').addEventListener('click', () => go(index - 1, -1));
  $('.slider__arrow--next').addEventListener('click', () => go(index + 1, 1));
  slider.addEventListener('mouseenter', () => barTween && barTween.pause());
  slider.addEventListener('mouseleave', () => barTween && barTween.resume());
  let sx = null;
  track.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    sx = null;
  });
  paint();

  /* =======================================================
     Sem GSAP: versão estática e funcional
     ======================================================= */
  const loader = $('#loader');
  if (!hasMotion) {
    root.classList.remove('js-anim');
    if (loader) loader.remove();
    window.__animReady = true;
    return;
  }

  try {
    motion();
  } catch (err) {
    console.error(err);
    root.classList.remove('js-anim');
    if (loader) loader.remove();
    window.__animReady = true;
  }

  /* =======================================================
     MOTION
     ======================================================= */
  function motion() {
    gsap.registerPlugin(ST);
    gsap.defaults({ ease: M.expo, duration: M.md });
    window.__animReady = true;

    /* ---------- Rolagem suave (Lenis) — só desktop ---------- */
    let lenis = null;
    if (DESK && !RM && window.Lenis) {
      lenis = new window.Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.stop();
    }
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const target = id === '#topo' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: id === '#topo' ? 0 : -20, duration: 1.6 });
      else window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - 20, behavior: RM ? 'auto' : 'smooth' });
    }));

    /* ---------- Movimento reduzido: só fades curtos ---------- */
    if (RM) {
      if (loader) loader.remove();
      $$('[data-anim]').forEach(el => {
        show(el);
        gsap.from(el, { opacity: 0, duration: M.sm, ease: 'none', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
      sliderLive = true; runBar();
      setupNavState(null);
      return;
    }

    const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1800))]);

    /* ---------- LOADER ---------- */
    window.scrollTo(0, 0);
    if (!lenis) document.body.style.overflow = 'hidden';
    const pct = $('#loader-pct');
    const counter = { v: 0 };
    let heroStarted = false;
    const startHero = () => { if (heroStarted) return; heroStarted = true; fontsReady.then(heroIntro); };

    const lt = gsap.timeline({
      onComplete: () => {
        loader.remove();
        document.body.style.overflow = '';
        if (lenis) lenis.start();
      },
    });
    lt.from('.loader__logo .m > span', { yPercent: 115, duration: 1, stagger: 0.12, ease: M.expo })
      .from('.loader__bar, .loader__pct', { opacity: 0, y: 10, duration: M.sm }, 0.2)
      .to('.loader__bar span', { scaleX: 1, duration: 1.2, ease: 'power2.inOut' }, 0.3)
      .to(counter, { v: 100, duration: 1.2, ease: 'power2.inOut', onUpdate: () => { pct.textContent = Math.round(counter.v); } }, 0.3)
      .to('.loader__logo .m > span', { yPercent: -115, duration: 0.7, stagger: 0.06, ease: 'power3.in' }, '+=0.1')
      .to('.loader__bar, .loader__pct', { opacity: 0, duration: 0.3 }, '<')
      .add(startHero, '-=0.15')
      .to('.loader__panel--top', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '-=0.2')
      .to('.loader__panel--bottom', { yPercent: 100, duration: 1.1, ease: 'expo.inOut' }, '<');
    setTimeout(startHero, 3500); // segurança

    /* ---------- HERO: coreografia de entrada ---------- */
    function heroIntro() {
      const title = $('.hero__title');
      const chars = split(title, 'chars');
      const subLines = splitLines($('.hero__sub'));
      $$('.hero [data-anim]').forEach(show);

      const tl = gsap.timeline({ defaults: { ease: M.expo } });
      // navegação desce
      tl.from('.nav .logo span', { yPercent: -120, opacity: 0, duration: 1, stagger: 0.08 }, 0)
        .from('.nav__links a', { y: -24, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.1)
        .from('.nav__icons .icon-btn', { y: -24, opacity: 0, rotation: -30, duration: 0.9, stagger: 0.06, ease: M.spring }, 0.2)
        .from('.nav__indicator', { scaleX: 0, duration: 0.8 }, 0.8)
      // prato: íris cinematográfica + giro
        .fromTo('.plate-wrap', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 1.7, ease: 'expo.inOut' }, 0)
        .from('.plate-wrap', { rotation: -110, scale: 1.3, duration: 2.4, ease: 'expo.out' }, 0)
        .from('.embers', { opacity: 0, duration: 2 }, 0.6)
      // texto
        .fromTo('.hero .eyebrow', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power3.inOut' }, 0.3)
        .from(chars, { yPercent: 120, rotation: 12, opacity: 0, duration: 1.25, stagger: 0.032 }, 0.45)
        .from('.hero__rule span', { scaleX: 0, transformOrigin: 'left center', duration: 1.4, ease: 'expo.inOut' }, 1.0)
        .from('.hero__rule .leaf', { scale: 0, rotation: -120, opacity: 0, duration: 1.1, ease: M.spring }, 1.8)
        .from(subLines, { yPercent: 110, duration: 1.1, stagger: 0.1 }, 1.15)
        .from('.hero__ctas .btn', { y: 50, opacity: 0, scale: 0.85, duration: 1, stagger: 0.12, ease: M.spring, clearProps: 'transform' }, 1.35)
        .from('.hero__features li', { y: 40, opacity: 0, duration: 1, stagger: 0.14 }, 1.55)
        .from('.hero__features .feat-ic', { scale: 0, rotation: -60, duration: 1.2, stagger: 0.14, ease: M.elastic, clearProps: 'transform' }, 1.7)
        .from('.seal', { scale: 0, rotation: -140, opacity: 0, duration: 1.3, ease: M.spring }, 1.4)
        .from('.seal p', { letterSpacing: '1.2em', opacity: 0, duration: 1.4 }, 1.7)
        .add(() => title.classList.add('is-glowing'), 2.2);

      heroScroll();
      sections();
      setupNavState(tl);
      ST.refresh();
    }

    /* ---------- HERO: scroll + mouse (profundidade em camadas) ---------- */
    function heroScroll() {
      const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.8 };
      gsap.to('.hero__content', { yPercent: -22, opacity: 0.15, ease: 'none', scrollTrigger: st });
      gsap.to('.hero__visual', { y: MOBILE ? 60 : 180, rotation: 18, scale: 0.88, ease: 'none', scrollTrigger: { ...st } });
      gsap.to('.seal', { y: -140, ease: 'none', scrollTrigger: { ...st } });
      gsap.to('.embers', { opacity: 0, ease: 'none', scrollTrigger: { ...st } });

      if (!DESK) return;
      const hero = $('.hero');
      const layers = [
        { el: $('.plate'), x: -40, y: -32, rx: 10, ry: -12 },
        { el: $('.seal__ring'), x: 30, y: 24 },
        { el: $('.hero__content'), x: 12, y: 0 },
      ].map(l => ({ ...l,
        qx: gsap.quickTo(l.el, 'x', { duration: 1.2, ease: 'power3.out' }),
        qy: gsap.quickTo(l.el, 'y', { duration: 1.2, ease: 'power3.out' }),
        qrx: l.rx ? gsap.quickTo(l.el, 'rotationX', { duration: 1.4, ease: 'power3.out' }) : null,
        qry: l.ry ? gsap.quickTo(l.el, 'rotationY', { duration: 1.4, ease: 'power3.out' }) : null,
      }));
      gsap.set('.plate', { transformPerspective: 1100 });
      const move = (nx, ny) => layers.forEach(l => {
        l.qx(nx * l.x); l.qy(ny * l.y);
        if (l.qrx) { l.qrx(ny * l.rx); l.qry(nx * l.ry); }
      });
      hero.addEventListener('mousemove', e => {
        const r = hero.getBoundingClientRect();
        move((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      hero.addEventListener('mouseleave', () => move(0, 0));
      // flutuação contínua independente
      gsap.to('.plate-wrap', { y: -12, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.5 });
    }

    /* ---------- Revelações genéricas (variadas) ---------- */
    const once = (trigger, start = 'top 85%') => ({ trigger, start, once: true });

    function revealWords(el, delay = 0) {
      show(el);
      const words = split(el, 'words');
      gsap.from(words, {
        yPercent: 115, rotation: 7, duration: 1.2, stagger: M.s2, delay,
        scrollTrigger: once(el), onComplete: () => el.classList.add('is-glowing'),
      });
    }
    function revealLines(el, delay = 0) {
      show(el);
      const lines = splitLines(el);
      gsap.from(lines, { yPercent: 110, duration: 1.1, stagger: 0.09, delay, scrollTrigger: once(el, 'top 88%') });
    }
    function wipe(el, from = 'left', delay = 0, dur = 1.1) {
      show(el);
      const start = { left: 'inset(0 100% 0 0)', center: 'inset(0 50% 0 50%)', right: 'inset(0 0 0 100%)' }[from];
      gsap.fromTo(el, { clipPath: start }, { clipPath: 'inset(0 0% 0 0%)', duration: dur, ease: 'power3.inOut', delay, scrollTrigger: once(el, 'top 90%') });
    }
    function countUp(el, delay = 0) {
      const target = parseFloat(el.dataset.count);
      const dec = +(el.dataset.decimals || 0);
      const suffix = el.dataset.suffix || '';
      const o = { v: 0 };
      el.textContent = (0).toFixed(dec) + suffix;
      gsap.to(o, {
        v: target, duration: 2, ease: 'power3.out', delay,
        scrollTrigger: once(el, 'top 92%'),
        onUpdate: () => { el.textContent = o.v.toFixed(dec) + suffix; },
      });
    }

    function sections() {
      /* conectores entre seções (linha desenhada pelo scroll) */
      $$('.connector').forEach(c => {
        gsap.to(c.querySelector('i'), {
          scaleY: 1, ease: 'none',
          scrollTrigger: { trigger: c, start: 'top 95%', end: 'top 45%', scrub: true, onLeave: () => c.classList.add('is-on'), onEnterBack: () => c.classList.remove('is-on') },
        });
      });

      /* ===== PRATOS DE ASSINATURA ===== */
      wipe($('.signature .eyebrow'), 'center', 0, 1.2);
      gsap.from('.signature .eyebrow', { letterSpacing: '.6em', duration: 1.6, scrollTrigger: once('.signature .eyebrow', 'top 90%') });
      revealWords($('.signature .h2'), 0.15);
      revealLines($('.section-head__text'), 0.35);
      // o cabeçalho se aproxima enquanto a seção entra
      gsap.from('.section-head', { scale: 0.9, y: 60, ease: 'none', scrollTrigger: { trigger: '.signature', start: 'top bottom', end: 'top 30%', scrub: 1 } });

      const grid = $('.dish-grid');
      show(grid);
      const cards = $$('.dish', grid);
      const entries = MOBILE
        ? cards.map((_, i) => ({ y: 120, rotationX: 25, x: i % 2 ? 30 : -30 }))
        : [
          { x: -160, rotationY: -40, transformOrigin: '0% 50%' },
          { y: 200, rotationX: 38, transformOrigin: '50% 100%' },
          { y: 260, rotationX: 38, transformOrigin: '50% 100%' },
          { x: 160, rotationY: 40, transformOrigin: '100% 50%' },
        ];
      const ctl = gsap.timeline({ scrollTrigger: once(grid, 'top 82%') });
      cards.forEach((c, i) => {
        const t = i * 0.13;
        c.classList.add('no-tr');
        ctl.from(c, { ...entries[i], opacity: 0, duration: 1.5, ease: M.expo, clearProps: 'transform,opacity,transformOrigin', onComplete: () => c.classList.remove('no-tr') }, t)
          .fromTo(c.querySelector('.dish__img'), { clipPath: 'inset(100% 0 0 0 round 8px)' }, { clipPath: 'inset(0% 0 0 0 round 8px)', duration: 1.3, ease: 'expo.inOut' }, t + 0.25)
          .fromTo(c.querySelector('.dish__img img'), { '--img-s': 1.7 }, { '--img-s': 1.06, duration: 1.8, ease: M.expo, onComplete() { this.targets()[0].style.removeProperty('--img-s'); } }, t + 0.25)
          .fromTo(c.querySelector('.dish__name'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'power3.inOut' }, t + 0.55)
          .from(c.querySelector('.dish__desc'), { y: 16, opacity: 0, duration: 1 }, t + 0.7)
          .from(c.querySelector('.dish__price'), { y: 20, opacity: 0, duration: 0.9 }, t + 0.8)
          .from(c.querySelector('.bag-btn'), { scale: 0, rotation: -180, duration: 1.4, ease: M.elastic, clearProps: 'transform', onComplete: () => c.querySelector('.bag-btn').classList.add('pulse') }, t + 0.85);
        const price = c.querySelector('[data-count]');
        const o = { v: 0 }, target = +price.dataset.count;
        price.textContent = '0';
        ctl.to(o, { v: target, duration: 1.4, ease: 'power3.out', onUpdate: () => { price.textContent = Math.round(o.v); } }, t + 0.8);
        // parallax interno da foto, cada card numa velocidade
        const speed = [-26, 18, -14, 24][i % 4];
        gsap.fromTo(c.querySelector('.dish__img img'), { '--img-y': -speed + 'px' }, {
          '--img-y': speed + 'px', ease: 'none',
          scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
      const more = $('.signature .center');
      show(more);
      gsap.from('.signature .center .btn', { y: 50, scale: 0.8, opacity: 0, duration: 1.1, ease: M.spring, clearProps: 'transform', scrollTrigger: once(more, 'top 92%') });

      /* ===== NOSSA HISTÓRIA ===== */
      wipe($('.story .eyebrow'), 'left');
      gsap.from('.story .eyebrow', { x: -40, duration: 1.2, scrollTrigger: once('.story .eyebrow', 'top 90%') });
      revealWords($('.story .h3'), 0.1);
      revealLines($('.story__p'), 0.25);
      const script = $('.script');
      show(script);
      gsap.fromTo(script, { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: 2.4, ease: 'power2.inOut', delay: 0.4, scrollTrigger: once(script, 'top 90%') });
      gsap.from(script, { x: -20, rotation: -4, duration: 2.4, delay: 0.4, scrollTrigger: once(script, 'top 90%') });

      const stats = $('.stats');
      show(stats);
      gsap.from('.stats li', { y: 60, opacity: 0, duration: 1.1, stagger: M.s3, scrollTrigger: once(stats, 'top 92%') });
      $$('.stats [data-count]').forEach((el, i) => countUp(el, 0.3 + i * 0.15));

      const media = $('.story__media');
      show(media);
      const [big, s1, s2] = $$('figure', media);
      const mtl = gsap.timeline({ scrollTrigger: once(media, 'top 80%') });
      mtl.fromTo(big, { clipPath: 'inset(100% 0% 0% 0% round 12px)' }, { clipPath: 'inset(0% 0% 0% 0% round 12px)', duration: 1.6, ease: 'expo.inOut' }, 0)
        .from(big.querySelector('img'), { filter: 'brightness(0.15) saturate(0.4)', duration: 2.2, ease: M.soft }, 0.3)
        .fromTo(s1, { clipPath: 'inset(0% 0% 100% 0% round 12px)' }, { clipPath: 'inset(0% 0% 0% 0% round 12px)', duration: 1.3, ease: 'expo.inOut' }, 0.35)
        .fromTo(s2, { clipPath: 'inset(0% 100% 0% 0% round 12px)' }, { clipPath: 'inset(0% 0% 0% 0% round 12px)', duration: 1.3, ease: 'expo.inOut' }, 0.55)
        .add(() => $$('img', media).forEach(i => gsap.set(i, { clearProps: 'filter' })));
      // zoom progressivo + parallax com velocidades diferentes
      const mst = { trigger: media, start: 'top bottom', end: 'bottom top', scrub: 1 };
      gsap.fromTo(big.querySelector('img'), { scale: 1.35, yPercent: -6 }, { scale: 1.05, yPercent: 6, ease: 'none', scrollTrigger: mst });
      gsap.fromTo(s1.querySelector('img'), { scale: 1.3, yPercent: 8 }, { scale: 1.1, yPercent: -8, ease: 'none', scrollTrigger: { ...mst } });
      gsap.fromTo(s2.querySelector('img'), { scale: 1.3, yPercent: -10 }, { scale: 1.1, yPercent: 10, ease: 'none', scrollTrigger: { ...mst } });
      if (!MOBILE) {
        gsap.fromTo(s1, { y: 70 }, { y: -50, ease: 'none', scrollTrigger: { ...mst } });
        gsap.fromTo(s2, { y: 120 }, { y: -20, ease: 'none', scrollTrigger: { ...mst } });
        gsap.fromTo('.story__text', { y: 60 }, { y: -40, ease: 'none', scrollTrigger: { ...mst } });
      }

      /* ===== DEPOIMENTOS ===== */
      wipe($('.reviews .eyebrow'), 'left');
      revealWords($('.reviews .h3'), 0.1);
      const rating = $('.rating');
      show(rating);
      const rtl = gsap.timeline({ scrollTrigger: once(rating, 'top 90%') });
      rtl.from('.avatars span', { x: i => 50 + i * 26, scale: 0.4, opacity: 0, duration: 1, stagger: 0.08, ease: M.spring }, 0)
        .from('.rating .stars svg', { scale: 0, rotation: -180, duration: 1.1, stagger: 0.08, ease: M.elastic }, 0.3)
        .from('.rating p', { y: 14, opacity: 0, duration: 0.9 }, 0.6);
      countUp($('.rating__num'), 0.4);

      show(slider);
      const s = $$('.review', track);
      const stl = gsap.timeline({ scrollTrigger: once(slider, 'top 82%'), onComplete: () => { sliderLive = true; runBar(); } });
      s.forEach(c => c.classList.add('no-tr'));
      stl.from(s[0], { x: MOBILE ? 0 : -140, rotationY: MOBILE ? 0 : -45, opacity: 0, duration: 1.5, transformOrigin: '0% 50%' }, 0)
        .from(s[2], { x: MOBILE ? 0 : 140, rotationY: MOBILE ? 0 : 45, opacity: 0, duration: 1.5, transformOrigin: '100% 50%' }, 0)
        .from(s[1], { y: 160, rotationX: 30, opacity: 0, duration: 1.5, transformOrigin: '50% 100%' }, 0.12)
        .from($$('.review__quote', track), { scale: 0, rotation: 0, duration: 1.2, stagger: 0.1, ease: M.elastic }, 0.6)
        .from($$('.review__line', track), { scaleX: 0, transformOrigin: 'left center', duration: 1.2, stagger: 0.1, ease: 'expo.inOut' }, 0.7)
        .from('.slider__arrow', { scale: 0, rotation: -90, duration: 1, ease: M.spring, clearProps: 'transform' }, 0.5)
        .from('.dots button, .slider__progress', { y: 20, opacity: 0, duration: 0.8, stagger: 0.06, clearProps: 'transform,opacity' }, 0.8)
        .add(() => { s.forEach(c => { c.classList.remove('no-tr'); gsap.set(c, { clearProps: 'transform,opacity,transformOrigin' }); }); gsap.set($$('.review__quote', track), { clearProps: 'transform' }); });
      gsap.fromTo('.slider__track', { y: 50 }, { y: -30, ease: 'none', scrollTrigger: { trigger: slider, start: 'top bottom', end: 'bottom top', scrub: 1 } });

      /* ===== RODAPÉ ===== */
      const fgrid = $('.footer__grid');
      show(fgrid);
      gsap.fromTo(fgrid, { yPercent: -18 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'top 35%', scrub: 1 } });
      const ftl = gsap.timeline({ scrollTrigger: once(fgrid, 'top 88%') });
      ftl.from('.footer .logo span', { yPercent: 110, opacity: 0, duration: 1.1, stagger: 0.1 }, 0)
        .from('.footer__brand p', { y: 20, opacity: 0, duration: 1 }, 0.15)
        .from('.socials a', { scale: 0, rotation: -120, duration: 1.2, stagger: 0.08, ease: M.elastic, clearProps: 'transform' }, 0.3)
        .fromTo('.footer__col h4', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, stagger: 0.12, ease: 'power3.inOut' }, 0.1)
        .from('.footer__col:not(.footer__news) li', { x: -24, opacity: 0, duration: 0.9, stagger: 0.05 }, 0.35)
        .from('.footer__contact svg', { scale: 0, duration: 1, stagger: 0.08, ease: M.elastic, clearProps: 'transform' }, 0.6)
        .from('.footer__news > p', { y: 16, opacity: 0, duration: 0.9 }, 0.4)
        .from('.newsletter', { scaleX: 0.3, opacity: 0, transformOrigin: 'left center', duration: 1.2, ease: 'expo.inOut', clearProps: 'transform' }, 0.5);
      const fb = $('.footer__bottom');
      show(fb);
      gsap.fromTo(fb, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.8, ease: 'expo.inOut', scrollTrigger: once(fb, 'top 98%') });

      /* qualquer [data-anim] que tenha ficado sem coreografia aparece */
      $$('[data-anim]').forEach(el => { if (getComputedStyle(el).visibility === 'hidden') show(el); });
    }

    /* ---------- Fundo: luzes que respondem ao scroll ---------- */
    gsap.to('.orb--1', { yPercent: -60, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.5 } });
    gsap.to('.orb--2', { yPercent: -120, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 2 } });

    /* ---------- Faíscas (canvas) ---------- */
    embers();

    /* ---------- Desktop: cursor, tilt 3D e magnetismo ---------- */
    if (DESK) desktopFx();

    window.addEventListener('load', () => ST.refresh());
  }

  /* =======================================================
     Navbar: fundo progressivo, esconder/mostrar, indicador
     ======================================================= */
  function setupNavState() {
    const progress = $('#progress');
    const indicator = $('.nav__indicator');
    const sectionsMap = [['topo', '.hero'], ['cardapio', '#cardapio'], ['sobre', '#sobre'], ['contato', '#contato']];
    let current = 'topo';
    const linkFor = id => links.find(l => l.getAttribute('href') === '#' + id);

    const moveIndicator = (a, instant) => {
      if (!indicator || !a) return;
      gsap.to(indicator, { x: a.offsetLeft + a.offsetWidth / 2 - 11, duration: instant ? 0 : 0.7, ease: M.expo, overwrite: 'auto' });
    };
    const setActive = id => {
      current = id;
      const a = linkFor(id);
      links.forEach(l => l.classList.toggle('is-active', l === a));
      moveIndicator(a);
    };
    moveIndicator(linkFor('topo'), true);
    links.forEach(a => {
      a.addEventListener('mouseenter', () => moveIndicator(a));
      a.addEventListener('mouseleave', () => moveIndicator(linkFor(current)));
    });
    window.addEventListener('resize', () => moveIndicator(linkFor(current), true));

    sectionsMap.forEach(([id, sel]) => {
      ST.create({ trigger: sel, start: 'top 45%', end: 'bottom 45%', onToggle: self => { if (self.isActive) setActive(id); } });
    });
    ST.create({ trigger: '.footer', start: 'top 70%', onEnter: () => setActive('contato'), onLeaveBack: () => setActive('sobre') });

    ST.create({
      start: 0, end: 'max',
      onUpdate: self => {
        const y = self.scroll();
        progress.style.transform = `scaleX(${self.progress})`;
        const k = Math.min(y / 220, 1);
        nav.style.setProperty('--nav-a', (k * 0.84).toFixed(3));
        nav.style.setProperty('--nav-b', (k * 14).toFixed(1));
        nav.classList.toggle('is-scrolled', y > 10);
        if (!nav.classList.contains('is-open')) nav.classList.toggle('is-hidden', self.direction === 1 && y > 500);
      },
    });
  }

  /* =======================================================
     Faíscas de brasa no hero
     ======================================================= */
  function embers() {
    const canvas = $('#embers');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const hero = $('.hero');
    let W = 0, H = 0, visible = true, mx = 0;
    const sparks = [];
    const max = () => (window.innerWidth < 640 ? 30 : 80);
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = any => {
      const near = Math.random() < 0.65 && W > 980;
      return {
        x: near ? W * (0.52 + Math.random() * 0.42) : Math.random() * W,
        y: any ? Math.random() * H : H * (0.75 + Math.random() * 0.3),
        r: 0.6 + Math.random() * 2.2, vy: 0.35 + Math.random() * 1.1, vx: (Math.random() - 0.5) * 0.4,
        life: 0, max: 260 + Math.random() * 380, wob: Math.random() * 6.28, hue: 18 + Math.random() * 26,
      };
    };
    resize();
    for (let i = 0; i < max(); i++) sparks.push(spawn(true));
    window.addEventListener('resize', resize);
    hero.addEventListener('mousemove', e => { mx = e.clientX / window.innerWidth - 0.5; });
    ST.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: s => { visible = s.isActive; } });
    gsap.ticker.add(() => {
      if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      while (sparks.length < max()) sparks.push(spawn(false));
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life++; s.wob += 0.03;
        s.x += s.vx + Math.sin(s.wob) * 0.45 - mx * 0.8;
        s.y -= s.vy;
        const k = s.life / s.max;
        if (k >= 1 || s.y < -20) { sparks.splice(i, 1); continue; }
        const a = k < 0.1 ? k * 10 : 1 - (k - 0.1) / 0.9;
        const rad = s.r * 4;
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad);
        g.addColorStop(0, `hsla(${s.hue + 15},100%,75%,${a})`);
        g.addColorStop(0.35, `hsla(${s.hue},100%,55%,${a * 0.55})`);
        g.addColorStop(1, `hsla(${s.hue},100%,45%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, 6.283); ctx.fill();
      }
    });
  }

  /* =======================================================
     Desktop: cursor interativo, tilt 3D, botões magnéticos
     ======================================================= */
  function desktopFx() {
    /* cursor (o cursor padrão continua visível) */
    const cur = $('#cursor'), glow = $('#cursor-glow'), label = $('#cursor-label');
    const cx = gsap.quickTo(cur, 'x', { duration: 0.45, ease: 'power3.out' });
    const cy = gsap.quickTo(cur, 'y', { duration: 0.45, ease: 'power3.out' });
    const gx = gsap.quickTo(glow, 'x', { duration: 1.4, ease: 'power3.out' });
    const gy = gsap.quickTo(glow, 'y', { duration: 1.4, ease: 'power3.out' });
    window.addEventListener('mousemove', e => {
      cx(e.clientX); cy(e.clientY); gx(e.clientX); gy(e.clientY);
      cur.classList.add('is-on'); glow.classList.add('is-on');
    }, { passive: true });
    document.addEventListener('mouseleave', () => { cur.classList.remove('is-on'); glow.classList.remove('is-on'); });
    window.addEventListener('mousedown', () => cur.classList.add('is-down'));
    window.addEventListener('mouseup', () => cur.classList.remove('is-down'));
    const setState = (cls, text) => { cur.classList.remove('is-link', 'is-view'); if (cls) cur.classList.add(cls); label.textContent = text || ''; };
    $$('a, button, input').forEach(el => {
      el.addEventListener('mouseenter', () => setState('is-link'));
      el.addEventListener('mouseleave', () => setState(null));
    });
    $$('.dish__img, .story__media figure').forEach(el => {
      el.addEventListener('mouseenter', () => setState('is-view', 'Ver'));
      el.addEventListener('mouseleave', () => setState(null));
    });

    /* tilt 3D nos cards de pratos, com foto se movendo por dentro */
    $$('.dish').forEach(c => {
      const img = c.querySelector('.dish__img img');
      c.addEventListener('mouseenter', () => c.classList.add('is-tilting'));
      c.addEventListener('mousemove', e => {
        if (c.classList.contains('no-tr')) return;
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        img.style.setProperty('--img-x', ((0.5 - x) * 14).toFixed(1) + 'px');
      });
      c.addEventListener('mouseleave', () => {
        c.classList.remove('is-tilting');
        c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
        img.style.setProperty('--img-x', '0px');
      });
    });

    /* depoimentos: leve perspectiva seguindo o cursor */
    const trackEl = $('.slider__track');
    const tr = gsap.quickTo(trackEl, 'rotationY', { duration: 1.2, ease: 'power3.out' });
    const trx = gsap.quickTo(trackEl, 'rotationX', { duration: 1.2, ease: 'power3.out' });
    gsap.set(trackEl, { transformPerspective: 1600 });
    slider.addEventListener('mousemove', e => {
      const r = slider.getBoundingClientRect();
      tr(((e.clientX - r.left) / r.width - 0.5) * 6);
      trx(-((e.clientY - r.top) / r.height - 0.5) * 4);
    });
    slider.addEventListener('mouseleave', () => { tr(0); trx(0); });

    /* botões magnéticos */
    $$('.btn, .slider__arrow, .socials a, .newsletter button').forEach(el => {
      const strength = el.classList.contains('btn') ? 0.35 : 0.45;
      const qx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const qy = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        qx((e.clientX - r.left - r.width / 2) * strength);
        qy((e.clientY - r.top - r.height / 2) * strength);
      });
      el.addEventListener('mouseleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: M.elastic, overwrite: true });
      });
    });
  }
})();
