(function () {
  const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isDesktopPointer || prefersReduced) return;

  let aura, ring, dot;
  let targetX = -200, targetY = -200;
  let ringX = -200, ringY = -200;
  let auraX = -200, auraY = -200;
  let visible = false;
  let rafId = null;

  function createElements() {
    aura = document.createElement('div');
    aura.className = 'wm-cursor-aura';

    ring = document.createElement('div');
    ring.className = 'wm-cursor-ring';

    dot = document.createElement('div');
    dot.className = 'wm-cursor-dot';

    document.body.append(aura, ring, dot);
    document.body.classList.add('wm-cursor-ready');
  }

  function setOpacity(val) {
    if (!aura || !ring || !dot) return;
    aura.style.opacity = val;
    ring.style.opacity = val;
    dot.style.opacity = val;
  }

  function loop() {
    ringX += (targetX - ringX) * 0.22;
    ringY += (targetY - ringY) * 0.22;

    auraX += (targetX - auraX) * 0.10;
    auraY += (targetY - auraY) * 0.10;

    dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
    aura.style.transform = `translate3d(${auraX - 95}px, ${auraY - 95}px, 0)`;

    rafId = requestAnimationFrame(loop);
  }

  function bindEvents() {
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        ringX = targetX;
        ringY = targetY;
        auraX = targetX;
        auraY = targetY;
        visible = true;
        setOpacity('1');
      }

      const targetEl = e.target && e.target.closest ? e.target : null;
      const isTextField = Boolean(targetEl && targetEl.closest('input, select, textarea, [contenteditable="true"]'));
      const interactive = Boolean(targetEl && targetEl.closest('a, button, [role="button"], .card-lift'));

      document.body.classList.toggle('wm-cursor-text', isTextField);
      document.body.classList.toggle('wm-cursor-hover', !isTextField && interactive);
    }, { passive: true });

    document.addEventListener('pointerdown', () => {
      document.body.classList.add('wm-cursor-down');
    }, { passive: true });

    document.addEventListener('pointerup', () => {
      document.body.classList.remove('wm-cursor-down');
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      visible = false;
      setOpacity('0');
      document.body.classList.remove('wm-cursor-hover', 'wm-cursor-down', 'wm-cursor-text');
    });

    window.addEventListener('blur', () => {
      visible = false;
      setOpacity('0');
      document.body.classList.remove('wm-cursor-hover', 'wm-cursor-down', 'wm-cursor-text');
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    createElements();
    bindEvents();
    rafId = requestAnimationFrame(loop);
  });
})();