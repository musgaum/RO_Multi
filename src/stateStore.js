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
  openSettings: 'Ctrl+Shift+S',
  maximizePane1: 'Ctrl+Alt+1',
  maximizePane2: 'Ctrl+Alt+2',
  maximizePane3: 'Ctrl+Alt+3',
  maximizePane4: 'Ctrl+Alt+4'
};

const DEFAULT_STATE = {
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
  windowBounds: null,
  lastSeenVersion: '',
  language: '',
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
  ],
  shortcuts: { ...DEFAULT_SHORTCUTS }
};

const VALID_LAYOUTS = new Set(['grid-2x2', 'cols-4', 'rows-2']);
const VALID_BAR_POSITIONS = new Set(['top', 'left', 'right']);
const VALID_LANGUAGES = new Set(['pt-BR', 'en-US', 'es-ES']);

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
  const muteOnMinimizeOrTray = Boolean(raw?.muteOnMinimizeOrTray);
  const tabletServerEnabled = Boolean(raw?.tabletServerEnabled);
  const tabletServerPort = Number(raw?.tabletServerPort) > 0 ? Number(raw.tabletServerPort) : 3456;
  const mutedPanes = Array.isArray(raw?.mutedPanes) && raw.mutedPanes.length === 4
    ? raw.mutedPanes.map((m) => Boolean(m))
    : [...DEFAULT_STATE.mutedPanes];
  const paneVolumes = Array.isArray(raw?.paneVolumes) && raw.paneVolumes.length === 4
    ? raw.paneVolumes.map((v) => {
        const n = Math.round(Number(v));
        return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 100;
      })
    : [...DEFAULT_STATE.paneVolumes];
  const rawMax = Number(raw?.maximizedPaneId);
  const maximizedPaneId = Number.isInteger(rawMax) && rawMax >= 1 && rawMax <= 4 ? rawMax : null;
  const rb = raw?.windowBounds;
  const windowBounds =
    rb &&
    typeof rb === 'object' &&
    Number.isFinite(rb.width) &&
    Number.isFinite(rb.height) &&
    rb.width >= 600 &&
    rb.height >= 400
      ? {
          width: Math.round(rb.width),
          height: Math.round(rb.height),
          x: Number.isFinite(rb.x) ? Math.round(rb.x) : undefined,
          y: Number.isFinite(rb.y) ? Math.round(rb.y) : undefined,
          isMaximized: Boolean(rb.isMaximized),
          isFullScreen: Boolean(rb.isFullScreen)
        }
      : null;
  const urls = Array.isArray(raw?.urls) && raw.urls.length === 4
    ? raw.urls.map((u, idx) => sanitizeUrl(u, DEFAULT_STATE.urls[idx]))
    : [...DEFAULT_STATE.urls];
  const autoCharacters = Array.isArray(raw?.autoCharacters) && raw.autoCharacters.length === 4
    ? raw.autoCharacters.map((c) => ({
        enabled: Boolean(c?.enabled),
        name: String(c?.name || '').trim()
      }))
    : DEFAULT_STATE.autoCharacters.map((c) => ({ ...c }));
  const autoReconnect = Array.isArray(raw?.autoReconnect) && raw.autoReconnect.length === 4
    ? raw.autoReconnect.map((r) => {
        const parsed = Math.round(Number(r?.intervalMinutes));
        const intervalMinutes = Number.isFinite(parsed) && parsed >= 1
          ? Math.min(1440, parsed)
          : 30;
        return {
          enabled: Boolean(r?.enabled),
          intervalMinutes
        };
      })
    : DEFAULT_STATE.autoReconnect.map((r) => ({ ...r }));
  const rawShortcuts = raw?.shortcuts && typeof raw.shortcuts === 'object' ? raw.shortcuts : {};
  const shortcuts = {};
  for (const [action, def] of Object.entries(DEFAULT_SHORTCUTS)) {
    shortcuts[action] = typeof rawShortcuts[action] === 'string' ? rawShortcuts[action].trim() : def;
  }
  const lastSeenVersion = typeof raw?.lastSeenVersion === 'string' ? raw.lastSeenVersion.trim() : '';
  const language = VALID_LANGUAGES.has(raw?.language) ? raw.language : '';
  return {
    layout,
    barPosition,
    hidePaneToolbars,
    hideMainBar,
    minimizeToTrayOnClose,
    muteOnMinimizeOrTray,
    tabletServerEnabled,
    tabletServerPort,
    mutedPanes,
    paneVolumes,
    maximizedPaneId,
    windowBounds,
    lastSeenVersion,
    language,
    urls,
    autoCharacters,
    autoReconnect,
    shortcuts
  };
}

function loadState() {
  const filePath = getStatePath();
  try {
    if (!fs.existsSync(filePath)) {
      return normalizeState(DEFAULT_STATE);
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return normalizeState(JSON.parse(content));
  } catch (err) {
    console.error('[stateStore] Failed to load state:', err);
    return normalizeState(DEFAULT_STATE);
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
