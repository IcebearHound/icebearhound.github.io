(() => {
  const $ = selector => document.querySelector(selector);
  const en = () => document.documentElement.lang === 'en';
  const sound = $('#sound');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let context;
  let bed;
  let pulse;

  // A quiet pad with a changing pentatonic melody. No media requests or
  // AudioContext until the listener explicitly turns on sound or starts a game.
  function unlock() {
    if (!AudioEngine) return;
    context ??= new AudioEngine();
    if (context.state === 'suspended') context.resume();
  }
  function note(midi, volume, attack, decay, bus = context?.destination) {
    if (!bus) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const now = context.currentTime;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(volume, now + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + attack + decay);
    oscillator.connect(envelope).connect(bus);
    oscillator.start();
    oscillator.stop(now + attack + decay);
  }
  function silence() {
    if (!bed) return;
    clearInterval(pulse);
    const fading = bed;
    bed = null;
    fading.gain.setTargetAtTime(0, context.currentTime, .12);
    setTimeout(() => fading.disconnect(), 750);
    sound.setAttribute('aria-pressed', 'false');
  }
  if (AudioEngine) sound.hidden = false;
  sound.addEventListener('click', () => {
    if (bed) return silence();
    closePlayer();
    unlock();
    sound.setAttribute('aria-pressed', 'true');
    bed = context.createGain();
    bed.connect(context.destination);
    const chords = [[38,45,54,61],[35,42,50,57],[31,38,47,54],[33,40,50,59]];
    const tune = [74,78,81,88,83,81,78,76,74,81,83,78,76,73,71,69];
    let beat = 0;
    function play() {
      if (beat % 4 === 0) {
        for (const key of chords[beat / 4]) note(key, .037, 1.7, 8, bed);
      }
      note(tune[beat], .032, .08, 4.5, bed);
      note(tune[beat] + 12, .005, .04, 2, bed);
      beat = (beat + 1) % tune.length;
    }
    play();
    pulse = setInterval(play, 1360);
  });

  let active;
  function closePlayer() {
    if (!active) return;
    active.panel.replaceChildren();
    active.panel.hidden = true;
    active.button.setAttribute('aria-expanded', 'false');
    active = null;
  }
  function labelPlayers() {
    for (const button of document.querySelectorAll('.track-toggle')) {
      const name = button.parentElement.querySelector('a').textContent;
      const label = name + (en() ? ' · NetEase Cloud Music player' : ' · 网易云音乐播放器');
      button.setAttribute('aria-label', label);
      const iframe = button.parentElement.querySelector('iframe');
      if (iframe) iframe.title = label;
    }
  }
  for (const track of document.querySelectorAll('.track-list li')) {
    const songId = new URL(track.querySelector('a').href).searchParams.get('id');
    const panel = document.createElement('div');
    panel.className = 'track-player';
    panel.id = 'player-' + songId;
    panel.hidden = true;
    const button = document.createElement('button');
    button.className = 'track-toggle';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<svg aria-hidden="true"><use href="#play"/></svg><svg aria-hidden="true"><use href="#close"/></svg>';
    button.addEventListener('click', () => {
      const wasOpen = active?.button === button;
      closePlayer();
      if (wasOpen) return;
      silence();
      const url = new URL('https://music.163.com/outchain/player');
      url.search = new URLSearchParams({type: '2', id: songId, auto: '0', height: '66'});
      const iframe = document.createElement('iframe');
      iframe.title = button.getAttribute('aria-label');
      iframe.width = '330';
      iframe.height = '86';
      iframe.src = url.href;
      panel.append(iframe);
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      active = { button, panel };
    });
    track.prepend(button);
    track.append(panel);
  }
  labelPlayers();
  document.addEventListener('translate', labelPlayers);

  // Star Echo: one additional note each round, with both sound and light cues.
  const intro = $('.game-intro');
  const field = $('.playfield');
  const start = $('#start');
  const again = $('#again');
  const exit = $('#stop');
  const level = $('.level');
  const stars = [...document.querySelectorAll('.constellation button')];
  let melody = [], position, phase = 'idle', timer;
  const limit = 7;
  const messages = {
    listen: ['记住亮起的星星', 'Watch the stars'],
    echo: ['轮到你了', 'Your turn'],
    next: ['答对了', 'Correct'],
    lost: ['记住的音符', 'Notes remembered'],
    won: ['星河已点亮', 'All stars lit']
  };
  function status(next = phase) {
    phase = field.dataset.phase = next;
    if (phase === 'idle') return;
    const cue = messages[phase][en() ? 1 : 0];
    const notes = en() ? (melody.length === 1 ? 'note' : 'notes') : '个音符';
    level.textContent = phase === 'lost' || phase === 'won'
      ? cue + ' · ' + (phase === 'won' ? limit : melody.length - 1) + ' / ' + limit
      : cue + ' · ' + (phase === 'echo' ? position + ' / ' : '') + melody.length + ' ' + notes;
    for (const star of stars) star.setAttribute('aria-disabled', String(phase !== 'echo'));
  }
  function flash(i) {
    note([62, 64, 66, 69, 71][i], .115, .015, 1.1);
    const star = stars[i];
    star.classList.add('lit');
    setTimeout(() => star.classList.remove('lit'), 360);
  }
  function round() {
    position = 0;
    melody.push(Math.floor(Math.random() * stars.length));
    status('listen');
    let i = 0;
    function cue() {
      if (i === melody.length) return status('echo');
      flash(melody[i++]);
      timer = setTimeout(cue, 690);
    }
    timer = setTimeout(cue, 650);
  }
  function begin() {
    closePlayer();
    silence();
    unlock();
    intro.hidden = again.hidden = true;
    field.hidden = false;
    melody = [];
    round();
    field.scrollIntoView({block: 'center'});
    stars[0].focus({preventScroll:true});
  }
  function finish() {
    clearTimeout(timer);
    status('idle');
    field.hidden = true;
    intro.hidden = false;
    if (!start.closest('[hidden]')) start.focus({preventScroll:true});
  }
  function choose(i) {
    if (phase !== 'echo') return;
    flash(i);
    if (i !== melody[position]) {
      status('lost');
    } else if (++position < melody.length) {
      return status();
    } else if (melody.length < limit) {
      status('next');
      timer = setTimeout(round, 800);
      return;
    } else {
      status('won');
    }
    again.hidden = false;
    again.focus({preventScroll: true});
  }
  stars.forEach((star, i) => star.addEventListener('click', () => choose(i)));
  field.addEventListener('keydown', e => {
    if (e.key === 'Escape') finish();
    if (!e.repeat && /^[1-5]$/.test(e.key)) choose(Number(e.key) - 1);
  });
  start.hidden = false;
  start.addEventListener('click', begin);
  again.addEventListener('click', begin);
  exit.addEventListener('click', finish);
  $('#games').addEventListener('gamechange', () => {
    if (phase !== 'idle' && $('#star-echo').hidden) finish();
  });
  document.addEventListener('translate', () => status());
  function stopAudio() {
    silence();
    closePlayer();
    if (phase !== 'idle') finish();
  }
  document.addEventListener('wr-film-open', stopAudio);
  $('#tabletop-film video')?.addEventListener('play', stopAudio);
  window.addEventListener('pagehide', stopAudio);
})();
