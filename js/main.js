'use strict';

  var DEMO_BEFORE = 'def get_even_squares(numbers: list[int]) -> list[int]:\n    """Return the squares of all even numbers."""\n    return [n * n for n in numbers if n % 2 == 0]\n';
  var DEMO_AFTER = 'def get_even_squares(numbers):\n    res = []\n    for x in numbers:\n        if x % 2 == 0:\n            temp = x * x\n            res.append(temp)\n    return res\n';
  $('demoBefore').innerHTML = highlight(DEMO_BEFORE, 'python');
  $('demoAfter').innerHTML = highlight(DEMO_AFTER, 'python');

  var lastMode = null;
  // Reveal blocks once, when they enter the viewport.
  var revealItems = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    var revealObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    revealItems.forEach(function(el) { revealObserver.observe(el); });
  }

  var route = function() {
    var app = (location.hash === '#app');
    var bodyEl = document.body;
    if (app === false) {
      bodyEl.classList.add('landing-mode');
    } else {
      bodyEl.classList.remove('landing-mode');
    }
    if (lastMode !== app) {
      window.scrollTo(0, 0);
      lastMode = app;
    }
    refreshIcons();
  };
  window.addEventListener('hashchange', route);

  renderInput();
  renderOutput('', 'javascript');
  updateKeyDot();
  updateEngineLabel();
  setBadge('idle');
  setSystem('ready');
  route();
  refreshIcons();
  window.addEventListener('load', refreshIcons);
