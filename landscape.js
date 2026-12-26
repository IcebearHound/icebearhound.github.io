(() => {
  const layer = document.querySelector('.landscape');
  const names = ['cloud-sea', 'aurora', 'orbit', 'sunrise'];
  const preference = 'icebear-portfolio-scene';
  let painting = layer.querySelector('.painting');
  const still = painting.querySelector('img');
  const hound = painting.querySelector('.cloud-hound');
  let index = 0;
  try {
    const saved = sessionStorage.getItem(preference);
    // Older tabs used 0, 1 and 2 for Aurora, Stargazing and Daybreak.
    const legacyName = ['aurora', 'orbit', 'sunrise'][saved];
    index = Math.max(0, names.indexOf(legacyName || saved));
  } catch {}
  if (index) still.src = './assets/' + names[index] + '.webp';
  hound.hidden = index !== 0;

  // The gallery and release notes share the composition, not the animation.
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const world = document.querySelector('.world');
  const controls = hero.querySelector('.scenes');
  const reduced = () => document.documentElement.classList.contains('reduced');
  const first = names[index];
  const images = new Map();
  function load(name) {
    if (!images.has(name)) {
      const image = name === first ? still : name === 'cloud-hound' ? hound : new Image();
      if (!image.src) {
        image.alt = '';
        image.src = './assets/' + name + '.webp';
      }
      // Waiting for decode() on a detached texture can stall the first frame
      // in a local-file preview. The load event also works without a server.
      const ready = image.complete ? Promise.resolve() : new Promise(resolve => {
        image.onload = image.onerror = resolve;
      });
      images.set(name, ready.then(() => {
        image.onload = image.onerror = null;
        if (!image.naturalWidth) {
          images.delete(name);
          throw new Error('Cannot load ' + name);
        }
        return image;
      }));
    }
    return images.get(name);
  }

  const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
  let visible = false, frame, last, nextFrame, time = 0;
  let motion, pending, revision = 0, transition;
  const active = () => visible && !document.hidden && !reduced();

  async function prepare(name) {
    if (!active() || typeof createSky !== 'function') return null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    try {
      const draw = await createSky(name, ctx, load);
      return {canvas, ctx, draw};
    } catch (error) {
      // A missing weather texture must not break the painting or selector.
      console.warn('Could not load the animated landscape:', name, error);
      return null;
    }
  }

  function fit() {
    if (!motion || !active()) return;
    const {canvas, ctx, draw} = motion;
    const width = Math.min(1672, Math.ceil(painting.clientWidth * Math.min(devicePixelRatio, 1.5)));
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 941 / 1672);
      ctx.setTransform(width / 1672, 0, 0, canvas.height / 941, 0, 0);
    }
    draw(time, pointer);
  }

  // Draw just the transparent weather layer. Never resample the foreground.
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now < nextFrame - 1) return;
    nextFrame = Math.max(now, nextFrame + 1000 / 30);
    const dt = Math.min((now - last) / 1000, .1);
    last = now;
    time += dt;
    const follow = 1 - Math.exp(-dt * 4);
    pointer.x += (pointer.toX - pointer.x) * follow;
    pointer.y += (pointer.toY - pointer.y) * follow;
    if (transition?.motion && transition.fade.playState !== 'finished') {
      transition.motion.draw(transition.time + time, pointer);
    }
    motion.draw(time, pointer);
  }

  async function sync() {
    cancelAnimationFrame(frame);
    const request = ++revision;
    world.classList.toggle('live', active());
    if (!active()) transition?.close();
    const spirit = index === 0 && painting.querySelector('.cloud-hound');
    if (reduced()) {
      if (motion) motion.canvas.hidden = true;
      if (spirit) spirit.hidden = false;
      return;
    }
    if (!active()) return;
    if (!motion) {
      // A slow load must not restart motion after a swipe or a tab switch.
      pending ??= prepare(names[index]);
      const ready = await pending;
      if (request !== revision || !ready) return;
      motion = ready;
      painting.append(motion.canvas);
    }
    fit();
    motion.canvas.hidden = false;
    if (spirit) spirit.hidden = true;
    last = performance.now();
    nextFrame = last + 1000 / 30;
    frame = requestAnimationFrame(animate);
  }

  function shade() {
    const progress = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * .65)));
    world.style.setProperty('--away', progress);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .12;
    shade();
    if (visible) window.addEventListener('scroll', shade, {passive: true});
    else window.removeEventListener('scroll', shade);
    sync();
  }, {threshold: .12}).observe(hero);
  // Reserve real space below the translated introduction on small screens.
  // offsetTop ignores the entrance and scroll transforms.
  const intro = hero.querySelector('.intro');
  const actions = intro.querySelector('.actions');
  function layout() {
    world.style.setProperty('--copy-end', intro.offsetTop + actions.offsetTop + actions.offsetHeight + 'px');
    shade();
  }
  layout();
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(intro);
  new ResizeObserver(fit).observe(layer);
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

  // Keep both skies in motion. The silhouettes trade places behind a passing
  // bank of cloud instead of leaving two translucent bears on the same ridge.
  function dissolve(previous) {
    const release = () => {
      previous.remove();
      previous.replaceChildren();
    };
    if (!active()) return release();
    const cloud = document.createElement('div');
    cloud.className = 'passing-cloud';
    layer.append(cloud);
    const beat = 300;
    const fade = previous.animate({opacity: [1, 0]}, {delay: beat, duration: beat, fill: 'both'});
    const crossing = cloud.animate({
      opacity: [0, .12, .96, .12, 0],
      transform: ['translate(10%, 19%)', 'translate(-10%, -19%)']
    }, beat * 3);
    function close() {
      crossing.onfinish = null;
      crossing.cancel();
      fade.cancel();
      cloud.remove();
      release();
      transition = null;
    }
    crossing.onfinish = close;
    transition = {motion, time, fade, close};
  }

  let wanted = index;
  async function change(step) {
    wanted = (wanted + step + names.length) % names.length;
    const target = wanted;
    if (target === index) return;
    const weather = active() ? prepare(names[target]) : null;
    let image;
    try { [image] = await Promise.all([load(names[target]), weather]); }
    catch {
      if (target === wanted) wanted = index;
      return;
    }
    if (target !== wanted || index === target) return;

    transition?.close();
    const previous = painting;
    painting = previous.cloneNode(false);
    painting.append(image);
    if (!target) {
      const spirit = hound.cloneNode();
      spirit.hidden = false;
      painting.append(spirit);
    }
    layer.prepend(painting);
    dissolve(previous);

    index = target;
    time = 0;
    motion = null;
    pending = weather;
    showScene();
    try { sessionStorage.setItem(preference, names[index]); } catch {}
    sync();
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
