/* ============================================================================
   共用 JavaScript — 全站每一頁都連這個檔
   功能：主題切換、中/EN 雙語切換、手機選單、目前頁面高亮、進場動畫、列印、燈箱
   ============================================================================ */
(function () {
  const root = document.documentElement;

  function readStorage(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  }
  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore storage errors when site data is blocked */
    }
  }

  /* ---- 頁尾年份 ---- */
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---- 主題（深 / 淺）。同步 data-theme、meta[name="color-scheme"] 與 theme-color ---- */
  const themeBtn = document.getElementById('themeToggle');
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const sunSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
  const moonSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

  function applyTheme(t, persist = true) {
    const scheme = t === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', scheme);
    if (colorSchemeMeta) colorSchemeMeta.content = scheme;
    if (themeColorMeta) themeColorMeta.content = scheme === 'light' ? '#F8FAF9' : '#111414';
    if (themeBtn) {
      themeBtn.innerHTML = scheme === 'dark' ? sunSvg : moonSvg;
      themeBtn.setAttribute('aria-pressed', String(scheme === 'light'));
    }
    if (persist) writeStorage('theme', scheme);
  }
  applyTheme(readStorage('theme', 'dark'), false);
  if (themeBtn) {
    themeBtn.addEventListener('click', () =>
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
  }

  /* ---- 中 / EN 雙語：每個 [data-en] 元素在 中文(_zh) 與 英文(data-en) 間互換。
         英文標題放在每頁 <html data-title-en="..."> ---- */
  const langBtn = document.getElementById('langToggle');
  const zhTitle = document.title;
  function applyLang(lang, persist = true) {
    const isEn = lang === 'en';
    document.querySelectorAll('[data-en]').forEach(el => {
      try {
        if (el._zh === undefined) el._zh = el.innerHTML;
        el.innerHTML = isEn ? el.dataset.en : el._zh;
      } catch (e) {
        console.warn('[i18n] Failed to switch element:', el, e);
      }
    });
    root.lang = isEn ? 'en' : 'zh-Hant';
    document.title = (isEn && root.dataset.titleEn) ? root.dataset.titleEn : zhTitle;
    if (langBtn) {
      if (langBtn.dataset.langStyle === 'pill') {
        const zhOpt = langBtn.querySelector('[data-lang-opt="zh"]');
        const enOpt = langBtn.querySelector('[data-lang-opt="en"]');
        if (zhOpt) zhOpt.classList.toggle('is-active', !isEn);
        if (enOpt) enOpt.classList.toggle('is-active', isEn);
      } else {
        langBtn.textContent = isEn ? '中' : 'EN';
      }
      langBtn.setAttribute('aria-pressed', String(isEn));
    }
    if (persist) writeStorage('lang', isEn ? 'en' : 'zh');
  }
  applyLang(readStorage('lang', 'zh'), false);
  if (langBtn) {
    langBtn.addEventListener('click', () =>
      applyLang(readStorage('lang', 'zh') === 'en' ? 'zh' : 'en'));
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'theme' && e.newValue) applyTheme(e.newValue, false);
    if (e.key === 'lang' && e.newValue) applyLang(e.newValue, false);
  });

  /* ---- 手機選單 ---- */
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  let closeMobileMenu = null;
  if (navToggle && navLinks) {
    const setMenuOpen = (open) => {
      navLinks.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', String(open));
    };
    closeMobileMenu = () => setMenuOpen(false);
    navToggle.addEventListener('click', () => setMenuOpen(!navLinks.classList.contains('open')));
    navLinks.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => setMenuOpen(false)));
    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !navToggle.contains(e.target)) {
        setMenuOpen(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });
  }

  /* ---- 目前頁面高亮 ---- */
  const rawPage = decodeURIComponent(location.pathname).replace(/\\/g, '/').split('/').pop() || 'index.html';
  const here = rawPage.includes('.') ? rawPage : (rawPage + '.html');
  const parentNavMap = {
    'project-case-tracker.html': 'projects.html',
    'project-carmax.html': 'projects.html',
    'project-oow.html': 'projects.html',
    'project-credential-bridge.html': 'projects.html',
    'project-stock.html': 'personal.html',
    'project-crypto-dashboard.html': 'personal.html'
  };
  const activeTarget = parentNavMap[here] || here;
  document.querySelectorAll('.nav-links a').forEach(a => {
    if (a.getAttribute('href') === activeTarget) {
      a.classList.add('active');
      a.setAttribute('aria-current', activeTarget === here ? 'page' : 'true');
    }
  });

  /* ---- 列印 / 存 PDF（只有履歷頁有這顆按鈕）---- */
  const printBtn = document.getElementById('printBtn');
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  /* ---- 原生 <dialog> 圖片燈箱 ---- */
  const modal = document.getElementById('certModal');
  const modalImg = document.getElementById('imgModalTarget');
  if (modal && modalImg) {
    const closeBtn = modal.querySelector('.lightbox-close');
    if (closeBtn) closeBtn.addEventListener('click', () => modal.close());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
      modalImg.removeAttribute('src');
    });
  }
  window.openCertModal = function (src, alt) {
    if (!modal || !modalImg) return;
    modalImg.src = src;
    modalImg.alt = alt || '';
    if (typeof modal.showModal === 'function') {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
  };
  document.querySelectorAll('.cert-thumb[onclick], .photo-item[onclick], .dish-card[onclick]').forEach(el => {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.click();
      }
    });
  });

  /* ---- 進場動畫（首屏即時顯示、離屏輕量淡入，完成後釋放 transition 保持 120ms hover）---- */
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealEls = document.querySelectorAll('.reveal');
  if (reducedMotion) {
    revealEls.forEach(el => el.classList.add('in'));
  } else {
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const target = e.target;
          target.classList.add('revealing', 'in');
          io.unobserve(target);
          setTimeout(() => target.classList.remove('revealing'), 260);
        }
      });
    }, { threshold: 0.03, rootMargin: '0px 0px -24px 0px' });

    revealEls.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.classList.add('in');
      } else {
        io.observe(el);
      }
    });
  }

  /* ---- 零延遲換頁輔助（HTTP 走原生 @view-transition + speculationrules，file:// 走 GPU 輕量淡入）---- */
  try { sessionStorage.removeItem('miki_nav_wipe'); } catch { /* ignore */ }
  if (!reducedMotion) {
    try {
      if (sessionStorage.getItem('miki_file_nav') === '1') {
        sessionStorage.removeItem('miki_file_nav');
        root.dataset.fileNav = '1';
        setTimeout(() => { delete root.dataset.fileNav; }, 240);
      }
    } catch { /* ignore */ }
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank' || a.hasAttribute('download')) return;

    let targetUrl;
    try {
      targetUrl = new URL(a.href, location.href);
    } catch {
      return;
    }
    if (targetUrl.origin !== location.origin) return;

    const sameDoc = targetUrl.pathname === location.pathname && targetUrl.search === location.search;
    if (sameDoc && !targetUrl.hash) {
      e.preventDefault();
      if (closeMobileMenu) closeMobileMenu();
      return;
    }

    if (!sameDoc && !reducedMotion && location.protocol === 'file:') {
      try { sessionStorage.setItem('miki_file_nav', '1'); } catch { /* ignore */ }
    }
  });

  /* ---- 互動式架構與生態系連動面板 (.cse-board) ---- */
  document.querySelectorAll('.cse-board[data-cse-default]').forEach(board => {
    const nodes = Array.from(board.querySelectorAll('.cse-node[data-cse-id]'));
    const panes = Array.from(board.querySelectorAll('.cse-pane[data-cse-pane]'));
    const stepEl = board.querySelector('[data-cse-step]');
    const prevBtn = board.querySelector('[data-cse-prev]');
    const nextBtn = board.querySelector('[data-cse-next]');
    if (!nodes.length || !panes.length) return;

    const order = nodes.map(n => n.dataset.cseId);
    let current = board.dataset.cseDefault;
    if (!order.includes(current)) current = order[0];

    function selectNode(id, shouldFocus) {
      if (!order.includes(id)) return;
      current = id;
      const activeBtn = nodes.find(n => n.dataset.cseId === id);
      const linked = activeBtn && activeBtn.dataset.cseLinks
        ? activeBtn.dataset.cseLinks.split(',').map(s => s.trim())
        : [];

      nodes.forEach(n => {
        const nid = n.dataset.cseId;
        const isAct = nid === id;
        const isLnk = !isAct && linked.includes(nid);
        n.classList.toggle('is-active', isAct);
        n.classList.toggle('is-linked', isLnk);
        n.setAttribute('aria-pressed', String(isAct));
      });

      panes.forEach(p => {
        p.hidden = p.dataset.csePane !== id;
      });

      if (stepEl) {
        stepEl.textContent = (order.indexOf(id) + 1) + ' / ' + order.length;
      }
      if (shouldFocus && activeBtn) activeBtn.focus();
    }

    nodes.forEach(n => n.addEventListener('click', () => selectNode(n.dataset.cseId, false)));
    board.querySelectorAll('[data-cse-jump]').forEach(btn => {
      btn.addEventListener('click', () => selectNode(btn.dataset.cseJump, false));
    });
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const idx = (order.indexOf(current) - 1 + order.length) % order.length;
        selectNode(order[idx], false);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const idx = (order.indexOf(current) + 1) % order.length;
        selectNode(order[idx], false);
      });
    }
    board.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (!e.target || !e.target.classList || !e.target.classList.contains('cse-node')) return;
      e.preventDefault();
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      const idx = (order.indexOf(current) + delta + order.length) % order.length;
      selectNode(order[idx], true);
    });

    selectNode(current, false);
  });
})();
