/* ============================================================
   Enzo Niepon — Photographe · Interactions
   (thème sombre, nav, révélations, parallaxe, filtres,
    lightbox, carrousel, formulaires, retour en haut)
   Tout doit rester fluide sur téléphone : un seul gestionnaire de
   défilement, rien qui recalcule la page pendant qu'on fait défiler,
   et les photos qui « se développent » depuis un aperçu flou.
   ============================================================ */
(() => {
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = location.search.includes('flat');   // ?flat = tout visible (captures/tests)
  const lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  /* ---------- thème sombre ---------- */
  const saved = lire('cl_theme');
  if (saved) root.dataset.theme = saved;
  else if (matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.theme = 'dark';

  const ICONS = {
    moon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    sun:  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>'
  };
  const syncThemeIcon = () => {
    $$('.theme-toggle').forEach(b => {
      b.innerHTML = root.dataset.theme === 'dark' ? ICONS.sun : ICONS.moon;
      b.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Mode clair' : 'Mode sombre');
    });
  };
  //  Le nouveau thème s'ouvre en cercle depuis le bouton, comme un diaphragme
  document.addEventListener('click', e => {
    const t = e.target.closest('.theme-toggle');
    if (!t) return;
    const basculer = () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      ecrire('cl_theme', root.dataset.theme);
      syncThemeIcon();
    };
    if (!document.startViewTransition || reduit) { basculer(); return; }
    const r = t.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rayon = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('vt-theme');
    const vt = document.startViewTransition(basculer);
    vt.ready.then(() => root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rayon}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.22,.8,.28,1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => {});
    vt.finished.finally(() => root.classList.remove('vt-theme'));
  });
  syncThemeIcon();

  /* ---------- navigation ---------- */
  const nav = $('.nav');
  const links = $('.nav-links');
  const burger = $('.burger');
  burger?.addEventListener('click', () => {
    burger.classList.toggle('open');
    links?.classList.toggle('open');
  });
  $$('.nav-links a').forEach(a => a.addEventListener('click', () => {
    burger?.classList.remove('open');
    links?.classList.remove('open');
  }));

  //  Le lien de la section qu'on lit s'allume dans le menu
  if ('IntersectionObserver' in window) {
    const liens = new Map($$('.nav-links a[href^="#"]').map(a => [a.getAttribute('href').slice(1), a]));
    const espion = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) liens.forEach((a, id) => a.classList.toggle('actif', id === en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    [...liens.keys(), 'accueil'].forEach(id => { const s = document.getElementById(id); if (s) espion.observe(s); });
  }

  /* ---------- un seul gestionnaire de défilement ---------- */
  const heroBg = $('.hero-bg');
  const hero = $('.hero');
  const toTop = $('.to-top');
  //  le bouton s'efface tant que le formulaire de réservation est à l'écran (il couvrait « Envoyer » sur téléphone)
  let formulaireVisible = false;
  const parallaxe = heroBg && !reduit;
  let hautHero = hero ? hero.offsetHeight : 0;
  let prevu = false;
  const auDefilement = () => {
    prevu = false;
    const y = scrollY;
    nav?.classList.toggle('scrolled', y > 40);
    toTop?.classList.toggle('show', y > 700 && !formulaireVisible);
    //  La parallaxe ne travaille que tant que la photo d'accueil est à l'écran
    if (parallaxe && y < hautHero + 120) heroBg.style.transform = `translate3d(0, ${y * 0.28}px, 0)`;
  };
  addEventListener('scroll', () => {
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(auDefilement);
  }, { passive: true });
  addEventListener('resize', () => { hautHero = hero ? hero.offsetHeight : 0; }, { passive: true });
  auDefilement();
  const formulaire = $('#booking-form');
  if (formulaire && 'IntersectionObserver' in window) {
    new IntersectionObserver(e => { formulaireVisible = e[0].isIntersecting; auDefilement(); }).observe(formulaire);
  }
  toTop?.addEventListener('click', () => {
    if (window.lenis) window.lenis.scrollTo(0, { duration: 1.4 });
    else scrollTo({ top: 0, behavior: reduit ? 'auto' : 'smooth' });
  });

  /* ---------- révélation au scroll ---------- */
  if (flat || !('IntersectionObserver' in window)) {
    $$('.reveal').forEach(el => el.classList.add('in'));
    root.style.scrollBehavior = 'auto';
    if (location.search.includes('nohero')) $('.hero')?.remove();
    const cm = location.search.match(/cut=([a-z]+)/);
    if (cm) {
      const stop = document.getElementById(cm[1]);
      if (stop) for (const c of [...$('main').children]) { if (c === stop) break; c.remove(); }
    }
    const sm = location.search.match(/scroll=(\d+)/);
    if (sm) setTimeout(() => scrollTo(0, +sm[1]), 400);
    if (location.search.includes('probe')) {
      setTimeout(() => {
        const bad = [...document.querySelectorAll('body *')]
          .filter(el => el.getBoundingClientRect().width > innerWidth + 2)
          .slice(0, 6)
          .map(el => el.tagName + '.' + [...el.classList].join('.') + '=' + Math.round(el.getBoundingClientRect().width));
        document.title = 'W' + root.scrollWidth + '/' + innerWidth + ' | ' + bad.join(' | ');
      }, 800);
    }
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  }

  /* ---------- les photos se développent depuis leur aperçu flou ---------- */
  root.classList.add('js-fondu');
  const aDevelopper = $$('.recent img, .insta-strip img, .tirage img');
  aDevelopper.forEach(im => {
    const net = () => im.classList.add('charge');
    if (im.complete && im.naturalWidth) net();
    else {
      im.addEventListener('load', net, { once: true });
      im.addEventListener('error', net, { once: true });
    }
  });
  //  Filet de sécurité : rien ne reste invisible si un navigateur ne prévient pas
  setTimeout(() => aDevelopper.forEach(im => { if (im.complete) im.classList.add('charge'); }), 6000);

  /* ---------- lightbox : les photos de la bague « Dans l'objectif » ---------- */
  const photos = $$('.obj-carte');
  const lb = $('.lightbox');
  const lbImg = $('.lightbox img');
  const lbCap = $('.lb-caption');
  const lbExif = $('.lb-exif');
  let lbCount = $('.lb-count');
  if (lb && !lbCount) {
    lbCount = document.createElement('p');
    lbCount.className = 'lb-count';
    lb.appendChild(lbCount);
  }
  let visible = [], idx = 0, jeton = 0, dernierFocus = null;
  const grande = p => { const im = $('img', p); return im.dataset.full || im.getAttribute('src'); };
  const precharger = i => {
    const p = visible[(i + visible.length) % visible.length];
    if (!p) return;
    const x = new Image();
    x.decoding = 'async';
    x.src = grande(p);
  };
  //  La grande photo n'est posée qu'une fois décodée : pas d'image à moitié dessinée
  const afficher = fondu => {
    const p = visible[idx];
    if (!p || !lbImg) return;
    const im = $('img', p), src = grande(p), moi = ++jeton;
    if (lbCap) lbCap.textContent = im.alt;
    if (lbExif) lbExif.textContent = p.dataset.exif || '';
    if (lbCount) lbCount.textContent = (idx + 1) + ' / ' + visible.length;
    if (fondu) lbImg.classList.add('change');
    else { lbImg.src = im.currentSrc || src; lbImg.alt = im.alt; lbImg.classList.remove('change'); }
    const tmp = new Image();
    tmp.decoding = 'async';
    tmp.src = src;
    const decode = tmp.decode ? tmp.decode() : new Promise(r => { tmp.onload = tmp.onerror = r; });
    Promise.all([decode.catch(() => {}), new Promise(r => setTimeout(r, fondu ? 170 : 0))]).then(() => {
      if (moi !== jeton) return;
      lbImg.src = src;
      lbImg.alt = im.alt;
      requestAnimationFrame(() => lbImg.classList.remove('change'));
    });
    precharger(idx + 1);
    precharger(idx - 1);
  };
  //  la visionneuse parcourt la bague, ou la série « Plumes des tropiques »
  const openLb = (i, liste = photos) => {
    if (!lb) return;
    visible = liste;
    idx = Math.max(0, i);
    dernierFocus = document.activeElement;
    afficher(false);
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    dispatchEvent(new Event('visionneuse:ouverte'));
    $('.lb-close')?.focus({ preventScroll: true });
  };
  const closeLb = () => {
    if (!lb?.classList.contains('open')) return;
    lb.classList.remove('open');
    document.body.style.overflow = '';
    //  la bague tourne jusqu'à la dernière photo regardée
    dispatchEvent(new CustomEvent('visionneuse:fermee', { detail: { index: idx, bague: visible === photos } }));
    dernierFocus?.focus?.({ preventScroll: true });
  };
  const step = d => { if (!visible.length) return; idx = (idx + d + visible.length) % visible.length; afficher(true); };

  //  En 3D, seule la photo du premier plan s'ouvre : les autres font tourner la bague (motion.js)
  photos.forEach((c, i) => c.addEventListener('click', () => {
    if (c.closest('.en-3d') && !c.classList.contains('devant')) return;
    openLb(i);
  }));
  //  chaque série a sa visionneuse : « 3 / 9 » compte les photos de la série
  const groupes = new Map();
  $$('.tirage').forEach(t => {
    const g = t.closest('.serie') || document.body;
    if (!groupes.has(g)) groupes.set(g, []);
    groupes.get(g).push(t);
  });
  groupes.forEach(liste => liste.forEach((t, i) => t.addEventListener('click', () => openLb(i, liste))));
  $('.lb-close')?.addEventListener('click', closeLb);
  $('.lb-prev')?.addEventListener('click', e => { e.stopPropagation(); step(-1); });
  $('.lb-next')?.addEventListener('click', e => { e.stopPropagation(); step(1); });
  lb?.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', e => {
    if (!lb?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  //  Sur téléphone : glisser pour changer de photo, tirer vers le bas pour fermer
  let doigt = null;
  lb?.addEventListener('touchstart', e => { const t = e.changedTouches[0]; doigt = { x: t.clientX, y: t.clientY }; }, { passive: true });
  lb?.addEventListener('touchend', e => {
    if (!doigt) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - doigt.x, dy = t.clientY - doigt.y;
    doigt = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (dy > 90 && dy > Math.abs(dx)) closeLb();
  }, { passive: true });

  /* ---------- Nouvelle série : la flèche passe d'une série à l'autre ---------- */
  const blocSeries = $('.series');
  const series = blocSeries ? $$('.serie', blocSeries) : [];
  if (series.length > 1) {
    const fenetre = $('.series-fenetre', blocSeries);
    const tete = $('.series-tete', blocSeries);
    const titreSerie = $('.section-title', tete);
    const sousSerie = $('.serie-sub', tete);
    const fleche = $('.serie-fleche', blocSeries);
    const compte = $('.serie-compte b', blocSeries);
    const prochaine = $('.serie-suivante b', blocSeries);
    const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches && 'animate' in Element.prototype;
    let active = Math.max(0, series.findIndex(s => s.classList.contains('est-active')));
    let jetonTexte = 0, ancrage = null;

    //  la fenêtre prend la hauteur de la série affichée : elles n'ont pas le même nombre de rangées
    const caler = () => { fenetre.style.height = series[active].offsetHeight + 'px'; };
    //  les photos d'une série se chargent dès qu'on approche de la flèche
    const charger = s => $$('img[loading="lazy"]', s).forEach(im => { im.loading = 'eager'; });
    const suivante = () => series[(active + 1) % series.length];

    //  sens 1 : la série part vers la gauche et la suivante arrive par la droite
    const loin = sens => `translateX(calc(${sens} * (50vw + 50% + 160px)))`;
    const glisser = (el, de, a) => {
      const avant = el.getAnimations().filter(x => x.id === 'serie');
      const depart = avant.length ? getComputedStyle(el).transform : de;
      avant.forEach(x => x.cancel());
      el.animate([{ transform: depart, visibility: 'visible' }, { transform: a, visibility: 'visible' }],
        { duration: 850, easing: 'cubic-bezier(.7, 0, .2, 1)' }).id = 'serie';
    };
    //  le titre et la phrase s'effacent vers le haut, les nouveaux montent à leur place
    const changerTexte = s => {
      const moi = ++jetonTexte, els = [titreSerie, sousSerie];
      els.forEach(el => el.classList.add('in'));
      Promise.all(els.map(el => el.animate({ opacity: 0, transform: 'translateY(-14px)' },
        { duration: 260, easing: 'cubic-bezier(.55, 0, 1, .45)', fill: 'forwards' }).finished.catch(() => {}))).then(() => {
        if (moi !== jetonTexte) return;
        titreSerie.textContent = s.dataset.titre;
        sousSerie.textContent = s.dataset.sub;
        els.forEach((el, k) => {
          el.getAnimations().forEach(x => x.cancel());
          el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
            { duration: 560, delay: k * 80, easing: 'cubic-bezier(.22, .8, .28, 1)', fill: 'backwards' });
        });
      });
    };

    const montrer = (i, sens = 1, instantane = false) => {
      const avant = series[active], s = series[i];
      if (!s || s === avant) return;
      active = i;
      charger(s);
      //  pendant la bascule, le navigateur ne doit pas faire défiler la page pour « suivre »
      //  une photo qui s'en va : la page reste où elle est
      document.documentElement.style.overflowAnchor = 'none';
      clearTimeout(ancrage);
      ancrage = setTimeout(() => { document.documentElement.style.overflowAnchor = ''; }, 1000);
      if (instantane) blocSeries.classList.add('sans-anim');
      blocSeries.dataset.serie = i;
      series.forEach(x => {
        const oui = x === s;
        x.classList.toggle('est-active', oui);
        x.toggleAttribute('inert', !oui);
        if (oui) x.removeAttribute('aria-hidden'); else x.setAttribute('aria-hidden', 'true');
      });
      const apres = suivante();
      if (compte) compte.textContent = i + 1;
      if (prochaine) prochaine.textContent = apres.dataset.titre;
      fleche?.setAttribute('aria-label', 'Série suivante : ' + apres.dataset.titre);
      caler();
      if (instantane || !doux) {
        titreSerie.textContent = s.dataset.titre;
        sousSerie.textContent = s.dataset.sub;
      } else {
        glisser(avant, 'none', loin(-sens));
        glisser(s, loin(sens), 'none');
        changerTexte(s);
        //  l'adresse suit la série : on peut partager le lien de « Sang-froid »
        if (s.dataset.ancre) history.replaceState(null, '', '#' + s.dataset.ancre);
      }
      if (instantane) { void blocSeries.offsetWidth; blocSeries.classList.remove('sans-anim'); }
      dispatchEvent(new CustomEvent('serie:change', { detail: { index: i, serie: s, instantane } }));
    };

    fleche?.addEventListener('click', () => montrer((active + 1) % series.length, 1));
    ['pointerenter', 'focus', 'touchstart'].forEach(t => fleche?.addEventListener(t, () => charger(suivante()), { passive: true }));
    //  sur téléphone : glisser vers la gauche montre la série suivante, vers la droite la précédente
    let doigtS = null;
    fenetre.addEventListener('touchstart', e => { const t = e.changedTouches[0]; doigtS = { x: t.clientX, y: t.clientY }; }, { passive: true });
    fenetre.addEventListener('touchend', e => {
      if (!doigtS) return;
      const t = e.changedTouches[0], dx = t.clientX - doigtS.x, dy = t.clientY - doigtS.y;
      doigtS = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const sens = dx < 0 ? 1 : -1;
      montrer((active + sens + series.length) % series.length, sens);
    }, { passive: true });

    //  arrivée par un lien enzoniepon.fr/#sang-froid : la série est déjà affichée
    const lien = series.findIndex(s => s.dataset.ancre && '#' + s.dataset.ancre === location.hash);
    if (lien > 0) montrer(lien, 1, true);
    caler();
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(caler); series.forEach(s => ro.observe(s)); }
    requestAnimationFrame(() => requestAnimationFrame(() => fenetre.classList.add('pret')));
  }

  /* ---------- carrousel avis ---------- */
  const track = $('.car-track');
  const carousel = $('.carousel');
  if (track) {
    const slides = $$('.review', track).length;
    const dotsBox = $('.car-nav');
    let cur = 0, timer, carVisible = true;
    for (let i = 0; i < slides; i++) {
      const d = document.createElement('button');
      d.className = 'dot' + (i ? '' : ' active');
      d.setAttribute('aria-label', `Avis ${i + 1}`);
      d.addEventListener('click', () => go(i));
      dotsBox?.appendChild(d);
    }
    const go = i => {
      cur = (i + slides) % slides;
      track.style.transform = `translate3d(-${cur * 100}%, 0, 0)`;
      $$('.dot', dotsBox).forEach((d, k) => d.classList.toggle('active', k === cur));
      restart();
    };
    //  Le défilement automatique s'arrête quand on ne le regarde pas
    const restart = () => {
      clearInterval(timer);
      timer = setInterval(() => { if (carVisible && !document.hidden) go(cur + 1); }, 6500);
    };
    if ('IntersectionObserver' in window && carousel) {
      new IntersectionObserver(e => { carVisible = e[0].isIntersecting; }).observe(carousel);
    }
    $('.car-arrow.prev')?.addEventListener('click', () => go(cur - 1));
    $('.car-arrow.next')?.addEventListener('click', () => go(cur + 1));
    carousel?.addEventListener('mouseenter', () => clearInterval(timer));
    carousel?.addEventListener('mouseleave', restart);
    let pouce = null;
    carousel?.addEventListener('touchstart', e => { pouce = e.changedTouches[0].clientX; }, { passive: true });
    carousel?.addEventListener('touchend', e => {
      if (pouce == null) return;
      const dx = e.changedTouches[0].clientX - pouce;
      pouce = null;
      if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    restart();
  }

  /* ---------- comparateur avant / après ---------- */
  const baFrame = $('.ba-frame');
  if (baFrame) {
    // avant = photos/avant/<file>.jpg ; après = photos/<file>.jpg (sauf "apres" spécifique)
    const PAIRS = [
      { f: 'perroquet-jungle',  n: 'Du ciel bleu à la jungle' },
      { f: 'python-sang-froid', n: 'Sang-froid' },
      { f: 'ara-nuages',        n: 'L’ara sous les nuages' },
      { f: 'python-noir-blanc', n: 'Noir & blanc' },
      { f: 'python-arbre',      n: 'Perchée dans le chêne' },
      { f: 'python-couronne',   n: 'Couronnée' },
      { f: 'python-allongee',   n: 'Allongée' },
      { f: 'python-soigneur',   n: 'Mains sûres' },
      { f: 'mainecoon-regard',  n: 'Regard de Maine Coon' },
      { f: 'chat-dore',         n: 'Heure dorée' },
      { f: 'chien-regard-ciel', n: 'Les yeux au ciel' },
      { f: 'oiseau-fil',        n: 'Le funambule' },
    ];
    const before = $('.ba-before', baFrame);
    const after = $('.ba-after', baFrame);
    const wrap = $('.ba-before-wrap', baFrame);
    const divider = $('.ba-divider', baFrame);
    const range = $('.ba-range', baFrame);
    const caption = $('.ba-caption');
    const thumbs = $('.ba-thumbs');

    //  Le curseur suit le doigt image par image, sans jamais bloquer le défilement
    let pos = 50, prevuBa = false;
    const peindre = () => {
      prevuBa = false;
      wrap.style.clipPath = `inset(0 ${100 - pos}% 0 0)`;
      divider.style.transform = `translate3d(${pos / 100 * baFrame.clientWidth}px, 0, 0)`;
    };
    const setPos = p => { pos = p; if (!prevuBa) { prevuBa = true; requestAnimationFrame(peindre); } };
    range.addEventListener('input', () => setPos(+range.value));
    addEventListener('resize', () => setPos(pos), { passive: true });

    const select = i => {
      const pair = PAIRS[i];
      before.src = `photos/avant/webp/${pair.f}.webp`;
      after.src = pair.apres || `photos/webp/${pair.f}.webp`;
      caption.innerHTML = `<b>${pair.n}</b><br>Fichier brut · Sony α7 IV &nbsp;→&nbsp; retouche Lightroom`;
      range.value = 50;
      setPos(50);
      $$('.ba-thumb', thumbs).forEach((t, k) => t.classList.toggle('active', k === i));
    };

    PAIRS.forEach((pair, i) => {
      const b = document.createElement('button');
      b.className = 'ba-thumb' + (i ? '' : ' active');
      b.setAttribute('aria-label', `Comparer : ${pair.n}`);
      b.innerHTML = `<img src="photos/webp/${pair.f}-480.webp" width="62" height="62" alt="" loading="lazy" decoding="async">`;
      b.addEventListener('click', () => select(i));
      thumbs.appendChild(b);
    });
    select(0);
  }

  /* ---------- carte : chargée seulement si on la demande ---------- */
  //  L'intégration Google Maps pèse plus que tout le reste du site : elle
  //  ne se charge qu'au clic, ce qui garde le défilement fluide (et ne pose
  //  aucun cookie Google tant que le visiteur n'a rien demandé).
  $('.map-ouvrir')?.addEventListener('click', e => {
    const b = e.currentTarget;
    const cadre = b.closest('.map-facade');
    const f = document.createElement('iframe');
    f.className = 'map-frame';
    f.src = b.dataset.carte;
    f.title = 'Carte — zone d’intervention';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    f.allowFullscreen = true;
    cadre.replaceWith(f);
  });

  /* ---------- prestations -> préremplir la réservation ---------- */
  $$('[data-book]').forEach(a => a.addEventListener('click', () => {
    const sel = $('#f-type');
    if (sel) sel.value = a.dataset.book;
  }));

  /* ---------- forfaits : la liste du formulaire reprend les cartes de tarifs ---------- */
  //  (un seul endroit à modifier : les prix des cartes)
  const selForfait = $('#f-forfait');
  if (selForfait) {
    const net = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    $$('.tarifs-panneau').forEach(p => {
      const cat = p.className.match(/p-(\w+)/)?.[1];
      const titre = net($(`label[for="tc-${cat}"]`)) || cat;
      const g = document.createElement('optgroup');
      g.label = titre;
      $$('.tarif', p).forEach(t => {
        const o = document.createElement('option');
        // durée pour les événements et mariages, nombre de photos pour les séances
        const duree = net($('.tarif-duree', t)).match(/\d+\s*(?:min|h)\b|\d+\s*photos/)?.[0] || '';
        o.textContent = [`${titre.replace(/s$/, '')} ${net($('.tarif-nom', t))}`, duree, net($('.tarif-prix', t)).replace(/^Dès\s*/, 'dès ')].filter(Boolean).join(' · ');
        g.appendChild(o);
      });
      selForfait.appendChild(g);
    });
    //  un forfait mariage ou événement remplit le type de séance s'il est encore vide
    selForfait.addEventListener('change', () => {
      const type = $('#f-type'), cat = selForfait.selectedOptions[0]?.parentElement?.label || '';
      if (type && !type.value) type.value = /mariage/i.test(cat) ? 'Mariage' : /événement/i.test(cat) ? 'Événements' : '';
    });
  }

  /* ---------- envoi des formulaires via Web3Forms ----------
     (FormSubmit répondait « Server Error » après 30 s le 9 déc 2026)
     Clé publique : elle peut être dans le code, elle ne sert qu'à envoyer vers la boîte d'Enzo. */
  const WEB3FORMS_CLE = '8f340801-4141-47f4-97cb-f7640cfa213e';
  const envoyerFormulaire = async donnees => {
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), 15000);   // jamais plus de 15 s d'attente
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ access_key: WEB3FORMS_CLE, from_name: 'Site enzoniepon.fr', ...donnees }),
        signal: ctrl.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'échec');
    } finally { clearTimeout(minuteur); }
  };

  /* ---------- formulaire réservation ---------- */
  $('#booking-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const v = id => $(id)?.value.trim() || '';
    const note = $('.form-note');
    const btn = $('#booking-form .btn-solid');
    btn.disabled = true;
    if (note) note.textContent = 'Envoi en cours…';
    if ($('#booking-form .piege')?.checked) {   // case invisible cochée = robot : on fait semblant
      if (note) note.textContent = 'Demande envoyée ✨ Je vous réponds sous 24 h !';
      return;
    }
    try {
      await envoyerFormulaire({
        subject: `Demande de séance — ${v('#f-type')} — ${v('#f-nom')}`,   // le nom dans l'objet : Gmail ne regroupe pas les clients dans une même conversation
        replyto: v('#f-email'),
        Nom: v('#f-nom'),
        Email: v('#f-email'),
        'Téléphone': v('#f-tel'),
        'Type de séance': v('#f-type'),
        Forfait: v('#f-forfait') || 'Pas encore choisi',
        'Date souhaitée': v('#f-date') ? new Date(v('#f-date') + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Pas encore fixée',
        Message: v('#f-msg'),
      });
      if (note) note.textContent = 'Demande envoyée ✨ Je vous réponds sous 24 h !';
      e.target.reset();
    } catch {
      // secours : ouverture du logiciel de mail
      const body = `Bonjour Enzo,\n\nJe souhaite réserver une séance photo.\n\nNom : ${v('#f-nom')}\nEmail : ${v('#f-email')}\nTéléphone : ${v('#f-tel')}\nType de séance : ${v('#f-type')}\nForfait : ${v('#f-forfait') || 'pas encore choisi'}\nDate souhaitée : ${v('#f-date')}\n\nMessage :\n${v('#f-msg')}`;
      location.href = `mailto:enzo.nieponpro@gmail.com?subject=${encodeURIComponent('Demande de séance — ' + v('#f-type'))}&body=${encodeURIComponent(body)}`;
      if (note) note.textContent = 'Votre logiciel de mail vient de s’ouvrir avec votre demande pré-remplie ✨';
    }
    btn.disabled = false;
  });

  /* ---------- newsletter ---------- */
  $('#nl-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const inp = $('#nl-email');
    const email = inp.value.trim();
    const ok = $('#nl-ok');
    const btn = $('#nl-form button');
    btn.disabled = true;
    ok.textContent = 'Inscription…';
    try {
      if (!$('#nl-form .piege')?.checked) await envoyerFormulaire({ subject: 'Newsletter — nouvelle inscription', replyto: email, Email: email });
      ok.textContent = `Merci ! ${email} est bien inscrit ♡`;
      inp.value = '';
    } catch {
      ok.innerHTML = 'Oups, l’inscription n’est pas passée. Réessayez ou écrivez-moi à <a href="mailto:enzo.nieponpro@gmail.com" style="color:inherit">enzo.nieponpro@gmail.com</a>.';
    }
    btn.disabled = false;
  });

  /* ---------- année copyright ---------- */
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- ouverture façon obturateur ---------- */
  const shutter = $('#shutter');
  if (shutter) {
    let dejaVu = false;
    try { dejaVu = !!sessionStorage.getItem('en_shutter'); } catch {}
    if (reduit || flat || dejaVu) {
      shutter.classList.add('done');
    } else {
      try { sessionStorage.setItem('en_shutter', '1'); } catch {}
      setTimeout(() => shutter.classList.add('done'), 1500);   // filet de securite
      const iris = $('#iris');
      const t0 = performance.now(), DUR = 950;
      const circle = r => `M0 0H100V100H0Z M50 50 m${-r},0 a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0`;
      const ease = t => 1 - Math.pow(1 - t, 3);
      const tick = now => {
        const t = Math.min(1, (now - t0) / DUR);
        iris.setAttribute('d', circle(0.2 + ease(t) * 90));
        if (t < 1) requestAnimationFrame(tick);
        else shutter.classList.add('done');
      };
      requestAnimationFrame(tick);
    }
  }

  /* ---------- easter egg : traversée de pattes 🐾 ---------- */
  if (!reduit && !flat) {
    const walkPaws = () => {
      if (document.hidden) return;
      const fromLeft = Math.random() < 0.5;
      const y0 = innerHeight * (0.25 + Math.random() * 0.55);
      const y1 = innerHeight * (0.25 + Math.random() * 0.55);
      const steps = 9;
      const ang = Math.atan2(y1 - y0, fromLeft ? innerWidth : -innerWidth) * 180 / Math.PI + 90;
      for (let i = 0; i < steps; i++) {
        setTimeout(() => {
          const paw = document.createElement('span');
          paw.className = 'paw';
          paw.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6.5" cy="11" r="2"/><circle cx="9.7" cy="6.5" r="2"/><circle cx="14.3" cy="6.5" r="2"/><circle cx="17.5" cy="11" r="2"/><path d="M12 12.4c-2.5 0-4.6 2.1-4.6 4.2 0 1.5 1.1 2.4 2.4 2.4.9 0 1.5-.4 2.2-.4s1.3.4 2.2.4c1.3 0 2.4-.9 2.4-2.4 0-2.1-2.1-4.2-4.6-4.2z"/></svg>';
          const t = i / (steps - 1);
          const x = fromLeft ? t * (innerWidth + 40) - 20 : (1 - t) * (innerWidth + 40) - 20;
          const yy = y0 + (y1 - y0) * t + (i % 2 ? -14 : 14);
          paw.style.left = x + 'px';
          paw.style.top = yy + 'px';
          paw.style.transform = `rotate(${ang + (fromLeft ? 0 : 180)}deg)`;
          document.body.appendChild(paw);
          setTimeout(() => paw.remove(), 3800);
        }, i * 260);
      }
    };
    const loop = () => {
      walkPaws();
      setTimeout(loop, 55000 + Math.random() * 65000);
    };
    setTimeout(loop, 20000 + Math.random() * 15000);
  }
})();
