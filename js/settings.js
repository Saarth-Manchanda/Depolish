'use strict';

  var modal = $('modal');
  var openModal = function(msg) {
    $('keyInput').value = store.get(LS.key);
    $('keyInput').type = 'password';
    $('modelSel').value = getModel();
    $('providerSel').value = getProvider();
    updateProviderUI();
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

  var providerHelpMap = {
    gemini: {
      label: 'Gemini API Key',
      placeholder: 'AIza...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to Google. Get a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">aistudio.google.com/apikey</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'gemini-3.5-flash-lite',
      modelHelp: 'Google retires models often. If you get "model not found", enter your key and press <b>List</b> to see what it can use.',
      baseUrlLabel: '',
      baseUrlPlaceholder: '',
      baseUrlHelp: '',
      showBaseUrl: false
    },
    nvidia: {
      label: 'NVIDIA NIM API Key',
      placeholder: 'nvapi_...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to NVIDIA. Get a key at <a href="https://build.nvidia.com/explore/discover" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">build.nvidia.com</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      modelHelp: 'Press <b>List</b> and choose a fast model if a larger one times out (HTTP 524).',
      baseUrlLabel: 'Proxy Base URL (optional)',
      baseUrlPlaceholder: 'https://your-worker.workers.dev/v1',
      baseUrlHelp: 'NVIDIA blocks direct browser requests with CORS errors. Deploy <code>proxy/cloudflare-worker.js</code> and paste its URL here. Leave blank to call NVIDIA directly.',
      showBaseUrl: true
    },
    openai: {
      label: 'OpenAI API Key',
      placeholder: 'sk-...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to OpenAI. Get a key at <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">platform.openai.com/api-keys</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'gpt-4o',
      modelHelp: 'Press <b>List</b> to fetch models available to this OpenAI key.',
      baseUrlLabel: 'Proxy Base URL (optional)',
      baseUrlPlaceholder: 'https://your-worker.workers.dev/v1',
      baseUrlHelp: 'Leave blank to call OpenAI directly. If the browser blocks requests, deploy <code>proxy/cloudflare-worker.js</code> and paste its URL here.',
      showBaseUrl: true
    },
    anthropic: {
      label: 'Anthropic API Key',
      placeholder: 'sk-ant-...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to Anthropic. Get a key at <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">console.anthropic.com</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'claude-3-5-sonnet-20241022',
      modelHelp: 'Press <b>List</b> to fetch models available to this Anthropic key.',
      baseUrlLabel: '',
      baseUrlPlaceholder: '',
      baseUrlHelp: '',
      showBaseUrl: false
    },
    deepseek: {
      label: 'DeepSeek API Key',
      placeholder: 'sk-...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to DeepSeek. Get a key at <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">platform.deepseek.com</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'deepseek-chat',
      modelHelp: 'Press <b>List</b> to fetch models available to this DeepSeek key.',
      baseUrlLabel: 'Proxy Base URL (optional)',
      baseUrlPlaceholder: 'https://your-worker.workers.dev/v1',
      baseUrlHelp: 'Leave blank to call DeepSeek directly. If the browser blocks requests, deploy <code>proxy/cloudflare-worker.js</code> and paste its URL here.',
      showBaseUrl: true
    },
    groq: {
      label: 'Groq API Key',
      placeholder: 'gsk_...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to Groq. Get a key at <a href="https://console.groq.com/keys" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">console.groq.com</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'llama-3.3-70b-versatile',
      modelHelp: 'Press <b>List</b> to fetch models available to this Groq key.',
      baseUrlLabel: 'Proxy Base URL (optional)',
      baseUrlPlaceholder: 'https://your-worker.workers.dev/v1',
      baseUrlHelp: 'Leave blank to call Groq directly. If the browser blocks requests, deploy <code>proxy/cloudflare-worker.js</code> and paste its URL here.',
      showBaseUrl: true
    },
    mistral: {
      label: 'Mistral API Key',
      placeholder: '...',
      helpHtml: 'Stored only in this browser\'s localStorage and sent directly to Mistral. Get a key at <a href="https://console.mistral.ai/api-keys" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">console.mistral.ai</a>. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'mistral-large-latest',
      modelHelp: 'Press <b>List</b> to fetch models available to this Mistral key.',
      baseUrlLabel: 'Proxy Base URL (optional)',
      baseUrlPlaceholder: 'https://your-worker.workers.dev/v1',
      baseUrlHelp: 'Leave blank to call Mistral directly. If the browser blocks requests, deploy <code>proxy/cloudflare-worker.js</code> and paste its URL here.',
      showBaseUrl: true
    },
    other: {
      label: 'API Key',
      placeholder: 'your-api-key',
      helpHtml: 'Stored only in this browser\'s localStorage and sent to your custom endpoint. Anyone with access to this browser profile can read it.',
      modelPlaceholder: 'gpt-4o',
      modelHelp: 'Enter the exact model name your endpoint expects.',
      baseUrlLabel: 'Base URL',
      baseUrlPlaceholder: 'https://your-proxy.example.com/v1',
      baseUrlHelp: 'OpenAI-compatible base URL (will be auto-appended with /v1 if missing).',
      showBaseUrl: true
    }
  };

  var updateProviderUI = function() {
    var prov = $('providerSel').value;
    var help = providerHelpMap[prov] || providerHelpMap.gemini;
    var keyLabelEl = $('keyLabel');
    var keyInputEl = $('keyInput');
    var keyHelpEl = $('keyHelp');
    var modelSelEl = $('modelSel');
    var modelHelpEl = $('modelHelp');
    var baseUrlWrap = $('baseUrlWrap');
    var baseUrlLabelEl = $('baseUrlLabel');
    var baseUrlInput = $('baseUrlInput');
    var baseUrlHelpEl = $('baseUrlHelp');
    var modelRefreshBtn = $('modelRefresh');

    keyLabelEl.textContent = help.label;
    keyInputEl.placeholder = help.placeholder;
    keyHelpEl.innerHTML = help.helpHtml;
    modelSelEl.placeholder = help.modelPlaceholder;
    modelHelpEl.innerHTML = help.modelHelp;
    if (help.showBaseUrl === true) {
      baseUrlWrap.style.display = '';
      baseUrlLabelEl.style.display = '';
      baseUrlInput.placeholder = help.baseUrlPlaceholder;
      baseUrlInput.value = (prov === 'other') ? store.get(LS.baseUrl, '') : store.get(LS.proxyUrl, '');
      baseUrlHelpEl.innerHTML = help.baseUrlHelp;
      baseUrlLabelEl.textContent = help.baseUrlLabel;
    } else {
      baseUrlWrap.style.display = 'none';
      baseUrlLabelEl.style.display = 'none';
    }

    if (prov === 'gemini') {
      modelRefreshBtn.title = 'Ask Google which models this key can use';
    } else if (prov === 'nvidia') {
      modelRefreshBtn.title = 'Ask NVIDIA which models this key can use';
    } else if (prov === 'openai') {
      modelRefreshBtn.title = 'Ask OpenAI which models this key can use';
    } else if (prov === 'anthropic') {
      modelRefreshBtn.title = 'Ask Anthropic which models this key can use';
    } else if (prov === 'deepseek') {
      modelRefreshBtn.title = 'Ask DeepSeek which models this key can use';
    } else if (prov === 'groq') {
      modelRefreshBtn.title = 'Ask Groq which models this key can use';
    } else if (prov === 'mistral') {
      modelRefreshBtn.title = 'Ask Mistral which models this key can use';
    } else if (prov === 'other') {
      modelRefreshBtn.title = 'Not available for generic endpoint';
    }

    refreshIcons();
  };

  $('providerSel').addEventListener('change', function() {
    store.set(LS.provider, $('providerSel').value);
    updateProviderUI();
    $('modelSel').value = getModel();
    updateEngineLabel();
    var landingEngineEl = $('engineLabel');
    if (landingEngineEl) {
      landingEngineEl.textContent = formatEngineLabel();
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
    var prov = getProvider();
    var finalModel = DEFAULT_MODELS[prov] || 'gemini-3.5-flash-lite';
    if (modelVal !== '') {
      finalModel = modelVal;
    }
    store.set(LS.model, finalModel);
    if ($('baseUrlWrap').style.display !== 'none') {
      var baseVal = $('baseUrlInput').value.trim();
      if (prov === 'other') {
        store.set(LS.baseUrl, baseVal);
      } else {
        store.set(LS.proxyUrl, baseVal);
      }
    }
    updateKeyDot();
    updateEngineLabel();
    hideError();
    closeModal();
  });

  $('keyClear').addEventListener('click', function() {
    store.del(LS.key);
    $('keyInput').value = '';
    var modelVal2 = $('modelSel').value.trim();
    var prov = getProvider();
    var finalModel2 = DEFAULT_MODELS[prov] || 'gemini-3.5-flash-lite';
    if (modelVal2 !== '') {
      finalModel2 = modelVal2;
    }
    store.set(LS.model, finalModel2);
    updateKeyDot();
    updateEngineLabel();
    $('modalMsg').style.color = 'var(--muted)';
    $('modalMsg').textContent = 'Key removed from this browser.';
  });

  var listModelsOpenAICompat = async function(base, key, label) {
    var res;
    try {
      res = await fetch(base + '/models', {
        headers: {
          'Authorization': 'Bearer ' + key
        }
      });
    } catch (eFetch) {
      throw new Error('Network error or CORS block from ' + label + '. Browsers may block direct requests. Add a Proxy Base URL in this dialog (deploy proxy/cloudflare-worker.js) or switch provider.');
    }
    if (!res.ok) {
      throw await readableFetchError(res, label);
    }
    var j = await res.json().catch(function() {
      return {};
    });
    var modelsArr = j.data;
    if (!modelsArr) {
      modelsArr = [];
    }
    return modelsArr;
  };

  var listModelsGemini = async function(key) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + encodeURIComponent(key);
    var res;
    try {
      res = await fetch(url);
    } catch (eFetch) {
      // Fallback to header if query param fails
      try {
        res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
          headers: { 'x-goog-api-key': key }
        });
      } catch (eFetch2) {
        throw new Error('Network error or CORS block from Google. Check your internet connection or ad-blocker.');
      }
    }
    if (!res.ok) {
      throw await readableFetchError(res, 'Google');
    }
    var j = await res.json().catch(function() {
      return {};
    });
    var modelsArr = j.models;
    if (!modelsArr) {
      modelsArr = [];
    }
    return modelsArr;
  };

  var listModelsAnthropic = async function(key) {
    var res;
    try {
      res = await fetch('https://api.anthropic.com/v1/models', {
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        }
      });
    } catch (eFetch) {
      throw new Error('Network error or CORS block from Anthropic. Browser-based requests may be blocked.');
    }
    if (!res.ok) {
      throw await readableFetchError(res, 'Anthropic');
    }
    var j = await res.json().catch(function() {
      return {};
    });
    var modelsArr = j.data;
    if (!modelsArr) {
      modelsArr = [];
    }
    return modelsArr;
  };

  var filterModelsByProvider = function(prov, modelsArr) {
    var ids = [];
    var iModel = 0;
    while (iModel < modelsArr.length) {
      var mObj = modelsArr[iModel];
      var cleanName = '';
      var isUsable = false;
      if (prov === 'gemini') {
        cleanName = String(mObj.name).replace(/^models\//, '');
        var methods = mObj.supportedGenerationMethods;
        if (!methods) {
          methods = [];
        }
        var hasGen = methods.includes('generateContent');
        if (hasGen === true) {
          var isGemini = /^gemini-/.test(cleanName);
          var isExcluded = /(embedding|image|tts|live|audio|robotics|computer-use|native)/.test(cleanName);
          if (isGemini && !isExcluded) {
            isUsable = true;
          }
        }
      } else if (prov === 'anthropic') {
        cleanName = String(mObj.id || mObj.name || '');
        if (cleanName && /^claude-/.test(cleanName)) {
          isUsable = true;
        }
      } else {
        cleanName = String(mObj.id || mObj.name || '');
        if (cleanName) {
          isUsable = true;
        }
      }
      if (isUsable) {
        ids.push(cleanName);
      }
      iModel = iModel + 1;
    }
    return ids;
  };

  var updateModelList = function(ids) {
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
  };

  $('modelRefresh').addEventListener('click', async function() {
    var prov = getProvider();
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
    if (prov === 'other') {
      msg.textContent = 'Listing models is not available for a generic OpenAI-compatible endpoint. Enter the exact model name manually.';
      return;
    }
    if (prov === 'gemini') {
      msg.textContent = 'Asking Google which models this key can use...';
    } else if (prov === 'nvidia') {
      msg.textContent = 'Asking NVIDIA which models this key can use...';
    } else if (prov === 'openai') {
      msg.textContent = 'Asking OpenAI which models this key can use...';
    } else if (prov === 'anthropic') {
      msg.textContent = 'Asking Anthropic which models this key can use...';
    } else if (prov === 'deepseek') {
      msg.textContent = 'Asking DeepSeek which models this key can use...';
    } else if (prov === 'groq') {
      msg.textContent = 'Asking Groq which models this key can use...';
    } else if (prov === 'mistral') {
      msg.textContent = 'Asking Mistral which models this key can use...';
    } else {
      msg.textContent = 'Fetching models...';
    }
    try {
      var modelsArr = [];
      var baseUrlStore = (prov === 'other') ? store.get(LS.baseUrl, '') : store.get(LS.proxyUrl, '');
      if (prov === 'gemini') {
        modelsArr = await listModelsGemini(key);
      } else if (prov === 'anthropic') {
        modelsArr = await listModelsAnthropic(key);
      } else {
        var base = getOpenAICompatBase(prov, baseUrlStore);
        if (base === '') {
          throw new Error('Base URL not set for this provider.');
        }
        modelsArr = await listModelsOpenAICompat(base, key, PROVIDERS[prov].name);
      }
      var ids = filterModelsByProvider(prov, modelsArr);
      if (ids.length === 0) {
        throw new Error('No usable models were returned for this key.');
      }
      updateModelList(ids);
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
