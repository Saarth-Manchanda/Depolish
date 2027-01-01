'use strict';

// First-time guide tour for the tool. Styles: css/styles.css
(function() {
  var GUIDE_KEY = 'depolish_guide_done';
  var steps = [
    {
      sel: '.col:first-child .panel',
      title: 'Your code goes here',
      text: 'Paste or type the code you want to change in the Source pane. Line numbers and the counter update as you type.'
    },
    {
      sel: '#pasteBtn',
      title: 'Paste in one click',
      text: 'Paste fills the pane from your clipboard. Clear empties it. You can also press Ctrl + V inside the pane.'
    },
    {
      sel: '#openSettings',
      menu: true,
      title: 'Add your API key',
      text: 'Depolish uses your chosen LLM provider. Open Menu, choose API Key, select a provider, paste your key and press Save. The key stays in this browser.'
    },
    {
      sel: '#intensity',
      title: 'Pick a mess level',
      text: 'Choose how messy the rewrite gets: Mildly Junior, Overthinking Dev or Maximum Spaghetti.'
    },
    {
      sel: '#commentSlider',
      title: 'Choose comment style',
      text: 'Slide to set comment intensity: None (no comments), Light (few comments on complex parts), Medium (helpful comments throughout), or Heavy (super explanatory).'
    },
    {
      sel: '#humanizeBtn',
      title: 'Run the rewrite',
      text: 'Click Humanize Code, or press Ctrl + Enter. The changed code appears in the Output pane on the right.'
    },
    {
      sel: '#drawer',
      tab: 'diff',
      title: 'Read what changed',
      text: 'After a run, the Diff summary tab shows each changed block. Red lines are your original code, green lines are the rewrite.'
    },
    {
      sel: '#drawer',
      tab: 'diff',
      title: 'Accept or reject changes',
      text: 'Every change starts out applied to the Output. Reject puts your original lines back for that block, and Accept keeps the rewrite. Accept All and Reject All handle the blocks still pending. Reset restores your original code. Test the output before you use it.'
    }
  ];

  var idx = 0;
  var target = null;
  var spot = null;
  var card = null;
  var placeTimer = null;

  function build() {
    spot = document.createElement('div');
    spot.className = 'guide-spot';
    spot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(spot);

    card = document.createElement('div');
    card.className = 'guide-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'false');
    card.setAttribute('aria-labelledby', 'guideTitle');
    card.innerHTML =
      '<div class="panel-head">' +
        '<span class="label hot" id="guideStep"></span>' +
        '<button type="button" class="btn" id="guideClose" aria-label="Close guide"><i data-lucide="x"></i></button>' +
      '</div>' +
      '<div class="guide-body">' +
        '<div class="guide-title" id="guideTitle"></div>' +
        '<p class="guide-text" id="guideText"></p>' +
        '<label class="guide-never"><input type="checkbox" id="guideNever" /> Don\'t show this guide again</label>' +
      '</div>' +
      '<div class="guide-foot">' +
        '<button type="button" class="btn btn-sm" id="guideSkip">Skip</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="guideNext">Next</button>' +
      '</div>';
    document.body.appendChild(card);

    $('guideNext').addEventListener('click', next);
    $('guideSkip').addEventListener('click', finish);
    $('guideClose').addEventListener('click', finish);
    refreshIcons();
  }

  function clearTarget() {
    if (target) {
      target.classList.remove('guide-target');
      target = null;
    }
  }

  function showStep() {
    clearTarget();
    var step = steps[idx];
    if (!step) {
      finish();
      return;
    }
    if (step.tab && typeof setRightTab === 'function') {
      setRightTab(step.tab);
    }
    if (typeof setMoreMenu === 'function') {
      setMoreMenu(step.menu === true);
    }
    var el = document.querySelector(step.sel);
    if (!el) {
      idx = idx + 1;
      showStep();
      return;
    }
    target = el;
    target.classList.add('guide-target');
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });

    $('guideStep').textContent = 'Guide ' + (idx + 1) + ' / ' + steps.length;
    $('guideTitle').textContent = step.title;
    $('guideText').textContent = step.text;
    $('guideNext').textContent = (idx === steps.length - 1) ? 'Done' : 'Next';
    card.classList.add('open');

    clearTimeout(placeTimer);
    placeTimer = setTimeout(place, 60);
    refreshIcons();
  }

  function place() {
    if (!target || !card.classList.contains('open')) {
      return;
    }
    var pad = 6;
    var r = target.getBoundingClientRect();
    var top = r.top - pad;
    var left = r.left - pad;
    var width = r.width + pad * 2;
    var height = r.height + pad * 2;

    if (width > window.innerWidth - 8) {
      width = window.innerWidth - 8;
      left = 4;
    }

    spot.style.top = top + 'px';
    spot.style.left = left + 'px';
    spot.style.width = width + 'px';
    spot.style.height = height + 'px';
    spot.classList.add('show');

    var cw = card.offsetWidth;
    var ch = card.offsetHeight;
    var gap = 14;
    var ctop = top + height + gap;
    if (ctop + ch > window.innerHeight - 10) {
      ctop = top - ch - gap;
    }
    if (ctop < 10) {
      ctop = window.innerHeight - ch - 10;
    }
    var cleft = left + (width - cw) / 2;
    if (cleft < 10) {
      cleft = 10;
    }
    if (cleft + cw > window.innerWidth - 10) {
      cleft = window.innerWidth - cw - 10;
    }
    if (cleft < 10) {
      cleft = 10;
    }
    card.style.top = ctop + 'px';
    card.style.left = cleft + 'px';
  }

  function next() {
    if (idx >= steps.length - 1) {
      finish();
      return;
    }
    idx = idx + 1;
    showStep();
  }

  function finish() {
    if (!card) {
      return;
    }
    if ($('guideNever') && $('guideNever').checked) {
      store.set(GUIDE_KEY, '1');
    }
    card.classList.remove('open');
    spot.classList.remove('show');
    if (typeof setMoreMenu === 'function') {
      setMoreMenu(false);
    }
    clearTarget();
    clearTimeout(placeTimer);
  }

  function open() {
    if (!card) {
      build();
    }
    idx = 0;
    showStep();
  }

  function maybeStart() {
    var inApp = (location.hash === '#app');
    if (inApp === true) {
      if (store.get(GUIDE_KEY) === '' && (!card || !card.classList.contains('open'))) {
        setTimeout(open, 350);
      }
    } else if (card) {
      finish();
    }
  }

  window.addEventListener('hashchange', maybeStart);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && card && card.classList.contains('open')) {
      finish();
    }
  });

  maybeStart();
})();
