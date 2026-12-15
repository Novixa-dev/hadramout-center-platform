// the bare address opens the last language read, or the browser's (Arabic unless it prefers English)
(function () {
  try {
    var l = localStorage.getItem('hc-book-lang') || ((navigator.language || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar');
    location.replace(l + '/index.html');
  } catch (e) {}
})();
