// 书籍：目录页与阅读页逻辑（长篇小说增强：继续阅读、书签、阅读时间、章节讨论 term、全文搜索、章节内高亮）
(function(){
  const cfg = window.SITE_CONFIG;
  if (!cfg) return;

  function qs(sel){ return document.querySelector(sel); }

  function getChapterIdFromUrl(){
    const p = new URLSearchParams(location.search);
    return p.get('c') || cfg.chapters?.[0]?.id;
  }

  function getSearchQueryFromUrl(){
    const p = new URLSearchParams(location.search);
    return p.get('q') || '';
  }

  function chapterById(id){
    return cfg.chapters.find(x=>x.id===id) || cfg.chapters[0];
  }

  function mountSiteMeta(){
    document.querySelectorAll('[data-site-title]').forEach(el=>el.textContent = cfg.siteTitle);
    document.querySelectorAll('[data-author-name]').forEach(el=>el.textContent = cfg.authorDisplayName);
  }

  // 目录页：继续阅读
  function renderContinueCard(hostId, baseHref){
    const host = qs(hostId);
    if (!host) return;
    const last = window.__APP.getLastPosition();
    if (!last?.chapterId) return;
    const ch = chapterById(last.chapterId);
    const when = new Date(last.ts || Date.now());
    host.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="h2">继续阅读</div>
        <div class="muted">上次读到：<strong>${ch.title}</strong> · 记录于 ${when.toLocaleString()}</div>
        <div class="btns">
          <a class="btn primary" href="${baseHref}read.html?c=${encodeURIComponent(ch.id)}#continue">继续</a>
          <a class="btn" href="${baseHref}read.html?c=${encodeURIComponent(ch.id)}">打开章节</a>
        </div>
      </div>
    `;
  }

  function renderChapterList(filterText){
    const list = qs('#chapterList');
    if (!list) return;
    const ft = (filterText || '').trim().toLowerCase();
    const arr = cfg.chapters.filter(ch => !ft || ch.title.toLowerCase().includes(ft) || ch.id.toLowerCase().includes(ft));
    list.innerHTML = arr.map(ch=>{
      return `
        <a class="btn" href="read.html?c=${encodeURIComponent(ch.id)}">
          <span>${ch.title}</span>
        </a>
      `;
    }).join('') || '<div class="muted">（没有匹配的章节）</div>';
  }

  async function fullTextSearch(query){
    const q = (query || '').trim();
    const host = qs('#searchResults');
    if (!host) return;

    if (q.length < 2){
      host.innerHTML = '<div class="muted">提示：输入至少 2 个字符进行全文搜索。</div>';
      return;
    }

    host.innerHTML = '<div class="muted">正在搜索全文…（首次会逐章加载，稍等片刻）</div>';

    const results = [];
    const qLower = q.toLowerCase();

    for (const ch of cfg.chapters){
      try{
        const res = await fetch(ch.file, {cache:'no-store'});
        if (!res.ok) continue;
        const md = await res.text();
        const plain = md.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`\-]/g, ' ');
        const idx = plain.toLowerCase().indexOf(qLower);
        if (idx !== -1){
          const start = Math.max(0, idx - 28);
          const end = Math.min(plain.length, idx + q.length + 52);
          const snippet = plain.slice(start, end).replace(/\s+/g,' ').trim();
          results.push({ chapterId: ch.id, title: ch.title, snippet });
        }
      } catch(e){
        // ignore
      }
    }

    if (!results.length){
      host.innerHTML = '<div class="muted">未找到匹配内容。</div>';
      return;
    }

    const esc = (s)=>String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const mark = (s)=>{
      const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
      return esc(s).replace(re, m=>`<mark>${m}</mark>`);
    };

    host.innerHTML = `<div class="search-results">${results.map(r=>{
      return `
        <div class="search-result">
          <div class="sr-title">${esc(r.title)}</div>
          <div class="sr-snippet">${mark(r.snippet)}</div>
          <div class="btns" style="margin-top:10px">
            <a class="btn" href="read.html?c=${encodeURIComponent(r.chapterId)}&q=${encodeURIComponent(q)}#search">打开并高亮</a>
          </div>
        </div>
      `;
    }).join('')}</div>`;
  }

  function setupDirectorySearchUI(){
    const input = qs('#searchInput');
    const btnTitle = qs('#searchByTitle');
    const btnFull = qs('#searchFullText');
    const host = qs('#searchResults');
    if (!input || !btnTitle || !btnFull || !host) return;

    btnTitle.addEventListener('click', ()=>{
      renderChapterList(input.value);
      host.innerHTML = '<div class="muted">已按章节标题过滤。</div>';
    });

    btnFull.addEventListener('click', ()=>{
      fullTextSearch(input.value);
    });

    input.addEventListener('keydown', (ev)=>{
      if (ev.key === 'Enter'){
        renderChapterList(input.value);
        host.innerHTML = '<div class="muted">已按章节标题过滤。若需全文搜索，点击“全文搜索”。</div>';
      }
    });

    host.innerHTML = '<div class="muted">你可以先按标题过滤；需要在正文里找词句时用“全文搜索”。</div>';
  }

  // 阅读页：设置
  function setupSettingsUI(){
    const themeSel = qs('#themeSelect');
    const styleSel = qs('#styleSelect');
    const immersiveBtn = qs('#toggleImmersive');

    const fontRange = qs('#fontSize');
    const lhRange = qs('#lineHeight');
    const widthSel = qs('#widthSelect');

    if (themeSel){
      themeSel.value = window.__APP.getTheme();
      themeSel.addEventListener('change', ()=>window.__APP.setTheme(themeSel.value));
    }
    if (styleSel){
      styleSel.value = window.__APP.getStyle();
      styleSel.addEventListener('change', ()=>window.__APP.setStyle(styleSel.value));
    }
    if (immersiveBtn){
      const sync = ()=>immersiveBtn.textContent = window.__APP.getImmersive() ? '退出沉浸 (I)' : '沉浸 (I)';
      immersiveBtn.addEventListener('click', ()=>{ window.__APP.setImmersive(!window.__APP.getImmersive()); sync(); });
      sync();
    }

    if (fontRange){
      fontRange.value = Number(localStorage.getItem('reader.fontSize') || 18);
      fontRange.addEventListener('input', ()=>window.__APP.setReaderPrefs({fontSize: Number(fontRange.value)}));
    }
    if (lhRange){
      lhRange.value = Number(localStorage.getItem('reader.lineHeight') || 1.9);
      lhRange.addEventListener('input', ()=>window.__APP.setReaderPrefs({lineHeight: Number(lhRange.value)}));
    }
    if (widthSel){
      widthSel.value = localStorage.getItem('reader.width') || (window.__APP.getStyle()==='modern' ? '820px' : '760px');
      widthSel.addEventListener('change', ()=>window.__APP.setReaderPrefs({width: widthSel.value}));
    }
  }

  // 阅读页：书签
  function renderBookmarks(){
    const host = qs('#bookmarkList');
    if (!host) return;

    const list = window.__APP.getBookmarks();
    if (!list.length){
      host.innerHTML = '<div class="muted">（暂无书签）</div>';
      return;
    }

    const safe = (s)=>String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

    host.innerHTML = `<div class="bookmarks">${list.map(bm=>{
      const ch = chapterById(bm.chapterId);
      const when = new Date(bm.ts || Date.now()).toLocaleString();
      return `
        <div class="bookmark-item">
          <div class="bm-title">${safe(ch.title)}</div>
          <div class="bm-snippet">${safe(bm.snippet || '')}</div>
          <div class="bm-snippet">位置：${Math.round((bm.scrollY||0))} px · ${when}</div>
          <div class="bm-actions">
            <a class="btn" href="read.html?c=${encodeURIComponent(ch.id)}#bm_${encodeURIComponent(bm.id)}">打开</a>
            <button class="btn" data-bm-del="${safe(bm.id)}">删除</button>
          </div>
        </div>
      `;
    }).join('')}</div>`;

    host.querySelectorAll('button[data-bm-del]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const id = btn.getAttribute('data-bm-del');
        window.__APP.removeBookmark(id);
        renderBookmarks();
      });
    });
  }

  function setupBookmarkButton(chapterId, chapterTitle){
    const btn = qs('#addBookmark');
    if (!btn) return;

    btn.addEventListener('click', ()=>{
      const scrollY = document.documentElement.scrollTop || document.body.scrollTop;
      const content = qs('#readerContent');
      let snippet = '';
      if (content){
        const ps = [...content.querySelectorAll('p')];
        let best = null, bestDist = 1e18;
        ps.forEach(p=>{
          const r = p.getBoundingClientRect();
          const dist = Math.abs(r.top - 120);
          if (dist < bestDist){ bestDist = dist; best = p; }
        });
        if (best) snippet = (best.textContent || '').trim().slice(0, 60);
      }
      window.__APP.addBookmark({ chapterId, chapterTitle, scrollY, snippet, ts: Date.now() });
      btn.textContent = '已添加';
      setTimeout(()=>btn.textContent='添加书签', 1200);
      renderBookmarks();
    });
  }

  // 阅读页：进度记忆
  function updateChapterProgressBadge(){
    const badge = qs('#metaProgress');
    if (!badge) return;
    const h = document.documentElement;
    const scrolled = h.scrollTop || document.body.scrollTop;
    const height = (h.scrollHeight - h.clientHeight) || 1;
    const pct = Math.min(100, Math.max(0, scrolled / height * 100));
    badge.textContent = `本章 ${pct.toFixed(0)}%`;
  }

  function setupReadingPositionPersistence(chapterId){
    let last = 0;
    addEventListener('scroll', ()=>{
      const now = Date.now();
      if (now - last < 700) return;
      last = now;
      const y = document.documentElement.scrollTop || document.body.scrollTop;
      window.__APP.saveLastPosition(chapterId, y);
      updateChapterProgressBadge();
    }, {passive:true});

    const lastPos = window.__APP.getLastPosition();
    window.__restoreScroll = function(){
      const y = (lastPos && lastPos.chapterId === chapterId) ? Number(lastPos.scrollY || 0) : 0;
      if (y > 50) window.scrollTo({top: y, behavior:'auto'});
      updateChapterProgressBadge();
    };
  }

  function setupTOCLinks(){
    document.querySelectorAll('.toc a').forEach(a=>{
      a.addEventListener('click', (ev)=>{
        ev.preventDefault();
        const id = a.getAttribute('href').slice(1);
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({behavior:'smooth', block:'start'});
      });
    });
  }

  function setGiscusTermForChapter(chapterId){
    const host = qs('#giscusHost');
    if (!host) return;
    host.setAttribute('data-giscus-term', `${cfg.giscusTerms?.chapterPrefix || 'chapter:'}${chapterId}`);
  }

  function applySearchHighlight(query){
    const q = (query || '').trim();
    if (!q) return;
    const container = qs('#readerContent');
    if (!container) return;

    const esc = (s)=>s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(esc(q), 'gi');

    container.querySelectorAll('pre, code').forEach(el=>{
      el.setAttribute('data-no-highlight', '1');
    });

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node){
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest('[data-no-highlight="1"]')) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(node=>{
      const text = node.nodeValue;
      if (!re.test(text)) return;
      const span = document.createElement('span');
      span.innerHTML = text.replace(re, m=>`<mark>${m}</mark>`);
      node.parentNode.replaceChild(span, node);
    });
  }

  function setupChapterArrowNav(){
    document.addEventListener('keydown', (ev)=>{
      const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || ev.isComposing) return;
      if (ev.key === 'ArrowLeft'){
        const href = window.__APP_CHAPTER_NAV?.prevHref;
        if (href) location.href = href;
      } else if (ev.key === 'ArrowRight'){
        const href = window.__APP_CHAPTER_NAV?.nextHref;
        if (href) location.href = href;
      }
    });
  }

  async function loadChapter(){
    const container = qs('#readerContent');
    const titleEl = qs('#chapterTitle');
    const metaBook = qs('#metaBook');
    const metaChapter = qs('#metaChapter');
    const metaTime = qs('#metaTime');

    const tocEl = qs('#toc');
    const prevEl = qs('#prevChapter');
    const nextEl = qs('#nextChapter');

    if (!container) return;

    const id = getChapterIdFromUrl();
    const q = getSearchQueryFromUrl();

    const idx = cfg.chapters.findIndex(x=>x.id===id);
    const ch = cfg.chapters[idx] || cfg.chapters[0];

    if (titleEl) titleEl.textContent = ch.title;
    if (metaBook) metaBook.textContent = cfg.siteTitle;
    if (metaChapter) metaChapter.textContent = `第 ${idx+1}/${cfg.chapters.length} 章`;

    let prevHref = null;
    let nextHref = null;
    if (prevEl){
      if (idx>0){
        prevHref = `read.html?c=${encodeURIComponent(cfg.chapters[idx-1].id)}`;
        prevEl.href = prevHref;
        prevEl.style.visibility='visible';
      } else prevEl.style.visibility='hidden';
    }
    if (nextEl){
      if (idx>=0 && idx<cfg.chapters.length-1){
        nextHref = `read.html?c=${encodeURIComponent(cfg.chapters[idx+1].id)}`;
        nextEl.href = nextHref;
        nextEl.style.visibility='visible';
      } else nextEl.style.visibility='hidden';
    }

    window.__APP.setChapterNavTargets(prevHref, nextHref);

    try{
      const res = await fetch(ch.file, {cache:'no-store'});
      if (!res.ok) throw new Error('无法加载章节：' + res.status);
      const md = await res.text();

      const est = window.__APP.estimateReadingMinutes(md);
      if (metaTime) metaTime.textContent = `预计 ${est.minutes} 分钟 · ${est.count} 字`;

      container.innerHTML = window.__APP.markdownToHtml(md);

      const ornament = document.createElement('div');
      ornament.className = 'ornament';
      ornament.textContent = '✦ ✦ ✦';
      container.prepend(ornament);

      const end = document.createElement('div');
      end.className = 'chapter-end';
      end.textContent = '— 完 —';
      container.appendChild(end);

      window.__APP.buildTOC(container, tocEl);
      setupTOCLinks();

      const cta = qs('#chapterCTA');
      if (cta){
        cta.innerHTML = `
          <div class="muted">读到这里：你可以继续下一章，回到目录，或参与本章讨论。</div>
          <div class="chapter-cta">
            ${nextHref ? `<a class="btn primary" href="${nextHref}">下一章 →</a>` : `<span class="muted">（已是最后一章）</span>`}
            <a class="btn" href="index.html">回到目录</a>
            <a class="btn" href="../discuss.html">总讨论区</a>
          </div>
        `;
      }

      setGiscusTermForChapter(ch.id);

      renderBookmarks();
      setupBookmarkButton(ch.id, ch.title);
      setupReadingPositionPersistence(ch.id);

      setTimeout(()=>{ window.__restoreScroll && window.__restoreScroll(); }, 30);
      setTimeout(()=>{ applySearchHighlight(q); }, 60);
      updateChapterProgressBadge();

    } catch (e){
      container.innerHTML = `<p class="muted">加载失败：${e.message}</p>`;
    }
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    mountSiteMeta();

    // 目录页
    if (qs('#chapterList')){
      renderContinueCard('#continueBox', '');
      renderChapterList('');
      setupDirectorySearchUI();
    }

    // 阅读页
    if (qs('#readerContent')){
      setupSettingsUI();
      loadChapter();
      window.__APP.setupProgress();
      setupChapterArrowNav();
    }
  });
})();
