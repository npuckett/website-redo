/* Thumbnail playback, side lists, click-to-play films and enlarged pictures.
 * No dependencies. */
(function () {
  'use strict';

  /* ---------------------------------------------------- card thumbnails */
  // Only play the looping thumbnails that are on screen, and not at all
  // for visitors who ask for reduced motion.
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var thumbs = document.querySelectorAll('.card video, .tile .zoom video');
  if (still) {
    thumbs.forEach(function (v) {
      v.removeAttribute('autoplay');
      v.pause();
    });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) e.target.play().catch(function () {});
          else e.target.pause();
        });
      },
      { rootMargin: '200px' }
    );
    thumbs.forEach(function (v) {
      io.observe(v);
    });
  }

  /* -------------------------------------------------- projects side list */
  // Marks the titles of the row of projects being looked at.
  var cards = Array.prototype.slice.call(document.querySelectorAll('.feed .card'));
  if (cards.length) {
    var titles = document.querySelectorAll('.side--titles a');
    var queued = false;
    var mark = function () {
      queued = false;
      // The line moves down the window with the scroll, so the first row is
      // marked at the top of the page and the last row at the bottom.
      var room = document.documentElement.scrollHeight - window.innerHeight;
      var line = window.innerHeight * (room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0);
      var current = cards[0];
      cards.forEach(function (c) {
        if (c.getBoundingClientRect().top < line) current = c;
      });
      var row = cards
        .filter(function (c) {
          return c.offsetTop === current.offsetTop;
        })
        .map(function (c) {
          return c.dataset.slug;
        });
      titles.forEach(function (t) {
        t.classList.toggle('is-on', row.indexOf(t.dataset.for) !== -1);
      });
    };
    var queue = function () {
      if (!queued) requestAnimationFrame(mark);
      queued = true;
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    mark();
  }

  /* ------------------------------------------- drawings and tools filter */
  // The choice is kept in the hash, so /drawings#pulse1 opens filtered.
  var filters = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  if (filters.length) {
    var sheet = document.querySelector('.sheet');
    var filter = function (id) {
      var known = filters.some(function (f) {
        return f.dataset.filter === id;
      });
      if (!known) return;
      filters.forEach(function (f) {
        f.setAttribute('aria-pressed', String(f.dataset.filter === id));
      });
      sheet.classList.toggle('is-filtered', !!id);
      sheet.querySelectorAll('[data-group]').forEach(function (el) {
        el.hidden = !!id && el.dataset.group !== id;
        if (el.hidden) {
          el.querySelectorAll('video').forEach(function (v) {
            v.pause();
          });
        }
      });
    };
    var fromHash = function () {
      filter(decodeURIComponent(location.hash.slice(1)));
    };
    filters.forEach(function (f) {
      f.addEventListener('click', function () {
        var id = f.dataset.filter;
        filter(id);
        history.replaceState(null, '', id ? '#' + id : location.pathname);
        if (sheet.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
      });
    });
    window.addEventListener('hashchange', fromHash);
    fromHash();
    // On phones the list scrolls sideways; bring the chosen filter into view.
    var on = document.querySelector('.side [aria-pressed="true"]');
    var strip = document.querySelector('.side');
    strip.scrollLeft = on.offsetLeft - strip.offsetLeft - 16;
  }

  /* -------------------------------------------------------------- films */
  document.querySelectorAll('.video').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.embed) {
        var frame = document.createElement('iframe');
        frame.src = btn.dataset.embed;
        frame.title = btn.dataset.title || 'Video';
        frame.allow = 'autoplay; fullscreen; picture-in-picture';
        frame.allowFullscreen = true;
        frame.style.cssText = btn.getAttribute('style') || '';
        btn.replaceWith(frame);
        return;
      }
      var video = document.createElement('video');
      video.src = btn.dataset.src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.style.cssText = btn.getAttribute('style') || '';
      btn.replaceWith(video);
      video.play().catch(function () {});
    });
  });

  /* --------------------------------------------------------------- zoom */
  // A <dialog>, so the browser keeps the keyboard inside it, closes it on
  // Escape and stops the page behind from being used.
  var box = document.getElementById('lightbox');
  if (!box || !box.showModal) return;
  var part = function (name) {
    return box.querySelector('.lightbox-' + name);
  };
  var stage = part('stage');
  var img = stage.querySelector('img');
  var film = stage.querySelector('video');
  var size = part('size');
  var openers = Array.prototype.slice.call(document.querySelectorAll('.zoom'));
  var items = [];
  var at = -1;
  var opener = null;

  // Full size is the file's own size, and at least twice the fitted one, so
  // the labels on wide drawings can be read on a phone.
  function fullWidth() {
    return Math.max(img.naturalWidth, stage.clientWidth * 2);
  }

  function setFull(on, x, y) {
    box.classList.toggle('is-full', on);
    img.style.width = on ? fullWidth() + 'px' : '';
    size.textContent = on ? 'Fit to screen' : 'Full size';
    if (on) {
      stage.tabIndex = 0;
      stage.scrollLeft = img.offsetWidth * (x === undefined ? 0.5 : x) - stage.clientWidth / 2;
      stage.scrollTop = img.offsetHeight * (y === undefined ? 0.5 : y) - stage.clientHeight / 2;
    } else {
      stage.removeAttribute('tabindex');
    }
  }

  function stopFilm() {
    film.pause();
    film.removeAttribute('src');
    film.load();
  }

  function show(i) {
    at = (i + items.length) % items.length;
    var el = items[at].querySelector('img, video');
    var moving = el.tagName === 'VIDEO';
    var alt = (moving ? el.getAttribute('aria-label') : el.alt) || '';
    var fc = items[at].closest('figure').querySelector('figcaption');
    setFull(false);
    img.hidden = size.hidden = moving;
    film.hidden = !moving;
    if (moving) {
      img.removeAttribute('src');
      film.poster = el.poster;
      film.src = el.src;
      film.setAttribute('aria-label', alt);
      if (!still) film.play().catch(function () {});
    } else {
      stopFilm();
      img.src = el.dataset.zoom || el.currentSrc || el.src;
      img.alt = alt;
    }
    part('caption').textContent = fc ? fc.textContent : '';
    part('count').textContent = items.length > 1 ? at + 1 + ' / ' + items.length : '';
    part('status').textContent = 'Picture ' + (at + 1) + ' of ' + items.length + (alt ? ': ' + alt : '');
    part('prev').hidden = part('next').hidden = items.length < 2;
  }

  openers.forEach(function (el) {
    el.addEventListener('click', function () {
      // Step through what the filter shows.
      items = openers.filter(function (o) {
        return !o.closest('[hidden]');
      });
      opener = el;
      document.documentElement.style.overflow = 'hidden';
      box.showModal();
      show(items.indexOf(el));
      part('close').focus();
    });
  });

  box.addEventListener('close', function () {
    img.removeAttribute('src');
    stopFilm();
    document.documentElement.style.overflow = '';
    if (opener) opener.focus();
  });
  part('close').addEventListener('click', function () {
    box.close();
  });
  part('prev').addEventListener('click', function () {
    show(at - 1);
  });
  part('next').addEventListener('click', function () {
    show(at + 1);
  });
  size.addEventListener('click', function () {
    setFull(!box.classList.contains('is-full'));
  });
  img.addEventListener('click', function (e) {
    var r = img.getBoundingClientRect();
    setFull(!box.classList.contains('is-full'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  // Anywhere else on the background closes it.
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target === stage) box.close();
  });
  box.addEventListener('keydown', function (e) {
    // At full size the arrow keys move around the picture instead.
    if (document.activeElement === stage || document.activeElement === film || items.length < 2) return;
    if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'ArrowLeft') show(at - 1);
  });
})();
