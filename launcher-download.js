(() => {
  const links = document.querySelectorAll('a[data-launcher-download]');
  const repo = 'IcebearHound/icebear-launcher';
  let lookup;

  // GitHub's installer filename includes the version. Keep the HTML download
  // usable without JavaScript or when the public API is unavailable.
  async function updateLinks() {
    try {
      const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
        signal: AbortSignal.timeout(4000)
      });
      if (!response.ok) return;
      const release = await response.json();
      const installer = release.assets.find(asset => /^IcebearSetup-[\d.]+-x64\.exe$/i.test(asset.name));
      if (!installer) return;
      const url = `https://github.com/${repo}/releases/download/${encodeURIComponent(release.tag_name)}/${installer.name}`;
      if (installer.browser_download_url !== url) return;
      for (const link of links) link.href = url;
    } catch {
      // The bundled direct link remains in place.
    }
  }

  // Avoid requesting release metadata for visitors who never reach Games.
  const nearby = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) prepare();
  }, { rootMargin: '600px' });

  function prepare() {
    nearby.disconnect();
    return lookup ??= updateLinks().finally(() => {
      for (const link of links) link.removeEventListener('click', waitForLink);
    });
  }

  async function waitForLink(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const link = event.currentTarget;
    await prepare();
    location.assign(link.href);
  }

  for (const link of links) {
    nearby.observe(link);
    link.addEventListener('click', waitForLink);
  }
})();
