const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULT_URL = 'https://play.roclassicidle.com.br/';

const DEFAULT_SHORTCUTS = {
  togglePaneToolbars: 'Ctrl+Shift+B',
  toggleMainBar: 'Ctrl+Shift+H',
  reloadAll: 'Ctrl+Shift+R',
  layoutGrid: 'Ctrl+Shift+1',
  layoutCols: 'Ctrl+Shift+2',
  openPasswords: 'Ctrl+Shift+P',
  openSettings: 'Ctrl+Shift+S'
};

const DEFAULT_STATE = {
  layout: 'grid-2x2',
  barPosition: 'top',
  hidePaneToolbars: false,
  hideMainBar: false,
  minimizeToTrayOnClose: false,
  tabletServerEnabled: false,
  tabletServerPort: 3456,
  urls: [DEFAULT_URL, DEFAULT_URL, DEFAULT_URL, DEFAULT_URL],
  autoCharacters: [
    { enabled: false, name: '' },
    { enabled: false, name: '' },
    { enabled: false, name: '' },
    { enabled: false, name: '' }
  ],
  shortcuts: { ...DEFAULT_SHORTCUTS }
};

const VALID_LAYOUTS = new Set(['grid-2x2', 'cols-4', 'rows-2']);
const VALID_BAR_POSITIONS = new Set(['top', 'left', 'right']);

function getStatePath() {
  return path.join(app.getPath('userData'), 'state.json');
}

function sanitizeUrl(url, fallback) {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed || trimmed === 'about:blank') return fallback;
  if (/^https:\/\/play\.roclassicidle\.com\.br\/quadro\.html/i.test(trimmed)) {
    return DEFAULT_URL;
  }
  return trimmed;
}

function normalizeState(raw) {
  const layout = VALID_LAYOUTS.has(raw?.layout) ? raw.layout : DEFAULT_STATE.layout;
  const barPosition = VALID_BAR_POSITIONS.has(raw?.barPosition)
    ? raw.barPosition
    : DEFAULT_STATE.barPosition;
  const hidePaneToolbars = Boolean(raw?.hidePaneToolbars);
  const hideMainBar = Boolean(raw?.hideMainBar);
  const minimizeToTrayOnClose = Boolean(raw?.minimizeToTrayOnClose);
  const tabletServerEnabled = Boolean(raw?.tabletServerEnabled);
  const tabletServerPort = Number(raw?.tabletServerPort) > 0 ? Number(raw.tabletServerPort) : 3456;
  const urls = Array.isArray(raw?.urls) && raw.urls.length === 4
    ? raw.urls.map((u, idx) => sanitizeUrl(u, DEFAULT_STATE.urls[idx]))
    : [...DEFAULT_STATE.urls];
  const autoCharacters = Array.isArray(raw?.autoCharacters) && raw.autoCharacters.length === 4
    ? raw.autoCharacters.map((c) => ({
        enabled: Boolean(c?.enabled),
        name: String(c?.name || '').trim()
      }))
    : DEFAULT_STATE.autoCharacters.map((c) => ({ ...c }));
  const rawShortcuts = raw?.shortcuts && typeof raw.shortcuts === 'object' ? raw.shortcuts : {};
  const shortcuts = {};
  for (const [action, def] of Object.entries(DEFAULT_SHORTCUTS)) {
    shortcuts[action] = typeof rawShortcuts[action] === 'string' ? rawShortcuts[action].trim() : def;
  }
  return {
    layout,
    barPosition,
    hidePaneToolbars,
    hideMainBar,
    minimizeToTrayOnClose,
    tabletServerEnabled,
    tabletServerPort,
    urls,
    autoCharacters,
    shortcuts
  };
}

function loadState() {
  const filePath = getStatePath();
  try {
    if (!fs.existsSync(filePath)) {
      return { ...DEFAULT_STATE, urls: [...DEFAULT_STATE.urls] };
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return normalizeState(JSON.parse(content));
  } catch (err) {
    console.error('[stateStore] Failed to load state:', err);
    return { ...DEFAULT_STATE, urls: [...DEFAULT_STATE.urls] };
  }
}

function saveState(partialState) {
  const current = loadState();
  const next = normalizeState({ ...current, ...partialState });
  const filePath = getStatePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
  return next;
}

module.exports = {
  DEFAULT_SHORTCUTS,
  loadState,
  saveState
};
