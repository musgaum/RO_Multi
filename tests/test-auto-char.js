const http = require('http');
const path = require('path');
const { app, BrowserWindow, ipcMain, session } = require('electron');

const SHOW_WINDOW = process.argv.includes('--show');

function startMockServer() {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    if (req.url && req.url.startsWith('/quadro.html')) {
      res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { margin: 0; background: #0f172a; color: #f8fafc; font-family: sans-serif; }
  </style>
</head>
<body>
  <div id="WinLoginV2" class="tema-natal">
    <div class="ui-component-root"></div>
  </div>
  <div id="CharSelectV4" class="tema-natal" style="display:none;">
    <div class="ui-component-root"></div>
  </div>
  <script>
    window.__FLOW__ = {
      loginSubmitted: false,
      selectedName: '',
      selectedAt: 0,
      enteredAt: 0,
      clickCount: 0
    };

    const loginHost = document.querySelector('#WinLoginV2 .ui-component-root');
    const loginShadow = loginHost.attachShadow({ mode: 'open' });
    loginShadow.innerHTML = \`
      <style>
        .win_login { padding: 20px; display: flex; flex-direction: column; gap: 10px; max-width: 300px; }
        input { padding: 8px; font-size: 14px; }
        button { padding: 10px; font-size: 14px; cursor: pointer; }
      </style>
      <div id="WinLogin" class="win_login">
        <label class="wl-field">
          <span>Usuário</span>
          <input id="user" name="username" type="text" autocomplete="username" />
        </label>
        <label class="wl-field">
          <span>Senha</span>
          <input id="pass" type="password" autocomplete="current-password" />
        </label>
        <button id="btn_connect" class="btn connect ri-btn" type="submit">Entrar em Midgard</button>
      </div>
    \`;

    const charHost = document.querySelector('#CharSelectV4 .ui-component-root');
    const charShadow = charHost.attachShadow({ mode: 'open' });
    charShadow.innerHTML = \`
      <style>
        .pg-screen { padding: 20px; }
        .char_list { display: flex; gap: 12px; margin-bottom: 16px; }
        .char_canvas {
          border: 2px solid #334155;
          border-radius: 8px;
          padding: 8px;
          cursor: pointer;
          background: #1e293b;
        }
        .char_canvas.is-selected { border-color: #3b82f6; background: #1d4ed8; }
        .name { text-align: center; margin-top: 6px; font-weight: bold; }
        button.btn.ok { display: none; padding: 10px 18px; font-size: 14px; cursor: pointer; }
      </style>
      <div id="CharSelectV4" class="pg-screen">
        <h1 class="cs-title pg-title">Seus personagens</h1>
        <div class="char_list ri-scroll">
          <div class="char_canvas is-filled" data-name="Atrevidinho">
            <canvas id="slot1" width="120" height="120" tabindex="0" role="button" aria-label="Selecionar Atrevidinho"></canvas>
            <div class="name" translate="no">Atrevidinho</div>
          </div>
          <div class="char_canvas is-filled" data-name="OutroChar">
            <canvas id="slot2" width="120" height="120" tabindex="0" role="button" aria-label="Selecionar OutroChar"></canvas>
            <div class="name" translate="no">OutroChar</div>
          </div>
        </div>
        <div class="charinfo ri-card">
          <button type="button" class="btn ok ri-btn pg-primary">Entrar em Midgard</button>
        </div>
      </div>
    \`;

    const btnConnect = loginShadow.getElementById('btn_connect');
    btnConnect.addEventListener('click', () => {
      const u = loginShadow.getElementById('user').value;
      const p = loginShadow.getElementById('pass').value;
      if (!u || !p) return;
      window.__FLOW__.loginSubmitted = true;
      document.getElementById('WinLoginV2').style.display = 'none';
      document.getElementById('CharSelectV4').style.display = 'block';
    });

    setTimeout(() => {
      const slots = Array.from(charShadow.querySelectorAll('.char_canvas.is-filled'));
      const okBtn = charShadow.querySelector('button.btn.ok.ri-btn.pg-primary');

      slots.forEach((slot) => {
        const canvas = slot.querySelector('canvas');
        canvas.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          slots.forEach((s) => s.classList.remove('is-selected'));
          slot.classList.add('is-selected');
          window.__FLOW__.selectedName = slot.dataset.name;
          if (!window.__FLOW__.selectedAt) {
            window.__FLOW__.selectedAt = Date.now();
          }
          okBtn.style.display = 'inline-block';
        });
      });

      okBtn.addEventListener('click', () => {
        window.__FLOW__.enteredAt = Date.now();
        window.__FLOW__.clickCount += 1;
      });
    }, 300);
  </script>
</body>
</html>`);
      return;
    }

    res.end(`<!DOCTYPE html>
<html>
<body style="margin:0;background:#0b1120;">
  <div id="robrowser">
    <iframe id="game-frame" src="/quadro.html" style="width:100vw;height:100vh;border:none;"></iframe>
  </div>
</body>
</html>`);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

app.whenReady().then(async () => {
  const { server, origin } = await startMockServer();
  const partitionName = 'test-auto-char-session';
  const testSession = session.fromPartition(partitionName);
  testSession.registerPreloadScript({
    type: 'frame',
    filePath: path.join(__dirname, '..', 'src', 'pane-preload.js')
  });

  let detectedNames = [];
  ipcMain.handle('pane:get-credentials', () => ({
    paneId: 1,
    credentials: [
      {
        id: 'test-cred-1',
        origin,
        url: `${origin}/`,
        username: 'smoke_user',
        password: 'SmokePassword!123',
        paneId: 1
      }
    ]
  }));
  ipcMain.on('pane:login-form-detected', () => {});
  ipcMain.on('pane:credentials-submitted', () => {});
  ipcMain.handle('pane:get-auto-character', () => ({
    paneId: 1,
    enabled: true,
    name: 'Atrevidinho'
  }));
  ipcMain.on('pane:characters-detected', (_, payload) => {
    if (Array.isArray(payload?.names)) {
      detectedNames = payload.names;
    }
  });

  let wvContents = null;
  app.on('web-contents-created', (_, contents) => {
    if (contents.getType() === 'webview') {
      wvContents = contents;
    }
  });

  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    show: SHOW_WINDOW,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });

  win.webContents.on('will-attach-webview', (_, wp) => {
    wp.nodeIntegrationInSubFrames = true;
    wp.backgroundThrottling = false;
  });

  await win.loadURL(
    `data:text/html,${encodeURIComponent(
      `<html><body style="margin:0"><webview partition="${partitionName}" webpreferences="backgroundThrottling=no, contextIsolation=yes, nodeIntegrationInSubFrames=yes" src="${origin}/" style="width:100vw;height:100vh"></webview></body></html>`
    )}`
  );

  const deadline = Date.now() + 15000;
  let passed = false;
  let lastState = null;

  while (Date.now() < deadline) {
    if (wvContents && !wvContents.isDestroyed()) {
      const frames = wvContents.mainFrame?.framesInSubtree || [];
      const quadroFrame = frames.find((f) => (f.url || '').includes('/quadro.html'));
      if (quadroFrame && !quadroFrame.isDestroyed()) {
        try {
          const state = await quadroFrame.executeJavaScript(`(() => {
            const root = document.querySelector('#CharSelectV4 .ui-component-root')?.shadowRoot;
            const slot1 = root?.querySelector('[data-name="Atrevidinho"]');
            const flow = window.__FLOW__ || {};
            return {
              ...flow,
              delayMs: flow.enteredAt && flow.selectedAt ? flow.enteredAt - flow.selectedAt : 0,
              slot1Selected: Boolean(slot1 && slot1.classList.contains('is-selected'))
            };
          })()`);
          lastState = state;
          if (
            state.loginSubmitted &&
            detectedNames.includes('Atrevidinho') &&
            state.slot1Selected &&
            state.selectedName === 'Atrevidinho' &&
            state.clickCount === 1 &&
            state.delayMs >= 4800
          ) {
            passed = true;
            break;
          }
        } catch {
          // frame may still be loading
        }
      }
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  server.close();
  if (passed) {
    console.log('[test:auto-char] PASS:', JSON.stringify({ detectedNames, ...lastState }));
    app.exit(0);
  } else {
    console.error('[test:auto-char] FAIL:', JSON.stringify({ detectedNames, lastState }));
    app.exit(1);
  }
});
