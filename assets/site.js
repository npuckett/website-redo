/* Thumbnail playback, click-to-play films and image zoom. No dependencies. */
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
  var items = Array.prototype.slice.call(document.querySelectorAll('img.zoomable'));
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

  items.forEach(function (el, i) {
    el.addEventListener('click', function () {
      show(i);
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
