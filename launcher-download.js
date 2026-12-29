(() => {
  // Fresh pages already contain a verified attachment URL, even without JS.
  // Tabs restored from history or left open may outlive a link or a release.
  const links = document.querySelectorAll('a[data-launcher-download]');
  const fresh = url => {
    try {
      const u = new URL(url);
      return u.origin === 'https://icloud.sdu.edu.cn' && !u.username && !u.password &&
        /^\/bucket\d+\//.test(u.pathname) && Number(u.searchParams.get('Expires')) > Date.now() / 1000 + 60;
    } catch {
      return false;
    }
  };

  let checked = Date.now();
  let pending;
  async function refresh() {
    try {
      const response = await fetch('./launcher-download.json', {
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(4500)
      });
      if (!response.ok) return;
      const { url } = await response.json();
      if (!fresh(url)) return;
      for (const link of links) link.href = url;
      checked = Date.now();
    } catch {
      // Keep a valid attachment, otherwise use the public share below.
    }
  }

  for (const link of links) {
    if (!link.dataset.launcherDownload) continue;
    link.addEventListener('click', async event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (fresh(link.href) && Date.now() - checked < 10 * 60 * 1000) return;
      event.preventDefault();
      if (pending) return;
      link.setAttribute('aria-busy', 'true');
      pending = refresh();
      await pending;
      pending = null;
      link.removeAttribute('aria-busy');
      location.assign(fresh(link.href) ? link.href : link.dataset.launcherDownload);
    });
  }
})();
