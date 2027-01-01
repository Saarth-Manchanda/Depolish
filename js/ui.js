'use strict';

  var setSystem = function(state) {
    var chip = $('sysChip');
    if (!chip) return;
    chip.className = 'status-inline';
    var dot = chip.querySelector('.dot');
    if (dot) dot.classList.remove('pulse');
    var textEl = $('sysText');
    if (state === 'ready') {
      if (textEl) textEl.textContent = 'System: Ready';
      chip.classList.add('ready');
    } else if (state === 'busy') {
      if (textEl) textEl.textContent = 'System: Processing';
      chip.classList.add('busy');
      if (dot) dot.classList.add('pulse');
    } else {
      if (textEl) textEl.textContent = 'System: Fault';
      chip.classList.add('fault');
    }
  };
  var setBadge = function(kind) {
    var b = $('statusBadge');
    if (!b) return;
    b.className = 'chip';
    var textEl = $('statusText');
    if (kind === 'ok') {
      b.classList.add('blue');
      if (textEl) textEl.textContent = 'Verified: Functionality preserved';
    } else if (kind === 'busy') {
      b.classList.add('orange');
      if (textEl) textEl.textContent = 'Processing...';
    } else if (kind === 'err') {
      b.classList.add('red');
      if (textEl) textEl.textContent = 'Run failed';
    } else {
      if (textEl) textEl.textContent = 'Awaiting input';
    }
  };
  var showError = function(title, msg) {
    $('bannerTitle').textContent = title;
    $('bannerMsg').textContent = msg;
    $('banner').classList.add('show');
  };
  var hideError = function() {
    $('banner').classList.remove('show');
  };
  $('bannerClose').addEventListener('click', hideError);

  var updateEngineLabel = function() {
    var engineEl = $('engineLabel');
    if (engineEl) engineEl.textContent = formatEngineLabel();
  };
  var updateKeyDot = function() {
    var hasKey = store.get(LS.key).trim() !== '';
    if (hasKey === true) {
      $('keyDot').style.color = 'var(--ok)';
    } else {
      $('keyDot').style.color = 'var(--danger)';
    }
  };

  var setBusy = function(on) {
    busy = on;
    $('humanizeBtn').disabled = on;
    var labelText = 'Humanize Code';
    if (on === true) {
      labelText = 'Injecting imperfection...';
    }
    $('humanizeLabel').textContent = labelText;
    var iconContent = '<i data-lucide="wand-sparkles"></i>';
    if (on === true) {
      iconContent = '<div class="spinner"></div>';
    }
    $('humanizeIcon').innerHTML = iconContent;
    var busyDisplay = 'none';
    if (on === true) {
      busyDisplay = 'flex';
    }
    $('busy').style.display = busyDisplay;
    var sysState = 'ready';
    if (on === true) {
      sysState = 'busy';
    }
    setSystem(sysState);
    if (on === true) {
      setBadge('busy');
      $('busyNote').textContent = '';
      var t0 = performance.now();
      clearInterval(timerId);
      timerId = setInterval(function() {
        var diff = performance.now() - t0;
        $('busyTimer').textContent = (diff / 1000).toFixed(1) + 's';
      }, 100);
    } else {
      clearInterval(timerId);
    }
    refreshIcons();
  };

  var rightTabs = {
    output: { tab: $('tabOutput'), panel: $('outputPanel') },
    diff: { tab: $('tabDiff'), panel: $('drawer') }
  };
  var setRightTab = function(name, focusTab) {
    var target = rightTabs[name] ? name : 'output';
    Object.keys(rightTabs).forEach(function(key) {
      var pair = rightTabs[key];
      var isActive = key === target;
      pair.tab.classList.toggle('active', isActive);
      pair.tab.setAttribute('aria-selected', String(isActive));
      pair.tab.tabIndex = isActive ? 0 : -1;
      pair.panel.classList.toggle('active', isActive);
    });
    if (focusTab === true && rightTabs[target]) {
      rightTabs[target].tab.focus();
    }
  };
  var setDrawer = function(open) {
    setRightTab(open === true ? 'diff' : 'output');
  };
  Object.keys(rightTabs).forEach(function(key) {
    var pair = rightTabs[key];
    pair.tab.addEventListener('click', function() {
      setRightTab(key);
    });
    pair.tab.addEventListener('keydown', function(e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var nextKey = (key === 'output') ? 'diff' : 'output';
      setRightTab(nextKey, true);
    });
  });
  $('resetDiffBtn').addEventListener('click', function() {
    resetDiff();
  });

  var moreMenuBtn = $('moreMenuBtn');
  var moreMenu = $('moreMenu');
  var setMoreMenu = function(open) {
    if (!moreMenuBtn || !moreMenu) return;
    var isOpen = open === true;
    moreMenu.classList.toggle('open', isOpen);
    moreMenuBtn.setAttribute('aria-expanded', String(isOpen));
  };
  if (moreMenuBtn && moreMenu) {
    moreMenuBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      setMoreMenu(!moreMenu.classList.contains('open'));
    });
    moreMenu.addEventListener('click', function(e) {
      if (e.target.closest('#myCodesBtn') || e.target.closest('#openSettings')) {
        setMoreMenu(false);
      }
    });
    document.addEventListener('click', function(e) {
      if (!moreMenu.classList.contains('open')) return;
      if (!moreMenu.contains(e.target) && !moreMenuBtn.contains(e.target)) {
        setMoreMenu(false);
      }
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        setMoreMenu(false);
      }
    });
  }
  var renderChanges = function(list) {
    var countText = list.length + ' change';
    if (list.length !== 1) {
      countText += 's';
    }
    $('changeCount').textContent = countText;
    if (list.length > 0) {
      var htmlRows = [];
      var i = 0;
      while (i < list.length) {
        var c = list[i];
        var borderStyle = '';
        if (i === 0) {
          borderStyle = 'border-top:0;';
        }
        var numStr = String(i + 1).padStart(2, '0');
        var rowHtml = '<div class="change-row" style="' + borderStyle + '"><span class="n">' + numStr + '</span><span>' + esc(String(c)) + '</span></div>';
        htmlRows.push(rowHtml);
        i = i + 1;
      }
      $('changeList').innerHTML = htmlRows.join('');
    } else {
      $('changeList').innerHTML = '<div style="padding:14px 12px;color:var(--muted);font-size:12.5px;">The model returned no change notes.</div>';
    }
  };

  var lastDiffResult = null;
  var acceptedHunks = [];
  var rejectedHunks = [];

  var renderDiffView = function(source, output) {
    if (!source || !output) {
      $('changeList').innerHTML = '<div style="padding:14px 12px;color:var(--muted);font-size:12.5px;">No diff available.</div>';
      $('resetDiffBtn').style.display = 'none';
      return;
    }
    lastDiffResult = diff.computeDiff(source, output, 3);
    acceptedHunks = [];
    rejectedHunks = [];
    var diffHtml = diff.renderDiff(lastDiffResult);
    $('changeList').innerHTML = diffHtml;
    var count = lastDiffResult.hunks.length;
    $('changeCount').textContent = count + (count === 1 ? ' change' : ' changes');

    var container = $('changeList').querySelector('.diff-container');
    if (container) {
      container.addEventListener('click', function(e) {
        var acceptBtn = e.target.closest('.diff-accept');
        var rejectBtn = e.target.closest('.diff-reject');
        if (acceptBtn) {
          var hunkIndex = parseInt(acceptBtn.dataset.hunkIndex, 10);
          acceptHunk(hunkIndex);
        } else if (rejectBtn) {
          var hunkIndex = parseInt(rejectBtn.dataset.hunkIndex, 10);
          rejectHunk(hunkIndex);
        }
      });
    }
    updateDiffSummary();
    $('resetDiffBtn').style.display = '';
  };

  var acceptHunk = function(hunkIndex) {
    if (!lastDiffResult) return;
    if (!acceptedHunks.includes(hunkIndex)) {
      acceptedHunks.push(hunkIndex);
    }
    rejectedHunks = rejectedHunks.filter(function(i) { return i !== hunkIndex; });
    updateHunkUI(hunkIndex, 'accepted');
    updateDiffSummary();
    applyAcceptedHunks();
  };

  var rejectHunk = function(hunkIndex) {
    if (!lastDiffResult) return;
    if (!rejectedHunks.includes(hunkIndex)) {
      rejectedHunks.push(hunkIndex);
    }
    acceptedHunks = acceptedHunks.filter(function(i) { return i !== hunkIndex; });
    updateHunkUI(hunkIndex, 'rejected');
    updateDiffSummary();
    applyAcceptedHunks();
  };

  var updateHunkUI = function(hunkIndex, state) {
    var hunkEl = $('changeList').querySelector('.diff-hunk[data-hunk-index="' + hunkIndex + '"]');
    if (!hunkEl) return;
    var acceptBtn = hunkEl.querySelector('.diff-accept');
    var rejectBtn = hunkEl.querySelector('.diff-reject');
    hunkEl.classList.remove('accepted', 'rejected', 'pending');
    hunkEl.classList.add(state);
    if (state === 'accepted') {
      acceptBtn.disabled = true;
      acceptBtn.style.opacity = '0.5';
      rejectBtn.disabled = false;
      rejectBtn.style.opacity = '';
    } else if (state === 'rejected') {
      rejectBtn.disabled = true;
      rejectBtn.style.opacity = '0.5';
      acceptBtn.disabled = false;
      acceptBtn.style.opacity = '';
    } else {
      acceptBtn.disabled = false;
      acceptBtn.style.opacity = '';
      rejectBtn.disabled = false;
      rejectBtn.style.opacity = '';
    }
  };

  var updateDiffSummary = function() {
    var total = lastDiffResult ? lastDiffResult.hunks.length : 0;
    var accepted = acceptedHunks.length;
    var rejected = rejectedHunks.length;
    var pending = total - accepted - rejected;
    var summaryEl = $('changeList').querySelector('.diff-summary');
    if (!summaryEl) {
      summaryEl = document.createElement('div');
      summaryEl.className = 'diff-summary';
      var changeList = $('changeList');
      if (changeList.firstChild) {
        changeList.insertBefore(summaryEl, changeList.firstChild);
      } else {
        changeList.appendChild(summaryEl);
      }
    }
    var acceptAllHtml = '';
    var rejectAllHtml = '';
    if (pending > 0) {
      acceptAllHtml = '<button type="button" class="btn btn-sm diff-accept-all" title="Accept all pending hunks"><i data-lucide="check-check"></i>Accept All</button>';
      rejectAllHtml = '<button type="button" class="btn btn-sm diff-reject-all" title="Reject all pending hunks"><i data-lucide="x"></i>Reject All</button>';
    }
    summaryEl.innerHTML =
      '<span class="stat accepted"><span class="dot"></span>' + accepted + ' accepted</span>' +
      '<span class="stat rejected"><span class="dot"></span>' + rejected + ' rejected</span>' +
      '<span class="stat pending"><span class="dot"></span>' + pending + ' pending</span>' +
      '<div class="diff-bulk-actions" style="margin-left:auto;display:flex;gap:6px;">' + acceptAllHtml + rejectAllHtml + '</div>';

    var acceptAllBtn = summaryEl.querySelector('.diff-accept-all');
    var rejectAllBtn = summaryEl.querySelector('.diff-reject-all');
    if (acceptAllBtn) {
      acceptAllBtn.addEventListener('click', function() {
        acceptAllHunks();
      });
    }
    if (rejectAllBtn) {
      rejectAllBtn.addEventListener('click', function() {
        rejectAllHunks();
      });
    }
    refreshIcons();
  };

  var acceptAllHunks = function() {
    if (!lastDiffResult) return;
    for (var i = 0; i < lastDiffResult.hunks.length; i++) {
      if (!acceptedHunks.includes(i) && !rejectedHunks.includes(i)) {
        acceptedHunks.push(i);
        updateHunkUI(i, 'accepted');
      }
    }
    updateDiffSummary();
    applyAcceptedHunks();
  };

  var rejectAllHunks = function() {
    if (!lastDiffResult) return;
    for (var i = 0; i < lastDiffResult.hunks.length; i++) {
      if (!acceptedHunks.includes(i) && !rejectedHunks.includes(i)) {
        rejectedHunks.push(i);
        updateHunkUI(i, 'rejected');
      }
    }
    updateDiffSummary();
    applyAcceptedHunks();
  };

  var applyAcceptedHunks = function() {
    if (!lastDiffResult || !lastSource) return;
    // Pending hunks stay applied; only rejected ones revert to the original.
    var kept = lastDiffResult.hunks.map(function(_, i) { return i; })
      .filter(function(i) { return !rejectedHunks.includes(i); });
    var newCode = diff.applyHunks(lastSource, lastDiffResult, kept);
    lastOutput = newCode;
    var lang = effLang(lastSource);
    renderOutput(newCode, lang);
    $('outEmpty').style.display = 'none';
    $('copyBtn').disabled = false;
    $('dlBtn').disabled = false;
  };

  var resetDiff = function() {
    lastDiffResult = null;
    acceptedHunks = [];
    rejectedHunks = [];
    lastOutput = lastSource;
    var lang = effLang(lastSource);
    renderOutput(lastOutput, lang);
    renderChanges([]);
    $('elapsed').style.display = 'none';
    setDrawer(false);
    setBadge('idle');
    $('resetDiffBtn').style.display = 'none';
  };

  var flashTip = function(el, text) {
    if (!el) {
      return;
    }
    if (text) {
      el.textContent = text;
    }
    el.classList.add('show');
    clearTimeout(el._tipTimer);
    el._tipTimer = setTimeout(function() {
      el.classList.remove('show');
      if (el.dataset.default) {
        el.textContent = el.dataset.default;
      }
    }, 1400);
  };
  var copyText = async function(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (errClip) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (errExec) {
        return false;
      }
    }
  };
  $('copyBtn').addEventListener('click', async function() {
    if (!lastOutput) {
      return;
    }
    var ok = await copyText(lastOutput);
    var tipMsg = 'Copied!';
    if (ok === false) {
      tipMsg = 'Copy failed';
    }
    flashTip($('copyTip'), tipMsg);
  });
  $('dlBtn').addEventListener('click', function() {
    if (!lastOutput) {
      return;
    }
    var blob = new Blob([lastOutput], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    var extKey = lastLang;
    var fileExt = EXT[extKey];
    if (!fileExt) {
      fileExt = 'txt';
    }
    a.download = 'humanized.' + fileExt;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
    }, 1000);
  });
  $('pasteBtn').addEventListener('click', async function() {
    try {
      var t = await navigator.clipboard.readText();
      if (!t) {
        flashTip($('pasteTip'), 'Clipboard empty');
        return;
      }
      inText.value = t;
      renderInput();
      hideError();
    } catch (errPaste) {
      flashTip($('pasteTip'), 'Blocked: press Ctrl+V');
      inText.focus();
    }
  });
  $('clearBtn').addEventListener('click', function() {
    inText.value = '';
    renderInput();
    hideError();
    inText.focus();
  });

  $('loadSampleBtn').addEventListener('click', function() {
    var sel = $('langSel').value;
    var hasSample = SAMPLES[sel];
    var pick = 'python';
    if (hasSample) {
      pick = sel;
    }
    inText.value = SAMPLES[pick];
    renderInput();
    hideError();
    inText.focus();
  });

  var storedLang = store.get(LS.lang, 'auto');
  ensureLangOption(storedLang);
  $('langSel').value = storedLang;
  var checkSelVal = $('langSel').value;
  if (!checkSelVal) {
    $('langSel').value = 'auto';
  }
  $('langSel').addEventListener('change', function() {
    store.set(LS.lang, $('langSel').value);
    renderInput();
  });

  function ensureLangOption(key) {
    var sel = $('langSel');
    var isValidName = LANG_NAMES[key];
    if (!isValidName || key === 'auto') {
      return;
    }
    var opts = [...sel.options];
    var exists = false;
    var iOpt = 0;
    while (iOpt < opts.length) {
      if (opts[iOpt].value === key) {
        exists = true;
      }
      iOpt = iOpt + 1;
    }
    if (exists === false) {
      var o = document.createElement('option');
      o.value = key;
      o.textContent = LANG_NAMES[key];
      sel.appendChild(o);
    }
  }

  var langModal = $('langModal');
  var paintLangGrid = function() {
    var cur = $('langSel').value;
    var gridHtml = [];
    var iLang = 0;
    while (iLang < MORE_LANGS.length) {
      var k = MORE_LANGS[iLang];
      var isPressed = (k === cur);
      var btnHtml = '<button type="button" class="lang-btn" data-lang="' + k + '" aria-pressed="' + isPressed + '">' + esc(LANG_NAMES[k]) + '</button>';
      gridHtml.push(btnHtml);
      iLang = iLang + 1;
    }
    $('langGrid').innerHTML = gridHtml.join('');
  };
  $('moreLangBtn').addEventListener('click', function() {
    paintLangGrid();
    langModal.classList.add('open');
  });
  var closeLangModal = function() {
    langModal.classList.remove('open');
  };
  $('langModalClose').addEventListener('click', closeLangModal);
  langModal.addEventListener('mousedown', function(e) {
    if (e.target === langModal) {
      closeLangModal();
    }
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeLangModal();
    }
  });
  $('langGrid').addEventListener('click', function(e) {
    var b = e.target.closest('.lang-btn');
    if (!b) {
      return;
    }
    var k = b.dataset.lang;
    ensureLangOption(k);
    $('langSel').value = k;
    store.set(LS.lang, k);
    renderInput();
    closeLangModal();
  });

  var paintLevel = function() {
    var buttons = document.querySelectorAll('#intensity button');
    var iBtn = 0;
    while (iBtn < buttons.length) {
      var b = buttons[iBtn];
      var lvlNum = parseInt(b.dataset.lvl, 10);
      var isMatch = (lvlNum === level);
      b.setAttribute('aria-pressed', String(isMatch));
      iBtn = iBtn + 1;
    }
  };
  var intensityBtns = document.querySelectorAll('#intensity button');
  var iInt = 0;
  while (iInt < intensityBtns.length) {
    (function() {
      var b = intensityBtns[iInt];
      b.addEventListener('click', function() {
        var parsedLvl = parseInt(b.dataset.lvl, 10);
        level = parsedLvl;
        store.set(LS.lvl, String(level));
        paintLevel();
      });
    })();
    iInt = iInt + 1;
  }
  paintLevel();

  var paintCommentLevel = function() {
    var slider = $('commentSlider');
    if (slider) {
      slider.value = commentIntensity;
    }
    var labels = document.querySelectorAll('.slider-label');
    var iLabel = 0;
    while (iLabel < labels.length) {
      var l = labels[iLabel];
      var lvlNum = parseInt(l.dataset.level, 10);
      if (lvlNum === commentIntensity) {
        l.classList.add('active');
      } else {
        l.classList.remove('active');
      }
      iLabel = iLabel + 1;
    }
  };

  var commentSlider = $('commentSlider');
  if (commentSlider) {
    commentSlider.addEventListener('input', function() {
      var val = parseInt(commentSlider.value, 10);
      if (!isNaN(val)) {
        commentIntensity = Math.min(3, Math.max(0, val));
        store.set(LS.commentInt, String(commentIntensity));
        paintCommentLevel();
      }
    });
  }

  paintCommentLevel();
