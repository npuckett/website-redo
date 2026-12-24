/* Behaviour for the layout previews. Loaded after site.js. */
(function () {
  'use strict';

  var all = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  var press = function (buttons, on) {
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === on));
    });
  };

  /* Projects A: cap and alignment, kept in the URL so a setting can be shared. */
  var params = new URLSearchParams(location.search);
  all('[data-choice]').forEach(function (group) {
    var name = group.dataset.choice;
    var buttons = all('button', group);
    var set = function (b) {
      press(buttons, b);
      document.body.dataset[name] = b.value;
    };
    buttons.forEach(function (b) {
      if (params.get(name) === b.value) set(b);
      b.addEventListener('click', function () {
        set(b);
        params.set(name, b.value);
        history.replaceState(null, '', '?' + params);
      });
    });
  });

  /* Projects C: mark the title of the image nearest the top of the screen. */
  var feed = all('.split-feed .card');
  if (feed.length) {
    var titles = all('.split-list a');
    var mark = function () {
      var line = window.innerHeight * 0.35;
      var at = feed[0];
      feed.forEach(function (c) {
        if (c.getBoundingClientRect().top < line) at = c;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) at = feed[feed.length - 1];
      titles.forEach(function (t) {
        t.classList.toggle('is-on', t.dataset.for === at.dataset.slug);
      });
    };
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        mark();
      });
    }, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  }

  /* Drawings B and Tools B: filter by group, with the choice in the hash. */
  var filters = all('[data-filter]');
  if (filters.length) {
    var items = all('[data-group]');
    var holder = items[0].parentNode;
    var apply = function (id) {
      var b = filters.find(function (f) { return f.dataset.filter === id; });
      if (!b) return;
      press(filters, b);
      holder.classList.toggle('is-filtered', !!id);
      items.forEach(function (it) {
        it.hidden = !!id && it.dataset.group !== id;
        if (it.hidden) all('video', it).forEach(function (v) { v.pause(); });
      });
    };
    filters.forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.dataset.filter);
        history.replaceState(null, '', b.dataset.filter ? '#' + b.dataset.filter : location.pathname);
        if (holder.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
      });
    });
    if (location.hash) apply(decodeURIComponent(location.hash.slice(1)));
  }

  /* Drawings C: thumbnails switch the drawing in their project's frame. */
  all('.frame').forEach(function (frame) {
    var thumbs = all('.frame-thumbs button', frame);
    var tiles = all('.tile', frame);
    thumbs.forEach(function (b, i) {
      b.addEventListener('click', function () {
        press(thumbs, b);
        tiles.forEach(function (t, j) {
          t.hidden = i !== j;
          if (t.hidden) all('video', t).forEach(function (v) { v.pause(); });
        });
      });
    });
  });

  /* Tools C: a link to a closed entry opens it. */
  var openTarget = function () {
    var el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === 'DETAILS') el.open = true;
  };
  window.addEventListener('hashchange', openTarget);
  openTarget();
})();
