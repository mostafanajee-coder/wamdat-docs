(function () {
  'use strict';

  var lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  try {
    window.localStorage.setItem('wamdat.docs.lang', lang);
  } catch (e) { /* storage disabled */ }

  var sidebar = document.getElementById('docs-sidebar');
  var backdrop = document.getElementById('sidebar-backdrop');
  var openBtn = document.getElementById('menu-toggle');
  var closeBtn = document.getElementById('sidebar-close');
  var searchInput = document.getElementById('toc-search');
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-link'));
  var langSwitch = document.getElementById('lang-switch');
  var siteHeader = document.querySelector('.site-header');
  var mainContent = document.getElementById('main-content');
  var skipLink = document.querySelector('.skip-link');
  var desktopMq = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;

  // Polite live region for screen-reader feedback (clipboard, drawer status)
  var liveRegion = document.getElementById('docs-live-status');
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.id = 'docs-live-status';
    liveRegion.className = 'sr-only';
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    document.body.appendChild(liveRegion);
  }

  function announce(msg) {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    window.setTimeout(function () {
      liveRegion.textContent = msg;
    }, 30);
  }

  function isDesktop() {
    return desktopMq ? desktopMq.matches : window.innerWidth >= 1024;
  }

  function setElInert(el, value) {
    if (!el) return;
    if (value) {
      el.inert = true;
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
    } else {
      el.inert = false;
      el.removeAttribute('inert');
      el.removeAttribute('aria-hidden');
    }
  }

  function getFocusableIn(container) {
    if (!container) return [];
    var nodes = container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    return Array.prototype.slice.call(nodes).filter(function (el) {
      if (el.offsetParent === null) return false;
      var style = window.getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });
  }

  var drawerOpen = false;
  var returnFocusEl = null;

  function setBackgroundBlocked(blocked) {
    setElInert(siteHeader, blocked);
    setElInert(mainContent, blocked);
    setElInert(skipLink, blocked);
  }

  function syncViewportAccessibility() {
    if (!sidebar || !backdrop) return;
    if (isDesktop()) {
      drawerOpen = false;
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      setElInert(sidebar, false);
      setBackgroundBlocked(false);
      document.body.style.overflow = '';
      if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    } else if (!drawerOpen) {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      setElInert(sidebar, true);
      setBackgroundBlocked(false);
      document.body.style.overflow = '';
      if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function setDrawerOpen(open, options) {
    if (!sidebar || !backdrop) return;
    var opts = options || {};
    if (isDesktop()) {
      syncViewportAccessibility();
      return;
    }

    var wasOpen = drawerOpen;
    drawerOpen = !!open;

    sidebar.classList.toggle('is-open', drawerOpen);
    backdrop.classList.toggle('is-open', drawerOpen);
    if (openBtn) openBtn.setAttribute('aria-expanded', drawerOpen ? 'true' : 'false');

    if (drawerOpen) {
      returnFocusEl = opts.trigger || openBtn || document.activeElement;
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
      setElInert(sidebar, false);
      setBackgroundBlocked(true);
      document.body.style.overflow = 'hidden';

      var focusTarget = closeBtn || searchInput || getFocusableIn(sidebar)[0];
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus({ preventScroll: true });
        window.requestAnimationFrame(function () {
          if (drawerOpen && !sidebar.contains(document.activeElement)) {
            focusTarget.focus({ preventScroll: true });
          }
        });
      }
    } else {
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      setElInert(sidebar, true);
      setBackgroundBlocked(false);
      document.body.style.overflow = '';

      if (wasOpen && opts.restoreFocus !== false) {
        var target = openBtn || returnFocusEl;
        if (target && typeof target.focus === 'function') {
          target.focus({ preventScroll: true });
        }
      }
      returnFocusEl = null;
    }
  }

  // Initialize closed mobile drawer accessibility state immediately on load
  syncViewportAccessibility();

  if (desktopMq) {
    if (typeof desktopMq.addEventListener === 'function') {
      desktopMq.addEventListener('change', syncViewportAccessibility);
    } else if (typeof desktopMq.addListener === 'function') {
      desktopMq.addListener(syncViewportAccessibility);
    }
  }
  window.addEventListener('resize', syncViewportAccessibility);

  if (openBtn) {
    openBtn.addEventListener('click', function () {
      setDrawerOpen(!drawerOpen, { trigger: openBtn });
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      setDrawerOpen(false, { restoreFocus: true });
    });
  }
  if (backdrop) {
    backdrop.addEventListener('click', function () {
      setDrawerOpen(false, { restoreFocus: true });
    });
  }

  // Keyboard handling: Escape dismissal + focus trap inside modal drawer
  document.addEventListener('keydown', function (ev) {
    if (!drawerOpen || isDesktop()) return;

    if (ev.key === 'Escape') {
      ev.preventDefault();
      setDrawerOpen(false, { restoreFocus: true });
      return;
    }

    if (ev.key === 'Tab') {
      var focusables = getFocusableIn(sidebar);
      if (!focusables.length) {
        ev.preventDefault();
        return;
      }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      var active = document.activeElement;

      if (!sidebar.contains(active)) {
        ev.preventDefault();
        first.focus();
      } else if (ev.shiftKey && active === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && active === last) {
        ev.preventDefault();
        first.focus();
      }
    }
  });

  tocLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      if (!isDesktop() && drawerOpen) {
        setDrawerOpen(false, { restoreFocus: false });
      }
    });
  });

  // Preserve current section hash when switching AR <-> EN
  function syncLangHref() {
    if (!langSwitch) return;
    var baseHref = langSwitch.getAttribute('data-base-href') || langSwitch.getAttribute('href').split('#')[0];
    langSwitch.setAttribute('data-base-href', baseHref);
    var hash = window.location.hash || '';
    langSwitch.setAttribute('href', baseHref + hash);
  }
  if (langSwitch) {
    syncLangHref();
    window.addEventListener('hashchange', syncLangHref);
    langSwitch.addEventListener('click', function () {
      try {
        window.localStorage.setItem('wamdat.docs.lang', lang === 'ar' ? 'en' : 'ar');
      } catch (e) { /* noop */ }
    });
  }

  // Index the actual guide headings so new components are searchable.
  function normalizeSearch(value) {
    return value.toLowerCase().normalize('NFKD')
      .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').trim();
  }

  if (searchInput && sidebar) {
    var results = document.createElement('ul');
    results.className = 'toc-list component-results';
    var nav = sidebar.querySelector('.toc-nav');
    nav.prepend(results);
    var targets = Array.from(document.querySelectorAll('.component-card, #catalog-compare'));
    var entries = targets.map(function (target) {
      var heading = target.querySelector('h3') || target;
      var aliases = {
        'comp-tech-compare': 'compare comparison مقارنة المواصفات',
        'catalog-compare': 'compare comparison مقارنة المنتجات enable_catalog_compare',
        'comp-tech-deals': 'عروض تخفيضات deals',
        'comp-tech-launches': 'إصدارات إطلاق launches',
        'comp-shop-by-purpose': 'تسوق حسب الاستخدام purpose'
      };
      return { id: target.id, title: heading.textContent,
        text: normalizeSearch(heading.textContent + ' ' + target.id.replace(/-/g, ' ') + ' ' + (aliases[target.id] || '')) };
    });
    results.addEventListener('click', function (event) {
      if (event.target.closest('a') && drawerOpen) setDrawerOpen(false, { restoreFocus: false });
    });
    searchInput.addEventListener('input', function () {
      var q = normalizeSearch(searchInput.value);
      results.replaceChildren();
      nav.scrollTop = 0;
      nav.classList.toggle('is-filtered', Boolean(q));
      var count = 0;
      if (q) entries.forEach(function (entry) {
        if (!entry.text.includes(q)) return;
        var item = document.createElement('li');
        var link = document.createElement('a');
        link.className = 'toc-link';
        link.href = '#' + entry.id;
        link.textContent = entry.title;
        item.appendChild(link);
        results.appendChild(item);
        count++;
      });
      tocLinks.forEach(function (link) {
        var li = link.closest('.toc-item');
        if (!li) return;
        var match = normalizeSearch(link.textContent + ' ' + link.dataset.keywords).includes(q);
        li.classList.toggle('is-hidden', !match);
        if (match) count++;
      });
      if (!count) results.textContent = lang === 'ar' ? 'لا توجد نتائج' : 'No results';
      announce((lang === 'ar' ? 'عدد النتائج ' : 'Results ') + count);
    });
  }

  // Highlight active section on scroll
  var sections = Array.prototype.slice.call(document.querySelectorAll('section.doc-section[id]'));
  if ('IntersectionObserver' in window && sections.length && tocLinks.length) {
    var linkById = {};
    tocLinks.forEach(function (l) {
      var href = l.getAttribute('href') || '';
      if (href.charAt(0) === '#') linkById[href.slice(1)] = l;
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        tocLinks.forEach(function (l) { l.classList.remove('is-active'); });
        if (linkById[id]) linkById[id].classList.add('is-active');
      });
    }, { rootMargin: '-18% 0px -70% 0px', threshold: 0 });

    sections.forEach(function (sec) { observer.observe(sec); });
  }

  // Copy code blocks with graceful fallback and failure feedback
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  var copyButtons = Array.prototype.slice.call(document.querySelectorAll('.copy-btn'));
  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var block = btn.closest('.code-block');
      var codeEl = block && block.querySelector('pre code');
      if (!codeEl) return;
      var text = codeEl.textContent || '';
      var doneLabel = lang === 'ar' ? 'تم النسخ' : 'Copied';
      var failLabel = lang === 'ar' ? 'تعذر النسخ' : 'Copy failed';
      var failAnnounce = lang === 'ar'
        ? 'تعذر النسخ التلقائي. يمكنك تحديد النص ونسخه يدوياً.'
        : 'Automatic copy failed. Please select and copy the text manually.';
      var origLabel = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', origLabel);

      function showResult(ok) {
        btn.textContent = ok ? doneLabel : failLabel;
        btn.setAttribute('data-copy-status', ok ? 'ok' : 'failed');
        announce(ok ? doneLabel : failAnnounce);
        window.setTimeout(function () {
          btn.textContent = origLabel;
          btn.removeAttribute('data-copy-status');
        }, 2000);
      }

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(
          function () { showResult(true); },
          function () { showResult(fallbackCopy(text)); }
        );
      } else {
        showResult(fallbackCopy(text));
      }
    });
  });
})();
