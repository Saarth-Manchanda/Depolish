'use strict';

  var DEMO_BEFORE = 'def get_even_squares(numbers: list[int]) -> list[int]:\n    """Return the squares of all even numbers."""\n    return [n * n for n in numbers if n % 2 == 0]\n';
  var DEMO_AFTER = 'def get_even_squares(numbers):\n    res = []\n    for x in numbers:\n        if x % 2 == 0:\n            temp = x * x\n            res.append(temp)\n    return res\n';
  $('demoBefore').innerHTML = highlight(DEMO_BEFORE, 'python');
  $('demoAfter').innerHTML = highlight(DEMO_AFTER, 'python');

  var lastMode = null;
  var route = function() {
    var app = (location.hash === '#app');
    var bodyEl = document.body;
    if (app === false) {
      bodyEl.classList.add('landing-mode');
    } else {
      bodyEl.classList.remove('landing-mode');
    }
    if (app === false) {
      buildLandingGrid();
    }
    if (lastMode !== app) {
      window.scrollTo(0, 0);
      lastMode = app;
    }
    refreshIcons();
  };
  window.addEventListener('hashchange', route);

  buildLandingGrid();
  renderInput();
  renderOutput('', 'javascript');
  updateKeyDot();
  updateEngineLabel();
  setBadge('idle');
  setSystem('ready');
  route();
  refreshIcons();
  window.addEventListener('load', refreshIcons);
