'use strict';

  var tempHelperFunc1 = function(id) {
    var tempElem = document.getElementById(id);
    return tempElem;
  };
  var $ = tempHelperFunc1;
  var LS = {
    key: 'depolish_gemini_key',
    provider: 'depolish_provider',
    model: 'depolish_model',
    lvl: 'depolish_level',
    lang: 'depolish_lang',
    commentInt: 'depolish_comment_int',
    baseUrl: 'depolish_baseurl',
    proxyUrl: 'depolish_proxy_url'
  };
  var migrateLegacyKey = function() {
    var oldKey = localStorage.getItem('depolish_key');
    if (oldKey !== null && localStorage.getItem(LS.key) === null) {
      store.set(LS.key, oldKey);
      localStorage.removeItem('depolish_key');
    }
  };
  migrateLegacyKey();
  var PROVIDERS = {
    gemini: { name: 'Google Gemini', url: 'https://generativelanguage.googleapis.com' },
    nvidia: { name: 'NVIDIA NIM', url: 'https://integrate.api.nvidia.com' },
    openai: { name: 'OpenAI', url: 'https://api.openai.com' },
    anthropic: { name: 'Anthropic', url: 'https://api.anthropic.com' },
    deepseek: { name: 'DeepSeek', url: 'https://api.deepseek.com' },
    groq: { name: 'Groq', url: 'https://api.groq.com' },
    mistral: { name: 'Mistral', url: 'https://api.mistral.ai' },
    other: { name: 'Generic OpenAI-compatible', url: '' }
  };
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
  var readableFetchError = async function(res, providerLabel) {
    var body = '';
    try {
      body = await res.text();
    } catch (eRead) {}
    var message = body;
    try {
      var j = JSON.parse(body);
      if (j.error) {
        if (typeof j.error === 'string') {
          message = j.error;
        } else if (j.error.message) {
          message = j.error.message;
        } else if (j.error.detail) {
          message = j.error.detail;
        }
      }
    } catch (eJson) {}
    if (!message) {
      message = providerLabel + ' returned HTTP ' + res.status + '.';
    }
    var err = new Error(message);
    err.status = res.status;
    return err;
  };
  var formatEngineLabel = function() {
    var prov = getProvider();
    var provName = 'Gemini';
    if (PROVIDERS[prov]) {
      provName = PROVIDERS[prov].name;
    }
    var m = getModel();
    var parts = m.split('-');
    var mapped = [];
    var idx = 0;
    while (idx < parts.length) {
      var part = parts[idx];
      var formattedPart = part.charAt(0).toUpperCase() + part.slice(1);
      mapped.push(formattedPart);
      idx = idx + 1;
    }
    return provName + ': ' + mapped.join('-');
  };
  var getOpenAICompatBase = function(providerKey, baseUrlStore) {
    var custom = (baseUrlStore || '').trim();
    if (providerKey === 'other') {
      if (custom === '') {
        return '';
      }
      custom = custom.replace(/\/+$/, '');
      if (!/\/v1$/.test(custom)) {
        custom = custom + '/v1';
      }
      return custom;
    }
    var info = PROVIDERS[providerKey];
    if (!info) {
      return '';
    }
    if (custom !== '') {
      custom = custom.replace(/\/+$/, '');
      if (!/\/v1$/.test(custom)) {
        custom = custom + '/v1';
      }
      return custom;
    }
    return info.url.replace(/\/+$/, '') + '/v1';
  };
  var OPENAI_COMPAT_JSON_MODE = { nvidia: false, openai: true, deepseek: true, groq: true, mistral: true, other: true };
