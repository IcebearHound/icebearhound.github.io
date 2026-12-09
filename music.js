(() => {
  let activePlayer;

  function closePlayer() {
    if (!activePlayer) return;
    const { button, panel } = activePlayer;
    panel.replaceChildren();
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    activePlayer = undefined;
  }

  for (const track of document.querySelectorAll('.track-list li')) {
    const link = track.querySelector('a');
    const songId = new URL(link.href).searchParams.get('id');
    const title = link.textContent.trim();

    const panel = document.createElement('div');
    panel.className = 'track-player';
    panel.id = `player-${songId}`;
    panel.hidden = true;

    const button = document.createElement('button');
    button.className = 'track-toggle';
    button.type = 'button';
    button.textContent = '播放器';
    button.setAttribute('aria-label', `${title} 播放器`);
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', () => {
      const wasOpen = activePlayer?.button === button;
      closePlayer();
      if (wasOpen) return;

      const url = new URL('https://music.163.com/outchain/player');
      url.search = new URLSearchParams({ type: '2', id: songId, auto: '0', height: '66' });

      const iframe = document.createElement('iframe');
      iframe.title = `${title} · 网易云音乐播放器`;
      iframe.width = '330';
      iframe.height = '86';
      iframe.src = url.href;
      panel.append(iframe);
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      activePlayer = { button, panel };
    });

    track.classList.add('track-interactive');
    track.append(button, panel);
  }

  window.addEventListener('pagehide', closePlayer);
})();
