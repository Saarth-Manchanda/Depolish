'use strict';

  // Accounts and saved code: Neon Auth + Neon Data API.
  // Both URLs are public by design. Access is enforced by row-level security (db/schema.sql).
  var NEON_AUTH_URL = 'https://ep-old-field-bitypl56.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth';
  var NEON_DATA_URL = 'https://ep-old-field-bitypl56.apirest.c-5.ap-southeast-1.aws.neon.tech/neondb/rest/v1';

  var neonPromise = null;
  var currentUser = null;
  var authMode = 'login';

  var loadNeon = function() {
    if (!neonPromise) {
      neonPromise = import('https://esm.sh/@neondatabase/neon-js@0.9.0-beta').then(function(m) {
        return m.createClient({ auth: { url: NEON_AUTH_URL }, dataApi: { url: NEON_DATA_URL } });
      });
      neonPromise.catch(function() { neonPromise = null; });
    }
    return neonPromise;
  };

  // Every SDK call resolves to { data, error }; turn error into a throw.
  var unwrap = function(res) {
    if (res && res.error) {
      throw new Error(res.error.message || 'Request failed');
    }
    return res ? res.data : null;
  };

  var paintAccount = function() {
    var label = currentUser ? 'Log out' : 'Log in';
    document.querySelectorAll('[data-account]').forEach(function(b) {
      b.querySelector('span').textContent = label;
      b.title = currentUser ? 'Signed in as ' + currentUser.email : 'Log in or register';
    });
    $('myCodesBtn').style.display = currentUser ? '' : 'none';
  };

  var refreshUser = async function() {
    var neon = await loadNeon();
    var data = unwrap(await neon.auth.getSession());
    currentUser = (data && data.user) || null;
    paintAccount();
  };

  var setAuthMode = function(mode) {
    authMode = mode;
    var isReg = (mode === 'register');
    $('authNameWrap').hidden = !isReg;
    $('authName').required = isReg;
    $('authPass').autocomplete = isReg ? 'new-password' : 'current-password';
    $('authSubmit').textContent = isReg ? 'Create account' : 'Log in';
    $('tabLogin').setAttribute('aria-pressed', String(!isReg));
    $('tabRegister').setAttribute('aria-pressed', String(isReg));
    $('authMsg').textContent = '';
  };

  var openAuth = function() {
    setAuthMode('login');
    $('authForm').reset();
    $('authModal').classList.add('open');
    setTimeout(function() { $('authEmail').focus(); }, 30);
  };
  var closeCloudModals = function() {
    $('authModal').classList.remove('open');
    $('codesModal').classList.remove('open');
  };

  $('tabLogin').addEventListener('click', function() { setAuthMode('login'); });
  $('tabRegister').addEventListener('click', function() { setAuthMode('register'); });

  $('authForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    var email = $('authEmail').value.trim();
    var password = $('authPass').value;
    $('authSubmit').disabled = true;
    $('authMsg').textContent = '';
    try {
      var neon = await loadNeon();
      if (authMode === 'register') {
        unwrap(await neon.auth.signUp.email({ email: email, password: password, name: $('authName').value.trim() }));
      } else {
        unwrap(await neon.auth.signIn.email({ email: email, password: password }));
      }
      await refreshUser();
      if (!currentUser) {
        throw new Error('Signed in, but the browser did not keep the session. Allow third-party cookies and retry.');
      }
      $('authForm').reset();
      closeCloudModals();
    } catch (err) {
      $('authMsg').textContent = err.message || 'Could not reach the login server.';
    }
    $('authSubmit').disabled = false;
  });

  document.querySelectorAll('[data-account]').forEach(function(b) {
    b.addEventListener('click', async function() {
      if (!currentUser) {
        openAuth();
        return;
      }
      try {
        var neon = await loadNeon();
        unwrap(await neon.auth.signOut());
        currentUser = null;
        $('codesList').innerHTML = '';
        paintAccount();
      } catch (err) {
        showError('Log out failed', err.message);
      }
    });
  });

  // Called by the Save button and after each successful run while signed in.
  var saveCode = async function(source, output, lang) {
    if (!currentUser) {
      return;
    }
    var firstLine = source.split('\n').find(function(l) { return l.trim() !== ''; }) || 'Untitled';
    try {
      var neon = await loadNeon();
      unwrap(await neon.from('snippets').insert({
        title: firstLine.trim().slice(0, 80),
        language: lang,
        source_code: source,
        output_code: output
      }));
      flashTip($('saveTip'), 'Saved');
    } catch (err) {
      showError('Could not save to your account', err.message);
    }
  };

  $('saveBtn').addEventListener('click', function() {
    if (!currentUser) {
      openAuth();
      return;
    }
    var src = inText.value;
    if (src.trim() === '') {
      showError('Nothing to save', 'Paste some code in the left pane first.');
      return;
    }
    // Only attach the output if it was generated from exactly this source.
    saveCode(src, src === lastSource ? lastOutput : null, effLang(src));
  });

  var listCodes = async function() {
    var list = $('codesList');
    list.innerHTML = '<div class="codes-empty">Loading...</div>';
    addDeleteAccountUI();
    try {
      var neon = await loadNeon();
      var rows = unwrap(await neon.from('snippets').select('id,title,language,created_at').order('created_at', { ascending: false }).limit(100));
      if (!rows.length) {
        list.innerHTML = '<div class="codes-empty">Nothing saved yet.</div>';
        return;
      }
      list.innerHTML = rows.map(function(r) {
        var meta = (LANG_NAMES[r.language] || r.language) + ' · ' + new Date(r.created_at).toLocaleString();
        return '<div class="code-row" data-id="' + Number(r.id) + '"><div class="info"><div class="title">' + esc(r.title) + '</div><div class="meta">' + esc(meta) + '</div></div>' +
          '<button type="button" class="btn" data-act="load">Open</button><button type="button" class="btn" data-act="delete">Delete</button></div>';
      }).join('');
    } catch (err) {
      list.innerHTML = '<div class="codes-empty">Could not load: ' + esc(String(err.message)) + '</div>';
    }
  };

  var openSaved = function(row) {
    ensureLangOption(row.language);
    $('langSel').value = LANG_NAMES[row.language] ? row.language : 'auto';
    inText.value = row.source_code;
    renderInput();
    lastSource = row.source_code;
    lastOutput = row.output_code || '';
    lastLang = row.language;
    renderOutput(lastOutput, lastLang);
    $('outEmpty').style.display = lastOutput ? 'none' : '';
    $('copyBtn').disabled = !lastOutput;
    $('dlBtn').disabled = !lastOutput;
    renderChanges([]);
    $('elapsed').style.display = 'none';
    setDrawer(false);
    setBadge('idle');
    hideError();
  };

  $('codesList').addEventListener('click', async function(e) {
    var btn = e.target.closest('[data-act]');
    if (!btn || busy) {
      return;
    }
    var id = Number(btn.closest('.code-row').dataset.id);
    try {
      var neon = await loadNeon();
      if (btn.dataset.act === 'delete') {
        if (!window.confirm('Delete this saved code? This cannot be undone.')) {
          return;
        }
        unwrap(await neon.from('snippets').delete().eq('id', id));
        listCodes();
      } else {
        var row = unwrap(await neon.from('snippets').select('*').eq('id', id).single());
        if (inText.value.trim() !== '' && inText.value !== row.source_code && !window.confirm('Replace the code in the editor?')) {
          return;
        }
        openSaved(row);
        closeCloudModals();
      }
    } catch (err) {
      closeCloudModals();
      showError('Saved code', err.message);
    }
  });

  // Account deletion
  var deleteAccount = async function() {
    if (!currentUser || !window.confirm('Permanently delete your account and all saved snippets? This cannot be undone.')) {
      return;
    }
    try {
      var neon = await loadNeon();
      // 1. Delete all snippets owned by the user (RLS handles the user_id check)
      await neon.from('snippets').delete().neq('id', 0); // Hacky delete all; RLS ensures only user's own data
      // 2. Delete the user
      unwrap(await neon.auth.deleteUser());
      currentUser = null;
      $('codesList').innerHTML = '';
      paintAccount();
      closeCloudModals();
      window.location.reload();
    } catch (err) {
      showError('Account deletion failed', err.message);
    }
  };

  // Add a button somewhere for deletion. Since we don't want to clutter the UI, maybe inside a Settings/Account modal or just add a simple action
  // For now, let's just make it accessible if we create a trigger.
  // Actually, I'll add a 'Delete Account' button inside the 'My Codes' modal footer?
  // Let's modify listCodes to add a Delete Account button if it hasn't been added.
  // Or better, let's just expose deleteAccount if needed, or add a link in the My Codes modal.

  // Adding deleteAccount link inside codesModal?
  // Let's add a button in the codesModal

  var addDeleteAccountUI = function() {
    var modal = $('codesModal').querySelector('.modal');
    if (modal.querySelector('#delAccountBtn')) return;

    var div = document.createElement('div');
    div.style.cssText = 'padding: 16px; border-top: 1px solid var(--line); display: flex; justify-content: flex-end;';
    div.innerHTML = '<button type="button" class="btn" id="delAccountBtn" style="color: var(--danger);">Delete account</button>';
    modal.appendChild(div);

    $('delAccountBtn').addEventListener('click', deleteAccount);
  };

  // Update listCodes to include this call
  // ...


  $('myCodesBtn').addEventListener('click', function() {
    $('codesModal').classList.add('open');
    listCodes();
  });
  $('authClose').addEventListener('click', closeCloudModals);
  $('codesClose').addEventListener('click', closeCloudModals);
  [$('authModal'), $('codesModal')].forEach(function(m) {
    m.addEventListener('mousedown', function(e) {
      if (e.target === m) {
        closeCloudModals();
      }
    });
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeCloudModals();
    }
  });

  paintAccount();
  refreshUser().catch(function(err) { console.warn('[Depolish] account check failed', err); });
