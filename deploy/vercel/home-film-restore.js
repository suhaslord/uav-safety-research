/* Muted, in-view playback with native controls or an accessible pause switch.
   NASA footage is context only; it never presents itself as AegisLand data. */
(() => {
  'use strict';

  const films = [...document.querySelectorAll('[data-home-film]')];
  if (!films.length) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = () => Boolean(navigator.connection && navigator.connection.saveData);
  const syncFilms = [];

  for (const [index, video] of films.entries()) {
    const toggle = video.closest('figure')?.querySelector('[data-film-toggle]');
    const footageLabel = index === 0 ? 'aircraft footage' : 'wind-tunnel footage';
    const filmState = { visible: false, manuallyPaused: false, request: 0 };
    const restrictPlayback = () => document.hidden || motion.matches || saveData();
    video.autoplay = !restrictPlayback();
    if (!video.autoplay) video.pause();
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = 'metadata';
    video.controls = !toggle;

    const updateButton = () => {
      if (!toggle) return;
      const paused = video.paused;
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} ${footageLabel}`);
      toggle.setAttribute('aria-pressed', String(!paused));
    };

    const pause = () => {
      ++filmState.request;
      if (!video.paused) video.pause();
      updateButton();
    };

    const play = async (manual = false) => {
      if (!manual && (document.hidden || !filmState.visible || motion.matches || saveData() || filmState.manuallyPaused)) return;
      const request = ++filmState.request;
      try {
        await video.play();
        if (document.hidden || !filmState.visible || filmState.manuallyPaused ||
            (request !== filmState.request && restrictPlayback())) video.pause();
      } catch {
        // Browser policies may restrict playback; keep an explicit play control.
        if (request === filmState.request && toggle) video.controls = true;
      }
      updateButton();
    };

    if (toggle) {
      if (video.id === '') video.id = index === 0 ? 'aegis-feature-film' : `aegis-context-film-${index}`;
      toggle.setAttribute('aria-controls', video.id);
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        if (video.paused) {
          filmState.manuallyPaused = false;
          void play(true);
        } else {
          filmState.manuallyPaused = true;
          pause();
        }
      });
    }

    video.addEventListener('play', updateButton);
    video.addEventListener('pause', updateButton);
    video.addEventListener('error', () => {
      video.controls = true;
      if (toggle) toggle.hidden = true;
    });
    updateButton();

    syncFilms.push(() => {
      if (restrictPlayback()) {
        video.autoplay = false;
        pause();
      } else if (filmState.visible && video.paused) {
        void play();
      }
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        filmState.visible = entry.isIntersecting && entry.intersectionRatio >= 0.2;
        if (!filmState.visible) pause();
        else void play();
      }, { threshold: [0, 0.2, 0.5] }).observe(video);
    } else {
      filmState.visible = true;
      void play();
    }
  }

  const sync = () => syncFilms.forEach(update => update());
  document.addEventListener('visibilitychange', sync);
  if (typeof motion.addEventListener === 'function') motion.addEventListener('change', sync);
  if (navigator.connection?.addEventListener) navigator.connection.addEventListener('change', sync);
})();

(() => {
  const hero = document.getElementById('top');
  const controls = hero?.querySelector('.scene-controls');
  if (!controls) return;
  const film = hero.querySelector('.home-film-hero');
  const video = film.querySelector('video');
  const toggle = film.querySelector('[data-film-toggle]');
  const caption = film.querySelector('figcaption');
  const actions = hero.querySelectorAll('.actions a');
  const dots = [...controls.querySelectorAll('[aria-pressed]')];
  const scenes = [
    {title: 'Landing Vision', subtitle: 'Know when the camera is wrong.',
      links: [['Open Camera Lab','/camera-lab/'],['Explore Research','#question']],
      credit: 'NASA Armstrong footage · Flight context', source: 'AFRC-2023-14003-01_Alta_X_First_Mission_Jay1'},
    {title: 'Failure Atlas', subtitle: 'Explore 516 views of the landing pad.',
      links: [['Open Atlas','/failure-atlas/'],['Compare Frames','#camera-preview']],
      photo: 'acero-uav-landing.jpg', credit: 'NASA ACERO · Context photo', source: 'ACD24-0180-037'},
    {title: 'Research Archive', subtitle: 'Follow the evidence across 29 records.',
      links: [['Browse Archive','/phases/'],['Reproduce Results','/reproduce/']],
      photo: 'acero-ground-control.jpg', credit: 'NASA ACERO · Context photo', source: 'ACD24-0180-009'}
  ];
  const photo = new Image();
  photo.className = 'scene-photo';
  photo.alt = '';
  let current = 0;
  function show(index) {
    current = (index + scenes.length) % scenes.length;
    const scene = scenes[current];
    hero.querySelector('h1').textContent = scene.title;
    hero.querySelector('.hero-deck').textContent = scene.subtitle;
    actions.forEach((link, i) => {
      link.textContent = scene.links[i][0];
      link.href = scene.links[i][1];
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === current)));
    caption.querySelector('span').textContent = scene.credit;
    caption.querySelector('a').href = 'https://images.nasa.gov/details/' + scene.source;
    if (scene.photo) {
      photo.src = '/media/' + scene.photo;
      video.after(photo);
    } else {
      photo.remove();
    }
    video.hidden = !!scene.photo;
    toggle.hidden = !!scene.photo || !!video.error;
  }
  photo.addEventListener('error', () => show(0));
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) show(button.dataset.direction ? current + Number(button.dataset.direction) : dots.indexOf(button));
  });
  let start;
  hero.addEventListener('touchstart', event => { start = event.touches[0]; }, {passive:true});
  hero.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 2) show(current - Math.sign(dx));
    start = null;
  });
  hero.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  controls.hidden = false;
})();

// Use native horizontal scrolling so touch, trackpad and keyboard keep working.
(() => {
  const track = document.querySelector('.study-track');
  const controls = document.querySelector('.study-switch');
  if (!track || !controls) return;
  const slides = [...track.querySelectorAll('article')];
  let active = 0;
  const dots = slides.map((article, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', article.querySelector('h2').textContent);
    dot.setAttribute('aria-pressed', String(index === active));
    controls.lastElementChild.before(dot);
    return dot;
  });
  function scrollToSlide(index) {
    const article = slides[(index + slides.length) % slides.length];
    const left = article.offsetLeft - (track.clientWidth - article.offsetWidth) / 2;
    track.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) scrollToSlide(button.dataset.step ? active + Number(button.dataset.step) : dots.indexOf(button));
  });
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      scrollToSlide(active + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  function syncSelection() {
    const center = track.scrollLeft + track.clientWidth / 2;
    const distance = el => Math.abs(el.offsetLeft + el.offsetWidth / 2 - center);
    const nearest = slides.reduce((a, b) => distance(a) < distance(b) ? a : b);
    active = slides.indexOf(nearest);
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === active)));
  }
  track.addEventListener('scroll', syncSelection, {passive: true});
  window.addEventListener('resize', syncSelection, {passive: true});
  controls.hidden = false;
})();
