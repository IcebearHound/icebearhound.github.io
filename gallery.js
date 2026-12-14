(() => {
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const local = (zh, en) => root.lang === 'en' ? en : zh;
  const stage = $('#pc');
  const films = [...stage.querySelectorAll('.feature-film')];
  const picks = [...stage.querySelectorAll('.film-picks a')];
  const radio = $('#radio');
  const intercom = $('#intercom');
  const audio = $('.audio');
  let index, onScreen = false;

  // Build a quiet loop of rain and electrical hum only after the visitor opts in.
  const Engine = window.AudioContext || window.webkitAudioContext;
  let context, rain, hum;
  function soundscape() {
    if (!context) return;
    if (document.hidden || !onScreen || audio.getAttribute('aria-pressed') !== 'true') {
      context.suspend();
      return;
    }
    context.resume();
    const now = context.currentTime;
    rain.frequency.setTargetAtTime(index ? 400 : 2100, now, .4);
    hum.frequency.setTargetAtTime(index ? 54 : 82, now, .5);
  }
  function startSound() {
    context = new Engine();
    const noise = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - .5) * .09;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    rain = context.createBiquadFilter();
    source.connect(rain).connect(context.destination);
    source.start();
    hum = context.createOscillator();
    const gain = context.createGain();
    gain.gain.value = .03;
    hum.connect(gain).connect(context.destination);
    hum.start();
  }
  function tone(hz, delay = 0, length = .22) {
    if (audio.getAttribute('aria-pressed') !== 'true') return;
    const wave = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    wave.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.06, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    wave.connect(gain).connect(context.destination);
    wave.start(start);
    wave.stop(start + length);
  }
  if (Engine) audio.hidden = false;
  audio.addEventListener('click', () => {
    if (!context) startSound();
    audio.setAttribute('aria-pressed', audio.getAttribute('aria-pressed') !== 'true');
    soundscape();
    tone(532);
  });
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

  // The prologues are self-contained scenes written for the gallery.
  function showResult(dialog, finished) {
    dialog.querySelector('.outcome').hidden = !finished;
    for (const node of dialog.querySelectorAll('.tuner,.clue,.choice,.message,#broadcast')) node.hidden = finished;
    if (finished) dialog.querySelector('.retry').focus({preventScroll: true});
  }

  const dial = $('#dial');
  const send = $('#broadcast');
  const lock = $('#lock');
  const target = 999;
  const waveform = $('.scope path');
  let waveFrame;
  function drawWave(time = 0) {
    cancelAnimationFrame(waveFrame);
    const noise = Math.min(1, Math.abs(+dial.value - target) / 15);
    let d = '';
    for (let x = 0; x <= 450; x += 2) {
      const clean = Math.sin(x * .073 - time / 260) * 25;
      const staticWave = 29 * Math.sin(x * 12.73 + time / 51) * Math.cos(x * 3.45 + time / 79);
      const y = 42 + (1 - noise) * clean + noise * staticWave;
      d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }
    waveform.setAttribute('d', d);
    if (radio.open && !root.classList.contains('reduced')) waveFrame = requestAnimationFrame(drawWave);
  }
  function tune() {
    const frequency = (+dial.value / 10).toFixed(1);
    $('.scope output').textContent = frequency;
    dial.setAttribute('aria-valuetext', frequency + ' MHz');
    const ready = +dial.value === target;
    if (ready && send.disabled) tone(880);
    send.disabled = !ready;
    lock.textContent = ready ? local('已锁频', 'Locked') : local('搜索中', 'Tuning');
    drawWave();
  }
  function resetDial() {
    showResult(radio, false);
    $('#radio .channel span').textContent = '/ 23:59';
    dial.value = dial.defaultValue;
    tune();
    dial.focus();
  }
  dial.addEventListener('input', tune);
  $('.tuner button:first-child').addEventListener('click', () => { dial.stepDown(); tune(); });
  $('.tuner button:last-child').addEventListener('click', () => { dial.stepUp(); tune(); });
  send.addEventListener('click', () => {
    tone(660);
    tone(660, .25);
    tone(990, .5, 1.2);
    lock.textContent = local('已送出', 'On air');
    $('#radio .channel span').textContent = '/ 00:00';
    showResult(radio, true);
  });
  $('#radio .retry').addEventListener('click', resetDial);

  let matching = false;
  function nextCall() {
    showResult(intercom, false);
    $('#intercom .message').textContent = matching
      ? local('短信 · 我穿了件黄色雨衣，已经到七楼了。', 'Text · I’m in a yellow raincoat. I’m on seven.')
      : local('短信 · 我今天穿蓝色雨衣。五分钟后到七楼。', 'Text · Blue raincoat today. I’ll be on seven in five minutes.');
    $('#intercom .choice button').focus();
    tone(482);
    tone(607, .18);
  }
  function answer(open) {
    const correct = open === matching;
    const verdict = $('#intercom .receipt');
    verdict.textContent = open ? local('门已打开', 'Door opened') : local('门仍然关着', 'Door kept shut');
    $('#call-result').textContent = matching
      ? open
        ? local('黄色雨衣，七楼。来人把交班簿递给你，今晚可以早些休息了。', 'Yellow coat, seventh floor. Your relief takes the logbook. An early night for once.')
        : local('来电、短信和监控都对得上。你让接班人在门外等了一夜。', 'All three sources agreed. Your relief spent the night waiting outside.')
      : open
        ? local('门外只剩一件空荡荡的黄雨衣。五分钟后，穿蓝雨衣的同事才到。', 'An empty yellow coat hangs in the doorway. Five minutes later, your colleague arrives in blue.')
        : local('黄雨衣转身消失了。五分钟后，穿蓝雨衣的同事准时到达。', 'The yellow figure disappears. Five minutes later your colleague arrives, wearing blue.');
    tone(correct ? 622 : 155, 0, .55);
    showResult(intercom, true);
  }
  $('.choice button:first-child').addEventListener('click', () => answer(false));
  $('.choice button:last-child').addEventListener('click', () => answer(true));
  $('#intercom .retry').addEventListener('click', () => {
    matching = !matching;
    nextCall();
  });
  $('.enter').addEventListener('click', () => {
    const dialog = index ? intercom : radio;
    if (dialog === intercom) {
      matching = false;
      nextCall();
    }
    dialog.showModal();
    document.dispatchEvent(new Event('prologuechange'));
    if (dialog === radio) resetDial();
  });
  for (const dialog of [radio, intercom]) {
    dialog.addEventListener('close', () => {
      cancelAnimationFrame(waveFrame);
      document.dispatchEvent(new Event('prologuechange'));
    });
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
  }
})();
