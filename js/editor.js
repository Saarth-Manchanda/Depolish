'use strict';

  var nums = function(n) {
    var resArr = [];
    var i = 0;
    while (i < n) {
      resArr.push(i + 1);
      i = i + 1;
    }
    var finalStr = resArr.join('\n');
    return finalStr;
  };
  var effLang = function(code) {
    var sel = $('langSel').value;
    if (sel === 'auto') {
      var tempRes = detectLang(code);
      return tempRes;
    } else {
      return sel;
    }
  };

  var inText = $('inText');
  var inCode = $('inCode');
  var inNums = $('inNums');
  var inPre = inCode.parentElement;
  var outView = $('outView');
  var outCode = $('outCode');
  var outNums = $('outNums');

  var renderInput = function() {
    var v = inText.value;
    var lang = effLang(v);
    var highlighted = highlight(v, lang);
    inCode.innerHTML = highlighted + '\n';
    var lines = 0;
    if (v === '') {
      lines = 0;
    } else {
      var tempSplit = v.split('\n');
      lines = tempSplit.length;
    }
    var maxLines = Math.max(1, lines);
    inNums.textContent = nums(maxLines);
    var lineText = (lines === 1) ? 'line' : 'lines';
    var counterElem = $('inCounter');
    counterElem.textContent = lines + ' ' + lineText + ' · ' + v.length + ' chars';
    var langSelVal = $('langSel').value;
    var trimmedV = v.trim();
    var suffix = '';
    if (langSelVal === 'auto' && trimmedV !== '') {
      suffix = ' (auto)';
    }
    var langName = '—';
    if (trimmedV !== '') {
      langName = LANG_NAMES[lang];
    }
    $('inLang').textContent = langName + suffix;
    syncIn();
  };
  var syncIn = function() {
    inPre.scrollTop = inText.scrollTop;
    inPre.scrollLeft = inText.scrollLeft;
    inNums.style.transform = 'translateY(' + (-inText.scrollTop) + 'px)';
  };
  inText.addEventListener('input', renderInput);
  inText.addEventListener('scroll', syncIn);
  inText.addEventListener('keydown', function(e) {
    var isTab = (e.key === 'Tab');
    var noCtrl = (e.ctrlKey === false);
    var noMeta = (e.metaKey === false);
    var noAlt = (e.altKey === false);
    if (isTab && noCtrl && noMeta && noAlt) {
      e.preventDefault();
      var s = inText.selectionStart;
      var en = inText.selectionEnd;
      inText.setRangeText('    ', s, en, 'end');
      renderInput();
    }
  });

  var renderOutput = function(code, lang) {
    var highlightedOut = highlight(code, lang);
    outCode.innerHTML = highlightedOut + '\n';
    var outLines = code.split('\n').length;
    var maxOutLines = Math.max(1, outLines);
    outNums.textContent = nums(maxOutLines);
    syncOut();
  };
  var syncOut = function() {
    outNums.style.transform = 'translateY(' + (-outView.scrollTop) + 'px)';
  };
  outView.addEventListener('scroll', syncOut);
