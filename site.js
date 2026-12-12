(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  root.classList.add('js');

  // Translate text nodes in place, keeping focus, links and interactive state intact.
  const strings = [...document.querySelectorAll('[data-en]')].map(node => [node, node.textContent]);
  const labels = [...document.querySelectorAll('[data-en-aria-label]')].map(node => [node, node.getAttribute('aria-label')]);
  const zhTitle = document.title;
  const description = $('meta[name="description"]');
  const zhDescription = description.content;
  const lang = $('#lang');
  const preference = 'icebear-portfolio-language';
  let initial = new URL(location.href).searchParams.get('lang');
  if (!['zh-CN', 'en'].includes(initial)) {
    try { initial = localStorage.getItem(preference); } catch {}
  }

  function translate(english) {
    root.lang = english ? 'en' : 'zh-CN';
    document.title = english ? 'IcebearHound · Software & Music' : zhTitle;
    description.content = english ? 'IcebearHound’s portfolio of research software, developer tools, networking, 3D reconstruction, original music and the JoPixelEX Minecraft mod.' : zhDescription;
    for (const [node, zh] of strings) node.textContent = english ? node.dataset.en : zh;
    for (const [node, zh] of labels) node.setAttribute('aria-label', english ? node.dataset.enAriaLabel : zh);
    document.dispatchEvent(new Event('translate'));
  }
  lang.hidden = false;
  lang.addEventListener('click', () => {
    translate(root.lang !== 'en');
    try { localStorage.setItem(preference, root.lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('lang', root.lang);
    try { history.replaceState(null, '', url); } catch {}
  });
  if (initial === 'en') translate(true);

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

  // Synthetic traces for the miniature interval tool, not patient records.
  const plot = $('.plot');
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
  const a = $('#a'), b = $('#b');
  function measure(event) {
    if (event?.target === a) a.value = Math.min(+a.value, +b.value - 100);
    else b.value = Math.max(+b.value, +a.value + 100);
    plot.style.setProperty('--a', a.value / 10 + '%');
    plot.style.setProperty('--b', b.value / 10 + '%');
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
