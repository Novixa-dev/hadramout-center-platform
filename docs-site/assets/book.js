(function () {
  var script = document.currentScript;
  var lang = script.dataset.lang;
  var root = document.documentElement;
  try { localStorage.setItem('hc-book-lang', lang); } catch (e) {}

  // theme
  document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', t);
      try { localStorage.setItem('hc-book-theme', t); } catch (e) {}
    });
  });

  // sidebar on phones
  var menuBtn = document.querySelector('.menu-btn');
  var sidebar = document.getElementById('sidebar');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
    if (open) { var a = sidebar.querySelector('a'); if (a) a.focus(); }
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  sidebar.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  // current section in the on-page contents
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc:not(.toc--book) a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[decodeURIComponent(a.hash.slice(1))] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          tocLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          byId[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '0px 0px -70% 0px' });
    document.querySelectorAll('.prose h2[id]').forEach(function (h) { io.observe(h); });
  }

  // gentle reveal of blocks as they scroll in (skipped when the reader asks for less motion)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.cards li, .prose > .table, .prose > h2').forEach(function (el) { el.classList.add('reveal'); reveal.observe(el); });
  }

  // search: a small index per language, loaded on first use
  var dialog = document.querySelector('.search');
  var input = dialog.querySelector('input');
  var list = dialog.querySelector('.search-results');
  var count = dialog.querySelector('.search-count');
  var index = null;
  var lastFocus = null;
  var norm = function (s) {
    return s.toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  };
  function open() {
    lastFocus = document.activeElement;
    dialog.hidden = false;
    document.body.classList.add('search-open');
    input.focus();
    input.select();
    if (!index) fetch('search.json').then(function (r) { return r.json(); }).then(function (d) {
      index = d.map(function (e) { return Object.assign(e, { n: norm(e.t + ' ' + e.s + ' ' + e.x) }); });
      run();
    });
  }
  function close() {
    dialog.hidden = true;
    document.body.classList.remove('search-open');
    if (lastFocus) lastFocus.focus();
  }
  function escHtml(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function snippet(text, words) {
    var n = norm(text);
    var at = -1;
    words.some(function (w) { at = n.indexOf(w); return at >= 0; });
    var start = Math.max(0, at - 60);
    var s = (start ? '…' : '') + text.slice(start, start + 180) + '…';
    return escHtml(s);
  }
  function run() {
    var q = norm(input.value.trim());
    list.innerHTML = '';
    if (!q || !index) { count.textContent = ''; return; }
    var words = q.split(/\s+/).filter(Boolean);
    var hits = index
      .map(function (e) {
        if (!words.every(function (w) { return e.n.indexOf(w) >= 0; })) return null;
        var score = words.reduce(function (s, w) { return s + (norm(e.s).indexOf(w) >= 0 ? 5 : 0) + (norm(e.t).indexOf(w) >= 0 ? 3 : 0) + 1; }, 0);
        return { e: e, score: score };
      })
      .filter(Boolean)
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 12);
    count.textContent = hits.length ? hits.length + ' ' + script.dataset.results : script.dataset.empty;
    hits.forEach(function (h, i) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="' + h.e.u + '"><strong>' + escHtml(h.e.s || h.e.t) + '</strong><small>' + escHtml(h.e.t) + '</small><span>' + snippet(h.e.x, words) + '</span></a>';
      list.appendChild(li);
    });
  }
  document.querySelectorAll('[data-search-open]').forEach(function (b) { b.addEventListener('click', open); });
  input.addEventListener('input', run);
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && dialog.hidden && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    else if (e.key === 'Escape' && !dialog.hidden) close();
    else if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
    else if (!dialog.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var links = Array.prototype.slice.call(list.querySelectorAll('a'));
      if (!links.length) return;
      e.preventDefault();
      var i = links.indexOf(document.activeElement);
      var next = e.key === 'ArrowDown' ? (i + 1) % links.length : i <= 0 ? links.length - 1 : i - 1;
      links[next].focus();
    }
  });
})();

// Copy section anchor link with accessible toast feedback
(function () {
  var toast = document.querySelector('.toast');
  var script = document.querySelector('script[data-copied]');
  if (!toast || !script || !navigator.clipboard) return;
  var timer = null;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a.anchor');
    if (!a) return;
    var url = location.origin + location.pathname + a.getAttribute('href');
    navigator.clipboard.writeText(url).then(function () {
      toast.textContent = script.dataset.copied || 'Copied';
      toast.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(function () { toast.hidden = true; }, 2200);
    }).catch(function () {});
  });
})();
