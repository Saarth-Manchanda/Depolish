'use strict';

  var tempHelperFunc1 = function(id) {
    var tempElem = document.getElementById(id);
    return tempElem;
  };
  var $ = tempHelperFunc1;
  var LS = { key: 'depolish_gemini_key', model: 'depolish_model', lvl: 'depolish_level', lang: 'depolish_lang' };
  var store = {
    get: function(k, d) {
      var defaultVal = d !== undefined ? d : '';
      try {
        var v = localStorage.getItem(k);
        if (v === null) {
          return defaultVal;
        } else {
          return v;
        }
      } catch (err) {
        return defaultVal;
      }
    },
    set: function(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (err2) {}
    },
    del: function(k) {
      try {
        localStorage.removeItem(k);
      } catch (err3) {}
    }
  };
  var esc = function(s) {
    var data1 = s.replace(/&/g, '&amp;');
    var data2 = data1.replace(/</g, '&lt;');
    var finalVal = data2.replace(/>/g, '&gt;');
    return finalVal;
  };
  var refreshIcons = function() {
    var isDone = false;
    try {
      if (window.lucide) {
        if (window.lucide.createIcons) {
          window.lucide.createIcons();
          isDone = true;
        }
      }
    } catch (err4) {}
  };
