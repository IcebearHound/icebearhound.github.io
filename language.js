(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  // Translate text nodes in place, keeping focus, links and interactive state intact.
  const strings = [...document.querySelectorAll('[data-en]')].map(node => [node, node.textContent]);
  const labels = [...document.querySelectorAll('[data-en-aria-label]')].map(node => [node, node.getAttribute('aria-label')]);
  const description = $('meta[name="description"]');
  const zhDescription = description.content;
  const lang = $('#lang');
  const preference = 'icebear-portfolio-language';
  let initial = new URL(location.href).searchParams.get('lang');
  if (!['zh-CN', 'en'].includes(initial)) {
    try { initial = localStorage.getItem(preference); } catch {}
  }

  function translate(english) {
    root.lang = english ? 'en' : 'zh-CN';
    description.content = english ? description.dataset.english : zhDescription;
    for (const link of document.querySelectorAll('a[data-local-page]')) {
      link.search = '?lang=' + root.lang;
    }
    for (const [node, zh] of strings) node.textContent = english ? node.dataset.en : zh;
    for (const [node, zh] of labels) node.setAttribute('aria-label', english ? node.dataset.enAriaLabel : zh);
    document.dispatchEvent(new Event('translate'));
  }
  lang.hidden = false;
  lang.addEventListener('click', () => {
    translate(root.lang !== 'en');
    try { localStorage.setItem(preference, root.lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('lang', root.lang);
    try { history.replaceState(null, '', url); } catch {}
  });
  translate(initial === 'en');
})();
