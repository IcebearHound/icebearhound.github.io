(() => {
  const names = ['cloud-sea', 'aurora', 'orbit', 'sunrise'];
  const preference = 'icebear-portfolio-scene';
  let index = 0;
  try {
    const saved = sessionStorage.getItem(preference);
    // The original three-scene selector stored numbers rather than names.
    const legacy = ['aurora', 'orbit', 'sunrise'][saved];
    index = Math.max(0, names.indexOf(legacy || saved));
  } catch {}
  document.body.dataset.scene = names[index];

  // The gallery and release notes only need the selected sky colour.
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const world = document.querySelector('.world');
  const layer = world.querySelector('.landscape');
  const painting = layer.querySelector('.painting');
  const range = painting.querySelector('img');
  const pair = painting.querySelector('.watchers');
  const ledge = painting.querySelector('.ledge');
  const controls = hero.querySelector('.scenes');
  const sound = document.getElementById('sound');
  const playing = () => sound.getAttribute('aria-pressed') === 'true';
  const reduced = () => document.documentElement.classList.contains('reduced');

  // All four skies share the same mountains and the same clock.
  // A critically damped spring keeps both the mix and its velocity continuous
  // when a new gesture interrupts a transition, including 04 ↔ 01.
  const weights = names.map((_, i) => Number(i === index));
  const velocity = names.map(() => 0);
  function blend(dt) {
    const rate = 5.8;
    const decay = Math.exp(-rate * dt);
    for (let i = 0; i < weights.length; i++) {
      const goal = Number(i === index);
      const offset = weights[i] - goal;
      const slope = velocity[i] + rate * offset;
      weights[i] = goal + (offset + slope * dt) * decay;
      velocity[i] = (velocity[i] - rate * slope * dt) * decay;
    }
  }

  const canvas = document.createElement('canvas');
  const hound = new Image();
  hound.src = './assets/sky/phantom.webp';
  const pointer = {x: 0, y: 0, toX: 0, toY: 0};
  let draw, frame, last, nextFrame, time = 0, crop = 0, visible = false;
  const lightWidth = 1120;
  let movingLimit = Infinity, samples = 0, elapsed = 0;

  function fit() {
    if (!draw) return;
    samples = elapsed = 0;
    // Keep the eclipse below the menu when the top of the painting is cropped.
    crop = Math.min(1, Math.max(0, 5 * (1 - layer.clientHeight / painting.clientHeight)));
    const width = Math.min(range.naturalWidth, Math.ceil(painting.clientWidth * devicePixelRatio),
      reduced() ? Infinity : movingLimit);
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * range.naturalHeight / range.naturalWidth);
    }
    draw(time, weights, pointer, playing(), crop);
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now < nextFrame - 1) return;
    // Spend the extra frames while the sky is changing; idle mist runs at 30.
    const fps = weights[index] < .99 ? 60 : 30;
    nextFrame = Math.max(now, nextFrame + 1000 / fps);
    const dt = Math.min((now - last) / 1000, .1);
    last = now;
    time += dt;
    blend(dt);
    const follow = 1 - Math.exp(-dt * 3);
    pointer.x += (pointer.toX - pointer.x) * follow;
    pointer.y += (pointer.toY - pointer.y) * follow;
    // If even the resting sky can't sustain 23 fps, cut the moving pixel
    // budget once. Never resize during a blend or downsample a still.
    if (canvas.width > lightWidth && weights[index] > .999) {
      elapsed += dt;
      if (++samples === 36) {
        const slow = samples / elapsed < 23;
        samples = elapsed = 0;
        if (slow) {
          movingLimit = lightWidth;
          return fit();
        }
      }
    }
    draw(time, weights, pointer, playing(), crop);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (reduced()) {
      weights.forEach((_, i) => { weights[i] = Number(i === index); });
      velocity.fill(0);
      time = pointer.x = pointer.y = 0;
    }
    if (!visible || document.hidden) return;
    if (!draw) {
      if (![range, pair, ledge].every(img => img.complete && img.naturalWidth)) return;
      if (typeof createCloudSky !== 'function' || typeof createCompanions !== 'function') return;
      const ctx = canvas.getContext('2d', {alpha: false});
      if (!ctx) return;
      draw = createCloudSky(ctx, range, pair, hound, ledge);
      fit();
      painting.append(canvas);
    } else fit();
    if (reduced()) return;
    last = performance.now();
    nextFrame = last + 1000 / 30;
    frame = requestAnimationFrame(animate);
  }

  // Let the picture dim under the projects without darkening the hero.
  function shade() {
    world.style.setProperty('--edge', hero.offsetHeight - scrollY + 'px');
  }
  const intro = hero.querySelector('.intro');
  const actions = intro.querySelector('.actions');
  const inscription = hero.querySelector('.inscription');
  const notes = hero.querySelector('#colophon');
  const poems = notes.querySelectorAll('article');
  const back = notes.querySelector('button');
  // Lay out the same lines vertically in the sky and horizontally in the
  // reading view. Keep every stanza mounted so a reversal can fade it back in.
  const stanzas = Array.from(poems, poem => {
    const stanza = inscription.querySelector('template').content.firstElementChild.cloneNode(true);
    for (const line of poem.querySelectorAll('h2 span')) {
      stanza.querySelector('.verses').append(line.cloneNode(true));
    }
    stanza.querySelector('.imprint span').textContent = poem.querySelector('.credit span').textContent;
    inscription.append(stanza);
    return stanza;
  });
  function positionHorizon() {
    const end = intro.offsetTop + actions.offsetTop + actions.offsetHeight;
    world.style.setProperty('--copy-end', end + 'px');
    hero.style.setProperty('--copy-end', end + 'px');
  }
  // Setting --copy-end resizes the observed landscape on portrait screens.
  // Write it outside the observer delivery cycle, including on rotation.
  new ResizeObserver(() => requestAnimationFrame(positionHorizon)).observe(intro);
  new ResizeObserver(shade).observe(hero);
  const resize = new ResizeObserver(fit);
  resize.observe(painting);
  resize.observe(layer);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    shade();
    if (visible) window.addEventListener('scroll', shade, {passive: true});
    else window.removeEventListener('scroll', shade);
    sync();
  }).observe(hero);
  for (const img of [range, pair, ledge]) img.addEventListener('load', sync, {once: true});
  hound.addEventListener('load', () => {
    if (reduced() && visible && !document.hidden) fit();
  }, {once: true});
  // With motion off, update the headphone light once per change, not on a loop.
  new MutationObserver(() => {
    if (reduced() && visible && !document.hidden) fit();
  }).observe(sound, {attributeFilter: ['aria-pressed']});
  document.addEventListener('motionchange', sync);
  document.addEventListener('visibilitychange', sync);
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.toX = 2 * (e.clientX / innerWidth - .5);
    pointer.toY = 2 * (e.clientY / innerHeight - .5);
  });
  hero.addEventListener('pointerleave', () => { pointer.toX = pointer.toY = 0; });

  // Reading occupies the same space as the intro. Leave the camera, sky
  // clock and scene controls alone, even when paging through all four poems.
  function read(open) {
    intro.inert = open;
    notes.hidden = !open;
    inscription.hidden = open;
    (open ? back : inscription).focus({preventScroll: true});
  }
  inscription.addEventListener('click', () => read(true));
  back.addEventListener('click', () => read(false));
  function showScene() {
    document.body.dataset.scene = names[index];
    controls.style.setProperty('--index', index);
    controls.querySelector('b').textContent = '0' + (index + 1);
    controls.querySelectorAll('.scene-title span').forEach((el, i) => el.hidden = i !== index);
    poems.forEach((el, i) => el.hidden = i !== index);
    stanzas.forEach((el, i) => el.classList.toggle('current', i === index));
  }
  function change(step) {
    samples = elapsed = 0;
    index = (index + step + names.length) % names.length;
    showScene();
    try { sessionStorage.setItem(preference, names[index]); } catch {}
    if (reduced()) sync();
  }
  showScene();
  controls.hidden = false;
  inscription.hidden = false;
  controls.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', () => change(i ? 1 : -1)));
  document.addEventListener('keydown', e => {
    if (!visible || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    // WebKit can leave focus on the body after a click on a scene arrow.
    // Keep reading keys active there, without taking keys from other controls.
    const focus = document.activeElement;
    const reading = !notes.hidden;
    const local = focus.closest('.scenes, .inscription, .colophon') || (reading && focus === document.body);
    if (e.key === 'Escape' && reading && (local || focus.closest('#lang, #sound'))) read(false);
    if (local && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) change(e.key === 'ArrowLeft' ? -1 : 1);
  });
  const onControl = e => e.target.closest('a, button, .colophon');
  hero.addEventListener('click', e => {
    if (!onControl(e) && window.getSelection().isCollapsed) change(1);
  });

  // Count a trackpad burst once, including its inertial tail. Never trap page scroll.
  let lastWheel = 0, distance = 0;
  hero.addEventListener('wheel', e => {
    if (onControl(e) || e.ctrlKey || e.metaKey || e.deltaY <= Math.abs(e.deltaX)) return;
    if (e.timeStamp - lastWheel > 300) distance = 0;
    lastWheel = e.timeStamp;
    if (distance >= 40) return;
    distance += e.deltaMode ? 40 : e.deltaY;
    if (distance >= 40) change(1);
  }, { passive: true });

  let touch;
  hero.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !onControl(e) ? e.touches[0] : null;
  }, { passive: true });
  hero.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (dy > Math.max(55, 1.5 * Math.abs(dx))) change(1);
    else if (Math.abs(dx) > Math.max(55, 2 * Math.abs(dy))) change(dx > 0 ? -1 : 1);
    else return;
    if (e.cancelable) e.preventDefault(); // Do not also count the compatibility click.
  });
})();
