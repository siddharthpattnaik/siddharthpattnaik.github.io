// Site behaviour. Every page works without it: tabs are then headed lists, and pictures and videos plain links.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const modified = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

  // Home: the whole row opens the app. Its own links, and selecting its text, still work.
  $$('.app').forEach((row) => row.addEventListener('click', (e) => {
    if (e.target.closest('a') || String(getSelection())) return;
    const { href } = row.querySelector('.view');
    if (modified(e)) open(href, '_blank', 'noopener'); else location.assign(href);
  }));

  // The visitor's own device, so a phone does not open on pictures of a desktop
  const device = () => {
    const ua = navigator.userAgent;
    if (/iPhone|iPod/.test(ua)) return 'iphone';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ipad';
    if (/CrOS/.test(ua)) return 'chromebook';
    if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'android-phone' : 'android-tablet';
    return 'windows';
  };

  // Device tabs. The address names the open one (#panel-iphone), so it survives a refresh and can be shared.
  $$('[data-tabs]').forEach((root) => {
    const list = root.querySelector('.tabs'), tabs = $$('button', list), panels = $$('.panel', root);
    list.hidden = false;
    const select = (i) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      // bring the tab into its strip without scrolling the page
      const l = tabs[i].offsetLeft - list.offsetLeft, r = l + tabs[i].offsetWidth;
      if (l < list.scrollLeft) list.scrollLeft = l;
      else if (r > list.scrollLeft + list.clientWidth) list.scrollLeft = r - list.clientWidth;
      updateArrows();
    };
    const choose = (i) => { select(i); history.replaceState(null, '', '#' + panels[i].id); };
    const fromAddress = () => panels.findIndex((p) => '#' + p.id === location.hash);
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => choose(i));
      t.addEventListener('keydown', (e) => {
        const n = tabs.length, to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); choose(to); tabs[to].focus();
      });
    });
    addEventListener('hashchange', () => { const i = fromAddress(); if (i >= 0) { select(i); root.scrollIntoView(); } });
    const start = fromAddress();
    select(start >= 0 ? start : Math.max(panels.findIndex((p) => p.id === 'panel-' + device()), 0));
    if (start >= 0) root.scrollIntoView();
  });

  // Gallery arrows
  function updateArrows() {
    $$('.gallery-wrap').forEach((w) => {
      const g = w.querySelector('.gallery');
      w.querySelector('.prev').disabled = g.scrollLeft < 8;
      w.querySelector('.next').disabled = g.scrollLeft + g.clientWidth > g.scrollWidth - 8;
    });
  }
  $$('.gallery-wrap').forEach((w) => {
    const g = w.querySelector('.gallery');
    $$('.g-nav', w).forEach((b) => b.addEventListener('click', () => g.scrollBy({
      left: (b.classList.contains('next') ? 1 : -1) * g.clientWidth * 0.8,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })));
    g.addEventListener('scroll', updateArrows, { passive: true });
  });
  addEventListener('load', updateArrows);
  addEventListener('resize', updateArrows);

  // Screenshot viewer
  const lb = document.querySelector('.lightbox');
  if (lb && lb.showModal) {
    const img = lb.querySelector('img'), text = lb.querySelector('.lb-text'), count = lb.querySelector('.lb-count');
    let set = [], at = 0;
    const show = (i) => {
      at = (i + set.length) % set.length;
      const t = set[at].querySelector('img');
      // the large version of what is on the page, which may be the dark one
      img.src = t.currentSrc ? t.currentSrc.replace('-sm.', '.') : set[at].href;
      img.alt = ''; text.textContent = t.alt; count.textContent = `${at + 1} of ${set.length}`;
    };
    $$('.gallery a').forEach((a) => a.addEventListener('click', (e) => {
      if (modified(e)) return;
      e.preventDefault();
      set = $$('a', a.closest('.gallery'));
      show(set.indexOf(a));
      lb.showModal();
    }));
    lb.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
    lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target.tagName === 'FIGURE') lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
    lb.addEventListener('close', () => img.removeAttribute('src'));
  }

  // Nothing is requested from YouTube until a video is played
  $$('a.video-frame').forEach((a) => a.addEventListener('click', (e) => {
    if (modified(e)) return;
    e.preventDefault();
    const f = document.createElement('iframe'), box = document.createElement('div');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0`;
    f.title = a.getAttribute('aria-label');
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.className = 'video-frame';
    box.append(f);
    a.replaceWith(box);
    f.focus();
  }));

  // Copy the address
  $$('[data-copy]').forEach((b) => {
    if (!navigator.clipboard) { b.remove(); return; }
    b.hidden = false;
    const said = b.parentElement.querySelector('[role="status"]');
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); said.textContent = 'Copied'; }
      catch { said.textContent = 'Could not copy. Select the address and copy it.'; }
    });
  });
})();
