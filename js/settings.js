'use strict';

  var modal = $('modal');
  var openModal = function(msg) {
    $('keyInput').value = store.get(LS.key);
    $('keyInput').type = 'password';
    $('modelSel').value = getModel();
    var messageText = '';
    if (msg) {
      messageText = msg;
    }
    $('modalMsg').textContent = messageText;
    $('modalMsg').style.color = 'var(--accent)';
    modal.classList.add('open');
    setTimeout(function() {
      $('keyInput').focus();
    }, 30);
  };
  var closeModal = function() {
    modal.classList.remove('open');
  };
  $('openSettings').addEventListener('click', function() {
    openModal();
  });
  $('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('mousedown', function(e) {
    if (e.target === modal) {
      closeModal();
    }
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeModal();
    }
  });
  $('keyEye').addEventListener('click', function() {
    var i = $('keyInput');
    var typeVal = i.type;
    if (typeVal === 'password') {
      i.type = 'text';
    } else {
      i.type = 'password';
    }
  });
  $('keySave').addEventListener('click', function() {
    var k = $('keyInput').value.trim();
    if (k === '') {
      $('modalMsg').style.color = 'var(--danger)';
      $('modalMsg').textContent = 'Enter an API key first.';
      return;
    }
    var hasWhitespace = /\s/.test(k);
    if (hasWhitespace === true) {
      $('modalMsg').style.color = 'var(--danger)';
      $('modalMsg').textContent = 'Key contains whitespace. Check what you pasted.';
      return;
    }
    store.set(LS.key, k);
    var modelVal = $('modelSel').value.trim();
    var finalModel = DEFAULT_MODEL;
    if (modelVal !== '') {
      finalModel = modelVal;
    }
    store.set(LS.model, finalModel);
    updateKeyDot();
    updateEngineLabel();
    hideError();
    closeModal();
  });
  $('keyClear').addEventListener('click', function() {
    store.del(LS.key);
    $('keyInput').value = '';
    var modelVal2 = $('modelSel').value.trim();
    var finalModel2 = DEFAULT_MODEL;
    if (modelVal2 !== '') {
      finalModel2 = modelVal2;
    }
    store.set(LS.model, finalModel2);
    updateKeyDot();
    updateEngineLabel();
    $('modalMsg').style.color = 'var(--muted)';
    $('modalMsg').textContent = 'Key removed from this browser.';
  });

  $('modelRefresh').addEventListener('click', async function() {
    var keyInputVal = $('keyInput').value.trim();
    var storeKeyVal = store.get(LS.key).trim();
    var key = keyInputVal;
    if (key === '') {
      key = storeKeyVal;
    }
    var msg = $('modalMsg');
    if (key === '') {
      msg.style.color = 'var(--danger)';
      msg.textContent = 'Enter your API key first.';
      return;
    }
    msg.style.color = 'var(--muted)';
    msg.textContent = 'Asking Google which models this key can use...';
    try {
      var r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      var j = await r.json().catch(function() {
        return {};
      });
      var isOk = r.ok;
      if (isOk === false) {
        var errMessage = 'HTTP ' + r.status;
        if (j.error) {
          if (j.error.message) {
            errMessage = j.error.message;
          }
        }
        throw new Error(errMessage);
      }
      var modelsArr = j.models;
      if (!modelsArr) {
        modelsArr = [];
      }
      var ids = [];
      var iModel = 0;
      while (iModel < modelsArr.length) {
        var mObj = modelsArr[iModel];
        var methods = mObj.supportedGenerationMethods;
        if (!methods) {
          methods = [];
        }
        var hasGen = methods.includes('generateContent');
        if (hasGen === true) {
          var cleanName = String(mObj.name).replace(/^models\//, '');
          var isGemini = /^gemini-/.test(cleanName);
          var isExcluded = /(embedding|image|tts|live|audio|robotics|computer-use|native)/.test(cleanName);
          if (isGemini && !isExcluded) {
            ids.push(cleanName);
          }
        }
        iModel = iModel + 1;
      }
      if (ids.length === 0) {
        throw new Error('No usable Gemini models were returned for this key.');
      }
      var optionHtml = [];
      var iOptId = 0;
      while (iOptId < ids.length) {
        optionHtml.push('<option value="' + esc(ids[iOptId]) + '"></option>');
        iOptId = iOptId + 1;
      }
      $('modelList').innerHTML = optionHtml.join('');
      var cur = $('modelSel').value.trim();
      var hasCur = ids.includes(cur);
      if (hasCur === false) {
        var foundFlashLite = ids.find(function(n) { return /flash-lite/.test(n); });
        var foundFlash = ids.find(function(n) { return /flash/.test(n); });
        var fallbackId = foundFlashLite;
        if (!fallbackId) {
          fallbackId = foundFlash;
        }
        if (!fallbackId) {
          fallbackId = ids[0];
        }
        $('modelSel').value = fallbackId;
      }
      msg.style.color = 'var(--ok)';
      msg.textContent = ids.length + ' models available. Using ' + $('modelSel').value + '. Click the field to see the rest, then Save.';
    } catch (eFetch) {
      msg.style.color = 'var(--danger)';
      var errTextStr = 'unknown';
      if (eFetch) {
        if (eFetch.message) {
          errTextStr = eFetch.message;
        } else {
          errTextStr = String(eFetch);
        }
      }
      msg.textContent = 'Could not list models: ' + errTextStr.slice(0, 200);
    }
  });
