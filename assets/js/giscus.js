// giscus 挂载（总讨论区 + 按章节讨论：使用 mapping=specific + data-term）
(function(){
  const cfg = window.SITE_CONFIG;
  if (!cfg?.giscus?.enabled) return;

  const host = document.getElementById('giscusHost');
  if (!host) return;

  const g = cfg.giscus;
  const term = host.getAttribute('data-giscus-term') || (cfg.giscusTerms?.general || 'general');

  const s = document.createElement('script');
  s.src = 'https://giscus.app/client.js';
  s.async = true;
  s.crossOrigin = 'anonymous';

  s.setAttribute('data-repo', g.repo);
  s.setAttribute('data-repo-id', g.repoId);
  s.setAttribute('data-category', g.category);
  s.setAttribute('data-category-id', g.categoryId);

  s.setAttribute('data-mapping', 'specific');
  s.setAttribute('data-term', term);

  s.setAttribute('data-strict', '0');
  s.setAttribute('data-reactions-enabled', '1');
  s.setAttribute('data-emit-metadata', '0');
  s.setAttribute('data-input-position', g.inputPosition || 'top');
  s.setAttribute('data-theme', (window.__APP.getTheme()==='dark') ? (g.themeDark||'dark') : (g.themeLight||'light'));
  s.setAttribute('data-lang', g.lang || 'zh-CN');

  host.appendChild(s);

  const obs = new MutationObserver(()=>window.__APP.syncGiscusTheme());
  obs.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
})();
