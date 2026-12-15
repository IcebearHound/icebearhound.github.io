// Standalone prologues for the gallery. All clues have a silent equivalent.
window.createPrologue = function (dialog, sound) {
  const $ = selector => dialog.querySelector(selector);
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  const reduced = () => document.documentElement.classList.contains('reduced');
  const {tone, silence} = sound;
  const still = $('.still');
  const subtitle = $('#subtitle');
  const decisions = $('.decisions');
  const dial = $('#dial');
  let frame, timers = [];

  function later(ms, callback) {
    timers.push(setTimeout(callback, ms));
  }
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    silence();
    cancelAnimationFrame(frame);
    sound.static(0);
  }
  dialog.addEventListener('close', stop);

  function shot(number, source, time, description, line) {
    $('.objects').hidden = number !== 0 || !dialog.classList.contains('air');
    still.dataset.shot = number;
    still.setAttribute('aria-label', description);
    $('.source').textContent = source;
    $('.stamp').textContent = time;
    subtitle.textContent = line;
    if (!reduced()) still.animate([
      {filter: 'brightness(.1) contrast(2)', transform: 'translateY(-3%) scale(1.1)'},
      {filter: 'brightness(.55)', transform: 'translateY(1%) scale(1.04)', offset: .26},
      {}
    ], {duration: number === 3 ? 530 : 240});
    tone(3400, 0, .15, .08, 300, 'noise');
  }

  function story(chapter, title, text, hint = '') {
    $('.chapter').textContent = chapter;
    $('h3').textContent = title;
    $('.narrative').textContent = text;
    $('.instruction').textContent = hint;
    decisions.replaceChildren();
    dialog.scrollTop = 0;
    $('h3').focus({preventScroll: true});
  }

  function action(icon, label, run, primary = false) {
    const button = document.createElement('button');
    button.innerHTML = '<svg aria-hidden="true"><use href="#' + icon + '"/></svg>';
    button.append(label);
    if (primary) button.className = 'primary';
    button.addEventListener('click', run);
    decisions.append(button);
    return button;
  }

  function dread() {
    tone(138, 0, 2.8, .12, 31, 'triangle');
    tone(134, .04, 2.4, .07, 33);
    tone(3700, .16, 1.7, .085, 250, 'noise');
    tone(700, .8, 2.2, .06, 2200, 'noise');
  }

  // Dead Air: the same transport switches between a 0.1 MHz receiver
  // and a twelve-second recording. Only the player can move the tape.
  let frequency, tape, heard, answered, viewing, transmit;
  const locked = () => frequency === 999;
  const studio = 'STUDIO 01';
  function monitor(close) {
    shot(close ? 2 : 1, 'CAM 02', close ? '23:59:59' : '23:59:47',
      close ? t('人影已经贴近镜头，头歪向一边。', 'A figure with its head bent sideways fills the frame.')
        : t('走廊尽头站着一个人。', 'A lone figure at the end of the hall.'),
      close ? t('它把耳朵贴在了播音室的门上。', 'Its ear is pressed to the studio door.')
        : t('值班表上，今晚只有你。', 'Only your name is on the roster tonight.'));
    if (close) {
      tone(380, .15, 1.1, .095, 1850, 'noise');
      tone(130, .3, 1.5, .07, 68, 'triangle');
    }
  }
  function showDesk(line) {
    viewing = false;
    shot(0, studio, '23:59:47',
      t('红电话、走廊监视器和一台盘式录音机。', 'A red phone, a corridor monitor and a reel-to-reel deck.'), line);
  }

  function drawWave(time = 0) {
    cancelAnimationFrame(frame);
    const noise = Math.min(1, Math.abs(frequency - 999) / 14);
    let path = '';
    for (let x = 0; x <= 400; x += 2) {
      const clean = Math.sin(x * .095 - time / 260) * 15;
      const hiss = Math.sin(x * 12.73 + time / 51) * Math.cos(x * 3.45 + time / 79) * 22;
      const voice = Math.sin(x * 1.9) * (5 + 17 * Math.cos(x * .043 + dial.value * .6) ** 6);
      const y = 24 + (tape ? voice : clean * (1 - noise) + hiss * noise);
      path += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }
    $('.meter path').setAttribute('d', path);
    if (!tape && !reduced() && dialog.open) frame = requestAnimationFrame(drawWave);
  }

  function meter(value, status, active) {
    $('.meter output').textContent = value;
    dial.setAttribute('aria-valuetext', value);
    $('#lock').textContent = status;
    $('.meter').classList.toggle('active', active);
    drawWave();
  }

  function tune() {
    if (tape) {
      const second = +dial.value;
      const clue = second <= 3;
      if (clue && !heard) {
        heard = true;
        dread();
        $('.instruction').textContent = t('已记下切麦方法。返回收音机，锁定 99.9 MHz。', 'Mic override found. Return to the radio and tune to 99.9 MHz.');
      }
      subtitle.textContent = clue
        ? t('「切掉话筒。只送钟声。它在学我说话。」', '“Cut the mic. Send only the chime. It’s learning my voice.”')
        : second <= 8 ? t('「我是……一分钟后的你。」', '“It’s me. You, one minute from now.”')
          : t('〔倒放的报时声里，有人正在吸气。〕', '[A breath between the backwards chimes.]');
      meter('00:00:' + String(second).padStart(2, '0'), t('磁带', 'TAPE'), clue);
      tone(200 + 45 * second, 0, .23, .035, 126, 'triangle');
      return;
    }
    const previous = frequency;
    frequency = +dial.value;
    const distance = Math.abs(frequency - 999);
    $('.objects').classList.toggle('near', locked());
    sound.static(Math.min(1, distance / 15));
    meter((frequency / 10).toFixed(1) + ' MHz', locked() ? t('已锁频', 'LOCK') : t('搜索中', 'SCAN'), locked());
    transmit.disabled = !locked();
    if (viewing && (previous === 999) !== locked()) monitor(locked());
    if (locked()) {
      tone(880);
      if (!viewing) subtitle.textContent = t('〔信号锁定。门外的脚步也停了。〕', '[Signal locked. The footsteps stop.]');
    } else if (!viewing && (previous === 999 || previous === 1000 || frequency === 1000)) {
      subtitle.textContent = frequency === 1000 ? t('「这里是东汀。今天是 1999 年 12 月 32 日。」', '“Dongting calling. It’s December 32, 1999.”') : '';
    }
  }
  dial.addEventListener('input', tune);
  const down = $('.tuner button:first-child'), up = $('.tuner button:last-child');
  down.onclick = () => { dial.stepDown(); tune(); };
  up.onclick = () => { dial.stepUp(); tune(); };
  function transport(rewind) {
    tape = rewind;
    dial.min = rewind ? 0 : 970;
    dial.max = rewind ? 12 : 1030;
    dial.value = rewind ? 12 : frequency;
    dial.setAttribute('aria-label', rewind ? t('磁带位置', 'Tape position') : t('接收频率', 'Frequency'));
    down.setAttribute('aria-label', rewind ? t('倒退一秒', 'Back one second') : t('降低频率', 'Tune down'));
    up.setAttribute('aria-label', rewind ? t('前进一秒', 'Forward one second') : t('提高频率', 'Tune up'));
    tune();
  }

  function rewind() {
    stop();
    shot(2, 'VTR 01', '2000 / 01 / 01', t('磁带里的人影歪头望向镜头。', 'On tape, a figure cranes its head toward the camera.'), '');
    story(t('录音日期  /  2000.01.01', 'TAPE  /  JAN 01, 2000'), t('明天的磁带', 'Tomorrow’s tape'),
      t('标签是你的笔迹。「从第三秒听起。」', 'Your handwriting on the label: “Listen from the third second.”'),
      t('向左拖动磁带，倒回 00:00:03。', 'Drag the tape left to 00:00:03.'));
    action('retry', t('返回收音机', 'Back to radio'), receiver, true);
    transport(true);
    dial.focus({preventScroll: true});
  }
  function receiver() {
    stop();
    $('.instruments').hidden = false;
    showDesk(answered ? t('「替我报时。就说一句，新年快乐。」', '“Take the shift. Just say Happy New Year.”')
      : t('〔红电话响了。来电号码是本机。〕', '[The red phone rings. It’s your own number.]'));
    story(t('东汀授时台  /  1999.12.31', 'DONGTING  /  DEC 31, 1999'), t('零点前十三秒', 'Thirteen seconds'),
      t('你独自值夜。窗外的烟花停在半空，秒针卡在第 47 秒。', 'You’re alone on shift. Fireworks hang in the sky. The second hand is stuck at 47.'),
      answered || heard ? t('调至 99.9 MHz，接通发射台。', 'Tune to 99.9 MHz to connect.')
        : t('接听电话，确认报时频率。', 'Answer the phone for the frequency.'));
    const call = action('phone', answered ? t('重听来电', 'Replay call') : t('接听电话', 'Answer phone'), () => {
      silence();
      answered = true;
      showDesk(t('「调到 99.9。替我说声新年快乐。别倒带。」', '“Tune to 99.9. Wish them a happy new year for me. Don’t rewind.”'));
      $('.instruction').textContent = t('调至 99.9 MHz，接通发射台。', 'Tune to 99.9 MHz to connect.');
      call.lastChild.textContent = t('重听来电', 'Replay call');
      call.classList.remove('ring');
      $('.handset').classList.remove('calling');
      tone(820, .1, .95, .09, 1320, 'noise');
      tone(393, .5, 1.2, .08, 240, 'noise');
      dial.focus({preventScroll: true});
    });
    $('.handset').classList.toggle('calling', !answered);
    $('.handset').onclick = () => call.click();
    if (!answered) {
      call.classList.add('ring');
      for (const delay of [0, .22, 1.4, 1.62]) {
        tone(805, delay, .32, .036, 805, 'triangle');
        tone(998, delay, .32, .025);
      }
    }
    const camera = action('monitor', t('切换监控', 'Switch monitor'), () => {
      viewing = !viewing;
      if (viewing) monitor(locked());
      else showDesk('');
    });
    $('.crt').onclick = () => camera.click();
    $('.reels').onclick = rewind;
    action('tape', heard ? t('重听磁带', 'Replay tape') : t('倒带试听', 'Rewind tape'), rewind);
    transmit = action('mic', t('接通发射台', 'Connect'), onAir, true);
    transport(false);
    if (answered || heard) dial.focus({preventScroll: true});
  }

  function onAir() {
    stop();
    $('.instruments').hidden = true;
    monitor(true);
    dread();
    story('FM 99.9  /  23:59:59', t('最后一秒', 'One second left'),
      t('你没开口，话筒的电平却在跳。耳机里，你的声音说：「让我出去。」', 'The mic jumps though you haven’t spoken. Your own voice in the headphones: “Let me out.”'),
      heard ? t('你记得磁带里的警告。', 'You remember the warning on the tape.') : '');
    action('mic', t('开麦报时', 'Broadcast live'), () => finishRadio('live'), true);
    if (heard) action('recording', t('切麦，只送钟声', 'Cut mic · chime only'), () => finishRadio('chime'));
    action('power', t('切断电源', 'Cut power'), () => finishRadio('off'));
    action('tape', t('退回调音台', 'Back to console'), receiver);
  }

  function finishRadio(choice) {
    stop();
    if (choice === 'off') {
      showDesk(t('〔红电话响了。来电号码是本机。〕', '[The red phone rings. It’s your own number.]'));
      $('.objects').hidden = true;
      story(t('结局  /  02', 'ENDING  /  02'), t('上一班', 'Previous shift'),
        t('灯灭了。你摸黑拨出最后一个号码。十三秒前的你接起电话。你听见自己说：「替我报时。」', 'The lights die. You dial one last number. Thirteen seconds ago, you pick up. “Take the shift for me,” you hear yourself say.'));
      tone(370, 0, 1.4, .1, 32);
      tone(805, 1.1, .4);
      tone(998, 1.3, .4);
    } else {
      tone(660);
      tone(660, .32);
      tone(990, .64, 1.5);
      if (choice === 'live') {
        subtitle.textContent = t('「新年快乐。」', '“Happy New Year.”');
        later(1050, () => {
          shot(3, 'ON AIR', '00:00:01', t('一张歪斜的笑脸贴着镜头。', 'A tilted, smiling face against the lens.'),
            t('「谢谢。现在，换你站在走廊里。」', '“Thank you. Your turn in the hall.”'));
          dread();
        });
        story(t('结局  /  01', 'ENDING  /  01'), t('借声', 'Borrowed voice'),
          t('全城的收音机里都响起了你的声音。你用力拍打玻璃。播音室里，坐在你位置上的东西笑了。', 'Your voice fills every radio in the city. You pound on the studio glass. The thing in your chair smiles.'));
      } else {
        showDesk(t('〔零点整。东汀，只响了一声钟。〕', '[Midnight in Dongting. A single chime.]'));
        $('.objects').hidden = true;
        $('.stamp').textContent = '00:00:01';
        story(t('隐藏结局  /  03', 'SECRET ENDING  /  03'), t('留白', 'Dead air'),
          t('烟花落了下来。交班簿上，多了一行你的笔迹：「明年也别让它学会最后一个字。」', 'The fireworks fall. A new line in the log, in your hand: “Next year, don’t let it learn the last word either.”'));
      }
    }
    action('retry', t('重新调频', 'Tune again'), startRadio, true);
  }
  function startRadio() {
    frequency = 984;
    heard = answered = false;
    receiver();
  }

  // The first two visits include both a real caller and an impostor.
  // The third is either real or the other kind of impostor.
  const hall = $('#hall'), elevator = $('#elevator'), knock = $('#knock');
  let calls, round, checked, listened;
  const random = list => list[Math.floor(Math.random() * list.length)];
  const pad = n => String(n).padStart(2, '0');
  const time = () => ['01:17:23', '01:42:09', '02:06:41'][round];
  function watch(button) {
    for (const camera of [hall, elevator, knock]) camera.setAttribute('aria-pressed', button === camera);
    $('.feed').classList.toggle('torch', button === elevator);
  }
  function passage(line) {
    watch(hall);
    still.style.setProperty('--approach', 1 + round * .25);
    shot(0, 'CAM 07', time(), t('走廊里站着一个穿黄雨衣的人，背对着你。', 'One yellow raincoat, facing away down the corridor.'), line);
  }
  function evidence() {
    elevator.classList.toggle('checked', checked);
    knock.classList.toggle('checked', listened);
    $('.instruction').textContent = !checked && !listened
      ? t('核对电梯回放和敲门录音，再操作门锁。', 'Check the lift replay and knocks to enable the lock.')
      : !checked ? t('还需核对电梯里的人数。', 'Check the passenger count in the lift.')
      : !listened ? t('还需核对敲门暗号。', 'Check the recorded knock pattern.')
      : t('独自乘梯、暗号相符，才能开门。', 'Open only for a lone rider with the right knock.');
    for (const button of decisions.children) button.disabled = !checked || !listened;
  }
  hall.onclick = () => passage(calls[round].line);
  elevator.onclick = () => {
    watch(elevator);
    const double = calls[round].kind === 'double';
    const description = double ? t('电梯里有两个穿黄雨衣的人。', 'Two riders in yellow raincoats.') : t('电梯里只有一个穿黄雨衣的人。', 'One rider in a yellow raincoat.');
    shot(double ? 2 : 1, 'CAM 01  /  −30s', '▶ PLAY', description,
      t('〔移动光圈，查看电梯里有几个人。〕', '[Move the light to count the passengers.]'));
    tone(568, 0, 1.3, .042);
    tone(559, 0, 1.1, .033);
    if (double && !checked) tone(84, .38, 1.85, .1, 38);
    checked = true;
    evidence();
  };
  const feed = $('.feed');
  function aim(x, y) {
    feed.style.setProperty('--x', x + '%');
    feed.style.setProperty('--y', y + '%');
  }
  feed.addEventListener('pointermove', point);
  feed.addEventListener('pointerdown', point);
  function point(event) {
    if (!feed.classList.contains('torch')) return;
    const rect = feed.getBoundingClientRect();
    aim((event.clientX - rect.left) / rect.width * 100, (event.clientY - rect.top) / rect.height * 100);
  }
  feed.addEventListener('pointerleave', () => aim(50, 50));
  elevator.onkeydown = e => {
    if (feed.classList.contains('torch') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      aim(e.key === 'ArrowLeft' ? 36 : 64, 50);
    }
  };

  function thump() {
    tone(167, 0, .34, .16, 54, 'triangle');
    tone(950, 0, .14, .16, 200, 'noise');
    tone(109, .059, .48, .05, 87);
  }
  knock.onclick = () => {
    stop();
    const pattern = calls[round].actual;
    passage(t('〔门外录音〕', '[Door recording]'));
    watch(knock);
    let elapsed = 120;
    // The pauses and hits are printed in real time, even with sound off.
    let marks = '';
    for (const count of pattern) {
      for (let i = 0; i < count; i++) {
        later(elapsed, () => {
          marks += (i === 0 && marks ? '  /  ' : ' ') + t('咚', '•');
          if (knock.getAttribute('aria-pressed') === 'true') {
            subtitle.textContent = marks;
            if (!reduced()) feed.animate([{translate: '0 2px'}, {translate: '0 0'}], 140);
          }
          thump();
        });
        elapsed += 300;
      }
      elapsed += 560;
    }
    later(elapsed - 500, () => {
      listened = true;
      knock.querySelector('span').textContent = t('录音 ', 'Knocks ') + pattern.join(' · ');
      evidence();
    });
  };

  function nextCall() {
    stop();
    $('.instruments').hidden = false;
    aim(50, 50);
    checked = listened = false;
    knock.querySelector('span').textContent = t('敲门录音', 'Play knocks');
    const call = calls[round];
    passage(call.line);
    story(t('七楼值班室  /  ', 'FLOOR 07  /  ') + pad(round + 1) + ' — 03',
      [t('夜班来电', 'Night shift'), t('又是那件雨衣', 'The same coat'), t('最后一通', 'Last call')][round],
      t('短信 · ', 'SMS · ') + call.name + t('「我一个人坐电梯上来。敲 ', ' “Taking the lift alone. I’ll knock ') +
        call.code.join(t(' 下，停，再敲 ', ', pause, then ')) + t(' 下。」', '.”'));
    action('locked', t('保持反锁', 'Keep locked'), () => decide(false));
    action('unlocked', t('开门', 'Open door'), () => decide(true), true);
    evidence();
    elevator.focus({preventScroll: true});
    tone(482);
    tone(607, .18);
    tone(482, .82);
    tone(607, 1);
  }

  function decide(open) {
    stop();
    const call = calls[round];
    const real = call.kind === 'real';
    $('.instruments').hidden = true;
    tone(290, 0, .27, .12, 48, 'triangle');
    tone(2200, .13, .35, .12, 640, 'noise');
    if (open && !real) {
      passage(t('〔锁舌弹开。走廊里的背影没有动。〕', '[The lock clicks. The figure hasn’t moved.]'));
      later(850, () => {
        shot(3, 'CAM 07  /  IN', time(), t('雨帽底下的笑脸贴着猫眼。', 'A grinning hooded face fills the peephole.'),
          t('「你在往外看什么？我在里面。」', '“Why look outside? I’m in here.”'));
        dread();
      });
      story(t('值守中断  /  门已开', 'SHIFT LOST  /  OPEN'), t('门的这一边', 'Inside'),
        call.kind === 'double'
          ? t('电梯里有两件雨衣。走廊上只有一件。另一件正往你的椅背上滴水。', 'Two coats in the lift. One in the hall. The other is dripping down the back of your chair.')
          : t('敲门的停顿错了。你刚想关门，身后就响起了正确的暗号。', 'The pause was wrong. As you reach for the door, the correct knock comes from behind you.'));
    } else if (!open && real) {
      passage(t('〔对讲机里传来急促的脚步声。〕', '[Running footsteps over the intercom.]'));
      story(t('值守中断  /  门已锁', 'SHIFT LOST  /  LOCKED'), t('漏接', 'Missed call'),
        t('来人独自乘梯，暗号也对。天亮时，门口只剩一部手机。最后一条短信：「它刚刚学会了。」', 'One passenger. The right knock. At dawn, only a phone remains. The last text: “It just learned how.”'));
      dread();
    } else {
      const final = round === 2;
      passage(open ? t('「谢谢。快锁门，别等后面那个。」', '“Thanks. Lock it. Don’t wait for the other one.”')
        : t('〔门外的呼吸停了。〕', '[The breathing outside stops.]'));
      const reason = real ? t('暗号和人数都对。来人脱下雨衣，把手指竖在嘴边。', 'The passenger count and knock match. Your visitor puts a finger to their lips.')
        : call.kind === 'double' ? t('电梯里有两个人。第二件雨衣学会了第一件的敲法。', 'Two riders. The second coat learned the first one’s knock.')
          : t('停顿的位置不对。门外的东西还在一遍遍练习。', 'The pause was wrong. Whatever’s outside is still practicing.');
      story(final ? t('值守结束  /  03 — 03', 'SHIFT CLEAR  /  03 — 03') : t('记录  /  ', 'LOG  /  ') + pad(round + 1),
        final ? t('天亮以前', 'Before dawn') : open ? t('已放行', 'Admitted') : t('已反锁', 'Locked'), reason,
        final ? t('交班时，门内响起第四次敲门声。这次，是你的暗号。', 'At handover, a fourth knock comes from inside. Your code.') : '');
      if (!final) {
        action('phone', t('接听下一通', 'Next call'), () => { round++; nextCall(); }, true);
        return;
      }
      [900, 1200, 2100].forEach(delay => later(delay, thump));
    }
    action('retry', t('重新值夜', 'New shift'), startFloor, true);
  }

  function startFloor() {
    const fake = random(['double', 'echo']);
    const kinds = Math.random() < .5 ? [fake, 'real'] : ['real', fake];
    kinds.push(random(['real', fake === 'echo' ? 'double' : 'echo']));
    const names = [t('小林', 'Lin'), t('周师傅', 'Zhou'), t('值班长', 'Supervisor')];
    const lines = [t('「是我。外头冷，开一下门。」', '“It’s me. Freezing out here. Open up.”'),
      t('「别看我后面。是灯坏了。」', '“Don’t look behind me. It’s just the light.”'),
      t('「你刚才……放了谁进来？」', '“Who did you just let in?”')];
    calls = kinds.map((kind, i) => {
      const code = random([[1, 2], [2, 1], [1, 3], [3, 1]]);
      return {kind, name: names[i], line: lines[i], code, actual: kind === 'echo' ? [...code].reverse() : code};
    });
    round = 0;
    nextCall();
  }

  return game => {
    dialog.className = game;
    const poster = document.querySelector('.feature-film.' + game);
    $('#episode').textContent = poster.querySelector('.game-logo').textContent;
    $('.episode-en').textContent = poster.querySelector('.game-subtitle').textContent;
    $('.receiver').hidden = game !== 'air';
    $('.cameras').hidden = game !== 'floor';
    watch(null);
    if (game === 'air') startRadio();
    else startFloor();
  };
};
