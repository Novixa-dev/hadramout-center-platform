// before first paint: the reader's saved theme, else the device's
(function () {
  try {
    var t = localStorage.getItem('hc-book-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();
