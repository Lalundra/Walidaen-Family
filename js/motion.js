(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let observer = null;
  let progressBar = null;
  let scrollTicking = false;

  function ensureShellEffects() {
    if (!document.querySelector('.wm-scroll-progress')) {
      const wrap = document.createElement('div');
      wrap.className = 'wm-scroll-progress';
      progressBar = document.createElement('div');
      progressBar.className = 'wm-scroll-progress__bar';
      wrap.appendChild(progressBar);
      document.body.appendChild(wrap);
    } else {
      progressBar = document.querySelector('.wm-scroll-progress__bar');
    }

    if (!document.querySelector('.wm-page-curtain')) {
      const curtain = document.createElement('div');
      curtain.className = 'wm-page-curtain';
      document.body.appendChild(curtain);
    }
  }

  function updateScrollProgress() {
    scrollTicking = false;
    if (!progressBar) return;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    progressBar.style.setProperty('--scroll-progress', ratio.toFixed(4));
  }

  function bindScrollProgress() {
    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollProgress);
      }
    }, { passive: true });
    window.addEventListener('resize', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }

  function bindPageTransitions() {
    if (prefersReduced) return;

    document.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link) return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;

      const href = link.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

      let nextUrl;
      try {
        nextUrl = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (nextUrl.origin !== window.location.origin) return;
      if (nextUrl.href === window.location.href) return;

      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(() => {
        window.location.href = nextUrl.href;
      }, 150);
    });

    window.addEventListener('pageshow', () => {
      document.body.classList.remove('is-leaving');
      updateScrollProgress();
    });
  }

  function bindCardSpotlight() {
    if (!isDesktopPointer || prefersReduced) return;

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const card = e.target && e.target.closest ? e.target.closest('.glass-card') : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      card.style.setProperty('--spot-x', `${x.toFixed(1)}%`);
      card.style.setProperty('--spot-y', `${y.toFixed(1)}%`);
    }, { passive: true });
  }

  function bindButtonRipple() {
    if (prefersReduced) return;

    document.addEventListener('pointerdown', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('.btn-luxury') : null;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'wm-ripple';
      ripple.style.left = `${e.clientX - rect.left}px`;
      ripple.style.top = `${e.clientY - rect.top}px`;
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 580);
    }, { passive: true });
  }

  function setupObserver() {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-visible'));
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    }
    document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach(el => observer.observe(el));
  }

  window.renderSkeletonCards = function (count = 3, colsClass = 'grid-cols-1 sm:grid-cols-3 gap-5') {
    return `
      <div class="grid ${colsClass} animate-page" aria-hidden="true">
        ${Array.from({ length: count }).map(() => `
          <div class="rounded-3xl skeleton-box p-6 space-y-4 min-h-[150px]">
            <div class="flex justify-between">
              <div class="h-5 w-16 rounded-full bg-white/[0.06]"></div>
              <div class="h-4 w-4 rounded-full bg-white/[0.06]"></div>
            </div>
            <div class="h-3 w-24 rounded bg-white/[0.06]"></div>
            <div class="h-8 w-32 rounded-lg bg-white/[0.08]"></div>
          </div>
        `).join('')}
      </div>
    `;
  };

  window.refreshMotion = function (root = document) {
    if (prefersReduced || !root) return;
    document.documentElement.classList.add('reveal-ready');

    const targets = root.querySelectorAll('section, article, [data-reveal]');
    targets.forEach((el, i) => {
      if (!el.hasAttribute('data-reveal')) {
        el.setAttribute('data-reveal', '');
        el.style.setProperty('--reveal-delay', `${Math.min(i, 4) * 40}ms`);
      }
      if (el.classList.contains('glass-card') && !el.classList.contains('card-lift')) {
        el.classList.add('card-lift');
      }
    });

    setupObserver();
    requestAnimationFrame(updateScrollProgress);
  };

  window.addEventListener('DOMContentLoaded', () => {
    ensureShellEffects();
    bindScrollProgress();
    bindPageTransitions();
    bindCardSpotlight();
    bindButtonRipple();
    window.refreshMotion(document);
  });
})();