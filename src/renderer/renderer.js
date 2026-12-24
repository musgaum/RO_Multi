const panesGrid = document.getElementById('panes-grid');
const layoutButtons = Array.from(document.querySelectorAll('.layout-btn[data-layout]'));
const paneMaxButtons = Array.from(document.querySelectorAll('.pane-max-btn'));
const reloadAllBtn = document.getElementById('reload-all-btn');
const openPasswordsBtn = document.getElementById('open-passwords-btn');
const openSuggestionsBtn = document.getElementById('open-suggestions-btn');
const openSettingsBtn = document.getElementById('open-settings-btn');
const togglePaneToolbarsBtn = document.getElementById('toggle-pane-toolbars-btn');
const toggleMainBarBtn = document.getElementById('toggle-main-bar-btn');
const toggleFullscreenBtn = document.getElementById('toggle-fullscreen-btn');
const restoreMainBarBtn = document.getElementById('restore-main-bar-btn');
const passwordsCountBadge = document.getElementById('passwords-count-badge');

// Settings modal elements
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const barPosButtons = Array.from(document.querySelectorAll('.bar-pos-btn'));
const chkHidePaneToolbars = document.getElementById('chk-hide-pane-toolbars');
const chkHideMainBar = document.getElementById('chk-hide-main-bar');
const chkMinimizeToTray = document.getElementById('chk-minimize-to-tray');
const chkMuteOnMinimize = document.getElementById('chk-mute-on-minimize');
const volumePopover = document.getElementById('volume-popover');
const volumePopoverSlider = document.getElementById('volume-popover-slider');
const volumePopoverValue = document.getElementById('volume-popover-value');
const volumePopoverMute = document.getElementById('volume-popover-mute');
const suggestionsModal = document.getElementById('suggestions-modal');
const closeSuggestionsBtn = document.getElementById('close-suggestions-btn');
const cancelSuggestionsBtn = document.getElementById('cancel-suggestions-btn');
const suggestionsForm = document.getElementById('suggestions-form');
const suggestionType = document.getElementById('suggestion-type');
const suggestionTitle = document.getElementById('suggestion-title');
const suggestionBody = document.getElementById('suggestion-body');
const shortcutsListEl = document.getElementById('shortcuts-list');
const resetShortcutsBtn = document.getElementById('reset-shortcuts-btn');
const chkTabletServer = document.getElementById('chk-tablet-server');
const tabletUrlsBox = document.getElementById('tablet-urls-box');
const appVersionLabel = document.getElementById('app-version-label');
const checkUpdatesBtn = document.getElementById('check-updates-btn');
const applyUpdateSettingsBtn = document.getElementById('apply-update-settings-btn');
const openReleaseNotesBtn = document.getElementById('open-release-notes-btn');
const updateStatusText = document.getElementById('update-status-text');
const releaseNotesModal = document.getElementById('release-notes-modal');
const releaseNotesTitle = document.getElementById('release-notes-title');
const releaseNotesBody = document.getElementById('release-notes-body');
const closeReleaseNotesBtn = document.getElementById('close-release-notes-btn');
const releaseNotesOkBtn = document.getElementById('release-notes-ok-btn');
const shortcutConflictModal = document.getElementById('shortcut-conflict-modal');
const shortcutConflictMessage = document.getElementById('shortcut-conflict-message');
const closeShortcutConflictBtn = document.getElementById('close-shortcut-conflict-btn');
const shortcutConflictCancelBtn = document.getElementById('shortcut-conflict-cancel-btn');
const shortcutConflictConfirmBtn = document.getElementById('shortcut-conflict-confirm-btn');
const donationModal = document.getElementById('donation-modal');
const closeDonationBtn = document.getElementById('close-donation-btn');
const donationOkBtn = document.getElementById('donation-ok-btn');
const pixCopyBox = document.getElementById('pix-copy-box');
const pixCopiedBubble = document.getElementById('pix-copied-bubble');
const languageModal = document.getElementById('language-modal');
const langChoiceButtons = Array.from(document.querySelectorAll('.lang-choice-btn'));
const langOptionButtons = Array.from(document.querySelectorAll('.lang-option-btn'));
const restartModal = document.getElementById('restart-modal');
const restartModalMessage = document.getElementById('restart-modal-message');
const closeRestartModalBtn = document.getElementById('close-restart-modal-btn');
const restartNoBtn = document.getElementById('restart-no-btn');
const restartYesBtn = document.getElementById('restart-yes-btn');
const updateBanner = document.getElementById('update-banner');
const updateBannerText = document.getElementById('update-banner-text');
const updateBannerClose = document.getElementById('update-banner-close');
const updateBannerLater = document.getElementById('update-banner-later');
const updateBannerOpen = document.getElementById('update-banner-open');
const updateBannerApply = document.getElementById('update-banner-apply');
const resetDefaultUrlsBtn = document.getElementById('reset-default-urls-btn');
const autoCharControls = [1, 2, 3, 4].map((n) => ({
  paneId: n,
  chk: document.getElementById(`chk-auto-char-${n}`),
  input: document.getElementById(`input-auto-char-${n}`),
  datalist: document.getElementById(`datalist-auto-char-${n}`)
}));
const autoReconnectControls = [1, 2, 3, 4].map((n) => ({
  paneId: n,
  chk: document.getElementById(`chk-auto-reconnect-${n}`),
  input: document.getElementById(`input-auto-reconnect-${n}`)
}));

// Save banner elements
const saveBanner = document.getElementById('save-banner');
const saveBannerTitle = document.getElementById('save-banner-title');
const saveBannerOrigin = document.getElementById('save-banner-origin');
const saveBannerUsername = document.getElementById('save-banner-username');
const saveBannerPassword = document.getElementById('save-banner-password');
const saveBannerTogglePass = document.getElementById('save-banner-toggle-pass');
const saveBannerClose = document.getElementById('save-banner-close');
const saveBannerIgnore = document.getElementById('save-banner-ignore');
const saveBannerConfirm = document.getElementById('save-banner-confirm');

// Modal elements
const passwordsModal = document.getElementById('passwords-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const passwordsSearch = document.getElementById('passwords-search');
const toggleNewPasswordBtn = document.getElementById('toggle-new-password-btn');
const passwordForm = document.getElementById('password-form');
const formEntryId = document.getElementById('form-entry-id');
const formUrl = document.getElementById('form-url');
const formUsername = document.getElementById('form-username');
const formPassword = document.getElementById('form-password');
const formTogglePass = document.getElementById('form-toggle-pass');
const formPane = document.getElementById('form-pane');
const formCancelBtn = document.getElementById('form-cancel-btn');
const passwordsList = document.getElementById('passwords-list');

const DEFAULT_URL = 'https://play.roclassicidle.com.br/';
const PIX_COPIA_E_COLA = '00020126400014BR.GOV.BCB.PIX0118pix@dofabio.com.br5204000053039865802BR5901N6001C62110507ROMulti63040445';
const panes = [];
let appState = {
  layout: 'grid-2x2',
  barPosition: 'top',
  hidePaneToolbars: false,
  hideMainBar: false,
  minimizeToTrayOnClose: false,
  muteOnMinimizeOrTray: false,
  tabletServerEnabled: false,
  tabletServerPort: 3456,
  mutedPanes: [false, false, false, false],
  paneVolumes: [100, 100, 100, 100],
  maximizedPaneId: null,
  urls: [DEFAULT_URL, DEFAULT_URL, DEFAULT_URL, DEFAULT_URL],
  autoCharacters: [
    { enabled: false, name: '' },
    { enabled: false, name: '' },
    { enabled: false, name: '' },
    { enabled: false, name: '' }
  ],
  autoReconnect: [
    { enabled: false, intervalMinutes: 30 },
    { enabled: false, intervalMinutes: 30 },
    { enabled: false, intervalMinutes: 30 },
    { enabled: false, intervalMinutes: 30 }
  ]
};
let pendingBannerData = null;
let pendingUpdateUrl = 'https://github.com/musgaum/RO_Multi';
let currentAppVersion = '';
let cachedPasswords = [];
let revealedIds = new Set();
let recordingAction = null;
let pendingShortcutConflict = null;
let pixCopiedTimer = null;
let currentLanguage = 'pt-BR';
let activeVolumePaneId = null;
let startupModalQueue = [];
let pendingRestartVersion = '';
let restartCountdownTimer = null;
let restartReminderTimer = null;
let restartSecondsLeft = 30;
const RESTART_COUNTDOWN_SECONDS = 30;
const RESTART_REMINDER_MS = 60 * 60 * 1000;
let isAutoUpdating = false;
let downloadedUpdateVersion = '';

function tr(key, params = {}) {
  return window.I18N ? window.I18N.t(currentLanguage, key, params) : key;
}

const SHORTCUT_ITEMS = [
  { action: 'togglePaneToolbars', labelKey: 'shortcut_togglePaneToolbars' },
  { action: 'toggleMainBar', labelKey: 'shortcut_toggleMainBar' },
  { action: 'reloadAll', labelKey: 'shortcut_reloadAll' },
  { action: 'layoutGrid', labelKey: 'shortcut_layoutGrid' },
  { action: 'layoutCols', labelKey: 'shortcut_layoutCols' },
  { action: 'openPasswords', labelKey: 'shortcut_openPasswords' },
  { action: 'openSettings', labelKey: 'shortcut_openSettings' },
  { action: 'maximizePane1', labelKey: 'shortcut_maximizePane1' },
  { action: 'maximizePane2', labelKey: 'shortcut_maximizePane2' },
  { action: 'maximizePane3', labelKey: 'shortcut_maximizePane3' },
  { action: 'maximizePane4', labelKey: 'shortcut_maximizePane4' }
];

function normalizeUrlInput(raw) {
  const value = String(raw || '').trim();
  if (!value) return DEFAULT_URL;
  if (/^https?:\/\//i.test(value) || value.startsWith('about:')) {
    return value;
  }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(value) || /^localhost(:\d+)?(\/.*)?$/i.test(value)) {
    return `https://${value}`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

function getOriginSafe(url) {
  try {
    const parsed = new URL(url);
    return parsed.origin && parsed.origin !== 'null' ? parsed.origin : '';
  } catch {
    return '';
  }
}

function syncViewButtonsState() {
  const maxId = appState.maximizedPaneId;
  layoutButtons.forEach((btn) => {
    btn.classList.toggle('active', !maxId && btn.dataset.layout === appState.layout);
  });
  paneMaxButtons.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.paneMax) === maxId);
  });
}

function applyLayout(layout) {
  const valid = ['grid-2x2', 'cols-4', 'rows-2'].includes(layout) ? layout : 'grid-2x2';
  appState.layout = valid;
  panesGrid.className = `panes-grid layout-${valid}`;
  syncViewButtonsState();
}

function applyBarPosition(barPosition) {
  const valid = ['top', 'left', 'right'].includes(barPosition) ? barPosition : 'top';
  appState.barPosition = valid;
  document.body.classList.remove('bar-top', 'bar-left', 'bar-right');
  document.body.classList.add(`bar-${valid}`);
  barPosButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.barPosition === valid);
  });
}

function applyUiVisibility(hidePaneToolbars, hideMainBar) {
  appState.hidePaneToolbars = Boolean(hidePaneToolbars);
  appState.hideMainBar = Boolean(hideMainBar);
  document.body.classList.toggle('hide-pane-toolbars', appState.hidePaneToolbars);
  document.body.classList.toggle('hide-main-bar', appState.hideMainBar);
  togglePaneToolbarsBtn.classList.toggle('active', appState.hidePaneToolbars);
  toggleMainBarBtn.classList.toggle('active', appState.hideMainBar);
  chkHidePaneToolbars.checked = appState.hidePaneToolbars;
  chkHideMainBar.checked = appState.hideMainBar;
}

function togglePaneToolbars() {
  applyUiVisibility(!appState.hidePaneToolbars, appState.hideMainBar);
  window.api.state.save({ hidePaneToolbars: appState.hidePaneToolbars });
}

function toggleMainBar() {
  applyUiVisibility(appState.hidePaneToolbars, !appState.hideMainBar);
  window.api.state.save({ hideMainBar: appState.hideMainBar });
}

function updateBarTooltips() {
  const s = appState.shortcuts || {};
  const fmt = (base, key) => (key ? `${base} (${key})` : base);
  reloadAllBtn.title = fmt(tr('reloadAllTitle'), s.reloadAll);
  openPasswordsBtn.title = fmt(tr('passwordsTitle'), s.openPasswords);
  togglePaneToolbarsBtn.title = fmt(tr('barsTitle'), s.togglePaneToolbars);
  toggleMainBarBtn.title = fmt(tr('hideTitle'), s.toggleMainBar);
  restoreMainBarBtn.title = fmt(tr('restoreMainBarTitle'), s.toggleMainBar);
  openSettingsBtn.title = fmt(tr('settingsTitle'), s.openSettings);
  const gridBtn = layoutButtons.find((b) => b.dataset.layout === 'grid-2x2');
  const colsBtn = layoutButtons.find((b) => b.dataset.layout === 'cols-4');
  if (gridBtn) gridBtn.title = fmt(tr('layoutLandscape'), s.layoutGrid);
  if (colsBtn) colsBtn.title = fmt(tr('layoutPortrait'), s.layoutCols);
  paneMaxButtons.forEach((btn) => {
    const id = btn.dataset.paneMax;
    btn.title = fmt(tr(`shortcut_maximizePane${id}`), s[`maximizePane${id}`]);
  });
  panes.forEach((p) => {
    p.maxBtn.title = fmt(tr('paneMaximize'), s[`maximizePane${p.paneId}`]);
  });
}

function clearMaximizedPane() {
  panes.forEach((p) => {
    p.el.classList.remove('maximized');
    p.maxBtn.textContent = '⛶';
  });
  appState.maximizedPaneId = null;
}

function toggleMaximizePane(paneId) {
  const target = panes.find((p) => p.paneId === paneId);
  if (!target) return;
  const isMax = target.el.classList.contains('maximized');
  clearMaximizedPane();
  if (!isMax) {
    target.el.classList.add('maximized');
    target.maxBtn.textContent = '🗗';
    appState.maximizedPaneId = paneId;
  }
  syncViewButtonsState();
  window.api.state.save({ maximizedPaneId: appState.maximizedPaneId });
}

function applyLanguage(lang) {
  currentLanguage =
    window.I18N && window.I18N.SUPPORTED_LANGUAGES.includes(lang) ? lang : 'pt-BR';
  if (window.I18N) {
    window.I18N.applyTranslations(currentLanguage);
  }
  langOptionButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLanguage);
  });
  document.querySelectorAll('.pane-label-text[data-pane-id]').forEach((el) => {
    el.textContent = tr('paneLabel', { id: el.dataset.paneId });
  });
  document.querySelectorAll('#form-pane option[value]').forEach((opt) => {
    if (opt.value) {
      opt.textContent = tr('paneLabel', { id: opt.value });
    }
  });
  panes.forEach((p) => {
    p.backBtn.title = tr('paneBack');
    p.forwardBtn.title = tr('paneForward');
    p.reloadBtn.title = tr('paneReload');
    p.muteBtn.title = tr('paneMute');
    p.maxBtn.title = tr('paneMaximize');
    p.urlInput.setAttribute('aria-label', tr('paneUrlAria', { id: p.paneId }));
  });
  updateBarTooltips();
  renderShortcutsEditor();
  if (!passwordsModal.classList.contains('hidden')) {
    renderPasswordsList();
  }
}

function renderShortcutsEditor() {
  if (!shortcutsListEl) return;
  const s = appState.shortcuts || {};
  shortcutsListEl.innerHTML = '';

  SHORTCUT_ITEMS.forEach(({ action, labelKey }) => {
    const row = document.createElement('div');
    row.className = 'shortcut-row';

    const lbl = document.createElement('span');
    lbl.className = 'shortcut-label';
    lbl.textContent = tr(labelKey);

    const controls = document.createElement('div');
    controls.className = 'shortcut-controls';

    const captureBtn = document.createElement('button');
    captureBtn.type = 'button';
    captureBtn.className = 'shortcut-capture-btn';
    const isRec = recordingAction === action;
    if (isRec) {
      captureBtn.classList.add('recording');
      captureBtn.textContent = tr('pressKey');
    } else {
      captureBtn.textContent = s[action] || tr('disabledShortcut');
    }
    captureBtn.addEventListener('click', () => {
      recordingAction = recordingAction === action ? null : action;
      renderShortcutsEditor();
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'shortcut-clear-btn';
    clearBtn.title = tr('disableShortcutTitle');
    clearBtn.textContent = '✕';
    clearBtn.addEventListener('click', async () => {
      recordingAction = null;
      appState.shortcuts = { ...appState.shortcuts, [action]: '' };
      await window.api.state.save({ shortcuts: appState.shortcuts });
      updateBarTooltips();
      renderShortcutsEditor();
    });

    controls.append(captureBtn, clearBtn);
    row.append(lbl, controls);
    shortcutsListEl.appendChild(row);
  });
}

function normalizeKeyLabel(rawKey, code) {
  const c = String(code || '');
  if (/^Digit([0-9])$/.test(c)) return RegExp.$1;
  if (/^Numpad([0-9])$/.test(c)) return RegExp.$1;
  if (/^Key([A-Z])$/.test(c)) return RegExp.$1;
  if (c === 'Space' || rawKey === ' ') return 'Space';
  const k = String(rawKey || '');
  return k.length === 1 ? k.toUpperCase() : k;
}

function formatKeyboardEventCombo(e) {
  const upper = String(e.key || '').toUpperCase();
  if (['CONTROL', 'SHIFT', 'ALT', 'META', 'OS'].includes(upper)) return '';
  const parts = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  parts.push(normalizeKeyLabel(e.key, e.code));
  return parts.join('+');
}

function handleShortcutAction(action) {
  if (recordingAction) return;
  switch (action) {
    case 'togglePaneToolbars':
      togglePaneToolbars();
      break;
    case 'toggleMainBar':
      toggleMainBar();
      break;
    case 'reloadAll':
      window.api.pane.reloadAll();
      break;
    case 'layoutGrid':
      clearMaximizedPane();
      applyLayout('grid-2x2');
      window.api.state.save({ layout: 'grid-2x2', maximizedPaneId: null });
      break;
    case 'layoutCols':
      clearMaximizedPane();
      applyLayout('cols-4');
      window.api.state.save({ layout: 'cols-4', maximizedPaneId: null });
      break;
    case 'openPasswords':
      if (passwordsModal.classList.contains('hidden')) openPasswordsModal();
      else closePasswordsModal();
      break;
    case 'openSettings':
      if (settingsModal.classList.contains('hidden')) {
        settingsModal.classList.remove('hidden');
      } else {
        settingsModal.classList.add('hidden');
      }
      break;
    case 'maximizePane1':
      toggleMaximizePane(1);
      break;
    case 'maximizePane2':
      toggleMaximizePane(2);
      break;
    case 'maximizePane3':
      toggleMaximizePane(3);
      break;
    case 'maximizePane4':
      toggleMaximizePane(4);
      break;
    default:
      break;
  }
}

async function refreshPasswordsCache() {
  cachedPasswords = await window.api.passwords.list();
  passwordsCountBadge.textContent = String(cachedPasswords.length);
  if (!passwordsModal.classList.contains('hidden')) {
    renderPasswordsList();
  }
}

function showSaveBanner(data, checkResult) {
  pendingBannerData = {
    ...data,
    existingId: checkResult.existingId || null,
    status: checkResult.status
  };
  saveBannerTitle.textContent =
    checkResult.status === 'update' ? tr('updateSavedPasswordTitle') : tr('saveNewPasswordTitle');
  saveBannerConfirm.textContent = checkResult.status === 'update' ? tr('update') : tr('save');
  saveBannerOrigin.textContent = `${data.origin} (${tr('paneLabel', { id: data.paneId })})`;
  saveBannerUsername.value = data.username || '';
  saveBannerPassword.value = data.password || '';
  saveBannerPassword.type = 'password';
  saveBanner.classList.remove('hidden');
}

function hideSaveBanner() {
  pendingBannerData = null;
  saveBanner.classList.add('hidden');
}

function createPaneElement(index, initialUrl) {
  const paneId = index + 1;
  const paneEl = document.createElement('section');
  paneEl.className = 'pane';
  paneEl.dataset.paneId = String(paneId);

  const toolbar = document.createElement('div');
  toolbar.className = 'pane-toolbar';

  const numPill = document.createElement('span');
  numPill.className = 'pane-num';
  numPill.textContent = String(paneId);

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'pane-btn';
  backBtn.textContent = '◀';
  backBtn.title = tr('paneBack');

  const forwardBtn = document.createElement('button');
  forwardBtn.type = 'button';
  forwardBtn.className = 'pane-btn';
  forwardBtn.textContent = '▶';
  forwardBtn.title = tr('paneForward');

  const reloadBtn = document.createElement('button');
  reloadBtn.type = 'button';
  reloadBtn.className = 'pane-btn';
  reloadBtn.textContent = '↻';
  reloadBtn.title = tr('paneReload');

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'pane-url-input';
  urlInput.value = initialUrl;
  urlInput.setAttribute('aria-label', tr('paneUrlAria', { id: paneId }));

  const initialMuted = Boolean(appState.mutedPanes?.[index]);
  const initialVol = Number(appState.paneVolumes?.[index] ?? 100);
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'pane-btn';
  muteBtn.textContent = getSpeakerIcon(initialMuted, initialVol);
  muteBtn.title = tr('paneMute');

  const maxBtn = document.createElement('button');
  maxBtn.type = 'button';
  maxBtn.className = 'pane-btn';
  maxBtn.textContent = '⛶';
  const maxKey = appState.shortcuts?.[`maximizePane${paneId}`];
  maxBtn.title = maxKey ? `${tr('paneMaximize')} (${maxKey})` : tr('paneMaximize');

  toolbar.append(numPill, backBtn, forwardBtn, reloadBtn, urlInput, muteBtn, maxBtn);

  const webviewWrap = document.createElement('div');
  webviewWrap.className = 'pane-webview-wrap';

  const webview = document.createElement('webview');
  webview.setAttribute('partition', `persist:pane-${paneId}`);
  webview.setAttribute(
    'webpreferences',
    'backgroundThrottling=no, contextIsolation=yes, nodeIntegrationInSubFrames=yes'
  );
  webview.setAttribute('allowpopups', 'false');
  webview.setAttribute('src', initialUrl);

  webviewWrap.appendChild(webview);
  paneEl.append(toolbar, webviewWrap);
  panesGrid.appendChild(paneEl);

  const paneObj = {
    paneId,
    index,
    el: paneEl,
    webview,
    urlInput,
    backBtn,
    forwardBtn,
    reloadBtn,
    muteBtn,
    maxBtn,
    currentUrl: initialUrl,
    muted: initialMuted
  };

  function updateNavButtons() {
    try {
      backBtn.disabled = !webview.canGoBack();
      forwardBtn.disabled = !webview.canGoForward();
    } catch {
      // webview may not be ready yet
    }
  }

  function handleUrlChange(newUrl) {
    if (!newUrl || /^https:\/\/play\.roclassicidle\.com\.br\/quadro\.html/i.test(newUrl)) {
      return;
    }
    paneObj.currentUrl = newUrl;
    if (document.activeElement !== urlInput) {
      urlInput.value = newUrl;
    }
    appState.urls[index] = newUrl;
    if (!window.api.isSmokeTest()) {
      window.api.state.save({ urls: appState.urls });
    }
    updateNavButtons();
  }

  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const target = normalizeUrlInput(urlInput.value);
      urlInput.value = target;
      webview.loadURL(target);
      urlInput.blur();
    }
  });

  backBtn.addEventListener('click', () => {
    if (webview.canGoBack()) webview.goBack();
  });

  forwardBtn.addEventListener('click', () => {
    if (webview.canGoForward()) webview.goForward();
  });

  reloadBtn.addEventListener('click', () => {
    window.api.pane.reload(paneId);
  });

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openVolumePopover(paneObj);
  });

  maxBtn.addEventListener('click', () => {
    toggleMaximizePane(paneId);
  });

  webview.addEventListener('did-navigate', (e) => {
    if (e.isMainFrame !== false) handleUrlChange(e.url);
  });
  webview.addEventListener('did-navigate-in-page', (e) => {
    if (e.isMainFrame !== false) handleUrlChange(e.url);
  });
  webview.addEventListener('dom-ready', () => {
    const vol = Number(appState.paneVolumes?.[index] ?? 100);
    window.api.pane.setAudio(paneId, vol, paneObj.muted);
    updateNavButtons();
  });

  return paneObj;
}

function getSpeakerIcon(muted, volume) {
  if (muted || Number(volume) <= 0) return '🔇';
  if (Number(volume) <= 50) return '🔉';
  return '🔊';
}

function closeVolumePopover() {
  activeVolumePaneId = null;
  volumePopover.classList.add('hidden');
}

function openVolumePopover(paneObj) {
  if (activeVolumePaneId === paneObj.paneId && !volumePopover.classList.contains('hidden')) {
    closeVolumePopover();
    return;
  }
  activeVolumePaneId = paneObj.paneId;
  const vol = Math.max(0, Math.min(100, Number(appState.paneVolumes?.[paneObj.index] ?? 100)));
  const muted = Boolean(appState.mutedPanes?.[paneObj.index]);

  volumePopoverSlider.value = String(vol);
  volumePopoverValue.textContent = `${vol}%`;
  volumePopoverMute.checked = muted;

  volumePopover.classList.remove('hidden');
  const btnRect = paneObj.muteBtn.getBoundingClientRect();
  const popRect = volumePopover.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.innerWidth - popRect.width - 8, btnRect.right - popRect.width));
  const top = Math.max(8, Math.min(window.innerHeight - popRect.height - 8, btnRect.bottom + 6));
  volumePopover.style.left = `${Math.round(left)}px`;
  volumePopover.style.top = `${Math.round(top)}px`;
}

volumePopover.addEventListener('click', (e) => {
  e.stopPropagation();
});

volumePopoverSlider.addEventListener('input', () => {
  if (!activeVolumePaneId) return;
  const paneObj = panes.find((p) => p.paneId === activeVolumePaneId);
  if (!paneObj) return;
  const vol = Math.max(0, Math.min(100, Math.round(Number(volumePopoverSlider.value) || 0)));
  volumePopoverValue.textContent = `${vol}%`;
  if (!Array.isArray(appState.paneVolumes) || appState.paneVolumes.length !== 4) {
    appState.paneVolumes = [100, 100, 100, 100];
  }
  if (!Array.isArray(appState.mutedPanes) || appState.mutedPanes.length !== 4) {
    appState.mutedPanes = [false, false, false, false];
  }
  appState.paneVolumes[paneObj.index] = vol;
  if (vol > 0 && appState.mutedPanes[paneObj.index]) {
    appState.mutedPanes[paneObj.index] = false;
    volumePopoverMute.checked = false;
  }
  paneObj.muted = Boolean(appState.mutedPanes[paneObj.index]);
  paneObj.muteBtn.textContent = getSpeakerIcon(paneObj.muted, vol);
  window.api.pane.setAudio(paneObj.paneId, vol, paneObj.muted);
});

volumePopoverSlider.addEventListener('change', () => {
  window.api.state.save({
    paneVolumes: appState.paneVolumes,
    mutedPanes: appState.mutedPanes
  });
});

volumePopoverMute.addEventListener('change', () => {
  if (!activeVolumePaneId) return;
  const paneObj = panes.find((p) => p.paneId === activeVolumePaneId);
  if (!paneObj) return;
  if (!Array.isArray(appState.mutedPanes) || appState.mutedPanes.length !== 4) {
    appState.mutedPanes = [false, false, false, false];
  }
  const muted = Boolean(volumePopoverMute.checked);
  const vol = Number(appState.paneVolumes?.[paneObj.index] ?? 100);
  appState.mutedPanes[paneObj.index] = muted;
  paneObj.muted = muted;
  paneObj.muteBtn.textContent = getSpeakerIcon(muted, vol);
  window.api.pane.setAudio(paneObj.paneId, vol, muted);
  window.api.state.save({ mutedPanes: appState.mutedPanes });
});

document.addEventListener('click', () => {
  if (!volumePopover.classList.contains('hidden')) {
    closeVolumePopover();
  }
});
window.addEventListener('blur', closeVolumePopover);
window.addEventListener('resize', closeVolumePopover);

// Password Manager Modal
function openPasswordsModal() {
  passwordsModal.classList.remove('hidden');
  renderPasswordsList();
}

function closePasswordsModal() {
  passwordsModal.classList.add('hidden');
  resetPasswordForm();
}

function resetPasswordForm() {
  passwordForm.classList.add('hidden');
  formEntryId.value = '';
  formUrl.value = '';
  formUsername.value = '';
  formPassword.value = '';
  formPassword.type = 'password';
  formPane.value = '';
}

function renderPasswordsList() {
  const query = passwordsSearch.value.trim().toLowerCase();
  const filtered = cachedPasswords.filter((entry) => {
    if (!query) return true;
    return (
      (entry.origin || '').toLowerCase().includes(query) ||
      (entry.url || '').toLowerCase().includes(query) ||
      (entry.username || '').toLowerCase().includes(query)
    );
  });

  passwordsList.innerHTML = '';
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = cachedPasswords.length === 0
      ? tr('noPasswordsEmpty')
      : tr('noPasswordsSearchEmpty');
    passwordsList.appendChild(empty);
    return;
  }

  filtered.forEach((entry) => {
    const row = document.createElement('div');
    row.className = 'cred-row';

    const info = document.createElement('div');
    info.className = 'cred-info';

    const originEl = document.createElement('div');
    originEl.className = 'cred-origin';
    originEl.textContent = entry.origin || entry.url;

    const metaEl = document.createElement('div');
    metaEl.className = 'cred-meta';

    const userSpan = document.createElement('span');
    userSpan.textContent = `${tr('usernameOrEmail')}: ${entry.username || tr('noUsername')}`;

    const isRevealed = revealedIds.has(entry.id);
    const passSpan = document.createElement('span');
    passSpan.textContent = `${tr('password')}: ${isRevealed ? entry.password : '••••••••'}`;

    metaEl.append(userSpan, passSpan);
    if (entry.paneId) {
      const paneSpan = document.createElement('span');
      paneSpan.textContent = tr('paneLabel', { id: entry.paneId });
      metaEl.appendChild(paneSpan);
    }

    info.append(originEl, metaEl);

    const actions = document.createElement('div');
    actions.className = 'cred-actions';

    const revealBtn = document.createElement('button');
    revealBtn.type = 'button';
    revealBtn.className = 'action-btn';
    revealBtn.textContent = isRevealed ? tr('hideBtn') : tr('show');
    revealBtn.addEventListener('click', () => {
      if (revealedIds.has(entry.id)) revealedIds.delete(entry.id);
      else revealedIds.add(entry.id);
      renderPasswordsList();
    });

    const copyUserBtn = document.createElement('button');
    copyUserBtn.type = 'button';
    copyUserBtn.className = 'action-btn';
    copyUserBtn.textContent = tr('copyUser');
    copyUserBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(entry.username || '');
    });

    const copyPassBtn = document.createElement('button');
    copyPassBtn.type = 'button';
    copyPassBtn.className = 'action-btn';
    copyPassBtn.textContent = tr('copyPass');
    copyPassBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(entry.password || '');
    });

    const fillSelect = document.createElement('select');
    fillSelect.className = 'action-btn';
    fillSelect.title = tr('fillInPane');
    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = tr('fillInPane');
    fillSelect.appendChild(defaultOpt);
    [1, 2, 3, 4].forEach((n) => {
      const opt = document.createElement('option');
      opt.value = String(n);
      opt.textContent = tr('paneLabel', { id: n });
      fillSelect.appendChild(opt);
    });
    fillSelect.addEventListener('change', () => {
      const targetPane = panes.find((p) => p.paneId === Number(fillSelect.value));
      if (targetPane) {
        window.api.pane.autofill(targetPane.paneId, entry.username, entry.password);
        closePasswordsModal();
      }
      fillSelect.value = '';
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'action-btn';
    editBtn.textContent = tr('edit');
    editBtn.addEventListener('click', () => {
      formEntryId.value = entry.id;
      formUrl.value = entry.url || entry.origin;
      formUsername.value = entry.username || '';
      formPassword.value = entry.password || '';
      formPane.value = entry.paneId ? String(entry.paneId) : '';
      passwordForm.classList.remove('hidden');
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'danger-btn';
    deleteBtn.textContent = tr('delete');
    deleteBtn.addEventListener('click', async () => {
      await window.api.passwords.remove(entry.id);
      await refreshPasswordsCache();
    });

    actions.append(revealBtn, copyUserBtn, copyPassBtn, fillSelect, editBtn, deleteBtn);
    row.append(info, actions);
    passwordsList.appendChild(row);
  });
}

// Event bindings
layoutButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    clearMaximizedPane();
    applyLayout(btn.dataset.layout);
    window.api.state.save({ layout: appState.layout, maximizedPaneId: null });
  });
});

paneMaxButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    toggleMaximizePane(Number(btn.dataset.paneMax));
  });
});

reloadAllBtn.addEventListener('click', () => {
  window.api.pane.reloadAll();
});

openPasswordsBtn.addEventListener('click', openPasswordsModal);
closeModalBtn.addEventListener('click', closePasswordsModal);
passwordsModal.addEventListener('click', (e) => {
  if (e.target === passwordsModal) closePasswordsModal();
});

function renderTabletStatus(status) {
  if (!status || !status.running) {
    chkTabletServer.checked = false;
    tabletUrlsBox.classList.add('hidden');
    tabletUrlsBox.innerHTML = '';
    return;
  }
  chkTabletServer.checked = true;
  tabletUrlsBox.innerHTML = '';
  const hint = document.createElement('div');
  hint.style.color = '#94a3b8';
  hint.textContent = tr('tabletOpenHint');
  tabletUrlsBox.appendChild(hint);
  (status.urls || []).forEach((u) => {
    const line = document.createElement('div');
    line.textContent = u;
    tabletUrlsBox.appendChild(line);
  });
  tabletUrlsBox.classList.remove('hidden');
}

async function handleUpdateFound(info) {
  if (!info || !info.hasUpdate || isAutoUpdating) return;
  const latestVer = String(info.latestVersion || '').replace(/^v/i, '');
  if (downloadedUpdateVersion && downloadedUpdateVersion === latestVer) {
    if (restartModal.classList.contains('hidden')) {
      openRestartModal(downloadedUpdateVersion);
    }
    return;
  }
  isAutoUpdating = true;
  pendingUpdateUrl = info.url || 'https://github.com/musgaum/RO_Multi';
  try {
    const res = await window.api.app.applyUpdate();
    if (res && res.ok) {
      downloadedUpdateVersion = String(res.version || latestVer || '').replace(/^v/i, '');
      hideUpdateBanner();
      applyUpdateSettingsBtn.classList.add('hidden');
      if (updateStatusText) {
        updateStatusText.textContent = tr('updateDownloadedStatus', {
          version: downloadedUpdateVersion
        });
      }
      openRestartModal(downloadedUpdateVersion);
    }
  } catch (err) {
    console.error('[renderer] Auto-update failed:', err);
  } finally {
    isAutoUpdating = false;
  }
}

function showUpdateBanner(info) {
  if (!info || !info.hasUpdate) return;
  handleUpdateFound(info);
}

function hideUpdateBanner() {
  updateBanner.classList.add('hidden');
}

function appendInlineMarkdown(parent, text) {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = token.slice(2, -2);
      parent.appendChild(strong);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const code = document.createElement('code');
      code.textContent = token.slice(1, -1);
      parent.appendChild(code);
    } else if (/^https?:\/\//i.test(token)) {
      const link = document.createElement('a');
      link.href = '#';
      link.textContent = token;
      link.style.color = '#60a5fa';
      link.style.textDecoration = 'underline';
      link.addEventListener('click', (e) => {
        e.preventDefault();
        window.api.app.openExternal(token);
      });
      parent.appendChild(link);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parent.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

function renderReleaseNotesContent(container, markdown) {
  container.innerHTML = '';
  const trimmed = String(markdown || '').replace(/Full Changelog/gi, 'Todas as mudanças').trim();
  if (!trimmed) {
    const emptyP = document.createElement('p');
    emptyP.textContent = tr('releaseNotesEmpty');
    container.appendChild(emptyP);
    return;
  }

  const lines = trimmed.replace(/\r\n/g, '\n').split('\n');
  let currentList = null;

  const flushList = () => {
    if (currentList) {
      container.appendChild(currentList);
      currentList = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith('### ')) {
      flushList();
      const h3 = document.createElement('h3');
      appendInlineMarkdown(h3, line.slice(4).trim());
      container.appendChild(h3);
    } else if (line.startsWith('## ')) {
      flushList();
      const h3 = document.createElement('h3');
      appendInlineMarkdown(h3, line.slice(3).trim());
      container.appendChild(h3);
    } else if (/^[-*]\s+/.test(line)) {
      if (!currentList) {
        currentList = document.createElement('ul');
      }
      const li = document.createElement('li');
      appendInlineMarkdown(li, line.replace(/^[-*]\s+/, ''));
      currentList.appendChild(li);
    } else {
      flushList();
      const p = document.createElement('p');
      appendInlineMarkdown(p, line);
      container.appendChild(p);
    }
  }
  flushList();
}

async function openReleaseNotesModal(version) {
  const targetVer = String(version || currentAppVersion || '').replace(/^v/i, '');
  releaseNotesTitle.textContent = targetVer
    ? tr('releaseNotesTitleVersion', { version: targetVer })
    : tr('releaseNotesTitle');
  releaseNotesBody.innerHTML = '';
  const loadingP = document.createElement('p');
  loadingP.textContent = tr('releaseNotesLoading');
  releaseNotesBody.appendChild(loadingP);
  releaseNotesModal.classList.remove('hidden');

  try {
    const res = await window.api.app.getReleaseNotes(targetVer);
    renderReleaseNotesContent(releaseNotesBody, res?.notes || '');
  } catch (err) {
    renderReleaseNotesContent(releaseNotesBody, '');
    console.error('[renderer] Failed to load release notes:', err);
  }
}

function openNextStartupModal() {
  if (startupModalQueue.length === 0) return;
  const next = startupModalQueue.shift();
  if (next === 'language') {
    languageModal.classList.remove('hidden');
  } else if (next === 'release-notes') {
    openReleaseNotesModal(currentAppVersion);
  } else if (next === 'donation') {
    openDonationModal();
  }
}

function closeReleaseNotesModal() {
  releaseNotesModal.classList.add('hidden');
  if (currentAppVersion && appState.lastSeenVersion !== currentAppVersion) {
    appState.lastSeenVersion = currentAppVersion;
    window.api.state.save({ lastSeenVersion: currentAppVersion });
  }
  openNextStartupModal();
}

function openDonationModal() {
  donationModal.classList.remove('hidden');
}

function closeDonationModal() {
  donationModal.classList.add('hidden');
}

async function copyPixCode() {
  try {
    await navigator.clipboard.writeText(PIX_COPIA_E_COLA);
  } catch (err) {
    console.error('[renderer] Failed to copy PIX code:', err);
  }
  if (pixCopiedTimer) {
    clearTimeout(pixCopiedTimer);
  }
  pixCopiedBubble.classList.remove('hidden');
  pixCopiedTimer = setTimeout(() => {
    pixCopiedBubble.classList.add('hidden');
    pixCopiedTimer = null;
  }, 3000);
}

function closeShortcutConflictModal() {
  pendingShortcutConflict = null;
  shortcutConflictModal.classList.add('hidden');
}

function openShortcutReservedModal() {
  pendingShortcutConflict = null;
  shortcutConflictMessage.innerHTML = '';
  shortcutConflictMessage.appendChild(document.createTextNode(tr('shortcutReservedPrefix')));
  const codeEl = document.createElement('code');
  codeEl.textContent = 'F11';
  shortcutConflictMessage.appendChild(codeEl);
  shortcutConflictMessage.appendChild(document.createTextNode(tr('shortcutReservedSuffix')));
  shortcutConflictConfirmBtn.classList.add('hidden');
  shortcutConflictModal.classList.remove('hidden');
}

function openShortcutConflictModal({ targetAction, combo, conflicts }) {
  pendingShortcutConflict = { targetAction, combo, conflicts };
  shortcutConflictMessage.innerHTML = '';
  shortcutConflictMessage.appendChild(document.createTextNode(tr('shortcutConflictPrefix')));
  const codeEl = document.createElement('code');
  codeEl.textContent = combo;
  shortcutConflictMessage.appendChild(codeEl);
  shortcutConflictMessage.appendChild(document.createTextNode(tr('shortcutConflictMiddle')));
  const strongEl = document.createElement('strong');
  strongEl.textContent = conflicts.map((c) => `"${tr(c.labelKey)}"`).join(', ');
  shortcutConflictMessage.appendChild(strongEl);
  shortcutConflictMessage.appendChild(document.createTextNode(tr('shortcutConflictSuffix')));
  shortcutConflictConfirmBtn.classList.remove('hidden');
  shortcutConflictModal.classList.remove('hidden');
}

async function applyShortcutAssignment(targetAction, combo, actionsToClear = []) {
  const nextShortcuts = { ...appState.shortcuts, [targetAction]: combo };
  actionsToClear.forEach((act) => {
    nextShortcuts[act] = '';
  });
  appState.shortcuts = nextShortcuts;
  await window.api.state.save({ shortcuts: appState.shortcuts });
  updateBarTooltips();
  renderShortcutsEditor();
}

chkTabletServer.addEventListener('change', async () => {
  const status = await window.api.tablet.setEnabled(chkTabletServer.checked);
  renderTabletStatus(status);
});

async function runLiveUpdate(btnEl, statusEl) {
  const originalText = btnEl.textContent;
  btnEl.disabled = true;
  btnEl.textContent = tr('updating');
  if (statusEl) statusEl.textContent = tr('downloadingUpdate');
  const res = await window.api.app.applyUpdate();
  btnEl.disabled = false;
  btnEl.textContent = originalText;
  if (!res || !res.ok) {
    const msg = res?.error || tr('updateFailed');
    if (statusEl) statusEl.textContent = tr('genericError', { msg });
    updateBannerText.textContent = tr('updateError', { msg });
    return;
  }
  hideUpdateBanner();
  applyUpdateSettingsBtn.classList.add('hidden');
  downloadedUpdateVersion = String(res.version || '').replace(/^v/i, '');
  if (statusEl) {
    statusEl.textContent = tr('updateDownloadedStatus', { version: res.version || '' });
  }
  openRestartModal(res.version || '');
}

function clearRestartCountdown() {
  if (restartCountdownTimer) {
    clearInterval(restartCountdownTimer);
    restartCountdownTimer = null;
  }
}

function triggerAppRestart() {
  clearRestartCountdown();
  if (restartReminderTimer) {
    clearTimeout(restartReminderTimer);
    restartReminderTimer = null;
  }
  restartYesBtn.disabled = true;
  window.api.app.relaunch();
}

function openRestartModal(version) {
  clearRestartCountdown();
  if (restartReminderTimer) {
    clearTimeout(restartReminderTimer);
    restartReminderTimer = null;
  }
  if (version) {
    pendingRestartVersion = String(version).replace(/^v/i, '');
  }
  restartModalMessage.textContent = tr('restartModalMessage', {
    version: pendingRestartVersion
  });
  restartSecondsLeft = RESTART_COUNTDOWN_SECONDS;
  restartYesBtn.disabled = false;
  restartYesBtn.textContent = tr('yesRestartNow');
  restartNoBtn.textContent = tr('noCountdown', { seconds: restartSecondsLeft });
  restartModal.classList.remove('hidden');

  restartCountdownTimer = setInterval(() => {
    restartSecondsLeft -= 1;
    if (restartSecondsLeft <= 0) {
      deferRestartModal();
      return;
    }
    restartNoBtn.textContent = tr('noCountdown', { seconds: restartSecondsLeft });
  }, 1000);
}

function deferRestartModal() {
  clearRestartCountdown();
  restartModal.classList.add('hidden');
  if (restartReminderTimer) {
    clearTimeout(restartReminderTimer);
  }
  restartReminderTimer = setTimeout(() => {
    restartReminderTimer = null;
    openRestartModal(pendingRestartVersion);
  }, RESTART_REMINDER_MS);
}

checkUpdatesBtn.addEventListener('click', async () => {
  updateStatusText.textContent = tr('checkingUpdates');
  applyUpdateSettingsBtn.classList.add('hidden');
  const res = await window.api.app.checkUpdates();
  if (res.error) {
    updateStatusText.textContent = tr('genericError', { msg: res.error });
  } else if (res.hasUpdate) {
    updateStatusText.textContent = tr('newVersionFound', { latest: res.latestVersion });
    applyUpdateSettingsBtn.classList.remove('hidden');
    showUpdateBanner(res);
  } else {
    updateStatusText.textContent = tr('upToDate', { current: res.currentVersion });
  }
});

applyUpdateSettingsBtn.addEventListener('click', () => {
  runLiveUpdate(applyUpdateSettingsBtn, updateStatusText);
});

updateBannerClose.addEventListener('click', hideUpdateBanner);
updateBannerLater.addEventListener('click', hideUpdateBanner);
updateBannerOpen.addEventListener('click', () => {
  window.api.app.openExternal(pendingUpdateUrl);
  hideUpdateBanner();
});
updateBannerApply.addEventListener('click', () => {
  runLiveUpdate(updateBannerApply, updateStatusText);
});

openReleaseNotesBtn.addEventListener('click', () => {
  openReleaseNotesModal(currentAppVersion);
});
closeReleaseNotesBtn.addEventListener('click', closeReleaseNotesModal);
releaseNotesOkBtn.addEventListener('click', closeReleaseNotesModal);
releaseNotesModal.addEventListener('click', (e) => {
  if (e.target === releaseNotesModal) closeReleaseNotesModal();
});

function openSuggestionsModal() {
  suggestionsModal.classList.remove('hidden');
  suggestionTitle.focus();
}

function closeSuggestionsModal() {
  suggestionsModal.classList.add('hidden');
}

openSuggestionsBtn.addEventListener('click', openSuggestionsModal);
closeSuggestionsBtn.addEventListener('click', closeSuggestionsModal);
cancelSuggestionsBtn.addEventListener('click', closeSuggestionsModal);
suggestionsModal.addEventListener('click', (e) => {
  if (e.target === suggestionsModal) closeSuggestionsModal();
});
suggestionsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const type = suggestionType.value || 'enhancement';
  const title = suggestionTitle.value.trim();
  const body = suggestionBody.value.trim();
  if (!title || !body) return;
  const prefix = type === 'bug' ? '[Bug]' : type === 'question' ? '[Outro]' : '[Sugestão]';
  const fullTitle = `${prefix} ${title}`;
  const fullBody = `${body}\n\n---\nVersão: v${currentAppVersion || 'desconhecida'}`;
  const issueUrl =
    `https://github.com/musgaum/RO_Multi/issues/new` +
    `?title=${encodeURIComponent(fullTitle)}` +
    `&body=${encodeURIComponent(fullBody)}` +
    `&labels=${encodeURIComponent(type)}`;
  await window.api.app.openExternal(issueUrl);
  suggestionTitle.value = '';
  suggestionBody.value = '';
  closeSuggestionsModal();
});

openSettingsBtn.addEventListener('click', async () => {
  settingsModal.classList.remove('hidden');
  renderShortcutsEditor();
  const status = await window.api.tablet.getStatus();
  renderTabletStatus(status);
});
closeSettingsBtn.addEventListener('click', () => {
  recordingAction = null;
  settingsModal.classList.add('hidden');
});
settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) {
    recordingAction = null;
    settingsModal.classList.add('hidden');
  }
});

resetShortcutsBtn.addEventListener('click', async () => {
  recordingAction = null;
  const defaults = await window.api.app.getDefaultShortcuts();
  appState.shortcuts = { ...defaults };
  await window.api.state.save({ shortcuts: appState.shortcuts });
  updateBarTooltips();
  renderShortcutsEditor();
});

closeShortcutConflictBtn.addEventListener('click', closeShortcutConflictModal);
shortcutConflictCancelBtn.addEventListener('click', closeShortcutConflictModal);
shortcutConflictModal.addEventListener('click', (e) => {
  if (e.target === shortcutConflictModal) closeShortcutConflictModal();
});
shortcutConflictConfirmBtn.addEventListener('click', async () => {
  const pending = pendingShortcutConflict;
  closeShortcutConflictModal();
  if (!pending) return;
  await applyShortcutAssignment(
    pending.targetAction,
    pending.combo,
    pending.conflicts.map((c) => c.action)
  );
});

langOptionButtons.forEach((btn) => {
  btn.addEventListener('click', async () => {
    const chosen = btn.dataset.lang;
    if (!chosen) return;
    appState.language = chosen;
    applyLanguage(chosen);
    await window.api.state.save({ language: chosen });
  });
});

langChoiceButtons.forEach((btn) => {
  btn.addEventListener('click', async () => {
    const chosen = btn.dataset.lang;
    if (!chosen) return;
    appState.language = chosen;
    applyLanguage(chosen);
    languageModal.classList.add('hidden');
    await window.api.state.save({ language: chosen });
    openNextStartupModal();
  });
});

closeDonationBtn.addEventListener('click', closeDonationModal);
restartYesBtn.addEventListener('click', triggerAppRestart);
restartNoBtn.addEventListener('click', deferRestartModal);
closeRestartModalBtn.addEventListener('click', deferRestartModal);
restartModal.addEventListener('click', (e) => {
  if (e.target === restartModal) deferRestartModal();
});
donationOkBtn.addEventListener('click', closeDonationModal);
donationModal.addEventListener('click', (e) => {
  if (e.target === donationModal) closeDonationModal();
});
pixCopyBox.addEventListener('click', copyPixCode);
pixCopyBox.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    copyPixCode();
  }
});

window.addEventListener(
  'keydown',
  async (e) => {
    if (!recordingAction) {
      if (e.key === 'Escape') {
        if (!volumePopover.classList.contains('hidden')) {
          e.preventDefault();
          closeVolumePopover();
          return;
        }
        if (!shortcutConflictModal.classList.contains('hidden')) {
          e.preventDefault();
          closeShortcutConflictModal();
          return;
        }
        if (!restartModal.classList.contains('hidden')) {
          e.preventDefault();
          deferRestartModal();
          return;
        }
        if (!suggestionsModal.classList.contains('hidden')) {
          e.preventDefault();
          closeSuggestionsModal();
          return;
        }
        if (!donationModal.classList.contains('hidden')) {
          e.preventDefault();
          closeDonationModal();
          return;
        }
        if (!releaseNotesModal.classList.contains('hidden')) {
          e.preventDefault();
          closeReleaseNotesModal();
        }
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      recordingAction = null;
      renderShortcutsEditor();
      return;
    }
    const combo = formatKeyboardEventCombo(e);
    if (!combo) return;
    const targetAction = recordingAction;
    recordingAction = null;

    if (combo.toLowerCase() === 'f11') {
      renderShortcutsEditor();
      openShortcutReservedModal();
      return;
    }

    const conflicts = SHORTCUT_ITEMS.filter(
      (item) =>
        item.action !== targetAction &&
        String(appState.shortcuts?.[item.action] || '')
          .trim()
          .toLowerCase() === combo.toLowerCase()
    );

    if (conflicts.length > 0) {
      renderShortcutsEditor();
      openShortcutConflictModal({ targetAction, combo, conflicts });
      return;
    }

    await applyShortcutAssignment(targetAction, combo);
  },
  true
);

toggleFullscreenBtn.addEventListener('click', () => {
  window.api.app.toggleFullscreen();
});

barPosButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyBarPosition(btn.dataset.barPosition);
    window.api.state.save({ barPosition: appState.barPosition });
  });
});

togglePaneToolbarsBtn.addEventListener('click', togglePaneToolbars);
toggleMainBarBtn.addEventListener('click', toggleMainBar);
restoreMainBarBtn.addEventListener('click', toggleMainBar);

chkHidePaneToolbars.addEventListener('change', () => {
  applyUiVisibility(chkHidePaneToolbars.checked, appState.hideMainBar);
  window.api.state.save({ hidePaneToolbars: appState.hidePaneToolbars });
});

chkHideMainBar.addEventListener('change', () => {
  applyUiVisibility(appState.hidePaneToolbars, chkHideMainBar.checked);
  window.api.state.save({ hideMainBar: appState.hideMainBar });
});

chkMinimizeToTray.addEventListener('change', () => {
  appState.minimizeToTrayOnClose = chkMinimizeToTray.checked;
  window.api.state.save({ minimizeToTrayOnClose: appState.minimizeToTrayOnClose });
});

chkMuteOnMinimize.addEventListener('change', () => {
  appState.muteOnMinimizeOrTray = chkMuteOnMinimize.checked;
  window.api.state.save({ muteOnMinimizeOrTray: appState.muteOnMinimizeOrTray });
});

function saveAutoCharacters() {
  appState.autoCharacters = autoCharControls.map(({ chk, input }) => ({
    enabled: Boolean(chk.checked),
    name: String(input.value || '').trim()
  }));
  window.api.state.save({ autoCharacters: appState.autoCharacters });
}

autoCharControls.forEach(({ chk, input }) => {
  chk.addEventListener('change', saveAutoCharacters);
  input.addEventListener('change', saveAutoCharacters);
  input.addEventListener('blur', saveAutoCharacters);
});

function saveAutoReconnect() {
  appState.autoReconnect = autoReconnectControls.map(({ chk, input }) => {
    const parsed = Math.round(Number(input.value));
    const intervalMinutes = Number.isFinite(parsed) && parsed >= 1
      ? Math.min(1440, parsed)
      : 30;
    input.value = String(intervalMinutes);
    return {
      enabled: Boolean(chk.checked),
      intervalMinutes
    };
  });
  window.api.state.save({ autoReconnect: appState.autoReconnect });
}

autoReconnectControls.forEach(({ chk, input }) => {
  chk.addEventListener('change', saveAutoReconnect);
  input.addEventListener('change', saveAutoReconnect);
  input.addEventListener('blur', saveAutoReconnect);
});

resetDefaultUrlsBtn.addEventListener('click', () => {
  appState.urls = [DEFAULT_URL, DEFAULT_URL, DEFAULT_URL, DEFAULT_URL];
  window.api.state.save({ urls: appState.urls });
  panes.forEach((p) => {
    p.urlInput.value = DEFAULT_URL;
    p.webview.loadURL(DEFAULT_URL);
  });
  settingsModal.classList.add('hidden');
});

passwordsSearch.addEventListener('input', renderPasswordsList);

toggleNewPasswordBtn.addEventListener('click', () => {
  if (passwordForm.classList.contains('hidden')) {
    resetPasswordForm();
    passwordForm.classList.remove('hidden');
    formUrl.focus();
  } else {
    resetPasswordForm();
  }
});

formCancelBtn.addEventListener('click', resetPasswordForm);

formTogglePass.addEventListener('click', () => {
  formPassword.type = formPassword.type === 'password' ? 'text' : 'password';
});

passwordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const normalized = normalizeUrlInput(formUrl.value);
  const origin = getOriginSafe(normalized) || formUrl.value.trim();
  await window.api.passwords.save({
    id: formEntryId.value || undefined,
    origin,
    url: normalized,
    username: formUsername.value,
    password: formPassword.value,
    paneId: formPane.value ? Number(formPane.value) : null
  });
  resetPasswordForm();
  await refreshPasswordsCache();
});

saveBannerTogglePass.addEventListener('click', () => {
  saveBannerPassword.type = saveBannerPassword.type === 'password' ? 'text' : 'password';
});

saveBannerClose.addEventListener('click', hideSaveBanner);
saveBannerIgnore.addEventListener('click', hideSaveBanner);

saveBannerConfirm.addEventListener('click', async () => {
  if (!pendingBannerData) return;
  await window.api.passwords.save({
    id: pendingBannerData.existingId || undefined,
    origin: pendingBannerData.origin,
    url: pendingBannerData.url,
    title: pendingBannerData.title,
    username: saveBannerUsername.value,
    password: saveBannerPassword.value,
    paneId: pendingBannerData.paneId
  });
  hideSaveBanner();
  await refreshPasswordsCache();
});

async function init() {
  const loadedState = await window.api.state.load();

  appState = loadedState;
  applyLanguage(appState.language || 'pt-BR');
  applyLayout(appState.layout);
  applyBarPosition(appState.barPosition);
  applyUiVisibility(appState.hidePaneToolbars, appState.hideMainBar);
  chkMinimizeToTray.checked = Boolean(appState.minimizeToTrayOnClose);
  chkMuteOnMinimize.checked = Boolean(appState.muteOnMinimizeOrTray);
  autoCharControls.forEach(({ chk, input }, idx) => {
    const cfg = appState.autoCharacters?.[idx] || { enabled: false, name: '' };
    chk.checked = Boolean(cfg.enabled);
    input.value = cfg.name || '';
  });
  autoReconnectControls.forEach(({ chk, input }, idx) => {
    const cfg = appState.autoReconnect?.[idx] || { enabled: false, intervalMinutes: 30 };
    chk.checked = Boolean(cfg.enabled);
    input.value = String(cfg.intervalMinutes || 30);
  });

  window.api.ui.onTogglePaneToolbars(togglePaneToolbars);
  window.api.ui.onToggleMainBar(toggleMainBar);
  window.api.ui.onShortcutAction(handleShortcutAction);
  window.api.ui.onFullscreenChanged((isFs) => {
    toggleFullscreenBtn.classList.toggle('active', Boolean(isFs));
  });
  window.api.app.onUpdateAvailable(showUpdateBanner);
  updateBarTooltips();
  renderShortcutsEditor();

  const [version, tabletStatus] = await Promise.all([
    window.api.app.getVersion(),
    window.api.tablet.getStatus()
  ]);
  currentAppVersion = version;
  appVersionLabel.textContent = `v${version}`;
  renderTabletStatus(tabletStatus);

  window.api.pane.onCharactersDetected(({ paneId, names }) => {
    const ctrl = autoCharControls.find((c) => c.paneId === paneId);
    if (!ctrl || !Array.isArray(names)) return;
    ctrl.datalist.innerHTML = '';
    names.forEach((charName) => {
      const opt = document.createElement('option');
      opt.value = charName;
      ctrl.datalist.appendChild(opt);
    });
  });

  const isSmoke = window.api.isSmokeTest();
  const initialUrls = isSmoke
    ? ['about:blank', 'about:blank', 'about:blank', 'about:blank']
    : appState.urls;

  for (let i = 0; i < 4; i += 1) {
    panes.push(createPaneElement(i, initialUrls[i]));
  }

  if (appState.maximizedPaneId >= 1 && appState.maximizedPaneId <= 4) {
    const maxPane = panes.find((p) => p.paneId === appState.maximizedPaneId);
    if (maxPane) {
      maxPane.el.classList.add('maximized');
      maxPane.maxBtn.textContent = '🗗';
    }
  }
  syncViewButtonsState();

  window.api.pane.onCredentialsSubmitted(async (payload) => {
    if (!payload || !payload.password) return;
    const check = await window.api.passwords.check({
      origin: payload.origin,
      username: payload.username,
      password: payload.password
    });
    if (check.status === 'new' || check.status === 'update') {
      showSaveBanner(payload, check);
    }
  });

  await refreshPasswordsCache();

  if (!isSmoke) {
    startupModalQueue = [];
    if (!appState.language) {
      startupModalQueue.push('language');
    }
    if (currentAppVersion && appState.lastSeenVersion !== currentAppVersion) {
      startupModalQueue.push('release-notes');
    }
    startupModalQueue.push('donation');
    openNextStartupModal();

    window.api.app
      .checkUpdates()
      .then((res) => {
        if (res && res.hasUpdate) {
          handleUpdateFound(res);
        }
      })
      .catch(() => {});
  }

  if (isSmoke) {
    const mountedWebviews = document.querySelectorAll('webview');
    const partitions = Array.from(mountedWebviews).map((w) => w.getAttribute('partition'));
    window.api.reportSmokeResult({
      ok: mountedWebviews.length === 4 && partitions.every((p, idx) => p === `persist:pane-${idx + 1}`),
      paneCount: mountedWebviews.length,
      partitions
    });
  }
}

init().catch((err) => {
  console.error('[renderer] Initialization failed:', err);
  if (window.api && window.api.isSmokeTest()) {
    window.api.reportSmokeResult({ ok: false, error: err.message });
  }
});
