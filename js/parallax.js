/* ROBO LAB — Synchronized Parallax, Scroll Reveal & Interactive Cursor */
(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // 1. Scroll-reveal (guaranteed visible check on load + scroll)
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  function checkReveals() {
    const vh = window.innerHeight || 800;
    reveals.forEach((el) => {
      if (el.classList.contains('visible')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh - 20) el.classList.add('visible');
    });
  }

  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.02, rootMargin: '0px 0px -20px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }
  checkReveals();

  // 2. Interactive Cursor + Toggle Option
  const cursorBtn = document.getElementById('cursorToggle');
  let cursorEnabled = finePointer && !reduced;
  try {
    const saved = localStorage.getItem('robolab_icursor');
    if (saved === '0') cursorEnabled = false;
    else if (saved === '1' && finePointer && !reduced) cursorEnabled = true;
  } catch (e) {}

  const dot = document.createElement('div');
  dot.className = 'icursor-dot';
  const ring = document.createElement('div');
  ring.className = 'icursor-ring';
  document.body.appendChild(dot);
  document.body.appendChild(ring);

  function syncCursorState() {
    document.body.classList.toggle('icursor-on', cursorEnabled);
    if (cursorBtn) {
      cursorBtn.classList.toggle('on', cursorEnabled);
      cursorBtn.textContent = cursorEnabled ? '✨ Kursor Interaktif: ON' : '✨ Kursor Interaktif: OFF';
    }
    if (!cursorEnabled) {
      dot.classList.remove('active', 'hover');
      ring.classList.remove('active', 'hover');
    }
  }
  syncCursorState();

  if (cursorBtn) {
    cursorBtn.addEventListener('click', () => {
      cursorEnabled = !cursorEnabled;
      try { localStorage.setItem('robolab_icursor', cursorEnabled ? '1' : '0'); } catch (e) {}
      syncCursorState();
    });
  }

  let curX = -100, curY = -100, ringX = -100, ringY = -100;
  let cursorLoopRunning = false;

  function animCursor() {
    if (!cursorEnabled) {
      cursorLoopRunning = false;
      return;
    }
    ringX += (curX - ringX) * 0.22;
    ringY += (curY - ringY) * 0.22;
    dot.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
    if (Math.abs(curX - ringX) > 0.2 || Math.abs(curY - ringY) > 0.2) {
      requestAnimationFrame(animCursor);
    } else {
      cursorLoopRunning = false;
    }
  }

  const interactiveSelector = 'a, button, input, select, .card, .spec-item, .flow-card, .px-chip';
  document.addEventListener('pointermove', (e) => {
    if (!cursorEnabled) return;
    curX = e.clientX;
    curY = e.clientY;
    dot.classList.add('active');
    ring.classList.add('active');

    const hovering = e.target && e.target.closest && e.target.closest(interactiveSelector);
    dot.classList.toggle('hover', !!hovering);
    ring.classList.toggle('hover', !!hovering);

    if (!cursorLoopRunning) {
      cursorLoopRunning = true;
      requestAnimationFrame(animCursor);
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    dot.classList.remove('active');
    ring.classList.remove('active');
  });

  // Card spotlight follow
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (!cursorEnabled) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--cx', `${e.clientX - r.left}px`);
      card.style.setProperty('--cy', `${e.clientY - r.top}px`);
    });
  });

  if (reduced) return;

  // 3. Synchronized Scroll & Hero Tilt Parallax
  const pxEls = Array.from(document.querySelectorAll('[data-px]'));
  const band = document.getElementById('flowBand');
  const flowGrid = document.getElementById('flowGrid');
  const hero = document.getElementById('heroParallax');
  const tiltCard = document.getElementById('heroTiltCard');

  let mouseX = 0;
  let mouseY = 0;
  let ticking = false;

  function updateParallax() {
    ticking = false;
    checkReveals();
    const sy = window.scrollY || window.pageYOffset || 0;

    pxEls.forEach((el) => {
      const speed = parseFloat(el.dataset.px) || 0;
      const ty = Math.max(-45, Math.min(45, sy * speed));
      const mx = mouseX * speed * 50;
      const my = mouseY * speed * 36;
      el.style.transform = `translate3d(${mx.toFixed(1)}px, ${(ty + my).toFixed(1)}px, 0)`;
    });

    if (band && flowGrid) {
      const rect = band.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = Math.max(-1, Math.min(1, (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh));
      flowGrid.style.transform = `translate3d(0, ${(progress * 10).toFixed(1)}px, 0)`;
    }
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateParallax);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', checkReveals, { passive: true });

  if (hero) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      mouseX = (e.clientX - r.left) / r.width - 0.5;
      mouseY = (e.clientY - r.top) / r.height - 0.5;
      requestTick();

      if (tiltCard && window.innerWidth > 900) {
        const rx = (-mouseY * 6).toFixed(2);
        const ry = (mouseX * 8).toFixed(2);
        tiltCard.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
    });

    hero.addEventListener('pointerleave', () => {
      mouseX = 0;
      mouseY = 0;
      requestTick();
      if (tiltCard) tiltCard.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg)';
    });
  }

  updateParallax();
})();
