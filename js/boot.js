/* AS Studio boot — runs before paint.
   Never hides page content with opacity:0 so mobile and slow connections
   always render immediately. */
(function () {
  try {
    var saved = localStorage.getItem('as-theme');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch (_) { /* private mode — ignore */ }
})();
