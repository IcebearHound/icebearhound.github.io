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

  // On the gallery and release notes the paper and sky stay still.
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const world = document.querySelector('.world');
  const layer = world.querySelector('.landscape');
  const painting = layer.querySelector('.painting');
  const paper = painting.querySelector('img');
  const controls = hero.querySelector('.scenes');
  const reduced = () => document.documentElement.classList.contains('reduced');

  // Each scene contributes a colour wash and weather to the SAME scroll.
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
  const vapour = new Image();
  vapour.src = './assets/ink/vapour.webp';
  const pointer = {x: 0, y: 0, toX: 0, toY: 0};
  let draw, frame, last, nextFrame, time = 0, visible = false;

  function fit() {
    if (!draw) return;
    const width = Math.min(paper.naturalWidth, Math.ceil(painting.clientWidth * devicePixelRatio));
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * paper.naturalHeight / paper.naturalWidth);
    }
    draw(time, weights, pointer);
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
    draw(time, weights, pointer);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (reduced()) {
      weights.forEach((_, i) => { weights[i] = Number(i === index); });
      velocity.fill(0);
      time = pointer.x = pointer.y = 0;
    }
    if (!visible || document.hidden || !paper.naturalWidth || typeof createInkSky !== 'function') return;
    if (!draw) {
      const ctx = canvas.getContext('2d', {alpha: false});
      if (!ctx) return;
      draw = createInkSky(ctx, paper, vapour);
      fit();
      painting.append(canvas);
    } else fit();
    if (reduced()) return;
    last = performance.now();
    nextFrame = last + 1000 / 30;
    frame = requestAnimationFrame(animate);
  }

  // Keep the paper light behind the introduction and dark behind the projects.
  const intro = hero.querySelector('.intro');
  const actions = intro.querySelector('.actions');
  function shade() {
    world.style.setProperty('--edge', hero.offsetHeight - scrollY + 'px');
  }
  function layout() {
    world.style.setProperty('--copy-end', intro.offsetTop + actions.offsetTop + actions.offsetHeight + 'px');
    shade();
  }
  layout();
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(intro);
  new ResizeObserver(fit).observe(layer);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    shade();
    if (visible) window.addEventListener('scroll', shade, {passive: true});
    else window.removeEventListener('scroll', shade);
    sync();
  }).observe(hero);
  paper.addEventListener('load', sync, {once: true});
  vapour.addEventListener('load', fit, {once: true});
  document.addEventListener('motionchange', sync);
  document.addEventListener('visibilitychange', sync);
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.toX = 2 * (e.clientX / innerWidth - .5);
    pointer.toY = 2 * (e.clientY / innerHeight - .5);
  });
  hero.addEventListener('pointerleave', () => { pointer.toX = pointer.toY = 0; });

  function showScene() {
    document.body.dataset.scene = names[index];
    controls.style.setProperty('--index', index);
    controls.querySelector('b').textContent = '0' + (index + 1);
    controls.querySelectorAll('.scene-title span').forEach((el, i) => el.hidden = i !== index);
  }
  function change(step) {
    index = (index + step + names.length) % names.length;
    showScene();
    try { sessionStorage.setItem(preference, names[index]); } catch {}
    if (reduced()) sync();
  }
  showScene();
  controls.hidden = false;
  controls.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', () => change(i ? 1 : -1)));
  controls.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') change(e.key === 'ArrowLeft' ? -1 : 1);
  });
  const onControl = e => e.target.closest('a, button');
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
