(() => {
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const stage = $('#pc');
  const films = [...stage.querySelectorAll('.feature-film')];
  const picks = [...stage.querySelectorAll('.film-picks a')];
  const dialog = $('#prologue');
  const switches = document.querySelectorAll('.audio');
  let index, onScreen = false, audible = false;

  // The gallery and both scenes share one opt-in audio context.
  const Engine = window.AudioContext || window.webkitAudioContext;
  let context, rain, hum, noise, tuning = 0;
  const playing = new Set();
  function silence() {
    for (const source of playing) source.stop();
    playing.clear();
  }
  function soundscape() {
    if (!context) return;
    if (document.hidden || (!onScreen && !dialog.open) || !audible) {
      silence();
      context.suspend();
      return;
    }
    context.resume();
    const now = context.currentTime;
    rain.frequency.setTargetAtTime(index ? 500 : 1600 + tuning * 6400, now, .08);
    hum.frequency.setTargetAtTime(index ? 54 : 82 + tuning * 53, now, .14);
  }
  function startSound() {
    context = new Engine();
    noise = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    rain = context.createBiquadFilter();
    const hiss = context.createGain();
    hiss.gain.value = .036;
    source.connect(rain).connect(hiss).connect(context.destination);
    source.start();
    hum = context.createOscillator();
    const gain = context.createGain();
    gain.gain.value = .03;
    hum.connect(gain).connect(context.destination);
    hum.start();
  }
  // Pitched transients and filtered noise use the same short envelope. Keep
  // scheduled notes cancellable so no stale knock survives a mute or retry.
  function tone(hz, delay = 0, length = .22, volume = .06, end = hz, type = 'sine') {
    if (!audible || document.hidden) return;
    const start = context.currentTime + delay;
    const source = type === 'noise' ? context.createBufferSource() : context.createOscillator();
    let voice = source;
    if (type === 'noise') {
      source.buffer = noise;
      voice = context.createBiquadFilter();
      voice.type = 'bandpass';
      source.connect(voice);
    } else source.type = type;
    voice.frequency.setValueAtTime(hz, start);
    voice.frequency.exponentialRampToValueAtTime(end, start + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    voice.connect(gain).connect(context.destination);
    playing.add(source);
    source.onended = () => playing.delete(source);
    source.start(start);
    source.stop(start + length);
  }
  function setSound(enabled) {
    if (enabled && !context) startSound();
    audible = enabled;
    for (const control of switches) control.setAttribute('aria-pressed', audible);
    soundscape();
  }
  for (const button of switches) {
    if (Engine) button.hidden = false;
    button.addEventListener('click', () => {
      setSound(!audible);
      tone(532);
    });
  }
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    soundscape();
  }).observe(stage);
  document.addEventListener('visibilitychange', soundscape);
  window.addEventListener('pagehide', () => context?.suspend());
  window.addEventListener('pageshow', soundscape);

  function select(next, remember = true) {
    index = (next + films.length) % films.length;
    films.forEach((film, i) => {
      film.classList.toggle('current', i === index);
      if (i === index) picks[i].setAttribute('aria-current', 'true');
      else picks[i].removeAttribute('aria-current');
    });
    $('.counter b').textContent = String(index + 1).padStart(2, '0');
    $('.counter').style.setProperty('--index', index);
    $('.film-strip [role=status]').textContent = picks[index].textContent.trim();
    if (remember) {
      try { history.replaceState(history.state, '', picks[index].hash); } catch {}
      tone(index ? 229 : 344);
    }
    soundscape();
  }
  function restore() {
    const at = picks.findIndex(pick => pick.hash === location.hash);
    if (at >= 0 || index === undefined) select(Math.max(0, at), false);
  }
  restore();
  window.addEventListener('hashchange', restore);
  $('.film-controls').hidden = $('.film-strip').hidden = false;
  picks.forEach((link, i) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(i);
  }));
  $('.film-index button:first-of-type').addEventListener('click', () => select(index - 1));
  $('.film-index button:last-of-type').addEventListener('click', () => select(index + 1));
  document.addEventListener('keydown', event => {
    if (!onScreen || !(stage.contains(event.target) || event.target === document.body)) return;
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    select(index + (event.key === 'ArrowRight' ? 1 : -1));
    if (picks.includes(event.target)) picks[index].focus({preventScroll: true});
  });
  let touch;
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && !event.target.closest('button,a') ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchend', event => {
    if (!touch) return;
    const x = event.changedTouches[0].clientX - touch.clientX;
    const y = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(x) > Math.max(50, Math.abs(y) * 1.6)) select(index - Math.sign(x));
  }, {passive: true});
  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || root.classList.contains('reduced')) return;
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty('--pan', (.5 - event.clientX / rect.width) * 16 + 'px');
    stage.style.setProperty('--tilt', ((rect.top - event.clientY) / rect.height + .5) * 10 + 'px');
  });
  function center() {
    stage.style.removeProperty('--pan');
    stage.style.removeProperty('--tilt');
  }
  stage.addEventListener('pointerleave', center);
  document.addEventListener('motionchange', center);

  const play = window.createPrologue(dialog, {
    tone, silence,
    static(level) {
      tuning = level;
      soundscape();
    }
  });
  const prompt = $('#sound-prompt');
  function enter() {
    if (prompt.open) prompt.close();
    dialog.showModal();
    play(index ? 'floor' : 'air');
    document.dispatchEvent(new Event('prologuechange'));
  }
  $('.enter').addEventListener('click', () => {
    if (audible || !Engine) return enter();
    prompt.className = index ? 'floor' : 'air';
    prompt.showModal();
  });
  $('#sound-prompt .primary').addEventListener('click', () => {
    setSound(true);
    enter();
  });
  $('#sound-prompt .silent').addEventListener('click', enter);
  dialog.addEventListener('close', () => {
    document.dispatchEvent(new Event('prologuechange'));
  });
})();
