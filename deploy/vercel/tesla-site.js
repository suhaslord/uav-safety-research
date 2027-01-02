/* Shared navigation for the research, tool and archive templates. */
(() => {
  'use strict';
  const header = document.querySelector('header');
  if (!header) return;
  const root = new URL('.', document.currentScript.src);
  const home = document.body.classList.contains('home-evidence-led');
  const source = 'https://github.com/suhaslord/uav-safety-research';
  const pages = [
    ['Camera Lab', 'camera-lab/'], ['Failure Atlas', 'failure-atlas/'],
    ['Research Archive', 'phases/'], ['Confidence audit', 'confidence-audit/'],
    ['Model VASE', 'model-vase/'], ['Reproduce the data', 'reproduce/'],
    ['Motor faults', 'fdi-results/'], ['Simulator study', 'ornik-fdi/'],
    ['Detector study', 'phase22-detector-study/'], ['Landing Vision', '']
  ];
  const brand = header.querySelector('a');
  const nav = header.querySelector('nav');
  const localLinks = [...header.querySelectorAll('a[href]')].filter(a => a !== brand);
  const lens = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>';
  header.id = 'site-bar';
  brand.dataset.wordmark = '';
  brand.setAttribute('aria-label', 'AegisLand home');
  brand.innerHTML = `<svg viewBox="0 0 171 16" fill="none" stroke="currentColor" stroke-width="2.65" aria-hidden="true">
    <path d="m1.5 15 7-13h.4l7 13M5 10h7M35 2H23v12h12M23 8h10M55.5 4C54 2.5 52 2 49.5 2H48c-8 0-8 12 0 12h6.8V8.5H49M64 1v14M85 2H75a3 3 0 0 0 0 6h7a3 3 0 0 1 0 6H72M93 1v13h11m6 1 7-13h.4l7 13M113.5 10h7M132 15V2h.4l12 12h.4V1M153 2v12h8c10 0 10-12 0-12Z"/>
  </svg>`;
  const actions = home ? header.querySelector('.header-actions') : document.createElement('div');
  actions.classList.add('site-tools');
  actions.innerHTML = `<button type="button" aria-label="Search AegisLand" aria-haspopup="dialog" title="Search AegisLand">${lens}</button>
    <a href="${source}" target="_blank" rel="noreferrer" aria-label="GitHub source" title="GitHub source">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/></svg>
    </a>`;
  if (!home) header.append(actions);
  const open = actions.querySelector('button');
  const makeLink = (label, href) => {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = new URL(href, root).href;
    return link;
  };

  // Keep the phase section shortcuts and all existing mobile menu handlers.
  const phase = /\/phases\/phase\w+\/?$/.test(location.pathname);
  const setup = () => {
    if (!nav) return;
    nav.dataset.barNav = '';
    if (!phase && !home) {
      nav.setAttribute('aria-label', 'Primary navigation');
      nav.replaceChildren(makeLink('Research', '#question'), makeLink('Results', '#findings'),
        makeLink('Camera Lab', 'camera-lab/'), makeLink('Failure Atlas', 'failure-atlas/'), makeLink('Archive', 'phases/'));
      for (const link of nav.querySelectorAll('a')) {
        if (link.pathname === location.pathname) link.setAttribute('aria-current', 'page');
      }
    }
    const mobile = document.querySelector('#site-bar details nav, .archive-menu-links, .mobile-menu-links');
    if (!mobile) return;
    const menuBrand = document.querySelector('.archive-menu-sheet-head strong, .mobile-menu-head strong');
    if (menuBrand) {
      menuBrand.setAttribute('aria-label', 'AegisLand');
      menuBrand.replaceChildren(brand.querySelector('svg').cloneNode(true));
    }
    for (const [title, path] of pages.slice(0, 3)) {
      const entry = makeLink(title, path);
      if (entry.pathname !== location.pathname && ![...mobile.querySelectorAll('a')].some(a => a.pathname === entry.pathname)) {
        mobile.append(entry);
      }
    }
  };
  // Some templates install a mobile menu from the original links during parsing.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else queueMicrotask(setup);

  const dialog = document.createElement('dialog');
  dialog.id = 'site-search';
  dialog.setAttribute('aria-labelledby', 'search-heading');
  dialog.innerHTML = `<div class="search-title"><h2 id="search-heading">Search AegisLand</h2>
    <button type="button" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
    <label>${lens}<input type="search" placeholder="Try Phase 23 or camera" aria-label="Search pages and phases" autocomplete="off" autofocus></label>
    <div class="search-results"></div><p role="status"></p>`;
  document.body.append(dialog);
  const query = dialog.querySelector('input');
  const results = dialog.querySelector('.search-results');
  const status = dialog.querySelector('[role=status]');
  let pending = false;
  function list() {
    const terms = query.value.toLowerCase().trim().split(/\s+/);
    const seen = new Set();
    const matches = document.createDocumentFragment();
    function add(link, keywords = '') {
      if (seen.has(link.href) || !link.textContent.trim()) return;
      const text = [link.textContent, link.pathname, keywords].join(' ').toLowerCase();
      if (!terms.every(term => text.includes(term))) return;
      seen.add(link.href);
      matches.append(link);
    }
    for (const [label, path] of pages) add(makeLink(label, path));
    for (const link of localLinks) add(makeLink(link.textContent.trim(), link.href));
    for (const heading of document.querySelectorAll('main h2[id],main section[id] > h2')) {
      const id = heading.id || heading.parentElement.id;
      if (heading.textContent && id) add(makeLink(heading.textContent, location.pathname + '#' + id));
    }
    const taxonomy = window.AEGIS_PHASE_TAXONOMY;
    for (const [slug, item] of Object.entries(taxonomy?.bySlug || {})) {
      const title = 'Phase ' + slug.slice(5).toUpperCase() + ' · ' + item.identity;
      add(makeLink(title, 'phases/' + slug + '/'), item.question + ' ' + taxonomy.categoryById[item.category].name);
    }
    results.replaceChildren(matches);
    results.scrollTop = 0;
    status.textContent = seen.size ? '' : pending ? 'Loading phase records…' : 'No matches. Try another name or phase number.';
    if (!taxonomy && !pending) status.append(' ', makeLink('Browse all phases', 'phases/'));
  }
  function show() {
    if (!window.AEGIS_PHASE_TAXONOMY && !pending) {
      pending = true;
      const script = document.createElement('script');
      script.src = new URL('phase-taxonomy.js?v=8', root);
      script.dataset.indexOnly = '';
      script.onload = script.onerror = () => { pending = false; list(); script.remove(); };
      document.head.append(script);
    }
    query.value = '';
    list();
    dialog.showModal();
    query.focus();
  }
  open.addEventListener('click', show);
  query.addEventListener('input', list);
  query.addEventListener('keydown', event => {
    if (event.key === 'Enter') results.querySelector('a')?.click();
    if (event.key === 'ArrowDown') { event.preventDefault(); results.querySelector('a')?.focus(); }
  });
  results.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling;
    (next || query).focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target.closest('a,button')) dialog.close();
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
})();

(() => {
  'use strict';
  if (document.body.classList.contains('home-evidence-led')) return;
  const body = document.body;
  body.classList.add('tesla-site');
  body.dataset.sitePresentation = 'tesla';
  body.dataset.siteMode = /\/(prototype|camera-lab|failure-atlas)\/?$/.test(location.pathname) ? 'operate' : 'read';

  const assetBase = new URL('.', document.currentScript?.src || location.href);
  const updateViewport = () => body.style.setProperty('--site-viewport-width', `${document.documentElement.clientWidth}px`);
  updateViewport();
  window.addEventListener('resize', updateViewport, { passive: true });

  const header = body.querySelector('header');
  if (header) {
    header.dataset.teslaHeader = '';
    // Keep the existing navigation handlers; supply a native menu only where absent.
    if (!header.querySelector('.mobile-menu-toggle, .archive-menu-toggle, details, .menu-toggle')) {
      const links = [...header.querySelectorAll('nav a[href]')];
      if (links.length) {
        const menu = document.createElement('details');
        menu.className = 'tesla-page-menu';
        const summary = document.createElement('summary');
        summary.textContent = 'Menu';
        const nav = document.createElement('nav');
        nav.setAttribute('aria-label', 'Mobile page navigation');
        for (const link of links) {
          const copy = link.cloneNode(true);
          copy.removeAttribute('id');
          nav.append(copy);
        }
        menu.append(summary, nav);
        header.append(menu);
      }
    }

    const menu = header.querySelector('details.tesla-page-menu, details.mobile-menu');
    if (menu) {
      const summary = menu.querySelector('summary');
      menu.addEventListener('click', event => {
        if (event.target.closest('a')) menu.open = false;
      });
      const dismissOutside = event => {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
      };
      document.addEventListener('pointerdown', dismissOutside);
      document.addEventListener('focusin', dismissOutside);
      menu.addEventListener('keydown', event => {
        if (event.key === 'Escape') { menu.open = false; summary.focus(); }
      });
      window.addEventListener('resize', () => {
        if (menu.open && !menu.getClientRects().length) menu.open = false;
      });
    }
  }

  const visuals = {
    flight: ['acero-uav-flight.jpg', 'ACD24-0180-035'],
    landing: ['acero-uav-landing.jpg', 'ACD24-0180-037'],
    ground: ['acero-ground-control.jpg', 'ACD24-0180-009'],
    preflight: ['stereo-uav-preflight.jpg', 'NHQ202105050002'],
    audit: ['phase04-context.jpg', 'ACD24-0180-012']
  };
  const pathname = location.pathname;
  const scene = /fdi/.test(pathname) ? visuals.ground
    : /reproduce/.test(pathname) ? visuals.preflight
    : /phase24|confidence-audit/.test(pathname) ? visuals.audit
    : /model-vase|phase23/.test(pathname) ? visuals.landing : visuals.flight;

  // Keep one report outline even when an older template adds its verdict or lab later.
  function collectBrief(hero, cover) {
    const brief = hero.querySelector('#chapter-brief');
    const summary = brief.querySelector('.chapter-summary');
    const facts = brief.querySelector('.chapter-facts');
    const subject = cover.querySelector('.chapter-subline');
    const identity = hero.querySelector('.phase-identity-chip');
    if (identity && identity.parentElement !== subject) subject.append(identity);
    const back = body.querySelector('.phase-detail__back');
    if (back && !brief.contains(back)) summary.append(back);
    for (const child of [...hero.children]) {
      if (child === cover || child === brief) continue;
      if (child.matches('.archive-meta-line, #categoryNav, .proof-grid')) brief.append(child);
      else summary.append(child);
    }
    for (const panel of summary.querySelectorAll('.phase-verdict-panel, .result-card, .phase-role-card, .fdi-hero__verdict, .hero-scene')) {
      facts.append(panel);
    }
  }

  function illustrateArchive() {
    const photos = {
      'safety-architecture': ['phase01-context.jpg', 'ACD24-0180-005', 'An aircraft launching during NASA ACERO field testing'],
      'perception-robustness': ['phase02-context.jpg', 'ACD24-0180-034', 'A camera mounted under a multirotor'],
      'external-validation': ['phase07-context.jpg', 'NHQ202105050027', 'NASA STEReO field testing team and equipment'],
      'reliability-calibration': ['phase12-context.jpg', 'ACD24-0180-016', 'NASA field team monitoring an aircraft'],
      'latency-dynamics': ['phase16-context.jpg', 'ACD24-0180-003', 'A fixed-wing drone in a NASA field trial'],
      'context-transfer': ['phase18-context.jpg', 'ACD24-0180-038', 'A drone on the ground at sunset'],
      'real-camera-robustness': ['phase21-context.jpg', 'ACD24-0180-033', 'A multirotor carrying a camera during flight']
    };
    for (const group of body.querySelectorAll('.archive-category')) {
      const data = photos[group.dataset.category];
      const head = group.querySelector('.archive-category__head');
      if (!data || !head || head.querySelector('figure')) continue;
      const figure = document.createElement('figure');
      const photo = new Image();
      photo.loading = 'lazy';
      photo.decoding = 'async';
      photo.src = new URL('media/' + data[0], assetBase);
      photo.alt = data[2];
      photo.addEventListener('error', () => { figure.hidden = true; });
      const caption = document.createElement('figcaption');
      const source = document.createElement('a');
      source.textContent = 'NASA · Context photo';
      source.href = 'https://images.nasa.gov/details/' + data[1];
      caption.append(source);
      figure.append(photo, caption);
      head.prepend(figure);
    }
  }


  const mount = () => {
    const answerLabel = body.querySelector('.vase-answer__label');
    const answerHeading = body.querySelector('.vase-answer__copy h2');
    if (answerLabel && answerHeading && answerLabel.parentElement !== answerHeading.parentElement) {
      answerLabel.dataset.teslaSupporting = '';
      answerHeading.after(answerLabel);
    }
    for (const label of body.querySelectorAll('.eyebrow, .kicker, .report-kicker, .signature-kicker, .fdi-eyebrow, .workspace-context, .phase-detail__eyebrow, .vase-card-meta')) {
      const heading = label.parentElement.querySelector(':scope > :is(h1, h2, h3)');
      if (heading && (label.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        label.dataset.teslaSupporting = '';
        heading.after(label);
      }
    }
    const hero = body.querySelector('#phaseHero, .phase-detail__hero, .archive-hero, .vase-hero, .report-hero, .fdi-hero, .proof-intro, main > .intro, main > .hero');
    if (!hero) return;
    const tool = /\/failure-atlas\/?$/.test(pathname);
    const firstMount = !hero.dataset.teslaHero;
    if (firstMount) hero.dataset.teslaHero = tool ? 'tool' : 'photo';
    const heading = hero.querySelector('h1');
    let cover = hero.querySelector('#chapter-cover');
    if (!tool && heading && !cover) {
      cover = document.createElement('div');
      cover.id = 'chapter-cover';
      const subject = document.createElement('div');
      subject.className = 'chapter-subline';
      cover.append(heading, subject);
      const phase = pathname.match(/\/phases\/phase(\w+)/);
      if (phase && !/^phase\s/i.test(heading.textContent.trim())) {
        const label = document.createElement('span');
        label.textContent = `Phase ${phase[1].toUpperCase()}`;
        subject.append(label);
      }
      const media = hero.querySelector('.vase-hero__media, .tesla-hero-credit');
      if (media) cover.append(media);
      const actions = document.createElement('div');
      actions.className = 'chapter-actions';
      const read = document.createElement('a');
      const archive = hero.matches('.archive-hero');
      read.href = archive ? '#archiveSearch' : '#chapter-brief';
      read.textContent = archive ? 'Browse Phases' : 'View Details';
      const lab = document.createElement('a');
      lab.href = '/camera-lab/';
      lab.textContent = 'Camera Lab';
      actions.append(read, lab);
      cover.append(actions);
      const brief = document.createElement('div');
      brief.id = 'chapter-brief';
      brief.tabIndex = -1;
      brief.innerHTML = '<div class="chapter-summary"></div><div class="chapter-facts"></div>';
      hero.prepend(cover, brief);
    }
    const host = cover || hero;
    const phasePhoto = body.querySelector('.phase-editorial-photo');
    if (phasePhoto) {
      phasePhoto.classList.add('tesla-hero-media');
      if (phasePhoto.parentElement !== host) host.append(phasePhoto);
      hero.style.removeProperty('--site-hero-image');
      hero.querySelector('.tesla-hero-credit')?.remove();
    } else if (firstMount && !tool && !hero.querySelector('.vase-hero__media')) {
      hero.style.setProperty('--site-hero-image', `url("${new URL(`media/${scene[0]}`, assetBase).href}")`);
      const caption = document.createElement('p');
      caption.className = 'tesla-hero-credit';
      caption.append('NASA photograph · research context, not AegisLand experiment data. ');
      const source = document.createElement('a');
      source.href = `https://images.nasa.gov/details/${scene[1]}`;
      source.textContent = 'Source';
      caption.append(source);
      host.append(caption);
    }
    const explanation = body.querySelector('#understand-aegis');
    if (explanation && hero.nextElementSibling !== explanation) hero.after(explanation);
    if (cover) collectBrief(hero, cover);
    if (hero.matches('.archive-hero')) illustrateArchive();
    updateViewport();
  };
  let queued = false;
  const scheduleMount = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mount(); });
  };
  const main = body.querySelector('main');
  if (main && (body.classList.contains('archive-workspace') || body.classList.contains('archive-shell') || body.classList.contains('phase11-polish') || main.querySelector('#phaseContent'))) {
    new MutationObserver(scheduleMount).observe(main, { childList: true, subtree: true });
  }
  // Phase rendering and its existing context-photo mount finish in the same frame.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleMount, { once: true });
  else scheduleMount();
})();
