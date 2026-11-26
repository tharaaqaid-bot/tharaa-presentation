/* ================================================================
   Presentation Website — interaction controller
   Standalone script. No dependency on previous portfolio files.
   ================================================================ */
(function () {
  'use strict';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var total  = slides.length;
  if (!total) return;

  var deck          = document.getElementById('deck');
  var prevBtn       = document.getElementById('prevBtn');
  var nextBtn       = document.getElementById('nextBtn');
  var progressTrack = document.getElementById('progressTrack');
  var progressFill  = document.getElementById('progressFill');
  var currentLabel  = document.getElementById('currentLabel');
  var progressTitle = document.getElementById('progressTitle');
  var chapterLabel  = document.getElementById('chapterLabel');

  var menu          = document.getElementById('slideMenu');
  var menuToggle    = document.getElementById('menuToggle');
  var menuClose     = document.getElementById('menuClose');
  var menuList      = document.getElementById('menuList');
  var menuBackdrop  = menu.querySelector('[data-close-menu]');

  var current = 0;
  var animating = false;
  var menuOpen = false;
  var lastFocused = null;
  var closeTimer = null;
  var wheelLocked = false;
  var touchStart = null;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TRANSITION_MS = reduceMotion ? 30 : 730;

  function pad(n) { return String(n + 1).padStart(2, '0'); }

  function buildControls() {
    slides.forEach(function (slide, i) {
      var seg = document.createElement('button');
      seg.type = 'button';
      seg.className = 'segment';
      seg.dataset.index = String(i);
      seg.setAttribute('aria-label', 'Go to slide ' + (i + 1) + ': ' + slide.dataset.title);
      progressTrack.appendChild(seg);

      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.go = String(i);
      var num = document.createElement('span');
      num.className = 'menu-num';
      num.textContent = pad(i);
      var name = document.createElement('span');
      name.textContent = slide.dataset.title;
      btn.appendChild(num);
      btn.appendChild(name);
      li.appendChild(btn);
      menuList.appendChild(li);
    });
  }

  function updateUI() {
    var slide = slides[current];
    var title = slide.dataset.title || 'Slide ' + (current + 1);

    currentLabel.textContent = pad(current);
    progressTitle.textContent = title;
    chapterLabel.textContent = slide.dataset.chapter || title;
    progressFill.style.width = ((current + 1) / total * 100) + '%';
    document.title = pad(current) + ' / ' + pad(total - 1) + ' — ' + title + ' | AI: Transforming Our Future';

    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === total - 1;

    Array.prototype.forEach.call(progressTrack.children, function (seg, i) {
      if (i === current) seg.setAttribute('aria-current', 'step');
      else seg.removeAttribute('aria-current');
      if (i < current) seg.classList.add('is-done');
      else seg.classList.remove('is-done');
    });

    Array.prototype.forEach.call(menuList.querySelectorAll('button'), function (btn, i) {
      if (i === current) btn.classList.add('is-current');
      else btn.classList.remove('is-current');
    });

    slides.forEach(function (s, i) {
      s.setAttribute('aria-hidden', i === current ? 'false' : 'true');
    });
  }

  function syncHash() {
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#' + slides[current].id);
      }
    } catch (err) { /* file:// may restrict history — ignore */ }
  }

  function goTo(index, direction) {
    if (index < 0 || index >= total || index === current || animating) return;

    var dir = direction || (index > current ? 'next' : 'prev');
    var outgoing = slides[current];
    var incoming = slides[index];

    animating = true;
    incoming.scrollTop = 0;

    outgoing.dataset.state = 'exit-' + dir;
    outgoing.setAttribute('aria-hidden', 'true');
    incoming.dataset.state = dir === 'next' ? 'enter-next' : 'enter-prev';
    incoming.setAttribute('aria-hidden', 'false');

    /* Force style flush so the entering transform is the animation start point. */
    void incoming.offsetWidth;

    incoming.dataset.state = 'active';
    current = index;
    updateUI();
    syncHash();

    window.setTimeout(function () {
      outgoing.dataset.state = 'idle';
      animating = false;
    }, TRANSITION_MS);
  }

  function next() { if (current < total - 1) goTo(current + 1, 'next'); }
  function prev() { if (current > 0) goTo(current - 1, 'prev'); }

  /* ---------- Menu ---------- */
  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;
    window.clearTimeout(closeTimer);
    lastFocused = document.activeElement;
    menu.hidden = false;
    menu.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close slide menu');
    window.requestAnimationFrame(function () { if (menuOpen) menu.classList.add('is-open'); });
    /* Fallback for background tabs where requestAnimationFrame is throttled. */
    window.setTimeout(function () { if (menuOpen) menu.classList.add('is-open'); }, 80);
    window.setTimeout(function () { menuClose.focus(); }, 60);
  }

  function closeMenu(restoreFocus) {
    if (!menuOpen) return;
    menuOpen = false;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open slide menu');
    closeTimer = window.setTimeout(function () { menu.hidden = true; }, 360);
    if (restoreFocus !== false && lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  function trapMenuFocus(e) {
    if (e.key !== 'Tab') return;
    var focusables = Array.prototype.slice.call(
      menu.querySelectorAll('button:not([disabled])')
    );
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', function (e) {
    var goEl = e.target.closest('[data-go]');
    if (goEl) {
      e.preventDefault();
      if (menuOpen) closeMenu(false);
      goTo(parseInt(goEl.dataset.go, 10));
      return;
    }
    if (e.target.closest('[data-next]')) { next(); return; }
    if (e.target.closest('[data-open-menu]')) { openMenu(); return; }
    if (e.target.closest('[data-close-menu]')) { closeMenu(); return; }

    var seg = e.target.closest('.segment');
    if (seg) { goTo(parseInt(seg.dataset.index, 10)); return; }
  });

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  menuToggle.addEventListener('click', function () { menuOpen ? closeMenu() : openMenu(); });
  menuClose.addEventListener('click', function () { closeMenu(); });
  menuBackdrop.addEventListener('click', function () { closeMenu(); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen) {
      e.preventDefault(); closeMenu(); return;
    }
    if (menuOpen) { trapMenuFocus(e); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
      case 'Spacebar':
        e.preventDefault(); next(); break;
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        e.preventDefault(); prev(); break;
      case 'Home':
        e.preventDefault(); goTo(0); break;
      case 'End':
        e.preventDefault(); goTo(total - 1); break;
      default: break;
    }
  });

  function slideScrolls(dir, target) {
    var slide = target && target.closest ? target.closest('.slide') : null;
    if (!slide || slide.scrollHeight <= slide.clientHeight + 2) return false;
    var top = slide.scrollTop;
    var max = slide.scrollHeight - slide.clientHeight;
    return dir > 0 ? top < max - 2 : top > 2;
  }

  deck.addEventListener('wheel', function (e) {
    if (menuOpen || Math.abs(e.deltaY) < 12) return;
    var dir = e.deltaY > 0 ? 1 : -1;
    if (slideScrolls(dir, e.target)) return;
    e.preventDefault();
    if (wheelLocked) return;
    wheelLocked = true;
    dir > 0 ? next() : prev();
    window.setTimeout(function () { wheelLocked = false; }, 900);
  }, { passive: false });

  deck.addEventListener('touchstart', function (e) {
    if (menuOpen || e.touches.length !== 1) return;
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  deck.addEventListener('touchend', function (e) {
    if (!touchStart || menuOpen || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touchStart.x;
    var dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      dx < 0 ? next() : prev();
    } else if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.4) {
      var dir = dy < 0 ? 1 : -1;
      if (!slideScrolls(dir, e.target)) { dir > 0 ? next() : prev(); }
    }
  }, { passive: true });

  window.addEventListener('hashchange', function () {
    var id = window.location.hash.replace('#', '');
    var target = slides.findIndex(function (s) { return s.id === id; });
    if (target >= 0 && target !== current) goTo(target);
  });

  /* ---------- Init ---------- */
  buildControls();

  slides.forEach(function (s, i) {
    s.dataset.state = i === 0 ? 'active' : 'idle';
  });

  var hashIndex = -1;
  var rawHash = window.location.hash.replace('#', '');
  if (rawHash) {
    hashIndex = slides.findIndex(function (s) { return s.id === rawHash; });
  }
  if (hashIndex > 0) {
    slides[0].dataset.state = 'idle';
    current = hashIndex;
    slides[current].dataset.state = 'active';
  }

  updateUI();
  syncHash();
})();
