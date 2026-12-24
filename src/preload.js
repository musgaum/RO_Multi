const { contextBridge, ipcRenderer } = require('electron');

const isSmoke = ipcRenderer.sendSync('app:is-smoke-test');

contextBridge.exposeInMainWorld('api', {
  getPanePreloadUrl: () => ipcRenderer.invoke('app:get-pane-preload-url'),
  isSmokeTest: () => isSmoke,
  reportSmokeResult: (result) => ipcRenderer.send('smoke-test-result', result),
  state: {
    load: () => ipcRenderer.invoke('state:load'),
    save: (partialState) => ipcRenderer.invoke('state:save', partialState)
  },
  passwords: {
    list: () => ipcRenderer.invoke('passwords:list'),
    findByOrigin: (origin, paneId) => ipcRenderer.invoke('passwords:find-by-origin', origin, paneId),
    check: (cred) => ipcRenderer.invoke('passwords:check', cred),
    save: (cred) => ipcRenderer.invoke('passwords:save', cred),
    remove: (id) => ipcRenderer.invoke('passwords:delete', id),
    exportBackup: () => ipcRenderer.invoke('passwords:export'),
    importBackup: (data) => ipcRenderer.invoke('passwords:import', data)
  },
  pane: {
    autofill: (paneId, username, password) =>
      ipcRenderer.invoke('pane:autofill', { paneId, username, password }),
    reload: (paneId) => ipcRenderer.invoke('pane:reload', paneId),
    reloadAll: () => ipcRenderer.invoke('pane:reload-all'),
    setAudio: (paneId, volume, muted) =>
      ipcRenderer.invoke('pane:set-audio', { paneId, volume, muted }),
    onCredentialsSubmitted: (callback) => {
      const listener = (_, payload) => callback(payload);
      ipcRenderer.on('pane:credentials-submitted', listener);
      return () => ipcRenderer.removeListener('pane:credentials-submitted', listener);
    },
    onLoginFormDetected: (callback) => {
      const listener = (_, payload) => callback(payload);
      ipcRenderer.on('pane:login-form-detected', listener);
      return () => ipcRenderer.removeListener('pane:login-form-detected', listener);
    },
    onCharactersDetected: (callback) => {
      const listener = (_, payload) => callback(payload);
      ipcRenderer.on('pane:characters-detected', listener);
      return () => ipcRenderer.removeListener('pane:characters-detected', listener);
    }
  },
  ui: {
    onTogglePaneToolbars: (callback) => {
      const listener = () => callback();
      ipcRenderer.on('ui:toggle-pane-toolbars', listener);
      return () => ipcRenderer.removeListener('ui:toggle-pane-toolbars', listener);
    },
    onToggleMainBar: (callback) => {
      const listener = () => callback();
      ipcRenderer.on('ui:toggle-main-bar', listener);
      return () => ipcRenderer.removeListener('ui:toggle-main-bar', listener);
    },
    onShortcutAction: (callback) => {
      const listener = (_, action) => callback(action);
      ipcRenderer.on('ui:shortcut-action', listener);
      return () => ipcRenderer.removeListener('ui:shortcut-action', listener);
    },
    onFullscreenChanged: (callback) => {
      const listener = (_, isFullscreen) => callback(isFullscreen);
      ipcRenderer.on('ui:fullscreen-changed', listener);
      return () => ipcRenderer.removeListener('ui:fullscreen-changed', listener);
    }
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:get-version'),
    getReleaseNotes: (version) => ipcRenderer.invoke('app:get-release-notes', version),
    getDefaultShortcuts: () => ipcRenderer.invoke('app:get-default-shortcuts'),
    toggleFullscreen: () => ipcRenderer.invoke('app:toggle-fullscreen'),
    checkUpdates: () => ipcRenderer.invoke('app:check-updates'),
    applyUpdate: () => ipcRenderer.invoke('app:apply-update'),
    relaunch: () => ipcRenderer.invoke('app:relaunch'),
    openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
    onUpdateAvailable: (callback) => {
      const listener = (_, info) => callback(info);
      ipcRenderer.on('app:update-available', listener);
      return () => ipcRenderer.removeListener('app:update-available', listener);
    }
  },
  tablet: {
    getStatus: () => ipcRenderer.invoke('tablet:get-status'),
    setEnabled: (enabled) => ipcRenderer.invoke('tablet:set-enabled', enabled)
  }
});
