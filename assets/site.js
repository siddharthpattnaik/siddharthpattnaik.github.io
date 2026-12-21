// Site behaviour. Every feature here enhances markup that already works without JavaScript.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Nav background once the page scrolls
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 12);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Scroll reveals
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('in'));

  // Pointer glow on cards
  $$('.card').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // Form-factor tabs
  $$('[data-tabs]').forEach((root) => {
    const list = root.querySelector('.tabs');
    const panels = $$('.panel', root);
    if (!list || !panels.length) return;
    list.hidden = false;
    const tabs = $$('button', list);
    const select = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      if (focus) tabs[i].focus();
      // keep the selected tab visible inside the tab strip without scrolling the page
      const t = tabs[i], l = t.offsetLeft - list.offsetLeft;
      if (l < list.scrollLeft) list.scrollLeft = l - 8;
      else if (l + t.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = l + t.offsetWidth - list.clientWidth + 8;
      updateArrows(panels[i]);
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
    select(0);
  });

  // Gallery arrows
  function updateArrows(scope) {
    $$('.gallery-wrap', scope || document).forEach((w) => {
      const g = w.querySelector('.gallery');
      const [p, n] = [w.querySelector('.prev'), w.querySelector('.next')];
      if (!g || !p) return;
      p.disabled = g.scrollLeft < 8;
      n.disabled = g.scrollLeft + g.clientWidth > g.scrollWidth - 8;
    });
  }
  $$('.gallery-wrap').forEach((w) => {
    const g = w.querySelector('.gallery');
    $$('.g-nav', w).forEach((b) => b.addEventListener('click', () =>
      g.scrollBy({ left: (b.classList.contains('next') ? 1 : -1) * g.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' })));
    g.addEventListener('scroll', () => updateArrows(w), { passive: true });
  });
  addEventListener('load', () => updateArrows());
  addEventListener('resize', () => updateArrows());

  // Lightbox
  const lb = document.querySelector('.lightbox');
  if (lb && lb.showModal) {
    const img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let set = [], at = 0;
    const show = (i) => {
      at = (i + set.length) % set.length;
      const a = set[at], t = a.querySelector('img');
      img.src = a.href; img.alt = t.alt; cap.textContent = `${t.alt} · ${at + 1} of ${set.length}`;
    };
    $$('.gallery a').forEach((a) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      set = $$('a', a.closest('.gallery'));
      show(set.indexOf(a));
      lb.showModal();
    }));
    lb.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
    lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
    lb.addEventListener('close', () => { img.removeAttribute('src'); });
  }

  // Video facade: nothing is requested from YouTube until the poster is clicked
  $$('a.video-frame[data-yt]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0`;
    f.title = a.getAttribute('aria-label') || 'Video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    const box = document.createElement('div');
    box.className = 'video-frame';
    box.style.cursor = 'default';
    box.append(f);
    a.replaceWith(box);
  }));

  // Copy address
  $$('[data-copy]').forEach((b) => {
    if (!navigator.clipboard) { b.hidden = true; return; }
    const label = b.querySelector('span') || b, was = label.textContent;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); label.textContent = 'Copied'; }
      catch { label.textContent = 'Press Ctrl+C to copy'; }
      setTimeout(() => { label.textContent = was; }, 1800);
    });
  });

  // WebGL: loaded only when a canvas host nears the viewport. Under reduced motion the modules draw a still frame.
  if ('IntersectionObserver' in window) {
    const load = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      load.unobserve(e.target);
      const mod = e.target.classList.contains('showcase') ? '/assets/gl/showcase.js' : '/assets/gl/hero.js';
      import(mod).then((m) => m.default(e.target)).catch((err) => console.warn('WebGL enhancement skipped:', err));
    }), { rootMargin: '200px' });
    $$('.gl-bg, .showcase[data-layout]').forEach((el) => load.observe(el));
  }
})();
