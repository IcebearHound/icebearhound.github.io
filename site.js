(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  root.classList.add('js');

  const motion = $('#motion');
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = false;
  try { reduce = localStorage.getItem('icebear-reduce') === 'true'; } catch {}
  function applyMotion() {
    root.classList.toggle('reduced', reduce || system.matches);
    motion.hidden = system.matches;
    motion.setAttribute('aria-pressed', String(reduce));
    document.dispatchEvent(new Event('motionchange'));
  }
  motion.addEventListener('click', () => {
    reduce = !reduce;
    try { localStorage.setItem('icebear-reduce', reduce); } catch {}
    applyMotion();
  });
  system.addEventListener('change', applyMotion);
  applyMotion();

  const header = $('header');
  const menu = $('#menu');
  const links = [...document.querySelectorAll('nav a')];
  const sections = links.map(link => $(link.hash));
  let current = 0;

  function showMenu(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.hidden = false;
  menu.addEventListener('click', event => {
    const open = !header.classList.contains('open');
    showMenu(open);
    if (open && !event.detail) links[0].focus();
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) showMenu(false);
  });
  header.addEventListener('focusout', e => {
    if (!header.contains(e.relatedTarget)) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  matchMedia('(min-width: 931px)').addEventListener('change', () => showMenu(false));

  function highlight() {
    header.classList.toggle('solid', scrollY > 24);
    const threshold = innerHeight * .32;
    let index = sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold);
    if (innerHeight + scrollY >= root.scrollHeight - 2) index = sections.length - 1;
    if (index < 0 || current === index) return;
    links[current].removeAttribute('aria-current');
    links[index].setAttribute('aria-current', 'location');
    current = index;
  }
  window.addEventListener('scroll', highlight, { passive: true });
  window.addEventListener('resize', highlight);
  document.addEventListener('translate', highlight);
  highlight();

  // Reveal once, only when content actually enters the viewport.
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('arrived');
      observer.unobserve(target);
    }
  });
  document.querySelectorAll('.reveal').forEach(node => observer.observe(node));

  for (const art of document.querySelectorAll('.art')) {
    const card = art.parentElement;
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || root.classList.contains('reduced')) return;
      const box = card.getBoundingClientRect();
      art.style.setProperty('--rx', ((e.clientY - box.top) / box.height - .5) * -18 + 'deg');
      art.style.setProperty('--ry', ((e.clientX - box.left) / box.width - .5) * 22 + 'deg');
    });
    card.addEventListener('pointerleave', () => art.removeAttribute('style'));
  }

  const film = $('#tabletop-film');
  if (film?.showModal) {
    const trailer = $('.tabletop-trailer');
    const video = film.querySelector('video');
    const error = film.querySelector('.tabletop-error');
    const chapters = [...film.querySelectorAll('.tabletop-chapters button')];

    function playFilm() {
      // Native controls remain available if the browser requires another tap.
      video.play().catch(() => {});
    }
    function loadFilm() {
      error.hidden = true;
      video.src = trailer.href;
      playFilm();
    }
    trailer.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      video.poster = trailer.querySelector('img').src;
      film.showModal();
      loadFilm();
    });
    for (const chapter of chapters) {
      chapter.addEventListener('click', () => {
        video.currentTime = Number(chapter.value);
        playFilm();
      });
    }
    video.addEventListener('timeupdate', () => {
      const current = chapters.findLast(button => Number(button.value) <= video.currentTime);
      for (const button of chapters) {
        if (button === current) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
    });
    video.addEventListener('error', () => { if (film.open) error.hidden = false; });
    error.querySelector('button').addEventListener('click', loadFilm);
    film.addEventListener('click', event => { if (event.target === film) film.close(); });
    film.addEventListener('close', () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    });
    window.addEventListener('pagehide', () => film.close());
  }

  // Synthetic traces for the miniature interval tool, not patient records.
  const plot = $('.plot');
  if (!plot) return;
  function trace(offset, amplitude) {
    let path = '';
    for (let x = 0; x <= 600; x++) {
      const t = (x + offset) % 158;
      const peak = (center, width) => Math.exp(-(((t - center) / width) ** 2));
      const y = 116 + amplitude * (10 * peak(58, 4) - 85 * peak(64, 3) + 45 * peak(70, 5) - 18 * peak(102, 13) - 7 * peak(27, 7));
      path += (x ? 'L' : 'M') + x + ' ' + (y + 2 * Math.sin(x * .1)).toFixed(1);
    }
    return path;
  }
  $('.reference').setAttribute('d', trace(0, 1));
  $('.prediction').setAttribute('d', trace(-4, .83));
  const visual = plot.closest('.wr-visual');
  new IntersectionObserver(([entry]) => {
    visual.classList.toggle('in-view', entry.isIntersecting);
  }).observe(visual);
  const a = $('#a'), b = $('#b');
  function measure(event) {
    if (event?.target === a) a.value = Math.min(+a.value, +b.value - 100);
    else b.value = Math.max(+b.value, +a.value + 100);
    visual.style.setProperty('--start', a.value);
    visual.style.setProperty('--end', b.value);
    $('.readout output').value = b.value - a.value + ' ms';
  }
  plot.addEventListener('input', measure);
  // A marker can be grabbed anywhere on its line, not only by the small ring.
  let drag;
  function moveMarker(event) {
    const box = plot.getBoundingClientRect();
    const value = (event.clientX - box.left) * 1000 / box.width;
    if (event.type === 'pointerdown') {
      drag = Math.abs(value - a.value) < Math.abs(value - b.value) ? a : b;
      plot.setPointerCapture(event.pointerId);
      drag.focus({preventScroll: true});
    }
    drag.value = value;
    measure({target: drag});
  }
  plot.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0 && e.target.tagName !== 'INPUT') moveMarker(e);
  });
  plot.addEventListener('pointermove', e => {
    if (plot.hasPointerCapture(e.pointerId)) moveMarker(e);
  });
  measure();
})();
