const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

function getLanUrls(port) {
  const urls = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    if (!Array.isArray(list)) continue;
    for (const info of list) {
      if (info && info.family === 'IPv4' && !info.internal && info.address) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  if (urls.length === 0) {
    urls.push(`http://127.0.0.1:${port}`);
  }
  return urls;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 64) {
        req.destroy(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function createTabletServer({ getPaneWebContents, reloadPane, reloadAll }) {
  let server = null;
  let currentPort = 3456;
  const tabletHtmlPath = path.join(__dirname, 'tablet', 'index.html');

  function getStatus() {
    const running = Boolean(server && server.listening);
    return {
      running,
      port: currentPort,
      urls: running ? getLanUrls(currentPort) : []
    };
  }

  async function handleRequest(req, res) {
    const reqUrl = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && reqUrl === '/') {
      try {
        const html = fs.readFileSync(tabletHtmlPath, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
      } catch (err) {
        res.writeHead(500);
        res.end(`Failed to load tablet UI: ${err.message}`);
      }
      return;
    }

    const frameMatch = reqUrl.match(/^\/api\/frame\/([1-4])$/);
    if (req.method === 'GET' && frameMatch) {
      const paneId = Number(frameMatch[1]);
      const contents = getPaneWebContents(paneId);
      if (!contents || contents.isDestroyed()) {
        res.writeHead(204);
        res.end();
        return;
      }
      try {
        const image = await contents.capturePage();
        if (!image || image.isEmpty()) {
          res.writeHead(204);
          res.end();
          return;
        }
        const jpg = image.toJPEG(65);
        res.writeHead(200, {
          'Content-Type': 'image/jpeg',
          'Content-Length': jpg.length,
          'Cache-Control': 'no-store'
        });
        res.end(jpg);
      } catch {
        res.writeHead(204);
        res.end();
      }
      return;
    }

    const inputMatch = reqUrl.match(/^\/api\/input\/([1-4])$/);
    if (req.method === 'POST' && inputMatch) {
      const paneId = Number(inputMatch[1]);
      const contents = getPaneWebContents(paneId);
      if (!contents || contents.isDestroyed()) {
        res.writeHead(404);
        res.end();
        return;
      }
      try {
        const body = await readJsonBody(req);
        contents.focus();

        if (body.action === 'click' || body.action === 'wheel') {
          const size = await contents.executeJavaScript(
            '({ w: window.innerWidth || 800, h: window.innerHeight || 600 })'
          );
          const x = Math.round(Math.max(0, Math.min(1, Number(body.rx) || 0)) * (size.w || 800));
          const y = Math.round(Math.max(0, Math.min(1, Number(body.ry) || 0)) * (size.h || 600));

          if (body.action === 'click') {
            contents.sendInputEvent({ type: 'mouseMove', x, y });
            contents.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
            contents.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });
          } else {
            const deltaY = Math.round(-(Number(body.deltaY) || 0));
            contents.sendInputEvent({ type: 'mouseWheel', x, y, deltaX: 0, deltaY });
          }
        } else if (body.action === 'text' && typeof body.text === 'string' && body.text.length > 0) {
          await contents.insertText(body.text);
        } else if (body.action === 'key' && typeof body.key === 'string') {
          contents.sendInputEvent({ type: 'keyDown', keyCode: body.key });
          contents.sendInputEvent({ type: 'keyUp', keyCode: body.key });
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true}');
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return;
    }

    const reloadMatch = reqUrl.match(/^\/api\/reload\/([1-4])$/);
    if (req.method === 'POST' && reloadMatch) {
      reloadPane(Number(reloadMatch[1]));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      return;
    }

    if (req.method === 'POST' && reqUrl === '/api/reload-all') {
      reloadAll();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  }

  function start(port = 3456) {
    currentPort = Number(port) || 3456;
    if (server && server.listening) {
      return Promise.resolve(getStatus());
    }
    return new Promise((resolve, reject) => {
      server = http.createServer((req, res) => {
        handleRequest(req, res).catch((err) => {
          console.error('[tabletServer] Request error:', err);
          if (!res.headersSent) {
            res.writeHead(500);
            res.end();
          }
        });
      });
      server.once('error', (err) => {
        server = null;
        reject(err);
      });
      server.listen(currentPort, '0.0.0.0', () => {
        resolve(getStatus());
      });
    });
  }

  function stop() {
    if (!server) return Promise.resolve(getStatus());
    const active = server;
    server = null;
    return new Promise((resolve) => {
      active.close(() => resolve(getStatus()));
    });
  }

  return {
    start,
    stop,
    getStatus
  };
}

module.exports = {
  createTabletServer
};
