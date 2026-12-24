const { ipcRenderer } = require('electron');

let lastEmissionKey = '';
let lastEmissionAt = 0;
let cachedCreds = [];
let currentPaneId = null;
let lastFetchedUrl = '';
let autoFilledForUrl = '';
const userTouchedFields = new WeakSet();
const attachedDocs = new WeakSet();
const observedRoots = new WeakSet();
const observedIframes = new WeakSet();
const autoSelectedScreens = new WeakSet();
const pendingCharTimers = new WeakSet();
const autoLoginButtons = new WeakSet();
let lastDetectedCharKey = '';

let dropdownHost = null;
let dropdownShadow = null;
let dropdownDoc = null;
let activeInput = null;
let observerTimer = null;
let watcherStarted = false;
let suppressDropdownUntil = 0;
let isRunningAutofillCheck = false;
let lastCredsFetchAt = 0;
const CREDS_CACHE_TTL_MS = 15000;
let lastReportedHasPassword = null;

function isValidOrigin() {
  const origin = window.location.origin;
  return origin && origin !== 'null' && !window.location.href.startsWith('about:');
}

function getWin(el) {
  return el?.ownerDocument?.defaultView || window;
}

function isElementEl(el) {
  return Boolean(el && el.nodeType === 1);
}

function isInputEl(el) {
  return Boolean(el && el.nodeType === 1 && el.tagName === 'INPUT');
}

function isVisible(el) {
  if (!el || el.disabled || el.readOnly) return false;
  const win = getWin(el);
  const style = win.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function observeRoot(root) {
  if (!root || observedRoots.has(root)) return;
  observedRoots.add(root);
  try {
    const observer = new MutationObserver(() => {
      if (observerTimer) return;
      observerTimer = setTimeout(() => {
        observerTimer = null;
        fetchCredentialsAndMaybeAutofill();
      }, 1500);
    });
    observer.observe(root, {
      childList: true,
      subtree: true
    });
  } catch {
    // ignore observer errors on restricted roots
  }
}

function attachToIframe(iframeEl) {
  if (!iframeEl) return;
  if (!observedIframes.has(iframeEl)) {
    observedIframes.add(iframeEl);
    iframeEl.addEventListener('load', () => {
      try {
        const doc = iframeEl.contentDocument;
        if (doc) {
          attachListeners(doc);
          const target = doc.body || doc.documentElement;
          if (target) observeRoot(target);
        }
      } catch {
        // cross-origin iframe
      }
      fetchCredentialsAndMaybeAutofill();
    });
  }
  try {
    const childDoc = iframeEl.contentDocument;
    if (childDoc) {
      attachListeners(childDoc);
      const childTarget = childDoc.body || childDoc.documentElement;
      if (childTarget) observeRoot(childTarget);
      return childDoc;
    }
  } catch {
    // cross-origin iframe
  }
  return null;
}

function getAccessibleDocuments(rootDoc = document, docs = [], seen = new Set()) {
  if (!rootDoc || seen.has(rootDoc)) return docs;
  seen.add(rootDoc);
  docs.push(rootDoc);
  try {
    const iframes = rootDoc.querySelectorAll('iframe');
    for (const iframe of iframes) {
      const childDoc = attachToIframe(iframe);
      if (childDoc) {
        getAccessibleDocuments(childDoc, docs, seen);
      }
    }
  } catch {
    // ignore
  }
  return docs;
}

function querySelectorAllDeep(root, selector, seen = new Set()) {
  const results = [];
  if (!root || seen.has(root)) return results;
  seen.add(root);

  try {
    if (root.querySelectorAll) {
      results.push(...root.querySelectorAll(selector));
    }
    if (!results.length && root.querySelectorAll) {
      const all = root.querySelectorAll('*');
      for (const el of all) {
        if (el.shadowRoot) {
          observeRoot(el.shadowRoot);
          results.push(...querySelectorAllDeep(el.shadowRoot, selector, seen));
        }
      }
    }
  } catch {
    // ignore selector errors on restricted roots
  }
  return results;
}

async function checkCharSelectAndAutoEnter() {
  if (!isValidOrigin()) return;
  const docs = getAccessibleDocuments();
  let screen = null;
  for (const doc of docs) {
    try {
      const byId = doc.getElementById ? doc.getElementById('CharSelectV4') : null;
      if (byId && isVisible(byId) && byId.querySelectorAll('.char_canvas.is-filled').length > 0) {
        screen = byId;
        break;
      }
      const candidates = querySelectorAllDeep(doc, '#CharSelectV4.pg-screen, #CharSelectV4');
      const found = candidates.find(
        (el) =>
          isVisible(el) &&
          querySelectorAllDeep(el, '.char_canvas.is-filled').length > 0
      );
      if (found) {
        screen = found;
        break;
      }
      const fallbackSlot = querySelectorAllDeep(doc, '.char_canvas.is-filled').find(isVisible);
      if (fallbackSlot) {
        const rootNode = fallbackSlot.getRootNode ? fallbackSlot.getRootNode() : null;
        screen =
          fallbackSlot.closest('#CharSelectV4') ||
          (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
          doc.body;
        break;
      }
    } catch {
      // ignore
    }
  }
  if (!screen) return;

  const filledSlots = querySelectorAllDeep(screen, '.char_canvas.is-filled');
  if (!filledSlots.length) return;

  const names = filledSlots
    .map((slot) => slot.querySelector('.name')?.textContent?.trim() || '')
    .filter(Boolean);
  const charKey = names.join('|');
  if (charKey && charKey !== lastDetectedCharKey) {
    lastDetectedCharKey = charKey;
    ipcRenderer.send('pane:characters-detected', { names });
  }

  if (autoSelectedScreens.has(screen) || pendingCharTimers.has(screen)) return;

  let cfg = null;
  try {
    cfg = await ipcRenderer.invoke('pane:get-auto-character');
  } catch {
    return;
  }
  if (!cfg?.enabled) return;

  let targetSlot = null;
  if (cfg.name) {
    const wanted = cfg.name.toLowerCase();
    targetSlot =
      filledSlots.find(
        (slot) => (slot.querySelector('.name')?.textContent?.trim() || '').toLowerCase() === wanted
      ) || null;
  } else {
    targetSlot = filledSlots[0];
  }
  if (!targetSlot) return;

  const targetEl = targetSlot.querySelector('canvas') || targetSlot;
  const win = getWin(targetEl);
  try {
    targetEl.focus();
  } catch {
    // ignore
  }
  ['mousedown', 'mouseup', 'click'].forEach((type) => {
    targetEl.dispatchEvent(
      new win.MouseEvent(type, {
        bubbles: true,
        composed: true,
        cancelable: true,
        view: win,
        button: 0,
        buttons: 1
      })
    );
  });

  let attempts = 0;
  const enterTimer = setInterval(() => {
    attempts += 1;
    const enterBtn =
      querySelectorAllDeep(screen, 'button.btn.ok.ri-btn.pg-primary').find(isVisible) ||
      querySelectorAllDeep(screen, 'button.btn.ok').find(isVisible);
    if (enterBtn) {
      clearInterval(enterTimer);
      if (pendingCharTimers.has(screen) || autoSelectedScreens.has(screen)) return;
      pendingCharTimers.add(screen);
      setTimeout(() => {
        if (!screen.isConnected || autoSelectedScreens.has(screen)) return;
        const btnNow =
          querySelectorAllDeep(screen, 'button.btn.ok.ri-btn.pg-primary').find(isVisible) ||
          querySelectorAllDeep(screen, 'button.btn.ok').find(isVisible);
        if (!btnNow) return;
        autoSelectedScreens.add(screen);
        if (typeof btnNow.click === 'function') {
          btnNow.click();
        } else {
          btnNow.dispatchEvent(
            new win.MouseEvent('click', {
              bubbles: true,
              composed: true,
              cancelable: true,
              view: win,
              button: 0
            })
          );
        }
      }, 5000);
      return;
    }
    if (attempts >= 10) {
      clearInterval(enterTimer);
    }
  }, 150);
}

async function tryAutoClickLogin() {
  if (!isValidOrigin()) return;
  const docs = getAccessibleDocuments();
  let btnConnect = null;
  let visiblePwd = null;
  let visibleUser = null;

  for (const doc of docs) {
    const btns = querySelectorAllDeep(doc, '#btn_connect, button.btn.connect');
    const foundBtn = btns.find((b) => isVisible(b) && !b.disabled);
    if (!foundBtn) continue;

    const pwd = findPasswordInputs(doc).find((el) => isVisible(el) && Boolean(el.value));
    if (!pwd) continue;

    const rootNode = pwd.getRootNode ? pwd.getRootNode() : null;
    const container =
      pwd.closest('form') ||
      (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
      pwd.ownerDocument ||
      doc;
    const usr = findUsernameInput(container, pwd);
    if (!usr || !usr.value || !String(usr.value).trim()) continue;

    btnConnect = foundBtn;
    visiblePwd = pwd;
    visibleUser = usr;
    break;
  }

  if (!btnConnect || !visiblePwd || !visibleUser || autoLoginButtons.has(btnConnect)) return;

  let cfg = null;
  try {
    cfg = await ipcRenderer.invoke('pane:get-auto-character');
  } catch {
    return;
  }
  if (!cfg?.enabled) return;

  autoLoginButtons.add(btnConnect);
  setTimeout(() => {
    if (!btnConnect.isConnected || btnConnect.disabled || !isVisible(btnConnect)) return;
    const creds = {
      username: String(visibleUser.value || '').trim(),
      password: String(visiblePwd.value || '')
    };
    if (!creds.username || !creds.password) return;
    if (typeof btnConnect.click === 'function') {
      btnConnect.click();
    } else {
      const win = getWin(btnConnect);
      btnConnect.dispatchEvent(
        new win.MouseEvent('click', {
          bubbles: true,
          composed: true,
          cancelable: true,
          view: win,
          button: 0
        })
      );
    }
  }, 800);
}

function queryAllInputs(root = document, seen = new Set()) {
  const inputs = [];
  if (!root || seen.has(root)) return inputs;
  seen.add(root);

  let elements = [];
  try {
    elements = root.querySelectorAll ? root.querySelectorAll('*') : [];
  } catch {
    return inputs;
  }

  for (const el of elements) {
    if (el.tagName === 'INPUT') {
      inputs.push(el);
    }
    if (el.shadowRoot) {
      observeRoot(el.shadowRoot);
      inputs.push(...queryAllInputs(el.shadowRoot, seen));
    }
    if (el.tagName === 'IFRAME') {
      const childDoc = attachToIframe(el);
      if (childDoc) {
        inputs.push(...queryAllInputs(childDoc, seen));
      }
    }
  }
  return inputs;
}

function isPasswordInput(input) {
  if (!isInputEl(input)) return false;
  const type = (input.type || '').toLowerCase();
  const ac = (input.getAttribute('autocomplete') || '').toLowerCase();
  return type === 'password' || ac.includes('current-password') || ac.includes('new-password');
}

function scoreUsernameCandidate(input) {
  if (!isInputEl(input) || isPasswordInput(input) || input.type === 'hidden') return -1;
  const allowedTypes = new Set(['email', 'text', 'tel', 'url', '']);
  if (!allowedTypes.has((input.type || '').toLowerCase())) return -1;
  if (!isVisible(input)) return -1;

  let score = 1;
  const type = (input.type || '').toLowerCase();
  const autocomplete = (input.getAttribute('autocomplete') || '').toLowerCase();
  const name = (input.name || '').toLowerCase();
  const id = (input.id || '').toLowerCase();
  const placeholder = (input.placeholder || '').toLowerCase();
  const ariaLabel = (input.getAttribute('aria-label') || '').toLowerCase();
  const meta = `${name} ${id} ${placeholder} ${ariaLabel}`;

  if (type === 'email') score += 5;
  if (autocomplete.includes('username') || autocomplete.includes('email')) score += 7;
  if (/user|login|email|mail|conta|cpf|cnpj|account|usuario|nick|\bid\b/.test(meta)) score += 4;
  if (/search|busca|pesquisa|query|q\b/.test(meta)) score -= 5;
  if (input.value && input.value.trim().length > 0) score += 2;
  return score;
}

function findUsernameInput(container, passwordInput) {
  const inputs = queryAllInputs(container || document);
  const pwdIndex = passwordInput ? inputs.indexOf(passwordInput) : -1;

  let bestInput = null;
  let bestScore = 0;

  inputs.forEach((input, idx) => {
    if (pwdIndex !== -1 && idx > pwdIndex) return;
    const s = scoreUsernameCandidate(input);
    if (s > bestScore) {
      bestScore = s;
      bestInput = input;
    }
  });

  if (!bestInput && container && container !== document) {
    return findUsernameInput(document, passwordInput);
  }

  return bestInput;
}

function findPasswordInputs(root = document) {
  return queryAllInputs(root).filter(isPasswordInput);
}

function findCredentialsFromContainer(root) {
  const scope = root && root.querySelectorAll ? root : document;
  const passwordInputs = findPasswordInputs(scope);
  const passwordInput =
    passwordInputs.find((el) => el.value && el.value.length > 0) ||
    passwordInputs.find((el) => isVisible(el)) ||
    passwordInputs[0];

  if (!passwordInput || !passwordInput.value) {
    return null;
  }

  const rootNode = passwordInput.getRootNode ? passwordInput.getRootNode() : null;
  const container =
    passwordInput.closest('form') ||
    (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
    passwordInput.ownerDocument ||
    scope;
  const usernameInput = findUsernameInput(container, passwordInput);

  return {
    username: usernameInput ? String(usernameInput.value || '').trim() : '',
    password: String(passwordInput.value)
  };
}

function emitCredentials(creds) {
  if (!creds || !creds.password || !isValidOrigin()) return;

  const key = `${window.location.origin}|${creds.username}|${creds.password}`;
  const now = Date.now();
  if (key === lastEmissionKey && now - lastEmissionAt < 500) {
    return;
  }
  lastEmissionKey = key;
  lastEmissionAt = now;

  ipcRenderer.send('pane:credentials-submitted', {
    origin: window.location.origin,
    url: window.location.href,
    title: document.title || window.location.hostname,
    username: creds.username,
    password: creds.password
  });
}

function setNativeInputValue(input, value) {
  if (!input) return;
  const win = getWin(input);
  try {
    input.focus();
  } catch {
    // ignore focus errors
  }
  const descriptor = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value');
  if (descriptor && typeof descriptor.set === 'function') {
    descriptor.set.call(input, value);
  } else {
    input.value = value;
  }
  try {
    input.dispatchEvent(
      new win.InputEvent('input', {
        bubbles: true,
        composed: true,
        cancelable: true,
        inputType: 'insertText',
        data: value
      })
    );
  } catch {
    input.dispatchEvent(new win.Event('input', { bubbles: true, composed: true }));
  }
  input.dispatchEvent(new win.Event('change', { bubbles: true, composed: true }));
}

function autofillCredentials({ username, password }) {
  suppressDropdownUntil = Date.now() + 350;
  const passwordInputs = findPasswordInputs(document);
  const passwordInput = passwordInputs.find((el) => isVisible(el)) || passwordInputs[0];

  if (passwordInput) {
    const rootNode = passwordInput.getRootNode ? passwordInput.getRootNode() : null;
    const container =
      passwordInput.closest('form') ||
      (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
      passwordInput.ownerDocument ||
      document;
    const usernameInput = findUsernameInput(container, passwordInput);
    if (usernameInput && typeof username === 'string' && username.length > 0) {
      setNativeInputValue(usernameInput, username);
    }
    if (typeof password === 'string' && password.length > 0) {
      setNativeInputValue(passwordInput, password);
    }
    return true;
  }

  // Fallback for multi-step login (username/email only)
  const usernameInput = findUsernameInput(document, null);
  if (usernameInput && typeof username === 'string' && username.length > 0) {
    setNativeInputValue(usernameInput, username);
    return true;
  }

  return false;
}

function ensureDropdownElements(doc) {
  const targetDoc = doc || document;
  if (
    dropdownHost &&
    dropdownDoc === targetDoc &&
    targetDoc.documentElement &&
    targetDoc.documentElement.contains(dropdownHost)
  ) {
    return dropdownShadow;
  }
  if (dropdownHost && dropdownHost.parentNode) {
    dropdownHost.parentNode.removeChild(dropdownHost);
  }
  dropdownDoc = targetDoc;
  dropdownHost = targetDoc.createElement('div');
  dropdownHost.id = '__ro_multi_autofill_host__';
  dropdownHost.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
  dropdownShadow = dropdownHost.attachShadow({ mode: 'open' });
  dropdownShadow.innerHTML = `
    <style>
      .menu {
        position: fixed;
        min-width: 220px;
        max-width: 340px;
        max-height: 240px;
        overflow-y: auto;
        background: #0f172a;
        color: #f1f5f9;
        border: 1px solid #3b82f6;
        border-radius: 8px;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
        padding: 4px;
        box-sizing: border-box;
      }
      .header {
        padding: 4px 8px;
        font-size: 11px;
        color: #94a3b8;
        border-bottom: 1px solid #1e293b;
        margin-bottom: 4px;
      }
      .item {
        display: flex;
        flex-direction: column;
        gap: 2px;
        width: 100%;
        text-align: left;
        background: transparent;
        border: none;
        border-radius: 6px;
        padding: 6px 8px;
        color: #f1f5f9;
        cursor: pointer;
        box-sizing: border-box;
      }
      .item:hover {
        background: #1e293b;
      }
      .user {
        font-weight: 600;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .meta {
        font-size: 11px;
        color: #94a3b8;
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      .badge {
        background: #1d4ed8;
        color: #fff;
        border-radius: 4px;
        padding: 0 5px;
        font-size: 10px;
      }
    </style>
    <div class="menu" hidden></div>
  `;
  (targetDoc.documentElement || targetDoc.body).appendChild(dropdownHost);
  return dropdownShadow;
}

function hideDropdown() {
  if (!dropdownShadow) return;
  const menu = dropdownShadow.querySelector('.menu');
  if (menu) menu.hidden = true;
  activeInput = null;
}

function showDropdownForInput(input) {
  if (!input || !cachedCreds.length || !isVisible(input)) {
    hideDropdown();
    return;
  }

  const doc = input.ownerDocument || document;
  const win = getWin(input);
  const shadow = ensureDropdownElements(doc);
  const menu = shadow.querySelector('.menu');
  if (!menu) return;

  const rect = input.getBoundingClientRect();
  menu.innerHTML = '<div class="header">🔑 Preencher senha salva</div>';

  cachedCreds.forEach((cred) => {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'item';

    const userEl = doc.createElement('div');
    userEl.className = 'user';
    userEl.textContent = cred.username || '(sem usuário)';

    const metaEl = doc.createElement('div');
    metaEl.className = 'meta';
    const originSpan = doc.createElement('span');
    originSpan.textContent = cred.origin || '';
    metaEl.appendChild(originSpan);

    if (cred.paneId) {
      const badge = doc.createElement('span');
      badge.className = 'badge';
      badge.textContent = `Aba ${cred.paneId}`;
      metaEl.appendChild(badge);
    }

    btn.append(userEl, metaEl);
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      autofillCredentials({ username: cred.username, password: cred.password });
      autoFilledForUrl = window.location.href;
      hideDropdown();
    });

    menu.appendChild(btn);
  });

  menu.style.width = `${Math.max(220, Math.min(340, rect.width))}px`;
  menu.hidden = false;
  const menuHeight = Math.min(240, menu.scrollHeight || 160);
  const spaceBelow = win.innerHeight - rect.bottom - 8;
  const top =
    spaceBelow >= menuHeight || rect.top < menuHeight
      ? Math.max(4, Math.min(win.innerHeight - menuHeight - 4, rect.bottom + 4))
      : Math.max(4, rect.top - menuHeight - 4);
  menu.style.top = `${top}px`;
  menu.style.left = `${Math.max(4, Math.min(win.innerWidth - 260, rect.left))}px`;
  activeInput = input;
}

function isLoginField(target) {
  if (!isInputEl(target)) return false;
  if (isPasswordInput(target)) return true;
  const hasPwdOnPage = findPasswordInputs(document).some(isVisible);
  if (hasPwdOnPage) {
    return scoreUsernameCandidate(target) >= 1;
  }
  return scoreUsernameCandidate(target) >= 5;
}

function isUsernameField(target) {
  return isInputEl(target) && !isPasswordInput(target) && isLoginField(target);
}

function getDeepActiveElement(doc = document) {
  let el = doc.activeElement;
  while (el) {
    if (el.shadowRoot && el.shadowRoot.activeElement) {
      el = el.shadowRoot.activeElement;
    } else if (el.tagName === 'IFRAME') {
      try {
        if (el.contentDocument && el.contentDocument.activeElement) {
          el = el.contentDocument.activeElement;
        } else {
          break;
        }
      } catch {
        break;
      }
    } else {
      break;
    }
  }
  return el;
}

async function refreshCredentials(force = false) {
  if (!isValidOrigin()) return;
  const now = Date.now();
  const url = window.location.href;
  if (!force && url === lastFetchedUrl && now - lastCredsFetchAt < CREDS_CACHE_TTL_MS) {
    return;
  }
  try {
    const res = await ipcRenderer.invoke('pane:get-credentials', {
      origin: window.location.origin,
      url
    });
    currentPaneId = res?.paneId ?? null;
    cachedCreds = Array.isArray(res?.credentials) ? res.credentials : [];
    lastCredsFetchAt = Date.now();
  } catch {
    cachedCreds = [];
  }
}

async function fetchCredentialsAndMaybeAutofill() {
  if (!isValidOrigin() || isRunningAutofillCheck) return;
  isRunningAutofillCheck = true;
  try {
    await checkCharSelectAndAutoEnter();

    const url = window.location.href;
    if (url !== lastFetchedUrl) {
      lastFetchedUrl = url;
      autoFilledForUrl = '';
      lastCredsFetchAt = 0;
    }

    const passwordInputs = findPasswordInputs(document);
    const visiblePwd = passwordInputs.find(isVisible);
    const hasPasswordField = passwordInputs.length > 0;

    if (hasPasswordField !== lastReportedHasPassword) {
      lastReportedHasPassword = hasPasswordField;
      ipcRenderer.send('pane:login-form-detected', {
        origin: window.location.origin,
        hasPasswordField
      });
    }

    if (!visiblePwd && autoFilledForUrl === url) {
      return;
    }

    await refreshCredentials(false);

    if (!cachedCreds.length) return;
    if (autoFilledForUrl === url && (!visiblePwd || visiblePwd.value)) return;

    const primary = cachedCreds[0];
    const shouldAutoFill =
      cachedCreds.length === 1 || (currentPaneId !== null && primary.paneId === currentPaneId);

    if (!shouldAutoFill) return;

    if (visiblePwd) {
      const rootNode = visiblePwd.getRootNode ? visiblePwd.getRootNode() : null;
      const container =
        visiblePwd.closest('form') ||
        (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
        visiblePwd.ownerDocument ||
        document;
      const usernameInput = findUsernameInput(container, visiblePwd);
      const pwdUntouched = !userTouchedFields.has(visiblePwd) && !visiblePwd.value;
      const userUntouched = !usernameInput || !userTouchedFields.has(usernameInput);

      if (pwdUntouched && userUntouched) {
        autofillCredentials({ username: primary.username, password: primary.password });
        autoFilledForUrl = url;
      }
      await tryAutoClickLogin();
    } else if (autoFilledForUrl !== url) {
      const usernameInput = findUsernameInput(document, null);
      if (
        usernameInput &&
        scoreUsernameCandidate(usernameInput) >= 6 &&
        !userTouchedFields.has(usernameInput) &&
        !usernameInput.value &&
        primary.username
      ) {
        setNativeInputValue(usernameInput, primary.username);
        autoFilledForUrl = url;
      }
    }
  } finally {
    isRunningAutofillCheck = false;
  }
}

function attachListeners(doc) {
  if (!doc || attachedDocs.has(doc)) return;
  attachedDocs.add(doc);

  doc.addEventListener(
    'input',
    (event) => {
      if (!event.isTrusted) return;
      const path = event.composedPath ? event.composedPath() : [event.target];
      const target = path.find(isInputEl);
      if (target) {
        userTouchedFields.add(target);
      }
    },
    true
  );

  doc.addEventListener(
    'mousedown',
    (event) => {
      const path = event.composedPath ? event.composedPath() : [event.target];
      if (dropdownHost && path.includes(dropdownHost)) return;
      if (activeInput && path.includes(activeInput)) return;
      hideDropdown();
    },
    true
  );

  doc.addEventListener(
    'submit',
    (event) => {
      const form =
        event.target && event.target.tagName === 'FORM' ? event.target : doc;
      const creds = findCredentialsFromContainer(form) || findCredentialsFromContainer(document);
      if (creds) emitCredentials(creds);
      hideDropdown();
    },
    true
  );

  doc.addEventListener(
    'click',
    async (event) => {
      const path = event.composedPath ? event.composedPath() : [event.target];
      const target = path.find(isElementEl);
      if (!target) return;

      let usernameTarget = isUsernameField(target) ? target : null;
      if (!usernameTarget && target.closest) {
        const label = target.closest('label');
        if (label) {
          usernameTarget = queryAllInputs(label).find(isUsernameField) || null;
        }
      }

      if (event.isTrusted && usernameTarget) {
        await refreshCredentials(true);
        if (cachedCreds.length) {
          showDropdownForInput(usernameTarget);
        }
        return;
      }

      const clickable = target.closest(
        'button, input[type="submit"], input[type="button"], [role="button"]'
      );
      if (!clickable) return;

      hideDropdown();
      suppressDropdownUntil = Date.now() + 1000;

      const rootNode = clickable.getRootNode ? clickable.getRootNode() : null;
      const container =
        clickable.closest('form') ||
        clickable.closest('div, section, main') ||
        (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
        doc;
      const creds = findCredentialsFromContainer(container) || findCredentialsFromContainer(document);
      if (creds) emitCredentials(creds);
    },
    true
  );

  doc.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        hideDropdown();
        return;
      }
      if (event.key !== 'Enter') return;
      const active = getDeepActiveElement(doc);
      if (!isInputEl(active)) return;
      const rootNode = active.getRootNode ? active.getRootNode() : null;
      const container =
        active.closest('form') ||
        (rootNode && rootNode.querySelectorAll ? rootNode : null) ||
        doc;
      const creds = findCredentialsFromContainer(container) || findCredentialsFromContainer(document);
      if (creds) emitCredentials(creds);
      hideDropdown();
    },
    true
  );

  const win = doc.defaultView;
  if (win) {
    win.addEventListener('scroll', hideDropdown, true);
  }
}

ipcRenderer.on('autofill-credentials', (_, payload) => {
  if (payload) {
    autofillCredentials(payload);
    hideDropdown();
  }
});

function startAutofillWatcher() {
  if (watcherStarted) return;
  watcherStarted = true;

  attachListeners(document);
  const rootTarget = document.body || document.documentElement;
  if (rootTarget) observeRoot(rootTarget);

  fetchCredentialsAndMaybeAutofill();

  setInterval(() => {
    fetchCredentialsAndMaybeAutofill();
  }, 5000);
}

if (document.readyState !== 'loading') {
  startAutofillWatcher();
} else {
  window.addEventListener('DOMContentLoaded', startAutofillWatcher);
}
