const path = require('path');
const http = require('http');
const { pathToFileURL } = require('url');
const {
  app,
  BrowserWindow,
  ipcMain,
  powerSaveBlocker,
  session,
  Tray,
  Menu,
  nativeImage,
  shell,
  screen
} = require('electron');
const stateStore = require('./stateStore');
const passwordStore = require('./passwordStore');
const updateChecker = require('./updateChecker');
const releaseNotes = require('./releaseNotes');
const { createTabletServer } = require('./tabletServer');

// Keep userData path permanently fixed across all future app versions
app.setName('ro-multi-browser');
app.setPath('userData', path.join(app.getPath('appData'), 'ro-multi-browser'));

// Keep all 4 panes active and prevent Chromium from throttling background/occluded renderers
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

const IS_SMOKE_TEST = process.argv.includes('--smoke-test');

if (!IS_SMOKE_TEST) {
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
  } else {
    app.on('second-instance', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
  }
}
let powerBlockerId = null;
let mainWindow = null;
let tray = null;
let isQuitting = false;
let stopUpdateChecker = null;
let tabletServer = null;
let cachedShortcuts = { ...stateStore.DEFAULT_SHORTCUTS };

const sessionToPaneId = new Map();
const paneWebContents = new Map();
const webContentsToPane = new Map();

function registerPaneSessions() {
  const panePreloadPath = path.join(__dirname, 'pane-preload.js');
  for (let paneId = 1; paneId <= 4; paneId += 1) {
    const paneSession = session.fromPartition(`persist:pane-${paneId}`);
    sessionToPaneId.set(paneSession, paneId);
    paneSession.registerPreloadScript({
      type: 'frame',
      filePath: panePreloadPath
    });
  }
}

async function runPasswordStoreSmokeCheck() {
  const testOrigin = 'https://smoke-test.local';
  const created = await passwordStore.saveOrUpdatePassword({
    origin: testOrigin,
    url: `${testOrigin}/login`,
    title: 'Smoke Test',
    username: 'smoke_user',
    password: 'SmokePassword!123',
    paneId: 1
  });

  if (!created || !created.id || created.password !== 'SmokePassword!123') {
    throw new Error('Failed to save and decrypt test credential');
  }

  const found = await passwordStore.findByOrigin('https://login.smoke-test.local', 1);
  if (!found.some((e) => e.id === created.id && e.password === 'SmokePassword!123')) {
    throw new Error('Failed to find saved test credential by registrable domain');
  }

  const checkSame = await passwordStore.checkCredential({
    origin: testOrigin,
    username: 'smoke_user',
    password: 'SmokePassword!123'
  });
  if (checkSame.status !== 'exists') {
    throw new Error(`Expected check status 'exists', got '${checkSame.status}'`);
  }

  const checkUpdated = await passwordStore.checkCredential({
    origin: testOrigin,
    username: 'smoke_user',
    password: 'NewPassword!456'
  });
  if (checkUpdated.status !== 'update') {
    throw new Error(`Expected check status 'update', got '${checkUpdated.status}'`);
  }

  const deleted = passwordStore.deletePassword(created.id);
  if (!deleted) {
    throw new Error('Failed to delete test credential');
  }
}

async function runEndToEndAutofillSmokeTest() {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    if (req.url && req.url.startsWith('/quadro.html')) {
      res.end(`<!DOCTYPE html>
<html>
<body>
  <div id="hidden-sibling" style="display:none">
    <form><input type="text" /><input type="password" /></form>
  </div>
  <div id="WinLogin" style="display:none">
    <div class="wl-body">
      <label class="wl-field">
        <input id="user" name="username" type="text" autocomplete="username" value="old_localstorage_user" />
      </label>
      <label class="wl-field">
        <input id="pass" type="password" autocomplete="current-password" />
      </label>
      <button id="btn_connect" type="submit">Entrar em Midgard</button>
    </div>
  </div>
  <script>
    setTimeout(() => {
      document.getElementById('WinLogin').style.display = 'block';
    }, 300);
  </script>
</body>
</html>`);
      return;
    }

    res.end(`<!DOCTYPE html>
<html>
<body>
  <div id="robrowser">
    <iframe id="game-frame" src="/quadro.html"></iframe>
  </div>
</body>
</html>`);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;

  let created = null;
  try {
    created = await passwordStore.saveOrUpdatePassword({
      origin,
      url: `${origin}/`,
      title: 'Smoke Autofill',
      username: 'smoke_user',
      password: 'SmokePassword!123',
      paneId: 1
    });

    const pane1 = paneWebContents.get(1);
    if (!pane1 || pane1.isDestroyed()) {
      throw new Error('Pane 1 webContents not registered');
    }

    await pane1.loadURL(`${origin}/`);

    const deadline = Date.now() + 8000;
    let filled = false;
    while (Date.now() < deadline) {
      const frames = pane1.mainFrame?.framesInSubtree || [];
      const quadroFrame = frames.find((f) => (f.url || '').includes('/quadro.html'));
      if (quadroFrame && !quadroFrame.isDestroyed()) {
        const values = await quadroFrame.executeJavaScript(`(() => ({
          user: document.getElementById('user')?.value || '',
          pass: document.getElementById('pass')?.value || ''
        }))()`);
        if (values.user === 'smoke_user' && values.pass === 'SmokePassword!123') {
          filled = true;
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 150));
    }

    if (!filled) {
      throw new Error('Pane 1 iframe (/quadro.html) did not automatically autofill username and password');
    }
  } finally {
    if (created && created.id) {
      passwordStore.deletePassword(created.id);
    }
    await new Promise((resolve) => server.close(resolve));
  }
}

function getAppVersion() {
  return global.__RO_MULTI_VERSION__ || app.getVersion();
}

const autoReconnectTimers = new Map();

function reloadPaneContents(paneId) {
  const contents = paneWebContents.get(Number(paneId));
  if (!contents || contents.isDestroyed()) return false;
  try {
    const current = contents.getURL() || '';
    if (!current || current === 'about:blank' || /quadro\.html/i.test(current)) {
      contents.loadURL('https://play.roclassicidle.com.br/');
    } else {
      contents.reloadIgnoringCache();
    }
    return true;
  } catch (err) {
    console.error(`[main] Failed to reload pane ${paneId}:`, err);
    return false;
  }
}

function syncAutoReconnectTimers(configs) {
  if (IS_SMOKE_TEST) return;
  for (let paneId = 1; paneId <= 4; paneId += 1) {
    const cfg = configs?.[paneId - 1] || { enabled: false, intervalMinutes: 30 };
    const enabled = Boolean(cfg.enabled);
    const intervalMinutes = Math.max(
      1,
      Math.min(1440, Math.round(Number(cfg.intervalMinutes) || 30))
    );
    const prev = autoReconnectTimers.get(paneId);
    if (prev && prev.enabled === enabled && prev.intervalMinutes === intervalMinutes) {
      continue;
    }
    if (prev?.timer) {
      clearInterval(prev.timer);
    }
    if (enabled) {
      const timer = setInterval(() => {
        reloadPaneContents(paneId);
      }, intervalMinutes * 60 * 1000);
      autoReconnectTimers.set(paneId, { timer, enabled: true, intervalMinutes });
    } else {
      autoReconnectTimers.set(paneId, { timer: null, enabled: false, intervalMinutes });
    }
  }
}

function clearAllAutoReconnectTimers() {
  for (const entry of autoReconnectTimers.values()) {
    if (entry?.timer) {
      clearInterval(entry.timer);
    }
  }
  autoReconnectTimers.clear();
}

function registerIpcHandlers() {
  ipcMain.on('app:is-smoke-test', (event) => {
    event.returnValue = IS_SMOKE_TEST;
  });

  ipcMain.handle('app:get-pane-preload-url', () => {
    return pathToFileURL(path.join(__dirname, 'pane-preload.js')).href;
  });

  ipcMain.handle('state:load', () => stateStore.loadState());
  ipcMain.handle('state:save', (_, partial) => {
    const next = stateStore.saveState(partial);
    cachedShortcuts = { ...next.shortcuts };
    syncAutoReconnectTimers(next.autoReconnect);
    updateTrayMenu(next.language);
    return next;
  });

  ipcMain.handle('passwords:list', () => passwordStore.listPasswords());
  ipcMain.handle('passwords:find-by-origin', (_, origin, paneId) =>
    passwordStore.findByOrigin(origin, typeof paneId === 'number' ? paneId : null)
  );
  ipcMain.handle('passwords:check', (_, cred) => passwordStore.checkCredential(cred));
  ipcMain.handle('passwords:save', (_, cred) => passwordStore.saveOrUpdatePassword(cred));
  ipcMain.handle('passwords:delete', (_, id) => passwordStore.deletePassword(id));
  ipcMain.handle('passwords:export', () => passwordStore.exportBackup());
  ipcMain.handle('passwords:import', (_, data) => passwordStore.importBackup(data));

  // Main-mediated IPC from pane-preload.js (works across main frame + iframes)
  ipcMain.handle('pane:get-credentials', async (event, payload) => {
    const paneId = webContentsToPane.get(event.sender.id) ?? null;
    const originOrUrl = payload?.origin || payload?.url || '';
    const credentials = await passwordStore.findByOrigin(originOrUrl, paneId);
    return { paneId, credentials };
  });

  ipcMain.on('pane:credentials-submitted', (event, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const paneId = webContentsToPane.get(event.sender.id) ?? null;
    mainWindow.webContents.send('pane:credentials-submitted', { ...payload, paneId });
  });

  ipcMain.on('pane:login-form-detected', (event, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const paneId = webContentsToPane.get(event.sender.id) ?? null;
    mainWindow.webContents.send('pane:login-form-detected', { ...payload, paneId });
  });

  ipcMain.handle('pane:get-auto-character', (event) => {
    const paneId = webContentsToPane.get(event.sender.id) ?? null;
    if (!paneId || paneId < 1 || paneId > 4) {
      return { paneId, enabled: false, name: '' };
    }
    const state = stateStore.loadState();
    const cfg = state.autoCharacters?.[paneId - 1] || { enabled: false, name: '' };
    return { paneId, enabled: Boolean(cfg.enabled), name: String(cfg.name || '').trim() };
  });

  ipcMain.on('pane:characters-detected', (event, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const paneId = webContentsToPane.get(event.sender.id) ?? null;
    const names = Array.isArray(payload?.names) ? payload.names : [];
    mainWindow.webContents.send('pane:characters-detected', { paneId, names });
  });

  ipcMain.handle('pane:autofill', (_, { paneId, username, password }) => {
    const contents = paneWebContents.get(Number(paneId));
    if (!contents || contents.isDestroyed()) return false;
    const frames = contents.mainFrame?.framesInSubtree || [contents.mainFrame];
    for (const frame of frames) {
      if (frame && !frame.isDestroyed()) {
        frame.send('autofill-credentials', { username, password });
      }
    }
    return true;
  });

  ipcMain.handle('pane:reload', (_, paneId) => reloadPaneContents(paneId));

  ipcMain.handle('pane:reload-all', () => {
    const results = [];
    for (let id = 1; id <= 4; id += 1) {
      results.push(reloadPaneContents(id));
    }
    return results;
  });

  ipcMain.handle('app:get-version', () => getAppVersion());
  ipcMain.handle('app:get-release-notes', async (_, requestedVersion) => {
    const targetVersion = String(requestedVersion || getAppVersion()).trim().replace(/^v/i, '');
    const local = releaseNotes.readLocalReleaseNotes(
      targetVersion,
      path.join(__dirname, '..', 'CHANGELOG.md')
    );
    let notes = local.notes;
    if (!notes && !IS_SMOKE_TEST) {
      notes = await updateChecker.fetchReleaseNotesForVersion(targetVersion);
    }
    return { version: targetVersion, notes };
  });
  ipcMain.handle('app:get-default-shortcuts', () => stateStore.DEFAULT_SHORTCUTS);
  ipcMain.handle('app:toggle-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });
  ipcMain.handle('app:check-updates', () => updateChecker.checkForUpdates(getAppVersion()));
  ipcMain.handle('app:apply-update', async () => {
    try {
      const res = await updateChecker.downloadAndApplyLiveUpdate(app.getPath('userData'));
      if (res.ok) {
        setTimeout(() => {
          isQuitting = true;
          app.relaunch();
          app.exit(0);
        }, 400);
      }
      return res;
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });
  ipcMain.handle('app:open-external', async (_, targetUrl) => {
    if (typeof targetUrl === 'string' && /^https:\/\//i.test(targetUrl)) {
      await shell.openExternal(targetUrl);
      return true;
    }
    return false;
  });

  ipcMain.handle('tablet:get-status', () =>
    tabletServer ? tabletServer.getStatus() : { running: false, port: 3456, urls: [] }
  );

  ipcMain.handle('tablet:set-enabled', async (_, enabled) => {
    const nextEnabled = Boolean(enabled);
    const saved = stateStore.saveState({ tabletServerEnabled: nextEnabled });
    if (!tabletServer) return { running: false, port: saved.tabletServerPort, urls: [] };
    if (nextEnabled) {
      return await tabletServer.start(saved.tabletServerPort);
    }
    return await tabletServer.stop();
  });
}

const MODIFIER_KEYS = new Set(['CONTROL', 'SHIFT', 'ALT', 'META', 'OS']);

function normalizeKeyLabel(rawKey, code) {
  const c = String(code || '');
  if (/^Digit([0-9])$/.test(c)) return RegExp.$1;
  if (/^Numpad([0-9])$/.test(c)) return RegExp.$1;
  if (/^Key([A-Z])$/.test(c)) return RegExp.$1;
  if (c === 'Space' || rawKey === ' ') return 'Space';
  const k = String(rawKey || '');
  return k.length === 1 ? k.toUpperCase() : k;
}

function formatInputAccelerator(input) {
  const rawKey = String(input.key || '');
  const upperKey = rawKey.toUpperCase();
  if (!upperKey || MODIFIER_KEYS.has(upperKey)) return '';
  const parts = [];
  if (input.control) parts.push('Ctrl');
  if (input.alt) parts.push('Alt');
  if (input.shift) parts.push('Shift');
  parts.push(normalizeKeyLabel(rawKey, input.code));
  return parts.join('+');
}

function attachShortcutListener(contents) {
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (!mainWindow || mainWindow.isDestroyed()) return;

    const rawUpper = String(input.key || '').toUpperCase();
    if (rawUpper === 'F11' && !input.control && !input.alt && !input.shift && !input.meta) {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      return;
    }

    const combo = formatInputAccelerator(input);
    if (!combo) return;

    for (const [action, shortcut] of Object.entries(cachedShortcuts)) {
      if (shortcut && shortcut.toLowerCase() === combo.toLowerCase()) {
        event.preventDefault();
        mainWindow.webContents.send('ui:shortcut-action', action);
        return;
      }
    }
  });
}

function isBoundsVisible(bounds) {
  if (!bounds || !Number.isFinite(bounds.x) || !Number.isFinite(bounds.y)) return false;
  return screen.getAllDisplays().some((d) => {
    const wa = d.workArea;
    return (
      bounds.x < wa.x + wa.width - 80 &&
      bounds.x + bounds.width > wa.x + 80 &&
      bounds.y < wa.y + wa.height - 60 &&
      bounds.y + bounds.height > wa.y + 40
    );
  });
}

function createMainWindow() {
  const savedBounds = !IS_SMOKE_TEST ? stateStore.loadState().windowBounds : null;
  const winOpts = {
    title: 'RO-Multi (By Musgaum)',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    width: savedBounds?.width || 1440,
    height: savedBounds?.height || 900,
    minWidth: 960,
    minHeight: 640,
    show: !IS_SMOKE_TEST,
    autoHideMenuBar: true,
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      backgroundThrottling: false
    }
  };
  if (savedBounds && isBoundsVisible(savedBounds)) {
    winOpts.x = savedBounds.x;
    winOpts.y = savedBounds.y;
  }

  mainWindow = new BrowserWindow(winOpts);

  if (!IS_SMOKE_TEST && savedBounds) {
    if (savedBounds.isMaximized) mainWindow.maximize();
    if (savedBounds.isFullScreen) mainWindow.setFullScreen(true);
  }

  let boundsSaveTimer = null;
  function scheduleSaveBounds() {
    if (IS_SMOKE_TEST || !mainWindow || mainWindow.isDestroyed()) return;
    if (boundsSaveTimer) clearTimeout(boundsSaveTimer);
    boundsSaveTimer = setTimeout(() => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const isMax = mainWindow.isMaximized();
      const isFs = mainWindow.isFullScreen();
      const normal = isMax || isFs ? mainWindow.getNormalBounds() : mainWindow.getBounds();
      stateStore.saveState({
        windowBounds: {
          width: normal.width,
          height: normal.height,
          x: normal.x,
          y: normal.y,
          isMaximized: isMax,
          isFullScreen: isFs
        }
      });
    }, 400);
  }

  mainWindow.on('resize', scheduleSaveBounds);
  mainWindow.on('move', scheduleSaveBounds);
  mainWindow.on('maximize', scheduleSaveBounds);
  mainWindow.on('unmaximize', scheduleSaveBounds);

  mainWindow.webContents.on('will-attach-webview', (_, webPreferences) => {
    webPreferences.nodeIntegrationInSubFrames = true;
    webPreferences.backgroundThrottling = false;
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  attachShortcutListener(mainWindow.webContents);

  mainWindow.on('close', (event) => {
    if (!isQuitting && !IS_SMOKE_TEST && stateStore.loadState().minimizeToTrayOnClose) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('enter-full-screen', () => {
    scheduleSaveBounds();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('ui:fullscreen-changed', true);
    }
  });

  mainWindow.on('leave-full-screen', () => {
    scheduleSaveBounds();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('ui:fullscreen-changed', false);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function toggleWindowVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function updateTrayMenu(lang) {
  if (!tray) return;
  const labels =
    lang === 'en-US'
      ? { toggle: 'Show / Hide', quit: 'Quit' }
      : lang === 'es-ES'
      ? { toggle: 'Mostrar / Ocultar', quit: 'Salir' }
      : { toggle: 'Mostrar / Ocultar', quit: 'Sair' };
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: labels.toggle, click: toggleWindowVisibility },
      { type: 'separator' },
      {
        label: labels.quit,
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
}

function createTray() {
  if (IS_SMOKE_TEST || tray) return;
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon);
  tray.setToolTip('RO-Multi (By Musgaum)');
  updateTrayMenu(stateStore.loadState().language);
  tray.on('click', toggleWindowVisibility);
  tray.on('double-click', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(() => {
  cachedShortcuts = { ...stateStore.loadState().shortcuts };
  powerBlockerId = powerSaveBlocker.start('prevent-app-suspension');
  registerPaneSessions();

  app.on('web-contents-created', (_, contents) => {
    if (contents.getType() === 'webview') {
      const paneId = sessionToPaneId.get(contents.session);
      if (typeof paneId === 'number') {
        paneWebContents.set(paneId, contents);
        webContentsToPane.set(contents.id, paneId);
        const applySavedMute = () => {
          if (contents.isDestroyed()) return;
          const muted = Boolean(stateStore.loadState().mutedPanes?.[paneId - 1]);
          contents.setAudioMuted(muted);
        };
        applySavedMute();
        contents.on('did-start-loading', applySavedMute);
        contents.once('destroyed', () => {
          if (paneWebContents.get(paneId) === contents) {
            paneWebContents.delete(paneId);
          }
          webContentsToPane.delete(contents.id);
        });
      }

      contents.setBackgroundThrottling(false);
      attachShortcutListener(contents);
      contents.setWindowOpenHandler(({ url }) => {
        if (url && /^https?:\/\//i.test(url)) {
          contents.loadURL(url);
        }
        return { action: 'deny' };
      });
    }
  });

  registerIpcHandlers();
  createMainWindow();
  createTray();

  tabletServer = createTabletServer({
    getPaneWebContents: (paneId) => paneWebContents.get(Number(paneId)) || null,
    reloadPane: (paneId) => {
      const contents = paneWebContents.get(Number(paneId));
      if (!contents || contents.isDestroyed()) return;
      const current = contents.getURL() || '';
      if (!current || current === 'about:blank' || /quadro\.html/i.test(current)) {
        contents.loadURL('https://play.roclassicidle.com.br/');
      } else {
        contents.reloadIgnoringCache();
      }
    },
    reloadAll: () => {
      for (let id = 1; id <= 4; id += 1) {
        const contents = paneWebContents.get(id);
        if (!contents || contents.isDestroyed()) continue;
        const current = contents.getURL() || '';
        if (!current || current === 'about:blank' || /quadro\.html/i.test(current)) {
          contents.loadURL('https://play.roclassicidle.com.br/');
        } else {
          contents.reloadIgnoringCache();
        }
      }
    }
  });

  if (!IS_SMOKE_TEST) {
    const initialState = stateStore.loadState();
    syncAutoReconnectTimers(initialState.autoReconnect);
    if (initialState.tabletServerEnabled) {
      tabletServer.start(initialState.tabletServerPort).catch((err) => {
        console.error('[tabletServer] Failed to start:', err);
      });
    }

    stopUpdateChecker = updateChecker.startPeriodicUpdateCheck({
      currentVersion: getAppVersion(),
      intervalMs: 30 * 60 * 1000,
      onUpdateAvailable: (info) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('app:update-available', info);
        }
      }
    });
  }

  if (IS_SMOKE_TEST) {
    const timeout = setTimeout(() => {
      console.error('[smoke-test] Timed out waiting for renderer verification.');
      app.exit(1);
    }, 20000);

    ipcMain.once('smoke-test-result', async (_, result) => {
      clearTimeout(timeout);
      try {
        if (!result || !result.ok) {
          throw new Error(result?.error || 'Renderer smoke test failed');
        }
        await runPasswordStoreSmokeCheck();
        await runEndToEndAutofillSmokeTest();
        console.log('[smoke-test] PASS:', JSON.stringify(result));
        app.exit(0);
      } catch (err) {
        console.error('[smoke-test] FAIL:', err);
        app.exit(1);
      }
    });
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  clearAllAutoReconnectTimers();
  if (stopUpdateChecker) {
    stopUpdateChecker();
    stopUpdateChecker = null;
  }
  if (tabletServer) {
    tabletServer.stop().catch(() => {});
  }
  if (tray) {
    tray.destroy();
    tray = null;
  }
});

app.on('window-all-closed', () => {
  if (powerBlockerId !== null && powerSaveBlocker.isStarted(powerBlockerId)) {
    powerSaveBlocker.stop(powerBlockerId);
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
