// 通用：主题/阅读风格/阅读设置、导航高亮、工具函数
(function(){
  const cfg = window.SITE_CONFIG || {};

  const THEMES = ['light','dark','parchment','green'];
  const STYLES = ['classic','modern'];

  const keyTheme = 'site.theme';
  const keyStyle = 'site.style';
  const keyImmersive = 'reader.immersive';

  const keyFontSize = 'reader.fontSize';
  const keyLineHeight = 'reader.lineHeight';
  const keyWidth = 'reader.width';

  const keyLast = 'reader.last';
  const keyBookmarks = 'reader.bookmarks';

  function safeJsonParse(v, fallback){
    try{ return JSON.parse(v); } catch(e){ return fallback; }
  }

  function setTheme(theme){
    const t = THEMES.includes(theme) ? theme : 'light';
    document.documentElement.dataset.theme = t;
    localStorage.setItem(keyTheme, t);
    syncGiscusTheme();
  }
  function getTheme(){
    const saved = localStorage.getItem(keyTheme);
    if (saved) return saved;
    // 未设置时：跟随系统深色模式
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  function setStyle(style){
    const s = STYLES.includes(style) ? style : (cfg.readingStyleDefault || 'classic');
    document.documentElement.dataset.style = s;
    localStorage.setItem(keyStyle, s);
  }
  function getStyle(){
    return localStorage.getItem(keyStyle) || (cfg.readingStyleDefault || 'classic');
  }

  function setImmersive(on){
    document.documentElement.dataset.immersive = on ? '1' : '0';
    localStorage.setItem(keyImmersive, on ? '1' : '0');
  }
  function getImmersive(){
    return (localStorage.getItem(keyImmersive) || '0') === '1';
  }

  function applyReaderPrefs(){
    const fs = Number(localStorage.getItem(keyFontSize) || 18);
    const lh = Number(localStorage.getItem(keyLineHeight) || 1.9);
    const cw = localStorage.getItem(keyWidth) || (getStyle()==='modern' ? '820px' : '760px');
    document.documentElement.style.setProperty('--font-size', `${fs}px`);
    document.documentElement.style.setProperty('--line-height', String(lh));
    document.documentElement.style.setProperty('--content-width', cw);
  }
  function setReaderPrefs({fontSize, lineHeight, width}){
    if (fontSize != null) localStorage.setItem(keyFontSize, String(fontSize));
    if (lineHeight != null) localStorage.setItem(keyLineHeight, String(lineHeight));
    if (width != null) localStorage.setItem(keyWidth, width);
    applyReaderPrefs();
  }
  function bumpFont(delta){
    const v = Number(localStorage.getItem(keyFontSize) || 18);
    const nv = Math.max(14, Math.min(30, v + delta));
    setReaderPrefs({fontSize: nv});
    return nv;
  }

  function highlightNav(){
    const path = location.pathname.replace(/\/$/, '');
    document.querySelectorAll('.nav-links a').forEach(a=>{
      const href = a.getAttribute('href');
      if (!href) return;
      const norm = href.replace(/\/$/, '');
      if (norm && (path.endsWith(norm) || (norm==='index.html' && (path===''||path.endsWith('/index.html'))))) {
        a.classList.add('active');
      }
    });
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
  }
  function inline(md){
    md = md.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2" />');
    md = md.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    md = md.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    md = md.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    md = md.replace(/`([^`]+)`/g, '<code>$1</code>');
    return md;
  }
  function slugify(raw){
    return raw.toLowerCase().replace(/\s+/g,'-').replace(/[^\w\u4e00-\u9fa5\-]/g,'').slice(0,80);
  }
  function markdownToHtml(src){
    const lines = src.replace(/\r\n/g,'\n').split('\n');
    let html = '';
    let inCode = false;
    let listOpen = false;
    let paraBuf = [];
    function closeList(){ if (listOpen){ html += '</ul>'; listOpen = false; } }
    function flushPara(){
      if (!paraBuf.length) return;
      const text = paraBuf.join(' ').trim();
      if (text) html += `<p>${inline(escapeHtml(text))}</p>`;
      paraBuf = [];
    }
    for (let i=0;i<lines.length;i++){
      const line = lines[i];
      const fence = line.match(/^```\s*(.*)$/);
      if (fence){
        flushPara();
        closeList();
        if (!inCode){
          inCode = true;
          const codeLang = fence[1] || '';
          html += `<pre><code data-lang="${escapeHtml(codeLang)}">`;
        } else {
          inCode = false;
          html += '</code></pre>';
        }
        continue;
      }
      if (inCode){ html += escapeHtml(line) + '\n'; continue; }
      let m = line.match(/^(#{1,6})\s+(.*)$/);
      if (m){
        flushPara();
        closeList();
        const level = m[1].length;
        const raw = m[2].trim();
        html += `<h${level} id="${slugify(raw)}">${inline(escapeHtml(raw))}</h${level}>`;
        continue;
      }
      m = line.match(/^>\s?(.*)$/);
      if (m){
        flushPara();
        closeList();
        html += `<blockquote>${inline(escapeHtml(m[1]))}</blockquote>`;
        continue;
      }
      m = line.match(/^\s*[-*+]\s+(.*)$/);
      if (m){
        flushPara();
        if (!listOpen){ html += '<ul>'; listOpen = true; }
        html += `<li>${inline(escapeHtml(m[1]))}</li>`;
        continue;
      } else {
        closeList();
      }
      if (/^\s*---\s*$/.test(line)){
        flushPara();
        closeList();
        html += '<hr />';
        continue;
      }
      if (line.trim()===''){ flushPara(); continue; }
      paraBuf.push(line.trim());
    }
    flushPara();
    closeList();
    if (inCode) html += '</code></pre>';
    return html;
  }

  function buildTOC(container, tocEl){
    if (!container || !tocEl) return;
    const headings = container.querySelectorAll('h1,h2,h3');
    if (!headings.length){ tocEl.innerHTML = '<div class="muted">（本章无小标题）</div>'; return; }
    const items = [];
    headings.forEach(h=>items.push({level:Number(h.tagName.substring(1)), text:h.textContent.trim(), id:h.id||''}));
    tocEl.innerHTML = items.map(it=>{
      const pad = (it.level-1)*10;
      return `<a href="#${it.id}" style="padding-left:${pad}px">${escapeHtml(it.text)}</a>`;
    }).join('');
  }

  function setupProgress(){
    const bar = document.querySelector('.progress > div');
    const topBtn = document.querySelector('.top-btn');
    if (!bar) return;
    function onScroll(){
      const h = document.documentElement;
      const scrolled = h.scrollTop || document.body.scrollTop;
      const height = (h.scrollHeight - h.clientHeight) || 1;
      const pct = Math.min(100, Math.max(0, scrolled / height * 100));
      bar.style.width = pct.toFixed(2) + '%';
      if (topBtn) topBtn.style.display = scrolled > 600 ? 'inline-flex' : 'none';
    }
    addEventListener('scroll', onScroll, {passive:true});
    onScroll();
    if (topBtn) topBtn.addEventListener('click', ()=>window.scrollTo({top:0, behavior:'smooth'}));
  }

  function saveLastPosition(chapterId, scrollY){
    localStorage.setItem(keyLast, JSON.stringify({chapterId, scrollY, ts: Date.now()}));
  }
  function getLastPosition(){
    return safeJsonParse(localStorage.getItem(keyLast), null);
  }

  function getBookmarks(){ return safeJsonParse(localStorage.getItem(keyBookmarks), []); }
  function setBookmarks(list){ localStorage.setItem(keyBookmarks, JSON.stringify(list || [])); }
  function addBookmark(bm){
    const list = getBookmarks();
    list.unshift({ id: `bm_${Date.now()}`, ...bm });
    setBookmarks(list.slice(0,200));
    return list[0];
  }
  function removeBookmark(id){
    const list = getBookmarks().filter(x=>x.id!==id);
    setBookmarks(list);
    return list;
  }

  function estimateReadingMinutes(text){
    const cpm = Number(cfg.readingSpeedCpm || 450);
    const count = String(text).replace(/\s+/g,'').length;
    const minutes = Math.max(1, Math.round(count / cpm));
    return {minutes, count, cpm};
  }

  function currentGiscusTheme(){
    const t = getTheme();
    if (t === 'dark') return cfg?.giscus?.themeDark || 'dark';
    return cfg?.giscus?.themeLight || 'light';
  }
  function syncGiscusTheme(){
    const iframe = document.querySelector('iframe.giscus-frame');
    if (!iframe) return;
    iframe.contentWindow?.postMessage({ giscus: { setConfig: { theme: currentGiscusTheme() } } }, 'https://giscus.app');
  }

  function setChapterNavTargets(prevHref, nextHref){
    window.__APP_CHAPTER_NAV = { prevHref: prevHref||null, nextHref: nextHref||null };
  }

  function setupShortcuts(){
    document.addEventListener('keydown', (ev)=>{
      const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || ev.isComposing) return;
      if (ev.key === '[') bumpFont(-1);
      else if (ev.key === ']') bumpFont(+1);
      else if (ev.key.toLowerCase() === 'i') setImmersive(!getImmersive());
      else if (ev.key.toLowerCase() === 'm') setStyle(getStyle()==='classic' ? 'modern' : 'classic');
      else if (ev.key.toLowerCase() === 't'){
        const cur = getTheme();
        const idx = THEMES.indexOf(cur);
        setTheme(THEMES[(idx+1)%THEMES.length]);
      }
    });
  }

  window.__APP = {
    setTheme, getTheme,
    setStyle, getStyle,
    setImmersive, getImmersive,
    applyReaderPrefs, setReaderPrefs,
    markdownToHtml, buildTOC,
    setupProgress,
    syncGiscusTheme,
    saveLastPosition, getLastPosition,
    getBookmarks, addBookmark, removeBookmark,
    estimateReadingMinutes,
    bumpFont,
    setChapterNavTargets,
  };

  setTheme(getTheme());
  setStyle(getStyle());
  setImmersive(getImmersive());
  applyReaderPrefs();
  highlightNav();
  setupShortcuts();
})();
