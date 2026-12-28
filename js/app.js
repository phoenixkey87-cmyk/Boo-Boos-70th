/* Start-up */
(function () {
  'use strict';
  const App = window.App;
  const start = () => {
    if (/[?&]selftest\b/.test(location.search)) App.STORAGE_KEY = 'bb70.selftest.v1'; // never touch real data
    App.init().then(() => {
      if (/[?&]selftest\b/.test(location.search)) {
        const s = document.createElement('script');
        s.src = 'js/selftest.js';
        document.body.appendChild(s);
      }
    }).catch((e) => {
      console.error(e);
      document.getElementById('main').innerHTML = '<div class="card"><h3>The planner could not start</h3><p>' + App.esc(e && e.message) + '</p></div>';
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
