/* Thumbnail playback, side lists, click-to-play films and image zoom.
 * No dependencies. */
(function () {
  'use strict';

  /* ---------------------------------------------------- card thumbnails */
  // Only play the looping thumbnails that are on screen, and not at all
  // for visitors who ask for reduced motion.
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var thumbs = document.querySelectorAll('.card video');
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
      var line = window.innerHeight * 0.35;
      var current = cards[0];
      cards.forEach(function (c) {
        if (c.getBoundingClientRect().top < line) current = c;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = cards[cards.length - 1];
      }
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
  var box = document.getElementById('lightbox');
  if (!box) return;
  var img = box.querySelector('img');
  var cap = box.querySelector('.lightbox-caption');
  var zoomable = Array.prototype.slice.call(document.querySelectorAll('img.zoomable'));
  var items = [];
  var at = -1;

  function show(i) {
    at = (i + items.length) % items.length;
    var el = items[at];
    var fc = el.closest('figure').querySelector('figcaption');
    img.src = el.dataset.zoom || el.currentSrc || el.src;
    img.alt = el.alt || '';
    cap.textContent = fc ? fc.textContent : '';
    box.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function close() {
    box.hidden = true;
    img.removeAttribute('src');
    document.body.style.overflow = '';
  }

  zoomable.forEach(function (el) {
    el.addEventListener('click', function () {
      // Step through what the filter shows.
      items = zoomable.filter(function (z) {
        return !z.closest('[hidden]');
      });
      show(items.indexOf(el));
    });
  });

  box.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'ArrowLeft') show(at - 1);
  });
})();
